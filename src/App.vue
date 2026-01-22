<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import MenuBar from "./components/MenuBar.vue";
import TabBar from "./components/TabBar.vue";
import Editor from "./components/Editor.vue";
import StatusBar from "./components/StatusBar.vue";
import WelcomeScreen from "./components/WelcomeScreen.vue";
import { useEditorStore } from "./stores/editor";

const store = useEditorStore();
const cursorPosition = ref({ line: 1, column: 1 });
const encoding = ref("UTF-8");

const handleKeydown = (e: KeyboardEvent) => {
  const isMod = e.metaKey || e.ctrlKey;

  if (isMod && e.key === "n") {
    e.preventDefault();
    store.createTab();
  } else if (isMod && e.key === "w") {
    e.preventDefault();
    if (store.activeTab.value) {
      store.closeTab(store.activeTab.value.id);
    }
  } else if (isMod && e.key === "=") {
    e.preventDefault();
    store.setFontSize(store.state.fontSize + 1);
  } else if (isMod && e.key === "-") {
    e.preventDefault();
    store.setFontSize(store.state.fontSize - 1);
  }
};

const updateCursor = (line: number, column: number) => {
  cursorPosition.value = { line, column };
};

// 初始化主题并监听变化
const applyTheme = () => {
  document.body.setAttribute("data-theme", store.state.theme);
};

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
  applyTheme();
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
});

// 监听主题变化
watch(() => store.state.theme, applyTheme);
</script>

<template>
  <div class="app-container">
    <MenuBar />
    <TabBar />
    <main class="editor-area">
      <Editor
        v-if="store.activeTab.value"
        :key="store.activeTab.value.id"
        :tab="store.activeTab.value"
        @cursor-change="updateCursor"
      />
      <WelcomeScreen v-else />
    </main>
    <StatusBar
      :line="cursorPosition.line"
      :column="cursorPosition.column"
      :encoding="encoding"
      :language="store.activeTab.value?.language || 'plaintext'"
    />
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
}

.editor-area {
  flex: 1;
  overflow: hidden;
  position: relative;
}
</style>
