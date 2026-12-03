import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import nextEnv from "@next/env";
import { createPool } from "@vercel/postgres";
import bcrypt from "bcryptjs";
import { z } from "zod";

nextEnv.loadEnvConfig(process.cwd());

async function setup() {
  const connection = process.env.POSTGRES_URL;
  try {
    if (!new URL(connection).hostname.includes("-pooler")) throw new Error();
  } catch {
    throw new Error("Set a working pooled POSTGRES_URL in .env.local before running owner setup.");
  }
  const pool = createPool({ connectionString: connection });
  let prompt;
  try {
    const existing = await pool.query("SELECT to_regclass('public.portfolio_owner') AS table_name");
    if (existing.rows[0].table_name) {
      const owner = await pool.query("SELECT id FROM portfolio_owner WHERE id = 1");
      if (owner.rowCount) {
        console.log("An owner already exists. No account or password was changed.");
        return;
      }
    }
    if (!process.stdin.isTTY) throw new Error("Run npm run setup:owner in an interactive terminal.");
    prompt = createInterface({ input: process.stdin, output: process.stdout });
    const name = (await prompt.question("Owner name: ")).trim();
    const email = (await prompt.question("Owner email: ")).trim().toLowerCase();
    prompt.close();
    prompt = createInterface({
      input: process.stdin,
      output: new Writable({ write(_chunk, _encoding, callback) { callback(); } }),
      terminal: true,
    });
    process.stdout.write("Owner password (hidden, at least 12 characters): ");
    const password = await prompt.question("");
    process.stdout.write("\nConfirm password (hidden): ");
    const confirmation = await prompt.question("");
    process.stdout.write("\n");
    const parsed = z.object({
      name: z.string().min(1).max(100),
      email: z.string().email().max(254),
      password: z.string().min(12).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
    }).safeParse({ name, email, password });
    if (!parsed.success || password !== confirmation) {
      throw new Error("Use a valid name and email, and matching passwords of at least 12 characters and at most 72 UTF-8 bytes. Nothing was changed.");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.query(await readFile(new URL("../sql/owner.sql", import.meta.url), "utf8"));
    const result = await pool.query(
      "INSERT INTO portfolio_owner (id, name, email, password_hash) VALUES (1, $1, $2, $3) ON CONFLICT (id) DO NOTHING RETURNING id",
      [name, email, passwordHash],
    );
    console.log(result.rowCount ? "Owner account created securely." : "An owner already exists. Nothing was changed.");
  } finally {
    prompt?.close();
    await pool.end();
  }
}

setup().catch((error) => {
  const safeMessages = ["Set a working", "Run npm", "Use a valid"];
  console.error(safeMessages.some((prefix) => error.message.startsWith(prefix)) ? error.message : "Owner setup failed. Check the database connection and permissions; credentials were not logged.");
  process.exitCode = 1;
});
