import { Suspense } from "react";
import type { Metadata } from "next";
import { requireOwnerPage } from "@/lib/owner-session";
import { ProjectForm } from "@/components/project-form";

export const metadata: Metadata = {
  title: "New Project",
};

async function NewProject() {
  await requireOwnerPage();
  return <><h1 className="mb-8 text-4xl font-semibold tracking-tight">New project</h1><ProjectForm /></>;
}

export default function NewProjectPage() {
  return <Suspense fallback={<p role="status">Loading project form...</p>}><NewProject /></Suspense>;
}
