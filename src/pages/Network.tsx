import { useEffect, useRef, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminNote, Banner, PageHeader, PreviewNote } from "../components/ui";
import { DNS_SERVERS } from "../data/tweaks";
import { tryCall, isTauri, run } from "../lib/tauri";
import { useStore } from "../store/useStore";
import type { DnsChoice } from "../types";

const TARGETS = ["1.1.1.1", "8.8.8.8", "9.9.9.9"];

export function Network() {
  const { dns, customDns, setDns } = useStore();
  const [choice, setChoice] = useState<DnsChoice>(dns);
  const [custom, setCustom] = useState(customDns);
  const [target, setTarget] = useState(TARGETS[0]);
  const [running, setRunning] = useState(false);
  const [samples, setSamples] = useState<{ i: number; ms: number | null }[]>([]);
  const n = useRef(0);
  const [dnsMsg, setDnsMsg] = useState("");
  const [dnsBusy, setDnsBusy] = useState(false);
  const SERVERS: Record<DnsChoice, string[]> = { system: [], cloudflare: ["1.1.1.1", "1.0.0.1"], google: ["8.8.8.8", "8.8.4.4"], custom: [] };
  const applyDns = async () => {
    setDnsBusy(true); setDnsMsg("");
    const servers = choice === "custom" ? [custom.trim()] : SERVERS[choice];
    const r = await run("set_dns", { servers });
    if (r.ok) { setDns(choice, custom.trim()); setDnsMsg("DNS applied to your active network adapters."); } else setDnsMsg(r.error);
    setDnsBusy(false);
  };

  useEffect(() => {
    if (!running) return;
    const tick = async () => {
      let ms: number | null;
      if (isTauri) { const r = await tryCall<number | null>("ping_host", { host: target }); ms = r.ok ? r.value : null; }
      else ms = 14 + Math.random() * 14 + (Math.random() < 0.06 ? 40 : 0);
      setSamples((s) => [...s.slice(-59), { i: n.current++, ms: ms == null ? null : Math.round(ms) }]);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [running, target]);

  const ok = samples.filter((s) => s.ms != null).map((s) => s.ms as number);
  const avg = ok.length ? Math.round(ok.reduce((a, b) => a + b, 0) / ok.length) : null;
  const loss = samples.length ? Math.round(((samples.length - ok.length) / samples.length) * 100) : 0;
  const validCustom = /^(\d{1,3}\.){3}\d{1,3}$/.test(custom.trim());
  const canApply = choice !== "custom" || validCustom;

  return (
    <div className="mx-auto max-w-[1000px] pb-10">
      <PageHeader title="Network" subtitle="Choose a DNS provider and test your connection speed to it." />
      <PreviewNote />
      <AdminNote />
      <section className="glass-card mb-5 p-6">
        <h2 className="mb-4 text-lg font-light">DNS provider</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(DNS_SERVERS) as DnsChoice[]).map((k) => (
            <button key={k} onClick={() => setChoice(k)} aria-pressed={choice === k}
              className={`rounded-xl border p-4 text-left transition ${choice === k ? "border-accent/60 bg-accent/15" : "border-white/10 hover:bg-white/[0.04]"}`}>
              <div className="flex items-center justify-between"><span>{DNS_SERVERS[k].label}</span>{dns === k && <span className="text-[11px] text-ok">Active</span>}</div>
              <div className="mt-1 text-xs muted">{DNS_SERVERS[k].servers}</div>
            </button>
          ))}
        </div>
        {choice === "custom" && (
          <div className="mt-4">
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Primary DNS, e.g. 9.9.9.9" aria-label="Custom DNS server"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm outline-none focus:border-accent/50" style={{ userSelect: "text" }} />
            {custom && !validCustom && <p className="mt-2 text-xs text-warn">Enter an IPv4 address like 9.9.9.9.</p>}
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button className="btn-primary disabled:opacity-40" disabled={!canApply || dnsBusy || (choice === dns && custom === customDns)} onClick={applyDns}>{dnsBusy ? "Applying…" : "Apply DNS"}</button>
          {dnsMsg && <span className="text-sm text-slate-300">{dnsMsg}</span>}
        </div>
        <p className="mt-3 text-xs muted">Changing DNS needs administrator rights. “Automatic” restores the DNS your router provides.</p>
      </section>

      <section className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-light">Ping test</h2>
          <div className="flex gap-3">
            <select value={target} onChange={(e) => { setTarget(e.target.value); setSamples([]); }} aria-label="Ping target" className="rounded-xl border border-white/10 bg-ink-800 px-3 py-2 text-sm">
              {TARGETS.map((t) => <option key={t}>{t}</option>)}
            </select>
            <button className="btn-primary" onClick={() => setRunning((r) => !r)}>{running ? "Stop" : "Start test"}</button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center text-sm">
          {[["Average", avg == null ? "n/a" : `${avg} ms`], ["Lowest", ok.length ? `${Math.min(...ok)} ms` : "n/a"], ["Packet loss", `${loss}%`]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/[0.04] py-3"><div className="text-xs muted">{k}</div><div className="mt-1 text-lg font-light">{v}</div></div>
          ))}
        </div>
        <div className="mt-4 h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={samples} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="i" hide />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => `${v}`} domain={[0, "auto"]} />
              <Tooltip contentStyle={{ background: "rgba(13,17,34,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }} formatter={(v: number) => [`${v} ms`, "Ping"]} labelFormatter={() => ""} />
              <Line type="monotone" dataKey="ms" stroke="#6a8bff" strokeWidth={2.5} dot={false} isAnimationActive={false} connectNulls={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3"><Banner>The test only runs while you press Start. It connects to the address you pick and nothing else. {isTauri ? "" : "In the browser preview the values are simulated."}</Banner></div>
      </section>
    </div>
  );
}
