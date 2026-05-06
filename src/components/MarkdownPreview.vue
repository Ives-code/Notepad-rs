<script setup lang="ts">
import { watch, ref, nextTick, onUnmounted } from "vue";
import { marked } from "marked";
import DOMPurify from "dompurify";
import mermaid from "mermaid";
import { useEditorStore } from "../stores/editor";

const props = defineProps<{ content: string }>();
const htmlContent = ref("");
const store = useEditorStore();

const darkThemes = new Set(["tokyo-night", "dracula", "one-dark"]);

const getMermaidTheme = (): "default" | "dark" => {
  const theme = store.state.theme;
  return darkThemes.has(theme) ? "dark" : "default";
};

const escapeHtml = (str: string): string =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

mermaid.initialize({
  startOnLoad: false,
  theme: getMermaidTheme(),
  securityLevel: "strict",
});

let isMounted = true;
let renderGeneration = 0;
let mermaidIdCounter = 0;

const renderMermaidDiagrams = async () => {
  const currentGeneration = ++renderGeneration;
  await nextTick();
  if (!isMounted || currentGeneration !== renderGeneration) return;

  const container = document.querySelector(".markdown-preview-content");
  if (!container) return;

  const nodes = container.querySelectorAll("pre code.language-mermaid");
  if (nodes.length === 0) return;

  for (const node of nodes) {
    if (!isMounted || currentGeneration !== renderGeneration) return;

    const pre = node.parentElement;
    if (!pre) continue;

    const code = node.textContent || "";
    const id = `mermaid-${++mermaidIdCounter}`;

    try {
      const { svg } = await mermaid.render(id, code);
      if (!isMounted || currentGeneration !== renderGeneration) return;
      pre.outerHTML = svg;
    } catch {
      if (!isMounted || currentGeneration !== renderGeneration) return;
      pre.outerHTML = `<div class="mermaid-error">
  <div class="mermaid-error-title">Mermaid syntax error</div>
  <pre><code class="language-mermaid">${escapeHtml(code)}</code></pre>
</div>`;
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
    renderMermaidDiagrams().catch((err) => console.error("Mermaid render failed:", err));
  },
  { immediate: true }
);

watch(
  () => store.state.theme,
  () => {
    mermaid.initialize({
      startOnLoad: false,
      theme: getMermaidTheme(),
      securityLevel: "strict",
    });
    htmlContent.value = renderMarkdown(props.content);
    renderMermaidDiagrams().catch((err) => console.error("Mermaid render failed:", err));
  }
);

onUnmounted(() => {
  isMounted = false;
});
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

.mermaid-error {
  color: var(--accent-red);
  font-family: var(--font-mono);
  font-size: 13px;
  padding: 12px;
  border: 1px dashed var(--accent-red);
  border-radius: 6px;
  background: color-mix(in srgb, var(--accent-red) 5%, transparent);
  margin: 12px 0;
}

.mermaid-error-title {
  font-weight: 600;
  margin-bottom: 8px;
}

.mermaid-error pre {
  margin: 0;
}
</style>
