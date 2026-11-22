#!/usr/bin/env node
/**
 * Switches the active Prisma datasource between local SQLite and deploy Postgres.
 *
 *   node scripts/use-db.mjs save     # sync variants from the current schema.prisma
 *   node scripts/use-db.mjs pg       # activate postgresql for Vercel deploy
 *   node scripts/use-db.mjs sqlite   # activate sqlite for local development
 *
 * The active file is always prisma/schema.prisma; the variants live next to it.
 */
import { copyFileSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const active = resolve(root, "prisma/schema.prisma");
const sqliteVariant = resolve(root, "prisma/schema.sqlite.prisma");
const pgVariant = resolve(root, "prisma/schema.postgres.prisma");

const mode = process.argv[2];

if (!mode || !["save", "pg", "sqlite"].includes(mode)) {
  console.error("Usage: node scripts/use-db.mjs <save|pg|sqlite>");
  process.exit(1);
}

if (mode === "pg" && !existsSync(pgVariant)) {
  console.error("prisma/schema.postgres.prisma is missing — run `save` first.");
  process.exit(1);
}
if (mode === "sqlite" && !existsSync(sqliteVariant)) {
  console.error("prisma/schema.sqlite.prisma is missing — run `save` first.");
  process.exit(1);
}

/** Force the provider line of a schema text. */
function withProvider(text, provider) {
  return text.replace(
    /provider\s*=\s*"(sqlite|postgresql|mysql|sqlserver|mongodb)"/,
    `provider = "${provider}"`
  );
}

function withDirectUrl(text) {
  if (/directUrl\s*=/.test(text)) return text;
  return text.replace(
    /(url\s*=\s*env\("DATABASE_URL"\))/,
    '$1\n  directUrl = env("DIRECT_URL")'
  );
}

if (mode === "save") {
  const current = readFileSync(active, "utf8");
  writeFileSync(sqliteVariant, withProvider(current, "sqlite"));
  writeFileSync(pgVariant, withDirectUrl(withProvider(current, "postgresql")));
  console.log("Variants synced from prisma/schema.prisma (sqlite + postgresql).");
} else if (mode === "pg") {
  writeFileSync(active, readFileSync(pgVariant, "utf8"));
  console.log('Active schema: postgresql. Set DATABASE_URL and DIRECT_URL, then run `npm run db:migrate:deploy`.');
} else {
  writeFileSync(active, readFileSync(sqliteVariant, "utf8"));
  console.log('Active schema: sqlite (local). Run `bun run db:push` if the file is missing.');
}
