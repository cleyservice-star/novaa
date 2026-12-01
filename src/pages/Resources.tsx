import { Copy } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../components/ui";
import { run } from "../lib/tauri";

const LINKS = [
  ["NVIDIA drivers", "Official GPU driver downloads", "https://www.nvidia.com/Download/index.aspx"],
  ["AMD drivers", "Radeon and chipset drivers", "https://www.amd.com/en/support"],
  ["Intel drivers", "Intel graphics and chipset support", "https://www.intel.com/content/www/us/en/support.html"],
  ["Windows support", "Official Microsoft troubleshooting", "https://support.microsoft.com/windows"],
  ["Sysinternals", "Process Explorer, Autoruns and more", "https://learn.microsoft.com/sysinternals/"],
  ["Windows Update catalog", "Download individual updates and drivers", "https://www.catalog.update.microsoft.com"],
] as const;

const TOOLS = [
  ["task-manager", "Task Manager", "See what is using your CPU, memory and disk"],
  ["msconfig", "System Configuration", "Boot and service options"],
  ["services", "Services", "View and manage Windows services"],
  ["device-manager", "Device Manager", "Check drivers and hardware"],
  ["disk-cleanup", "Disk Cleanup", "Free space from temporary files"],
  ["power-options", "Power Options", "Choose or edit your power plan"],
  ["windows-update", "Windows Update", "Check for updates"],
] as const;

export function Resources() {
  const [toolErr, setToolErr] = useState("");
  const [copied, setCopied] = useState("");
  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url); setCopied(url); setTimeout(() => setCopied(""), 1500); } catch { setCopied(""); }
  };
  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="Resources" subtitle="Built-in Windows tools and trusted download pages. Links are copied, never opened by NovaTune itself." />
      <section className="glass-card mb-5 p-6">
        <h2 className="mb-1 text-lg font-light">Windows tools</h2>
        <p className="mb-4 text-sm muted">Open built-in Windows tools with one click.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {TOOLS.map(([id, name, desc]) => (
            <button key={id} onClick={async () => { const r = await run("open_tool", { id }); setToolErr(r.ok ? "" : r.error); }}
              className="rounded-xl border border-white/10 p-4 text-left transition hover:border-accent/40 hover:bg-white/[0.04]">
              <div className="text-sm">{name}</div><div className="mt-1 text-xs muted">{desc}</div>
            </button>
          ))}
        </div>
        {toolErr && <p className="mt-3 text-xs text-warn">{toolErr}</p>}
      </section>
      <ul className="grid gap-4 sm:grid-cols-2">
        {LINKS.map(([title, desc, url]) => (
          <li key={url} className="glass-card p-5">
            <div className="font-medium">{title}</div>
            <p className="mt-1 text-sm muted">{desc}</p>
            <div className="mt-3 truncate text-xs text-accent-soft" style={{ userSelect: "text" }}>{url}</div>
            <button className="btn-ghost mt-4 px-3 py-2 text-xs" onClick={() => copy(url)}><Copy size={14} />{copied === url ? "Copied" : "Copy link"}</button>
          </li>
        ))}
      </ul>
      <section className="glass-card mt-5 p-6 text-sm">
        <h2 className="mb-2 text-lg font-light">Your data</h2>
        <p className="muted">Everything NovaTune stores (tweak state, backups, activity history, game profiles) stays on this PC. There is no account, no telemetry and no background network traffic.</p>
      </section>
    </div>
  );
}
