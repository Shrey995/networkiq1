import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { parseArchive } from "@/lib/archive-parser";
import { fromParsed, resumeEvidence } from "@/lib/vault-model";
import { useVault } from "./context";

const MAX_BYTES = 25 * 1024 * 1024;

const HARMLESS = /Unable to auto-detect delimiting character/i;
const ROW_ERROR = /\.csv: (Too many fields|Too few fields|Trailing quote on quoted field|Quoted field unterminated)/i;

async function readPdf(bytes: Uint8Array) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: bytes.slice() });
  try {
    const doc = await task.promise;
    let content = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const text = await page.getTextContent();
      content += text.items.flatMap((item) => ("str" in item ? [item.str] : [])).join(" ") + "\n";
    }
    return content;
  } finally {
    await task.destroy();
  }
}

function describeError(err: unknown) {
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  return JSON.stringify(err);
}

function summarizeFiles(messages: string[]) {
  const counts = new Map<string, number>();
  for (const message of messages) {
    const file = message.split(": ")[0];
    counts.set(file, (counts.get(file) ?? 0) + 1);
  }
  return [...counts].map(([file, count]) => `${file} (${count})`).join("\n");
}

export function VaultImport({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const v = useVault();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const ready = Boolean(v.data) && authorized && !busy && !v.saving;

  async function importFile(file: File) {
    if (!ready) return;
    setBusy(true);
    setError("");
    setStatus("Reading on your device…");
    try {
      if (!file.size) throw new Error("Choose a non-empty file.");
      if (file.size > MAX_BYTES) throw new Error("Files must be 25 MB or smaller.");

      const bytes = new Uint8Array(await file.arrayBuffer());
      let records;

      if (/\.(pdf|txt|md)$/i.test(file.name)) {
        const content = /\.pdf$/i.test(file.name) ? await readPdf(bytes) : new TextDecoder().decode(bytes);
        if (!content.trim()) {
          throw new Error("No readable text found. Scanned resumes need a text version.");
        }
        records = [resumeEvidence(file.name, content)];
      } else {
        const parsed = parseArchive(bytes, file.name);
        const messages = (parsed.errors as unknown[]).map(describeError);
        if (messages.length) console.warn("Archive parse messages:", messages);

        const rowErrors = messages.filter((m) => ROW_ERROR.test(m));
        const blocking = messages.filter((m) => !HARMLESS.test(m) && !ROW_ERROR.test(m));
        if (blocking.length) {
          throw new Error(`${blocking.length} archive error(s), nothing was saved: ${blocking.join("; ")}`);
        }

        if (
          rowErrors.length &&
          !window.confirm(
            `${rowErrors.length} CSV row error(s) in:\n${summarizeFiles(rowErrors)}\n\nSome records may be missing, merged or cut off. Import anyway?`,
          )
        ) {
          return;
        }

        records = parsed.records.map(fromParsed);
      }

      if (!records.length) throw new Error("No supported records found in this file.");

      setStatus("Encrypting and verifying saved data…");
      await v.importArchive(bytes, file.name, file.type || "application/octet-stream", records);
      toast.success(`${records.length} records saved encrypted`);
      onOpenChange(false);
    } catch (e) {
      console.error("Import failed:", e);
      const message = e instanceof Error ? e.message : "Import failed.";
      setError(message);
      toast.error("Import failed. See details in the dialog.");
    } finally {
      setBusy(false);
      setStatus("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={busy ? () => {} : onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import to your encrypted vault</DialogTitle>
          <DialogDescription>
            ZIP, CSV, JSON, PDF or text resume. Files are read and encrypted on your device before saving. Importing
            never invokes cloud AI. Start your trial or subscription in Plans before importing.
          </DialogDescription>
        </DialogHeader>

        <label className="flex items-start gap-2 text-xs leading-6">
          <input
            type="checkbox"
            aria-label="I am authorized to import this data"
            checked={authorized}
            disabled={busy}
            onChange={(e) => setAuthorized(e.target.checked)}
          />
          I obtained this archive through my own account, have the required rights to process its contents, and will not
          use it for scraping, spam or unauthorized contact sharing.
        </label>

        <Link className="text-xs text-primary" to="/safety">
          LinkedIn &amp; safe-use rules
        </Link>

        <label className="flex flex-col items-center gap-4 rounded-md border border-dashed p-8">
          <Upload className="size-8 text-primary" />
          <span className="text-sm">Choose archive or past resume</span>
          <input
            className="max-w-full text-xs"
            type="file"
            aria-label="Choose archive or resume"
            accept=".zip,.csv,.json,.pdf,.txt,.md"
            disabled={!ready}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void importFile(file);
            }}
          />
        </label>

        {busy && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {status}
          </p>
        )}
        {!v.data && <p className="text-sm text-muted-foreground">Your vault isn't ready yet.</p>}
        {error && (
          <p role="alert" className="max-h-40 overflow-auto break-words text-sm text-destructive">
            {error}
          </p>
        )}

        <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
