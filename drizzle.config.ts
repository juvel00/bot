import { loadEnvConfig } from "@next/env"
import { defineConfig } from "drizzle-kit"

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production")

const url = process.env.DATABASE_URL_UNPOOLED

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  ...(url && { dbCredentials: { url } }),
})
