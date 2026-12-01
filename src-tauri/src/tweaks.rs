//! Real tweak engine. Every tweak is a small, explicit list of registry values or commands.
//! `apply_tweak` returns the previous values; `revert_tweak` restores them (or Windows defaults).
//! Nothing here runs unless the user presses Apply, Revert or restores a backup.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::process::Output;

pub fn cmd(program: &str, args: &[&str]) -> Result<Output, String> {
    let mut c = std::process::Command::new(program);
    c.args(args);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    c.output().map_err(|e| e.to_string())
}

pub fn explain(out: &Output) -> String {
    let err = String::from_utf8_lossy(&out.stderr).to_string() + &String::from_utf8_lossy(&out.stdout);
    let low = err.to_lowercase();
    if low.contains("denied") || low.contains("administrator") || low.contains("privilege") || low.contains("elevat") {
        "Needs administrator rights. Restart NovaTune as administrator.".into()
    } else {
        let t = err.trim();
        if t.is_empty() { "Windows reported an error.".into() } else { t.lines().next().unwrap_or(t).to_string() }
    }
}

struct Reg {
    hive: &'static str,
    path: &'static str,
    name: &'static str,
    ty: &'static str,
    on: &'static str,
    /// Windows default when no saved original exists. None = value did not exist (delete it).
    off: Option<&'static str>,
}

macro_rules! r {
    ($h:expr, $p:expr, $n:expr, $t:expr, $on:expr, $off:expr) => {
        Reg { hive: $h, path: $p, name: $n, ty: $t, on: $on, off: $off }
    };
}

enum Kind {
    Regs(&'static [Reg]),
    PowerPlan,
    /// Commands run through cmd /C. A leading '-' means "ignore failure of this step".
    Cmds { on: &'static [&'static str], off: &'static [&'static str] },
}

const HIGH_PERF: &str = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";
const BALANCED: &str = "381b4222-f694-41f0-9685-ff5bb260df2e";
const D: &str = "REG_DWORD";
const S: &str = "REG_SZ";
const ADV: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced";

