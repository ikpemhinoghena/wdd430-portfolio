import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getOwnerIdentity } from "./owner-db";

async function getOwnerSession() {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return null;
  const owner = await getOwnerIdentity();
  if (!owner || String(owner.id) !== session.user.id || owner.email !== session.user.email) return null;
  return session;
}

export async function requireOwnerSession() {
  const session = await getOwnerSession();
  if (!session) throw new Error("Not authenticated");
  return session;
}

export async function requireOwnerPage() {
  const session = await getOwnerSession();
  if (!session) redirect("/login");
  return session;
}
