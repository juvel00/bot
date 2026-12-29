import { defaultStorage } from "@trigger.dev/sdk/ai"
import { notFound } from "next/navigation"

import { getUserBots } from "@/queries/bots"
import { mintChatAccessToken } from "@/action/chat"
import { getChat } from "@/chats/queries"
import { Chat } from "@/components/chat"
import { ChatDesktopProvider, WhenDesktopOpen } from "@/components/chat-desktop"
import { ChatHeader } from "@/components/chat-header"
import { DesktopPreview } from "@/components/desktop-preview"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"

export default async function Page({
  params,
}: {
  params: Promise<{ chatId: string }>
}) {
  const { chatId } = await params
  const chat = await getChat(chatId)

  if (!chat) notFound()

  const [{ messages, cursors }, availableBots] = await Promise.all([
    defaultStorage.load({
      chatId,
      clientData: undefined,
    }),
    chat.kind === "group" ? getUserBots() : chat.bots,
  ])
  const session = messages.length
    ? {
        publicAccessToken: await mintChatAccessToken(chatId),
        lastEventId: cursors?.lastOutEventId,
        isStreaming: messages.at(-1)?.role === "user",
      }
    : undefined

  const conversation = (
    <Chat
      key={chat.id}
      id={chat.id}
      bots={chat.bots}
      group={chat.kind === "group"}
      participants={availableBots}
      initialMessages={messages}
      session={session}
    />
  )

  if (chat.kind === "group")
    return (
      <div className="flex h-dvh min-w-0 flex-col">
        <ChatHeader
          id={chat.id}
          availableBots={availableBots}
          name={chat.name}
          bots={chat.bots}
        />
        {conversation}
      </div>
    )

  return (
    <ChatDesktopProvider key={chat.id}>
      <ResizablePanelGroup
        orientation="horizontal"
        style={{ height: "100dvh" }}
      >
        <ResizablePanel id="chat" minSize="35%" className="flex flex-col">
          <ChatHeader bot={chat.bot} />
          {conversation}
        </ResizablePanel>
        <WhenDesktopOpen>
          <ResizableHandle />
          <ResizablePanel id="chat-desktop" defaultSize="50%" minSize="20%">
            <DesktopPreview chatId={chat.id} />
          </ResizablePanel>
        </WhenDesktopOpen>
      </ResizablePanelGroup>
    </ChatDesktopProvider>
  )
}
