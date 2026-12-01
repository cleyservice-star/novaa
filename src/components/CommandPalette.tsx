import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TWEAKS } from "../data/tweaks";
import { useStore } from "../store/useStore";
import type { PageId } from "../types";

export const PAGES: { id: PageId; label: string }[] = [
  { id: "home", label: "Home" }, { id: "fixes", label: "Fixes" }, { id: "backups", label: "Backups" },
  { id: "resources", label: "Resources" }, { id: "general", label: "General tweaks" },
  { id: "optimizer", label: "App Optimizer" }, { id: "network", label: "Network" },
  { id: "debloat", label: "Debloat" }, { id: "profiles", label: "Game Profiles" },
  { id: "advanced", label: "Advanced tweaks" }, { id: "bios", label: "BIOS" },
];

export function CommandPalette() {
  const { paletteOpen, setPalette, setPage, setTweakQuery } = useStore();
  const [q, setQ] = useState("");
  type Item = { key: string; label: string; hint?: string; run: () => void };
  const results = useMemo<Item[]>(() => {
    const needle = q.toLowerCase();
    const pages: Item[] = PAGES.filter((p) => p.label.toLowerCase().includes(needle)).map((p) => ({ key: p.id, label: p.label, run: () => setPage(p.id) }));
    const tweaks: Item[] = needle.length < 2 ? [] : TWEAKS.filter((t) => t.title.toLowerCase().includes(needle)).slice(0, 6)
      .map((t) => ({ key: t.id, label: t.title, hint: t.section === "general" ? "General tweak" : "Advanced tweak", run: () => { setPage(t.section); setTweakQuery(t.title); } }));
    return [...pages, ...tweaks];
  }, [q, setPage, setTweakQuery]);

  useEffect(() => { if (paletteOpen) setQ(""); }, [paletteOpen]);
  const go = (item: Item) => { item.run(); setPalette(false); };

  return (
    <AnimatePresence>
      {paletteOpen && (
        <motion.div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 pt-[18vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPalette(false)}>
          <motion.div role="dialog" aria-label="Command palette" className="glass-card w-[560px] overflow-hidden bg-ink-900/95"
            initial={{ y: -10, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -10, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3">
              <Search size={17} className="text-slate-400" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages and tweaks"
                onKeyDown={(e) => { if (e.key === "Enter" && results[0]) go(results[0]); if (e.key === "Escape") setPalette(false); }}
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500" />
            </div>
            <ul className="max-h-72 overflow-y-auto p-2">
              {results.length === 0 && <li className="px-3 py-6 text-center text-sm muted">No match. Try a page name like “Network” or a tweak like “telemetry”.</li>}
              {results.map((r) => (
                <li key={r.key}>
                  <button onClick={() => go(r)} className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-accent/15"><span>{r.label}</span>{r.hint && <span className="text-xs muted">{r.hint}</span>}</button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
