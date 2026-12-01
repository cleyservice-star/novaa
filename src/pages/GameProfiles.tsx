import { Gamepad2, Trash2 } from "lucide-react";
import { useState } from "react";
import { Banner, Empty, PageHeader } from "../components/ui";
import { TWEAKS } from "../data/tweaks";
import { useStore } from "../store/useStore";

const PRESETS = TWEAKS.filter((t) => t.risk === "Safe" && ["Gaming", "Performance", "Network"].includes(t.category) && !t.admin);

export function GameProfiles() {
  const { profiles, addProfile, removeProfile, toggleProfilePreset, gameMode, toggleGameMode } = useStore();
  const [exe, setExe] = useState("");
  const valid = /^[\w\-. ()]+\.exe$/i.test(exe.trim());
  const add = () => { const e = exe.trim(); addProfile(e.replace(/\.exe$/i, ""), e); setExe(""); };

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="Game Profiles" subtitle="Pick the tweaks each game should run with. Game Mode applies them when you start it and reverts them when you stop."
        actions={<button className={gameMode ? "btn-ghost border-ok/40 text-ok" : "btn-primary"} onClick={toggleGameMode}><Gamepad2 size={16} />{gameMode ? "Stop Game Mode" : "Start Game Mode"}</button>} />
      <Banner>Game Mode applies the chosen tweaks and sets each listed game to high CPU priority while it runs. Profiles use Safe tweaks that need no admin rights, so there are no prompts. Stopping Game Mode reverts everything.</Banner>

      <section className="glass-card mb-5 flex flex-wrap items-center gap-3 p-5">
        <input value={exe} onChange={(e) => setExe(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valid && add()} placeholder="Game file name, e.g. cs2.exe" aria-label="Game executable"
          className="min-w-[240px] flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm outline-none focus:border-accent/50" style={{ userSelect: "text" }} />
        <button className="btn-primary disabled:opacity-40" disabled={!valid} onClick={add}>Add game</button>
        {exe && !valid && <span className="w-full text-xs text-warn">Enter a file name ending in .exe.</span>}
      </section>

      {profiles.length === 0 ? <Empty>No games yet. Add a game’s .exe file name to build its profile.</Empty> : (
        <ul className="space-y-4">
          {profiles.map((p) => (
            <li key={p.id} className="glass-card p-5">
              <div className="flex items-center justify-between">
                <div><div className="font-medium">{p.name}</div><div className="text-xs muted">{p.exe}</div></div>
                <button aria-label={`Remove ${p.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300" onClick={() => removeProfile(p.id)}><Trash2 size={15} /></button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {PRESETS.map((t) => (
                  <button key={t.id} aria-pressed={p.presets.includes(t.id)} onClick={() => toggleProfilePreset(p.id, t.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs transition ${p.presets.includes(t.id) ? "border-accent/60 bg-accent/20 text-white" : "border-white/10 text-slate-400 hover:text-slate-200"}`}>{t.title}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
