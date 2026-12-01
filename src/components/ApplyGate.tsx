import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { TWEAK_BY_ID } from "../data/tweaks";
import { useStore } from "../store/useStore";
import { Dialog, RiskBadge, fmtTime, restartAsAdmin } from "./ui";

/** Backup prompt (always shown before Medium/Advanced tweaks) and admin-permission notice. */
export function ApplyGate() {
  const { gate, closeGate, commit, createBackup, backups, isAdmin } = useStore();
  const [err, setErr] = useState("");
  const tweaks = (gate?.ids ?? []).map((i) => TWEAK_BY_ID[i]).filter(Boolean);
  const risky = gate?.mode === "apply" && tweaks.some((t) => t.risk !== "Safe");
  const admin = tweaks.some((t) => t.admin);
  const last = backups[0];
  const run = (withBackup: boolean) => {
    if (!gate) return;
    if (withBackup) createBackup("Before applying changes", "profile");
    commit(gate.ids, gate.mode);
  };

  return (
    <Dialog open={!!gate} title={gate?.mode === "revert" ? "Revert tweaks" : risky ? "Back up before you continue" : "Confirm changes"} onClose={closeGate}
      footer={
        <>
          <button className="btn-ghost" onClick={closeGate}>Cancel</button>
          {risky ? (
            <>
              <button className="btn-ghost" onClick={() => run(false)}>Apply without backup</button>
              <button className="btn-primary" onClick={() => run(true)}>Back up and apply</button>
            </>
          ) : (
            <button className="btn-primary" onClick={() => run(false)}>{gate?.mode === "revert" ? "Revert" : "Apply"}</button>
          )}
        </>
      }>
      <ul className="space-y-2">
        {tweaks.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-3 py-2">
            <span>{t.title}</span><RiskBadge risk={t.risk} />
          </li>
        ))}
      </ul>
      {risky && (
        <p className="mt-4 flex items-start gap-2">
          <ShieldAlert size={16} className="mt-0.5 shrink-0 text-warn" />
          <span>{last ? `Your last backup is from ${fmtTime(last.ts)}. A fresh one takes a second.` : "You have no backup yet. A backup lets you return to your current setup."}</span>
        </p>
      )}
      {admin && (
        <p className="mt-3 flex items-start gap-2">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-accent-soft" />
          <span>{isAdmin === false ? "These changes need administrator rights and NovaTune is not elevated, so they will fail." : "These changes need administrator rights, which NovaTune has."}</span>
        </p>
      )}
      {admin && isAdmin === false && (
        <div className="mt-3">
          <button className="btn-ghost px-3 py-2 text-xs" onClick={async () => setErr((await restartAsAdmin()) ?? "")}>Restart as administrator</button>
          {err && <p className="mt-2 text-xs text-warn">{err}</p>}
        </div>
      )}
    </Dialog>
  );
}
