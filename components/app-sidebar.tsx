import { UserButton } from "@clerk/nextjs"
import { formatDistanceToNowStrict } from "date-fns"

import { ChatAvatar } from "@/components/chat-avatar"
import { ChatSearch } from "@/components/chat-search"
import { SidebarChats } from "@/components/sidebar-chats"
import { CreateChatMenu } from "@/components/group-chat-dialog"
import { GroupChatAvatar } from "@/components/group-chat-avatar"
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
        {chat.kind === "group" ? (
          <GroupChatAvatar
            bots={chat.bots}
            className="group-data-[collapsible=icon]:size-5"
          />
        ) : (
          <ChatAvatar
            seed={chat.bots[0].avatar}
            className="size-8 shrink-0 group-data-[collapsible=icon]:size-5"
          />
        )}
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
          <CreateChatMenu
            bots={chats.flatMap((chat) =>
              chat.kind === "direct" ? chat.bots : []
            )}
          />
        </div>
        <ChatSearch items={items} />
      </SidebarHeader>
      <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarChats items={items} />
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
