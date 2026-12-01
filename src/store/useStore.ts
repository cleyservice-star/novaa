import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_STARTUP, TWEAK_BY_ID, TWEAKS } from "../data/tweaks";
import { run } from "../lib/tauri";
import type { Activity, Backup, DnsChoice, GameProfile, Notice, PageId, Saved, StartupApp } from "../types";

export const RANKS = [
  { name: "Rookie", min: 0 },
  { name: "Contender", min: 500 },
  { name: "Veteran", min: 1200 },
  { name: "Elite", min: 2000 },
  { name: "Champion", min: 2800 },
] as const;
export const rankFor = (points: number) => [...RANKS].reverse().find((r) => points >= r.min)?.name ?? "Rookie";

const uid = () => Math.random().toString(36).slice(2, 10);
const MAX_LOG = 200;

interface Gate { ids: string[]; mode: "apply" | "revert" }

interface State {
  // UI (not persisted)
  page: PageId;
  paletteOpen: boolean;
  infoOpen: boolean;
  noticesOpen: boolean;
  tweakQuery: string;
  gate: Gate | null;
  isAdmin: boolean | null;
  // Persisted
  sidebarCollapsed: boolean;
  gameMode: boolean;
  gameModeApplied: string[];
  username: string;
  points: number;
  applied: string[];
  backups: Backup[];
  activity: Activity[];
  notices: Notice[];
  gameSessionsThisWeek: number;
  removedApps: string[];
  dns: DnsChoice;
  customDns: string;
  profiles: GameProfile[];
  startup: StartupApp[];
  priorities: Record<string, string>;
  originals: Record<string, Saved[]>;

  setPage: (p: PageId) => void;
  toggleSidebar: () => void;
  setPalette: (o: boolean) => void;
  setInfo: (o: boolean) => void;
  setNotices: (o: boolean) => void;
  setTweakQuery: (q: string) => void;
  log: (text: string) => void;
  notify: (text: string) => void;
  markAllRead: () => void;
  requestChange: (ids: string[], mode: "apply" | "revert") => void;
  closeGate: () => void;
  commit: (ids: string[], mode: "apply" | "revert") => Promise<void>;
  setAdmin: (a: boolean) => void;
  syncStates: (map: Record<string, boolean | null>) => void;
  setRemovedApps: (names: string[]) => void;
  createBackup: (name: string, kind: Backup["kind"]) => void;
  deleteBackup: (id: string) => void;
  restoreBackup: (id: string) => Promise<void>;
  removeApps: (names: string[]) => Promise<void>;
  restoreApps: (names: string[]) => Promise<void>;
  setDns: (d: DnsChoice, custom?: string) => void;
  addProfile: (name: string, exe: string) => void;
  removeProfile: (id: string) => void;
  toggleProfilePreset: (id: string, tweakId: string) => void;
  toggleGameMode: () => Promise<void>;
  toggleStartup: (id: string) => void;
  setPriority: (proc: string, p: string) => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      page: "home", paletteOpen: false, infoOpen: false, noticesOpen: false, tweakQuery: "", gate: null, isAdmin: null,
      sidebarCollapsed: false, gameMode: false, gameModeApplied: [], username: "Ad", points: 2890,
      applied: [], originals: {},
      backups: [], activity: [], gameSessionsThisWeek: 7, removedApps: [], dns: "system", customDns: "",
      profiles: [],
      notices: [{ id: "welcome", ts: Date.now(), text: "Welcome to NovaTune. Create a backup before applying Medium or Advanced tweaks.", read: false }],
      startup: DEFAULT_STARTUP.map(([id, name, publisher, impact, enabled]) => ({ id, name, publisher, impact, enabled })),
      priorities: {},

