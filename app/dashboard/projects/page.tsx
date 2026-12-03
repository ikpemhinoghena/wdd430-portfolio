import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOwnerPage } from "@/lib/owner-session";
import { fetchProjectResults } from "@/lib/projects-db";
import { normalizePage, normalizeQuery } from "@/lib/project-search";
import ProjectSearch from "@/components/ProjectSearch";
import Pagination from "@/components/Pagination";
import SearchSkeleton from "@/components/SearchSkeleton";
import SearchEmptyState from "@/components/SearchEmptyState";
import { DeleteProjectButton } from "@/components/delete-project-button";

export const metadata: Metadata = {
  title: "Manage Projects",
};

async function ManagedProjects({ searchParams }: PageProps<"/dashboard/projects">) {
  await requireOwnerPage();
  const params = await searchParams;
  const query = normalizeQuery(params.query);
  const results = await fetchProjectResults({ query }, normalizePage(params.page));
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-semibold tracking-tight">Manage projects</h1>
        <Link href="/dashboard/projects/new" className="primary-button">New project</Link>
      </div>
      <ProjectSearch />
      {results.items.length === 0 ? <SearchEmptyState query={query} subject="projects" /> : (
        <ul className="space-y-4">
          {results.items.map((project) => (
            <li key={project.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-6">
              <Link href={`/projects/${project.id}`} className="min-w-0 break-words text-lg font-semibold text-blue-800">{project.title}</Link>
              <div className="flex flex-wrap gap-3">
                <Link href={`/dashboard/projects/${project.id}/edit`} className="secondary-button" aria-label={`Edit ${project.title}`}>Edit</Link>
                <DeleteProjectButton id={project.id} title={project.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination totalPages={results.totalPages} />
    </>
  );
}

export default function DashboardProjectsPage(props: PageProps<"/dashboard/projects">) {
  return <Suspense fallback={<SearchSkeleton />}><ManagedProjects {...props} /></Suspense>;
}
