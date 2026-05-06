<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow, LogicalPosition, LogicalSize } from "@tauri-apps/api/window";
import type { UnlistenFn } from "@tauri-apps/api/event";
import { listen } from "@tauri-apps/api/event";
import { save } from "@tauri-apps/plugin-dialog";
import MenuBar from "./components/MenuBar.vue";
import TabBar from "./components/TabBar.vue";
import Editor from "./components/Editor.vue";
import StatusBar from "./components/StatusBar.vue";
import WelcomeScreen from "./components/WelcomeScreen.vue";
import MarkdownPreview from "./components/MarkdownPreview.vue";
import { useEditorStore } from "./stores/editor";

const store = useEditorStore();
const cursorPosition = ref({ line: 1, column: 1 });
const encoding = ref("UTF-8");
const isDragging = ref(false);
let autoSaveTimer: number | null = null;

const handleKeydown = async (e: KeyboardEvent) => {
  const isMod = e.metaKey || e.ctrlKey;

  if (isMod && e.key === "n") {
    e.preventDefault();
    await createNewTempFile();
  } else if (isMod && e.key === "s") {
    e.preventDefault();
    if (e.shiftKey) {
      // Cmd/Ctrl + Shift + S: 另存为
      await handleSaveAs();
    } else {
      // Cmd/Ctrl + S: 保存
      await handleSaveFile();
    }
  } else if (isMod && e.key === "w") {
    e.preventDefault();
    if (store.activeTab.value) {
      await closeTabWithCleanup(store.activeTab.value.id);
    }
  } else if (isMod && e.key === "=") {
    e.preventDefault();
    store.setFontSize(store.state.fontSize + 1);
  } else if (isMod && e.key === "-") {
    e.preventDefault();
    store.setFontSize(store.state.fontSize - 1);
  }
};

// 创建新的临时文件
const createNewTempFile = async () => {
  try {
    const untitledNumber = await invoke<number>("get_next_untitled_number");
    const name = store.uniqueUntitledName(`Untitled${untitledNumber}`);
    store.createTab(name, "", null, "plaintext", true);
  } catch (error) {
    console.error("Failed to create new temp file:", error);
    const name = store.uniqueUntitledName("Untitled");
    store.createTab(name, "", null, "plaintext", true);
  }
};

// 保存文件
const handleSaveFile = async () => {
  const tab = store.activeTab.value;
  if (!tab) return;
  try {
    if (tab.path) {
      await invoke("save_file", { path: tab.path, content: tab.content });
      store.markTabSaved(tab.id);
    } else {
      await handleSaveAs();
    }
  } catch (error) {
    console.error("Failed to save file:", error);
  }
};

// 另存为
const handleSaveAs = async () => {
  const tab = store.activeTab.value;
  if (!tab) return;
  try {
    const selected = await save({ defaultPath: tab.name });
    if (selected && typeof selected === "string") {
      const filePath = selected;
      try {
        await invoke("save_file", { path: filePath, content: tab.content });
        const name = await invoke<string>("get_file_name", { path: filePath });
        const language = await invoke<string>("detect_language", { path: filePath });
        
        // 如果是临时文件，保存后删除临时文件缓存
        if (tab.isTempFile) {
          try {
            await invoke("delete_temp_file", { fileId: tab.id });
          } catch (deleteError) {
            console.error("Failed to delete temp file:", deleteError);
          }
        }
        
        store.markTabSaved(tab.id, filePath, name);
        store.updateTabLanguage(tab.id, language);
      } catch (saveError) {
        console.error("Failed to write file:", saveError);
      }
    }
  } catch (error) {
    console.error("Failed to save file dialog:", error);
  }
};

// 关闭标签并清理临时文件
const closeTabWithCleanup = async (tabId: string) => {
  const tab = store.state.tabs.find((t) => t.id === tabId);
  if (tab && tab.isTempFile && !tab.path) {
    // 删除临时文件
    try {
      await invoke("delete_temp_file", { fileId: tab.id });
    } catch (error) {
      console.error("Failed to delete temp file:", error);
    }
  }
  store.closeTab(tabId);
};

