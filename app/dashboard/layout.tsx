import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOwnerPage } from "@/lib/owner-session";
import { SignOutButton } from "@/components/sign-out-button";

export const metadata: Metadata = {
  title: {
    default: "Dashboard",
    template: "%s | Developer Portfolio",
  },
  description: "Manage portfolio projects in the owner's private dashboard.",
  robots: { index: false, follow: false },
};

async function OwnerNavigation() {
  const session = await requireOwnerPage();
  const user = session.user;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-6">
      <div>
        <p className="font-medium">Signed in as {user?.name}</p>
        <nav aria-label="Dashboard navigation" className="mt-3 flex flex-wrap gap-4 text-blue-800">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/dashboard/projects">Manage projects</Link>
        </nav>
      </div>
      <SignOutButton />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-6 py-14 lg:px-8">
      <Suspense fallback={<p role="status">Loading owner session...</p>}><OwnerNavigation /></Suspense>
      {children}
    </main>
  );
}
