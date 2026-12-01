//! Real system data. Anything that cannot be read is returned as `None`;
//! the frontend fills those gaps with mock data so the UI always works.

use serde::Serialize;
use std::sync::Mutex;
use sysinfo::{Components, Disks, System};

const GIB: f64 = 1024.0 * 1024.0 * 1024.0;

pub struct Monitor {
    sys: Mutex<System>,
    #[cfg(feature = "nvidia")]
    nvml: Option<nvml_wrapper::Nvml>,
}

impl Monitor {
    pub fn new() -> Self {
        let mut sys = System::new_all();
        sys.refresh_cpu_usage();
        Self {
            sys: Mutex::new(sys),
            #[cfg(feature = "nvidia")]
            nvml: nvml_wrapper::Nvml::init().ok(),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuStats {
    name: String,
    usage: f32,
    temp: Option<f32>,
    vram_used_gb: f64,
    vram_total_gb: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemStats {
    cpu_name: String,
    cpu_cores: usize,
    cpu_usage: f32,
    cpu_temp: Option<f32>,
    ram_usage: f32,
    ram_used_gb: f64,
    ram_total_gb: f64,
    gpu: Option<GpuStats>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    os: String,
    host: String,
    cpu: String,
    cores: usize,
    ram_total_gb: f64,
    storage: String,
}

/// sysinfo changed `Component::temperature` from `f32` to `Option<f32>` between releases;
/// this keeps the code compiling on either.
trait IntoTemp {
    fn into_temp(self) -> Option<f32>;
}
impl IntoTemp for f32 {
    fn into_temp(self) -> Option<f32> {
        Some(self)
    }
}
impl IntoTemp for Option<f32> {
    fn into_temp(self) -> Option<f32> {
        self
    }
}

fn cpu_temperature() -> Option<f32> {
    let components = Components::new_with_refreshed_list();
    let hints = ["tctl", "tdie", "package", "cpu", "core"];
    let mut best: Option<f32> = None;
    for c in components.iter() {
        let label = c.label().to_lowercase();
        if hints.iter().any(|h| label.contains(h)) {
            if let Some(t) = c.temperature().into_temp() {
                if t > 0.0 && t < 125.0 {
                    best = Some(best.map_or(t, |b| b.max(t)));
                }
            }
        }
    }
    best
}

#[cfg(feature = "nvidia")]
fn gpu_stats(nvml: &Option<nvml_wrapper::Nvml>) -> Option<GpuStats> {
    use nvml_wrapper::enum_wrappers::device::TemperatureSensor;
    let dev = nvml.as_ref()?.device_by_index(0).ok()?;
    let mem = dev.memory_info().ok()?;
    Some(GpuStats {
        name: dev.name().ok()?,
        usage: dev.utilization_rates().ok()?.gpu as f32,
        temp: dev.temperature(TemperatureSensor::Gpu).ok().map(|t| t as f32),
        vram_used_gb: mem.used as f64 / GIB,
        vram_total_gb: mem.total as f64 / GIB,
    })
}

#[cfg(not(feature = "nvidia"))]
fn gpu_stats(_: &()) -> Option<GpuStats> {
    None
}

#[tauri::command]
pub fn get_system_stats(state: tauri::State<'_, Monitor>) -> SystemStats {
    let mut sys = state.sys.lock().unwrap();
    sys.refresh_cpu_usage();
    sys.refresh_memory();

    let total = sys.total_memory() as f64;
    let used = sys.used_memory() as f64;

    #[cfg(feature = "nvidia")]
    let gpu = gpu_stats(&state.nvml);
    #[cfg(not(feature = "nvidia"))]
    let gpu = gpu_stats(&());

    SystemStats {
        cpu_name: sys.cpus().first().map(|c| c.brand().trim().to_string()).unwrap_or_default(),
        cpu_cores: sys.physical_core_count().unwrap_or_else(|| sys.cpus().len()),
        cpu_usage: sys.global_cpu_usage(),
        cpu_temp: cpu_temperature(),
        ram_usage: if total > 0.0 { (used / total * 100.0) as f32 } else { 0.0 },
        ram_used_gb: used / GIB,
        ram_total_gb: total / GIB,
        gpu,
    }
}

#[tauri::command]
pub fn get_system_info(state: tauri::State<'_, Monitor>) -> SystemInfo {
    let sys = state.sys.lock().unwrap();
    SystemInfo {
        os: format!(
            "{} {}",
            System::name().unwrap_or_default(),
            System::os_version().unwrap_or_default()
        ),
        host: System::host_name().unwrap_or_default(),
        cpu: sys.cpus().first().map(|c| c.brand().trim().to_string()).unwrap_or_default(),
        cores: sys.physical_core_count().unwrap_or_else(|| sys.cpus().len()),
        ram_total_gb: sys.total_memory() as f64 / GIB,
        storage: Disks::new_with_refreshed_list()
            .iter()
            .map(|d| format!("{} {:.0} GB", d.mount_point().display(), d.total_space() as f64 / GIB))
            .collect::<Vec<_>>()
            .join(", "),
    }
}
