import Link from "next/link";
import { Suspense } from "react";
import { requireOwnerPage } from "@/lib/owner-session";

async function Dashboard() {
  const session = await requireOwnerPage();
  return (
    <section>
      <h1 className="text-4xl font-semibold tracking-tight">Welcome, {session.user?.name}</h1>
      <p className="mt-4 text-lg text-stone-600">Create, edit and manage the projects in your public portfolio.</p>
      <Link href="/dashboard/projects" className="primary-button mt-8">Manage projects</Link>
    </section>
  );
}

export default function DashboardPage() {
  return <Suspense fallback={<p role="status">Loading dashboard...</p>}><Dashboard /></Suspense>;
}
