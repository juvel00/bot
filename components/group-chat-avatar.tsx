import { cn } from "cn"

import { ChatAvatar } from "@/components/chat-avatar"
import type { ChatBot } from "@/db/schema"

const pair = [
  "left-0 top-1/2 -translate-y-1/2",
  "right-0 top-1/2 -translate-y-1/2",
]
const triangle = [
  "top-0 left-1/2 -translate-x-1/2",
  "bottom-0 left-0",
  "bottom-0 right-0",
]
const grid = ["top-0 left-0", "top-0 right-0", "bottom-0 left-0"]

export function GroupChatAvatar({
  bots,
  className,
}: {
  bots: ChatBot[]
  className?: string
}) {
  if (bots.length === 1)
    return <ChatAvatar seed={bots[0].avatar} className={className} />
  const positions =
    bots.length === 2 ? pair : bots.length === 3 ? triangle : grid
  const extra = bots.length - 3
  return (
    <span
      aria-hidden="true"
      className={cn(
        "@container relative inline-block size-8 shrink-0",
        className
      )}
    >
      {bots.slice(0, 3).map((bot, index) => (
        <ChatAvatar
          key={bot.id}
          seed={bot.avatar}
          className={cn(
            "absolute",
            positions[index],
            bots.length === 2 ? "size-3/5" : "size-1/2"
          )}
        />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            "absolute right-0 bottom-0 flex size-1/2 items-center justify-center rounded-full bg-muted leading-none font-semibold text-foreground tabular-nums",
            extra < 10 ? "text-[32cqw]" : "text-[24cqw]"
          )}
        >
          {extra}
        </span>
      )}
    </span>
  )
}
