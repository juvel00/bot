"use client"

import { useState } from "react"
import { Dialog as BaseDialog } from "@base-ui/react/dialog"
import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon, UsersIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { createGroupChat } from "@/action/group-chat"
import { BotDialog } from "@/components/bot-dialog"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useSidebar } from "@/components/ui/sidebar"
import {
  insertGroupChatSchema,
  type ChatBot,
  type GroupChatInput,
} from "@/db/schema"

export function CreateChatMenu({ bots }: { bots: ChatBot[] }) {
  const [groupDialog] = useState(() => BaseDialog.createHandle())
  return (
    <>
      <BotDialog>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Create"
              />
            }
          >
            <PlusIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="dark w-52">
            <DropdownMenuGroup>
              <DialogTrigger nativeButton={false} render={<DropdownMenuItem />}>
                <PlusIcon className="text-muted-foreground" />
                Create new bot
              </DialogTrigger>
              <DialogTrigger
                handle={groupDialog}
                nativeButton={false}
                render={<DropdownMenuItem />}
              >
                <UsersIcon className="text-muted-foreground" />
                Create a groupchat
              </DialogTrigger>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </BotDialog>
      <GroupChatDialog bots={bots} handle={groupDialog} />
    </>
  )
}

function GroupChatDialog({
  bots,
  handle,
}: {
  bots: ChatBot[]
  handle: ReturnType<typeof BaseDialog.createHandle>
}) {
  const router = useRouter()
  const { setOpenMobile } = useSidebar()
  const [open, setOpen] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GroupChatInput>({
    resolver: zodResolver(insertGroupChatSchema),
    defaultValues: { name: "", botIds: [] },
  })

  async function submit(values: GroupChatInput) {
    try {
      const result = await createGroupChat(values)
      if (result.error) {
        setError("root", { message: result.error })
        return
      }
      setOpen(false)
      setOpenMobile(false)
      toast.success(`${values.name} created`)
      router.push(`/chats/${result.chatId}`)
    } catch {
      setError("root", {
        message: "Couldn't create the group chat. Please try again.",
      })
    }
  }

  return (
    <Dialog
      handle={handle}
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return
        if (next) reset()
        setOpen(next)
      }}
    >
      <DialogContent
        className="dark max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
        showCloseButton={!isSubmitting}
      >
        <DialogHeader>
          <DialogTitle>New group chat</DialogTitle>
          <DialogDescription>
            Name the group and pick which bots are in it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-5">
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="group-name">Name</FieldLabel>
              <Input
                id="group-name"
                placeholder="Weekend plans"
                {...register("name")}
                aria-invalid={!!errors.name}
                disabled={isSubmitting}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Controller
              control={control}
              name="botIds"
              render={({ field, fieldState }) => (
                <FieldSet className="min-w-0 gap-2">
                  <FieldLegend variant="label">Bots</FieldLegend>
                  {bots.length < 2 && (
                    <FieldDescription>
                      Create at least two bots to start a group chat.
                    </FieldDescription>
                  )}
                  <FieldGroup className="max-h-[40dvh] gap-0 overflow-y-auto p-1">
                    {bots.map((bot, index) => (
                      <Field
                        key={bot.id}
                        orientation="horizontal"
                        data-invalid={fieldState.invalid}
                        className="gap-3"
                      >
                        <Checkbox
                          id={`member-${bot.id}`}
                          ref={index === 0 ? field.ref : undefined}
                          disabled={isSubmitting}
                          checked={field.value.includes(bot.id)}
                          aria-invalid={fieldState.invalid}
                          onBlur={field.onBlur}
                          onCheckedChange={(checked) =>
                            field.onChange(
                              checked
                                ? [...field.value, bot.id]
                                : field.value.filter((id) => id !== bot.id)
                            )
                          }
                        />
                        <FieldLabel
                          htmlFor={`member-${bot.id}`}
                          className="min-w-0 cursor-pointer items-center gap-3 py-2"
                        >
                          <ChatAvatar
                            seed={bot.avatar}
                            className="size-5 shrink-0"
                          />
                          <span className="truncate">{bot.name}</span>
                        </FieldLabel>
                      </Field>
                    ))}
                  </FieldGroup>
                  <FieldError errors={[fieldState.error]} />
                </FieldSet>
              )}
            />
            <FieldError errors={[errors.root]} />
          </FieldGroup>
          <DialogFooter>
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
            <Button type="submit" disabled={isSubmitting || bots.length < 2}>
              {isSubmitting ? "Creating…" : "Create group"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
