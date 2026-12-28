"use client"

import { useChat } from "@ai-sdk/react"
import type { ChatSessionPersistedState } from "@trigger.dev/sdk/chat"
import { useTriggerChatTransport } from "@trigger.dev/sdk/chat/react"
import { getToolName, isToolUIPart, type UIMessage } from "ai/ui"
import Image from "next/image"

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
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
  type ToolPart,
} from "@/components/ai-elements/tool"
import type { botChat } from "@/trigger/chat"

function ComputerCall({ part }: { part: ToolPart }) {
  const name = getToolName(part)
  if (name === "viewScreen") return null
  const screen = name === "showScreen"
  const output = part.output
  const failed =
    output !== null &&
    typeof output === "object" &&
    (("exitCode" in output && output.exitCode !== 0) ||
      ("error" in output && typeof output.error === "string") ||
      ("scrolled" in output && output.scrolled === false))
  const title = name.replace(/([A-Z])/g, " $1").toLowerCase()
  return (
    <div className="min-w-0">
      <Tool>
        <ToolHeader
          type="dynamic-tool"
          toolName={name}
          title={title.charAt(0).toUpperCase() + title.slice(1)}
          state={failed ? "output-error" : part.state}
        />
        <ToolContent className="max-h-80 overflow-auto">
          {part.input !== undefined && <ToolInput input={part.input} />}
          <ToolOutput
            output={screen ? undefined : output}
            errorText={part.errorText}
          />
        </ToolContent>
      </Tool>
      {screen &&
      part.state === "output-available" &&
      output &&
      typeof output === "object" &&
      "base64" in output &&
      typeof output.base64 === "string" ? (
        <Image
          unoptimized
          width={1280}
          height={720}
          className="h-auto w-full rounded-md border"
          alt="Sandbox desktop"
          src={`data:image/jpeg;base64,${output.base64}`}
        />
      ) : null}
    </div>
  )
}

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
              <MessageContent
                className={message.role === "assistant" ? "w-full" : undefined}
              >
                {message.parts.map((part, index) => {
                  if (isToolUIPart(part))
                    return <ComputerCall key={part.toolCallId} part={part} />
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
          {busy && (
            <p role="status" className="text-sm text-muted-foreground">
              {name} is {status === "submitted" ? "thinking" : "working"}…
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
