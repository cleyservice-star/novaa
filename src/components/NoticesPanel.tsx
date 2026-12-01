import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../store/useStore";
import { Empty, fmtTime } from "./ui";

export function NoticesPanel() {
  const { noticesOpen, setNotices, notices, markAllRead } = useStore();
  return (
    <AnimatePresence>
      {noticesOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setNotices(false)} />
          <motion.div role="dialog" aria-label="Notifications" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="glass-card absolute right-0 top-14 z-40 w-[360px] bg-ink-900/95 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-light">Notifications</h2>
              <button className="text-xs text-accent-soft hover:underline" onClick={markAllRead}>Mark all read</button>
            </div>
            {notices.length === 0 ? <Empty>You are all caught up.</Empty> : (
              <ul className="max-h-80 space-y-2 overflow-y-auto">
                {notices.map((n) => (
                  <li key={n.id} className={`rounded-lg px-3 py-2.5 text-sm ${n.read ? "bg-white/[0.03] text-slate-400" : "bg-accent/10 text-slate-100"}`}>
                    <div>{n.text}</div><div className="mt-1 text-[11px] muted">{fmtTime(n.ts)}</div>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
