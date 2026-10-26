# DeepSeek Auto Collapse Think

[![Greasy Fork](https://img.shields.io/greasyfork/dt/562097?label=installs)](https://greasyfork.org/scripts/562097)
[![License](https://img.shields.io/github/license/hza2002/deepseek-collapse-think)](LICENSE)

[中文说明](README.zh-CN.md)

Automatically collapse the Think/Reasoning section in DeepSeek chat to save screen space.

> ⚠️ This script relies on DeepSeek's CSS class names, which may change after website updates.

## Features

- ✅ Auto-collapse all Think blocks
- ✅ Auto-collapse when switching chats
- ✅ Respects manual expansion (won't auto-collapse after clicking)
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

The current expected result is `2.6.0`. If it returns `null`, check the loader path, file permissions, enabled state, and console errors before treating page behavior as a test of the local version.

## Compatibility and limits

- Collapse only when a matching reasoning region and header are present and the content is visible. A missing collapsed-state class is no longer treated as evidence of expansion.
- Support the current site structure and sibling controls explicitly linked to `.ds-think-content` through `aria-controls` and `aria-expanded`. Do not guess controls from translated labels or icons.
- Attempt at most one automatic click per DOM reasoning block. Manual actions protect that block from later scans. Recreated DOM blocks are treated as new; preferences are not persisted across reloads.
- Enable and disable immediately without reloading. Manual actions while disabled are also respected.
- Skip unknown structures, conflicting states, hidden content, and ambiguous controls. Major site changes may still require an update; permanent compatibility cannot be guaranteed.
- If the site ignores the first click, the script does not repeatedly retry. Collapse that block manually.

Last live-site check: 2026-10-26, Chrome + Tampermonkey local loader, with runtime marker `2.6.0`. Verified collapse after reload, manual expansion preserved when sending a new question, automatic collapse of new replies, conversation switching, and multi-fragment reasoning. All 13 automated regression tests passed. Immediate menu toggling has simulated coverage; the real extension menu and other browsers have not been tested.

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
