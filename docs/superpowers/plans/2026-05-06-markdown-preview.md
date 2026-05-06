# Markdown Preview 侧边栏 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Notepad-rs 中为 Markdown 文件添加左右分栏实时预览功能，通过一个按钮切换编辑/预览模式。

**Architecture:** 前端使用 `marked` 解析 Markdown 为 HTML，`DOMPurify` 做安全净化，Vue 3 `v-html` 渲染预览。状态由 `editor.ts` store 统一管理，`App.vue` 根据 `previewMode` 切换 flex 布局。

**Tech Stack:** Vue 3, TypeScript, marked, DOMPurify, CodeMirror 6, Tauri

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `package.json` | Modify | 新增 `marked`、`dompurify`、`@types/dompurify` 依赖 |
| `src/stores/editor.ts` | Modify | 新增 `previewMode` 状态、持久化、切换方法 |
| `src/i18n/index.ts` | Modify | 新增 `togglePreview` 中英文文案 |
| `src/components/MarkdownPreview.vue` | Create | Markdown 解析、安全净化、主题适配样式 |
| `src/components/TabBar.vue` | Modify | 右侧新增预览切换按钮（仅 Markdown 文件显示） |
| `src/App.vue` | Modify | 根据 `previewMode` 切换 editor-area 布局，传递 content prop |

---

### Task 1: 安装依赖

**Files:**
- Modify: `package.json`

- [ ] **Step 1: 安装 marked 和 dompurify**

```bash
cd /Users/aixiang/code/rust/Notepad-rs
npm install marked dompurify
npm install -D @types/dompurify
```

- [ ] **Step 2: 验证安装成功**

Run: `cat package.json | grep -A2 '"marked"'`
Expected: 输出包含 marked 和 dompurify 版本号

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "deps: add marked and dompurify for markdown preview

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 2: 扩展 Editor Store 添加 previewMode 状态

**Files:**
- Modify: `src/stores/editor.ts`

- [ ] **Step 1: 在 EditorState 接口中添加 previewMode**

在 `interface EditorState` 的 `editAction: EditAction;` 下方新增一行：

```typescript
  previewMode: boolean;
```

- [ ] **Step 2: 添加初始值读取函数**

在 `getInitialLocale` 函数下方新增：

```typescript
const getInitialPreviewMode = (): boolean => {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("notepad-preview-mode");
    return saved === "true";
  }
  return false;
};
```

- [ ] **Step 3: 在 state 对象中加入 previewMode**

在 `editAction: null,` 下方新增一行：

```typescript
  previewMode: getInitialPreviewMode(),
```

- [ ] **Step 4: 添加 togglePreviewMode 方法**

在 `triggerEditAction` 方法之后、`return {` 之前添加：

```typescript
  const togglePreviewMode = () => {
    state.previewMode = !state.previewMode;
    if (typeof window !== "undefined") {
      localStorage.setItem("notepad-preview-mode", String(state.previewMode));
    }
  };
```

- [ ] **Step 5: 在返回对象中暴露 togglePreviewMode**

在 `return {` 块的末尾，`uniqueUntitledName,` 上方添加：

```typescript
    togglePreviewMode,
```

- [ ] **Step 6: Commit**

```bash
git add src/stores/editor.ts
git commit -m "feat(store): add previewMode state with localStorage persistence

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 3: 扩展 i18n 添加预览按钮文案

**Files:**
- Modify: `src/i18n/index.ts`

- [ ] **Step 1: 在 Messages 接口中添加 togglePreview**

在 `searchReplaceButton: string;` 下方新增：

```typescript
  togglePreview: string;
```

- [ ] **Step 2: 在中文消息中添加文案**

在 `searchReplaceButton: "替换",` 下方新增：

```typescript
    togglePreview: "预览",
```

- [ ] **Step 3: 在英文消息中添加文案**

在 `searchReplaceButton: "replace",` 下方新增：

```typescript
    togglePreview: "Preview",
```

- [ ] **Step 4: Commit**

```bash
git add src/i18n/index.ts
git commit -m "feat(i18n): add togglePreview label for markdown preview

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 4: 创建 MarkdownPreview 组件

**Files:**
- Create: `src/components/MarkdownPreview.vue`

- [ ] **Step 1: 编写组件代码**

