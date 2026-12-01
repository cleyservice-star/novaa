import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AdminNote, Empty, PageHeader, PreviewNote, RiskBadge, Switch } from "../components/ui";
import { TWEAKS } from "../data/tweaks";
import { useStore } from "../store/useStore";
import type { Section } from "../types";

export function TweaksPage({ section }: { section: Section }) {
  const { applied, requestChange, tweakQuery, setTweakQuery } = useStore();
  const [cat, setCat] = useState("All");
  const items = useMemo(() => TWEAKS.filter((t) => t.section === section), [section]);
  const cats = ["All", ...Array.from(new Set(items.map((t) => t.category)))];
  const q = tweakQuery.trim().toLowerCase();
  const shown = items.filter((t) => (cat === "All" || t.category === cat) && (!q || `${t.title} ${t.description} ${t.category}`.toLowerCase().includes(q)));
  const on = items.filter((t) => applied.includes(t.id)).length;

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader
        title={section === "general" ? "General tweaks" : "Advanced tweaks"}
        subtitle={section === "general" ? "Everyday improvements for speed, privacy and gaming. Every tweak can be reverted." : "Deeper system changes. Read each description first. Medium and Advanced tweaks ask for a backup."}
        actions={<span className="rounded-full bg-accent/15 px-4 py-2 text-sm text-accent-soft">{on} of {items.length} active</span>}
      />
      <PreviewNote />
      <AdminNote />

      <div className="mb-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-2.5">
        <Search size={16} className="text-slate-400" />
        <input value={tweakQuery} onChange={(e) => setTweakQuery(e.target.value)} placeholder="Search tweaks" aria-label="Search tweaks" className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500" />
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {cats.map((c) => (
          <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition ${cat === c ? "border-accent/60 bg-accent/20 text-white" : "border-white/10 text-slate-400 hover:text-slate-200"}`}>{c}</button>
        ))}
      </div>

      {shown.length === 0 ? <Empty>No tweaks match. Clear the search or pick another category.</Empty> : (
        <ul className="space-y-3">
          {shown.map((t) => {
            const isOn = applied.includes(t.id);
            return (
              <li key={t.id} className="glass-card flex flex-wrap items-center gap-4 p-4 md:flex-nowrap">
                <Switch checked={isOn} label={t.title} onChange={() => requestChange([t.id], isOn ? "revert" : "apply")} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{t.title}</span><RiskBadge risk={t.risk} />
                    <span className="text-xs muted">{t.category}</span>
                  </div>
                  <p className="mt-1 text-sm muted">{t.description}</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn-primary px-3.5 py-2 text-xs disabled:opacity-40" disabled={isOn} onClick={() => requestChange([t.id], "apply")}>Apply</button>
                  <button className="btn-ghost px-3.5 py-2 text-xs disabled:opacity-40" disabled={!isOn} onClick={() => requestChange([t.id], "revert")}>Revert</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
