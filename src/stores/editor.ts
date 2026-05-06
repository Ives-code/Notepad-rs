import { reactive, computed } from "vue";

export type Locale = "zh" | "en";
export type Theme = "tokyo-night" | "dracula" | "one-dark" | "github-light" | "solarized-light";
export type JsonAction = "format" | "minify" | "validate" | null;
export type EditAction = "undo" | "redo" | "cut" | "copy" | "paste" | "find" | "replace" | null;

export interface Tab {
  id: string;
  name: string;
  path: string | null;
  content: string;
  originalContent: string;
  language: string;
  isModified: boolean;
  // 临时文件相关
  isTempFile: boolean; // 是否是临时文件
  cursorLine: number; // 光标行
  cursorColumn: number; // 光标列
  scrollTop: number; // 滚动位置
}

interface EditorState {
  tabs: Tab[];
  activeTabId: string | null;
  nextTabId: number;
  theme: Theme;
  fontSize: number;
  showLineNumbers: boolean;
  wordWrap: boolean;
  vimMode: boolean;
  locale: Locale;
  jsonAction: JsonAction;
  editAction: EditAction;
  previewMode: boolean;
}

// 尝试从 localStorage 获取保存的语言设置，默认使用中文
const getInitialLocale = (): Locale => {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("notepad-locale");
    if (saved === "zh" || saved === "en") return saved;
  }
  return "zh";
};

// 尝试从 localStorage 获取保存的主题设置
const getInitialPreviewMode = (): boolean => {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("notepad-preview-mode");
    return saved === "true";
  }
  return false;
};

const getInitialTheme = (): Theme => {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("notepad-theme");
    if (saved && ["tokyo-night", "dracula", "one-dark", "github-light", "solarized-light"].includes(saved)) {
      return saved as Theme;
    }
  }
  return "tokyo-night";
};

const state = reactive<EditorState>({
  tabs: [],
  activeTabId: null,
  nextTabId: 1,
  theme: getInitialTheme(),
  fontSize: 14,
  showLineNumbers: true,
  wordWrap: false,
  vimMode: false,
  locale: getInitialLocale(),
  jsonAction: null,
  editAction: null,
  previewMode: getInitialPreviewMode(),
});