      setPage: (page) => set({ page, tweakQuery: "" }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setPalette: (paletteOpen) => set({ paletteOpen }),
      setInfo: (infoOpen) => set({ infoOpen }),
      setNotices: (noticesOpen) => set({ noticesOpen }),
      setTweakQuery: (tweakQuery) => set({ tweakQuery }),
      log: (text) => set((s) => ({ activity: [{ id: uid(), ts: Date.now(), text }, ...s.activity].slice(0, MAX_LOG) })),
      notify: (text) => set((s) => ({ notices: [{ id: uid(), ts: Date.now(), text, read: false }, ...s.notices].slice(0, 30) })),
      markAllRead: () => set((s) => ({ notices: s.notices.map((n) => ({ ...n, read: true })) })),

      requestChange: (ids, mode) => {
        const s = get();
        const list = ids.map((i) => TWEAK_BY_ID[i]).filter((t) => t && (mode === "apply" ? !s.applied.includes(t.id) : s.applied.includes(t.id)));
        if (!list.length) return;
        const needsBackup = mode === "apply" && list.some((t) => t.risk !== "Safe");
        const needsAdmin = list.some((t) => t.admin);
        if (!needsBackup && !needsAdmin) get().commit(list.map((t) => t.id), mode);
        else set({ gate: { ids: list.map((t) => t.id), mode } });
      },
      closeGate: () => set({ gate: null }),
      commit: async (ids, mode) => {
        set({ gate: null });
        const done: string[] = [];
        for (const id of ids) {
          const title = TWEAK_BY_ID[id]?.title ?? id;
          const r = mode === "apply"
            ? await run<Saved[]>("apply_tweak", { id })
            : await run("revert_tweak", { id, saved: get().originals[id] ?? [] });
          if (r.ok) {
            done.push(id);
            if (mode === "apply") set((s) => ({ originals: { ...s.originals, [id]: (r.value as Saved[] | undefined) ?? [] } }));
            get().log(`${mode === "apply" ? "Applied" : "Reverted"}: ${title}`);
          } else {
            get().log(`Failed: ${title} (${r.error})`);
            get().notify(`${title} was not ${mode === "apply" ? "applied" : "reverted"}: ${r.error}`);
          }
        }
        if (!done.length) return;
        set((s) => {
          const next = new Set(s.applied);
          done.forEach((i) => (mode === "apply" ? next.add(i) : next.delete(i)));
          const delta = done.length * 10;
          return { applied: [...next], points: mode === "apply" ? s.points + delta : Math.max(0, s.points - delta) };
        });
      },
      setAdmin: (isAdmin) => set({ isAdmin }),
      syncStates: (map) => set((s) => {
        const next = new Set(s.applied);
        for (const [id, v] of Object.entries(map)) { if (v === true) next.add(id); else if (v === false) next.delete(id); }
        return { applied: [...next].filter((i) => TWEAK_BY_ID[i]) };
      }),
      setRemovedApps: (removedApps) => set({ removedApps }),

      createBackup: (name, kind) => {
        const s = get();
        set({ backups: [{ id: uid(), ts: Date.now(), name, kind, applied: [...s.applied] }, ...s.backups], points: s.points + 20 });
        get().log(`Backup created: ${name}`);
      },
      deleteBackup: (id) => { set((s) => ({ backups: s.backups.filter((b) => b.id !== id) })); get().log("Backup deleted"); },
      restoreBackup: async (id) => {
        const b = get().backups.find((x) => x.id === id);
        if (!b) return;
        const cur = get().applied;
        const target = b.applied.filter((i) => TWEAK_BY_ID[i]);
        await get().commit(cur.filter((i) => !target.includes(i)), "revert");
        await get().commit(target.filter((i) => !get().applied.includes(i)), "apply");
        get().log(`Restored backup: ${b.name}`);
        get().notify(`Restored "${b.name}".`);
      },

      removeApps: async (names) => {
        const ok: string[] = [];
        for (const name of names) {
          const r = await run("remove_app", { name });
          if (r.ok) ok.push(name); else get().notify(`Could not remove ${name}: ${r.error}`);
        }
        if (ok.length) { set((s) => ({ removedApps: [...new Set([...s.removedApps, ...ok])] })); get().log(`Removed ${ok.length} preinstalled app(s)`); }
      },
      restoreApps: async (names) => {
        const ok: string[] = [];
        for (const name of names) {
          const r = await run("restore_app", { name });
          if (r.ok) ok.push(name); else get().notify(`Could not restore ${name}: ${r.error}`);
        }
        if (ok.length) { set((s) => ({ removedApps: s.removedApps.filter((n) => !ok.includes(n)) })); get().log(`Restored ${ok.length} app(s)`); }
      },
      setDns: (dns, custom) => { set((s) => ({ dns, customDns: custom ?? s.customDns })); get().log(`DNS set to ${dns}`); },

      addProfile: (name, exe) => { set((s) => ({ profiles: [...s.profiles, { id: uid(), name, exe, presets: [] }] })); get().log(`Game profile added: ${name}`); },
      removeProfile: (id) => set((s) => ({ profiles: s.profiles.filter((p) => p.id !== id) })),
      toggleProfilePreset: (id, tweakId) => set((s) => ({
        profiles: s.profiles.map((p) => p.id !== id ? p : { ...p, presets: p.presets.includes(tweakId) ? p.presets.filter((x) => x !== tweakId) : [...p.presets, tweakId] }),
      })),
      toggleGameMode: async () => {
        const s = get();
        const exes = s.profiles.map((p) => p.exe);
        if (!s.gameMode) {
          const wanted = [...new Set(s.profiles.flatMap((p) => p.presets))].filter((i) => !s.applied.includes(i));
          set({ gameMode: true, gameSessionsThisWeek: s.gameSessionsThisWeek + 1 });
          await get().commit(wanted, "apply");
          set({ gameModeApplied: wanted.filter((i) => get().applied.includes(i)) });
          for (const exe of exes) await run("set_priority_by_name", { name: exe, level: "High" });
          get().log(`Game Mode started (${get().gameModeApplied.length} tweaks, ${exes.length} game(s) set to high priority)`);
        } else {
          const undo = s.gameModeApplied;
          set({ gameMode: false, gameModeApplied: [] });
          await get().commit(undo, "revert");
          for (const exe of exes) await run("set_priority_by_name", { name: exe, level: "Normal" });
          get().log("Game Mode stopped");
        }
      },

      toggleStartup: (id) => {
        set((s) => ({ startup: s.startup.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)) }));
        const a = get().startup.find((x) => x.id === id);
        if (a) get().log(`Startup ${a.enabled ? "enabled" : "disabled"}: ${a.name}`);
      },
      setPriority: (proc, p) => { set((s) => ({ priorities: { ...s.priorities, [proc]: p } })); get().log(`Priority for ${proc}: ${p}`); },
    }),
    {
      name: "novatune-config",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ page, paletteOpen, infoOpen, noticesOpen, tweakQuery, gate, isAdmin, ...persisted }) => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(persisted)) if (typeof v !== "function") out[k] = v;
        return out as never;
      },
    }
  )
);

export const useActiveCount = () => useStore((s) => s.applied.filter((i) => TWEAKS.some((t) => t.id === i)).length);
