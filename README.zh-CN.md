# DeepSeek Think 自动收起

[![Greasy Fork](https://img.shields.io/greasyfork/dt/562097?label=安装量)](https://greasyfork.org/zh-CN/scripts/562097)
[![License](https://img.shields.io/github/license/hza2002/deepseek-collapse-think)](LICENSE)

[English](README.md)

自动收起 DeepSeek 对话中的 Think 思考过程部分，节省屏幕空间。

> ⚠️ 本脚本依赖 DeepSeek 网站的 CSS 类名，官网更新后可能失效。

## 功能

- ✅ 自动收起所有 Think 块
- ✅ 切换对话时自动收起
- ✅ 支持手动展开（点击后不会被自动收起）
- ✅ 支持一键启用/禁用（油猴菜单）

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/)
2. 安装脚本：**[Greasy Fork](https://greasyfork.org/zh-CN/scripts/562097)** 或 [GitHub](https://github.com/hza2002/deepseek-collapse-think/raw/main/deepseek-collapse-think.user.js)

## 脚本失效时

更新脚本中的 `SELECTORS`：

```javascript
const SELECTORS = {
    thinkBlockContainer: '_74c0879',  // Think 块容器
    collapsedStateClass: 'e47135bc',  // 收起状态标记
    toggleButton: '_5ab5d64',         // 可点击的标题区域
    thinkContent: 'ds-think-content'  // Think 内容（较稳定）
};
```

获取新类名：F12 → 检查 Think 部分 → 对比展开/收起状态的 class 差异。