export const useEditorStore = () => {
  const activeTab = computed(() =>
    state.tabs.find((t) => t.id === state.activeTabId)
  );

  const hasUnsavedChanges = computed(() =>
    state.tabs.some((t) => t.isModified)
  );

  const createTab = (
    name: string = "Untitled",
    content: string = "",
    path: string | null = null,
    language: string = "plaintext",
    isTempFile: boolean = false,
    cursorLine: number = 1,
    cursorColumn: number = 1,
    scrollTop: number = 0,
    existingId?: string // 用于恢复临时文件时使用原有 ID
  ): Tab => {
    // 恢复会话时沿用磁盘上的 tab-N，但必须把 nextTabId 抬到「已出现的最大 N + 1」，
    // 否则新建仍会生成 tab-1、tab-2…，与已恢复标签 id 重复；activeTab 用 find 会总命中第一个同 id，表现为「新标签内容与旧标签串台」。
    if (existingId) {
      const m = /^tab-(\d+)$/.exec(existingId);
      if (m) {
        const minNext = parseInt(m[1], 10) + 1;
        if (minNext > state.nextTabId) state.nextTabId = minNext;
      }
    }
    const id = existingId || `tab-${state.nextTabId++}`;
    const tab: Tab = {
      id,
      name,
      path,
      content,
      originalContent: content,
      language,
      isModified: false,
      isTempFile,
      cursorLine,
      cursorColumn,
      scrollTop,
    };
    state.tabs.push(tab);
    state.activeTabId = id;
  return tab;
};

  /** 与当前已打开标签页比较，避免 Untitled / UntitledN 重名（并发或索引与界面不同步时） */
  const uniqueUntitledName = (preferredBase: string): string => {
    const names = new Set(state.tabs.map((t) => t.name));
    if (!names.has(preferredBase)) return preferredBase;
    let n = 1;
    const m = /^Untitled(\d+)$/.exec(preferredBase);
    if (m) n = parseInt(m[1], 10) + 1;
    while (names.has(`Untitled${n}`)) n += 1;
    return `Untitled${n}`;
  };

  const closeTab = (tabId: string) => {
    const index = state.tabs.findIndex((t) => t.id === tabId);
    if (index === -1) return;

    state.tabs.splice(index, 1);

    if (state.activeTabId === tabId) {
      if (state.tabs.length > 0) {
        const newIndex = Math.min(index, state.tabs.length - 1);
        state.activeTabId = state.tabs[newIndex].id;
      } else {
        state.activeTabId = null;
      }
    }
  };

  const setActiveTab = (tabId: string) => {
    state.activeTabId = tabId;
  };

  const showWelcomeScreen = () => {
    state.activeTabId = null;
  };

  const updateTabContent = (tabId: string, content: string) => {
    const tab = state.tabs.find((t) => t.id === tabId);
    if (tab) {
      tab.content = content;
      tab.isModified = content !== tab.originalContent;
    }
  };

  const markTabSaved = (tabId: string, path?: string, name?: string) => {
    const tab = state.tabs.find((t) => t.id === tabId);
    if (tab) {
      tab.originalContent = tab.content;
      tab.isModified = false;
      if (path) {
        tab.path = path;
        tab.isTempFile = false; // 保存后不再是临时文件
      }
      if (name) tab.name = name;
    }
  };

  const updateTabCursor = (tabId: string, line: number, column: number) => {
    const tab = state.tabs.find((t) => t.id === tabId);
    if (tab) {
      tab.cursorLine = line;
      tab.cursorColumn = column;
    }
  };

  const updateTabScroll = (tabId: string, scrollTop: number) => {
    const tab = state.tabs.find((t) => t.id === tabId);
    if (tab) {
      tab.scrollTop = scrollTop;
    }
  };

  const updateTabLanguage = (tabId: string, language: string) => {
    const tab = state.tabs.find((t) => t.id === tabId);
    if (tab) {
      tab.language = language;
    }
  };

  const setActiveTabLanguage = (language: string) => {
    const tab = state.tabs.find((t) => t.id === state.activeTabId);
    if (tab) {
      tab.language = language;
    }
  };

  const setTheme = (theme: Theme) => {
    state.theme = theme;
    if (typeof window !== "undefined") {
      localStorage.setItem("notepad-theme", theme);
      // 更新 body 的 data-theme 属性，用于 CSS 变量切换
      document.body.setAttribute("data-theme", theme);
    }
  };

  const setFontSize = (size: number) => {
    state.fontSize = Math.max(10, Math.min(32, size));
  };

  const toggleLineNumbers = () => {
    state.showLineNumbers = !state.showLineNumbers;
  };

  const toggleWordWrap = () => {
    state.wordWrap = !state.wordWrap;
  };

  const toggleVimMode = () => {
    state.vimMode = !state.vimMode;
  };

  const findTabByPath = (path: string): Tab | undefined => {
    return state.tabs.find((t) => t.path === path);
  };

  const setLocale = (locale: Locale) => {
    state.locale = locale;
    if (typeof window !== "undefined") {
      localStorage.setItem("notepad-locale", locale);
    }
  };

  const triggerJsonAction = (action: JsonAction) => {
    state.jsonAction = action;
    // 在下一个 tick 后重置，确保 watcher 能够检测到变化
    setTimeout(() => {
      state.jsonAction = null;
    }, 100);
  };

  const triggerEditAction = (action: EditAction) => {
    state.editAction = action;
    // 在下一个 tick 后重置，确保 watcher 能够检测到变化
    setTimeout(() => {
      state.editAction = null;
    }, 100);
  };

  const togglePreviewMode = () => {
    state.previewMode = !state.previewMode;
    if (typeof window !== "undefined") {
      localStorage.setItem("notepad-preview-mode", String(state.previewMode));
    }
  };

  return {
    state,
    activeTab,
    hasUnsavedChanges,
    createTab,
    closeTab,
    setActiveTab,
    showWelcomeScreen,
    updateTabContent,
    markTabSaved,
    updateTabLanguage,
    setActiveTabLanguage,
    setTheme,
    setFontSize,
    toggleLineNumbers,
    toggleWordWrap,
    toggleVimMode,
    findTabByPath,
    setLocale,
    triggerJsonAction,
    triggerEditAction,
    togglePreviewMode,
    updateTabCursor,
    updateTabScroll,
    uniqueUntitledName,
  };
};
