"use client";

import { useActionState } from "react";
import { deleteProject } from "@/app/lib/actions";

export function DeleteProjectButton({ id, title }: { id: number; title: string }) {
  const [message, formAction, pending] = useActionState(deleteProject.bind(null, id), undefined);
  return (
    <form action={formAction} onSubmit={(event) => {
      if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) event.preventDefault();
    }}>
      <button type="submit" disabled={pending} aria-disabled={pending} aria-label={`Delete ${title}`} className="secondary-button text-red-800">{pending ? "Deleting..." : "Delete"}</button>
      {message && <p role="alert" className="mt-2 text-red-800">{message}</p>}
    </form>
  );
}
