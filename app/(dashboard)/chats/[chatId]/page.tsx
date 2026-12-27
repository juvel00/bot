import { notFound } from "next/navigation"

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

  return (
    <div className="flex h-dvh min-w-0 flex-col">
      <ChatHeader bot={chat.bot} />
      <Chat key={chat.id} id={chat.id} name={chat.bot.name} />
    </div>
  )
}
