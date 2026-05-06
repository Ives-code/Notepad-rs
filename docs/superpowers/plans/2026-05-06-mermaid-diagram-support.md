# Mermaid Diagram Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Mermaid diagram rendering support to the Markdown preview component.

**Architecture:** Install the `mermaid` npm package and integrate it into `MarkdownPreview.vue`. After `marked` renders the markdown and DOMPurify sanitizes it, use `mermaid.render()` in a `nextTick` callback to convert ` ```mermaid ` code blocks into SVG diagrams. Theme-aware initialization ensures diagrams match the editor's light/dark theme. Errors in individual diagrams are caught and displayed inline without crashing the preview.

**Tech Stack:** Vue 3, TypeScript, marked, DOMPurify, mermaid

---

### Task 1: Install mermaid dependency

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install mermaid**

Run: `npm install mermaid`
Expected: `mermaid` is added to `dependencies` in `package.json`.

- [ ] **Step 2: Commit**

```bash
git add package.json package-lock.json
git commit -m "deps: add mermaid for markdown diagram rendering

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 2: Integrate mermaid into MarkdownPreview.vue

**Files:**
- Modify: `src/components/MarkdownPreview.vue`

- [ ] **Step 1: Add imports and initialize mermaid**

Replace the `<script setup>` section in `src/components/MarkdownPreview.vue` with the following:

```vue
<script setup lang="ts">
import { watch, ref, nextTick } from "vue";
import { marked } from "marked";
import DOMPurify from "dompurify";
import mermaid from "mermaid";

const props = defineProps<{ content: string }>();
const htmlContent = ref("");

const darkThemes = new Set(["tokyo-night", "dracula", "one-dark"]);

const getMermaidTheme = (): "default" | "dark" => {
  const theme = document.body.getAttribute("data-theme") || "github-light";
  return darkThemes.has(theme) ? "dark" : "default";
};

mermaid.initialize({
  startOnLoad: false,
  theme: getMermaidTheme(),
});

const renderMermaidDiagrams = async () => {
  await nextTick();
  const container = document.querySelector(".markdown-preview-content");
  if (!container) return;

  const nodes = container.querySelectorAll("pre code.language-mermaid");
  if (nodes.length === 0) return;

  // Re-initialize with current theme in case it changed
  mermaid.initialize({
    startOnLoad: false,
    theme: getMermaidTheme(),
  });

  for (const node of nodes) {
    const pre = node.parentElement;
    if (!pre) continue;

    const code = node.textContent || "";
    const id = `mermaid-${Math.random().toString(36).slice(2, 11)}`;

    try {
      const { svg } = await mermaid.render(id, code);
      pre.outerHTML = svg;
    } catch {
      pre.outerHTML = `<div class="mermaid-error">Mermaid syntax error</div>`;
    }
  }
};

const renderMarkdown = (text: string) => {
  const rawHtml = marked.parse(text, { async: false }) as string;
  return DOMPurify.sanitize(rawHtml);
};

htmlContent.value = renderMarkdown(props.content);

watch(
  () => props.content,
  (newContent) => {
    htmlContent.value = renderMarkdown(newContent);
    renderMermaidDiagrams();
  },
  { immediate: true }
);
</script>
```

- [ ] **Step 2: Add error styling**

Append the following to the `<style>` block in `src/components/MarkdownPreview.vue`:

```css
.mermaid-error {
  color: #ef4444;
  font-family: var(--font-mono);
  font-size: 13px;
  padding: 12px;
  border: 1px dashed #ef4444;
  border-radius: 6px;
  background: rgba(239, 68, 68, 0.05);
  margin: 12px 0;
}
```

- [ ] **Step 3: Verify the file compiles**

Run: `npm run build`
Expected: No TypeScript or build errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/MarkdownPreview.vue
git commit -m "feat(preview): render mermaid diagrams in markdown preview

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 3: Manual verification

**Files:**
- None (manual test)

- [ ] **Step 1: Start the dev server**

Run: `npm run tauri dev`

- [ ] **Step 2: Create a markdown file with mermaid diagrams**

Create a test file containing:

```markdown
# Mermaid Test

## Flowchart
```mermaid
graph TD
    A[Start] --> B{Is it?}
    B -->|Yes| C[OK]
    B -->|No| D[End]
```

## Sequence Diagram
```mermaid
sequenceDiagram
    Alice->>Bob: Hello
    Bob-->>Alice: Hi there
```

## Invalid syntax
```mermaid
graph TD
    A --> B --> C
    invalid syntax here!!!
```
```

- [ ] **Step 3: Verify rendering**

1. Open the test file in Notepad-rs.
2. Toggle the markdown preview (click the preview button in the tab bar).
3. Confirm:
   - The flowchart renders as an SVG diagram.
   - The sequence diagram renders as an SVG diagram.
   - The invalid syntax block shows "Mermaid syntax error" in red.

- [ ] **Step 4: Verify theme switching**

Switch between light and dark themes via the menu.
Confirm:
- Mermaid diagrams re-render to match the new theme.
- Colors look correct in both light and dark modes.

---

### Self-Review Checklist

- [ ] **Spec coverage:** The spec requires Mermaid code block rendering (Task 2), theme awareness (Step 1 `getMermaidTheme`), and error handling (Step 1 `try/catch`). All covered.
- [ ] **Placeholder scan:** No TBD/TODO/fill-in-details found.
- [ ] **Type consistency:** `getMermaidTheme` returns `"default" | "dark"`, matching `mermaid.initialize` signature. `id` generation uses `Math.random()` to avoid collisions.
