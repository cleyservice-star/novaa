import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { motion } from "framer-motion";
import type { HistoryPoint } from "../types";

export function TempChart({ history, cpuTemp, gpuTemp }: { history: HistoryPoint[]; cpuTemp: number | null; gpuTemp: number | null }) {
  const [target, setTarget] = useState<"cpu" | "gpu">("cpu");
  const data = history.map((h, i) => ({ t: i - history.length + 1, v: Math.round(target === "cpu" ? h.cpuTemp : h.gpuTemp) }));
  const current = target === "cpu" ? cpuTemp : gpuTemp;
  const tone = current == null ? "text-slate-300" : current >= 80 ? "text-bad" : current >= 70 ? "text-warn" : "text-ok";

  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }} className="glass-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-light">{target === "cpu" ? "CPU" : "GPU"} Temperature</h2>
          <span className={`rounded-full bg-white/5 px-3 py-1 text-sm font-medium ${tone}`}>
            {current == null ? "n/a" : `${Math.round(current)}°C`}
          </span>
        </div>
        <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1 text-sm" role="tablist">
          {(["cpu", "gpu"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={target === k} onClick={() => setTarget(k)}
              className={`rounded-lg px-4 py-1.5 transition ${target === k ? "text-white" : "text-slate-400 hover:text-slate-200"}`}
              style={target === k ? { background: "linear-gradient(135deg,#3b5bff,#6a8bff)" } : undefined}>
              {k.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6a8bff" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#3b5bff" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="tempLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3b5bff" />
                <stop offset="100%" stopColor="#6a8bff" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis dataKey="t" tickFormatter={(v) => (v === 0 ? "now" : `${v}s`)} stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} interval={14} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}°`} stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} />
            <Tooltip
              contentStyle={{ background: "rgba(13,17,34,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
              formatter={(v: number) => [`${v}°C`, target.toUpperCase()]}
              labelFormatter={(l: number) => (l === 0 ? "now" : `${-l}s ago`)}
            />
            <Area type="monotone" dataKey="v" stroke="url(#tempLine)" strokeWidth={2.5} fill="url(#tempFill)" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
}
