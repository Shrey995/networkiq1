import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/linkedin-export-guide")({
  head: () => ({
    meta: [
      { title: "How to export your LinkedIn data | NetworkIQ" },
      {
        name: "description",
        content:
          "Request your LinkedIn data archive and import it into NetworkIQ.",
      },
    ],
  }),
  component: LinkedInExportGuide,
});

// TODO(team): LinkedIn menu labels change. Re-check these steps against the
// live LinkedIn settings page before publishing.
const steps = [
  "On LinkedIn, open Settings & Privacy, then Data privacy.",
  "Choose Get a copy of your data.",
  "Select the data you want. Connections and Messages are the most useful for NetworkIQ.",
  "Request the archive. LinkedIn emails you a download link when it is ready; larger archives take longer.",
  "Download the ZIP file. Keep it as a ZIP; NetworkIQ opens it for you.",
  "In NetworkIQ, choose Import, drop in the ZIP, and review what was detected before you seal it.",
];

function LinkedInExportGuide() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        How to export your LinkedIn data
      </h1>
      <p className="mt-4 text-muted-foreground">
        This is a one-time step. Your file is opened on your device and
        encrypted before anything is saved.
      </p>

      <ol className="mt-8 list-decimal space-y-4 pl-6">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>

      <div className="mt-10 rounded-lg border p-5 text-sm">
        <p className="font-medium">Size limits</p>
        <p className="mt-1 text-muted-foreground">
          ZIP up to 25 MB (100 MB once unzipped) and up to 50,000 records per
          vault. If your archive is larger, import Connections and Messages
          first.
        </p>
      </div>

      <p className="mt-8">
        <Link to="/auth" className="font-medium underline underline-offset-4">
          Start free
        </Link>
      </p>

      <p className="mt-12 text-sm text-muted-foreground">
        NetworkIQ works with your LinkedIn data export and is not affiliated
        with LinkedIn.
      </p>
    </main>
  );
}
