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

## If Script Stops Working

Update the `SELECTORS` in the script:

```javascript
const SELECTORS = {
    thinkBlockContainer: '_74c0879',  // Think block container
    collapsedStateClass: 'e47135bc',  // Collapsed state marker
    toggleButton: '_5ab5d64',         // Clickable title area
    thinkContent: 'ds-think-content'  // Think content (stable)
};
```

To find new class names: F12 → Inspect the Think section → Compare classes between expanded/collapsed states.