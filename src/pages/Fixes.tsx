import { useEffect, useState } from "react";
import { AdminNote, Empty, PageHeader, PreviewNote, Switch } from "../components/ui";
import { call, isTauri, run } from "../lib/tauri";
import { useStore } from "../store/useStore";

interface Entry { id: string; name: string; command: string; scope: string; enabled: boolean }

export function Fixes() {
  const { startup, log, notify } = useStore();
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    if (!isTauri) { setEntries(startup.map((a) => ({ id: a.id, name: a.name, command: a.publisher, scope: "User", enabled: a.enabled }))); return; }
    call<Entry[]>("list_startup").then((l) => setEntries(l ?? []));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (e: Entry) => {
    const r = await run("set_startup", { id: e.id, enabled: !e.enabled });
    if (r.ok) { setEntries((l) => l && l.map((x) => (x.id === e.id ? { ...x, enabled: !x.enabled } : x))); log(`Startup ${e.enabled ? "disabled" : "enabled"}: ${e.name}`); }
    else notify(`Could not change ${e.name}: ${r.error}`);
  };
  const on = entries?.filter((e) => e.enabled).length ?? 0;

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="Fixes" subtitle="Slow boot? Turn off apps that start with Windows. Fewer startup apps means a faster sign-in."
        actions={entries && <span className={`rounded-full px-4 py-2 text-sm ${on > 8 ? "bg-warn/15 text-warn" : "bg-ok/15 text-ok"}`}>{on} apps start with Windows</span>} />
      <PreviewNote /><AdminNote />
      {entries === null ? <Empty>Reading startup entries…</Empty> : entries.length === 0 ? <Empty>No startup entries found.</Empty> : (
        <ul className="space-y-3">
          {entries.map((e) => (
            <li key={e.id} className="glass-card flex items-center gap-4 p-4">
              <Switch checked={e.enabled} label={`${e.name} at startup`} onChange={() => toggle(e)} />
              <div className="min-w-0 flex-1"><div>{e.name}</div><div className="truncate text-xs muted" title={e.command}>{e.command}</div></div>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${e.scope === "User" ? "bg-accent/15 text-accent-soft" : "bg-warn/15 text-warn"}`}>{e.scope === "User" ? "Your account" : "All users (admin)"}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs muted">Shows entries from the Windows Run keys. Turning one off keeps it listed so you can switch it back on.</p>
    </div>
  );
}
