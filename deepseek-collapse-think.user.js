// ==UserScript==
// @name         DeepSeek Think 自动收起
// @name:en      DeepSeek Auto Collapse Think
// @name:zh-CN   DeepSeek Think 自动收起
// @name:zh-TW   DeepSeek Think 自動收起
// @namespace    https://github.com/hza2002/deepseek-collapse-think
// @version      2.7.0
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
        header: '._245c867',
        title: '._5ab5d64',
        content: '.ds-think-content',
        item: '[data-virtual-list-item-key]',
        list: '.ds-virtual-list',
        answer: '.ds-assistant-message-main-content'
    };
    const aria = '[aria-controls][aria-expanded]';
    const candidates = [SELECTORS.block, SELECTORS.title, SELECTORS.content, '[aria-controls]'].join(', ');
    const pending = new Set();
    const handled = new WeakMap();
    const seen = new WeakMap();
    // Only explicit manual expansions outlive a mounted panel. Reload clears them.
    const manualOpen = new Set();
    let enabled = typeof GM_getValue === 'function' ? GM_getValue('enabled', true) : true;
    let scheduled = false;
    let menuId;
    let automaticTarget = null;

    function visible(element) {
        if (!element?.isConnected || element.closest('[hidden], [aria-hidden="true"]')) return false;
        const style = getComputedStyle(element);
        return style.visibility !== 'hidden' && style.visibility !== 'collapse' && element.getClientRects().length > 0;
    }

    function messageKey(block) {
        const path = location.pathname.replace(/\/$/, '');
        if (!/^\/a\/[^/]+\/s\/[^/]+$/.test(path)) return null;
        const key = block.closest(SELECTORS.item)?.getAttribute('data-virtual-list-item-key');
        return key ? JSON.stringify([path, key]) : null;
    }

    // Resolve the clickable title and its content together. Use the same ownership
    // rules for automatic and user clicks, including clicks before the first scan.
    function nativePanel(block) {
        const titles = [...block.querySelectorAll(SELECTORS.title)].filter(title =>
            title.closest(SELECTORS.block) === block && !title.closest(SELECTORS.content));
        if (titles.length !== 1) return null;
        const title = titles[0];
        const header = title.parentElement.matches(SELECTORS.header) ? title.parentElement : title;
        const contents = [...block.children].filter(el => el.matches(SELECTORS.content));
        for (const control of [title, header]) {
            if (!control.hasAttribute('aria-controls')) continue;
            const target = document.getElementById(control.getAttribute('aria-controls'));
            if (!target && !contents.length) continue; // A collapsed panel can unmount its content.
            if (!target?.matches(SELECTORS.content) || target.closest(SELECTORS.block) !== block) return null;
            if (!contents.includes(target)) contents.push(target);
        }
        if (contents.some(el => el.id)) {
            const ids = new Set(contents.map(el => el.id).filter(Boolean));
            for (const control of block.querySelectorAll('[aria-controls]')) {
                if (control !== title && control !== header && ids.has(control.getAttribute('aria-controls'))) return null;
            }
        }
        const key = messageKey(block);
        return { owner: block, title, header, contents, key, identity: key };
    }

    function semanticPanel(title) {
        if (title.closest(SELECTORS.content)) return null;
        // A known native title owns the whole group, including any ARIA-linked
        // fragments. An ambiguous native group must not be clicked via a second path.
        if (title.closest(SELECTORS.block)?.querySelector(SELECTORS.title)) return null;
        const id = title.getAttribute('aria-controls');
        const content = document.getElementById(id);
        if (!content?.matches(SELECTORS.content) || content.contains(title)) return null;
        const parent = content.parentElement;
        if (parent === document.body || !parent?.contains(title)) return null;
        const controls = [...parent.querySelectorAll('[aria-controls]')];
        if (controls.filter(el => el.getAttribute('aria-controls') === id).length !== 1) return null;
        return { owner: title, title, header: title, contents: [content], key: null, identity: id };
    }

    function keepReadingPosition(block, anchors) {
        const list = block.closest(SELECTORS.list);
        if (!list || anchors.has(list) || list.scrollTop <= 0) return;
        if (list.scrollHeight - list.scrollTop - list.clientHeight <= 2) return; // Native bottom follow.
        const viewport = list.getBoundingClientRect();
        if (block.getBoundingClientRect().top >= viewport.top) return;
        for (const answer of list.querySelectorAll(SELECTORS.answer)) {
            const rect = answer.getBoundingClientRect();
            if (rect.bottom <= viewport.top || rect.top >= viewport.bottom || !rect.height) continue;
            const item = answer.closest(SELECTORS.item);
            if (!item) continue;
            const key = item.getAttribute('data-virtual-list-item-key');
            const path = location.pathname;
            const top = list.scrollTop;
            const offset = rect.top - viewport.top;
            anchors.add(list);
            // Let React commit and the site's ResizeObserver finish positioning rows.
            // A changed scroll position means the reader or site took ownership.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                if (!enabled || !list.isConnected || location.pathname !== path || list.scrollTop !== top ||
                    !item.contains(answer) || !list.contains(item) ||
                    item.getAttribute('data-virtual-list-item-key') !== key) return;
                const delta = answer.getBoundingClientRect().top - list.getBoundingClientRect().top - offset;
                if (delta < -1) list.scrollTop += delta;
            }));
            return;
        }
    }

    function collapse(panel, anchors) {
        if (!panel) return;
        const { owner, key, identity, title, header, contents } = panel;
        const previouslySeen = seen.get(owner) === identity;
        seen.set(owner, identity);
        if (handled.get(owner) === identity || manualOpen.has(key)) return;
        const unavailable = ':disabled, [disabled], [aria-disabled="true"], [aria-expanded]:not([aria-expanded="true"])';
        if (title.matches(unavailable) || header.matches(unavailable)) return;
        if (typeof title.click !== 'function' || !visible(title) || !contents.some(visible)) return;
        if (previouslySeen && owner.matches(SELECTORS.block)) keepReadingPosition(owner, anchors);
        handled.set(owner, identity);
        automaticTarget = title;
        try {
            title.click();
        } finally {
            automaticTarget = null;
        }
    }

    function flush() {
        scheduled = false;
        const anchors = new Set();
        for (const candidate of pending) {
            if (!candidate.isConnected || candidate.closest(SELECTORS.content)) continue;
            if (candidate.matches(SELECTORS.block)) collapse(nativePanel(candidate), anchors);
            else if (candidate.matches(aria)) collapse(semanticPanel(candidate), anchors);
        }
        pending.clear();
    }

    function collect(el) {
        if (el.matches(SELECTORS.block) || el.matches(aria)) pending.add(el);
        if (el.matches(SELECTORS.content) && el.id && el.parentElement !== document.body) {
            for (const control of el.parentElement.querySelectorAll(aria)) {
                if (control.getAttribute('aria-controls') === el.id) pending.add(control);
            }
        }
        const block = el.closest(SELECTORS.block);
        if (block) pending.add(block);
    }

    function discover(root) {
        if (!root.isConnected) return;
        if (root.matches(candidates)) collect(root);
        for (const el of root.querySelectorAll(candidates)) collect(el);
    }

    function schedule() {
        if (!pending.size || scheduled) return;
        // Collapse new rows before the virtual list measures their initial height.
        scheduled = true;
        queueMicrotask(flush);
    }

    const observer = new MutationObserver(records => {
        for (const { type, target, addedNodes, removedNodes } of records) {
            if (!target.isConnected || target.parentElement?.closest(SELECTORS.content)) continue;
            if (type === 'attributes') {
                discover(target);
            } else if (!target.matches(SELECTORS.content)) {
                for (const el of addedNodes) {
                    if (el.nodeType === 1) discover(el);
                }
                // A removed control may leave one unambiguous owner. Recheck its
                // target without rescanning the surviving rows of a virtual list.
                for (const el of removedNodes) {
                    if (el.nodeType !== 1) continue;
                    const block = target.closest(SELECTORS.block);
                    if (block) pending.add(block);
                    const controls = el.matches('[aria-controls]') ? [el] : [];
                    controls.push(...el.querySelectorAll('[aria-controls]'));
                    for (const control of controls) {
                        const content = target.ownerDocument.getElementById(control.getAttribute('aria-controls'));
                        if (content?.matches(SELECTORS.content)) collect(content);
                    }
                }
            }
        }
        schedule();
    });

    function start() {
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'id', 'hidden', 'style', 'aria-hidden', 'aria-expanded', 'aria-controls',
                'disabled', 'aria-disabled', 'data-virtual-list-item-key']
        });
        discover(document.body);
        // Existing rows may already be measured at document-idle or on re-enable.
        for (const candidate of pending) {
            if (candidate.matches(SELECTORS.block)) seen.set(candidate, messageKey(candidate));
        }
        schedule();
    }

    function onClick(event) {
        if (!(event.target instanceof Element) || event.target === automaticTarget ||
            event.target.closest(SELECTORS.content)) return;
        const block = event.target.closest(SELECTORS.block);
        const panel = block && nativePanel(block);
        if (!panel || !(panel.title.contains(event.target) || event.target === panel.header)) {
            // A manual expansion can create its target after this capture listener.
            // Protect only this control and ID, never an unrelated enclosing group.
            const control = event.target.closest('[aria-controls]');
            if (control) handled.set(control, control.getAttribute('aria-controls'));
            return;
        }
        handled.set(panel.owner, panel.identity);
        if (panel.key) {
            if (panel.contents.some(visible)) manualOpen.delete(panel.key);
            else manualOpen.add(panel.key);
        }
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
                pending.clear();
            }
            if (canRefresh) registerMenu();
        });
    }

    function init() {
        // Read-only diagnostic for checking local-file loading without extension access.
        document.documentElement.setAttribute('data-deepseek-collapse-think-version', '2.7.0');
        // Listen even while disabled, so enabling does not override manual choices.
        document.addEventListener('click', onClick, true);
        registerMenu();
        if (enabled) start();
    }

    // document-idle can run before or after load. DOM readiness is sufficient.
    if (document.body) init();
    else document.addEventListener('DOMContentLoaded', init, { once: true });
})();