const updateCursor = (line: number, column: number) => {
  cursorPosition.value = { line, column };
};

// 打开文件
const openFile = async (filePath: string) => {
  try {
    // 检查是否已经打开了该文件
    const existingTab = store.findTabByPath(filePath);
    if (existingTab) {
      store.setActiveTab(existingTab.id);
      return;
    }

    // 读取文件内容
    const fileInfo = await invoke<{
      path: string;
      content: string;
      name: string;
    }>("read_file", { path: filePath });

    // 检测语言
    const language = await invoke<string>("detect_language", {
      path: filePath,
    });

    // 创建新标签页
    store.createTab(fileInfo.name, fileInfo.content, fileInfo.path, language);
  } catch (error) {
    console.error("Failed to open file:", error);
  }
};

// 初始化主题并监听变化
const applyTheme = () => {
  document.body.setAttribute("data-theme", store.state.theme);
};

// 保存窗口状态
const saveWindowState = async () => {
  try {
    const window = getCurrentWindow();
    const position = await window.outerPosition();
    const size = await window.outerSize();

    await invoke("save_window_state", {
      x: position.x,
      y: position.y,
      width: size.width,
      height: size.height,
    });
  } catch (error) {
    console.error("Failed to save window state:", error);
  }
};

// 恢复窗口状态
const restoreWindowState = async () => {
  try {
    const state = await invoke<{
      x: number;
      y: number;
      width: number;
      height: number;
    } | null>("load_window_state");

    if (state) {
      const window = getCurrentWindow();
      await window.setPosition(new LogicalPosition(state.x, state.y));
      await window.setSize(new LogicalSize(state.width, state.height));
    }
  } catch (error) {
    console.error("Failed to restore window state:", error);
  }
};

// 保存临时文件
const saveTempFiles = async () => {
  try {
    const tempTabs = store.state.tabs.filter((tab) => tab.isTempFile && !tab.path);
    console.log("Saving temp files:", tempTabs.length);
    
    for (const tab of tempTabs) {
      const tempFile = {
        id: tab.id,
        name: tab.name,
        content: tab.content,
        language: tab.language,
        cursor_line: tab.cursorLine,
        cursor_column: tab.cursorColumn,
        scroll_top: tab.scrollTop,
        created_at: Date.now(),
        modified_at: Date.now(),
      };
      
      console.log("Saving temp file:", tab.id, tab.name);
      await invoke("save_temp_file", { tempFile });
    }
  } catch (error) {
    console.error("Failed to save temp files:", error);
  }
};

// 恢复临时文件
const restoreTempFiles = async () => {
  try {
    const tempFiles = await invoke<Array<{
      id: string;
      name: string;
      content: string;
      language: string;
      cursor_line: number;
      cursor_column: number;
      scroll_top: number;
      created_at: number;
      modified_at: number;
    }>>("load_temp_files");

    console.log("Restoring temp files:", tempFiles.length);

    for (const tempFile of tempFiles) {
      store.createTab(
        tempFile.name,
        tempFile.content,
        null,
        tempFile.language,
        true, // isTempFile
        tempFile.cursor_line,
        tempFile.cursor_column,
        tempFile.scroll_top,
        tempFile.id // 使用原有的 ID
      );
    }
  } catch (error) {
    console.error("Failed to restore temp files:", error);
  }
};

// 启动自动保存定时器
const startAutoSave = () => {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer);
  }
  
  // 每 3 秒自动保存一次临时文件
  autoSaveTimer = setInterval(() => {
    saveTempFiles();
  }, 3000);
};

// 停止自动保存定时器
const stopAutoSave = () => {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer);
    autoSaveTimer = null;
  }
};

let unlistenDrop: UnlistenFn | null = null;
let unlistenOpenFile: UnlistenFn | null = null;

