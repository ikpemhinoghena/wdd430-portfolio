"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProject, updateProject } from "@/app/lib/actions";
import type { Project } from "@/lib/projects-db";

export function ProjectForm({ project }: { project?: Project }) {
  const action = project ? updateProject.bind(null, project.id) : createProject;
  const [message, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="max-w-2xl space-y-6">
      <div>
        <label htmlFor="title" className="mb-2 block font-medium">Title</label>
        <input id="title" name="title" required maxLength={255} defaultValue={project?.title} className="form-input" />
      </div>
      <div>
        <label htmlFor="description" className="mb-2 block font-medium">Description</label>
        <textarea id="description" name="description" required maxLength={10000} rows={5} defaultValue={project?.description} className="form-input" />
      </div>
      <div>
        <label htmlFor="type" className="mb-2 block font-medium">Category</label>
        <select id="type" name="type" defaultValue={project?.type ?? "school"} className="form-input">
          <option value="school">School</option>
          <option value="opensource">Open source</option>
        </select>
      </div>
      <div>
        <label htmlFor="technologies" className="mb-2 block font-medium">Technologies</label>
        <input id="technologies" name="technologies" required maxLength={2000} defaultValue={project?.technologies.join(", ")} aria-describedby="technologies-help" className="form-input" />
        <p id="technologies-help" className="mt-2 text-sm text-stone-600">Separate technologies with commas.</p>
      </div>
      <div>
        <label htmlFor="link" className="mb-2 block font-medium">Project URL (optional)</label>
        <input id="link" name="link" type="url" maxLength={500} defaultValue={project?.link} className="form-input" />
      </div>
      {message && <p role="alert" className="text-red-800">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} aria-disabled={pending} className="primary-button">{pending ? "Saving..." : project ? "Save changes" : "Create project"}</button>
        <Link href="/dashboard/projects" className="secondary-button">Cancel</Link>
      </div>
    </form>
  );
}
