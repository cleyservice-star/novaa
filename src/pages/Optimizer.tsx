import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Banner, PageHeader } from "../components/ui";
import { call, run } from "../lib/tauri";
import { useStore } from "../store/useStore";

interface Proc { name: string; pid: number; memoryMb: number }
const MOCK: Proc[] = [["chrome.exe", 1204, 1180], ["Code.exe", 4412, 740], ["discord.exe", 3308, 520], ["steam.exe", 5120, 310], ["explorer.exe", 1880, 240], ["Spotify.exe", 7012, 210], ["svchost.exe", 912, 96]].map(([name, pid, memoryMb]) => ({ name: name as string, pid: pid as number, memoryMb: memoryMb as number }));
const LEVELS = ["Low", "Below normal", "Normal", "Above normal", "High"];
const WIN: Record<string, string> = { Low: "Idle", "Below normal": "BelowNormal", Normal: "Normal", "Above normal": "AboveNormal", High: "High" };

export function Optimizer() {
  const { priorities, setPriority, notify } = useStore();
  const [procs, setProcs] = useState<Proc[]>(MOCK);
  const [live, setLive] = useState(false);
  const load = useCallback(async () => {
    const r = await call<Proc[]>("list_processes");
    if (r) { setProcs(r); setLive(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="App Optimizer" subtitle="See which apps use the most memory and choose how much CPU priority each one gets."
        actions={<button className="btn-ghost" onClick={load}><RefreshCw size={15} />Refresh</button>} />
      <Banner>{live ? "Showing your running apps, largest memory use first." : "Sample list shown. Your real processes appear in the desktop app."} Priority applies to the running app right away and resets when it closes.</Banner>
      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-left text-xs muted"><tr><th className="px-5 py-3 font-normal">App</th><th className="px-5 py-3 font-normal">Memory</th><th className="px-5 py-3 font-normal">Priority</th></tr></thead>
          <tbody className="divide-y divide-white/[0.06]">
            {procs.map((p) => (
              <tr key={`${p.name}-${p.pid}`}>
                <td className="px-5 py-3">{p.name}</td>
                <td className="px-5 py-3 muted">{p.memoryMb.toFixed(0)} MB</td>
                <td className="px-5 py-3">
                  <select value={priorities[p.name] ?? "Normal"} onChange={async (e) => { const level = e.target.value; const r = await run("set_priority", { pid: p.pid, level: WIN[level] }); if (r.ok) setPriority(p.name, level); else notify(`Could not change ${p.name}: ${r.error}`); }} aria-label={`Priority for ${p.name}`} className="rounded-lg border border-white/10 bg-ink-800 px-2 py-1.5 text-xs">
                    {LEVELS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
