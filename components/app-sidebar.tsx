import { UserButton } from "@clerk/nextjs"
import { formatDistanceToNowStrict } from "date-fns"
import { PlusIcon, UsersIcon } from "lucide-react"
import Link from "next/link"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { ChatSearch } from "@/components/chat-search"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { getUserChats } from "@/queries/bots"

export async function AppSidebar() {
  const chats = await getUserChats()
  const items = chats.map((chat) => ({
    id: chat.id,
    href: `/chats/${chat.id}`,
    name: chat.name,
    content: (
      <>
        <ChatAvatar
          seed={chat.avatar}
          className="shrink-0 group-data-[collapsible=icon]:size-5"
        />
        <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{chat.name}</span>
            <time
              dateTime={chat.lastMessageAt.toISOString()}
              className="shrink-0 text-xs text-muted-foreground"
            >
              {formatDistanceToNowStrict(chat.lastMessageAt)}
            </time>
          </div>
          {chat.lastMessagePreview && (
            <p className="truncate text-xs text-muted-foreground">
              {chat.lastMessagePreview}
            </p>
          )}
        </div>
      </>
    ),
  }))

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex justify-end group-data-[collapsible=icon]:justify-center">
          <BotDialog>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon" aria-label="Create" />
                }
              >
                <PlusIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="dark w-52">
                <DropdownMenuGroup>
                  <DialogTrigger
                    nativeButton={false}
                    render={<DropdownMenuItem />}
                  >
                    <PlusIcon className="text-muted-foreground" />
                    Create new bot
                  </DialogTrigger>
                  <DropdownMenuItem>
                    <UsersIcon className="text-muted-foreground" />
                    Create group chat
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </BotDialog>
        </div>
        <ChatSearch items={items} />
      </SidebarHeader>
      <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu
              aria-label="Chats"
              className="gap-1 group-data-[collapsible=icon]:items-center"
            >
              {items.map((chat) => (
                <SidebarMenuItem key={chat.id}>
                  <SidebarMenuButton
                    render={<Link href={chat.href} aria-label={chat.name} />}
                    tooltip={chat.name}
                    className="group-data-[collapsible=icon]:justify-center"
                    size="lg"
                  >
                    {chat.content}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<div />}
              size="lg"
              className="p-0 focus-within:ring-2"
            >
              <UserButton
                showName
                appearance={{
                  elements: {
                    rootBox: "size-full min-w-0",
                    userButtonTrigger:
                      "size-full! justify-start! rounded-md! p-2! text-inherit! group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:p-0!",
                    userButtonBox: "min-w-0 gap-2!",
                    userButtonAvatarBox:
                      "order-first size-8! shrink-0 group-data-[collapsible=icon]:size-5!",
                    userButtonOuterIdentifier:
                      "truncate ps-0! text-sm! font-medium! text-inherit! group-data-[collapsible=icon]:hidden!",
                  },
                }}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
