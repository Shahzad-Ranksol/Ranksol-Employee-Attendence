import { defineConfig } from "drizzle-kit";

if (!process.env.EXTERNAL_DATABASE_URL && !process.env.DATABASE_URL) {
  throw new Error("EXTERNAL_DATABASE_URL or DATABASE_URL must be set");
}

export default defineConfig({
  out: "./migrations",
  schema: "./src/shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.EXTERNAL_DATABASE_URL || process.env.DATABASE_URL!,
  },
});
