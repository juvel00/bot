import { google } from "@ai-sdk/google"
import { chat } from "@trigger.dev/sdk/ai"
import { z } from "zod"

export const botChat = chat.agent({
  id: "bot-chat",
  clientDataSchema: z.object({ instructions: z.string() }),
  run: async ({ messages, clientData, signal, streamText }) =>
    streamText({
      model: google("gemini-3.5-flash-lite"),
      instructions: clientData?.instructions,
      messages,
      abortSignal: signal,
    }),
})
