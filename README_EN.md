# Notepad-rs

English | [中文](README.md)

A Notepad++-like desktop text editor built with Rust + Vue + CodeMirror.

## Project Motivation

After switching from Notepad++ on Windows to Mac, I found there wasn't a similar good text editor available. I tried several alternatives, but they all had functional bugs and poor styling. So I decided to rewrite one myself. Notepad-rs aims to provide users with a feature-rich, beautiful, and high-performance text editor.

## Features

- 🚀 **High Performance**: Built with Tauri and Rust, fast startup and low memory usage
- 📝 **Multiple Tabs**: Support for opening multiple files simultaneously
- 🎨 **Syntax Highlighting**: Support for 30+ programming languages
- 🌍 **Multi-language Interface**: Support for both Chinese and English interface languages
- 🎨 **Multiple Themes**: Multiple beautiful themes available, including dark and light themes
- ⌨️ **Vim Mode**: Optional Vim key binding support
- 🔍 **Search & Replace**: Powerful search and replace functionality
- 📏 **Line Numbers**: Toggleable line number display
- 📦 **Word Wrap**: Toggleable word wrap
- 🔤 **Font Scaling**: Support for keyboard shortcuts to adjust font size

## Supported Languages

JavaScript, TypeScript, Python, Rust, HTML, CSS, JSON, Markdown, XML, SQL, Java, C/C++, PHP, YAML, Go, Ruby, Vue, Shell, and more.

## Development Requirements

- [Rust](https://www.rust-lang.org/) (1.70+)
- [Node.js](https://nodejs.org/) (18+)
- [pnpm](https://pnpm.io/) or npm

## System Dependencies

### Linux

Building on Linux requires the following system dependencies:

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install -y \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libssl-dev \
  libgtk-3-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev \
  libglib2.0-dev \
  libpango1.0-dev \
  libatk1.0-dev \
  libcairo-gobject2 \
  libgdk-pixbuf2.0-dev \
  xdg-utils
```

**Fedora:**
```bash
sudo dnf install -y \
  webkit2gtk4.1-devel \
  openssl-devel \
  curl \
  wget \
  file \
  libappindicator \
  librsvg2-devel \
  glib2-devel \
  pango-devel \
  atk-devel \
  cairo-gobject-devel \
  gdk-pixbuf2-devel \
  xdg-utils
```

**Arch Linux:**
```bash
sudo pacman -S --needed \
  webkit2gtk \
  base-devel \
  curl \
  wget \
  file \
  openssl \
  libappindicator \
  librsvg \
  glib2 \
  pango \
  atk \
  cairo \
  gdk-pixbuf2 \
  xdg-utils
```

### macOS

macOS typically doesn't require additional system dependencies, but make sure Xcode Command Line Tools are installed:
```bash
xcode-select --install
```

### Windows

Windows requires [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/).

## Installing Dependencies

```bash
# Install frontend dependencies
npm install

# Or use pnpm
pnpm install
```

## Development Mode

```bash
# Start development server
npm run tauri dev
```

## Building the Application

```bash
# Build production version
npm run tauri build
```

After building, the executable will be located in the `target/release` directory.

## System Support

**Current Build Versions**: Currently, I only provide compiled versions for macOS and Ubuntu systems.

**System Compatibility**: The software supports both Linux and Windows systems simultaneously, but due to limited compilation resources, I currently only provide pre-compiled versions for macOS and Ubuntu. If you need versions for other systems (such as Windows or other Linux distributions), please feel free to leave a comment in the Issues, and I will consider adding compiled versions for those systems based on demand.

## Keyboard Shortcuts

| Shortcut | Function |
|----------|----------|
| `⌘/Ctrl + N` | New File |
| `⌘/Ctrl + O` | Open File |
| `⌘/Ctrl + S` | Save File |
| `⌘/Ctrl + W` | Close Tab |
| `⌘/Ctrl + F` | Find |
| `⌘/Ctrl + H` | Replace |
| `⌘/Ctrl + +` | Zoom In |
| `⌘/Ctrl + -` | Zoom Out |

## Tech Stack

- **Backend**: Rust + Tauri 2.0
- **Frontend**: Vue 3 + TypeScript
- **Editor**: CodeMirror 6
- **Build Tool**: Vite

## Project Structure

```
Notepad-rs/
├── src/                    # Rust backend source code
│   ├── main.rs            # Main entry point
│   └── lib.rs             # Library functions
├── src/                    # Vue frontend source code (root directory)
│   ├── main.ts            # Frontend entry point
│   ├── App.vue            # Main component
│   ├── components/        # Vue components
│   │   ├── Editor.vue     # Editor component
│   │   ├── MenuBar.vue    # Menu bar
│   │   ├── TabBar.vue     # Tab bar
│   │   ├── StatusBar.vue  # Status bar
│   │   └── WelcomeScreen.vue
│   ├── stores/            # State management
│   └── styles/            # Style files
├── tauri.conf.json        # Tauri configuration
├── package.json           # npm configuration
└── Cargo.toml             # Rust configuration
```

## License

MIT
