"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

const DesktopContext = createContext<{
  open: boolean
  toggle: () => void
} | null>(null)

export function ChatDesktopProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <DesktopContext value={{ open, toggle: () => setOpen((value) => !value) }}>
      {children}
    </DesktopContext>
  )
}

export function useChatDesktop() {
  const desktop = useContext(DesktopContext)
  if (!desktop) throw new Error("useChatDesktop requires ChatDesktopProvider")
  return desktop
}

export function WhenDesktopOpen({ children }: { children: ReactNode }) {
  const { open } = useChatDesktop()
  return open ? children : null
}
