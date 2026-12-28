"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, ShuffleIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { createBot, deleteBot, updateBot } from "@/action/bot"
import { ChatAvatar } from "@/components/chat-avatar"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useSidebar } from "@/components/ui/sidebar"
import { Textarea } from "@/components/ui/textarea"
import { insertBotSchema, type Bot, type BotInput } from "@/db/schema"

const presets = [
  {
    job: "Research assistant",
    instructions: "Summarize key findings, cite sources, and flag uncertainty.",
  },
  {
    job: "Code reviewer",
    instructions:
      "Review code for bugs and missing tests. Explain each issue and suggest a fix.",
  },
  {
    job: "Writing editor",
    instructions:
      "Improve clarity and flow while preserving my voice. Explain significant edits.",
  },
  {
    job: "Tutor",
    instructions:
      "Explain one step at a time, use examples, and check my understanding.",
  },
]

export type EditableBot = Pick<Bot, "id" | keyof BotInput>

type BotDialogProps = {
  bot?: EditableBot
  children?: React.ReactNode
}

export function BotDialog({ bot, children }: BotDialogProps) {
  const router = useRouter()
  const { setOpenMobile } = useSidebar()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()
  const [deleting, startDelete] = useTransition()
  const {
    control,
    register,
    reset,
    setValue,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BotInput>({
    resolver: zodResolver(insertBotSchema),
    defaultValues: { name: "", job: "", instructions: "", avatar: "" },
  })
  const avatar = useWatch({ control, name: "avatar" })

  function changeOpen(next: boolean) {
    if (isSubmitting || confirming || deleting) return
    if (next)
      reset({
        name: bot?.name ?? "",
        job: bot?.job ?? "",
        instructions: bot?.instructions ?? "",
        avatar: bot?.avatar ?? crypto.randomUUID(),
      })
    setOpen(next)
  }

  async function submit(values: BotInput) {
    try {
      const result = bot
        ? await updateBot(bot.id, values)
        : await createBot(values)
      if (result.error) {
        setError("root", { message: result.error })
        return
      }
      setOpen(false)
      toast.success(`${values.name} ${bot ? "updated" : "created"}`)
      if ("chatId" in result) {
        setOpenMobile(false)
        router.push(`/chats/${result.chatId}`)
      }
    } catch {
      setError("root", {
        message: `Couldn't ${bot ? "update" : "create"} the bot. Please try again.`,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {children ?? (
        <DialogTrigger render={<Button variant="secondary" />}>
          <PlusIcon data-icon="inline-start" />
          Create a new bot
        </DialogTrigger>
      )}
      <DialogContent className="dark max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{bot ? "Edit bot" : "New bot"}</DialogTitle>
          <DialogDescription>
            {bot
              ? "Update the bot’s face, name, job, or instructions."
              : "Give it a face, a name, and a job to do."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
          <fieldset
            disabled={isSubmitting}
            className="flex min-w-0 flex-col gap-4"
          >
            <div className="flex flex-wrap gap-2">
              {presets.map(({ job, instructions }) => (
                <Button
                  key={job}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    setValue("job", job, { shouldValidate: true })
                    setValue("instructions", instructions)
                  }}
                >
                  {job}
                </Button>
              ))}
            </div>
            <FieldGroup>
              <Field orientation="horizontal" className="items-start gap-3">
                <ChatAvatar seed={avatar} className="size-13 shrink-0" />
                <FieldContent>
                  <FieldTitle>Face</FieldTitle>
                  <FieldDescription>
                    Shuffle until you find one you like.
                  </FieldDescription>
                  <FieldError errors={[errors.avatar]} />
                </FieldContent>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setValue("avatar", crypto.randomUUID(), {
                      shouldValidate: true,
                    })
                  }
                >
                  <ShuffleIcon data-icon="inline-start" /> Shuffle
                </Button>
              </Field>
              {(["name", "job"] as const).map((key) => (
                <Field key={key} data-invalid={!!errors[key]}>
                  <FieldLabel htmlFor={key}>
                    {key === "name" ? "Name" : "Job"}
                  </FieldLabel>
                  <Input
                    id={key}
                    placeholder={key === "name" ? "Ada" : "Research assistant"}
                    aria-invalid={!!errors[key]}
                    {...register(key)}
                  />
                  <FieldError errors={[errors[key]]} />
                </Field>
              ))}
              <Field data-invalid={!!errors.instructions}>
                <FieldLabel htmlFor="instructions">
                  How it should work
                </FieldLabel>
                <Textarea
                  id="instructions"
                  className="min-h-24"
                  placeholder="Answer briefly, cite sources, and ask before running anything destructive."
                  aria-invalid={!!errors.instructions}
                  {...register("instructions")}
                />
                <FieldError errors={[errors.instructions]} />
              </Field>
            </FieldGroup>
          </fieldset>
          <FieldError>{errors.root?.message}</FieldError>
          <DialogFooter>
            {bot && (
              <AlertDialog
                open={confirming}
                onOpenChange={(next) => {
                  if (deleting) return
                  setDeleteError(undefined)
                  setConfirming(next)
                }}
              >
                <AlertDialogTrigger
                  render={<Button type="button" variant="destructive" />}
                  className="sm:mr-auto"
                  disabled={isSubmitting}
                >
                  Delete bot
                </AlertDialogTrigger>
                <AlertDialogContent className="dark">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="break-all">
                      Delete {bot.name}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes the bot and its direct chats.
                      Group chats will remain without this bot. This cannot be
                      undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <FieldError>{deleteError}</FieldError>
                  <AlertDialogFooter>
                    <AlertDialogCancel type="button" disabled={deleting}>
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      type="button"
                      variant="destructive"
                      disabled={deleting}
                      onClick={() => {
                        setDeleteError(undefined)
                        startDelete(async () => {
                          const { error } = await deleteBot(bot.id)
                          setDeleteError(error)
                        })
                      }}
                    >
                      {deleting ? "Deleting…" : "Delete bot"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                />
              }
            >
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {bot
                ? isSubmitting
                  ? "Saving…"
                  : "Save changes"
                : isSubmitting
                  ? "Creating…"
                  : "Create bot"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
