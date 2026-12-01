import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { CountUp } from "./CountUp";
import { ProgressBar } from "./ProgressBar";

interface Props {
  label: string;
  value: number;
  hardware: string;
  icon: LucideIcon;
  onDetails: () => void;
  delay?: number;
}

export function StatCard({ label, value, hardware, icon: Icon, onDetails, delay = 0 }: Props) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: "easeOut" }}
      className="glass-card flex flex-col p-6"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm muted">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent/15 text-accent-soft"><Icon size={17} /></span>
      </div>
      <div className="mt-4 flex items-baseline gap-1 font-light leading-none tracking-tight">
        <span className="text-[64px]"><CountUp value={value} /></span>
        <span className="text-2xl text-slate-500">%</span>
      </div>
      <div className="mt-3 truncate text-sm text-slate-300">{hardware}</div>
      <div className="mt-5"><ProgressBar value={value} /></div>
      <button onClick={onDetails} className="btn-ghost mt-5 w-fit py-2 text-xs">View details</button>
    </motion.section>
  );
}
