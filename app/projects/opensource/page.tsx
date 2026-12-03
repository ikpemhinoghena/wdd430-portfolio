import DatabaseProjects from "@/components/DatabaseProjects";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Open Source",
  description: "Browse Ikpemhinoghena Etiuzale's open source projects and contributions.",
};

export default function OpenSourceProjectsPage() {
  return (
    <section aria-labelledby="projects-heading">
      <h1 id="projects-heading" className="mb-8 text-4xl font-semibold tracking-tight sm:text-5xl">Open source projects</h1>
      <DatabaseProjects type="opensource" />
    </section>
  );
}
