import { Suspense } from "react";
import type { Metadata, ResolvingMetadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getProjectById } from "@/lib/projects-db";
import ProjectCard from "@/components/ProjectCard";
import SearchSkeleton from "@/components/SearchSkeleton";

async function getRouteProject(params: PageProps<"/projects/[id]">["params"]) {
  const { id } = await params;
  if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 2147483647) return null;
  return getProjectById(Number(id));
}

export async function generateMetadata(
  { params }: PageProps<"/projects/[id]">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  await connection();
  const project = await getRouteProject(params);
  const title = project?.title ?? "Project Not Found";
  const description = project?.description ?? "The requested portfolio project could not be found.";
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: (await parent).openGraph?.images,
    },
  };
}

async function ProjectDetails({ params }: PageProps<"/projects/[id]">) {
  await connection();
  const project = await getRouteProject(params);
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
