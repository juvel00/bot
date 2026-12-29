"use client"

import { MonitorIcon } from "lucide-react"

import { BotDialog, type EditableBot } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { useChatDesktop } from "@/components/chat-desktop"
import { GroupChatAvatar } from "@/components/group-chat-avatar"
import { GroupChatDialog } from "@/components/group-chat-dialog"
import type { ChatBot } from "@/db/schema"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import { SidebarTrigger } from "@/components/ui/sidebar"

type ChatHeaderProps =
  | { bot: EditableBot }
  | { id: string; bots: ChatBot[]; availableBots: ChatBot[]; name: string }

export function ChatHeader(props: ChatHeaderProps) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
      <SidebarTrigger className="md:hidden" />
      {"bot" in props ? (
        <DirectHeader bot={props.bot} />
      ) : (
        <GroupChatDialog
          key={props.id}
          bots={props.availableBots}
          group={{
            id: props.id,
            name: props.name,
            botIds: props.bots.map((bot) => bot.id),
          }}
        >
          <DialogTrigger
            render={<Button type="button" variant="ghost" />}
            aria-label={`Edit ${props.name}`}
            className="-ml-2 min-w-0 shrink gap-2 px-2"
          >
            <GroupChatAvatar bots={props.bots} className="size-5" />
            <span className="truncate">{props.name}</span>
          </DialogTrigger>
        </GroupChatDialog>
      )}
    </header>
  )
}

function DirectHeader({ bot }: { bot: EditableBot }) {
  const { open, toggle } = useChatDesktop()
  return (
    <>
      <BotDialog key={bot.id} bot={bot}>
        <DialogTrigger
          render={<Button type="button" variant="ghost" />}
          aria-label={`Edit ${bot.name}`}
          className="-ml-2 min-w-0 shrink gap-2 px-2"
        >
          <ChatAvatar seed={bot.avatar} className="size-5 shrink-0" />
          <span className="truncate">{bot.name}</span>
        </DialogTrigger>
      </BotDialog>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="ml-auto"
        aria-label="Desktop"
        aria-expanded={open}
        aria-controls={open ? "chat-desktop" : undefined}
        onClick={toggle}
      >
        <MonitorIcon />
      </Button>
    </>
  )
}
