import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { retrieveEvidence } from "@/lib/rag";
import { useVault } from "./context";

/** Ctrl/⌘ K search. Runs on the device and saves nothing. */
export function QuickSearch() {
  const v = useVault();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const records = v.data?.records;
  const hits = useMemo(
    () => (open && records && query.trim().length > 1 ? retrieveEvidence(records, query, { limit: 8, maxChars: 140 }) : []),
    [open, records, query],
  );
  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <Button variant="outline" size="sm" className="niq-search-button" title="Search (Ctrl or ⌘ K)" aria-label="Search your archive" onClick={() => setOpen(true)}>
        <Search className="size-4" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="niq-kbd hidden md:inline">⌘K</kbd>
      </Button>
      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent className="overflow-hidden p-0">
          <DialogTitle className="sr-only">Search your archive</DialogTitle>
          <DialogDescription className="sr-only">Results are found on this device.</DialogDescription>
          <Command shouldFilter={false}>
            <CommandInput placeholder="Search people, topics, messages…" value={query} onValueChange={setQuery} />
            <CommandList>
              {query.trim().length > 1 && (
                <CommandGroup>
                  {hits.map((r) => (
                    <CommandItem
                      key={r.id}
                      value={r.id}
                      onSelect={() => {
                        close();
                        void navigate({ to: r.kind === "connections" ? "/person/$id" : "/document/$id", params: { id: r.id } });
                      }}
                    >
                      <span className="niq-grow"><b>{r.title}</b><small>{r.kind} · {r.content}</small></span>
                    </CommandItem>
                  ))}
                  <CommandItem
                    value="ask"
                    onSelect={() => {
                      const q = query.trim();
                      close();
                      void navigate({ to: "/ask", search: { q } });
                    }}
                  >
                    <Sparkles className="size-4" /> Ask NetworkIQ about “{query.trim()}”
                  </CommandItem>
                </CommandGroup>
              )}
              {query.trim().length < 2 && <p className="niq-hint">Type at least two characters.</p>}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
