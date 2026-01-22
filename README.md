# Notepad-rs

一个使用 Rust + Vue + CodeMirror 构建的类似 Notepad++ 的桌面代码编辑器。

## 功能特性

- 🚀 **高性能**: 基于 Tauri 和 Rust 构建，启动快速，内存占用低
- 📝 **多标签页**: 支持同时打开多个文件
- 🎨 **语法高亮**: 支持 30+ 种编程语言的语法高亮
- 🌙 **Tokyo Night 主题**: 精美的暗色主题
- ⌨️ **Vim 模式**: 可选的 Vim 键绑定支持
- 🔍 **搜索替换**: 强大的搜索和替换功能
- 📏 **行号显示**: 可切换的行号显示
- 📦 **自动换行**: 可切换的自动换行
- 🔤 **字体缩放**: 支持快捷键调整字体大小

## 支持的语言

JavaScript, TypeScript, Python, Rust, HTML, CSS, JSON, Markdown, XML, SQL, Java, C/C++, PHP, YAML, Go, Ruby, Vue, Shell 等。

## 开发环境要求

- [Rust](https://www.rust-lang.org/) (1.70+)
- [Node.js](https://nodejs.org/) (18+)
- [pnpm](https://pnpm.io/) 或 npm

## 安装依赖

```bash
# 安装前端依赖
npm install

# 或使用 pnpm
pnpm install
```

## 开发模式

```bash
# 启动开发服务器
npm run tauri dev
```

## 构建应用

```bash
# 构建生产版本
npm run tauri build
```

构建完成后，可执行文件将位于 `target/release` 目录。

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `⌘/Ctrl + N` | 新建文件 |
| `⌘/Ctrl + O` | 打开文件 |
| `⌘/Ctrl + S` | 保存文件 |
| `⌘/Ctrl + W` | 关闭标签页 |
| `⌘/Ctrl + F` | 查找 |
| `⌘/Ctrl + H` | 替换 |
| `⌘/Ctrl + +` | 放大字体 |
| `⌘/Ctrl + -` | 缩小字体 |

## 技术栈

- **后端**: Rust + Tauri 2.0
- **前端**: Vue 3 + TypeScript
- **编辑器**: CodeMirror 6
- **构建工具**: Vite

## 项目结构

```
Notepad-rs/
├── src/                    # Rust 后端源码
│   ├── main.rs            # 主入口
│   └── lib.rs             # 库函数
├── src/                    # Vue 前端源码 (根目录)
│   ├── main.ts            # 前端入口
│   ├── App.vue            # 主组件
│   ├── components/        # Vue 组件
│   │   ├── Editor.vue     # 编辑器组件
│   │   ├── MenuBar.vue    # 菜单栏
│   │   ├── TabBar.vue     # 标签栏
│   │   ├── StatusBar.vue  # 状态栏
│   │   └── WelcomeScreen.vue
│   ├── stores/            # 状态管理
│   └── styles/            # 样式文件
├── tauri.conf.json        # Tauri 配置
├── package.json           # npm 配置
└── Cargo.toml             # Rust 配置
```

## License

MIT
