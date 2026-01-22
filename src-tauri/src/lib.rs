use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize)]
pub struct FileInfo {
    pub path: String,
    pub content: String,
    pub name: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SaveResult {
    pub success: bool,
    pub message: String,
    pub path: Option<String>,
}

#[tauri::command]
fn read_file(path: String) -> Result<FileInfo, String> {
    let path_buf = PathBuf::from(&path);
    let content = fs::read_to_string(&path_buf).map_err(|e| e.to_string())?;
    let name = path_buf
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "untitled".to_string());

    Ok(FileInfo {
        path,
        content,
        name,
    })
}

#[tauri::command]
fn save_file(path: String, content: String) -> Result<SaveResult, String> {
    fs::write(&path, &content).map_err(|e| e.to_string())?;
    Ok(SaveResult {
        success: true,
        message: "File saved successfully".to_string(),
        path: Some(path),
    })
}

#[tauri::command]
fn get_file_name(path: String) -> String {
    PathBuf::from(&path)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "untitled".to_string())
}

#[tauri::command]
fn detect_language(path: String) -> String {
    let extension = PathBuf::from(&path)
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();

    match extension.as_str() {
        "rs" => "rust".to_string(),
        "js" => "javascript".to_string(),
        "ts" => "typescript".to_string(),
        "jsx" => "jsx".to_string(),
        "tsx" => "tsx".to_string(),
        "vue" => "vue".to_string(),
        "html" | "htm" => "html".to_string(),
        "css" => "css".to_string(),
        "scss" | "sass" => "scss".to_string(),
        "less" => "less".to_string(),
        "json" => "json".to_string(),
        "xml" => "xml".to_string(),
        "md" | "markdown" => "markdown".to_string(),
        "py" => "python".to_string(),
        "java" => "java".to_string(),
        "c" => "c".to_string(),
        "cpp" | "cc" | "cxx" => "cpp".to_string(),
        "h" | "hpp" => "cpp".to_string(),
        "go" => "go".to_string(),
        "rb" => "ruby".to_string(),
        "php" => "php".to_string(),
        "sql" => "sql".to_string(),
        "sh" | "bash" | "zsh" => "shell".to_string(),
        "yaml" | "yml" => "yaml".to_string(),
        "toml" => "toml".to_string(),
        "ini" | "conf" | "cfg" => "ini".to_string(),
        "swift" => "swift".to_string(),
        "kt" | "kts" => "kotlin".to_string(),
        "dart" => "dart".to_string(),
        "lua" => "lua".to_string(),
        "r" => "r".to_string(),
        "scala" => "scala".to_string(),
        "clj" | "cljs" => "clojure".to_string(),
        "ex" | "exs" => "elixir".to_string(),
        "erl" => "erlang".to_string(),
        "hs" => "haskell".to_string(),
        "ml" | "mli" => "ocaml".to_string(),
        "fs" | "fsx" => "fsharp".to_string(),
        "ps1" => "powershell".to_string(),
        "bat" | "cmd" => "batch".to_string(),
        "dockerfile" => "dockerfile".to_string(),
        "makefile" | "mk" => "makefile".to_string(),
        "gradle" => "gradle".to_string(),
        "groovy" => "groovy".to_string(),
        "tf" => "terraform".to_string(),
        "proto" => "protobuf".to_string(),
        "graphql" | "gql" => "graphql".to_string(),
        "wasm" => "wasm".to_string(),
        _ => "plaintext".to_string(),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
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
