const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const source = readFileSync(process.env.SCRIPT_PATH || 'deepseek-collapse-think.user.js', 'utf8');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const markup = (open = true) => `<div class="_74c0879"><div><div class="_5ab5d64" role="button">Think</div></div>${open ? '<div class="ds-think-content">Reasoning</div>' : ''}</div>`;
const virtualMessage = (open = true, key = '4') =>
    `<article data-virtual-list-item-key="${key}">${markup(open).replace('<div><div class="_5ab5d64"', '<div class="_245c867"><div class="_5ab5d64"')}<div class="ds-assistant-message-main-content">Answer</div></article>`;

async function setup(t, html = markup(), enabled = true) {
    const dom = new JSDOM(`<body>${html}</body>`, { url: 'https://chat.deepseek.com/a/chat/s/test', runScripts: 'outside-only', pretendToBeVisual: true });
    t.after(() => dom.window.close());
    const { window: w } = dom;
    // jsdom has no layout; model visible vs hidden elements explicitly.
    w.HTMLElement.prototype.getClientRects = function() {
        return this.isConnected && !this.closest('[hidden], [style="display: none;"]') ? [{}] : [];
    };
    const menus = new Map();
    w.GM_getValue = () => enabled;
    w.GM_setValue = (_, value) => { enabled = value; };
    w.GM_registerMenuCommand = (name, fn) => { menus.set(name, fn); return name; };
    w.GM_unregisterMenuCommand = id => menus.delete(id);
    w.alert = () => {};
    let clicks = 0;
    w.document.addEventListener('click', event => {
        const toggle = event.target.closest('._245c867, ._5ab5d64, [aria-controls]');
        if (!toggle) return;
        clicks++;
        const block = toggle.closest('._74c0879') || toggle.parentElement;
        const content = block.querySelector('.ds-think-content');
        if (content) block.querySelectorAll('.ds-think-content').forEach(node => node.remove());
        else block.insertAdjacentHTML('beforeend', '<div class="ds-think-content">Reasoning</div>');
        if (toggle.hasAttribute('aria-expanded')) toggle.setAttribute('aria-expanded', String(!content));
    });
    w.eval(source);
    await delay(650);
    return { w, menus, clicks: () => clicks };
}

test('collapses expanded content but never opens an already collapsed block', async t => {
    const app = await setup(t, markup() + markup(false));
    assert.equal(app.clicks(), 1);
    assert.equal(app.w.document.querySelectorAll('.ds-think-content').length, 0);
});

test('manual expansion survives new blocks and delayed scans', async t => {
    const app = await setup(t);
    app.w.document.querySelector('._5ab5d64').click();
    await delay(1100);
    app.w.document.body.insertAdjacentHTML('beforeend', markup());
    await delay(200);
    assert.ok(app.w.document.querySelector('._74c0879 .ds-think-content'));
    assert.equal(app.w.document.querySelectorAll('.ds-think-content').length, 1);
});

test('new block within one second of automatic click is still handled', async t => {
    const app = await setup(t);
    app.w.document.body.insertAdjacentHTML('beforeend', markup());
    await delay(200);
    assert.equal(app.clicks(), 2);
});

test('semantic controls survive changed hashed classes', async t => {
    const app = await setup(t, '<section><button aria-controls="reason" aria-expanded="true">Reasoning</button><div id="reason" class="ds-think-content">Text</div></section>');
    assert.equal(app.clicks(), 1);
});

test('unknown structures and hidden content are left alone', async t => {
    const app = await setup(t, '<section><button>Unrelated</button><div class="ds-think-content">Text</div></section>' + markup().replace('class="ds-think-content"', 'class="ds-think-content" hidden'));
    assert.equal(app.clicks(), 0);
});

test('late content and SPA replacement are discovered without history patches', async t => {
    const app = await setup(t, markup(false));
    assert.equal(app.clicks(), 0);
    app.w.document.querySelector('._74c0879').insertAdjacentHTML('beforeend', '<div class="ds-think-content">Later</div>');
    await delay(200);
    assert.equal(app.clicks(), 1);
    app.w.history.pushState({}, '', '/new-route');
    app.w.document.body.innerHTML = markup();
    await delay(200);
    assert.equal(app.clicks(), 2);
});

test('disabled mode and menu toggles take effect without reload', async t => {
    const app = await setup(t, markup(), false);
    assert.equal(app.clicks(), 0);
    [...app.menus.values()][0]();
    await delay(200);
    assert.equal(app.clicks(), 1);
    [...app.menus.values()][0]();
    app.w.document.body.insertAdjacentHTML('beforeend', markup());
    await delay(200);
    assert.equal(app.clicks(), 1);
});

