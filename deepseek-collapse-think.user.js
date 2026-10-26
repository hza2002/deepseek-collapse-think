// ==UserScript==
// @name         DeepSeek Think 自动收起
// @name:en      DeepSeek Auto Collapse Think
// @name:zh-CN   DeepSeek Think 自动收起
// @name:zh-TW   DeepSeek Think 自動收起
// @namespace    https://github.com/hza2002/deepseek-collapse-think
// @version      2.6.0
// @description  自动收起 DeepSeek 对话中的 Think 思考过程部分，支持切换对话自动收起，节省屏幕空间。⚠️ 注意：本脚本依赖 DeepSeek 网站的 CSS 类名，官网更新后可能失效，届时请更新脚本或手动修改选择器。
// @description:en  Automatically collapse the Think/Reasoning section in DeepSeek chat to save screen space. ⚠️ Note: This script relies on DeepSeek's CSS class names, which may change after website updates. Please update the script or manually modify selectors if it stops working.
// @description:zh-CN  自动收起 DeepSeek 对话中的 Think 思考过程部分，支持切换对话自动收起，节省屏幕空间。⚠️ 注意：本脚本依赖 DeepSeek 网站的 CSS 类名，官网更新后可能失效，届时请更新脚本或手动修改选择器。
// @description:zh-TW  自動收起 DeepSeek 對話中的 Think 思考過程部分，支援切換對話自動收起，節省螢幕空間。⚠️ 注意：本腳本依賴 DeepSeek 網站的 CSS 類名，官網更新後可能失效，届時請更新腳本或手動修改選擇器。
// @author       hza2002
// @license      MIT
// @match        https://chat.deepseek.com/*
// @icon         https://chat.deepseek.com/favicon.svg
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_unregisterMenuCommand
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @supportURL   https://github.com/hza2002/deepseek-collapse-think/issues
// @homepageURL  https://github.com/hza2002/deepseek-collapse-think
// ==/UserScript==

(function() {
    'use strict';

    // Keep site-specific knowledge here. Never infer expansion from a missing class.
    const SELECTORS = {
        block: '._74c0879',
        toggle: '._5ab5d64',
        content: '.ds-think-content'
    };
    const CANDIDATES = `${SELECTORS.block}, ${SELECTORS.content}, [aria-controls]`;
    const DELAY = 100;
    let enabled = typeof GM_getValue === 'function' ? GM_getValue('enabled', true) : true;
    let timer = null;
    let menuId;
    let automaticClick = false;
    // Lifetime is the DOM block's lifetime. Manual choices survive subsequent scans.
    const handled = new WeakSet();
    const owners = new WeakMap();

    function visible(element) {
        if (!element?.isConnected || element.closest('[hidden], [aria-hidden="true"]')) return false;
        const style = getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
    }

    function remember(block, toggle, content) {
        owners.set(toggle, block);
        if (handled.has(block) || !visible(toggle) || !visible(content)) return;
        if (toggle.matches('[disabled], [aria-disabled="true"]')) return;
        const expanded = toggle.getAttribute('aria-expanded');
        if (expanded !== null && expanded !== 'true') return;
        // Mark before dispatch: synchronous DOM updates must never cause a second click.
        handled.add(block);
        automaticClick = true;
        try {
            toggle.click();
        } finally {
            automaticClick = false;
        }
    }

    function scan() {
        timer = null;
        if (!enabled) return;
        // Current site adapter: one header can own multiple direct reasoning fragments.
        for (const block of document.querySelectorAll(SELECTORS.block)) {
            const toggles = [...block.querySelectorAll(SELECTORS.toggle)]
                .filter(toggle => !toggle.closest(SELECTORS.content));
            const contents = [...block.children].filter(child => child.matches(SELECTORS.content));
            if (toggles.length === 1) {
                remember(block, toggles[0], contents.find(visible));
            }
        }
        // Semantic adapter: supports renamed hashes only with an explicit ARIA link.
        // Do not guess from translated text, SVG paths, or arbitrary nearby buttons.
        for (const toggle of document.querySelectorAll('[aria-controls][aria-expanded]')) {
            const id = toggle.getAttribute('aria-controls');
            const content = document.getElementById(id);
            if (!content?.matches(SELECTORS.content) || content.contains(toggle)) continue;
            const block = content.parentElement;
            if (!block || block === document.body || !block.contains(toggle)) continue;
            const controls = [...block.querySelectorAll('[aria-controls]')]
                .filter(control => control.getAttribute('aria-controls') === id);
            if (controls.length === 1) remember(block, toggle, content);
        }
    }

    function schedule() {
        // A bounded batch, not a trailing debounce: streaming cannot postpone it forever.
        if (enabled && timer === null) timer = setTimeout(scan, DELAY);
    }

    const observer = new MutationObserver(mutations => {
        for (const mutation of mutations) {
            const target = mutation.target;
            if (mutation.type === 'attributes') {
                // Ignore unrelated layout changes, but handle late visibility/state changes.
                if (target.matches(CANDIDATES) || target.querySelector(CANDIDATES)) {
                    schedule();
                    return;
                }
            } else {
                // Text streaming inside an existing region needs no new scan.
                if (target.closest(SELECTORS.content)) continue;
                if (target.closest(SELECTORS.block) || [...mutation.addedNodes].some(node =>
                    node.nodeType === Node.ELEMENT_NODE &&
                    (node.matches(CANDIDATES) || node.querySelector(CANDIDATES)))) {
                    schedule();
                    return;
                }
            }
        }
    });

    function start() {
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'hidden', 'style', 'aria-hidden', 'aria-expanded', 'aria-controls', 'disabled', 'aria-disabled']
        });
        schedule();
    }

    function registerMenu() {
        if (typeof GM_registerMenuCommand !== 'function') return;
        const canRefresh = typeof GM_unregisterMenuCommand === 'function';
        if (canRefresh && menuId !== undefined) GM_unregisterMenuCommand(menuId);
        const label = canRefresh
            ? `${enabled ? '✅ 已启用' : '❌ 已禁用'} - 点击切换`
            : '切换自动收起（立即生效）';
        menuId = GM_registerMenuCommand(label, () => {
            enabled = !enabled;
            if (typeof GM_setValue === 'function') GM_setValue('enabled', enabled);
            if (enabled) start();
            else {
                observer.disconnect();
                clearTimeout(timer);
                timer = null;
            }
            if (canRefresh) registerMenu();
        });
    }

    function init() {
        // Read-only diagnostic for checking local-file loading without extension access.
        document.documentElement.setAttribute('data-deepseek-collapse-think-version', '2.6.0');
        // Listen even while disabled, so enabling does not override manual choices.
        document.addEventListener('click', event => {
            if (automaticClick || !(event.target instanceof Element)) return;
            const toggle = event.target.closest(`${SELECTORS.toggle}, [aria-controls]`);
            if (!toggle || toggle.closest(SELECTORS.content)) return;
            const block = owners.get(toggle) || toggle.closest(SELECTORS.block);
            if (block) handled.add(block);
            else {
                const content = document.getElementById(toggle.getAttribute('aria-controls'));
                if (content?.matches(SELECTORS.content) && content.parentElement.contains(toggle)) {
                    handled.add(content.parentElement);
                }
            }
        }, true);
        registerMenu();
        if (enabled) start();
    }

    // document-idle can run before or after load. DOM readiness is sufficient.
    if (document.body) init();
    else document.addEventListener('DOMContentLoaded', init, { once: true });
})();
