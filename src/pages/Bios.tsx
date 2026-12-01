import { useEffect, useState } from "react";
import { PageHeader } from "../components/ui";
import { call } from "../lib/tauri";

interface Bios { vendor: string; version: string; date: string; board: string }
const MOCK: Bios = { vendor: "American Megatrends (sample)", version: "F12 (sample)", date: "2024-03-18", board: "Sample motherboard" };
const CHECKS = [
  ["XMP / EXPO", "Runs your RAM at its rated speed instead of a slow default."],
  ["Resizable BAR", "Lets the CPU access all GPU memory. Gains vary by game."],
  ["Virtualization (SVM / VT-x)", "Needed for WSL, emulators and some anti-cheat checks."],
  ["Secure Boot and TPM 2.0", "Required by Windows 11 and some online games."],
  ["Fast boot", "Shortens startup. Turn off if you need to enter BIOS often."],
] as const;

export function Bios() {
  const [info, setInfo] = useState<Bios>(MOCK);
  const [live, setLive] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => { call<Bios>("get_bios_info").then((r) => { if (r) { setInfo(r); setLive(true); } }); }, []);

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="BIOS" subtitle="Your BIOS details and the settings worth checking at the next restart." actions={<span className="rounded-full bg-ok/15 px-4 py-2 text-sm text-ok">Supported</span>} />
      <section className="glass-card mb-5 p-6">
        <h2 className="mb-2 text-lg font-light">BIOS information</h2>
        <dl className="divide-y divide-white/[0.06] text-sm">
          {([["Motherboard", info.board], ["Vendor", info.vendor], ["Version", info.version], ["Release date", info.date]] as const).map(([k, v]) => (
            <div key={k} className="flex justify-between py-3"><dt className="muted">{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        {!live && <p className="mt-3 text-xs muted">Sample values. Your real BIOS details appear in the desktop app on Windows.</p>}
      </section>
      <section className="glass-card p-6">
        <h2 className="mb-1 text-lg font-light">Settings checklist</h2>
        <p className="mb-4 text-sm muted">NovaTune cannot change BIOS settings. Tick each one off as you check it. Changes are made in your BIOS menu.</p>
        <ul className="space-y-3">
          {CHECKS.map(([name, why]) => (
            <li key={name}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[#3b5bff]" checked={done.includes(name)} onChange={() => setDone((d) => (d.includes(name) ? d.filter((x) => x !== name) : [...d, name]))} />
                <span><span className="block text-sm">{name}</span><span className="text-xs muted">{why}</span></span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
