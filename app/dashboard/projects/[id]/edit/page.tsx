import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOwnerPage } from "@/lib/owner-session";
import { getProjectById } from "@/lib/projects-db";
import { ProjectForm } from "@/components/project-form";

export const metadata: Metadata = {
  title: "Edit Project",
};

async function EditProject({ params }: PageProps<"/dashboard/projects/[id]/edit">) {
  await requireOwnerPage();
  const { id } = await params;
  if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 2147483647) notFound();
  const project = await getProjectById(Number(id));
  if (!project) notFound();
  return <><h1 className="mb-8 text-4xl font-semibold tracking-tight">Edit project</h1><ProjectForm project={project} /></>;
}

export default function EditProjectPage(props: PageProps<"/dashboard/projects/[id]/edit">) {
  return <Suspense fallback={<p role="status">Loading project form...</p>}><EditProject {...props} /></Suspense>;
}
