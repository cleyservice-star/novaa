import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { CommandPalette } from "./components/CommandPalette";
import { Sidebar } from "./components/Sidebar";
import { SystemInfoModal } from "./components/SystemInfoModal";
import { TitleBar } from "./components/TitleBar";
import { TopBar } from "./components/TopBar";
import { useSystemStats } from "./hooks/useSystemStats";
import { ApplyGate } from "./components/ApplyGate";
import { Backups } from "./pages/Backups";
import { Bios } from "./pages/Bios";
import { Debloat } from "./pages/Debloat";
import { Fixes } from "./pages/Fixes";
import { GameProfiles } from "./pages/GameProfiles";
import { Home } from "./pages/Home";
import { Network } from "./pages/Network";
import { Optimizer } from "./pages/Optimizer";
import { Resources } from "./pages/Resources";
import { TweaksPage } from "./pages/TweaksPage";
import { TWEAKS } from "./data/tweaks";
import { call } from "./lib/tauri";
import { useStore } from "./store/useStore";

export default function App() {
  const live = useSystemStats();
  const page = useStore((s) => s.page);

  useEffect(() => {
    // Read the real Windows state once at startup so the toggles match reality.
    (async () => {
      const admin = await call<boolean>("is_admin");
      if (admin !== null) useStore.getState().setAdmin(admin);
      const states = await call<Record<string, boolean | null>>("tweak_states", { ids: TWEAKS.map((t) => t.id) });
      if (states) useStore.getState().syncStates(states);
    })();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const { paletteOpen, setPalette } = useStore.getState();
        setPalette(!paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app-bg flex h-full flex-col">
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="flex-1 overflow-y-auto px-8">
            <AnimatePresence mode="wait">
              <motion.div key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {page === "home" && <Home {...live} />}
                {page === "fixes" && <Fixes />}
                {page === "backups" && <Backups />}
                {page === "resources" && <Resources />}
                {page === "general" && <TweaksPage section="general" />}
                {page === "advanced" && <TweaksPage section="advanced" />}
                {page === "optimizer" && <Optimizer />}
                {page === "network" && <Network />}
                {page === "debloat" && <Debloat />}
                {page === "profiles" && <GameProfiles />}
                {page === "bios" && <Bios />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <CommandPalette />
      <ApplyGate />
      <SystemInfoModal stats={live.stats} />
    </div>
  );
}