test('manually opening an initially collapsed block protects it', async t => {
    const promise = setup(t, markup(false));
    const app = await promise;
    app.w.document.querySelector('._5ab5d64').click();
    await delay(250);
    assert.equal(app.clicks(), 1);
    assert.ok(app.w.document.querySelector('.ds-think-content'));
});

test('hidden reasoning is processed when it becomes visible', async t => {
    const app = await setup(t, markup().replace('class="ds-think-content"', 'class="ds-think-content" hidden'));
    assert.equal(app.clicks(), 0);
    app.w.document.querySelector('.ds-think-content').hidden = false;
    await delay(200);
    assert.equal(app.clicks(), 1);
});

test('continuous text updates do not prevent collapse or trigger repeated clicks', async t => {
    const app = await setup(t, '');
    app.w.document.body.insertAdjacentHTML('beforeend', markup());
    const content = app.w.document.querySelector('.ds-think-content');
    const interval = setInterval(() => { content.textContent += '.'; }, 10);
    t.after(() => clearInterval(interval));
    await delay(300);
    assert.equal(app.clicks(), 1);
});

test('unresponsive controls are attempted only once', async t => {
    const app = await setup(t, '');
    app.w.document.body.insertAdjacentHTML('beforeend', markup());
    const toggle = app.w.document.querySelector('._5ab5d64');
    let attempts = 0;
    toggle.click = () => { attempts++; };
    await delay(200);
    toggle.setAttribute('aria-expanded', 'true');
    app.w.document.querySelector('.ds-think-content').textContent += 'More';
    await delay(200);
    assert.equal(attempts, 1);
});

test('ambiguous or explicitly collapsed controls are not clicked', async t => {
    const html = markup().replace('role="button"', 'aria-expanded="false"') + markup().replace('Think</div>', 'Think</div><div class="_5ab5d64">Other</div>');
    const app = await setup(t, html);
    assert.equal(app.clicks(), 0);
});

test('one header can collapse multiple reasoning fragments in the same block', async t => {
    const app = await setup(t, markup().replace('Reasoning</div>', 'Reasoning</div><div class="ds-think-content">Second fragment</div>'));
    assert.equal(app.clicks(), 1);
    assert.equal(app.w.document.querySelectorAll('.ds-think-content').length, 0);
});

test('a click on an unrelated ARIA control does not protect a Think block', async t => {
    const app = await setup(t, markup(false).replace('Think</div>', 'Think</div><button aria-controls="other">Other</button>'));
    const block = app.w.document.querySelector('._74c0879');
    const unrelated = block.querySelector('[aria-controls]');
    // This control has its own handler and leaves the Think state untouched.
    unrelated.addEventListener('click', event => event.stopPropagation());
    unrelated.click();
    block.insertAdjacentHTML('beforeend', '<div class="ds-think-content">Reasoning</div>');
    await delay(200);
    assert.equal(app.clicks(), 1);
    assert.equal(block.querySelector('.ds-think-content'), null);
});

test('a temporarily disabled known control is handled when enabled', async t => {
    const app = await setup(t, markup().replace('role="button"', 'role="button" aria-disabled="true"'));
    assert.equal(app.clicks(), 0);
    app.w.document.querySelector('._5ab5d64').removeAttribute('aria-disabled');
    await delay(200);
    assert.equal(app.clicks(), 1);
});

test('an ARIA target is discovered when its id is assigned after rendering', async t => {
    const app = await setup(t, '<section><button aria-controls="reason" aria-expanded="true">Reasoning</button><div class="ds-think-content">Text</div></section>');
    assert.equal(app.clicks(), 0);
    app.w.document.querySelector('.ds-think-content').id = 'reason';
    await delay(200);
    assert.equal(app.clicks(), 1);
});

test('nested structural and ARIA matches attempt the same control only once', async t => {
    const app = await setup(t, '');
    app.w.document.body.insertAdjacentHTML('beforeend',
        '<section class="_74c0879"><div><button class="_5ab5d64" aria-controls="nested" aria-expanded="true">Think</button><div id="nested" class="ds-think-content">First fragment</div></div><div class="ds-think-content">Second fragment</div></section>');
    const toggle = app.w.document.querySelector('button');
    let attempts = 0;
    toggle.click = () => { attempts++; };
    await delay(200);
    assert.equal(attempts, 1);
});

test('distinct ARIA controls sharing a parent are handled independently', async t => {
    const app = await setup(t, '');
    app.w.document.body.insertAdjacentHTML('beforeend',
        '<section><button aria-controls="first" aria-expanded="true">First</button><div id="first" class="ds-think-content">First reasoning</div><button aria-controls="second" aria-expanded="true">Second</button><div id="second" class="ds-think-content">Second reasoning</div></section>');
    const attempts = [];
    for (const toggle of app.w.document.querySelectorAll('button')) {
        toggle.click = () => {
            const id = toggle.getAttribute('aria-controls');
            attempts.push(id);
            app.w.document.getElementById(id).hidden = true;
            toggle.setAttribute('aria-expanded', 'false');
        };
    }
    await delay(200);
    assert.deepEqual(attempts.sort(), ['first', 'second']);
});

