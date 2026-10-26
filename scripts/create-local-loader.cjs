const { readFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const root = resolve(__dirname, '..');
const source = resolve(root, 'deepseek-collapse-think.user.js');
const header = readFileSync(source, 'utf8').match(/^\/\/ ==UserScript==[\s\S]*?^\/\/ ==\/UserScript==/m)?.[0];
if (!header) throw new Error('Userscript metadata header not found');

// Preserve name/namespace and grants so this replaces the installed copy.
const loader = header.replace('// ==/UserScript==', [
    '// @updateURL    none',
    '// @downloadURL  none',
    `// @require      ${pathToFileURL(source).href}`,
    '// ==/UserScript=='
].join('\n'));
const destination = resolve(root, '.local', 'deepseek-collapse-think-loader.user.js');
mkdirSync(resolve(root, '.local'), { recursive: true });
writeFileSync(destination, `${loader}\n\n// Logic is loaded from the local file above. Do not paste a second copy here.\n`);
console.log(destination);
