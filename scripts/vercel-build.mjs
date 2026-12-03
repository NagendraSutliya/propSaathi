import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const serverDir = path.join(rootDir, "server");
const schemaPath = path.join(serverDir, "prisma", "schema.prisma");

const isPostgres =
  process.env.DATABASE_URL?.startsWith("postgres") ||
  Boolean(process.env.VERCEL);

if (isPostgres) {
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith("postgres")) {
    console.error(
      "ERROR: Deploying on Vercel requires a PostgreSQL DATABASE_URL (e.g. Neon, Supabase, or Vercel Postgres).",
    );
    process.exit(1);
  }

  let schema = fs.readFileSync(schemaPath, "utf8");
  let changed = false;
  if (schema.includes('provider = "sqlite"')) {
    schema = schema.replace('provider = "sqlite"', 'provider = "postgresql"');
    changed = true;
    console.log("Switched Prisma datasource provider to postgresql for Vercel build.");
  }
  if (!schema.includes("binaryTargets")) {
    schema = schema.replace(
      'provider = "prisma-client-js"',
      'provider = "prisma-client-js"\n  binaryTargets = ["native", "rhel-openssl-3.0.x"]',
    );
    changed = true;
    console.log("Added Vercel rhel-openssl-3.0.x Prisma binaryTarget.");
  }
  if (process.env.DIRECT_URL && !schema.includes("directUrl")) {
    schema = schema.replace(
      'url      = env("DATABASE_URL")',
      'url      = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")',
    );
    changed = true;
    console.log("Enabled DIRECT_URL in Prisma datasource for Supabase pooling.");
  }
  if (changed) {
    fs.writeFileSync(schemaPath, schema, "utf8");
  }

  execSync("npx prisma generate", { cwd: serverDir, stdio: "inherit" });
  execSync("npx prisma db push", { cwd: serverDir, stdio: "inherit" });
  execSync("npx tsx prisma/seedIfEmpty.ts", { cwd: serverDir, stdio: "inherit" });
} else {
  execSync("npx prisma generate", { cwd: serverDir, stdio: "inherit" });
}

execSync("npm --prefix server run build", { cwd: rootDir, stdio: "inherit" });
execSync("npm --prefix client run build", { cwd: rootDir, stdio: "inherit" });