test('manually opening a Think block by clicking its outer header is respected', async t => {
    const app = await setup(t, virtualMessage(false));
    assert.equal(app.clicks(), 0);
    app.w.document.querySelector('._245c867').click();
    await delay(200);
    assert.equal(app.clicks(), 1);
    assert.ok(app.w.document.querySelector('.ds-think-content'));
});

test('a manual choice follows a remounted message key within its conversation', async t => {
    const app = await setup(t, virtualMessage());
    assert.equal(app.clicks(), 1);
    app.w.document.querySelector('._5ab5d64').click();
    assert.equal(app.clicks(), 2);
    app.w.document.body.innerHTML = virtualMessage() + virtualMessage(true, '5');
    await delay(200);
    assert.equal(app.clicks(), 3);
    assert.ok(app.w.document.querySelector('[data-virtual-list-item-key="4"] .ds-think-content'));
    assert.equal(app.w.document.querySelector('[data-virtual-list-item-key="5"] .ds-think-content'), null);
});

test('the same message key in a different conversation still collapses automatically', async t => {
    const app = await setup(t, virtualMessage());
    assert.equal(app.clicks(), 1);
    app.w.document.querySelector('._5ab5d64').click();
    assert.equal(app.clicks(), 2);
    app.w.history.pushState({}, '', '/a/chat/s/another');
    app.w.document.body.innerHTML = virtualMessage();
    await delay(200);
    assert.equal(app.clicks(), 3);
    assert.equal(app.w.document.querySelector('.ds-think-content'), null);
});

test('an ARIA control still works when the known wrapper remains but its title is renamed', async t => {
    const html = '<section class="_74c0879"><button aria-controls="reason" aria-expanded="true">Think</button><div id="reason" class="ds-think-content">Reasoning</div></section>';
    const app = await setup(t, html);
    assert.equal(app.clicks(), 1);
    assert.equal(app.w.document.querySelector('.ds-think-content'), null);
});

test('a manual ARIA click is respected before the expanded attribute is assigned', async t => {
    const html = '<section><button aria-controls="reason">Think</button><div id="reason" class="ds-think-content" hidden>Reasoning</div></section>';
    const app = await setup(t, html);
    const control = app.w.document.querySelector('button');
    control.addEventListener('click', event => {
        event.stopPropagation();
        control.setAttribute('aria-expanded', 'true');
        app.w.document.getElementById('reason').hidden = false;
    }, { once: true });
    assert.equal(app.clicks(), 0);
    control.click();
    await delay(200);
    assert.equal(app.clicks(), 0);
    assert.equal(control.getAttribute('aria-expanded'), 'true');
    assert.equal(app.w.document.getElementById('reason').hidden, false);
});

test('a reused ARIA control handles a different reasoning target', async t => {
    const html = '<section><button aria-controls="first" aria-expanded="true">Think</button><div id="first" class="ds-think-content">First reasoning</div></section>';
    const app = await setup(t, html);
    assert.equal(app.clicks(), 1);
    const control = app.w.document.querySelector('button');
    control.parentElement.insertAdjacentHTML('beforeend', '<div id="second" class="ds-think-content">Second reasoning</div>');
    control.setAttribute('aria-controls', 'second');
    control.setAttribute('aria-expanded', 'true');
    await delay(200);
    assert.equal(app.clicks(), 2);
    assert.equal(app.w.document.getElementById('second'), null);
});

test('a recycled native block uses its current key and a manual close clears the original preference', async t => {
    const app = await setup(t, virtualMessage(false));
    const { document, history } = app.w;
    const message = document.querySelector('[data-virtual-list-item-key]');
    const block = message.querySelector('._74c0879');
    const toggle = block.querySelector('._245c867');

    toggle.click();
    assert.equal(app.clicks(), 1);
    assert.ok(block.querySelector('.ds-think-content'));

    message.dataset.virtualListItemKey = '5';
    await delay(200);
    assert.equal(app.clicks(), 2);
    assert.equal(block.querySelector('.ds-think-content'), null);

    history.pushState({}, '', '/a/chat/s/another');
    message.dataset.virtualListItemKey = '4';
    block.insertAdjacentHTML('beforeend', '<div class="ds-think-content">Another conversation</div>');
    await delay(200);
    assert.equal(app.clicks(), 3);

    history.pushState({}, '', '/a/chat/s/test');
    block.insertAdjacentHTML('beforeend', '<div class="ds-think-content">Original conversation</div>');
    await delay(200);
    assert.equal(app.clicks(), 3);
    assert.ok(block.querySelector('.ds-think-content'));

    toggle.click();
    assert.equal(app.clicks(), 4);
    document.body.innerHTML = virtualMessage();
    await delay(200);
    assert.equal(app.clicks(), 5);
    assert.equal(document.querySelector('.ds-think-content'), null);
});

