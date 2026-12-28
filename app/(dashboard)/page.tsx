import { auth } from "@clerk/nextjs/server"

import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { SidebarTrigger } from "@/components/ui/sidebar"

export default async function Page() {
  await auth.protect()

  return (
    <>
      <SidebarTrigger className="m-2 md:hidden" />
      <Empty>
        <EmptyHeader>
          <ChatAvatar seed={crypto.randomUUID()} className="mb-4" />
          <EmptyTitle role="heading" aria-level={1}>
            Start a conversation
          </EmptyTitle>
          <EmptyDescription>
            Choose a chat from the sidebar or create a bot with its own name,
            job, and workspace.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <BotDialog />
        </EmptyContent>
      </Empty>
    </>
  )
}
