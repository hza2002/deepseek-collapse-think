# DeepSeek Think 自动收起

[![Greasy Fork](https://img.shields.io/greasyfork/dt/562097?label=安装量)](https://greasyfork.org/zh-CN/scripts/562097)
[![License](https://img.shields.io/github/license/hza2002/deepseek-collapse-think)](LICENSE)

[English](README.md)

自动收起 DeepSeek 对话中的 Think 思考过程部分，节省屏幕空间。

> ⚠️ 本脚本依赖 DeepSeek 网站的 CSS 类名，官网更新后可能失效。

## 功能

- ✅ 自动收起能识别的 Think 面板
- ✅ 切换对话时自动收起
- ✅ 尊重手动展开，可识别的回复在重新挂载后仍受保护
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

此版本应返回 `2.7.0`。如果返回 `null`，先检查加载器路径、文件权限、脚本是否启用及控制台错误，不要将旧版的运行现象当作本地新版测试结果。

## 兼容策略与边界

- 仅在确认唯一对应标题和可见思考内容时使用官网折叠控件。同一标题可以控制多段思考，搜索和读页步骤可穿插其中。收起后这些步骤的可见性由官网控件决定。脚本不会操作搜索结果侧栏和正文引用。
- 也支持通过 `aria-controls` 和 `aria-expanded` 明确关联到 `.ds-think-content` 的控件。结构未知、状态矛盾、内容不可见或控件不唯一时跳过。
- 同一挂载面板和回复标识最多自动点击一次，用户点击后优先尊重手动状态。原生面板能确认会话路径和虚拟列表渲染键时，手动展开的同一回复在当前页面重新挂载后仍受保护。缺少这些标识时，保护限于当前面板。刷新页面会清除这些状态。
- 启用／禁用立即生效。禁用期间的手动操作也受保护。

**2.7.0 验收（2026-12-01）**。在隔离 Chrome 中运行了官网构建的原生折叠组件、虚拟列表和 CSS，以合成数据验证混合面板、长对话滚动和手动展开后的重新挂载。Firefox 也通过了模拟页面和官网折叠组件的离线测试。使用真实 Tampermonkey 5.5.1 在 Chrome 中从本地来源将 2.6.0 更新到 2.7.0，验证了禁用偏好保留、菜单即时启停。已登录官网对话最近一次实测为 2026-10-26 的 2.6.0；本次公开分享页请求返回 HTTP 429。[官网前端构建](https://fe-static.deepseek.com/chat/static/main.b2127178f0.js)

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

在官网复核新版时，可用一段带联网搜索的长对话。手动展开中间某条回复，滚动几屏再返回，确认该条仍展开、正文引用可点。发送下一条消息，检查新回复独立收起。在正文中途停下并向上加载旧消息，确认同一段文字保持阅读位置；在底部生成回复时，确认仍由官网跟随输出。
