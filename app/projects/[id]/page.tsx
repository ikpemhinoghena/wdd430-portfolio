import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getProjectById } from "@/lib/projects-db";
import ProjectCard from "@/components/ProjectCard";
import SearchSkeleton from "@/components/SearchSkeleton";

async function ProjectDetails({ params }: PageProps<"/projects/[id]">) {
  await connection();
  const { id } = await params;
  if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 2147483647) notFound();
  const project = await getProjectById(Number(id));
  if (!project) notFound();
  return (
    <section>
      <h1 className="mb-8 text-4xl font-semibold tracking-tight">{project.title}</h1>
      <ProjectCard {...project} />
    </section>
  );
}

export default function ProjectPage(props: PageProps<"/projects/[id]">) {
  return <Suspense fallback={<SearchSkeleton />}><ProjectDetails {...props} /></Suspense>;
}
