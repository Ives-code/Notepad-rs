import { computed } from "vue";
import { useEditorStore } from "../stores/editor";

export type Locale = "zh" | "en";

export interface Messages {
  // Menu labels
  file: string;
  edit: string;
  view: string;
  help: string;
  language: string;
  theme: string;

  // File menu
  new: string;
  open: string;
  save: string;
  saveAs: string;
  closeTab: string;

  // Edit menu
  undo: string;
  redo: string;
  cut: string;
  copy: string;
  paste: string;
  find: string;
  replace: string;

  // View menu
  zoomIn: string;
  zoomOut: string;
  toggleLineNumbers: string;
  toggleWordWrap: string;
  toggleVimMode: string;

  // Help menu
  about: string;

  // Language menu
  chinese: string;
  english: string;

  // Theme menu
  themeTokyoNight: string;
  themeDracula: string;
  themeOneDark: string;
  themeGithubLight: string;
  themeSolarizedLight: string;

  // Status bar
  line: string;
  column: string;

  // Welcome screen
  welcomeTitle: string;
  welcomeNewFile: string;
  welcomeOpenFile: string;

  // App title
  appTitle: string;

  // Context menu (right-click)
  contextCut: string;
  contextCopy: string;
  contextPaste: string;
  contextSelectAll: string;

  // JSON menu
  json: string;

  // JSON tools
  jsonFormat: string;
  jsonMinify: string;
  jsonValidate: string;
  jsonValid: string;
  jsonInvalid: string;
  jsonError: string;
  jsonNotJson: string;

  // Fold/Unfold (通用折叠功能)
  foldAll: string;
  unfoldAll: string;
  foldCurrent: string;
  unfoldCurrent: string;

  // JSON 模式切换
  enableJsonMode: string;
  disableJsonMode: string;

  // Error messages
  openError: string;
  saveError: string;
}

const messages: Record<Locale, Messages> = {
  zh: {
    // Menu labels
    file: "文件",
    edit: "编辑",
    view: "视图",
    help: "帮助",
    language: "语言",
    theme: "主题",

    // File menu
    new: "新建",
    open: "打开...",
    save: "保存",
    saveAs: "另存为...",
    closeTab: "关闭标签页",

    // Edit menu
    undo: "撤销",
    redo: "重做",
    cut: "剪切",
    copy: "复制",
    paste: "粘贴",
    find: "查找...",
    replace: "替换...",

    // View menu
    zoomIn: "放大",
    zoomOut: "缩小",
    toggleLineNumbers: "切换行号",
    toggleWordWrap: "切换自动换行",
    toggleVimMode: "切换 Vim 模式",

    // Help menu
    about: "关于 Notepad-rs",

    // Language menu
    chinese: "中文",
    english: "English",

    // Theme menu
    themeTokyoNight: "魔都之夜 (深色)",
    themeDracula: "德古拉 (深色)",
    themeOneDark: "One Dark (深色)",
    themeGithubLight: "GitHub (浅色)",
    themeSolarizedLight: "Solarized (浅色)",

    // Status bar
    line: "行",
    column: "列",

    // Welcome screen
    welcomeTitle: "欢迎使用 Notepad-rs",
    welcomeNewFile: "新建文件",
    welcomeOpenFile: "打开文件",

    // App title
    appTitle: "Notepad-rs",

    // Context menu (right-click)
    contextCut: "剪切",
    contextCopy: "复制",
    contextPaste: "粘贴",
    contextSelectAll: "全选",

    // JSON menu
    json: "JSON",

    // JSON tools
    jsonFormat: "格式化 JSON",
    jsonMinify: "压缩 JSON",
    jsonValidate: "验证 JSON",
    jsonValid: "JSON 格式正确",
    jsonInvalid: "JSON 格式错误",
    jsonError: "错误",
    jsonNotJson: "当前文件不是 JSON 格式",

    // Fold/Unfold (通用折叠功能)
    foldAll: "全部折叠",
    unfoldAll: "全部展开",
    foldCurrent: "折叠当前",
    unfoldCurrent: "展开当前",

    // JSON 模式切换
    enableJsonMode: "作为 JSON 处理",
    disableJsonMode: "关闭 JSON 模式",

    // Error messages
    openError: "打开文件失败",
    saveError: "保存文件失败",
  },
  en: {
    // Menu labels
    file: "File",
    edit: "Edit",
    view: "View",
    help: "Help",
    language: "Language",
    theme: "Theme",

    // File menu
    new: "New",
    open: "Open...",
    save: "Save",
    saveAs: "Save As...",
    closeTab: "Close Tab",

    // Edit menu
    undo: "Undo",
    redo: "Redo",
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    find: "Find...",
    replace: "Replace...",

    // View menu
    zoomIn: "Zoom In",
    zoomOut: "Zoom Out",
    toggleLineNumbers: "Toggle Line Numbers",
    toggleWordWrap: "Toggle Word Wrap",
    toggleVimMode: "Toggle Vim Mode",

    // Help menu
    about: "About Notepad-rs",

    // Language menu
    chinese: "中文",
    english: "English",

    // Theme menu
    themeTokyoNight: "Magic City Night (Dark)",
    themeDracula: "Dracula (Dark)",
    themeOneDark: "One Dark (Dark)",
    themeGithubLight: "GitHub (Light)",
    themeSolarizedLight: "Solarized (Light)",

    // Status bar
    line: "Line",
    column: "Column",

    // Welcome screen
    welcomeTitle: "Welcome to Notepad-rs",
    welcomeNewFile: "New File",
    welcomeOpenFile: "Open File",

    // App title
    appTitle: "Notepad-rs",

    // Context menu (right-click)
    contextCut: "Cut",
    contextCopy: "Copy",
    contextPaste: "Paste",
    contextSelectAll: "Select All",

    // JSON menu
    json: "JSON",

    // JSON tools
    jsonFormat: "Format JSON",
    jsonMinify: "Minify JSON",
    jsonValidate: "Validate JSON",
    jsonValid: "JSON is valid",
    jsonInvalid: "Invalid JSON",
    jsonError: "Error",
    jsonNotJson: "Current file is not JSON",

    // Fold/Unfold (通用折叠功能)
    foldAll: "Fold All",
    unfoldAll: "Unfold All",
    foldCurrent: "Fold Current",
    unfoldCurrent: "Unfold Current",

    // JSON 模式切换
    enableJsonMode: "Treat as JSON",
    disableJsonMode: "Disable JSON Mode",

    // Error messages
    openError: "Failed to open file",
    saveError: "Failed to save file",
  },
};

export const useI18n = () => {
  const store = useEditorStore();

  const t = computed(() => messages[store.state.locale]);

  return {
    t,
    locale: computed(() => store.state.locale),
    setLocale: store.setLocale,
  };
};

export default messages;
