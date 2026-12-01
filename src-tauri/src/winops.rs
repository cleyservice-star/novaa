//! Windows operations behind the other panels: admin check, apps, DNS, startup entries,
//! process priority and system tools. All are user-initiated.

use crate::tweaks::{cmd, explain};
use serde::Serialize;
use std::net::IpAddr;

fn ps(script: &str) -> Result<std::process::Output, String> {
    cmd("powershell", &["-NoProfile", "-NonInteractive", "-Command", script])
}
fn ps_ok(script: &str) -> Result<(), String> {
    let out = ps(script)?;
    if out.status.success() { Ok(()) } else { Err(explain(&out)) }
}
fn safe_token(s: &str) -> bool {
    !s.is_empty() && s.len() < 128 && s.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
}

#[tauri::command]
pub fn is_admin() -> bool {
    cmd("reg", &["query", r"HKU\S-1-5-19"]).map(|o| o.status.success()).unwrap_or(false)
}

#[tauri::command]
pub fn relaunch_as_admin(app: tauri::AppHandle) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let script = format!("Start-Process -FilePath '{}' -Verb RunAs -ErrorAction Stop", exe.display().to_string().replace('\'', "''"));
    let out = ps(&script)?;
    if !out.status.success() {
        return Err("Administrator permission was not granted.".into());
    }
    app.exit(0);
    Ok(())
}

// ---- Debloat ----
#[tauri::command]
pub fn installed_apps() -> Option<Vec<String>> {
    let out = ps("Get-AppxPackage | Select-Object -ExpandProperty Name").ok()?;
    if !out.status.success() { return None; }
    Some(String::from_utf8_lossy(&out.stdout).lines().map(|l| l.trim().to_string()).filter(|l| !l.is_empty()).collect())
}

#[tauri::command]
pub fn remove_app(name: String) -> Result<(), String> {
    if !safe_token(&name) { return Err("Invalid app name.".into()); }
    ps_ok(&"Get-AppxPackage -Name 'NAME' | Remove-AppxPackage -ErrorAction Stop".replace("NAME", &name))
}

#[tauri::command]
pub fn restore_app(name: String) -> Result<(), String> {
    if !safe_token(&name) { return Err("Invalid app name.".into()); }
    let script = r#"$p = Get-AppxPackage -AllUsers -Name 'NAME'; if (-not $p) { throw 'App files are gone. Reinstall it from the Microsoft Store.' }; $p | ForEach-Object { Add-AppxPackage -DisableDevelopmentMode -Register "$($_.InstallLocation)\AppXManifest.xml" -ErrorAction Stop }"#;
    ps_ok(&script.replace("NAME", &name))
}

// ---- DNS ----
#[tauri::command]
pub fn set_dns(servers: Vec<String>) -> Result<(), String> {
    for s in &servers {
        s.parse::<IpAddr>().map_err(|_| format!("'{s}' is not a valid IP address."))?;
    }
    let action = if servers.is_empty() {
        "-ResetServerAddresses".to_string()
    } else {
        format!("-ServerAddresses @({})", servers.iter().map(|s| format!("'{s}'")).collect::<Vec<_>>().join(","))
    };
    ps_ok(&format!(
        "Get-NetAdapter | Where-Object Status -eq 'Up' | ForEach-Object {{ Set-DnsClientServerAddress -InterfaceIndex $_.ifIndex {action} -ErrorAction Stop }}"
    ))
}

// ---- Process priority ----
fn valid_level(l: &str) -> bool { matches!(l, "Idle" | "BelowNormal" | "Normal" | "AboveNormal" | "High") }

#[tauri::command]
pub fn set_priority(pid: u32, level: String) -> Result<(), String> {
    if !valid_level(&level) { return Err("Invalid priority.".into()); }
    ps_ok(&format!("(Get-Process -Id {pid} -ErrorAction Stop).PriorityClass = '{level}'"))
}

#[tauri::command]
pub fn set_priority_by_name(name: String, level: String) -> Result<(), String> {
    let n = name.trim_end_matches(".exe").trim_end_matches(".EXE").to_string();
    if !valid_level(&level) || !safe_token(&n) { return Err("Invalid input.".into()); }
    // No running process is fine: the game may not be open yet.
    ps_ok(&format!("Get-Process -Name '{n}' -ErrorAction SilentlyContinue | ForEach-Object {{ $_.PriorityClass = '{level}' }}"))
}

// ---- Startup entries ----
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StartupEntry { id: String, name: String, command: String, scope: String, enabled: bool }

const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
const APPROVED: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";

fn query_all(key: &str) -> Vec<(String, String, String)> {
    let Ok(out) = cmd("reg", &["query", key]) else { return vec![] };
    if !out.status.success() { return vec![]; }
    let text = String::from_utf8_lossy(&out.stdout).to_string();
    let mut rows = vec![];
    for line in text.lines() {
        let l = line.trim_start();
        if l.is_empty() || l.starts_with("HKEY") { continue; }
        if let Some(i) = l.find("    REG_") {
            let name = l[..i].to_string();
            let rest = &l[i + 4..];
            let (ty, data) = rest.split_once("    ").unwrap_or((rest, ""));
            rows.push((name, ty.to_string(), data.trim().to_string()));
        }
    }
    rows
}

#[tauri::command]
pub fn list_startup() -> Vec<StartupEntry> {
    let mut list = vec![];
    for (hive, scope) in [("HKCU", "User"), ("HKLM", "All users")] {
        let approved = query_all(&format!("{hive}\\{APPROVED}"));
        for (name, _, command) in query_all(&format!("{hive}\\{RUN}")) {
            let enabled = approved
                .iter()
                .find(|(n, _, _)| n.eq_ignore_ascii_case(&name))
                .and_then(|(_, _, d)| u8::from_str_radix(d.get(0..2)?, 16).ok())
                .map(|b| b & 1 == 0)
                .unwrap_or(true);
            list.push(StartupEntry { id: format!("{hive}:{name}"), name, command, scope: scope.into(), enabled });
        }
    }
    list
}

#[tauri::command]
pub fn set_startup(id: String, enabled: bool) -> Result<(), String> {
    let (hive, name) = id.split_once(':').ok_or("Invalid entry.")?;
    if hive != "HKCU" && hive != "HKLM" { return Err("Invalid entry.".into()); }
    let data = if enabled { "020000000000000000000000" } else { "030000000000000000000000" };
    let out = cmd("reg", &["add", &format!("{hive}\\{APPROVED}"), "/v", name, "/t", "REG_BINARY", "/d", data, "/f"])?;
    if out.status.success() { Ok(()) } else { Err(explain(&out)) }
}

// ---- System tools ----
#[tauri::command]
pub fn open_tool(id: String) -> Result<(), String> {
    let target = match id.as_str() {
        "task-manager" => "taskmgr",
        "msconfig" => "msconfig",
        "services" => "services.msc",
        "device-manager" => "devmgmt.msc",
        "disk-cleanup" => "cleanmgr",
        "power-options" => "powercfg.cpl",
        "windows-update" => "ms-settings:windowsupdate",
        _ => return Err("Unknown tool.".into()),
    };
    cmd("cmd", &["/C", "start", "", target]).map(|_| ())
}
