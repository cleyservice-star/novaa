import { Archive, Copy, Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { Banner, Dialog, Empty, PageHeader, fmtTime } from "../components/ui";
import { TWEAK_BY_ID } from "../data/tweaks";
import { tryCall } from "../lib/tauri";
import { useStore } from "../store/useStore";

export function Backups() {
  const { backups, createBackup, deleteBackup, restoreBackup, applied, requestChange, activity, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [json, setJson] = useState("");
  const [msg, setMsg] = useState("");

  const makePoint = async () => {
    setBusy(true);
    const name = `Restore point ${new Date().toLocaleDateString()}`;
    const r = await tryCall<string>("create_restore_point", { name });
    createBackup(name, r.ok ? "restore-point" : "profile");
    notify(r.ok ? "System restore point created." : `Saved a tweak snapshot. Windows restore point not created: ${r.error}`);
    setBusy(false);
  };

  const exportProfile = async () => {
    const text = JSON.stringify({ app: "NovaTune", version: 1, applied }, null, 2);
    setJson(text);
    try { await navigator.clipboard.writeText(text); setMsg("Profile copied to the clipboard."); } catch { setMsg("Profile shown below. Select and copy it."); }
  };
  const importProfile = () => {
    try {
      const data = JSON.parse(json);
      if (data?.app !== "NovaTune" || !Array.isArray(data.applied)) throw new Error();
      const ids: string[] = data.applied.filter((i: unknown): i is string => typeof i === "string" && !!TWEAK_BY_ID[i]);
      if (!ids.length) { setMsg("That profile has no known tweaks."); return; }
      requestChange(ids, "apply");
      setMsg(`Profile read: ${ids.length} tweaks.`);
    } catch { setMsg("That is not a valid NovaTune profile."); }
  };
  const target = backups.find((b) => b.id === confirmId);

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="Backups" subtitle="Save your setup before you change it. Restore points are a Windows feature and need administrator rights."
        actions={<button className="btn-primary" onClick={makePoint} disabled={busy}><Archive size={16} />{busy ? "Creating…" : "Create restore point"}</button>} />
      <Banner>Every backup also stores which tweaks were active, so you can return to that exact setup here.</Banner>

      <section className="glass-card mb-5 p-6">
        <h2 className="mb-4 text-lg font-light">Saved backups</h2>
        {backups.length === 0 ? <Empty>No backups yet. Create a restore point before applying Medium or Advanced tweaks.</Empty> : (
          <ul className="divide-y divide-white/[0.06]">
            {backups.map((b) => (
              <li key={b.id} className="flex items-center gap-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div>{b.name}</div>
                  <div className="text-xs muted">{fmtTime(b.ts)} · {b.applied.length} tweaks · {b.kind === "restore-point" ? "Windows restore point" : "Tweak snapshot"}</div>
                </div>
                <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setConfirmId(b.id)}><RotateCcw size={14} />Restore</button>
                <button aria-label="Delete backup" className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300" onClick={() => deleteBackup(b.id)}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="glass-card mb-5 p-6">
        <h2 className="text-lg font-light">Tweak profiles</h2>
        <p className="mb-4 mt-1 text-sm muted">Export your active tweaks as JSON to share or keep. Paste a profile below to import it.</p>
        <textarea value={json} onChange={(e) => setJson(e.target.value)} rows={6} placeholder='{ "app": "NovaTune", … }' aria-label="Profile JSON"
          className="w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-xs outline-none focus:border-accent/50" style={{ userSelect: "text" }} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className="btn-ghost" onClick={exportProfile}><Download size={15} /><Copy size={0} />Export profile</button>
          <button className="btn-ghost" onClick={importProfile}><Upload size={15} />Import profile</button>
          {msg && <span className="text-sm text-slate-300">{msg}</span>}
        </div>
      </section>

      <section className="glass-card p-6">
        <h2 className="mb-4 text-lg font-light">Activity history</h2>
        {activity.length === 0 ? <Empty>Changes you make are listed here.</Empty> : (
          <ul className="max-h-72 divide-y divide-white/[0.06] overflow-y-auto text-sm">
            {activity.map((a) => (
              <li key={a.id} className="flex justify-between gap-4 py-2.5"><span>{a.text}</span><span className="shrink-0 text-xs muted">{fmtTime(a.ts)}</span></li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={!!target} title="Restore this backup?" onClose={() => setConfirmId(null)}
        footer={<><button className="btn-ghost" onClick={() => setConfirmId(null)}>Cancel</button>
          <button className="btn-primary" onClick={() => { if (confirmId) restoreBackup(confirmId); setConfirmId(null); }}>Restore</button></>}>
        Your active tweaks will be replaced by the {target?.applied.length} tweaks saved in “{target?.name}”.
      </Dialog>
    </div>
  );
}
