"use server"

import { auth } from "@clerk/nextjs/server"
import {
  Daytona,
  DaytonaAuthenticationError,
  DaytonaNotFoundError,
} from "@daytona/sdk"
import { and, eq, inArray } from "drizzle-orm"
import { nanoid } from "nanoid"
import { refresh, revalidatePath } from "next/cache"
import { redirect, RedirectType } from "next/navigation"

import { db } from "@/db"
import {
  bots,
  chatMembers,
  chats,
  insertBotSchema,
  type BotInput,
} from "@/db/schema"
import { memoryPath } from "@/lib/daytona"

const daytona = new Daytona().v0

async function deleteSandbox(sandboxId: string) {
  try {
    const sandbox = await daytona.get(sandboxId)
    await daytona.delete(sandbox)
  } catch (error) {
    // A previous attempt may have deleted the sandbox before the DB write failed.
    if (!(error instanceof DaytonaNotFoundError)) throw error
  }
}

export async function createBot(input: BotInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to create a bot." }

  const result = insertBotSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  const botId = nanoid()
  const chatId = nanoid()
  let sandboxId: string | undefined
  try {
    const sandbox = await daytona.create({
      labels: { botId },
      // Stop even if the server exits before the explicit stop below.
      autoStopInterval: 1,
      autoDeleteInterval: -1,
    })
    sandboxId = sandbox.id
    await sandbox.fs.uploadFile(Buffer.alloc(0), await memoryPath(sandbox))
    await sandbox.stop()

    await db.batch([
      db.insert(bots).values({
        ...result.data,
        instructions: result.data.instructions || null,
        id: botId,
        userId,
        sandboxId,
      }),
      db.insert(chats).values({ id: chatId, userId }),
      db.insert(chatMembers).values({ chatId, botId }),
    ])
  } catch (error) {
    console.error("Bot creation failed", error instanceof Error && error.name)
    if (sandboxId) {
      await deleteSandbox(sandboxId).catch(() => {
        console.error("Failed to clean up Daytona sandbox", sandboxId)
      })
    }
    if (error instanceof DaytonaAuthenticationError) {
      return {
        error:
          "Daytona authentication failed. Check the server's Daytona v0 API key.",
      }
    }
    return { error: "Couldn't create the bot. Please try again." }
  }
  refresh()
  return { error: null, chatId }
}

export async function updateBot(botId: string, input: BotInput) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to edit a bot." }
  if (typeof botId !== "string" || !botId) return { error: "Bot not found." }

  const result = insertBotSchema.safeParse(input)
  if (!result.success) return { error: result.error.issues[0].message }

  const [updated] = await db
    .update(bots)
    .set({
      ...result.data,
      instructions: result.data.instructions || null,
    })
    .where(and(eq(bots.id, botId), eq(bots.userId, userId)))
    .returning({ id: bots.id })

  if (!updated) return { error: "Bot not found." }

  revalidatePath("/(dashboard)", "layout")
  return { error: null }
}

export async function deleteBot(botId: string) {
  const { userId } = await auth()
  if (!userId) return { error: "Sign in to delete a bot." }
  if (typeof botId !== "string" || !botId) return { error: "Bot not found." }

  const ownedBot = and(eq(bots.id, botId), eq(bots.userId, userId))
  const memberships = db
    .select({ chatId: chatMembers.chatId })
    .from(chatMembers)
    .innerJoin(bots, eq(chatMembers.botId, bots.id))
    .where(ownedBot)

  try {
    const [bot] = await db
      .select({ sandboxId: bots.sandboxId })
      .from(bots)
      .where(ownedBot)
    if (!bot) return { error: "Bot not found." }
    if (bot.sandboxId) await deleteSandbox(bot.sandboxId)

    const [, [deleted]] = await db.batch([
      db
        .delete(chats)
        .where(
          and(
            eq(chats.userId, userId),
            eq(chats.kind, "direct"),
            inArray(chats.id, memberships)
          )
        ),
      db.delete(bots).where(ownedBot).returning({ id: bots.id }),
    ])
    if (!deleted) return { error: "Bot not found." }
  } catch {
    return { error: "Couldn't delete the bot. Please try again." }
  }

  revalidatePath("/(dashboard)", "layout")
  redirect("/", RedirectType.replace)
}
