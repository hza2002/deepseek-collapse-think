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

## 本地开发：配置一次，刷新生效

Chrome / Chromium 的 Tampermonkey 支持通过 `@require file://...` 加载本地代码，参见[官方说明](https://www.tampermonkey.net/faq.php?locale=en&q=Q402)。

1. 执行 `npm run local:loader`（无需安装依赖），生成 `.local/deepseek-collapse-think-loader.user.js`。路径根据当前项目位置自动生成，不提交到 Git。
2. 在 Chrome 的扩展管理页 → Tampermonkey → 详情中启用“允许访问文件网址”。这是加载本地文件所需的扩展权限，参见[官方说明](https://www.tampermonkey.net/faq.php?locale=en&q=Q204)。
3. 将生成的加载器全文替换油猴里原来的脚本并保存一次。不要在加载器后保留旧代码，也不要同时启用旧副本。
4. 之后只编辑项目里的 `deepseek-collapse-think.user.js`，保存后刷新 DeepSeek，不需要再次复制或安装。

加载器保留脚本名称、命名空间和权限，通过 `@require` 执行本地文件，并禁用远程更新以免覆盖本地配置。源码里的元数据不会自动修改油猴权限：仅当项目路径、`@grant` 或 `@match` 改变时，才需要重新生成并保存加载器。油猴显示的加载器版本可能不随源码版本变化。

确认本地代码确实运行：在 DeepSeek 开发者工具控制台执行：

```js
document.documentElement.getAttribute('data-deepseek-collapse-think-version')
```

当前应返回 `2.6.0`。如果返回 `null`，先检查加载器路径、文件权限、脚本是否启用及控制台错误，不要将旧版的运行现象当作本地新版测试结果。

## 兼容策略与边界

- 仅在找到明确的思考内容和对应标题、确认内容可见时自动收起；不再依赖旧的“收起状态”类名。
- 优先支持当前官网结构；也支持通过 `aria-controls` 和 `aria-expanded` 明确关联到 `.ds-think-content` 的同级控件。不会根据标题文字或图标猜测按钮。
- 每个 DOM 思考块最多自动点击一次。手动操作后不再干预该块；切换对话导致 DOM 重建时按新块处理，不跨刷新保存展开偏好。
- 启用／禁用立即生效，不刷新页面。禁用期间的手动操作也会受到保护。
- 结构未知、状态矛盾、内容不可见或控件不唯一时跳过。官网大幅改版仍可能需要更新，无法保证永久兼容。
- 如果官网忽略第一次点击，脚本不会反复点击；可手动收起。

最近官网实测：2026-10-26，Chrome + Tampermonkey 本地加载器，页面运行标记为 `2.6.0`。已验证刷新自动收起、手动展开后发送新问题仍保持展开、新回复自动收起、切换对话及多片段思考内容。13 个自动回归测试通过。油猴菜单即时启停已在模拟环境验证，未操作真实扩展菜单；其他浏览器尚未实测。

## 脚本失效时

确认油猴菜单中已启用，然后检查思考块结构。站点相关选择器集中在脚本顶部的 `SELECTORS`。维护时需核对展开和收起两种状态，不要仅替换类名，也不要用“没有收起标记”推断展开。

反馈问题时请提供浏览器、脚本管理器、脚本版本和脱敏后的思考块 DOM 结构；请勿提交聊天正文、账号或令牌。

## 开发验证

安装使用仍然只需一个 userscript 文件，无运行时依赖。测试使用 Node.js 18+ 和仅用于开发的 jsdom：

```sh
npm ci
npm test
node --check deepseek-collapse-think.user.js
```

测试覆盖折叠状态、手动操作、动态加载、SPA 内容替换、流式文本、语义选择器、未知结构和即时启停。jsdom 的可见性由测试模拟，不能代替真实浏览器布局和油猴沙箱验证。
