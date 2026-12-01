//! Extra commands: network ping, process list, restore point, BIOS info.
//! Only user-initiated actions; nothing here runs in the background.

use serde::Serialize;
use std::net::{IpAddr, SocketAddr, TcpStream};
use std::time::{Duration, Instant};
use sysinfo::System;

#[cfg(windows)]
fn powershell(script: &str) -> Result<std::process::Output, String> {
    use std::os::windows::process::CommandExt;
    std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .creation_flags(0x0800_0000) // CREATE_NO_WINDOW
        .output()
        .map_err(|e| e.to_string())
}

/// TCP connect time to port 443 in milliseconds. Only plain IP addresses are accepted.
#[tauri::command]
pub fn ping_host(host: String) -> Option<f64> {
    let ip: IpAddr = host.parse().ok()?;
    let start = Instant::now();
    TcpStream::connect_timeout(&SocketAddr::new(ip, 443), Duration::from_millis(1500)).ok()?;
    Some(start.elapsed().as_secs_f64() * 1000.0)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Proc {
    name: String,
    pid: u32,
    memory_mb: f64,
}

#[tauri::command]
pub fn list_processes() -> Vec<Proc> {
    let sys = System::new_all();
    let mut v: Vec<Proc> = sys
        .processes()
        .values()
        .map(|p| Proc {
            name: p.name().to_string_lossy().to_string(),
            pid: p.pid().as_u32(),
            memory_mb: p.memory() as f64 / (1024.0 * 1024.0),
        })
        .collect();
    v.sort_by(|a, b| b.memory_mb.partial_cmp(&a.memory_mb).unwrap_or(std::cmp::Ordering::Equal));
    v.truncate(20);
    v
}

#[tauri::command]
pub fn create_restore_point(name: String) -> Result<String, String> {
    #[cfg(windows)]
    {
        let safe: String = name
            .chars()
            .filter(|c| c.is_alphanumeric() || *c == ' ' || *c == '-')
            .collect();
        let script = format!(
            "Checkpoint-Computer -Description 'NovaTune {}' -RestorePointType MODIFY_SETTINGS -ErrorAction Stop",
            safe
        );
        let out = powershell(&script)?;
        if out.status.success() {
            Ok("created".into())
        } else {
            let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
            Err(if err.is_empty() { "Windows refused. Run NovaTune as administrator and make sure System Protection is on.".into() } else { err })
        }
    }
    #[cfg(not(windows))]
    {
        let _ = name;
        Err("Restore points are only available on Windows.".into())
    }
}

#[derive(Serialize)]
pub struct BiosInfo {
    vendor: String,
    version: String,
    date: String,
    board: String,
}

#[tauri::command]
pub fn get_bios_info() -> Option<BiosInfo> {
    #[cfg(windows)]
    {
        let script = "$b=Get-CimInstance Win32_BIOS;$m=Get-CimInstance Win32_BaseBoard;\
            [pscustomobject]@{vendor=$b.Manufacturer;version=$b.SMBIOSBIOSVersion;\
            date=$b.ReleaseDate.ToString('yyyy-MM-dd');board=($m.Manufacturer+' '+$m.Product)}|ConvertTo-Json -Compress";
        let out = powershell(script).ok()?;
        let v: serde_json::Value = serde_json::from_slice(&out.stdout).ok()?;
        let s = |k: &str| v.get(k).and_then(|x| x.as_str()).unwrap_or("Unknown").to_string();
        Some(BiosInfo { vendor: s("vendor"), version: s("version"), date: s("date"), board: s("board") })
    }
    #[cfg(not(windows))]
    {
        None
    }
}
