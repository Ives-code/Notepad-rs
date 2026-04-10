<script setup lang="ts">
import { ref, computed } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { open, save, message } from "@tauri-apps/plugin-dialog";
import { open as shellOpen } from "@tauri-apps/plugin-shell";
import { useEditorStore } from "../stores/editor";
import { useI18n } from "../i18n";

const store = useEditorStore();
const { t } = useI18n();
const activeMenu = ref<string | null>(null);

// 检测是否为 macOS
const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0;

// 根据平台返回快捷键显示
const shortcut = (mac: string, win: string) => isMac ? mac : win;

interface MenuItem {
  label: string;
  shortcut?: string;
  action?: () => void;
  divider?: boolean;
  disabled?: boolean;
  checked?: boolean;
}

interface Menu {
  label: string;
  items: MenuItem[];
}

const handleNewFile = async () => {
  try {
    const untitledNumber = await invoke<number>("get_next_untitled_number");
    const name = store.uniqueUntitledName(`Untitled${untitledNumber}`);
    store.createTab(name, "", null, "plaintext", true);
  } catch (error) {
    console.error("Failed to create new temp file:", error);
    const name = store.uniqueUntitledName("Untitled");
    store.createTab(name, "", null, "plaintext", true);
  }
  closeMenu();
};

const handleOpenFile = async () => {
  closeMenu();
  try {
    const selected = await open({
      multiple: false,
    });
    if (selected && typeof selected === "string") {
      const filePath = selected;
      const existingTab = store.findTabByPath(filePath);
      if (existingTab) {
        store.setActiveTab(existingTab.id);
        return;
      }
      try {
        const fileInfo = await invoke<{ path: string; content: string; name: string }>("read_file", { path: filePath });
        const language = await invoke<string>("detect_language", { path: filePath });
        store.createTab(fileInfo.name, fileInfo.content, fileInfo.path, language);
      } catch (readError) {
        console.error("Failed to read file:", readError);
        await message(String(readError), { title: t.value.openError || "打开文件失败", kind: "error" });
      }
    }
  } catch (error) {
    console.error("Failed to open file dialog:", error);
    await message(String(error), { title: t.value.openError || "打开文件失败", kind: "error" });
  }
};

const handleSaveFile = async () => {
  closeMenu();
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
    await message(String(error), { title: t.value.saveError || "保存文件失败", kind: "error" });
  }
};

const handleSaveAs = async () => {
  closeMenu();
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
        await message(String(saveError), { title: t.value.saveError || "保存文件失败", kind: "error" });
      }
    }
  } catch (error) {
    console.error("Failed to save file dialog:", error);
    await message(String(error), { title: t.value.saveError || "保存文件失败", kind: "error" });
  }
};

const handleGoToStartPage = () => {
  closeMenu();
  // 显示欢迎屏幕，但不关闭标签页
  store.showWelcomeScreen();
};

