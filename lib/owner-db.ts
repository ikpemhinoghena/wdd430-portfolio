import "server-only";
import { sql } from "@vercel/postgres";

export async function getUserByEmail(email: string) {
  const { rows } = await sql<{ id: number; name: string; email: string; passwordHash: string }>`
    SELECT id, name, email, password_hash AS "passwordHash"
    FROM portfolio_owner WHERE id = 1 AND email = ${email}
  `;
  return rows[0] ?? null;
}

export async function getOwnerIdentity() {
  const { rows } = await sql<{ id: number; name: string; email: string }>`
    SELECT id, name, email FROM portfolio_owner WHERE id = 1
  `;
  return rows[0] ?? null;
}
