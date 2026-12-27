"use client"

import { useChat } from "@ai-sdk/react"
import type { ChatSessionPersistedState } from "@trigger.dev/sdk/chat"
import { useTriggerChatTransport } from "@trigger.dev/sdk/chat/react"
import type { UIMessage } from "ai/ui"

import { mintChatAccessToken, startChatSession } from "@/action/chat"
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation"
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input"
import type { botChat } from "@/trigger/chat"

type ChatProps = {
  id: string
  name: string
  instructions: string
  initialMessages: UIMessage[]
  session?: ChatSessionPersistedState
}

export function Chat({
  id,
  name,
  instructions,
  initialMessages,
  session,
}: ChatProps) {
  const transport = useTriggerChatTransport<typeof botChat>({
    task: "bot-chat",
    clientData: { instructions },
    startSession: ({ chatId }) => startChatSession(chatId),
    accessToken: ({ chatId }) => mintChatAccessToken(chatId),
    sessions: session ? { [id]: session } : undefined,
  })
  const { messages, sendMessage, status, stop, error } = useChat({
    id,
    transport,
    messages: initialMessages,
    resume: session?.isStreaming,
  })
  const busy = status === "submitted" || status === "streaming"

  return (
    <>
      <Conversation>
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                {message.parts.map((part, index) => {
                  if (part.type !== "text") return null
                  return message.role === "assistant" ? (
                    <MessageResponse key={index}>{part.text}</MessageResponse>
                  ) : (
                    <span key={index} className="whitespace-pre-wrap">
                      {part.text}
                    </span>
                  )
                })}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && (
            <p role="status" className="text-sm text-muted-foreground">
              {name} is thinking…
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              Couldn’t get a reply. Please try again.
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="mx-auto w-full max-w-3xl p-4">
        <PromptInput
          onSubmit={({ text }) => {
            if (!busy && text.trim()) return sendMessage({ text: text.trim() })
          }}
        >
          <PromptInputTextarea
            aria-label={`Message ${name}`}
            placeholder={`Message ${name}…`}
            disabled={busy}
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit
              status={status}
              onStop={() => {
                void stop()
                void transport.stopGeneration(id)
              }}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </>
  )
}