fn table(id: &str) -> Option<Kind> {
    Some(match id {
        "file-ext" => Kind::Regs(&[r!("HKCU", ADV, "HideFileExt", D, "0", Some("1"))]),
        "transparency" => Kind::Regs(&[r!("HKCU", r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "EnableTransparency", D, "0", Some("1"))]),
        "animations" => Kind::Regs(&[r!("HKCU", r"Control Panel\Desktop\WindowMetrics", "MinAnimate", S, "0", Some("1"))]),
        "visual-fx" => Kind::Regs(&[r!("HKCU", r"Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects", "VisualFXSetting", D, "2", Some("0"))]),
        "bg-apps" => Kind::Regs(&[r!("HKCU", r"Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications", "GlobalUserDisabled", D, "1", Some("0"))]),
        "startup-delay" => Kind::Regs(&[r!("HKCU", r"Software\Microsoft\Windows\CurrentVersion\Explorer\Serialize", "StartupDelayInMSec", D, "0", None)]),
        "ad-id" => Kind::Regs(&[r!("HKCU", r"Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo", "Enabled", D, "0", Some("1"))]),
        "web-search" => Kind::Regs(&[r!("HKCU", r"Software\Policies\Microsoft\Windows\Explorer", "DisableSearchBoxSuggestions", D, "1", None)]),
        "game-bar" => Kind::Regs(&[
            r!("HKCU", r"Software\Microsoft\Windows\CurrentVersion\GameDVR", "AppCaptureEnabled", D, "0", Some("1")),
            r!("HKCU", r"System\GameConfigStore", "GameDVR_Enabled", D, "0", Some("1")),
        ]),
        "game-mode" => Kind::Regs(&[
            r!("HKCU", r"Software\Microsoft\GameBar", "AutoGameModeEnabled", D, "1", None),
            r!("HKCU", r"Software\Microsoft\GameBar", "AllowAutoGameMode", D, "1", None),
        ]),
        "mouse-accel" => Kind::Regs(&[
            r!("HKCU", r"Control Panel\Mouse", "MouseSpeed", S, "0", Some("1")),
            r!("HKCU", r"Control Panel\Mouse", "MouseThreshold1", S, "0", Some("6")),
            r!("HKCU", r"Control Panel\Mouse", "MouseThreshold2", S, "0", Some("10")),
        ]),
        "fso" => Kind::Regs(&[
            r!("HKCU", r"System\GameConfigStore", "GameDVR_FSEBehaviorMode", D, "2", None),
            r!("HKCU", r"System\GameConfigStore", "GameDVR_HonorUserFSEBehaviorMode", D, "1", None),
        ]),
        "power-plan" => Kind::PowerPlan,
        "power-throttle" => Kind::Regs(&[r!("HKLM", r"SYSTEM\CurrentControlSet\Control\Power\PowerThrottling", "PowerThrottlingOff", D, "1", None)]),
        "telemetry" => Kind::Regs(&[r!("HKLM", r"SOFTWARE\Policies\Microsoft\Windows\DataCollection", "AllowTelemetry", D, "0", None)]),
        "activity-history" => Kind::Regs(&[
            r!("HKLM", r"SOFTWARE\Policies\Microsoft\Windows\System", "PublishUserActivities", D, "0", None),
            r!("HKLM", r"SOFTWARE\Policies\Microsoft\Windows\System", "UploadUserActivities", D, "0", None),
        ]),
        "location" => Kind::Regs(&[r!("HKLM", r"SOFTWARE\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\location", "Value", S, "Deny", Some("Allow"))]),
        "hags" => Kind::Regs(&[r!("HKLM", r"SYSTEM\CurrentControlSet\Control\GraphicsDrivers", "HwSchMode", D, "2", None)]),
        "net-throttle" => Kind::Regs(&[r!("HKLM", r"SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile", "NetworkThrottlingIndex", D, "4294967295", Some("10"))]),
        "delivery-opt" => Kind::Regs(&[r!("HKLM", r"SOFTWARE\Microsoft\Windows\CurrentVersion\DeliveryOptimization\Config", "DODownloadMode", D, "0", None)]),
        "update-restart" => Kind::Regs(&[r!("HKLM", r"SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU", "NoAutoRebootWithLoggedOnUsers", D, "1", None)]),
        "sysmain" => Kind::Cmds {
            on: &["sc config SysMain start= disabled", "-sc stop SysMain"],
            off: &["sc config SysMain start= auto", "-sc start SysMain"],
        },
        "hibernation" => Kind::Cmds { on: &["powercfg /hibernate off"], off: &["powercfg /hibernate on"] },
        "mem-compress" => Kind::Cmds {
            on: &["powershell -NoProfile -Command Disable-MMAgent -MemoryCompression"],
            off: &["powershell -NoProfile -Command Enable-MMAgent -MemoryCompression"],
        },
        "last-access" => Kind::Cmds {
            on: &["fsutil behavior set disablelastaccess 1"],
            off: &["fsutil behavior set disablelastaccess 2"],
        },
        _ => return None,
    })
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Saved {
    key: String,
    ty: String,
    value: Option<String>,
}

fn reg_key(r: &Reg) -> String {
    format!("reg|{}|{}|{}", r.hive, r.path, r.name)
}

fn norm(ty: &str, data: &str) -> String {
    if ty == "REG_DWORD" {
        if let Some(h) = data.trim().strip_prefix("0x") {
            if let Ok(n) = u64::from_str_radix(h, 16) {
                return n.to_string();
            }
        }
    }
    data.trim().to_string()
}

fn reg_query(hive: &str, path: &str, name: &str) -> Option<(String, String)> {
    let out = cmd("reg", &["query", &format!("{hive}\\{path}"), "/v", name]).ok()?;
    if !out.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&out.stdout).to_string();
    for line in text.lines() {
        let l = line.trim();
        if l.to_lowercase().starts_with(&name.to_lowercase()) {
            let rest = l[name.len()..].trim_start();
            let (ty, data) = rest.split_once(char::is_whitespace).unwrap_or((rest, ""));
            return Some((ty.to_string(), norm(ty, data)));
        }
    }
    None
}

fn reg_set(hive: &str, path: &str, name: &str, ty: &str, value: &str) -> Result<(), String> {
    let out = cmd("reg", &["add", &format!("{hive}\\{path}"), "/v", name, "/t", ty, "/d", value, "/f"])?;
    if out.status.success() { Ok(()) } else { Err(explain(&out)) }
}

fn reg_delete(hive: &str, path: &str, name: &str) -> Result<(), String> {
    if reg_query(hive, path, name).is_none() {
        return Ok(()); // already absent
    }
    let out = cmd("reg", &["delete", &format!("{hive}\\{path}"), "/v", name, "/f"])?;
    if out.status.success() { Ok(()) } else { Err(explain(&out)) }
}

fn restore_reg(r: &Reg, saved: &[Saved]) -> Result<(), String> {
    let key = reg_key(r);
    match saved.iter().find(|s| s.key == key) {
        Some(s) => match &s.value {
            Some(v) => reg_set(r.hive, r.path, r.name, &s.ty, v),
            None => reg_delete(r.hive, r.path, r.name),
        },
        None => match r.off {
            Some(v) => reg_set(r.hive, r.path, r.name, r.ty, v),
            None => reg_delete(r.hive, r.path, r.name),
        },
    }
}