```vue
<script setup lang="ts">
import { computed, watch, ref } from "vue";
import { marked } from "marked";
import DOMPurify from "dompurify";

const props = defineProps<{ content: string }>();
const htmlContent = ref("");

const renderMarkdown = (text: string) => {
  const rawHtml = marked.parse(text, { async: false }) as string;
  return DOMPurify.sanitize(rawHtml);
};

htmlContent.value = renderMarkdown(props.content);

watch(
  () => props.content,
  (newContent) => {
    htmlContent.value = renderMarkdown(newContent);
  },
  { immediate: true }
);
</script>

<template>
  <div class="markdown-preview">
    <div class="markdown-preview-content" v-html="htmlContent" />
  </div>
</template>

<style scoped>
.markdown-preview {
  height: 100%;
  width: 100%;
  overflow: auto;
  background: var(--bg-primary);
  padding: 16px 24px;
}

.markdown-preview-content {
  max-width: 100%;
  color: var(--text-primary);
  font-family: var(--font-ui);
  font-size: 14px;
  line-height: 1.6;
}
</style>

<style>
/* Markdown 元素样式 — 非 scoped，作用于 v-html 内容 */
.markdown-preview-content h1,
.markdown-preview-content h2,
.markdown-preview-content h3,
.markdown-preview-content h4,
.markdown-preview-content h5,
.markdown-preview-content h6 {
  color: var(--text-primary);
  font-weight: 600;
  margin-top: 20px;
  margin-bottom: 12px;
  line-height: 1.4;
}

.markdown-preview-content h1 { font-size: 24px; border-bottom: 1px solid var(--border-color); padding-bottom: 8px; }
.markdown-preview-content h2 { font-size: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 6px; }
.markdown-preview-content h3 { font-size: 17px; }
.markdown-preview-content h4 { font-size: 15px; }
.markdown-preview-content h5 { font-size: 14px; }
.markdown-preview-content h6 { font-size: 13px; color: var(--text-muted); }

.markdown-preview-content p {
  margin-bottom: 12px;
  color: var(--text-primary);
}

.markdown-preview-content a {
  color: var(--accent-blue);
  text-decoration: none;
}

.markdown-preview-content a:hover {
  text-decoration: underline;
}

.markdown-preview-content ul,
.markdown-preview-content ol {
  margin-bottom: 12px;
  padding-left: 24px;
}

.markdown-preview-content li {
  margin-bottom: 4px;
}

.markdown-preview-content blockquote {
  border-left: 3px solid var(--accent-blue);
  padding-left: 12px;
  margin: 12px 0;
  color: var(--text-secondary);
  background: var(--bg-secondary);
  border-radius: 0 4px 4px 0;
  padding: 8px 12px;
}

.markdown-preview-content code {
  background: var(--bg-secondary);
  color: var(--accent-orange);
  padding: 2px 6px;
  border-radius: 4px;
  font-family: var(--font-mono);
  font-size: 13px;
}

.markdown-preview-content pre {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 12px 16px;
  overflow-x: auto;
  margin: 12px 0;
}

.markdown-preview-content pre code {
  background: transparent;
  color: var(--text-primary);
  padding: 0;
  font-size: 13px;
  line-height: 1.5;
}

.markdown-preview-content table {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0;
}

.markdown-preview-content th,
.markdown-preview-content td {
  border: 1px solid var(--border-color);
  padding: 8px 12px;
  text-align: left;
}

.markdown-preview-content th {
  background: var(--bg-secondary);
  font-weight: 600;
  color: var(--text-primary);
}

.markdown-preview-content td {
  color: var(--text-primary);
}

.markdown-preview-content tr:nth-child(even) {
  background: var(--bg-secondary);
}

.markdown-preview-content img {
  max-width: 100%;
  border-radius: 4px;
  margin: 8px 0;
}

.markdown-preview-content hr {
  border: none;
  border-top: 1px solid var(--border-color);
  margin: 16px 0;
}

.markdown-preview-content strong {
  font-weight: 600;
  color: var(--text-primary);
}

.markdown-preview-content em {
  font-style: italic;
  color: var(--text-secondary);
}

.markdown-preview-content del {
  color: var(--text-muted);
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/MarkdownPreview.vue
git commit -m "feat: add MarkdownPreview component with theme-aware styles

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 5: 在 TabBar 添加预览切换按钮

**Files:**
- Modify: `src/components/TabBar.vue`

- [ ] **Step 1: 引入 useI18n**

在 `<script setup>` 顶部，现有 import 下方添加：

```typescript
import { useI18n } from "../i18n";
```

并在 `const store = useEditorStore();` 下方添加：

```typescript
const { t } = useI18n();
```

- [ ] **Step 2: 计算当前是否为 Markdown 文件**

在 `handleDoubleClick` 函数之后添加：

```typescript
const isMarkdown = computed(() => store.activeTab.value?.language === "markdown");
```

并在 `<script setup>` 顶部把 `computed` 加入 import：

```typescript
import { computed } from "vue";
```

- [ ] **Step 3: 在模板中添加预览按钮**

在 `</div>`（tab-bar 的结束标签）之前、现有 `new-tab-btn` 之后添加预览按钮：

```html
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
```

- [ ] **Step 4: 添加预览按钮样式**

在 `<style scoped>` 末尾添加：

```css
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
```

- [ ] **Step 5: Commit**

```bash
git add src/components/TabBar.vue
git commit -m "feat(tabbar): add markdown preview toggle button

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 6: 在 App.vue 集成预览布局

