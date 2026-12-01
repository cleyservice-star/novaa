import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { call } from "../lib/tauri";
import { MOCK_HARDWARE } from "../data/mock";
import { useStore } from "../store/useStore";
import type { SystemStats } from "../types";

interface Info { os: string; host: string; cpu: string; cores: number; ramTotalGb: number; storage: string }
interface Bios { board: string }

export function SystemInfoModal({ stats }: { stats: SystemStats }) {
  const { infoOpen, setInfo } = useStore();
  const [info, setInfoData] = useState<Info | null>(null);
  const [bios, setBios] = useState<Bios | null>(null);

  useEffect(() => { if (infoOpen) call<Info>("get_system_info").then(setInfoData); call<Bios>("get_bios_info").then(setBios); }, [infoOpen]);

  const rows: [string, string][] = [
    ["CPU", `${info?.cpu ?? stats.cpuName} · ${info?.cores ?? stats.cpuCores} cores`],
    ["GPU", stats.gpu?.name ?? MOCK_HARDWARE.gpuName],
    ["RAM", `${(info?.ramTotalGb ?? stats.ramTotalGb).toFixed(0)} GB`],
    ["OS", info?.os ?? "Windows 11 Pro (sample)"],
    ["Device name", info?.host ?? "NOVA-PC (sample)"],
    ["Motherboard", bios?.board ?? "Sample motherboard"],
    ["Storage", info?.storage || "1 TB NVMe SSD (sample)"],
  ];

  return (
    <AnimatePresence>
      {infoOpen && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setInfo(false)}>
          <motion.div role="dialog" aria-label="System info" className="glass-card w-[520px] bg-ink-900/90 p-6"
            initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-light">System info</h2>
              <button aria-label="Close" onClick={() => setInfo(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X size={18} /></button>
            </div>
            <dl className="mt-4 divide-y divide-white/[0.06] text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-3"><dt className="muted">{k}</dt><dd className="text-right">{v}</dd></div>
              ))}
            </dl>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
