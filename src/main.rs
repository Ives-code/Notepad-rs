#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use notepad_rs_lib::{detect_language, get_file_name, read_file, save_file};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            read_file,
            save_file,
            get_file_name,
            detect_language
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
