import { setTimeout as delay } from "node:timers/promises"
import { tool } from "ai"
import { and, eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/neon-http"
import { decode } from "jpeg-js"
import { z } from "zod"

import { bots, chatMembers, chats } from "@/db/schema"
import { ensureDesktop, startBotSandbox } from "@/lib/daytona"

async function openSandbox(chatId: string) {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("Missing database configuration")
  const [bot] = await drizzle(url)
    .select({ id: bots.id, sandboxId: bots.sandboxId })
    .from(chats)
    .innerJoin(chatMembers, eq(chatMembers.chatId, chats.id))
    .innerJoin(
      bots,
      and(eq(bots.id, chatMembers.botId), eq(bots.userId, chats.userId))
    )
    .where(and(eq(chats.id, chatId), eq(chats.kind, "direct")))
    .limit(1)
  if (!bot?.sandboxId) throw new Error("Missing sandbox")
  return startBotSandbox(bot.id, bot.sandboxId)
}

type Sandbox = Awaited<ReturnType<typeof openSandbox>>

function hasDesktopContent(base64: string) {
  const { data, width, height } = decode(Buffer.from(base64, "base64"), {
    formatAsRGBA: false,
  })
  // Xvfb can display only the cursor while XFCE starts. Ignore JPEG noise
  // and require visible pixels across more than 0.1% of the frame.
  const threshold = width * height * 0.001
  let visible = 0
  for (let i = 0; i < data.length; i += 3) {
    if (Math.max(data[i], data[i + 1], data[i + 2]) > 12) {
      if (++visible > threshold) return true
    }
  }
  return false
}

async function sandboxPath(box: Sandbox, path: string) {
  if (path !== "~" && !path.startsWith("~/")) return path
  const home = await box.getUserHomeDir()
  if (!home) throw new Error("Missing sandbox home directory")
  return home + path.slice(1)
}

const path = z.string().min(1)
const point = {
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative(),
}

export function computerTools(chatId: string, connect = openSandbox) {
  // One queue per turn keeps simultaneous model calls in desktop order.
  let queue = Promise.resolve()
  let sandbox: Sandbox | undefined
  let desktopReady = false
  let firstFrame = true
  let connectedAt = 0

  function run<T>(
    signal: AbortSignal | undefined,
    action: (box: Sandbox) => Promise<T>,
    desktop = false
  ) {
    const result = queue.then(async () => {
      signal?.throwIfAborted()
      try {
        // Recheck the one-minute idle lease between steps, before issuing
        // potentially non-repeatable actions like typing or clicking.
        if (!sandbox || Date.now() - connectedAt >= 30_000) {
          sandbox = await connect(chatId)
          connectedAt = Date.now()
          desktopReady = false
        }
        if (desktop && !desktopReady) {
          await ensureDesktop(sandbox)
          desktopReady = true
          firstFrame = true
        }
        signal?.throwIfAborted()
        return await action(sandbox)
      } catch (error) {
        sandbox = undefined
        desktopReady = false
        signal?.throwIfAborted()
        console.warn("Sandbox operation failed", {
          type: error instanceof Error ? error.name : "Unknown",
          status:
            error instanceof Error && "statusCode" in error
              ? error.statusCode
              : undefined,
        })
        throw new Error(
          "Sandbox operation failed. Check the workspace and input before retrying."
        )
      }
    })
    queue = result.then(
      () => undefined,
      () => undefined
    )
    return result
  }

  function screen(description: string) {
    return tool({
      description,
      inputSchema: z.object({}),
      execute: (_, { abortSignal }) =>
        run(
          abortSignal,
          async (box) => {
            for (let attempt = 0; attempt < 6; attempt++) {
              if (attempt) await delay(500, undefined, { signal: abortSignal })
              const { screenshot } =
                await box.computerUse.screenshot.takeCompressed({
                  format: "jpeg",
                  quality: 75,
                  showCursor: true,
                })
              const base64 = screenshot?.replace(
                /^data:image\/jpeg;base64,/,
                ""
              )
              if (!base64 || (firstFrame && !hasDesktopContent(base64)))
                continue
              firstFrame = false
              return { base64 }
            }
            throw new Error("Desktop did not render a screenshot")
          },
          true
        ),
      toModelOutput: ({ output }) => ({
        type: "content",
        value: [
          {
            type: "file",
            mediaType: "image/jpeg",
            data: { type: "data", data: output.base64 },
          },
        ],
      }),
    })
  }

  return {
    openBrowser: tool({
      description:
        "Open a web URL in Chromium on the visible sandbox desktop. On first use this installs the missing Debian Chromium sandbox helper if needed. Inspect the page with viewScreen once it opens.",
      inputSchema: z.object({
        url: z.url({ protocol: /^https?$/ }),
      }),
      execute: ({ url }, { abortSignal }) =>
        run(
          abortSignal,
          async (box) => {
            // The stock Daytona image ships Chromium without its sandbox helper.
            // Keep Chromium's process isolation enabled.
            const setup = await box.process.executeCommand(
              "test -u /usr/lib/chromium/chrome-sandbox || (sudo -n apt-get update -qq && sudo -n apt-get install -y --no-remove --no-install-recommends chromium-sandbox)",
              undefined,
              undefined,
              120
            )
            if (setup.exitCode !== 0)
              return {
                error: "Chromium sandbox setup failed. Report the blocker.",
              }
            abortSignal?.throwIfAborted()
            const launch = await box.process.executeCommand(
              'nohup chromium --no-first-run --no-default-browser-check --disable-dev-shm-usage --start-maximized "$BROWSER_URL" </dev/null >/dev/null 2>&1 &',
              undefined,
              { DISPLAY: ":0", BROWSER_URL: url },
              10
            )
            if (launch.exitCode === 0) {
              for (let attempt = 0; attempt < 10; attempt++) {
                await delay(500, undefined, { signal: abortSignal })
                const { windows } = await box.computerUse.display.getWindows()
                const browser = windows?.find((window) =>
                  window.title?.endsWith(" - Chromium")
                )
                if (
                  browser &&
                  (browser.title !== "Untitled - Chromium" || attempt === 9)
                )
                  return { opened: true }
              }
            }
            return { error: "No Chromium window appeared. Check the desktop." }
          },
          true
        ),
    }),
    bash: tool({
      description:
        "Run a Bash command in the sandbox. Each call has a fresh shell and a 30 second timeout.",
      inputSchema: z.object({
        command: z.string().min(1),
        cwd: path.optional(),
      }),
      execute: ({ command, cwd }, { abortSignal }) =>
        run(abortSignal, async (box) => {
          const script = Buffer.from(command).toString("base64")
          const { exitCode, result } = await box.process.executeCommand(
            `bash -c "$(echo ${script} | base64 -d)"`,
            cwd && (await sandboxPath(box, cwd)),
            undefined,
            30
          )
          return {
            exitCode,
            output: result.slice(0, 16000),
            truncated: result.length > 16000,
          }
        }),
    }),
    readFile: tool({
      description: "Read a UTF-8 text file up to 64 KiB.",
      inputSchema: z.object({ path }),
      execute: ({ path }, { abortSignal }) =>
        run(abortSignal, async (box) => {
          const file = await sandboxPath(box, path)
          if ((await box.fs.getFileDetails(file)).size > 65536)
            return { error: "File too large. Read a range with bash." }
          return { text: (await box.fs.downloadFile(file)).toString("utf8") }
        }),
    }),
    writeFile: tool({
      description: "Create or replace a UTF-8 text file in the sandbox.",
      inputSchema: z.object({ path, text: z.string().max(65536) }),
      execute: ({ path, text }, { abortSignal }) =>
        run(abortSignal, async (box) => {
          await box.fs.uploadFile(
            Buffer.from(text),
            await sandboxPath(box, path)
          )
          return { path, bytes: Buffer.byteLength(text) }
        }),
    }),
    listFiles: tool({
      description: "List entries in a sandbox directory.",
      inputSchema: z.object({ path }),
      execute: ({ path }, { abortSignal }) =>
        run(abortSignal, async (box) => {
          const files = await box.fs.listFiles(await sandboxPath(box, path))
          return {
            total: files.length,
            entries: files
              .slice(0, 200)
              .map(({ name, isDir, size }) => ({ name, isDir, size })),
          }
        }),
    }),
    mouseClick: tool({
      description: "Click at screen pixel coordinates.",
      inputSchema: z.object({
        ...point,
        button: z.enum(["left", "right", "middle"]).optional(),
        double: z.boolean().optional(),
      }),
      execute: ({ x, y, button, double }, { abortSignal }) =>
        run(
          abortSignal,
          (box) => box.computerUse.mouse.click(x, y, button, double),
          true
        ),
    }),
    mouseMove: tool({
      description: "Move the pointer to screen pixel coordinates.",
      inputSchema: z.object(point),
      execute: ({ x, y }, { abortSignal }) =>
        run(abortSignal, (box) => box.computerUse.mouse.move(x, y), true),
    }),
    mouseScroll: tool({
      description: "Scroll at screen pixel coordinates.",
      inputSchema: z.object({
        ...point,
        direction: z.enum(["up", "down", "left", "right"]),
        amount: z.number().int().min(1).max(50),
      }),
      execute: ({ x, y, direction, amount }, { abortSignal }) =>
        run(
          abortSignal,
          async (box) => ({
            scrolled: await box.computerUse.mouse.scroll(
              x,
              y,
              direction,
              amount
            ),
          }),
          true
        ),
    }),
    keyboardType: tool({
      description: "Type literal text into the focused control.",
      inputSchema: z.object({ text: z.string().min(1).max(4096) }),
      execute: ({ text }, { abortSignal }) =>
        run(
          abortSignal,
          async (box) => {
            await box.computerUse.keyboard.type(text)
            return { typed: true }
          },
          true
        ),
    }),
    keyboardPress: tool({
      description: "Press one key (e.g. Return, Tab) with optional modifiers.",
      inputSchema: z.object({
        key: z.string().min(1),
        modifiers: z
          .array(z.enum(["ctrl", "shift", "alt", "super"]))
          .optional(),
      }),
      execute: ({ key, modifiers }, { abortSignal }) =>
        run(
          abortSignal,
          async (box) => {
            await box.computerUse.keyboard.press(key, modifiers)
            return { pressed: true }
          },
          true
        ),
    }),
    viewScreen: screen(
      "Inspect the desktop for your own reasoning. Hidden in chat."
    ),
    showScreen: screen(
      "Take a fresh screenshot and display it inline in chat. Use for user-requested screenshots, including after completing a task or when asked what is on screen."
    ),
  }
}
