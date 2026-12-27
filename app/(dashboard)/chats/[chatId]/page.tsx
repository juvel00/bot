import { notFound } from "next/navigation"

import { getChat } from "@/chats/queries"
import { ChatHeader } from "@/components/chat-header"

export default async function Page({
  params,
}: {
  params: Promise<{ chatId: string }>
}) {
  const { chatId } = await params
  const chat = await getChat(chatId)

  if (!chat) notFound()

  return <ChatHeader bot={chat.bot} />
}