const menus = computed<Menu[]>(() => [
  {
    label: t.value.file,
    items: [
      { label: t.value.new, shortcut: shortcut("⌘N", "Ctrl+N"), action: handleNewFile },
      { label: t.value.open, shortcut: shortcut("⌘O", "Ctrl+O"), action: handleOpenFile },
      { divider: true, label: "" },
      { label: t.value.save, shortcut: shortcut("⌘S", "Ctrl+S"), action: handleSaveFile },
      { label: t.value.saveAs, shortcut: shortcut("⇧⌘S", "Ctrl+Shift+S"), action: handleSaveAs },
      { divider: true, label: "" },
      { label: t.value.closeTab, shortcut: shortcut("⌘W", "Ctrl+W"), action: async () => { 
        if (store.activeTab.value) {
          const tab = store.activeTab.value;
          // 如果是临时文件，删除临时文件缓存
          if (tab.isTempFile && !tab.path) {
            try {
              await invoke("delete_temp_file", { fileId: tab.id });
            } catch (error) {
              console.error("Failed to delete temp file:", error);
            }
          }
          store.closeTab(tab.id);
        }
        closeMenu(); 
      } },
    ],
  },
  {
    label: t.value.edit,
    items: [
      { label: t.value.undo, shortcut: shortcut("⌘Z", "Ctrl+Z"), action: () => { store.triggerEditAction("undo"); closeMenu(); } },
      { label: t.value.redo, shortcut: shortcut("⇧⌘Z", "Ctrl+Y"), action: () => { store.triggerEditAction("redo"); closeMenu(); } },
      { divider: true, label: "" },
      { label: t.value.cut, shortcut: shortcut("⌘X", "Ctrl+X"), action: () => { store.triggerEditAction("cut"); closeMenu(); } },
      { label: t.value.copy, shortcut: shortcut("⌘C", "Ctrl+C"), action: () => { store.triggerEditAction("copy"); closeMenu(); } },
      { label: t.value.paste, shortcut: shortcut("⌘V", "Ctrl+V"), action: () => { store.triggerEditAction("paste"); closeMenu(); } },
      { divider: true, label: "" },
      { label: t.value.find, shortcut: shortcut("⌘F", "Ctrl+F"), action: () => { store.triggerEditAction("find"); closeMenu(); } },
      { label: t.value.replace, shortcut: shortcut("⌘H", "Ctrl+H"), action: () => { store.triggerEditAction("replace"); closeMenu(); } },
    ],
  },
  {
    label: t.value.view,
    items: [
      { label: t.value.zoomIn, shortcut: shortcut("⌘+", "Ctrl++"), action: () => { store.setFontSize(store.state.fontSize + 1); closeMenu(); } },
      { label: t.value.zoomOut, shortcut: shortcut("⌘-", "Ctrl+-"), action: () => { store.setFontSize(store.state.fontSize - 1); closeMenu(); } },
      { divider: true, label: "" },
      { label: t.value.toggleLineNumbers, action: () => { store.toggleLineNumbers(); closeMenu(); }, checked: store.state.showLineNumbers },
      { label: t.value.toggleWordWrap, action: () => { store.toggleWordWrap(); closeMenu(); }, checked: store.state.wordWrap },
      { divider: true, label: "" },
      { label: t.value.toggleVimMode, action: () => { store.toggleVimMode(); closeMenu(); }, checked: store.state.vimMode },
    ],
  },
  {
    label: t.value.theme,
    items: [
      { label: t.value.themeShanghai, action: () => { store.setTheme("tokyo-night"); closeMenu(); }, checked: store.state.theme === "tokyo-night" },
      { label: t.value.themeDracula, action: () => { store.setTheme("dracula"); closeMenu(); }, checked: store.state.theme === "dracula" },
      { label: t.value.themeOneDark, action: () => { store.setTheme("one-dark"); closeMenu(); }, checked: store.state.theme === "one-dark" },
      { divider: true, label: "" },
      { label: t.value.themeGithubLight, action: () => { store.setTheme("github-light"); closeMenu(); }, checked: store.state.theme === "github-light" },
      { label: t.value.themeSolarizedLight, action: () => { store.setTheme("solarized-light"); closeMenu(); }, checked: store.state.theme === "solarized-light" },
    ],
  },
  {
    label: t.value.syntaxHighlight,
    items: [
      { label: t.value.langPlainText, action: () => { store.setActiveTabLanguage("plaintext"); closeMenu(); }, checked: store.activeTab.value?.language === "plaintext" },
      { divider: true, label: "" },
      { label: t.value.langJavaScript, action: () => { store.setActiveTabLanguage("javascript"); closeMenu(); }, checked: store.activeTab.value?.language === "javascript" },
      { label: t.value.langTypeScript, action: () => { store.setActiveTabLanguage("typescript"); closeMenu(); }, checked: store.activeTab.value?.language === "typescript" },
      { label: t.value.langJsx, action: () => { store.setActiveTabLanguage("jsx"); closeMenu(); }, checked: store.activeTab.value?.language === "jsx" },
      { label: t.value.langTsx, action: () => { store.setActiveTabLanguage("tsx"); closeMenu(); }, checked: store.activeTab.value?.language === "tsx" },
      { label: t.value.langVue, action: () => { store.setActiveTabLanguage("vue"); closeMenu(); }, checked: store.activeTab.value?.language === "vue" },
      { divider: true, label: "" },
      { label: t.value.langPython, action: () => { store.setActiveTabLanguage("python"); closeMenu(); }, checked: store.activeTab.value?.language === "python" },
      { label: t.value.langRust, action: () => { store.setActiveTabLanguage("rust"); closeMenu(); }, checked: store.activeTab.value?.language === "rust" },
      { label: t.value.langJava, action: () => { store.setActiveTabLanguage("java"); closeMenu(); }, checked: store.activeTab.value?.language === "java" },
      { label: t.value.langCpp, action: () => { store.setActiveTabLanguage("cpp"); closeMenu(); }, checked: store.activeTab.value?.language === "cpp" || store.activeTab.value?.language === "c" },
      { label: t.value.langPhp, action: () => { store.setActiveTabLanguage("php"); closeMenu(); }, checked: store.activeTab.value?.language === "php" },
      { divider: true, label: "" },
      { label: t.value.langHtml, action: () => { store.setActiveTabLanguage("html"); closeMenu(); }, checked: store.activeTab.value?.language === "html" },
      { label: t.value.langCss, action: () => { store.setActiveTabLanguage("css"); closeMenu(); }, checked: store.activeTab.value?.language === "css" },
      { label: t.value.langJson, action: () => { store.setActiveTabLanguage("json"); closeMenu(); }, checked: store.activeTab.value?.language === "json" },
      { label: t.value.langXml, action: () => { store.setActiveTabLanguage("xml"); closeMenu(); }, checked: store.activeTab.value?.language === "xml" },
      { label: t.value.langYaml, action: () => { store.setActiveTabLanguage("yaml"); closeMenu(); }, checked: store.activeTab.value?.language === "yaml" },
      { divider: true, label: "" },
      { label: t.value.langMarkdown, action: () => { store.setActiveTabLanguage("markdown"); closeMenu(); }, checked: store.activeTab.value?.language === "markdown" },
      { label: t.value.langSql, action: () => { store.setActiveTabLanguage("sql"); closeMenu(); }, checked: store.activeTab.value?.language === "sql" },
    ],
  },
  {
    label: t.value.json,
    items: [
      { label: t.value.jsonFormat, action: () => { store.triggerJsonAction("format"); closeMenu(); } },
      { label: t.value.jsonMinify, action: () => { store.triggerJsonAction("minify"); closeMenu(); } },
      { divider: true, label: "" },
      { label: t.value.jsonValidate, action: () => { store.triggerJsonAction("validate"); closeMenu(); } },
    ],
  },
  {
    label: t.value.language,
    items: [
      { label: t.value.chinese, action: () => { store.setLocale("zh"); closeMenu(); }, checked: store.state.locale === "zh" },
      { label: t.value.english, action: () => { store.setLocale("en"); closeMenu(); }, checked: store.state.locale === "en" },
    ],
  },
  { 
    label: t.value.help, 
    items: [
      { label: t.value.startPage, action: handleGoToStartPage },
      { divider: true, label: "" },
      { label: t.value.about, action: async () => { await shellOpen("https://github.com/Ives-code/Notepad-rs"); closeMenu(); } }
    ] 
  },
]);

