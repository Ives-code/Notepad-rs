<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch, shallowRef, computed } from "vue";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, dropCursor, rectangularSelection, crosshairCursor, highlightActiveLine } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo } from "@codemirror/commands";
import { indentOnInput, syntaxHighlighting, defaultHighlightStyle, bracketMatching, foldGutter, foldKeymap, foldAll, unfoldAll, foldCode, unfoldCode, codeFolding, ensureSyntaxTree } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap, completionKeymap, autocompletion } from "@codemirror/autocomplete";
import { searchKeymap, highlightSelectionMatches, openSearchPanel, search } from "@codemirror/search";
import { lintKeymap } from "@codemirror/lint";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { xml } from "@codemirror/lang-xml";
import { sql } from "@codemirror/lang-sql";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { php } from "@codemirror/lang-php";
import { yaml } from "@codemirror/lang-yaml";
import { vim } from "@replit/codemirror-vim";
import { useEditorStore, type Tab, type Theme } from "../stores/editor";
import { useI18n } from "../i18n";
import { message } from "@tauri-apps/plugin-dialog";

const props = defineProps<{ tab: Tab }>();
const emit = defineEmits<{ (e: "cursor-change", line: number, column: number): void }>();
const store = useEditorStore();
const { t } = useI18n();
const editorContainer = ref<HTMLElement | null>(null);
const view = shallowRef<EditorView | null>(null);

// 右键菜单状态
const contextMenu = ref({
  visible: false,
  x: 0,
  y: 0,
});

// 手动开启的 JSON 模式
const jsonModeEnabled = ref(false);

// 是否是 JSON 文件（原生 JSON 或手动开启）
const isJsonFile = computed(() => props.tab.language === "json" || props.tab.name.endsWith(".json") || jsonModeEnabled.value);

// 是否显示"作为 JSON 处理"按钮（非原生 JSON 文件且未开启 JSON 模式）
const showEnableJsonMode = computed(() => !props.tab.name.endsWith(".json") && props.tab.language !== "json" && !jsonModeEnabled.value);

// 关闭右键菜单
const closeContextMenu = () => {
  contextMenu.value.visible = false;
};

// 显示右键菜单
const showContextMenu = (e: MouseEvent) => {
  e.preventDefault();
  contextMenu.value = {
    visible: true,
    x: e.clientX,
    y: e.clientY,
  };
};

// 剪切
const handleCut = async () => {
  closeContextMenu();
  if (view.value) {
    const selection = view.value.state.sliceDoc(
      view.value.state.selection.main.from,
      view.value.state.selection.main.to
    );
    if (selection) {
      await navigator.clipboard.writeText(selection);
      view.value.dispatch({
        changes: {
          from: view.value.state.selection.main.from,
          to: view.value.state.selection.main.to,
          insert: "",
        },
      });
    }
  }
};

// 复制
const handleCopy = async () => {
  closeContextMenu();
  if (view.value) {
    const selection = view.value.state.sliceDoc(
      view.value.state.selection.main.from,
      view.value.state.selection.main.to
    );
    if (selection) {
      await navigator.clipboard.writeText(selection);
    }
  }
};

// 粘贴
const handlePaste = async () => {
  closeContextMenu();
  if (view.value) {
    const text = await navigator.clipboard.readText();
    view.value.dispatch({
      changes: {
        from: view.value.state.selection.main.from,
        to: view.value.state.selection.main.to,
        insert: text,
      },
    });
  }
};

// 全选
const handleSelectAll = () => {
  closeContextMenu();
  if (view.value) {
    view.value.dispatch({
      selection: { anchor: 0, head: view.value.state.doc.length },
    });
  }
};

// 撤销
const handleUndo = () => {
  if (view.value) {
    undo(view.value);
    view.value.focus();
  }
};

// 重做
const handleRedo = () => {
  if (view.value) {
    redo(view.value);
    view.value.focus();
  }
};

// 查找
const handleFind = () => {
  if (view.value) {
    openSearchPanel(view.value);
  }
};

