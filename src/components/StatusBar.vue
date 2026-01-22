<script setup lang="ts">
import { useEditorStore } from "../stores/editor";

defineProps<{ line: number; column: number; encoding: string; language: string; }>();
const store = useEditorStore();

const languageDisplayNames: Record<string, string> = {
  plaintext: "Plain Text", javascript: "JavaScript", typescript: "TypeScript", jsx: "JSX", tsx: "TSX",
  python: "Python", rust: "Rust", html: "HTML", css: "CSS", scss: "SCSS", less: "Less", json: "JSON",
  markdown: "Markdown", xml: "XML", sql: "SQL", java: "Java", c: "C", cpp: "C++", php: "PHP", yaml: "YAML",
  go: "Go", ruby: "Ruby", swift: "Swift", kotlin: "Kotlin", vue: "Vue", shell: "Shell", toml: "TOML",
};
const getLanguageDisplay = (lang: string) => languageDisplayNames[lang] || lang;
</script>

<template>
  <div class="status-bar">
    <div class="status-left">
      <span class="status-item">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        {{ getLanguageDisplay(language) }}
      </span>
      <span v-if="store.state.vimMode" class="status-item vim-indicator">VIM</span>
    </div>
    <div class="status-right">
      <span class="status-item">Ln {{ line }}, Col {{ column }}</span>
      <span class="status-item">{{ encoding }}</span>
      <span class="status-item">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        {{ store.state.wordWrap ? "Wrap" : "No Wrap" }}
      </span>
      <span class="status-item font-size">{{ store.state.fontSize }}px</span>
    </div>
  </div>
</template>

<style scoped>
.status-bar { height: var(--statusbar-height); background: var(--bg-secondary); border-top: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; padding: 0 12px; user-select: none; }
.status-left, .status-right { display: flex; align-items: center; gap: 16px; }
.status-item { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--text-muted); cursor: default; transition: color 0.15s; }
.status-item:hover { color: var(--text-secondary); }
.status-item svg { opacity: 0.7; }
.vim-indicator { background: var(--accent-green); color: var(--bg-primary); padding: 1px 6px; border-radius: 3px; font-weight: 600; font-size: 10px; }
.font-size { min-width: 40px; text-align: right; }
</style>