fn run_line(line: &str) -> Result<(), String> {
    let (ignore, l) = match line.strip_prefix('-') { Some(x) => (true, x), None => (false, line) };
    let out = cmd("cmd", &["/C", l])?;
    if out.status.success() || ignore { Ok(()) } else { Err(explain(&out)) }
}

fn active_scheme() -> Option<(String, String)> {
    let out = cmd("powercfg", &["/getactivescheme"]).ok()?;
    let text = String::from_utf8_lossy(&out.stdout).to_string();
    let after = text.split(':').nth(1)?.trim().to_string();
    let guid = after.split_whitespace().next()?.to_string();
    Some((guid, text))
}

fn set_scheme(guid: &str) -> Result<(), String> {
    let out = cmd("powercfg", &["/setactive", guid])?;
    if out.status.success() { Ok(()) } else { Err(explain(&out)) }
}

fn apply_power() -> Result<Vec<Saved>, String> {
    let prev = active_scheme().map(|(g, _)| g);
    if set_scheme(HIGH_PERF).is_err() {
        // Some PCs do not list High performance until it is duplicated from the template.
        let out = cmd("powercfg", &["/duplicatescheme", HIGH_PERF])?;
        let text = String::from_utf8_lossy(&out.stdout).to_string();
        let guid = text.split(':').nth(1).and_then(|s| s.split_whitespace().next()).ok_or("Could not create the High performance plan.")?;
        set_scheme(guid)?;
    }
    Ok(vec![Saved { key: "power|scheme".into(), ty: "guid".into(), value: prev }])
}

#[tauri::command]
pub fn apply_tweak(id: String) -> Result<Vec<Saved>, String> {
    #[cfg(not(windows))]
    {
        let _ = id;
        return Err("Tweaks can only be applied on Windows.".into());
    }
    #[cfg(windows)]
    {
        match table(&id).ok_or("Unknown tweak.")? {
            Kind::Regs(regs) => {
                let mut saved: Vec<Saved> = Vec::new();
                for r in regs {
                    let before = reg_query(r.hive, r.path, r.name);
                    saved.push(Saved { key: reg_key(r), ty: before.as_ref().map(|b| b.0.clone()).unwrap_or_else(|| r.ty.to_string()), value: before.map(|b| b.1) });
                    if let Err(e) = reg_set(r.hive, r.path, r.name, r.ty, r.on) {
                        for done in regs.iter().take(saved.len() - 1) { let _ = restore_reg(done, &saved); }
                        return Err(e);
                    }
                }
                Ok(saved)
            }
            Kind::PowerPlan => apply_power(),
            Kind::Cmds { on, .. } => {
                for line in on { run_line(line)?; }
                Ok(vec![])
            }
        }
    }
}

#[tauri::command]
pub fn revert_tweak(id: String, saved: Vec<Saved>) -> Result<(), String> {
    #[cfg(not(windows))]
    {
        let _ = (id, saved);
        return Err("Tweaks can only be reverted on Windows.".into());
    }
    #[cfg(windows)]
    {
        match table(&id).ok_or("Unknown tweak.")? {
            Kind::Regs(regs) => {
                for r in regs { restore_reg(r, &saved)?; }
                Ok(())
            }
            Kind::PowerPlan => {
                let target = saved.iter().find(|s| s.key == "power|scheme").and_then(|s| s.value.clone()).unwrap_or_else(|| BALANCED.to_string());
                set_scheme(&target)
            }
            Kind::Cmds { off, .. } => {
                for line in off { run_line(line)?; }
                Ok(())
            }
        }
    }
}

/// Reads the real state of every registry-based tweak. `None` = cannot be read, keep what the app remembers.
#[tauri::command]
pub fn tweak_states(ids: Vec<String>) -> HashMap<String, Option<bool>> {
    let mut map = HashMap::new();
    for id in ids {
        #[cfg(not(windows))]
        { map.insert(id, None); }
        #[cfg(windows)]
        {
            let state = match table(&id) {
                Some(Kind::Regs(regs)) => Some(regs.iter().all(|r| reg_query(r.hive, r.path, r.name).map(|(_, v)| v == r.on).unwrap_or(false))),
                Some(Kind::PowerPlan) => active_scheme().map(|(_, t)| { let t = t.to_lowercase(); t.contains("high performance") || t.contains("ultimate") }),
                _ => None,
            };
            map.insert(id, state);
        }
    }
    map
}
