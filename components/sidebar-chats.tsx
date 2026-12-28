"use client"

import Link from "next/link"
import { useParams } from "next/navigation"

import type { ChatSearchItem } from "@/components/chat-search"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

function revealChat(link: HTMLAnchorElement | null) {
  link?.scrollIntoView({ block: "nearest" })
}

export function SidebarChats({ items }: { items: ChatSearchItem[] }) {
  const { chatId } = useParams()
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenu
      aria-label="Chats"
      className="gap-1 group-data-[collapsible=icon]:items-center"
    >
      {items.map((chat) => {
        const active = chat.id === chatId

        return (
          <SidebarMenuItem key={chat.id}>
            <SidebarMenuButton
              isActive={active}
              render={
                <Link
                  ref={active ? revealChat : undefined}
                  href={chat.href}
                  onClick={() => setOpenMobile(false)}
                  aria-label={chat.name}
                  aria-current={active ? "page" : undefined}
                />
              }
              tooltip={chat.name}
              className="group-data-[collapsible=icon]:justify-center"
              size="lg"
            >
              {chat.content}
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}
