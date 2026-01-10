# DeepSeek Think 自动收起

[English](#english) | [中文](#中文)

---

## 中文

### 简介

DeepSeek 网页版对话会默认展开 Think（思考过程）部分，占用大量屏幕空间。每次都需要手动点击收起，而且切换到其他历史对话后仍会默认展开。

本脚本自动收起所有 Think 部分，让你专注于对话内容。

> ⚠️ **注意**：本脚本依赖 DeepSeek 网站的 CSS 类名（混淆后的类名如 `_74c0879`），官网更新后可能失效。届时请更新脚本或参考下方说明手动修改选择器。

### 功能特性

- ✅ 自动收起当前对话中的所有 Think 块
- ✅ 切换对话时自动收起新对话的 Think 块
- ✅ 新产生的 Think 内容也会自动收起
- ✅ 支持手动展开（点击后不会被自动收起）
- ✅ 支持一键启用/禁用（油猴菜单）
- ✅ 多语言支持（中文、英文、日文、韩文）
- ✅ 轻量级，无外部依赖
- ✅ 开源，代码透明

### 安装方法

1. 首先安装 [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展
2. 点击下方链接安装脚本：
   - **[从 Greasy Fork 安装](https://greasyfork.org/zh-CN/scripts/xxx)**（推荐）
   - 或 [从 GitHub 安装](https://github.com/hza2002/deepseek-collapse-think/raw/main/deepseek-collapse-think.user.js)

### 使用方法

安装后脚本会自动运行。如需临时禁用：

1. 点击浏览器中的 Tampermonkey 图标
2. 找到「DeepSeek Think 自动收起」
3. 点击菜单中的「✅ 已启用 - 点击切换」

### 配置说明

如果 DeepSeek 网站更新导致脚本失效，你可能需要更新选择器。打开脚本找到 `SELECTORS` 部分：

```javascript
const SELECTORS = {
    // think 块的容器 class
    thinkBlockContainer: '_74c0879',
    // 收起状态的标记 class（展开时没有这个类，收起时有）
    collapsedStateClass: 'e47135bc',
    // 可点击的标题区域 class（点击这里切换展开/收起）
    toggleButton: '_5ab5d64',
    // think 内容区域 class（非混淆类名，较稳定）
    thinkContent: 'ds-think-content'
};
```

#### 如何获取新的类名

1. 打开 DeepSeek 网页，找到一个有 Think 部分的对话
2. 按 **F12** 打开开发者工具
3. 按 **Ctrl+Shift+C**（Mac: Cmd+Shift+C）进入元素选择模式
4. 点击 Think 部分的标题栏（显示"已思考 xx 秒"的地方）
5. 在 Elements 面板中查看元素的 class 属性
6. 对比展开和收起状态的 class 差异

### 许可证

MIT License

---

## English

### Introduction

DeepSeek's web chat expands the Think (reasoning) section by default, taking up significant screen space. You have to manually collapse it every time, and it expands again when switching between chat histories.

This script automatically collapses all Think sections so you can focus on the conversation.

> ⚠️ **Note**: This script relies on DeepSeek's CSS class names (obfuscated names like `_74c0879`), which may change after website updates. Please update the script or manually modify the selectors if it stops working.

### Features

- ✅ Auto-collapse all Think blocks in current chat
- ✅ Auto-collapse when switching between chats
- ✅ Auto-collapse newly generated Think content
- ✅ Supports manual expansion (won't auto-collapse after clicking)
- ✅ Toggle on/off via Tampermonkey menu
- ✅ Multi-language support (Chinese, English, Japanese, Korean)
- ✅ Lightweight, no external dependencies
- ✅ Open source, transparent code

### Installation

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension
2. Install the script via:
   - **[Greasy Fork](https://greasyfork.org/en/scripts/xxx)** (Recommended)
   - Or [GitHub Direct Install](https://github.com/hza2002/deepseek-collapse-think/raw/main/deepseek-collapse-think.user.js)

### Usage

The script runs automatically after installation. To temporarily disable:

1. Click the Tampermonkey icon in your browser
2. Find "DeepSeek Auto Collapse Think"
3. Click "✅ Enabled - Click to toggle" in the menu

### Configuration

If DeepSeek updates their website and the script stops working, you may need to update the selectors. Find the `SELECTORS` section in the script:

```javascript
const SELECTORS = {
    // Think block container class
    thinkBlockContainer: '_74c0879',
    // Collapsed state class (absent when expanded, present when collapsed)
    collapsedStateClass: 'e47135bc',
    // Clickable title area class (click to toggle)
    toggleButton: '_5ab5d64',
    // Think content class (non-obfuscated, more stable)
    thinkContent: 'ds-think-content'
};
```

#### How to Find New Class Names

1. Open DeepSeek web chat with a Think section visible
2. Press **F12** to open Developer Tools
3. Press **Ctrl+Shift+C** (Mac: Cmd+Shift+C) to enter element selection mode
4. Click on the Think section header (shows "Thought for xx seconds")
5. Check the class attributes in the Elements panel
6. Compare the classes between expanded and collapsed states

### License

MIT License
