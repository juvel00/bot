"use client"

import { useEffect, useState } from "react"
import { SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { useSidebar } from "@/components/ui/sidebar"

export type ChatSearchItem = {
  id: string
  href: string
  name: string
  content: React.ReactNode
}

export function ChatSearch({ items }: { items: ChatSearchItem[] }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { state, isMobile, setOpenMobile } = useSidebar()
  const collapsed = !isMobile && state === "collapsed"

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        (event.key === "k" || event.key === "K") &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey
      ) {
        event.preventDefault()
        if (!event.repeat) setOpen((current) => !current)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={collapsed ? "icon" : "default"}
        aria-label="Search chats"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Meta+K Control+K"
        onClick={() => setOpen(true)}
        className={
          collapsed
            ? "self-center"
            : "h-8 w-full min-w-0 justify-start rounded-lg border border-input bg-transparent px-2.5 py-1 text-base font-normal text-muted-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
        }
      >
        <SearchIcon />
        {!collapsed && (
          <>
            Search
            <Kbd aria-hidden="true" className="ml-auto bg-transparent">
              ⌘K
            </Kbd>
          </>
        )}
      </Button>
      <CommandDialog
        className="dark"
        title="Search chats"
        description="Find a chat by bot name."
        open={open}
        onOpenChange={setOpen}
      >
        <Command
          filter={(_, search, keywords) =>
            keywords?.[0]?.toLowerCase().includes(search.trim().toLowerCase())
              ? 1
              : 0
          }
        >
          <CommandInput
            placeholder="Search chats..."
            aria-label="Search chats"
          />
          <CommandList>
            <CommandEmpty>No chats found.</CommandEmpty>
            <CommandGroup>
              {items.map((item) => (
                <CommandItem
                  key={item.id}
                  value={item.id}
                  keywords={[item.name]}
                  onSelect={() => {
                    setOpen(false)
                    setOpenMobile(false)
                    router.push(item.href)
                  }}
                >
                  {item.content}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
