import { Daytona } from "@daytona/sdk"

export async function getBotSandbox(botId: string, sandboxId: string) {
  const sandbox = await new Daytona().v0.get(sandboxId)
  if (sandbox.labels?.botId !== botId) throw new Error("Sandbox mismatch")
  return sandbox
}

type BotSandbox = Awaited<ReturnType<typeof getBotSandbox>>

export async function memoryPath(sandbox: BotSandbox) {
  const home = await sandbox.getUserHomeDir()
  if (!home) throw new Error("Missing sandbox home directory")
  return `${home}/MEMORY.md`
}

async function readNotes(sandbox: BotSandbox, path: string) {
  const info = await sandbox.fs.getFileDetails(path).catch((error: unknown) => {
    if (error instanceof Error && error.name === "DaytonaFileNotFoundError")
      return null
    throw error
  })
  if (!info) return ""
  const { size } = info
  if (size > 65536) throw new Error("Memory file too large")
  return size ? (await sandbox.fs.downloadFile(path)).toString("utf8") : ""
}

export async function readBotMemory(botId: string, sandboxId: string) {
  const sandbox = await startBotSandbox(botId, sandboxId)
  return readNotes(sandbox, await memoryPath(sandbox))
}

export async function setBotMemory(
  botId: string,
  sandboxId: string,
  key: string,
  value: string | null
) {
  const sandbox = await startBotSandbox(botId, sandboxId)
  const path = await memoryPath(sandbox)
  const notes = await readNotes(sandbox, path)
  const prefix = `- ${key}: `
  const lines = notes.split("\n").filter((line) => !line.startsWith(prefix))
  if (lines.at(-1) === "") lines.pop()
  if (value !== null) lines.push(prefix + value)
  const next = lines.length ? lines.join("\n") + "\n" : ""
  if (Buffer.byteLength(next) > 65536) throw new Error("Memory file too large")
  await sandbox.fs.uploadFile(Buffer.from(next), path)
  if ((await sandbox.fs.downloadFile(path)).toString("utf8") !== next)
    throw new Error("Memory verification failed")
  return next
}

async function wakeSandbox(sandbox: BotSandbox) {
  try {
    await sandbox.start()
  } catch (error) {
    // The chat worker and the preview can wake the same sandbox together.
    await sandbox.refreshData()
    if (sandbox.state === "starting") await sandbox.waitUntilStarted()
    else if (sandbox.state !== "started") throw error
  }
}

export async function startBotSandbox(botId: string, sandboxId: string) {
  const sandbox = await getBotSandbox(botId, sandboxId)
  if (sandbox.state === "stopping") await sandbox.waitUntilStopped()
  if (sandbox.state === "starting") await sandbox.waitUntilStarted()
  else if (sandbox.state === "started") await sandbox.refreshActivity()
  else await wakeSandbox(sandbox)
  return sandbox
}

export async function ensureDesktop(sandbox: BotSandbox) {
  const computer = sandbox.computerUse
  if ((await computer.getStatus()).status === "active") return
  try {
    await computer.start()
  } catch (error) {
    if ((await computer.getStatus()).status !== "active") throw error
  }
}
