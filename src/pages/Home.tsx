import { motion } from "framer-motion";
import { Cpu, MemoryStick, MonitorPlay } from "lucide-react";
import { useState } from "react";
import { DetailDrawer } from "../components/DetailDrawer";
import { RoadmapCard } from "../components/RoadmapCard";
import { StatCard } from "../components/StatCard";
import { TempChart } from "../components/TempChart";
import { useSystemStats } from "../hooks/useSystemStats";
import { useActiveCount, useStore } from "../store/useStore";
import type { MetricKind } from "../types";

export function Home({ stats, history }: ReturnType<typeof useSystemStats>) {
  const { username, setInfo, setPage } = useStore();
  const active = useActiveCount();
  const [drawer, setDrawer] = useState<MetricKind | null>(null);

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 pb-10">
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card flex flex-wrap items-center justify-between gap-4 p-8">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Welcome back, {username}</h1>
          <p className="mt-2 max-w-[56ch] text-sm muted">Your PC is running with {active} tweaks active. Check live performance below or pick up where you left off.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" onClick={() => setInfo(true)}>System info</button>
          <button className="btn-ghost" onClick={() => setPage("backups")}>Create backup</button>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <StatCard delay={0.1} label="CPU Usage" icon={Cpu} value={stats.cpuUsage}
          hardware={`${stats.cpuName} · ${stats.cpuCores} cores`} onDetails={() => setDrawer("cpu")} />
        <StatCard delay={0.18} label="GPU Usage" icon={MonitorPlay} value={stats.gpu?.usage ?? 0}
          hardware={stats.gpu ? `${stats.gpu.name} · ${stats.gpu.vramTotalGb.toFixed(0)} GB` : "No GPU detected"} onDetails={() => setDrawer("gpu")} />
        <StatCard delay={0.26} label="RAM Usage" icon={MemoryStick} value={stats.ramUsage}
          hardware={`${stats.ramUsedGb.toFixed(1)} of ${stats.ramTotalGb.toFixed(0)} GB`} onDetails={() => setDrawer("ram")} />
      </div>

      <TempChart history={history} cpuTemp={stats.cpuTemp} gpuTemp={stats.gpu?.temp ?? null} />
      <RoadmapCard />

      <DetailDrawer kind={drawer} stats={stats} history={history} onClose={() => setDrawer(null)} />
    </div>
  );
}
