"use client"

import { useChat } from "@ai-sdk/react"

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

export function Chat({ id, name }: { id: string; name: string }) {
  const { messages, sendMessage, status, stop, error } = useChat({ id })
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
            <PromptInputSubmit status={status} onStop={stop} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </>
  )
}
