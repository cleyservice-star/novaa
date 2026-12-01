import { AnimatePresence, motion } from "framer-motion";
import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { isTauri, tryCall } from "../lib/tauri";
import { useStore } from "../store/useStore";
import type { Risk } from "../types";

export const fmtTime = (ts: number) =>
  new Date(ts).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-light tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 max-w-[62ch] text-sm muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition ${checked ? "border-accent/60" : "border-white/15 bg-white/[0.06]"}`}
      style={checked ? { background: "linear-gradient(135deg,#3b5bff,#6a8bff)" } : undefined}>
      <span className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

const RISK_STYLE: Record<Risk, string> = {
  Safe: "bg-ok/15 text-ok",
  Medium: "bg-warn/15 text-warn",
  Advanced: "bg-bad/15 text-bad",
};
export const RiskBadge = ({ risk }: { risk: Risk }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${RISK_STYLE[risk]}`}>{risk}</span>
);

export function Banner({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-accent/25 bg-accent/10 px-4 py-3 text-sm text-slate-300">
      <Info size={16} className="mt-0.5 shrink-0 text-accent-soft" />
      <div>{children}</div>
    </div>
  );
}

export function Dialog({ open, title, children, footer, onClose }: { open: boolean; title: string; children: ReactNode; footer: ReactNode; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[55] grid place-items-center bg-black/60 p-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-label={title} className="glass-card max-h-[80vh] w-[540px] overflow-y-auto bg-ink-900/95 p-6"
            initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-light">{title}</h2>
            <div className="mt-3 text-sm text-slate-300">{children}</div>
            <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-white/10 px-6 py-10 text-center text-sm muted">{children}</div>
);

export const PreviewNote = () =>
  isTauri ? null : <Banner>Browser preview: changes are simulated. Open the desktop app (npm run tauri dev) to change Windows for real.</Banner>;

export async function restartAsAdmin(): Promise<string | null> {
  const r = await tryCall("relaunch_as_admin");
  return r.ok ? null : r.error;
}

export function AdminNote() {
  const isAdmin = useStore((s) => s.isAdmin);
  if (isAdmin !== false) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-slate-200">
      <span>NovaTune is not running as administrator. Tweaks marked as needing admin rights will fail until you restart it.</span>
      <button className="btn-ghost px-3 py-2 text-xs" onClick={() => restartAsAdmin()}>Restart as administrator</button>
    </div>
  );
}