test('a known title that explicitly targets non-reasoning content is not clicked', async t => {
    const html = '<section class="_74c0879"><button class="_5ab5d64" aria-controls="summary" aria-expanded="true">Think</button><div class="ds-think-content">Reasoning</div><div id="summary">Summary</div></section>';
    const app = await setup(t, html);
    assert.equal(app.clicks(), 0);
});

test('two controls explicitly targeting the same native reasoning content are skipped', async t => {
    const html = '<section class="_74c0879"><button class="_5ab5d64" aria-controls="reason" aria-expanded="true">Think</button><button aria-controls="reason" aria-expanded="true">Other control</button><div id="reason" class="ds-think-content">Reasoning</div></section>';
    const app = await setup(t, html);
    assert.equal(app.clicks(), 0);
});

test('a nested semantic control and a native title targeting the same content are ambiguous', async t => {
    const html = '<section class="_74c0879"><button class="_5ab5d64" aria-controls="nested" aria-expanded="true">Think</button><div><button aria-controls="nested" aria-expanded="true">Other control</button><div id="nested" class="ds-think-content">Reasoning</div></div><div class="ds-think-content">Other fragment</div></section>';
    const app = await setup(t, html);
    assert.equal(app.clicks(), 0);
});

test('a manual ARIA expansion can mount its target for the first time', async t => {
    const app = await setup(t, '<section><button aria-controls="late" aria-expanded="false">Think</button></section>', false);
    const toggle = app.w.document.querySelector('button');
    toggle.addEventListener('click', event => {
        event.stopPropagation();
        toggle.setAttribute('aria-expanded', 'true');
        toggle.parentElement.insertAdjacentHTML('beforeend', '<div id="late" class="ds-think-content">Reasoning</div>');
    }, { once: true });
    toggle.click();
    [...app.menus.values()][0]();
    await delay(200);
    assert.ok(app.w.document.getElementById('late'));
    assert.equal(app.clicks(), 0);
});

test('late native collapse preserves a visible answer only if the list has not scrolled', async t => {
    const scenarios = [
        { name: 'stationary reader', start: 200, expected: 140 },
        { name: 'external scroll between frames', start: 200, external: 225, expected: 225 },
        { name: 'already at the bottom', start: 500, expected: 500 }
    ];
    for (const { name, start, external, expected } of scenarios) {
        await t.test(name, async subtest => {
            const html = '<div class="ds-virtual-list">' +
                virtualMessage().replace('_5ab5d64" role', '_5ab5d64" hidden role') +
                '</div>';
            const app = await setup(subtest, html);
            const doc = app.w.document;
            const list = doc.querySelector('.ds-virtual-list');
            const block = doc.querySelector('._74c0879');
            const answer = doc.querySelector('.ds-assistant-message-main-content');
            Object.defineProperties(list, {
                clientHeight: { value: 500 },
                scrollHeight: { value: 1000 }
            });
            list.scrollTop = start;
            list.getBoundingClientRect = () => ({ top: 50, bottom: 550 });
            block.getBoundingClientRect = () => ({ top: 20 });
            answer.getBoundingClientRect = () => {
                const thinkHeight = block.querySelector('.ds-think-content') ? 60 : 0;
                const top = 50 + 100 + start - list.scrollTop + thinkHeight;
                return { top, bottom: top + 120, height: 120 };
            };
            const before = answer.getBoundingClientRect().top;
            const frames = [];
            app.w.requestAnimationFrame = callback => frames.push(callback);
            assert.equal(app.clicks(), 0);
            doc.querySelector('._5ab5d64').hidden = false;
            await delay(200);
            assert.equal(app.clicks(), 1);

            if (external !== undefined) {
                assert.equal(frames.length, 1);
                frames.shift()();
                list.scrollTop = external;
            }
            while (frames.length) frames.shift()();
            assert.equal(list.scrollTop, expected);
            if (name === 'stationary reader') assert.equal(answer.getBoundingClientRect().top, before);
        });
    }
});

test('a transient fragment removed before observer delivery does not interrupt new replies', async t => {
    const app = await setup(t, '');
    const doc = app.w.document;
    const fragment = doc.createElement('div');
    fragment.className = 'ds-think-content';
    fragment.id = 'transient';
    doc.body.append(fragment);
    fragment.remove();
    doc.body.insertAdjacentHTML('beforeend', markup());
    await delay(200);
    assert.equal(app.clicks(), 1);
});
