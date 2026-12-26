import "server-only"

import { drizzle } from "drizzle-orm/neon-http"

import * as schema from "./schema"

const url = process.env.DATABASE_URL
if (!url) {
  throw new Error("Set DATABASE_URL to the pooled Neon connection string.")
}

export const db = drizzle(url, { schema })
