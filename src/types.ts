export type PageId =
  | "home" | "fixes" | "backups" | "resources"
  | "general" | "optimizer" | "network" | "debloat"
  | "profiles" | "advanced" | "bios";

export interface GpuStats {
  name: string;
  usage: number;      // %
  temp: number | null; // °C
  vramUsedGb: number;
  vramTotalGb: number;
}

export interface SystemStats {
  cpuName: string;
  cpuCores: number;
  cpuUsage: number;        // %
  cpuTemp: number | null;  // °C
  ramUsage: number;        // %
  ramUsedGb: number;
  ramTotalGb: number;
  gpu: GpuStats | null;
  /** "live" = everything from Rust, "mixed" = some fields mocked, "mock" = browser / no backend */
  source: "live" | "mixed" | "mock";
}

export interface HistoryPoint {
  cpu: number;
  gpu: number;
  ram: number;
  cpuTemp: number;
  gpuTemp: number;
}

export type MetricKind = "cpu" | "gpu" | "ram";

export interface NavItem {
  id: PageId;
  label: string;
  badge?: { text: string; tone: "blue" | "green" };
}

export type Risk = "Safe" | "Medium" | "Advanced";
export type Section = "general" | "advanced";

export interface Tweak {
  id: string;
  title: string;
  description: string;
  category: string;
  risk: Risk;
  section: Section;
  admin: boolean;
}

export interface Backup {
  id: string;
  ts: number;
  name: string;
  kind: "restore-point" | "profile";
  applied: string[];
}
export interface Activity { id: string; ts: number; text: string }
export interface Notice { id: string; ts: number; text: string; read: boolean }
export interface GameProfile { id: string; name: string; exe: string; presets: string[] }
export interface StartupApp { id: string; name: string; publisher: string; impact: "Low" | "Medium" | "High"; enabled: boolean }
export type DnsChoice = "system" | "cloudflare" | "google" | "custom";

export interface Saved { key: string; ty: string; value: string | null }
