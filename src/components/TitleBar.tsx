import { Minus, Square, X } from "lucide-react";
import { win } from "../lib/tauri";

export function TitleBar() {
  return (
    <div
      data-tauri-drag-region
      className="flex h-10 shrink-0 items-center justify-between border-b border-white/[0.06] bg-ink-950/60 pl-4 backdrop-blur"
      onDoubleClick={() => win.toggleMaximize()}
    >
      <div data-tauri-drag-region className="flex items-center gap-2 text-xs text-slate-400">
        <span className="h-2 w-2 rounded-full bg-accent-soft shadow-[0_0_10px_#6a8bff]" />
        NovaTune
      </div>
      <div className="flex h-full">
        <button aria-label="Minimize" onClick={() => win.minimize()} className="grid w-12 place-items-center text-slate-400 transition hover:bg-white/5 hover:text-white">
          <Minus size={15} />
        </button>
        <button aria-label="Maximize" onClick={() => win.toggleMaximize()} className="grid w-12 place-items-center text-slate-400 transition hover:bg-white/5 hover:text-white">
          <Square size={12} />
        </button>
        <button aria-label="Close" onClick={() => win.close()} className="grid w-12 place-items-center text-slate-400 transition hover:bg-red-500/80 hover:text-white">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
