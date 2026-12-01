import { motion } from "framer-motion";
import {
  Archive, BookOpen, ChevronsLeft, Cpu, Crown, FlaskConical, Gamepad2, Gauge, Home,
  LogOut, SlidersHorizontal, Trash2, Wifi, Wrench, Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { rankFor, useActiveCount, useStore } from "../store/useStore";
import { TOTAL_TWEAKS } from "../data/tweaks";
import { win } from "../lib/tauri";
import type { NavItem, PageId } from "../types";

const ICONS: Record<PageId, LucideIcon> = {
  home: Home, fixes: Wrench, backups: Archive, resources: BookOpen,
  general: SlidersHorizontal, optimizer: Gauge, network: Wifi, debloat: Trash2,
  profiles: Gamepad2, advanced: FlaskConical, bios: Cpu,
};

export function Sidebar() {
  const { page, setPage, sidebarCollapsed: collapsed, toggleSidebar, gameMode, toggleGameMode,
    username, points } = useStore();
  const activeTweaks = useActiveCount();
  const totalTweaks = TOTAL_TWEAKS;

  const group1: NavItem[] = [
    { id: "home", label: "Home" },
    { id: "fixes", label: "Fixes" },
    { id: "backups", label: "Backups" },
    { id: "resources", label: "Resources" },
  ];
  const group2: NavItem[] = [
    { id: "general", label: "General", badge: { text: `${activeTweaks}/${totalTweaks}`, tone: "blue" } },
    { id: "optimizer", label: "App Optimizer" },
    { id: "network", label: "Network" },
    { id: "debloat", label: "Debloat" },
    { id: "profiles", label: "Game Profiles" },
    { id: "advanced", label: "Advanced" },
    { id: "bios", label: "BIOS", badge: { text: "Supported", tone: "green" } },
  ];

  const renderItem = (item: NavItem) => {
    const Icon = ICONS[item.id];
    const active = page === item.id;
    return (
      <button
        key={item.id}
        onClick={() => setPage(item.id)}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
          active ? "text-white" : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
        }`}
      >
        {active && (
          <motion.span
            layoutId="nav-active"
            className="absolute inset-0 rounded-xl border border-accent/40"
            style={{ background: "linear-gradient(135deg, rgba(59,91,255,0.25), rgba(106,139,255,0.08))", boxShadow: "0 0 24px -6px rgba(59,91,255,0.6)" }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          />
        )}
        <Icon size={18} className="relative shrink-0" />
        {!collapsed && <span className="relative flex-1 text-left">{item.label}</span>}
        {!collapsed && item.badge && (
          <span
            className={`relative rounded-full px-2 py-0.5 text-[11px] font-medium ${
              item.badge.tone === "green" ? "bg-ok/15 text-ok" : "bg-accent/20 text-accent-soft"
            }`}
          >
            {item.badge.text}
          </span>
        )}
      </button>
    );
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 84 : 280 }}
      transition={{ type: "spring", stiffness: 300, damping: 34 }}
      className="flex shrink-0 flex-col border-r border-white/[0.06] bg-ink-900/50 backdrop-blur-xl"
    >
      <div className="flex items-center justify-between px-4 pb-3 pt-5">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-glow"
               style={{ background: "linear-gradient(135deg,#3b5bff,#6a8bff)" }}>
            <Zap size={20} />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="text-base font-medium">NovaTune</div>
              <div className="text-xs muted">Tweaking Utility</div>
            </div>
          )}
        </div>
        {!collapsed && (
          <button aria-label="Collapse sidebar" onClick={toggleSidebar} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-white">
            <ChevronsLeft size={18} />
          </button>
        )}
      </div>
      {collapsed && (
        <button aria-label="Expand sidebar" onClick={toggleSidebar} className="mx-auto mb-2 rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-white">
          <ChevronsLeft size={18} className="rotate-180" />
        </button>
      )}

      <div className="px-4 pb-3">
        <button
          onClick={toggleGameMode}
          aria-pressed={gameMode}
          className={`flex w-full items-center gap-3 rounded-full border px-3 py-2 text-sm transition ${
            gameMode ? "border-ok/40 bg-ok/10 text-ok" : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
          }`}
        >
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${gameMode ? "bg-ok shadow-[0_0_10px_#34d399]" : "bg-slate-600"}`} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Game Mode</span>
              <span className="text-xs opacity-70">{gameMode ? "On" : "Off"}</span>
            </>
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {group1.map(renderItem)}
        <div className="mx-3 my-3 h-px bg-white/[0.06]" />
        {group2.map(renderItem)}
      </nav>

      <div className="space-y-2 p-3">
        <div className="glass-card flex items-center gap-3 p-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-medium text-white"
               style={{ background: "linear-gradient(135deg,#3b5bff,#8b5cf6)" }}>
            {username.slice(0, 1).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5 text-sm font-medium">
                <span className="truncate">{username}</span>
                <Crown size={14} className="shrink-0 text-warn" />
              </div>
              <div className="text-xs text-accent-soft">{rankFor(points)}</div>
            </div>
          )}
        </div>
        <button onClick={() => win.close()} title="Exit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-300">
          <LogOut size={18} className="shrink-0" />
          {!collapsed && "Exit"}
        </button>
      </div>
    </motion.aside>
  );
}
