import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

export const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isTauri) return null;
  try {
    return await invoke<T>(cmd, args);
  } catch (e) {
    console.warn(`[novatune] ${cmd} failed`, e);
    return null;
  }
}

export type CallResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** Like `call`, but tells you why it failed (used where the user needs to see the reason). */
export async function tryCall<T>(cmd: string, args?: Record<string, unknown>): Promise<CallResult<T>> {
  if (!isTauri) return { ok: false, error: "Not running in the desktop app." };
  try {
    return { ok: true, value: await invoke<T>(cmd, args) };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

/** Runs a change. In the browser preview it pretends to succeed so the UI can be explored. */
export async function run<T = void>(cmd: string, args?: Record<string, unknown>): Promise<CallResult<T>> {
  if (!isTauri) return { ok: true, value: undefined as T };
  return tryCall<T>(cmd, args);
}

export const win = {
  minimize: () => isTauri && getCurrentWindow().minimize(),
  toggleMaximize: () => isTauri && getCurrentWindow().toggleMaximize(),
  close: () => isTauri && getCurrentWindow().close(),
};
