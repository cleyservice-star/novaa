import { useEffect, useState } from "react";
import { call } from "../lib/tauri";
import { createMockSource, seedHistory } from "../data/mock";
import type { HistoryPoint, SystemStats } from "../types";

type Live = Omit<SystemStats, "source">;

function merge(live: Live | null, mock: SystemStats): SystemStats {
  if (!live) return mock;
  const gpu = live.gpu ?? mock.gpu;
  const cpuTemp = live.cpuTemp ?? mock.cpuTemp;
  const complete = !!live.gpu && live.cpuTemp != null && live.gpu.temp != null;
  return { ...live, gpu, cpuTemp, source: complete ? "live" : "mixed" };
}

const toPoint = (s: SystemStats): HistoryPoint => ({
  cpu: s.cpuUsage,
  gpu: s.gpu?.usage ?? 0,
  ram: s.ramUsage,
  cpuTemp: s.cpuTemp ?? 0,
  gpuTemp: s.gpu?.temp ?? 0,
});

export function useSystemStats() {
  const [stats, setStats] = useState<SystemStats>(() => createMockSource().next());
  const [history, setHistory] = useState<HistoryPoint[]>(() => seedHistory(60));

  useEffect(() => {
    let alive = true;
    const mock = createMockSource();
    const tick = async () => {
      const live = await call<Live>("get_system_stats");
      if (!alive) return;
      const next = merge(live, mock.next());
      setStats(next);
      setHistory((h) => [...h.slice(-59), toPoint(next)]);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return { stats, history };
}
