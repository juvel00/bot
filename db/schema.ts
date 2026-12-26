import { pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { createInsertSchema } from "drizzle-zod"
import { nanoid } from "nanoid"
import { z } from "zod"

export const bots = pgTable("bots", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  avatar: text("avatar")
    .notNull()
    .$defaultFn(() => nanoid()),
  job: text("job").notNull(),
  instructions: text("instructions"),
  sandboxId: text("sandbox_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const insertBotSchema = createInsertSchema(bots, {
  name: z.string().trim().min(1, "Enter a name."),
  job: z.string().trim().min(1, "Enter a job."),
  avatar: z.string().trim().min(1, "Shuffle to choose a face."),
  instructions: z.string().trim().optional(),
}).pick({ name: true, job: true, avatar: true, instructions: true })

export type BotInput = z.infer<typeof insertBotSchema>
export type Bot = typeof bots.$inferSelect
export type NewBot = typeof bots.$inferInsert
