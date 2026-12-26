import { sql } from "drizzle-orm"
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

export const todos = pgTable(
  "todos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("todos_user_created_idx").on(table.userId, table.createdAt),
    check("todos_title_not_blank", sql`${table.title} ~ '[^[:space:]]'`),
  ]
)

export type Todo = typeof todos.$inferSelect
export type NewTodo = typeof todos.$inferInsert
