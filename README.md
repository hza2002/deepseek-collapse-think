# DeepSeek Auto Collapse Think

[![Greasy Fork](https://img.shields.io/greasyfork/dt/562097?label=installs)](https://greasyfork.org/scripts/562097)
[![License](https://img.shields.io/github/license/hza2002/deepseek-collapse-think)](LICENSE)

[中文说明](README.zh-CN.md)

Automatically collapse the Think/Reasoning section in DeepSeek chat to save screen space.

> ⚠️ This script relies on DeepSeek's CSS class names, which may change after website updates.

## Features

- ✅ Auto-collapse recognized Think panels
- ✅ Auto-collapse when switching chats
- ✅ Respects manual expansion, including identifiable replies that remount
- ✅ Toggle on/off via Tampermonkey menu

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/)
2. Install script: **[Greasy Fork](https://greasyfork.org/en/scripts/562097)** or [GitHub](https://github.com/hza2002/deepseek-collapse-think/raw/main/deepseek-collapse-think.user.js)

## Local development: configure once, reload to apply

Tampermonkey on Chrome / Chromium supports local code through `@require file://...`; see the [official guide](https://www.tampermonkey.net/faq.php?locale=en&q=Q402).

1. Run `npm run local:loader` (no dependency installation needed). It generates `.local/deepseek-collapse-think-loader.user.js` using the current checkout path. This machine-specific file is ignored by Git.
2. In Chrome's extension manager, open Tampermonkey's details and enable **Allow access to file URLs**, as described in the [official instructions](https://www.tampermonkey.net/faq.php?locale=en&q=Q204).
3. Replace the entire installed script with the generated loader and save once. Do not retain the old script body or enable a second copy.
4. Edit `deepseek-collapse-think.user.js` locally, save, and reload DeepSeek. No repeated copying or installation is needed for logic changes.

The loader preserves the name, namespace, and grants, loads the local file through `@require`, and disables remote updates. Source metadata does not change installed permissions: regenerate and save the loader if the project path, `@grant`, or `@match` changes. The loader version displayed in Tampermonkey may differ from the source version.

To confirm the local code ran, execute this in DeepSeek's developer console:

```js
document.documentElement.getAttribute('data-deepseek-collapse-think-version')
```

Version 2.7.0 returns `2.7.0`. If it returns `null`, check the loader path, file permissions, enabled state, and console errors before treating page behavior as a test of the local version.

## Compatibility and limits

- Use the site's own collapse control only when a single matching title and visible reasoning content are present. One title can control a group of reasoning fragments interleaved with search and page-reading steps. The script leaves the visibility of those steps to the site's control and does not operate the search results panel or answer citations.
- Also support controls linked to `.ds-think-content` through `aria-controls` and `aria-expanded`. Skip unknown structures, conflicting states, hidden content, and ambiguous controls.
- Attempt at most one automatic click per mounted panel and reply identity. A user click takes precedence on that panel. For native panels with a recognized chat route and virtual-list render key, a deliberate expansion also survives DOM remounts of the same reply in the current page. Otherwise the choice applies only to the mounted panel. Reloading clears these choices.
- Enable and disable immediately without reloading. Manual actions while disabled are also respected.

**2.7.0 verification (2026-12-01).** Isolated Chrome tests ran the site's native collapse component, virtual list and CSS with synthetic messages. They covered mixed reasoning and search, scrolling through long chats and remounting a manually opened reply. Firefox also passed the synthetic page and native collapse component tests offline. A local-source upgrade from 2.6.0 to 2.7.0 in Chrome with Tampermonkey 5.5.1 preserved the disabled preference and the menu toggled the running script immediately. The last signed-in live-site check used 2.6.0 on 2026-10-26. The public share page returned HTTP 429 during this run. [DeepSeek frontend build](https://fe-static.deepseek.com/chat/static/main.b2127178f0.js)

## If the script stops working

Check that the userscript menu shows enabled, then inspect the reasoning block. Site-specific selectors are grouped in `SELECTORS` near the top of the script. Verify both expanded and collapsed states when updating them; never infer expansion from a missing collapsed marker.

For bug reports, include browser, userscript manager, script version, and a sanitized reasoning-block DOM sample. Do not include conversation text, account information, or tokens.

## Development checks

Installation still uses a single userscript file with no runtime dependencies. Tests require Node.js 18+ and the development-only jsdom dependency:

```sh
npm ci
npm test
node --check deepseek-collapse-think.user.js
```

Tests cover collapse state, manual actions, dynamic loading, SPA content replacement, streaming text, semantic selectors, unknown structures, and immediate toggling. Visibility is simulated in jsdom; these tests do not replace real-browser layout and userscript-sandbox checks.

For a live check, open a long conversation that used web search. Expand a reply in the middle, scroll several screens away and return. Check that the reply stays open and its citations work. Send another message and check that its reasoning collapses independently. Stop on an answer and load older messages above it to check the reading position. At the bottom, check that the site can still follow a streaming reply.
