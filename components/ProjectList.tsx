import ProjectCard, { type ProjectCardProps } from "./ProjectCard";

import Link from "next/link";

export interface Project extends ProjectCardProps {
  id: string | number;
}

interface ProjectListProps {
  projects: Project[];
}

export default function ProjectList({ projects }: ProjectListProps) {
  return (
    <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {projects.map(({ id, ...project }) => (
        <li key={id} className="min-w-0 flex flex-col">
          <ProjectCard {...project} />
          <Link href={`/projects/${id}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-blue-800">Project details<span className="sr-only">: {project.title}</span></Link>
        </li>
      ))}
    </ul>
  );
}
