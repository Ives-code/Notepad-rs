<script setup lang="ts">
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useEditorStore } from "../stores/editor";

const store = useEditorStore();
const handleNewFile = () => { store.createTab(); };

const handleOpenFile = async () => {
  try {
    const selected = await open({ multiple: false, filters: [{ name: "All Files", extensions: ["*"] }] });
    if (selected) {
      const fileInfo = await invoke<{ path: string; content: string; name: string }>("read_file", { path: selected });
      const language = await invoke<string>("detect_language", { path: selected });
      store.createTab(fileInfo.name, fileInfo.content, fileInfo.path, language);
    }
  } catch (error) { console.error("Failed to open file:", error); }
};

const shortcuts = [
  { keys: "⌘N", description: "New File" }, { keys: "⌘O", description: "Open File" },
  { keys: "⌘S", description: "Save" }, { keys: "⌘W", description: "Close Tab" },
  { keys: "⌘F", description: "Find" }, { keys: "⌘+", description: "Zoom In" }, { keys: "⌘-", description: "Zoom Out" },
];
</script>

<template>
  <div class="welcome-screen">
    <div class="welcome-content">
      <div class="logo">
        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="url(#gradient)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="url(#gradient)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          <defs><linearGradient id="gradient" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#7aa2f7" /><stop offset="1" stop-color="#bb9af7" /></linearGradient></defs>
        </svg>
      </div>
      <h1 class="title">Notepad-rs</h1>
      <p class="subtitle">A modern code editor built with Rust and Vue</p>
      <div class="actions">
        <button class="action-btn primary" @click="handleNewFile">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          New File
        </button>
        <button class="action-btn" @click="handleOpenFile">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v11z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          Open File
        </button>
      </div>
      <div class="shortcuts">
        <h3>Keyboard Shortcuts</h3>
        <div class="shortcuts-grid">
          <div v-for="shortcut in shortcuts" :key="shortcut.keys" class="shortcut">
            <kbd>{{ shortcut.keys }}</kbd>
            <span>{{ shortcut.description }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="background-decoration">
      <div class="circle circle-1"></div>
      <div class="circle circle-2"></div>
      <div class="circle circle-3"></div>
    </div>
  </div>
</template>

<style scoped>
.welcome-screen { height: 100%; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; background: linear-gradient(135deg, var(--bg-primary) 0%, var(--bg-secondary) 100%); }
.welcome-content { display: flex; flex-direction: column; align-items: center; text-align: center; z-index: 1; animation: fadeIn 0.5s ease-out; }
.logo { margin-bottom: 24px; animation: float 3s ease-in-out infinite; }
@keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
.title { font-size: 36px; font-weight: 600; background: linear-gradient(135deg, var(--accent-blue), var(--accent-purple)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; margin-bottom: 8px; }
.subtitle { font-size: 14px; color: var(--text-muted); margin-bottom: 40px; }
.actions { display: flex; gap: 12px; margin-bottom: 48px; }
.action-btn { display: flex; align-items: center; gap: 8px; padding: 12px 24px; border-radius: 8px; font-size: 14px; font-weight: 500; background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border-color); transition: all 0.2s; }
.action-btn:hover { background: var(--bg-hover); border-color: var(--accent-blue); transform: translateY(-2px); }
.action-btn.primary { background: linear-gradient(135deg, var(--accent-blue), var(--accent-purple)); border: none; color: white; }
.action-btn.primary:hover { opacity: 0.9; transform: translateY(-2px); }
.shortcuts { background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px 32px; }
.shortcuts h3 { font-size: 12px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 16px; }
.shortcuts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px 32px; }
.shortcut { display: flex; align-items: center; gap: 12px; font-size: 13px; }
.shortcut kbd { background: var(--bg-hover); padding: 4px 8px; border-radius: 4px; font-family: var(--font-mono); font-size: 11px; color: var(--accent-blue); min-width: 32px; text-align: center; }
.shortcut span { color: var(--text-secondary); }
.background-decoration { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.circle { position: absolute; border-radius: 50%; opacity: 0.1; }
.circle-1 { width: 400px; height: 400px; background: var(--accent-blue); top: -100px; right: -100px; animation: pulse 4s ease-in-out infinite; }
.circle-2 { width: 300px; height: 300px; background: var(--accent-purple); bottom: -50px; left: -50px; animation: pulse 5s ease-in-out infinite 1s; }
.circle-3 { width: 200px; height: 200px; background: var(--accent-cyan); top: 50%; left: 50%; transform: translate(-50%, -50%); animation: pulse 6s ease-in-out infinite 2s; }
@keyframes pulse { 0%, 100% { transform: scale(1); opacity: 0.1; } 50% { transform: scale(1.1); opacity: 0.15; } }
@keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
</style>
