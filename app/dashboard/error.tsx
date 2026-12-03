"use client";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="rounded-xl border border-stone-200 bg-white p-8">
      <h1 className="text-2xl font-semibold">Unable to load the dashboard</h1>
      <p className="mt-3 text-stone-600">Please try again.</p>
      <button onClick={reset} className="primary-button mt-6">Try again</button>
    </section>
  );
}
