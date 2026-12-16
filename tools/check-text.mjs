// Checks that every ported MDX page in build/ preserves all text from its archived HTML page.
// usage: node tools/check-text.mjs [<build dir>]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const archRoot = path.join(root, 'archive');
const buildDir = path.resolve(root, process.argv[2] || 'build');

const readMaybeGz = (p) => {
  const b = fs.readFileSync(p);
  return (b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b).toString('utf8');
};

const attr = (n, name) => n?.attrs?.find((a) => a.name === name)?.value;
const hasClass = (n, c) => (attr(n, 'class') || '').split(/\s+/).includes(c);
function* walk(n) {
  yield n;
  for (const c of n.childNodes || []) yield* walk(c);
}
const find = (n, pred) => {
  for (const x of walk(n)) if (pred(x)) return x;
  return null;
};

const norm = (s) => s.replace(/\s+/g, '');

function textFromNode(n) {
  if (!n) return '';
  if (n.nodeName === '#text') return n.value;
  if (n.nodeName === '#comment') return '';
  const tag = n.tagName;
  if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'iframe') return '';
  if (hasClass(n, 'netcafe-extra')) return '';
  return (n.childNodes || []).map(textFromNode).join('');
}

const CHECK_LIST = [
  { rel: 'index.html', docId: 'index', pred: (x) => x.tagName === 'div' && attr(x, 'id') === 'wrap' },
  { rel: 'starting/index.html', docId: 'starting', pred: (x) => x.tagName === 'div' && hasClass(x, 'platform_select') },
  { rel: 'starting/ps4.html', docId: 'starting/ps4', pred: (x) => x.tagName === 'div' && hasClass(x, 'wrapper') },
  { rel: 'starting/ps3.html', docId: 'starting/ps3', pred: (x) => x.tagName === 'div' && hasClass(x, 'wrapper') },
  { rel: 'starting/win.html', docId: 'starting/win', pred: (x) => x.tagName === 'div' && hasClass(x, 'wrapper') },
  { rel: 'starting/netcafe.html', docId: 'starting/netcafe', pred: (x) => x.tagName === 'div' && hasClass(x, 'wrapper') },
];

const failures = [];
let checked = 0;

for (const item of CHECK_LIST) {
  const builtHtml = path.join(buildDir, item.docId + '.html');
  if (!fs.existsSync(builtHtml)) {
    failures.push(`${item.rel}: missing built file ${path.relative(root, builtHtml)}`);
    continue;
  }
  const archDoc = parse(readMaybeGz(path.join(archRoot, item.rel)));
  const archNode = find(archDoc, item.pred);
  const want = norm(textFromNode(archNode));
  const builtDoc = parse(fs.readFileSync(builtHtml, 'utf8'));
  const builtNode = find(builtDoc, (x) => x.tagName === 'div' && (hasClass(x, 'ddon-lp-page') || hasClass(x, 'ddon-starting-page')));
  const got = norm(textFromNode(builtNode));
  if (!want) continue;
  checked++;
  if (want !== got && !got.includes(want)) {
    let i = 0;
    while (i < want.length && i < got.length && want[i] === got[i]) i++;
    failures.push(`${item.rel}: text mismatch at ${i} (want=${want.length}, got=${got.length}):\n  want: ${want.slice(Math.max(0, i - 15), i + 35)}\n  got : ${got.slice(Math.max(0, i - 15), i + 35)}`);
  }
}

if (failures.length) {
  console.error(`check-text: ${failures.length} failure(s):`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(`check-text: ok (${checked} archived pages preserve their text)`);
