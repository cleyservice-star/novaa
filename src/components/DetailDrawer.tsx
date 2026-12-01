import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import type { HistoryPoint, MetricKind, SystemStats } from "../types";

interface Props { kind: MetricKind | null; stats: SystemStats; history: HistoryPoint[]; onClose: () => void }

export function DetailDrawer({ kind, stats, history, onClose }: Props) {
  const gpu = stats.gpu;
  const content = kind && {
    cpu: {
      title: "CPU",
      series: history.map((h) => ({ v: h.cpu })),
      rows: [
        ["Processor", stats.cpuName],
        ["Cores", String(stats.cpuCores)],
        ["Usage", `${stats.cpuUsage.toFixed(0)}%`],
        ["Temperature", stats.cpuTemp == null ? "n/a" : `${stats.cpuTemp.toFixed(0)}°C`],
      ],
    },
    gpu: {
      title: "GPU",
      series: history.map((h) => ({ v: h.gpu })),
      rows: [
        ["Graphics card", gpu?.name ?? "n/a"],
        ["Usage", gpu ? `${gpu.usage.toFixed(0)}%` : "n/a"],
        ["Temperature", gpu?.temp == null ? "n/a" : `${gpu.temp.toFixed(0)}°C`],
        ["VRAM", gpu ? `${gpu.vramUsedGb.toFixed(1)} / ${gpu.vramTotalGb.toFixed(0)} GB` : "n/a"],
      ],
    },
    ram: {
      title: "Memory",
      series: history.map((h) => ({ v: h.ram })),
      rows: [
        ["Used", `${stats.ramUsedGb.toFixed(1)} GB`],
        ["Total", `${stats.ramTotalGb.toFixed(0)} GB`],
        ["Usage", `${stats.ramUsage.toFixed(0)}%`],
      ],
    },
  }[kind];

  return (
    <AnimatePresence>
      {kind && content && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog" aria-label={`${content.title} details`}
            className="fixed bottom-0 right-0 top-10 z-50 w-[400px] border-l border-white/10 bg-ink-900/95 p-6 backdrop-blur-xl"
            initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }} transition={{ type: "spring", stiffness: 320, damping: 36 }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-light">{content.title} details</h2>
              <button aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X size={18} /></button>
            </div>
            <div className="mt-2 text-xs muted">
              {stats.source === "live" ? "Live data" : stats.source === "mixed" ? "Live data, some sensors simulated" : "Simulated data (no backend)"}
            </div>
            <div className="mt-6 h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={content.series}>
                  <defs>
                    <linearGradient id="drawerFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6a8bff" stopOpacity={0.4} /><stop offset="100%" stopColor="#3b5bff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <YAxis domain={[0, 100]} hide />
                  <Area type="monotone" dataKey="v" stroke="#6a8bff" strokeWidth={2} fill="url(#drawerFill)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <dl className="mt-6 divide-y divide-white/[0.06] text-sm">
              {content.rows.map(([k, v]) => (
                <div key={k} className="flex justify-between py-3"><dt className="muted">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
