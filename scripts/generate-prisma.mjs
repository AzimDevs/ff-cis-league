#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const isVercel = process.env.VERCEL === "1" || process.env.VERCEL === "true";
const schema = resolve(
  root,
  "prisma",
  isVercel ? "schema.postgres.prisma" : "schema.prisma",
);

if (isVercel && !process.env.DATABASE_URL) {
  throw new Error("Vercel deployments require DATABASE_URL pointing to PostgreSQL.");
}

const prismaCli = resolve(root, "node_modules", "prisma", "build", "index.js");
const result = spawnSync(
  process.execPath,
  [prismaCli, "generate", "--schema", schema],
  { cwd: root, stdio: "inherit" },
);

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

if (isVercel && process.env.VERCEL_ENV === "production") {
  const migration = spawnSync(
    process.execPath,
    [prismaCli, "migrate", "deploy", "--schema", schema],
    { cwd: root, stdio: "inherit" },
  );

  if (migration.error) throw migration.error;
  if (migration.status !== 0) process.exit(migration.status ?? 1);
}
