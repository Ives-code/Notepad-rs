<script setup lang="ts">
import { computed } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useEditorStore } from "../stores/editor";
import { useI18n } from "../i18n";

const store = useEditorStore();
const { t } = useI18n();
const handleTabClick = (tabId: string) => { store.setActiveTab(tabId); };

const handleCloseTab = async (e: Event, tabId: string) => { 
  e.stopPropagation(); 
  const tab = store.state.tabs.find((t) => t.id === tabId);
  // 如果是临时文件，删除临时文件缓存
  if (tab && tab.isTempFile && !tab.path) {
    try {
      await invoke("delete_temp_file", { fileId: tab.id });
    } catch (error) {
      console.error("Failed to delete temp file:", error);
    }
  }
  store.closeTab(tabId); 
};

const handleNewTab = async () => { 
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

const handleMiddleClick = async (e: MouseEvent, tabId: string) => { 
  if (e.button === 1) { 
    e.preventDefault(); 
    const tab = store.state.tabs.find((t) => t.id === tabId);
    // 如果是临时文件，删除临时文件缓存
    if (tab && tab.isTempFile && !tab.path) {
      try {
        await invoke("delete_temp_file", { fileId: tab.id });
      } catch (error) {
        console.error("Failed to delete temp file:", error);
      }
    }
    store.closeTab(tabId); 
  } 
};

const handleDoubleClick = (e: MouseEvent) => {
  // 确保双击的是容器本身，而不是标签或按钮
  if (e.target === e.currentTarget) {
    handleNewTab();
  }
};

const isMarkdown = computed(() => store.activeTab.value?.language === "markdown");
</script>

<template>
  <div class="tab-bar">
    <div class="tabs-container" @dblclick="handleDoubleClick">
      <div v-for="tab in store.state.tabs" :key="tab.id" class="tab" :class="{ active: tab.id === store.state.activeTabId }" @click="handleTabClick(tab.id)" @mousedown="handleMiddleClick($event, tab.id)">
        <span class="tab-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <span class="tab-name">{{ tab.name }}</span>
        <span v-if="tab.isModified" class="modified-indicator">●</span>
        <button class="close-btn" @click="handleCloseTab($event, tab.id)">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        </button>
      </div>
    </div>
    <button class="new-tab-btn" @click="handleNewTab" title="New Tab (⌘N)">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
    </button>
    <button
      v-if="isMarkdown"
      class="preview-btn"
      :class="{ active: store.state.previewMode }"
      @click="store.togglePreviewMode()"
      :title="t.togglePreview"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.tab-bar { height: var(--tab-height); background: var(--bg-secondary); border-bottom: 1px solid var(--border-color); display: flex; align-items: flex-end; padding: 0 8px; gap: 4px; overflow-x: auto; overflow-y: hidden; }
.tab-bar::-webkit-scrollbar { height: 3px; }
.tabs-container { display: flex; gap: 2px; flex: 1; min-width: 0; }
.tab { display: flex; align-items: center; gap: 6px; padding: 6px 12px; background: var(--bg-tertiary); border-radius: 6px 6px 0 0; cursor: pointer; min-width: 120px; max-width: 200px; transition: all 0.15s; border: 1px solid transparent; border-bottom: none; position: relative; }
.tab:hover { background: var(--bg-hover); }
.tab.active { background: var(--bg-primary); border-color: var(--border-color); }
.tab.active::after { content: ""; position: absolute; bottom: -1px; left: 0; right: 0; height: 1px; background: var(--bg-primary); }
.tab-icon { display: flex; align-items: center; color: var(--text-muted); flex-shrink: 0; }
.tab.active .tab-icon { color: var(--accent-blue); }
.tab-name { font-size: 12px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; }
.tab.active .tab-name { color: var(--text-primary); }
.modified-indicator { color: var(--accent-orange); font-size: 10px; flex-shrink: 0; }
.close-btn { display: flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 4px; color: var(--text-muted); opacity: 0; transition: all 0.1s; flex-shrink: 0; }
.tab:hover .close-btn { opacity: 1; }
.close-btn:hover { background: var(--bg-active); color: var(--text-primary); }
.new-tab-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 6px; color: var(--text-muted); margin-bottom: 4px; transition: all 0.15s; flex-shrink: 0; }
.new-tab-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

.preview-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--text-muted);
  margin-bottom: 4px;
  transition: all 0.15s;
  flex-shrink: 0;
}

.preview-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.preview-btn.active {
  background: var(--accent-blue);
  color: var(--bg-primary);
}
</style>
