# NovaTune

Desktop PC tweaking and optimization utility for Windows 10/11. Tauri 2 + React + TypeScript + Vite + Tailwind + Framer Motion + Recharts, with a Rust backend.

Local only: no telemetry, no background network traffic, a strict CSP, and a bundled font. The only network access is the ping test, and only while you press Start.

## Setup (Windows)

Requirements: Node 18+, Rust (stable), Visual Studio Build Tools ("Desktop development with C++"), WebView2.

```bash
npm install
npm run tauri dev      # desktop app (real Windows changes)
npm run tauri build    # installer in src-tauri/target/release/bundle
npm run dev            # browser preview with simulated data
```

For tweaks marked "needs admin": start the terminal as administrator for `tauri dev`, or use the "Restart as administrator" button in an installed build.

## What is real

| Panel | What it does |
|---|---|
| Home | Live CPU, RAM, temperature, NVIDIA GPU stats (mock values fill missing sensors) |
| General / Advanced | 25 tweaks. Registry values, power plan, services and commands are changed for real. The original value of every tweak is saved first, so Revert restores it exactly. Toggles are re-read from Windows at startup |
| Backups | Windows restore point (needs admin) plus a snapshot of active tweaks, restore, JSON export and import, activity history |
| Debloat | Removes and restores Microsoft Store apps for your account; installed state is read from Windows |
| Network | Sets DNS on active adapters (needs admin), live ping graph |
| Game Profiles | Game Mode applies chosen Safe tweaks and sets each game to high priority, then undoes it |
| Fixes | Lists and toggles Windows startup apps (Run keys and StartupApproved) |
| App Optimizer | Top processes by memory, live priority changes |
| Resources | One-click Windows tools, copyable download links |
| BIOS | Reads BIOS and board info, settings checklist |

Every Medium or Advanced tweak shows a backup prompt first. Changes are listed in the activity history.

## Not changed on purpose

CPU vulnerability mitigations, memory integrity (VBS) and Windows Defender are not offered, because turning them off lowers protection.

## Structure

```
src/components  Sidebar, TopBar, StatCard, TempChart, RoadmapCard, ApplyGate, ...
src/pages       one file per panel
src/store       Zustand store (persisted to local storage)
src/data        tweak definitions, mock data
src-tauri/src   stats.rs, system.rs, tweaks.rs (tweak engine), winops.rs (apps, DNS, startup, priority)
```

## Weitergeben als einzelne .exe

Andere Personen brauchen nichts zu installieren. Sie starten nur die fertige Datei.

- **Ohne eigene Tools bauen:** Projekt in ein GitHub-Repository hochladen, Reiter "Actions", "Build NovaTune (Windows)", "Run workflow". Nach etwa 10 Minuten steht unter "Artifacts" `NovaTune-Setup` (Installer, installiert ohne Admin-Rechte und bringt WebView2 mit) und `NovaTune-portable` (einzelne `novatune.exe`).
- **Lokal bauen:** `build-windows.bat` doppelklicken (braucht Node.js und Rust auf dem Bau-PC).

Die .exe ist nicht signiert. Windows SmartScreen zeigt deshalb beim ersten Start "Der Computer wurde durch Windows geschützt": "Weitere Informationen", dann "Trotzdem ausführen".
