// Builds a password-protected, read-only file browser for the client at /client-files/
// Runs after the site build (see "build" in package.json). Pure static HTML/JS — no PHP on the server.
//
//  /client-files/index.html          → the browser UI
//  /client-files/source/...          → copies of the source code (src/, config files)
//  Live website files are read straight from the site itself (/index.html, /assets/...).
//
// Protection: the folder is locked with cPanel "Directory Privacy" (username + password),
// set up once on the server. This script never writes an .htaccess into client-files, so the
// server-side protection is never overwritten by a deploy.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'client-files');
const SOURCE_OUT = path.join(OUT, 'source');

const SOURCE_ITEMS = ['src', 'package.json', 'tailwind.config.js', 'README.md'];
const SKIP = new Set(['client-files', 'node_modules', '.git']);

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }

function walk(dir, base, urlPrefix) {
  const out = [];
  for (const name of fs.readdirSync(dir).sort((a, b) => a.localeCompare(b))) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    const rel = base ? `${base}/${name}` : name;
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      out.push({ n: name, t: 'd', c: walk(full, rel, urlPrefix) });
    } else {
      out.push({ n: name, t: 'f', s: st.size, m: st.mtimeMs, u: urlPrefix + rel.split('/').map(encodeURIComponent).join('/') });
    }
  }
  // folders first
  return out.sort((a, b) => (a.t === b.t ? 0 : a.t === 'd' ? -1 : 1));
}

function copySource(item) {
  const from = path.join(ROOT, item);
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, path.join(SOURCE_OUT, item), { recursive: true });
}

rmrf(OUT);
fs.mkdirSync(SOURCE_OUT, { recursive: true });
SOURCE_ITEMS.forEach(copySource);

const tree = [
  { n: 'Website (live files)', t: 'd', live: true, c: walk(DIST, '', '/') },
  { n: 'Source code', t: 'd', c: walk(SOURCE_OUT, '', '/client-files/source/') },
];

const built = new Date().toISOString();
const html = fs.readFileSync(path.join(__dirname, 'file-browser.template.html'), 'utf8')
  .replace('/*__TREE__*/null', () => JSON.stringify(tree).replace(/</g, '\\u003c'))
  .replace('__BUILT__', () => built);

fs.writeFileSync(path.join(OUT, 'index.html'), html);

let files = 0;
(function count(n) { n.forEach(x => (x.t === 'f' ? files++ : count(x.c))); })(tree);
console.log(`File browser → dist/client-files/ (${files} files)`);