**Files:**
- Modify: `src/App.vue`

- [ ] **Step 1: 引入 MarkdownPreview 组件**

在 `<script setup>` 的 import 区域，现有组件 import 下方添加：

```typescript
import MarkdownPreview from "./components/MarkdownPreview.vue";
```

- [ ] **Step 2: 修改 editor-area 模板**

把现有的：

```html
    <main class="editor-area">
      <Editor
        v-if="store.activeTab.value"
        :key="store.activeTab.value.id"
        :tab="store.activeTab.value"
        @cursor-change="updateCursor"
      />
      <WelcomeScreen v-else />
    </main>
```

替换为：

```html
    <main class="editor-area" :class="{ 'preview-active': store.state.previewMode }">
      <Editor
        v-if="store.activeTab.value"
        :key="store.activeTab.value.id"
        :tab="store.activeTab.value"
        @cursor-change="updateCursor"
      />
      <WelcomeScreen v-else />
      <MarkdownPreview
        v-if="store.activeTab.value && store.state.previewMode"
        :content="store.activeTab.value.content"
      />
    </main>
```

- [ ] **Step 3: 添加 preview-active 样式**

在 `<style scoped>` 末尾添加：

```css
.editor-area.preview-active {
  display: flex;
  flex-direction: row;
}

.editor-area.preview-active > * {
  flex: 1;
  min-width: 0;
}

.editor-area.preview-active .editor-container,
.editor-area.preview-active .markdown-preview {
  width: 50%;
}
```

- [ ] **Step 4: Commit**

```bash
git add src/App.vue
git commit -m "feat(app): integrate markdown preview side-by-side layout

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 7: 构建验证

**Files:**
- None (verification only)

- [ ] **Step 1: 运行 TypeScript 类型检查**

```bash
cd /Users/aixiang/code/rust/Notepad-rs
npm run build
```

Expected: `vue-tsc --noEmit && vite build` 成功，无类型错误。

- [ ] **Step 2: 如果构建失败，修复类型错误后重新运行**

常见错误：
- `marked.parse` 返回类型为 `string | Promise<string>`，需要用 `as string` 或 `await`（已在组件代码中使用 `{ async: false }` 和 `as string`）
- `DOMPurify` 默认导入类型问题，确保 `@types/dompurify` 已安装

- [ ] **Step 3: Commit（如有修复）**

```bash
git add -A
git commit -m "fix: resolve build type errors for markdown preview

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

## Spec Coverage Check

| Spec 要求 | 对应 Task |
|-----------|----------|
| `previewMode` 状态 + localStorage 持久化 | Task 2 |
| TabBar 预览按钮，仅在 Markdown 显示 | Task 5 |
| App.vue 左右分栏布局切换 | Task 6 |
| MarkdownPreview 组件：marked + DOMPurify | Task 4 |
| 实时同步 content | Task 4 (watch) + Task 6 (prop 传递) |
| 5 主题 CSS 变量适配 | Task 4 (样式使用 var()) |
| 依赖变更 | Task 1 |

无遗漏。

## Placeholder Scan

- 无 TBD / TODO / "implement later"
- 无 "Add appropriate error handling" 等模糊描述
- 每个代码修改都包含完整代码片段
- 无 "Similar to Task N"

## Type Consistency Check

- `togglePreviewMode` 在 Task 2 定义，在 Task 5 调用 —— 名称一致
- `previewMode` 在 Task 2 加入 `EditorState`，在 Task 5/6 读取 —— 名称一致
- `MarkdownPreview` 的 `content` prop 为 `string`，在 Task 6 传递 `store.activeTab.value.content` —— 类型一致
