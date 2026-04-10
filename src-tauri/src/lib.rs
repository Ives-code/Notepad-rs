use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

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

#[derive(Debug, Serialize, Deserialize)]
pub struct WindowState {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

// 临时文件数据结构
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TempFile {
    pub id: String,
    pub name: String,
    pub content: String,
    pub language: String,
    pub cursor_line: u32,
    pub cursor_column: u32,
    pub scroll_top: f64,
    pub created_at: i64,
    pub modified_at: i64,
}

// 临时文件索引
#[derive(Debug, Serialize, Deserialize)]
pub struct TempFilesIndex {
    pub files: Vec<String>, // 临时文件 ID 列表
    pub next_untitled_number: u32, // 下一个 Untitled 编号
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

// 获取窗口状态文件路径
fn get_window_state_path() -> Result<PathBuf, String> {
    let home_dir = dirs::home_dir().ok_or("Failed to get home directory")?;
    let config_dir = home_dir.join(".notepad-rs");
    
    // 确保配置目录存在
    if !config_dir.exists() {
        fs::create_dir_all(&config_dir).map_err(|e| e.to_string())?;
    }
    
    Ok(config_dir.join("window_state.json"))
}

// 获取临时文件目录路径
fn get_temp_files_dir() -> Result<PathBuf, String> {
    let home_dir = dirs::home_dir().ok_or("Failed to get home directory")?;
    let temp_dir = home_dir.join(".notepad-rs").join("temp_files");
    
    // 确保临时文件目录存在
    if !temp_dir.exists() {
        fs::create_dir_all(&temp_dir).map_err(|e| e.to_string())?;
    }
    
    Ok(temp_dir)
}

// 获取临时文件索引路径
fn get_temp_files_index_path() -> Result<PathBuf, String> {
    let temp_dir = get_temp_files_dir()?;
    Ok(temp_dir.join("index.json"))
}

// 加载临时文件索引
fn load_temp_files_index() -> Result<TempFilesIndex, String> {
    let index_path = get_temp_files_index_path()?;
    
    if !index_path.exists() {
        return Ok(TempFilesIndex {
            files: Vec::new(),
            next_untitled_number: 1,
        });
    }
    
    let json = fs::read_to_string(index_path).map_err(|e| e.to_string())?;
    let index: TempFilesIndex = serde_json::from_str(&json).map_err(|e| e.to_string())?;
    
    Ok(index)
}

// 保存临时文件索引
fn save_temp_files_index(index: &TempFilesIndex) -> Result<(), String> {
    let index_path = get_temp_files_index_path()?;
    let json = serde_json::to_string_pretty(index).map_err(|e| e.to_string())?;
    fs::write(index_path, json).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn save_window_state(x: i32, y: i32, width: u32, height: u32) -> Result<(), String> {
    let state = WindowState {
        x,
        y,
        width,
        height,
    };
    
    let state_path = get_window_state_path()?;
    let json = serde_json::to_string_pretty(&state).map_err(|e| e.to_string())?;
    fs::write(state_path, json).map_err(|e| e.to_string())?;
    
    Ok(())
}

#[tauri::command]
fn load_window_state() -> Result<Option<WindowState>, String> {
    let state_path = get_window_state_path()?;
    
    if !state_path.exists() {
        return Ok(None);
    }
    
    let json = fs::read_to_string(state_path).map_err(|e| e.to_string())?;
    let state: WindowState = serde_json::from_str(&json).map_err(|e| e.to_string())?;
    
    Ok(Some(state))
}

// 保存临时文件
#[tauri::command]
fn save_temp_file(temp_file: TempFile) -> Result<(), String> {
    let temp_dir = get_temp_files_dir()?;
    let file_path = temp_dir.join(format!("{}.json", temp_file.id));
    
    // 保存临时文件数据
    let json = serde_json::to_string_pretty(&temp_file).map_err(|e| e.to_string())?;
    fs::write(file_path, json).map_err(|e| e.to_string())?;
    
    // 更新索引
    let mut index = load_temp_files_index()?;
    if !index.files.contains(&temp_file.id) {
        index.files.push(temp_file.id.clone());
        save_temp_files_index(&index)?;
    }
    
    Ok(())
}

// 加载所有临时文件
#[tauri::command]
fn load_temp_files() -> Result<Vec<TempFile>, String> {
    let index = load_temp_files_index()?;
    let temp_dir = get_temp_files_dir()?;
    let mut temp_files = Vec::new();
    
    for file_id in &index.files {
        let file_path = temp_dir.join(format!("{}.json", file_id));
        if file_path.exists() {
            let json = fs::read_to_string(&file_path).map_err(|e| e.to_string())?;
            let temp_file: TempFile = serde_json::from_str(&json).map_err(|e| e.to_string())?;
            temp_files.push(temp_file);
        }
    }
    
    // 按创建时间排序
    temp_files.sort_by_key(|f| f.created_at);
    
    Ok(temp_files)
}

// 删除临时文件
#[tauri::command]
fn delete_temp_file(file_id: String) -> Result<(), String> {
    let temp_dir = get_temp_files_dir()?;
    let file_path = temp_dir.join(format!("{}.json", file_id));
    
    // 删除文件
    if file_path.exists() {
        fs::remove_file(file_path).map_err(|e| e.to_string())?;
    }
    
    // 更新索引
    let mut index = load_temp_files_index()?;
    index.files.retain(|id| id != &file_id);
    save_temp_files_index(&index)?;
    
    Ok(())
}

// 获取下一个 Untitled 编号
#[tauri::command]
fn get_next_untitled_number(app: AppHandle) -> Result<u32, String> {
    let state = app.state::<AppState>();
    let _guard = state
        .untitled_seq_lock
        .lock()
        .map_err(|e| format!("lock untitled_seq: {e}"))?;
    let mut index = load_temp_files_index()?;
    let number = index.next_untitled_number;
    index.next_untitled_number += 1;
    save_temp_files_index(&index)?;
    Ok(number)
}

// 清空所有临时文件
#[tauri::command]
fn clear_all_temp_files() -> Result<(), String> {
    let temp_dir = get_temp_files_dir()?;
    
    // 删除所有临时文件
    for entry in fs::read_dir(&temp_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.is_file() {
            fs::remove_file(path).map_err(|e| e.to_string())?;
        }
    }
    
    // 重置索引
    let index = TempFilesIndex {
        files: Vec::new(),
        next_untitled_number: 1,
    };
    save_temp_files_index(&index)?;
    
    Ok(())
}

// 应用状态，用于存储待打开的文件路径
struct AppState {
    pending_files: Arc<Mutex<Vec<String>>>,
    /// 序列化对 index.json 中 next_untitled_number 的读写，避免并发 invoke 读到相同编号
    untitled_seq_lock: Arc<Mutex<()>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            pending_files: Arc::new(Mutex::new(Vec::new())),
            untitled_seq_lock: Arc::new(Mutex::new(())),
        }
    }
}

// 当前端准备好接收文件时调用此函数
#[tauri::command]
fn on_file_listener_ready(app: AppHandle) {
    let state = app.state::<AppState>();
    let pending_files = state.pending_files.lock().unwrap();
    
    if !pending_files.is_empty() {
        // 发送所有待打开的文件到前端
        for file_path in pending_files.iter() {
            let _ = app.emit("open-file", file_path.clone());
        }
    }
}

// 获取待打开的文件列表（用于启动时的命令行参数）
#[tauri::command]
fn get_pending_files(app: AppHandle) -> Vec<String> {
    let state = app.state::<AppState>();
    let mut pending = state.pending_files.lock().unwrap();
    let files = pending.clone();
    pending.clear();
    files
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_state = AppState::default();
    
    tauri::Builder::default()
        .manage(app_state)
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            // 处理应用启动时通过命令行传入的文件路径
            let args: Vec<String> = std::env::args().collect();
            let state = app.state::<AppState>();
            let mut pending = state.pending_files.lock().unwrap();
            
            for arg in args.iter().skip(1) {
                // 跳过以 - 开头的参数（命令行选项）
                if !arg.starts_with('-') {
                    let path = PathBuf::from(arg);
                    if path.exists() && path.is_file() {
                        pending.push(arg.clone());
                    }
                }
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            read_file,
            save_file,
            get_file_name,
            detect_language,
            save_window_state,
            load_window_state,
            save_temp_file,
            load_temp_files,
            delete_temp_file,
            get_next_untitled_number,
            clear_all_temp_files,
            get_pending_files,
            on_file_listener_ready
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            // 处理 macOS 的 open-file 事件
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = &event {
                let state = app_handle.state::<AppState>();
                let mut pending = state.pending_files.lock().unwrap();
                
                for url in urls {
                    // URL 格式为 file:///path/to/file
                    if let Ok(path) = url.to_file_path() {
                        if let Some(path_str) = path.to_str() {
                            let file_path = path_str.to_string();
                            // 先存储到状态中
                            pending.push(file_path.clone());
                            // 同时尝试发送事件（如果前端已准备好）
                            let _ = app_handle.emit("open-file", file_path);
                        }
                    }
                }
                
                // 将窗口置于前台
                if let Some(window) = app_handle.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            
            // 忽略未使用的变量警告
            #[cfg(not(target_os = "macos"))]
            {
                let _ = app_handle;
                let _ = event;
            }
        });
}
