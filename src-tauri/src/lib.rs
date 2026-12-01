mod stats;
mod system;
mod tweaks;
mod winops;

pub fn run() {
    tauri::Builder::default()
        .manage(stats::Monitor::new())
        .invoke_handler(tauri::generate_handler![
            stats::get_system_stats,
            stats::get_system_info,
            system::ping_host,
            system::list_processes,
            system::create_restore_point,
            system::get_bios_info,
            tweaks::apply_tweak,
            tweaks::revert_tweak,
            tweaks::tweak_states,
            winops::is_admin,
            winops::relaunch_as_admin,
            winops::installed_apps,
            winops::remove_app,
            winops::restore_app,
            winops::set_dns,
            winops::set_priority,
            winops::set_priority_by_name,
            winops::list_startup,
            winops::set_startup,
            winops::open_tool
        ])
        .run(tauri::generate_context!())
        .expect("error while running NovaTune");
}
