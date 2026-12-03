"use server";

import { AuthError } from "next-auth";
import { sql } from "@vercel/postgres";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn } from "@/auth";
import { requireOwnerSession } from "@/lib/owner-session";

const projectSchema = z.object({
  title: z.string().trim().min(1, "Enter a project title.").max(255),
  description: z.string().trim().min(1, "Enter a description.").max(10000),
  type: z.enum(["school", "opensource"]),
  technologies: z.string().max(2000).transform((value) => [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))])
    .pipe(z.array(z.string().max(100)).min(1, "Enter at least one technology.").max(30)),
  link: z.union([z.literal(""), z.string().url().max(500).refine((value) => ["http:", "https:"].includes(new URL(value).protocol), "Use an HTTP or HTTPS link.")]),
});

const projectId = z.number().int().positive().max(2147483647);

function refreshProjects(id: number) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projects");
  revalidatePath("/");
  revalidatePath("/projects", "layout");
  revalidatePath(`/projects/${id}`);
}

export async function authenticate(_previousState: string | undefined, formData: FormData) {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return error.type === "CredentialsSignin" ? "Invalid email or password." : "Something went wrong.";
    }
    throw error;
  }
}

export async function createProject(_previousState: string | undefined, formData: FormData) {
  await requireOwnerSession();
  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return parsed.error.issues[0].message;
  const { title, description, type, technologies, link } = parsed.data;
  let id: number;
  try {
    const result = await sql<{ id: number }>`
      INSERT INTO projects (title, description, type, technologies, link)
      VALUES (${title}, ${description}, ${type}, ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(technologies)}::jsonb)), ${link || null})
      RETURNING id
    `;
    id = result.rows[0].id;
  } catch {
    return "Unable to create the project. Please try again.";
  }
  refreshProjects(id);
  redirect("/dashboard/projects");
}

export async function updateProject(id: number, _previousState: string | undefined, formData: FormData) {
  await requireOwnerSession();
  if (!projectId.safeParse(id).success) return "Invalid project ID.";
  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return parsed.error.issues[0].message;
  const { title, description, type, technologies, link } = parsed.data;
  try {
    const result = await sql`
      UPDATE projects SET title = ${title}, description = ${description}, type = ${type},
      technologies = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(technologies)}::jsonb)), link = ${link || null}
      WHERE id = ${id} RETURNING id
    `;
    if (!result.rowCount) return "Project not found.";
  } catch {
    return "Unable to update the project. Please try again.";
  }
  refreshProjects(id);
  redirect("/dashboard/projects");
}

export async function deleteProject(id: number, _previousState: string | undefined) {
  void _previousState;
  await requireOwnerSession();
  if (!projectId.safeParse(id).success) return "Invalid project ID.";
  try {
    const result = await sql`DELETE FROM projects WHERE id = ${id} RETURNING id`;
    if (!result.rowCount) return "Project not found.";
  } catch {
    return "Unable to delete the project. Please try again.";
  }
  refreshProjects(id);
}