// 替换
const handleReplace = () => {
  if (view.value) {
    // 先打开搜索面板
    openSearchPanel(view.value);
    // 确保替换字段展开
    // 使用 requestAnimationFrame 确保在 DOM 更新后执行
    requestAnimationFrame(() => {
      // 查找搜索面板中的替换按钮
      const searchPanel = view.value?.dom.querySelector('.cm-panel.cm-search');
      if (searchPanel) {
        const replaceButton = searchPanel.querySelector('.cm-button[name="replace"]') as HTMLButtonElement;
        // 如果找到按钮且替换字段未展开,则点击展开
        if (replaceButton && replaceButton.getAttribute('aria-expanded') === 'false') {
          replaceButton.click();
        }
      }
    });
  }
};

// JSON 验证
const validateJson = (content: string): { valid: boolean; error?: string; line?: number; column?: number } => {
  try {
    JSON.parse(content);
    return { valid: true };
  } catch (e) {
    const error = e as SyntaxError;
    const match = error.message.match(/at position (\d+)/);
    if (match && view.value) {
      const pos = parseInt(match[1]);
      const line = view.value.state.doc.lineAt(pos);
      return {
        valid: false,
        error: error.message,
        line: line.number,
        column: pos - line.from + 1,
      };
    }
    return { valid: false, error: error.message };
  }
};

// 格式化 JSON
const handleJsonFormat = async () => {
  closeContextMenu();
  if (!view.value) return;
  
  const content = view.value.state.doc.toString();
  const result = validateJson(content);
  
  if (!result.valid) {
    const errorMsg = result.line
      ? `${t.value.line} ${result.line}, ${t.value.column} ${result.column}\n${result.error}`
      : result.error || "";
    await message(errorMsg, { title: t.value.jsonInvalid, kind: "error" });
    return;
  }
  
  try {
    const formatted = JSON.stringify(JSON.parse(content), null, 2);
    view.value.dispatch({
      changes: { from: 0, to: view.value.state.doc.length, insert: formatted },
    });
  } catch (e) {
    await message((e as Error).message, { title: t.value.jsonError, kind: "error" });
  }
};

// 压缩 JSON
const handleJsonMinify = async () => {
  closeContextMenu();
  if (!view.value) return;
  
  const content = view.value.state.doc.toString();
  const result = validateJson(content);
  
  if (!result.valid) {
    const errorMsg = result.line
      ? `${t.value.line} ${result.line}, ${t.value.column} ${result.column}\n${result.error}`
      : result.error || "";
    await message(errorMsg, { title: t.value.jsonInvalid, kind: "error" });
    return;
  }
  
  try {
    const minified = JSON.stringify(JSON.parse(content));
    view.value.dispatch({
      changes: { from: 0, to: view.value.state.doc.length, insert: minified },
    });
  } catch (e) {
    await message((e as Error).message, { title: t.value.jsonError, kind: "error" });
  }
};

// 验证 JSON
const handleJsonValidate = async () => {
  closeContextMenu();
  console.log("handleJsonValidate called, view.value:", !!view.value);
  if (!view.value) {
    console.log("No view, returning");
    return;
  }
  
  const content = view.value.state.doc.toString();
  console.log("Content length:", content.length);
  const result = validateJson(content);
  console.log("Validation result:", result);
  
  if (result.valid) {
    console.log("JSON is valid, showing message");
    await message(t.value.jsonValid, { title: "JSON", kind: "info" });
  } else {
    const errorMsg = result.line
      ? `${t.value.line} ${result.line}, ${t.value.column} ${result.column}\n${result.error}`
      : result.error || "";
    console.log("JSON is invalid, showing error:", errorMsg);
    await message(errorMsg, { title: t.value.jsonInvalid, kind: "error" });
    
    // 跳转到错误位置
    if (result.line && view.value) {
      const line = view.value.state.doc.line(result.line);
      const pos = line.from + (result.column || 1) - 1;
      view.value.dispatch({
        selection: { anchor: pos },
        scrollIntoView: true,
      });
      view.value.focus();
    }
  }
};

// 全部折叠
const handleFoldAll = () => {
  closeContextMenu();
  if (view.value) {
    // 确保语法树完全解析后再折叠
    ensureSyntaxTree(view.value.state, view.value.state.doc.length, 5000);
    foldAll(view.value);
  }
};

