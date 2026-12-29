"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type RFB from "@novnc/novnc"
import { MaximizeIcon, MinimizeIcon } from "lucide-react"

import { connectDesktop, keepDesktopAlive } from "@/action/desktop"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

type Connection = { client: RFB; surface: HTMLDivElement }

export function DesktopPreview({ chatId }: { chatId: string }) {
  const preview = useRef<HTMLDivElement>(null)
  const connection = useRef<Connection | null>(null)
  const [dialogHost, setDialogHost] = useState<HTMLDivElement | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [status, setStatus] = useState<"connecting" | "ready" | "error">(
    "connecting"
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let disposed = false
    let heartbeat: number | undefined
    let timeout: number | undefined

    function disconnect() {
      window.clearInterval(heartbeat)
      window.clearTimeout(timeout)
      const current = connection.current
      connection.current = null
      current?.client.removeEventListener("disconnect", fail)
      current?.client.disconnect()
      current?.surface.remove()
    }

    function fail() {
      if (disposed) return
      disconnect()
      setStatus("error")
    }

    async function connect() {
      const { default: Client } = await import("@novnc/novnc")
      if (disposed) return
      const url = await connectDesktop(chatId)
      if (disposed) return
      if (!url || !preview.current) return fail()

      const surface = document.createElement("div")
      surface.className = "size-full overflow-hidden"
      const client = new Client(surface, url, { wsProtocols: ["binary"] })
      connection.current = { client, surface }
      preview.current.appendChild(surface)
      client.scaleViewport = true
      client.viewOnly = true
      client.background = "transparent"
      timeout = window.setTimeout(fail, 20_000)
      client.addEventListener("disconnect", fail)
      client.addEventListener("connect", () => {
        if (disposed || connection.current?.client !== client) return
        window.clearTimeout(timeout)
        setStatus("ready")
        // Bot sandboxes auto-stop after one minute of inactivity.
        heartbeat = window.setInterval(async () => {
          if (document.hidden) return
          const alive = await keepDesktopAlive(chatId).catch(() => false)
          if (!alive && connection.current?.client === client) fail()
        }, 25_000)
      })
    }

    void connect().catch(fail)
    return () => {
      disposed = true
      disconnect()
    }
  }, [chatId, attempt])

  useLayoutEffect(() => {
    // Move noVNC's own DOM subtree, keeping its canvas and socket intact.
    const current = connection.current
    const host = fullscreen ? dialogHost : preview.current
    if (status !== "ready" || !current || !host) return
    if (current.surface.parentNode !== host) host.appendChild(current.surface)
    current.client.viewOnly = !fullscreen
    if (fullscreen) current.client.focus({ preventScroll: true })
  }, [dialogHost, fullscreen, status])

  const feedback =
    status === "connecting" ? (
      <div
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Spinner /> Connecting to desktop…
      </div>
    ) : status === "error" ? (
      <div className="flex flex-col items-center gap-3 p-4 text-center text-sm">
        <p role="alert">Couldn’t connect to the desktop.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setStatus("connecting")
            setAttempt((value) => value + 1)
          }}
        >
          Reconnect
        </Button>
      </div>
    ) : null

  return (
    <Dialog
      open={fullscreen}
      disablePointerDismissal
      onOpenChange={(open, details) => {
        if (!open && details.reason !== "close-press") {
          details.cancel()
          return
        }
        setFullscreen(open)
      }}
    >
      <div className="relative flex size-full items-center justify-center overflow-hidden bg-muted/30">
        <div
          ref={preview}
          className="pointer-events-none absolute inset-0"
          inert
        />
        {!fullscreen && feedback}
        {status === "ready" && (
          <DialogTrigger
            aria-label="Open desktop in fullscreen"
            className="group absolute inset-0 cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="absolute top-3 right-3 rounded-md bg-background/90 p-2 shadow-sm">
              <MaximizeIcon className="size-4" />
            </span>
          </DialogTrigger>
        )}
      </div>
      <DialogContent
        className="dark flex h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none"
        showCloseButton={false}
        initialFocus={false}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
          <DialogTitle>Desktop</DialogTitle>
          <DialogDescription className="sr-only">
            Keyboard and pointer input control the sandbox. Use Exit fullscreen
            to return to chat.
          </DialogDescription>
          <DialogClose
            render={<Button type="button" variant="ghost" size="sm" />}
          >
            <MinimizeIcon data-icon="inline-start" />
            Exit fullscreen
          </DialogClose>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center">
          <div
            ref={setDialogHost}
            className="absolute inset-0 empty:pointer-events-none"
          />
          {fullscreen && feedback}
        </div>
      </DialogContent>
    </Dialog>
  )
}