const toggleMenu = (menuLabel: string) => { activeMenu.value = activeMenu.value === menuLabel ? null : menuLabel; };
const closeMenu = () => { activeMenu.value = null; };
const handleMenuItemClick = (item: MenuItem) => { if (!item.disabled && item.action) item.action(); };
</script>

<template>
  <div class="menu-bar" @mouseleave="closeMenu">
    <div class="menu-items">
      <div v-for="menu in menus" :key="menu.label" class="menu-item" :class="{ active: activeMenu === menu.label }" @click="toggleMenu(menu.label)" @mouseenter="activeMenu && (activeMenu = menu.label)">
        <span class="menu-label">{{ menu.label }}</span>
        <div v-if="activeMenu === menu.label" class="dropdown">
          <template v-for="(item, index) in menu.items" :key="index">
            <div v-if="item.divider" class="divider" />
            <div v-else class="dropdown-item" :class="{ disabled: item.disabled, checked: item.checked }" @click.stop="handleMenuItemClick(item)">
              <span class="item-check">{{ item.checked ? '✓' : '' }}</span>
              <span class="item-label">{{ item.label }}</span>
              <span v-if="item.shortcut" class="item-shortcut">{{ item.shortcut }}</span>
            </div>
          </template>
        </div>
      </div>
    </div>
    <div class="window-title">Notepad-rs</div>
  </div>
</template>

<style scoped>
.menu-bar { height: var(--menu-height); background: var(--bg-secondary); border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; padding: 0 8px; user-select: none; -webkit-app-region: drag; }
.menu-items { display: flex; gap: 2px; -webkit-app-region: no-drag; }
.menu-item { position: relative; padding: 4px 10px; border-radius: 4px; cursor: pointer; transition: background 0.1s; }
.menu-item:hover, .menu-item.active { background: var(--bg-hover); }
.menu-label { font-size: 12px; color: var(--text-secondary); }
.window-title { font-size: 12px; color: var(--text-muted); position: absolute; left: 50%; transform: translateX(-50%); }
.dropdown { position: absolute; top: 100%; left: 0; min-width: 220px; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 6px; padding: 4px 0; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4); z-index: 1000; }
.dropdown-item { display: flex; align-items: center; padding: 6px 12px; cursor: pointer; transition: background 0.1s; }
.dropdown-item:hover:not(.disabled) { background: var(--bg-hover); }
.dropdown-item.disabled { opacity: 0.5; cursor: not-allowed; }
.item-check { width: 16px; font-size: 11px; color: var(--accent-blue); flex-shrink: 0; }
.item-label { font-size: 12px; color: var(--text-primary); flex: 1; }
.item-shortcut { font-size: 11px; color: var(--text-muted); margin-left: 24px; }
.divider { height: 1px; background: var(--border-color); margin: 4px 8px; }
</style>
