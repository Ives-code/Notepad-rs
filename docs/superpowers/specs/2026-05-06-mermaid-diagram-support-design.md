# Mermaid 图表支持设计文档

## 背景

Notepad-rs 的 Markdown 预览功能基于 `marked` 渲染，但目前不支持 Mermaid 图表语法（如 `graph TD`、`sequenceDiagram`、`flowchart` 等）。用户希望在预览 Markdown 文件时，能够正确渲染这些图表。

## 目标

在 `MarkdownPreview.vue` 组件中增加对 Mermaid 图表的完整支持，包括：
- 识别并渲染 ` ```mermaid ` 代码块
- 与编辑器现有的亮/暗主题保持一致
- 单条图表语法错误不影响整体预览

## 方案

采用方案 A：直接引入 `mermaid` npm 包，在 `MarkdownPreview.vue` 中同步加载并渲染。

### 渲染流程

```
props.content
    ↓
marked.parse()           → 原始 HTML
    ↓
DOMPurify.sanitize()     → 安全 HTML
    ↓
写入 v-html
    ↓
nextTick
    ↓
mermaid.run()            → 将 .language-mermaid 替换为 SVG
```

### 关键实现细节

1. **DOM 处理**
   - `marked` 将 ` ```mermaid ` 渲染为 `<pre><code class="language-mermaid">...</code></pre>`
   - 在 `nextTick` 后，通过 `mermaid.run({ nodes: document.querySelectorAll('.language-mermaid') })` 将匹配的节点替换为 SVG 图表

2. **主题适配**
   - 在 `mermaid.initialize()` 中根据当前编辑器主题配置 `theme` 参数
   - 暗色主题使用 `theme: 'dark'`，亮色主题使用 `theme: 'default'`
   - 通过检测 CSS 变量或 body class 判断当前主题

3. **错误处理**
   - 对每一条图表单独调用 `mermaid.render()` 并包裹 `try/catch`
   - 语法错误时，在原位置显示红色错误提示文本（如 "Mermaid syntax error"）
   - 确保单条图表失败不会导致整个预览白屏或崩溃

## 依赖变更

新增依赖：
- `mermaid` — Mermaid 图表渲染库

## 影响范围

仅修改 `src/components/MarkdownPreview.vue`，不改动其他组件、状态管理或后端逻辑。
