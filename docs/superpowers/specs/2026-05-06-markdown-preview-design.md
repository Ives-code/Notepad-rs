# Markdown Preview 侧边栏设计

## 背景
Notepad-rs 是一个基于 Vue 3 + Tauri + CodeMirror 6 的桌面文本编辑器。用户希望在打开 Markdown 文件时，能够通过一个按钮切换到左右分栏预览模式：左侧编辑，右侧实时渲染 Markdown。

## 方案
采用 `marked` 作为 Markdown 解析器，不引入第三方 CSS 库，手写一套与编辑器现有 5 个主题（Tokyo Night、Dracula、One Dark、GitHub Light、Solarized Light）完全统一的 preview 样式。

- **marked**（~40KB）：最流行、轻量的 Markdown 解析器，支持 GFM（表格、任务列表、删除线等）。
- **自定义 CSS**：通过 CSS 变量读取当前主题配色，保证 preview 区域的颜色与编辑器无缝融合。

## 架构

### 1. 状态管理（`src/stores/editor.ts`）
- 在 `EditorState` 中新增 `previewMode: boolean`，默认 `false`。
- 提供 `togglePreviewMode()` 方法。
- 持久化到 `localStorage`（key: `notepad-preview-mode`），应用启动时恢复。

### 2. 入口按钮（`src/components/TabBar.vue`）
- 在 TabBar 的右侧增加一个「预览」图标按钮（使用 SVG）。
- 只在当前激活 tab 的 `language === "markdown"` 时显示；非 Markdown 文件按钮隐藏或禁用。
- 点击按钮调用 `store.togglePreviewMode()` 切换状态。

### 3. 布局切换（`src/App.vue`）
- `previewMode = false`：保持现有布局，`Editor` 独占 `editor-area`。
- `previewMode = true`：`editor-area` 变为左右 flex 分栏：
  - 左侧：`Editor`（`flex: 1`）
  - 右侧：`MarkdownPreview`（`flex: 1`）
  - 第一版不实现可拖拽调整宽度，固定 50/50 分栏。

### 4. 预览组件（`src/components/MarkdownPreview.vue`）
- **Props**：`content: string`（当前 tab 的文本内容）。
- **渲染逻辑**：
  - 使用 `marked.parse(content)` 将 Markdown 解析为 HTML。
  - 通过 `v-html` 将结果渲染到预览容器中。
  - 使用 `DOMPurify` 对 HTML 做安全净化（防止 XSS）。
- **样式**：
  - 容器使用 `overflow: auto` 支持滚动。
  - 通过 CSS 变量（`--text-primary`、`--bg-primary`、`--accent-blue` 等）给 h1-h6、p、ul/ol、blockquote、code、pre、table、a、img 等元素上色，适配当前主题。
  - `pre > code` 使用等宽字体，背景略深于主背景。
  - 图片最大宽度限制为 `100%`，防止溢出。

### 5. 实时同步
- `App.vue` 中把当前激活 tab 的 `content` 通过 prop 传给 `MarkdownPreview`。
- `MarkdownPreview` 内部用 `watch(() => props.content, ...)` 监听变化，实时重新渲染。
- 由于 `marked.parse()` 是同步操作，无需防抖即可保持流畅。

### 6. 主题适配
- `MarkdownPreview.vue` 的 `<style scoped>` 中定义各元素的配色，全部使用项目已有的 CSS 变量。
- 当用户切换主题时，body 的 `data-theme` 属性变化，CSS 变量随之更新，preview 区域自动跟随。

### 7. 快捷键（可选，第一版不实现）
- 后续可扩展 `Ctrl/Cmd + Shift + P` 切换预览模式。

## 依赖变更
- 新增 npm 依赖：`marked`、`dompurify`
- 新增 dev 依赖：`@types/dompurify`

## 文件变更清单
| 文件 | 变更类型 | 说明 |
|------|---------|------|
| `src/stores/editor.ts` | 修改 | 新增 `previewMode` 状态及相关方法 |
| `src/App.vue` | 修改 | 根据 `previewMode` 切换布局；引入 MarkdownPreview 组件 |
| `src/components/TabBar.vue` | 修改 | 新增预览切换按钮 |
| `src/components/MarkdownPreview.vue` | 新增 | Markdown 渲染与样式 |
| `package.json` | 修改 | 新增 `marked`、`dompurify`、`@types/dompurify` |
