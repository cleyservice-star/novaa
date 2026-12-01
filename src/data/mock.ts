import type { GpuStats, HistoryPoint, SystemStats } from "../types";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const walk = (v: number, step: number, lo: number, hi: number) =>
  clamp(v + (Math.random() - 0.5) * step, lo, hi);

export const MOCK_HARDWARE = {
  cpuName: "Ryzen 5 7500F",
  cpuCores: 6,
  gpuName: "GeForce RTX 4060",
  ramTotalGb: 32,
  vramTotalGb: 8,
};

/** Smooth random walk so the UI looks alive when no real data is available. */
export function createMockSource() {
  let cpu = 18, gpu = 34, ram = 52, cpuTemp = 46, gpuTemp = 49;
  return {
    next(): SystemStats {
      cpu = walk(cpu, 14, 4, 88);
      gpu = walk(gpu, 18, 2, 96);
      ram = walk(ram, 2.4, 38, 78);
      cpuTemp = walk(cpuTemp + (cpu - 30) * 0.02, 3, 34, 82);
      gpuTemp = walk(gpuTemp + (gpu - 40) * 0.02, 3, 36, 84);
      const gpuStats: GpuStats = {
        name: MOCK_HARDWARE.gpuName,
        usage: gpu,
        temp: gpuTemp,
        vramUsedGb: (gpu / 100) * 5.2 + 1.1,
        vramTotalGb: MOCK_HARDWARE.vramTotalGb,
      };
      return {
        cpuName: MOCK_HARDWARE.cpuName,
        cpuCores: MOCK_HARDWARE.cpuCores,
        cpuUsage: cpu,
        cpuTemp,
        ramUsage: ram,
        ramUsedGb: (ram / 100) * MOCK_HARDWARE.ramTotalGb,
        ramTotalGb: MOCK_HARDWARE.ramTotalGb,
        gpu: gpuStats,
        source: "mock",
      };
    },
  };
}

export function seedHistory(n = 60): HistoryPoint[] {
  const src = createMockSource();
  return Array.from({ length: n }, () => {
    const s = src.next();
    return { cpu: s.cpuUsage, gpu: s.gpu!.usage, ram: s.ramUsage, cpuTemp: s.cpuTemp!, gpuTemp: s.gpu!.temp! };
  });
}

export const ROADMAP_STEPS = [
  { id: "scan", label: "System scan" },
  { id: "backup", label: "Backup" },
  { id: "core", label: "Core tweaks" },
  { id: "network", label: "Network" },
  { id: "profile", label: "Game profile" },
];
