import { Bell, Search, Trophy } from "lucide-react";
import { NoticesPanel } from "./NoticesPanel";
import { CountUp } from "./CountUp";
import { useStore } from "../store/useStore";

export function TopBar() {
  const { setPalette, points, noticesOpen, setNotices } = useStore();
  const notifications = useStore((st) => st.notices.filter((n) => !n.read).length);
  return (
    <header className="grid shrink-0 grid-cols-[1fr_minmax(280px,480px)_1fr] items-center gap-4 px-8 py-4">
      <div />
      <button
        onClick={() => setPalette(true)}
        className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-2.5 text-sm text-slate-400 transition hover:border-accent/40 hover:bg-white/[0.06]"
      >
        <Search size={16} />
        <span className="flex-1 text-left">Search tweaks, pages, actions</span>
        <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[11px] text-slate-300">Ctrl K</kbd>
      </button>
      <div className="relative flex items-center justify-end gap-3">
        <button aria-label="Notifications" onClick={() => setNotices(!noticesOpen)} className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.035] text-slate-300 transition hover:bg-white/[0.07]">
          <Bell size={17} />
          {notifications > 0 && (
            <span className="absolute -right-1.5 -top-1.5 rounded-full bg-accent px-1.5 text-[10px] font-medium leading-4 text-white shadow-glow">
              {notifications > 9 ? "9+" : notifications}
            </span>
          )}
        </button>
        <NoticesPanel />
        <div className="flex items-center gap-2 rounded-full border border-warn/30 bg-warn/10 px-4 py-2 text-sm">
          <Trophy size={15} className="text-warn" />
          <span className="muted">Points</span>
          <span className="font-medium text-warn"><CountUp value={points} /></span>
        </div>
      </div>
    </header>
  );
}
