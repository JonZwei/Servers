import { defineConfig } from "drizzle-kit";
import process from "node:process";
import { loadEnvFile } from "node:process";
loadEnvFile();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DB_URL!,
  },
});