// 全部展开
const handleUnfoldAll = () => {
  closeContextMenu();
  if (view.value) {
    unfoldAll(view.value);
  }
};

// 折叠当前
const handleFoldCurrent = () => {
  closeContextMenu();
  if (view.value) {
    // 确保语法树完全解析后再折叠
    ensureSyntaxTree(view.value.state, view.value.state.doc.length, 5000);
    foldCode(view.value);
  }
};

// 展开当前
const handleUnfoldCurrent = () => {
  closeContextMenu();
  if (view.value) {
    unfoldCode(view.value);
  }
};

// 作为 JSON 处理
const handleEnableJsonMode = async () => {
  closeContextMenu();
  if (!view.value) return;
  
  const content = view.value.state.doc.toString();
  const result = validateJson(content);
  
  if (!result.valid) {
    const errorMsg = result.line
      ? `${t.value.line} ${result.line}, ${t.value.column} ${result.column}\n${result.error}`
      : result.error || "";
    await message(errorMsg, { title: t.value.jsonInvalid, kind: "error" });
    return;
  }
  
  // 开启 JSON 模式，重新创建编辑器状态以应用 JSON 语法高亮
  jsonModeEnabled.value = true;
  const currentContent = view.value.state.doc.toString();
  view.value.setState(createEditorState(currentContent, "json"));
};

// 关闭 JSON 模式
const handleDisableJsonMode = () => {
  closeContextMenu();
  if (!view.value) return;
  
  jsonModeEnabled.value = false;
  const currentContent = view.value.state.doc.toString();
  view.value.setState(createEditorState(currentContent, props.tab.language));
};

