import { google } from "@ai-sdk/google"
import {
  createUIMessageStreamResponse,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai"

import { getChat } from "@/chats/queries"

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (typeof body?.id !== "string") return new Response(null, { status: 400 })

  const chat = await getChat(body.id)
  if (!chat) return new Response(null, { status: 404 })

  const messages = await safeValidateUIMessages({ messages: body.messages })
  if (!messages.success || messages.data.at(-1)?.role !== "user") {
    return new Response(null, { status: 400 })
  }

  const { name, job, instructions } = chat.bot
  const result = streamText({
    model: google("gemini-3.5-flash-lite"),
    instructions: [`You are ${name}. Your job: ${job}`, instructions]
      .filter(Boolean)
      .join("\n"),
    messages: messages.data
      .filter(({ role }) => role !== "system")
      .map(({ role, parts }) => ({
        role,
        content: parts
          .filter((part) => part.type === "text")
          .map((part) => part.text)
          .join(""),
      }))
      .filter(({ content }) => content.trim()),
    abortSignal: request.signal,
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}
