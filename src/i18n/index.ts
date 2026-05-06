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
  startPage: string;

  // Language menu
  chinese: string;
  english: string;

  // Theme menu
  themeShanghai: string;
  themeDracula: string;
  themeOneDark: string;
  themeGithubLight: string;
  themeSolarizedLight: string;

  // Status bar
  line: string;
  column: string;

  // Welcome screen
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeNewFile: string;
  welcomeOpenFile: string;
  welcomeShortcuts: string;
  shortcutNewFile: string;
  shortcutOpenFile: string;
  shortcutSave: string;
  shortcutCloseTab: string;
  shortcutFind: string;
  shortcutZoomIn: string;
  shortcutZoomOut: string;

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

  // Syntax highlighting menu
  syntaxHighlight: string;
  langPlainText: string;
  langJavaScript: string;
  langTypeScript: string;
  langPython: string;
  langRust: string;
  langHtml: string;
  langCss: string;
  langJson: string;
  langMarkdown: string;
  langXml: string;
  langSql: string;
  langJava: string;
  langCpp: string;
  langPhp: string;
  langYaml: string;
  langVue: string;
  langJsx: string;
  langTsx: string;

  // Error messages
  openError: string;
  saveError: string;

  // Search panel
  searchFind: string;
  searchReplace: string;
  searchReplaceAll: string;
  searchNext: string;
  searchPrevious: string;
  searchClose: string;
  searchMatchCase: string;
  searchRegexp: string;
  searchByWord: string;
  searchReplaceButton: string;
  togglePreview: string;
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
    startPage: "开始页面",

    // Language menu
    chinese: "中文",
    english: "English",

    // Theme menu
    themeShanghai: "魔都之夜 (深色)",
    themeDracula: "德古拉 (深色)",
    themeOneDark: "One Dark (深色)",
    themeGithubLight: "GitHub (浅色)",
    themeSolarizedLight: "Solarized (浅色)",

    // Status bar
    line: "行",
    column: "列",

    // Welcome screen
    welcomeTitle: "欢迎使用 Notepad-rs",
    welcomeSubtitle: "基于 Rust 和 Vue 构建的现代代码编辑器",
    welcomeNewFile: "新建文件",
    welcomeOpenFile: "打开文件",
    welcomeShortcuts: "快捷键",
    shortcutNewFile: "新建文件",
    shortcutOpenFile: "打开文件",
    shortcutSave: "保存",
    shortcutCloseTab: "关闭标签页",
    shortcutFind: "查找",
    shortcutZoomIn: "放大",
    shortcutZoomOut: "缩小",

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

    // Syntax highlighting menu
    syntaxHighlight: "语法高亮",
    langPlainText: "纯文本",
    langJavaScript: "JavaScript",
    langTypeScript: "TypeScript",
    langPython: "Python",
    langRust: "Rust",
    langHtml: "HTML",
    langCss: "CSS",
    langJson: "JSON",
    langMarkdown: "Markdown",
    langXml: "XML",
    langSql: "SQL",
    langJava: "Java",
    langCpp: "C/C++",
    langPhp: "PHP",
    langYaml: "YAML",
    langVue: "Vue",
    langJsx: "JSX",
    langTsx: "TSX",

    // Error messages
    openError: "打开文件失败",
    saveError: "保存文件失败",

    // Search panel
    searchFind: "查找",
    searchReplace: "替换",
    searchReplaceAll: "全部替换",
    searchNext: "下一个",
    searchPrevious: "上一个",
    searchClose: "关闭",
    searchMatchCase: "区分大小写",
    searchRegexp: "正则表达式",
    searchByWord: "全字匹配",
    searchReplaceButton: "替换",
    togglePreview: "预览",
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
    startPage: "Start Page",

    // Language menu
    chinese: "中文",
    english: "English",

    // Theme menu
    themeShanghai: "Magic City Night (Dark)",
    themeDracula: "Dracula (Dark)",
    themeOneDark: "One Dark (Dark)",
    themeGithubLight: "GitHub (Light)",
    themeSolarizedLight: "Solarized (Light)",

    // Status bar
    line: "Line",
    column: "Column",

    // Welcome screen
    welcomeTitle: "Welcome to Notepad-rs",
    welcomeSubtitle: "A modern code editor built with Rust and Vue",
    welcomeNewFile: "New File",
    welcomeOpenFile: "Open File",
    welcomeShortcuts: "Keyboard Shortcuts",
    shortcutNewFile: "New File",
    shortcutOpenFile: "Open File",
    shortcutSave: "Save",
    shortcutCloseTab: "Close Tab",
    shortcutFind: "Find",
    shortcutZoomIn: "Zoom In",
    shortcutZoomOut: "Zoom Out",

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

    // Syntax highlighting menu
    syntaxHighlight: "Syntax",
    langPlainText: "Plain Text",
    langJavaScript: "JavaScript",
    langTypeScript: "TypeScript",
    langPython: "Python",
    langRust: "Rust",
    langHtml: "HTML",
    langCss: "CSS",
    langJson: "JSON",
    langMarkdown: "Markdown",
    langXml: "XML",
    langSql: "SQL",
    langJava: "Java",
    langCpp: "C/C++",
    langPhp: "PHP",
    langYaml: "YAML",
    langVue: "Vue",
    langJsx: "JSX",
    langTsx: "TSX",

    // Error messages
    openError: "Failed to open file",
    saveError: "Failed to save file",

    // Search panel
    searchFind: "Find",
    searchReplace: "Replace",
    searchReplaceAll: "Replace all",
    searchNext: "next",
    searchPrevious: "previous",
    searchClose: "close",
    searchMatchCase: "match case",
    searchRegexp: "regexp",
    searchByWord: "by word",
    searchReplaceButton: "replace",
    togglePreview: "Preview",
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
