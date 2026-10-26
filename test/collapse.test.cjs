const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const source = readFileSync(process.env.SCRIPT_PATH || 'deepseek-collapse-think.user.js', 'utf8');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const markup = (open = true) => `<div class="_74c0879"><div><div class="_5ab5d64" role="button">Think</div></div>${open ? '<div class="ds-think-content">Reasoning</div>' : ''}</div>`;

async function setup(t, html = markup(), enabled = true) {
    const dom = new JSDOM(`<body>${html}</body>`, { url: 'https://chat.deepseek.com/a/chat/test', runScripts: 'outside-only', pretendToBeVisual: true });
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
        const toggle = event.target.closest('._5ab5d64, [aria-controls]');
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
