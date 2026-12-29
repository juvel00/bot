"use client"

import { useChat } from "@ai-sdk/react"
import type { ChatSessionPersistedState } from "@trigger.dev/sdk/chat"
import { useTriggerChatTransport } from "@trigger.dev/sdk/chat/react"
import { getToolName, isToolUIPart, type UIMessage } from "ai/ui"
import Image from "next/image"
import { useEffect, useState } from "react"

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
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectTrigger,
  PromptInputSelectValue,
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
import { ChatAvatar } from "@/components/chat-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SelectGroup } from "@/components/ui/select"
import type { ChatBot } from "@/db/schema"
import type { botChat } from "@/trigger/chat"

function ComputerCall({ part }: { part: ToolPart }) {
  const name = getToolName(part)
  if (name === "viewScreen" || name === "handoff") return null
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
  bots: ChatBot[]
  participants: ChatBot[]
  group: boolean
  initialMessages: UIMessage[]
  session?: ChatSessionPersistedState
}

function messageBot(message: UIMessage | undefined, bots: ChatBot[]) {
  const metadata = message?.metadata
  if (!metadata || typeof metadata !== "object" || !("botId" in metadata))
    return
  return bots.find((bot) => bot.id === metadata.botId)
}

export function Chat({
  id,
  bots,
  participants,
  group,
  initialMessages,
  session,
}: ChatProps) {
  const [selectedId, setSelectedId] = useState(bots[0].id)
  const selected = bots.find((bot) => bot.id === selectedId) ?? bots[0]
  const { id: botId, name } = selected
  const transport = useTriggerChatTransport<typeof botChat>({
    task: "bot-chat",
    clientData: { botId },
    startSession: ({ chatId }) => startChatSession(chatId, botId),
    accessToken: ({ chatId }) => mintChatAccessToken(chatId),
    sessions: session ? { [id]: session } : undefined,
  })
  const { messages, sendMessage, regenerate, status, stop, error } = useChat({
    id,
    transport,
    messages: initialMessages,
    resume: session?.isStreaming,
  })
  const [retried, setRetried] = useState(false)
  const overloaded =
    error && /high demand|model is overloaded/i.test(error.message)
  const interrupted =
    status === "error" && messages.at(-1)?.role === "assistant"
  const retryBotId =
    group && interrupted ? messageBot(messages.at(-1), bots)?.id : undefined
  const retrying = overloaded && retryBotId && !retried

  // Regenerate replaces the partial reply on both ends. Never replay desktop actions.
  useEffect(() => {
    if (!retrying || !retryBotId) return
    const timer = setTimeout(() => {
      setRetried(true)
      void regenerate({ metadata: { botId: retryBotId } })
    }, 2000)
    return () => clearTimeout(timer)
  }, [regenerate, retryBotId, retrying])

  const busy = status === "submitted" || status === "streaming"
  const replying =
    group && status === "streaming"
      ? messageBot(messages.at(-1), bots)
      : undefined

  return (
    <>
      <Conversation>
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.map((message) => {
            const bot = group ? messageBot(message, participants) : undefined
            const author = message.role === "assistant" ? bot : undefined
            const recipient = message.role === "user" ? bot : undefined
            return (
              <Message
                key={message.id}
                from={message.role}
                className={author ? "flex-row items-start gap-3" : undefined}
              >
                {author && (
                  <ChatAvatar
                    seed={author.avatar}
                    className="size-8 shrink-0"
                  />
                )}
                <MessageContent
                  className={
                    message.role === "assistant" ? "w-full" : undefined
                  }
                >
                  {author && <span className="font-medium">{author.name}</span>}
                  {message.parts.map((part, index) => {
                    if (isToolUIPart(part))
                      return <ComputerCall key={part.toolCallId} part={part} />
                    if (part.type !== "text") return null
                    return message.role === "assistant" ? (
                      <MessageResponse key={index}>{part.text}</MessageResponse>
                    ) : (
                      <span key={index} className="whitespace-pre-wrap">
                        {recipient && index === 0 && (
                          <Badge
                            variant="outline"
                            className="mr-2 max-w-full bg-background/60 pl-1 align-middle"
                          >
                            <ChatAvatar
                              seed={recipient.avatar}
                              className="size-4 shrink-0"
                            />
                            <span className="sr-only">To </span>
                            <span className="truncate">{recipient.name}</span>
                          </Badge>
                        )}
                        {part.text}
                      </span>
                    )
                  })}
                </MessageContent>
              </Message>
            )
          })}
          {busy && (
            <p role="status" className="text-sm text-muted-foreground">
              {replying?.name ?? name} is{" "}
              {status === "submitted" ? "thinking" : "working"}…
            </p>
          )}
          {retrying ? (
            <p role="status" className="text-sm text-muted-foreground">
              The model is busy. Retrying the reply…
            </p>
          ) : (
            error && (
              <div
                role="alert"
                className="flex items-center gap-2 text-sm text-destructive"
              >
                {overloaded
                  ? "The model is busy. Please try again in a moment."
                  : interrupted
                    ? "The reply was interrupted."
                    : "Couldn’t get a reply. Please try again."}
                {retryBotId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void regenerate({ metadata: { botId: retryBotId } })
                    }
                  >
                    Retry
                  </Button>
                )}
              </div>
            )
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="mx-auto w-full max-w-3xl p-4">
        <PromptInput
          onSubmit={({ text }) => {
            if (!busy && text.trim()) {
              setRetried(false)
              return sendMessage(
                { text: text.trim(), metadata: group ? { botId } : undefined },
                { metadata: { botId } }
              )
            }
          }}
        >
          <PromptInputTextarea
            aria-label={`Message ${name}`}
            placeholder={`Message ${name}…`}
            disabled={busy}
          />
          <PromptInputFooter className={group ? undefined : "justify-end"}>
            {group && (
              <PromptInputSelect
                value={botId}
                disabled={busy}
                onValueChange={(value) => {
                  if (typeof value === "string") setSelectedId(value)
                }}
              >
                <PromptInputSelectTrigger
                  aria-label="Choose a bot"
                  className="max-w-[75%] min-w-0"
                >
                  <PromptInputSelectValue className="min-w-0">
                    <ChatAvatar
                      seed={selected.avatar}
                      className="size-5 shrink-0"
                    />
                    <span className="truncate">{name}</span>
                  </PromptInputSelectValue>
                </PromptInputSelectTrigger>
                <PromptInputSelectContent
                  side="top"
                  align="start"
                  alignItemWithTrigger={false}
                  className="dark w-max max-w-[75vw]"
                >
                  <SelectGroup>
                    {bots.map((bot) => (
                      <PromptInputSelectItem key={bot.id} value={bot.id}>
                        <ChatAvatar
                          seed={bot.avatar}
                          className="size-5 shrink-0"
                        />
                        <span className="max-w-48 truncate">{bot.name}</span>
                      </PromptInputSelectItem>
                    ))}
                  </SelectGroup>
                </PromptInputSelectContent>
              </PromptInputSelect>
            )}
            <PromptInputSubmit
              status={status === "error" ? "ready" : status}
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