// Tokyo Night 主题 (深色)
const tokyoNightTheme = EditorView.theme({
  "&": { color: "#c0caf5", backgroundColor: "#1a1b26", fontSize: "var(--editor-font-size)", fontFamily: "var(--font-mono)" },
  ".cm-content": { caretColor: "#c0caf5", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#c0caf5", borderLeftWidth: "2px" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "rgba(122, 162, 247, 0.3)" },
  ".cm-panels": { backgroundColor: "#16161e", color: "#c0caf5" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid #292e42" },
  ".cm-panels.cm-panels-bottom": { borderTop: "1px solid #292e42" },
  ".cm-searchMatch": { backgroundColor: "rgba(224, 175, 104, 0.3)", outline: "1px solid rgba(224, 175, 104, 0.5)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "rgba(122, 162, 247, 0.4)" },
  ".cm-activeLine": { backgroundColor: "rgba(41, 46, 66, 0.5)" },
  ".cm-selectionMatch": { backgroundColor: "rgba(122, 162, 247, 0.2)" },
  "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": { backgroundColor: "rgba(122, 162, 247, 0.3)", outline: "1px solid rgba(122, 162, 247, 0.5)" },
  ".cm-gutters": { backgroundColor: "#1a1b26", color: "#565f89", border: "none", paddingRight: "8px" },
  ".cm-activeLineGutter": { backgroundColor: "rgba(41, 46, 66, 0.5)", color: "#c0caf5" },
  ".cm-foldPlaceholder": { backgroundColor: "#292e42", color: "#7aa2f7", border: "none" },
  ".cm-tooltip": { border: "1px solid #292e42", backgroundColor: "#1f2335", color: "#c0caf5" },
  ".cm-tooltip-autocomplete": { "& > ul > li[aria-selected]": { backgroundColor: "#292e42", color: "#c0caf5" } },
}, { dark: true });

// Dracula 主题 (深色)
const draculaTheme = EditorView.theme({
  "&": { color: "#f8f8f2", backgroundColor: "#282a36", fontSize: "var(--editor-font-size)", fontFamily: "var(--font-mono)" },
  ".cm-content": { caretColor: "#f8f8f2", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#f8f8f2", borderLeftWidth: "2px" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "rgba(68, 71, 90, 0.7)" },
  ".cm-panels": { backgroundColor: "#21222c", color: "#f8f8f2" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid #44475a" },
  ".cm-panels.cm-panels-bottom": { borderTop: "1px solid #44475a" },
  ".cm-searchMatch": { backgroundColor: "rgba(241, 250, 140, 0.3)", outline: "1px solid rgba(241, 250, 140, 0.5)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "rgba(189, 147, 249, 0.4)" },
  ".cm-activeLine": { backgroundColor: "rgba(68, 71, 90, 0.5)" },
  ".cm-selectionMatch": { backgroundColor: "rgba(189, 147, 249, 0.2)" },
  "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": { backgroundColor: "rgba(189, 147, 249, 0.3)", outline: "1px solid rgba(189, 147, 249, 0.5)" },
  ".cm-gutters": { backgroundColor: "#282a36", color: "#6272a4", border: "none", paddingRight: "8px" },
  ".cm-activeLineGutter": { backgroundColor: "rgba(68, 71, 90, 0.5)", color: "#f8f8f2" },
  ".cm-foldPlaceholder": { backgroundColor: "#44475a", color: "#bd93f9", border: "none" },
  ".cm-tooltip": { border: "1px solid #44475a", backgroundColor: "#343746", color: "#f8f8f2" },
  ".cm-tooltip-autocomplete": { "& > ul > li[aria-selected]": { backgroundColor: "#44475a", color: "#f8f8f2" } },
}, { dark: true });

// One Dark 主题 (深色)
const oneDarkTheme = EditorView.theme({
  "&": { color: "#abb2bf", backgroundColor: "#282c34", fontSize: "var(--editor-font-size)", fontFamily: "var(--font-mono)" },
  ".cm-content": { caretColor: "#528bff", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#528bff", borderLeftWidth: "2px" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "rgba(62, 68, 81, 0.7)" },
  ".cm-panels": { backgroundColor: "#21252b", color: "#abb2bf" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid #3e4451" },
  ".cm-panels.cm-panels-bottom": { borderTop: "1px solid #3e4451" },
  ".cm-searchMatch": { backgroundColor: "rgba(229, 192, 123, 0.3)", outline: "1px solid rgba(229, 192, 123, 0.5)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "rgba(97, 175, 239, 0.4)" },
  ".cm-activeLine": { backgroundColor: "rgba(44, 49, 58, 0.5)" },
  ".cm-selectionMatch": { backgroundColor: "rgba(97, 175, 239, 0.2)" },
  "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": { backgroundColor: "rgba(97, 175, 239, 0.3)", outline: "1px solid rgba(97, 175, 239, 0.5)" },
  ".cm-gutters": { backgroundColor: "#282c34", color: "#5c6370", border: "none", paddingRight: "8px" },
  ".cm-activeLineGutter": { backgroundColor: "rgba(44, 49, 58, 0.5)", color: "#abb2bf" },
  ".cm-foldPlaceholder": { backgroundColor: "#3e4451", color: "#61afef", border: "none" },
  ".cm-tooltip": { border: "1px solid #3e4451", backgroundColor: "#2c313a", color: "#abb2bf" },
  ".cm-tooltip-autocomplete": { "& > ul > li[aria-selected]": { backgroundColor: "#3e4451", color: "#abb2bf" } },
}, { dark: true });

// GitHub Light 主题 (浅色)
const githubLightTheme = EditorView.theme({
  "&": { color: "#24292f", backgroundColor: "#ffffff", fontSize: "var(--editor-font-size)", fontFamily: "var(--font-mono)" },
  ".cm-content": { caretColor: "#24292f", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#24292f", borderLeftWidth: "2px" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "rgba(9, 105, 218, 0.15)" },
  ".cm-panels": { backgroundColor: "#f6f8fa", color: "#24292f" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid #d0d7de" },
  ".cm-panels.cm-panels-bottom": { borderTop: "1px solid #d0d7de" },
  ".cm-searchMatch": { backgroundColor: "rgba(154, 103, 0, 0.2)", outline: "1px solid rgba(154, 103, 0, 0.4)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "rgba(9, 105, 218, 0.3)" },
  ".cm-activeLine": { backgroundColor: "rgba(234, 238, 242, 0.7)" },
  ".cm-selectionMatch": { backgroundColor: "rgba(9, 105, 218, 0.15)" },
  "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": { backgroundColor: "rgba(9, 105, 218, 0.2)", outline: "1px solid rgba(9, 105, 218, 0.4)" },
  ".cm-gutters": { backgroundColor: "#ffffff", color: "#8c959f", border: "none", paddingRight: "8px" },
  ".cm-activeLineGutter": { backgroundColor: "rgba(234, 238, 242, 0.7)", color: "#24292f" },
  ".cm-foldPlaceholder": { backgroundColor: "#f0f2f5", color: "#0969da", border: "none" },
  ".cm-tooltip": { border: "1px solid #d0d7de", backgroundColor: "#f6f8fa", color: "#24292f" },
  ".cm-tooltip-autocomplete": { "& > ul > li[aria-selected]": { backgroundColor: "#e8eaed", color: "#24292f" } },
}, { dark: false });

// Solarized Light 主题 (浅色)
const solarizedLightTheme = EditorView.theme({
  "&": { color: "#657b83", backgroundColor: "#fdf6e3", fontSize: "var(--editor-font-size)", fontFamily: "var(--font-mono)" },
  ".cm-content": { caretColor: "#657b83", padding: "8px 0" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#657b83", borderLeftWidth: "2px" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: "rgba(38, 139, 210, 0.15)" },
  ".cm-panels": { backgroundColor: "#eee8d5", color: "#657b83" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid #d0c9b6" },
  ".cm-panels.cm-panels-bottom": { borderTop: "1px solid #d0c9b6" },
  ".cm-searchMatch": { backgroundColor: "rgba(181, 137, 0, 0.2)", outline: "1px solid rgba(181, 137, 0, 0.4)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "rgba(38, 139, 210, 0.3)" },
  ".cm-activeLine": { backgroundColor: "rgba(238, 232, 213, 0.7)" },
  ".cm-selectionMatch": { backgroundColor: "rgba(38, 139, 210, 0.15)" },
  "&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": { backgroundColor: "rgba(38, 139, 210, 0.2)", outline: "1px solid rgba(38, 139, 210, 0.4)" },
  ".cm-gutters": { backgroundColor: "#fdf6e3", color: "#93a1a1", border: "none", paddingRight: "8px" },
  ".cm-activeLineGutter": { backgroundColor: "rgba(238, 232, 213, 0.7)", color: "#657b83" },
  ".cm-foldPlaceholder": { backgroundColor: "#eee8d5", color: "#268bd2", border: "none" },
  ".cm-tooltip": { border: "1px solid #d0c9b6", backgroundColor: "#eee8d5", color: "#657b83" },
  ".cm-tooltip-autocomplete": { "& > ul > li[aria-selected]": { backgroundColor: "#ddd6c3", color: "#657b83" } },
}, { dark: false });

// 根据主题名获取对应的 CodeMirror 主题
const getThemeExtension = (theme: Theme) => {
  switch (theme) {
    case "tokyo-night": return tokyoNightTheme;
    case "dracula": return draculaTheme;
    case "one-dark": return oneDarkTheme;
    case "github-light": return githubLightTheme;
    case "solarized-light": return solarizedLightTheme;
    default: return tokyoNightTheme;
  }
};

const defaultHighlight = syntaxHighlighting(defaultHighlightStyle);

const getLanguageExtension = (language: string) => {
  switch (language) {
    case "javascript": case "jsx": return javascript({ jsx: true });
    case "typescript": case "tsx": return javascript({ jsx: true, typescript: true });
    case "python": return python();
    case "rust": return rust();
    case "html": case "vue": return html();
    case "css": case "scss": case "less": return css();
    case "json": return json();
    case "markdown": return markdown();
    case "xml": return xml();
    case "sql": return sql();
    case "java": return java();
    case "c": case "cpp": return cpp();
    case "php": return php();
    case "yaml": return yaml();
    default: return [];
  }
};

// 获取 CodeMirror 搜索面板的多语言短语
const getSearchPhrases = (): { [key: string]: string } => {
  if (store.state.locale === "zh") {
    return {
      "Find": t.value.searchFind,
      "Replace": t.value.searchReplace,
      "next": t.value.searchNext,
      "previous": t.value.searchPrevious,
      "all": t.value.searchReplaceAll,
      "match case": t.value.searchMatchCase,
      "by word": t.value.searchByWord,
      "replace": t.value.searchReplaceButton,
      "replace all": t.value.searchReplaceAll,
      "close": t.value.searchClose,
      "regexp": t.value.searchRegexp,
    };
  }
  // 英文使用默认值，不需要翻译
  return {};
};

const createEditorState = (content: string, language: string) => {
  const extensions = [
    store.state.showLineNumbers ? lineNumbers() : [],
    highlightActiveLineGutter(), highlightSpecialChars(), history(), 
    codeFolding(), foldGutter(), // 添加 codeFolding() 启用折叠功能
    drawSelection(), dropCursor(),
    EditorState.allowMultipleSelections.of(true), indentOnInput(), defaultHighlight, bracketMatching(),
    closeBrackets(), autocompletion(), rectangularSelection(), crosshairCursor(), highlightActiveLine(), highlightSelectionMatches(),
    search(), // 添加搜索扩展
    EditorState.phrases.of(getSearchPhrases()), // 添加多语言支持
    keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...foldKeymap, ...completionKeymap, ...lintKeymap, indentWithTab]),
    getThemeExtension(store.state.theme), getLanguageExtension(language),
    store.state.wordWrap ? EditorView.lineWrapping : [],
    store.state.vimMode ? vim() : [],
    EditorView.updateListener.of((update) => {
      if (update.docChanged) { store.updateTabContent(props.tab.id, update.state.doc.toString()); }
      if (update.selectionSet) {
        const pos = update.state.selection.main.head;
        const line = update.state.doc.lineAt(pos);
        const column = pos - line.from + 1;
        emit("cursor-change", line.number, column);
        // 更新 tab 的光标位置（用于临时文件持久化）
        store.updateTabCursor(props.tab.id, line.number, column);
      }
    }),
  ].flat();
  return EditorState.create({ doc: content, extensions });
};

onMounted(() => {
  if (editorContainer.value) {
    view.value = new EditorView({ state: createEditorState(props.tab.content, props.tab.language), parent: editorContainer.value });
    
    // 恢复光标位置
    if (props.tab.isTempFile && (props.tab.cursorLine > 1 || props.tab.cursorColumn > 1)) {
      const line = view.value.state.doc.line(Math.min(props.tab.cursorLine, view.value.state.doc.lines));
      const pos = Math.min(line.from + props.tab.cursorColumn - 1, line.to);
      view.value.dispatch({
        selection: { anchor: pos },
        scrollIntoView: true,
      });
      emit("cursor-change", props.tab.cursorLine, props.tab.cursorColumn);
    } else {
      emit("cursor-change", 1, 1);
    }
    
    // 添加右键菜单事件
    editorContainer.value.addEventListener("contextmenu", showContextMenu);
    
    // 监听滚动事件
    const scrollDom = view.value.scrollDOM;
    const handleScroll = () => {
      if (scrollDom && props.tab.isTempFile) {
        store.updateTabScroll(props.tab.id, scrollDom.scrollTop);
      }
    };
    scrollDom.addEventListener("scroll", handleScroll);
    
    // 恢复滚动位置
    if (props.tab.isTempFile && props.tab.scrollTop > 0) {
      setTimeout(() => {
        if (scrollDom) {
          scrollDom.scrollTop = props.tab.scrollTop;
        }
      }, 100);
    }
  }
  
  // 点击其他地方关闭右键菜单
  document.addEventListener("click", closeContextMenu);
});

onUnmounted(() => {
  view.value?.destroy();
  document.removeEventListener("click", closeContextMenu);
  if (editorContainer.value) {
    editorContainer.value.removeEventListener("contextmenu", showContextMenu);
  }
});

watch(() => [store.state.showLineNumbers, store.state.wordWrap, store.state.vimMode, store.state.theme, store.state.locale], () => {
  if (view.value) { view.value.setState(createEditorState(view.value.state.doc.toString(), props.tab.language)); }
});

// 监听语言变化，重新应用语法高亮
watch(() => props.tab.language, (newLanguage) => {
  if (view.value) {
    jsonModeEnabled.value = false; // 重置 JSON 模式
    view.value.setState(createEditorState(view.value.state.doc.toString(), newLanguage));
  }
});

watch(() => store.state.fontSize, (newSize) => {
  if (editorContainer.value) { editorContainer.value.style.setProperty("--editor-font-size", newSize + "px"); }
}, { immediate: true });

// 监听来自菜单栏的 JSON 操作
watch(() => store.state.jsonAction, (action) => {
  console.log("JSON action triggered:", action);
  if (!action) return;
  switch (action) {
    case "format":
      handleJsonFormat();
      break;
    case "minify":
      handleJsonMinify();
      break;
    case "validate":
      handleJsonValidate();
      break;
  }
});

// 监听来自菜单栏的编辑操作
watch(() => store.state.editAction, (action) => {
  if (!action) return;
  switch (action) {
    case "undo":
      handleUndo();
      break;
    case "redo":
      handleRedo();
      break;
    case "cut":
      handleCut();
      break;
    case "copy":
      handleCopy();
      break;
    case "paste":
      handlePaste();
      break;
    case "find":
      handleFind();
      break;
    case "replace":
      handleReplace();
      break;
  }
});
</script>

<template>
  <div ref="editorContainer" class="editor-container" :style="{ '--editor-font-size': store.state.fontSize + 'px' }">
    <!-- 右键菜单 -->
    <Teleport to="body">
      <div
        v-if="contextMenu.visible"
        class="context-menu"
        :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
        @click.stop
      >
        <div class="context-menu-item" @click="handleCut">{{ t.contextCut }}</div>
        <div class="context-menu-item" @click="handleCopy">{{ t.contextCopy }}</div>
        <div class="context-menu-item" @click="handlePaste">{{ t.contextPaste }}</div>
        <div class="context-menu-item" @click="handleSelectAll">{{ t.contextSelectAll }}</div>
        <div class="context-menu-separator"></div>
        <div class="context-menu-item" @click="handleFoldCurrent">{{ t.foldCurrent }}</div>
        <div class="context-menu-item" @click="handleUnfoldCurrent">{{ t.unfoldCurrent }}</div>
        <div class="context-menu-item" @click="handleFoldAll">{{ t.foldAll }}</div>
        <div class="context-menu-item" @click="handleUnfoldAll">{{ t.unfoldAll }}</div>
        <!-- 非 JSON 文件显示"作为 JSON 处理"按钮 -->
        <template v-if="showEnableJsonMode">
          <div class="context-menu-separator"></div>
          <div class="context-menu-item" @click="handleEnableJsonMode">{{ t.enableJsonMode }}</div>
        </template>
        <!-- JSON 文件或已开启 JSON 模式 -->
        <template v-if="isJsonFile">
          <div class="context-menu-separator"></div>
          <div class="context-menu-item" @click="handleJsonFormat">{{ t.jsonFormat }}</div>
          <div class="context-menu-item" @click="handleJsonMinify">{{ t.jsonMinify }}</div>
          <div class="context-menu-item" @click="handleJsonValidate">{{ t.jsonValidate }}</div>
          <!-- 手动开启的 JSON 模式可以关闭 -->
          <template v-if="jsonModeEnabled">
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" @click="handleDisableJsonMode">{{ t.disableJsonMode }}</div>
          </template>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.editor-container { height: 100%; width: 100%; overflow: hidden; }
.editor-container :deep(.cm-editor) { height: 100%; outline: none; }
.editor-container :deep(.cm-scroller) { overflow: auto; font-family: var(--font-mono); }
.editor-container :deep(.cm-line) { padding-left: 4px; }
</style>

<style>
/* 右键菜单样式（全局，因为使用了 Teleport） */
.context-menu {
  position: fixed;
  z-index: 10000;
  min-width: 160px;
  padding: 4px 0;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.context-menu-item {
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  color: var(--text-primary);
  transition: background-color 0.15s ease;
}

.context-menu-item:hover {
  background: var(--bg-hover);
}

.context-menu-separator {
  height: 1px;
  margin: 4px 8px;
  background: var(--border-color);
}
</style>
