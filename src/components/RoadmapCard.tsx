import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { ROADMAP_STEPS } from "../data/mock";
import { TOTAL_TWEAKS } from "../data/tweaks";
import { useActiveCount, useStore } from "../store/useStore";
import { run } from "../lib/tauri";
import { ProgressBar } from "./ProgressBar";

export function RoadmapCard() {
  const { gameSessionsThisWeek, backups, dns, profiles } = useStore();
  const activeTweaks = useActiveCount();
  const totalTweaks = TOTAL_TWEAKS;
  const steps = [true, backups.length > 0, activeTweaks >= 10, dns !== "system", profiles.length > 0];
  const done = steps.filter(Boolean).length;
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.5 }} className="glass-card flex flex-col p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-light">Optimization Roadmap</h2>
        <span className="rounded-full bg-ok/15 px-3 py-1 text-xs font-medium text-ok">{done === steps.length ? "Your system is tuned" : `${done} of ${steps.length} steps done`}</span>
      </div>

      <ol className="mt-6 flex items-start">
        {ROADMAP_STEPS.map((s, i) => {
          const complete = steps[i];
          return (
            <li key={s.id} className="relative flex flex-1 flex-col items-center gap-2 text-center">
              {i > 0 && <span className={`absolute right-1/2 top-4 h-px w-full ${steps[i] && steps[i - 1] ? "bg-accent" : "bg-white/10"}`} />}
              <span className={`relative z-10 grid h-8 w-8 place-items-center rounded-full border text-xs ${
                complete ? "border-accent bg-accent text-white shadow-glow" : "border-white/15 bg-ink-800 text-slate-500"}`}>
                {complete ? <Check size={15} /> : i + 1}
              </span>
              <span className={`text-xs ${complete ? "text-slate-200" : "muted"}`}>{s.label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 divide-y divide-white/[0.06] text-sm">
        <div className="space-y-2 py-3">
          <div className="flex justify-between"><span className="muted">Tweaks on</span><span>{activeTweaks} of {totalTweaks}</span></div>
          <ProgressBar value={(activeTweaks / totalTweaks) * 100} />
        </div>
        <div className="flex justify-between py-3"><span className="muted">Windows update</span><button className="text-accent-soft hover:underline" onClick={() => run("open_tool", { id: "windows-update" })}>Check now</button></div>
        <div className="flex justify-between py-3"><span className="muted">Game Mode sessions this week</span><span>{gameSessionsThisWeek}</span></div>
      </div>
    </motion.section>
  );
}
