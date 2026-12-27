import { defaultStorage } from "@trigger.dev/sdk/ai"
import { notFound } from "next/navigation"

import { mintChatAccessToken } from "@/action/chat"
import { getChat } from "@/chats/queries"
import { Chat } from "@/components/chat"
import { ChatHeader } from "@/components/chat-header"

export default async function Page({
  params,
}: {
  params: Promise<{ chatId: string }>
}) {
  const { chatId } = await params
  const chat = await getChat(chatId)

  if (!chat) notFound()

  const { messages, cursors } = await defaultStorage.load({
    chatId,
    clientData: undefined,
  })
  const session = messages.length
    ? {
        publicAccessToken: await mintChatAccessToken(chatId),
        lastEventId: cursors?.lastOutEventId,
        isStreaming: messages.at(-1)?.role === "user",
      }
    : undefined

  return (
    <div className="flex h-dvh min-w-0 flex-col">
      <ChatHeader bot={chat.bot} />
      <Chat
        key={chat.id}
        id={chat.id}
        name={chat.bot.name}
        instructions={chat.instructions}
        initialMessages={messages}
        session={session}
      />
    </div>
  )
}