// 处理启动时通过命令行传入的文件
const handlePendingFiles = async () => {
  try {
    const pendingFiles = await invoke<string[]>("get_pending_files");
    console.log("Pending files from command line:", pendingFiles);
    for (const filePath of pendingFiles) {
      await openFile(filePath);
    }
  } catch (error) {
    console.error("Failed to get pending files:", error);
  }
};

onMounted(async () => {
  window.addEventListener("keydown", handleKeydown);
  applyTheme();
  
  // 恢复窗口状态
  await restoreWindowState();
  
  // 恢复临时文件
  await restoreTempFiles();
  
  // 处理启动时通过命令行传入的文件
  await handlePendingFiles();
  
  // 启动自动保存
  startAutoSave();

  // 监听窗口移动和大小变化
  const currentWindow = getCurrentWindow();
  let saveTimer: number | null = null;

  // 使用防抖来避免频繁保存
  const debouncedSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveWindowState();
    }, 500);
  };

  currentWindow.onMoved(debouncedSave);
  currentWindow.onResized(debouncedSave);

  // 监听文件拖放事件
  unlistenDrop = await currentWindow.onDragDropEvent(async (event) => {
    if (event.payload.type === "over") {
      isDragging.value = true;
    } else if (event.payload.type === "drop") {
      isDragging.value = false;
      const paths = event.payload.paths;
      // 打开所有拖放的文件
      for (const path of paths) {
        await openFile(path);
      }
    } else if (event.payload.type === "leave") {
      isDragging.value = false;
    }
  });

  // 监听从系统传入的文件打开事件（macOS 双击文件打开）
  unlistenOpenFile = await listen<string>("open-file", async (event) => {
    console.log("Received open-file event:", event.payload);
    await openFile(event.payload);
    // 将窗口置于前台
    const window = getCurrentWindow();
    await window.setFocus();
  });

  // 通知后端前端已准备好接收文件（处理 macOS "打开方式" 的情况）
  try {
    await invoke("on_file_listener_ready");
  } catch (error) {
    console.error("Failed to notify backend:", error);
  }
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  // 停止自动保存
  stopAutoSave();
  // 保存最后一次临时文件状态
  saveTempFiles();
  // 在窗口关闭前保存状态
  saveWindowState();
  // 取消监听文件拖放事件
  if (unlistenDrop) {
    unlistenDrop();
  }
  // 取消监听文件打开事件
  if (unlistenOpenFile) {
    unlistenOpenFile();
  }
});

// 监听主题变化
watch(() => store.state.theme, applyTheme);
</script>

<template>
  <div 
    class="app-container" 
    :class="{ 'dragging': isDragging }"
  >
    <MenuBar />
    <TabBar />
    <main class="editor-area" :class="{ 'preview-active': store.state.previewMode }">
      <Editor
        v-if="store.activeTab.value"
        :key="store.activeTab.value.id"
        :tab="store.activeTab.value"
        @cursor-change="updateCursor"
      />
      <WelcomeScreen v-else />
      <MarkdownPreview
        v-if="store.activeTab.value && store.state.previewMode"
        :content="store.activeTab.value.content"
      />
    </main>
    <StatusBar
      :line="cursorPosition.line"
      :column="cursorPosition.column"
      :encoding="encoding"
      :language="store.activeTab.value?.language || 'plaintext'"
    />
    
    <!-- 拖放提示覆盖层 -->
    <div v-if="isDragging" class="drop-overlay">
      <div class="drop-message">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
        </svg>
        <p>松开以打开文件</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: var(--bg-primary);
  position: relative;
}

.app-container.dragging {
  outline: 2px dashed var(--accent-color, #7aa2f7);
  outline-offset: -4px;
}

.editor-area {
  flex: 1;
  overflow: hidden;
  position: relative;
}

.drop-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  pointer-events: none;
}

.drop-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  color: white;
  font-size: 18px;
  font-weight: 500;
}

.drop-message svg {
  opacity: 0.9;
}

.drop-message p {
  margin: 0;
}

.editor-area.preview-active {
  display: flex;
  flex-direction: row;
}

.editor-area.preview-active > * {
  flex: 1;
  min-width: 0;
}
</style>
