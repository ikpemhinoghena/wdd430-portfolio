import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { getUserByEmail } from "@/lib/owner-db";

export const { auth, signIn, signOut, handlers } = NextAuth({
  ...authConfig,
  logger: {
    error() { console.error("Authentication request failed."); },
  },
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = z.object({
          email: z.string().trim().toLowerCase().email().max(254),
          password: z.string().min(6).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
        }).safeParse(credentials);
        if (!parsed.success) return null;
        const owner = await getUserByEmail(parsed.data.email);
        if (!owner || !await bcrypt.compare(parsed.data.password, owner.passwordHash)) return null;
        return { id: String(owner.id), name: owner.name, email: owner.email };
      },
    }),
  ],
});
