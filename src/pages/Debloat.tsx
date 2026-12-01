import { useEffect, useState } from "react";
import { Dialog, PageHeader, PreviewNote } from "../components/ui";
import { DEBLOAT_APPS } from "../data/tweaks";
import { call } from "../lib/tauri";
import { useStore } from "../store/useStore";

export function Debloat() {
  const { removedApps, removeApps, restoreApps, setRemovedApps, backups, createBackup } = useStore();
  const [sel, setSel] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  // Read which apps are really installed.
  useEffect(() => {
    call<string[]>("installed_apps").then((installed) => {
      if (installed) setRemovedApps(DEBLOAT_APPS.map(([id]) => id as string).filter((id) => !installed.includes(id)));
    });
  }, [setRemovedApps]);

  const available = DEBLOAT_APPS.filter(([id]) => !removedApps.includes(id)).map(([id]) => id as string);
  const allSelected = available.length > 0 && available.every((i) => sel.includes(i));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const doRemove = async () => {
    setConfirm(false); setBusy(true);
    if (!backups.length) createBackup("Before debloat", "profile");
    await removeApps(sel); setSel([]); setBusy(false);
  };

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="Debloat" subtitle="Remove preinstalled apps you never use. Removal affects your Windows account only."
        actions={<>
          <button className="btn-ghost" onClick={() => setSel(allSelected ? [] : available)}>{allSelected ? "Clear selection" : "Select all"}</button>
          <button className="btn-primary disabled:opacity-40" disabled={!sel.length || busy} onClick={() => setConfirm(true)}>{busy ? "Working…" : `Remove selected (${sel.length})`}</button>
        </>} />
      <PreviewNote />
      <ul className="space-y-3">
        {DEBLOAT_APPS.map(([id, name, note]) => {
          const removed = removedApps.includes(id);
          return (
            <li key={id} className="glass-card flex items-center gap-4 p-4">
              <input type="checkbox" className="h-4 w-4 accent-[#3b5bff]" disabled={removed || busy} checked={sel.includes(id)} onChange={() => toggle(id)} aria-label={name} />
              <div className="flex-1"><div className={removed ? "text-slate-500 line-through" : ""}>{name}</div><div className="text-xs muted">{note}</div></div>
              {removed && <>
                <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] muted">Removed</span>
                <button className="btn-ghost px-3 py-2 text-xs" disabled={busy} onClick={async () => { setBusy(true); await restoreApps([id]); setBusy(false); }}>Restore</button>
              </>}
            </li>
          );
        })}
      </ul>
      <Dialog open={confirm} title={`Remove ${sel.length} app${sel.length === 1 ? "" : "s"}?`} onClose={() => setConfirm(false)}
        footer={<><button className="btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn-primary" onClick={doRemove}>Remove</button></>}>
        The apps are removed for your account. Restore works while Windows still keeps the app files; otherwise reinstall from the Microsoft Store.{!backups.length && " A tweak snapshot is saved first."}
      </Dialog>
    </div>
  );
}
