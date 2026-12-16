// Generates docs/, static/img/, src/css/starting.generated.css, src/data/dates.generated.json,
// and sidebars.generated.json from archive/ (falling back to recovered/).
// usage: node tools/port.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const archRoot = path.join(root, 'archive');
const recRoot = path.join(root, 'recovered');
const docsDir = path.join(root, 'docs');
const staticDir = path.join(root, 'static');
const imgOutDir = path.join(staticDir, 'img');
const cssOutPath = path.join(root, 'src', 'css', 'starting.generated.css');
const datesOutPath = path.join(root, 'src', 'data', 'dates.generated.json');
const sidebarsOutPath = path.join(root, 'sidebars.generated.json');

const baseUrl = (process.env.DDON_STARTING_BASE_URL || '/ddon-starting/').replace(/\/?$/, '/');
const membersWebBase = 'https://ddon-research.github.io/ddon-members/';
const manualWebBase = 'https://ddon-research.github.io/ddon-manual/';
const shopWebBase = 'https://ddon-research.github.io/ddon-shop/';

const readMaybeGzBuf = (p) => {
  const b = fs.readFileSync(p);
  return b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b;
};
const readMaybeGz = (p) => readMaybeGzBuf(p).toString('utf8');

const attr = (n, name) => n?.attrs?.find((a) => a.name.toLowerCase() === name.toLowerCase())?.value;

function parseSources() {
  const map = new Map();
  const p = path.join(archRoot, 'SOURCES.tsv');
  if (!fs.existsSync(p)) return map;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [archPath, host, ts, url] = line.split('\t');
    if (archPath) map.set(archPath.replace(/\\/g, '/'), { host, ts, url });
  }
  return map;
}

function formatCaptured(ts) {
  if (!ts || ts.length < 8) return '';
  return `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
}

const copiedImages = new Set();
const missingAssets = new Set();

function resolveAsset(rawPath, fromRel = '') {
  if (!rawPath) return { missing: true };
  let clean = rawPath.trim().split('?')[0].split('#')[0];
  clean = clean.replace(/^https?:\/\/(?:bimg|www)\.dd-on\.jp\//i, '/');
  clean = clean.replace(/^https?:\/\/members\.dd-on\.jp\//i, '/');
  let rel;
  if (clean.startsWith('/')) {
    rel = path.posix.normalize(clean.slice(1));
  } else {
    const dir = fromRel.includes('/') ? path.posix.dirname(fromRel) : '';
    rel = path.posix.normalize(dir ? `${dir}/${clean}` : clean);
  }
  if (rel.startsWith('..')) return { missing: true, rel };
  const inArch = path.join(archRoot, rel);
  if (fs.existsSync(inArch)) return { abs: inArch, rel, missing: false };
  const inRec = path.join(recRoot, rel);
  if (fs.existsSync(inRec)) return { abs: inRec, rel, missing: false };
  return { rel, missing: true };
}

function copyAsset(res) {
  if (!res || res.missing || !res.abs) return;
  if (copiedImages.has(res.rel)) return;
  const dst = path.join(imgOutDir, res.rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, readMaybeGzBuf(res.abs));
  copiedImages.add(res.rel);
}

// Rewrites CSS url(...) references and safely scopes rules under scopeSel so global resets never affect Docusaurus navbar.
function rewriteAndScopeCss(rawCss, cssRel, scopeSel, isLp = false) {
  let css = rawCss.replace(/^\uFEFF/, '').replace(/@charset\s+"[^"]*";\s*/gi, '').replace(/@gothic\s*\(\);?/g, '');
  css = css.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, (full, rawUrl) => {
    const u = rawUrl.trim();
    if (!u || u.startsWith('data:')) return full;
    const res = resolveAsset(u, cssRel);
    if (!res.missing) {
      copyAsset(res);
      return `url(/img/${res.rel})`;
    }
    missingAssets.add(res.rel || u);
    return 'none';
  });

  function scopeBlock(input) {
    let out = '';
    let i = 0;
    while (i < input.length) {
      while (i < input.length && /\s/.test(input[i])) out += input[i++];
      if (i >= input.length) break;
      if (input.startsWith('/*', i)) {
        const end = input.indexOf('*/', i + 2);
        const to = end === -1 ? input.length : end + 2;
        out += input.slice(i, to);
        i = to;
        continue;
      }
      if (input[i] === '@') {
        // @media, @keyframes, @supports, @font-face, etc.
        let j = i;
        while (j < input.length && input[j] !== '{' && input[j] !== ';') j++;
        if (input[j] === ';') {
          out += input.slice(i, j + 1);
          i = j + 1;
          continue;
        }
        const atHead = input.slice(i, j).trim();
        let depth = 1;
        let k = j + 1;
        while (k < input.length && depth > 0) {
          if (input[k] === '{') depth++;
          else if (input[k] === '}') depth--;
          k++;
        }
        const inner = input.slice(j + 1, k - 1);
        if (/^@(?:-\w+-)?keyframes\b/i.test(atHead) || /^@font-face\b/i.test(atHead)) {
          out += `${atHead}{${inner}}`;
        } else {
          out += `${atHead}{${scopeBlock(inner)}}`;
        }
        i = k;
        continue;
      }
      const brace = input.indexOf('{', i);
      if (brace === -1) {
        out += input.slice(i);
        break;
      }
      const rawSel = input.slice(i, brace).trim();
      let depth = 1;
      let k = brace + 1;
      while (k < input.length && depth > 0) {
        if (input[k] === '{') depth++;
        else if (input[k] === '}') depth--;
        k++;
      }
      const body = input.slice(brace + 1, k - 1);
      const scopedSel = rawSel
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          if (s === 'html' || s === 'body' || s === ':root') return scopeSel;
          if (/^(?:html|body)\s+/i.test(s)) return s.replace(/^(?:html|body)\s+/i, `${scopeSel} `);
          if (s.startsWith(scopeSel)) return s;
          return `${scopeSel} ${s}`;
        })
        .join(', ');
      out += `${scopedSel}{${body}}`;
      i = k;
    }
    return out;
  }

  let scoped = scopeBlock(css);
  if (isLp) {
    scoped += `
${scopeSel} { position: relative; min-height: 100vh; background-color: #090807; color: #fff; font-size: 14px; line-height: 1.5; }
${scopeSel} .lazyload { opacity: 1 !important; background-repeat: no-repeat; background-position: center center; }
${scopeSel} #what .contents .catch,
${scopeSel} #what .contents .read,
${scopeSel} #job .contents .title,
${scopeSel} #job .contents .chara,
${scopeSel} #job .contents .read,
${scopeSel} #job .contents .ss,
${scopeSel} #story .contents .main,
${scopeSel} #story .contents .catch,
${scopeSel} #story .contents .voice,
${scopeSel} #story .contents .voice1,
${scopeSel} #story .contents .voice2,
${scopeSel} #world .contents,
${scopeSel} #world li,
${scopeSel} #movie h2 { background-repeat: no-repeat; background-position: center center; }
${scopeSel} #hd li.capcom img,
${scopeSel} #hd li.cog img { width: auto; max-width: 100%; height: auto; }
`;
  }
  return scoped;
}

function rewriteHref(rawHref, fromDocId) {
  const u = (rawHref || '').trim();
  if (!u || u === '#' || u.startsWith('#') || u.startsWith('javascript:')) return { kind: 'hash', to: u };
  // Internal starting/ paths
  if (/^(?:https?:\/\/(?:www|bimg)\.dd-on\.jp)?\/?starting(?:\/|$)/i.test(u) || /^(?:ps3|ps4|win|netcafe)\.html(?:[?#]|$)/i.test(u)) {
    const clean = u
      .replace(/^https?:\/\/(?:www|bimg)\.dd-on\.jp/i, '')
      .split('#');
    const frag = clean[1] ? `#${clean[1]}` : '';
    let p = clean[0].split('?')[0].replace(/^\//, '');
    if (!p.startsWith('starting/') && p !== 'starting') p = `starting/${p}`;
    p = p.replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '').replace(/\/$/, '');
    return { kind: 'link', to: `/${p || 'starting'}${frag}` };
  }
  if (/^https?:\/\/members\.dd-on\.jp(?::80)?(\/.*)?$/i.test(u)) {
    const m = /^https?:\/\/members\.dd-on\.jp(?::80)?(\/[^?#]*)?([?#].*)?$/i.exec(u);
    const p = m?.[1] || '/';
    const tail = m?.[2] || '';
    if (p.startsWith('/manual')) return { kind: 'external', to: `${manualWebBase}${p.replace(/^\/manual\/?/, '')}${tail}` };
    if (p.startsWith('/shop')) return { kind: 'external', to: `${shopWebBase}${p.replace(/^\/shop\/?/, '')}${tail}` };
    return { kind: 'external', to: `${membersWebBase}${p.replace(/^\//, '')}${tail}` };
  }
  if (/^https?:\/\/youtu\.be\/|^https?:\/\/(?:www\.)?youtube\.com\/watch/i.test(u)) {
    return { kind: 'external', to: u };
  }
  if (/^https?:\/\//i.test(u) || u.startsWith('//')) {
    const full = u.startsWith('//') ? `https:${u}` : u;
    return { kind: 'external', to: `https://web.archive.org/web/*/${full}` };
  }
  return { kind: 'external', to: u };
}

function escapeText(s) {
  return /[{}`<>*_~\[\]]/.test(s) ? `{${JSON.stringify(s)}}` : s;
}

function styleObjFromString(cssText) {
  const obj = {};
  for (const decl of cssText.split(';')) {
    const colon = decl.indexOf(':');
    if (colon === -1) continue;
    const rawProp = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (!rawProp || !val) continue;
    const prop = rawProp.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    obj[prop] = val;
  }
  return obj;
}

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr']);
const SKIP_TAGS = new Set(['script', 'style', 'noscript']);

function serializeNode(node, ctx) {
  if (!node) return '';
  if (node.nodeName === '#comment') return '';
  if (node.nodeName === '#text') {
    const raw = (node.value || '').replace(/\r?\n/g, ' ');
    if (!raw) return '';
    if (!raw.trim()) return ' ';
    return escapeText(raw);
  }
  let tag = (node.tagName || '').toLowerCase();
  if (!tag || SKIP_TAGS.has(tag)) return '';
  if (tag === 'heaer') tag = 'header'; // typo in original archive/index.html

  const id = attr(node, 'id') || '';
  const cls = attr(node, 'class') || '';

  // Live YouTube embed replacement on landing page
  if (ctx.isLp && id === 'player' && attr(node, 'data-youtubeid')) {
    const vid = attr(node, 'data-youtubeid');
    return `<div id="player"><iframe src="https://www.youtube-nocookie.com/embed/${vid}?rel=0" title="Dragon's Dogma Online Game Introduction Movie" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" /></div>`;
  }

  // Empty background-video placeholder on landing page
  if (ctx.isLp && id === 'bg-video') return '';

  // Scroll-to-top anchor on starting/* pages
  if (!ctx.isLp && tag === 'a' && cls.split(/\s+/).includes('btn_top')) {
    return '<div className="btn_top" data-scroll-top="true" role="button" tabIndex={0} aria-label="Scroll to top" />';
  }

  // Platform switcher button href='#' or broken placeholder links
  if (tag === 'a') {
    const href = attr(node, 'href') || '';
    const rw = rewriteHref(href, ctx.docId);
    const children = (node.childNodes || []).map((c) => serializeNode(c, ctx)).join('');
    const title = attr(node, 'title');
    const rawStyle = attr(node, 'style');
    const aCls = cls ? ` className=${JSON.stringify(cls)}` : '';
    const aId = id ? ` id=${JSON.stringify(id)}` : '';
    const aTitle = title ? ` title=${JSON.stringify(title)}` : '';
    const aStyle = rawStyle ? ` style={${JSON.stringify(styleObjFromString(rawStyle))}}` : '';
    if (rw.kind === 'link') {
      return `<Link to=${JSON.stringify(rw.to)}${aId}${aCls}${aTitle}${aStyle}>${children}</Link>`;
    }
    const target = rw.kind === 'external' ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href=${JSON.stringify(rw.to)}${aId}${aCls}${aTitle}${aStyle}${target}>${children}</a>`;
  }

  if (tag === 'img') {
    const src = attr(node, 'src') || '';
    const res = resolveAsset(src, ctx.fromRel);
    if (res.missing) {
      missingAssets.add(res.rel || src);
      return '';
    }
    copyAsset(res);
    const props = [`src=${JSON.stringify(res.rel)}`];
    const alt = attr(node, 'alt');
    props.push(`alt=${JSON.stringify(alt ?? '')}`);
    for (const k of ['width', 'height', 'class']) {
      const v = attr(node, k);
      if (v) props.push(`${k === 'class' ? 'className' : k}=${JSON.stringify(v)}`);
    }
    const st = attr(node, 'style');
    if (st) props.push(`style={${JSON.stringify(styleObjFromString(st))}}`);
    return `<Img ${props.join(' ')} />`;
  }

  const attrsOut = [];
  const styleObj = {};
  const rawStyle = attr(node, 'style');
  if (rawStyle) Object.assign(styleObj, styleObjFromString(rawStyle));

  // Inline backgroundImage for .lazyload[data-original]
  const dataOrig = attr(node, 'data-original');
  if (dataOrig) {
    const res = resolveAsset(dataOrig, ctx.fromRel);
    if (!res.missing) {
      copyAsset(res);
      styleObj.backgroundImage = `url(${baseUrl}img/${res.rel})`;
    } else {
      missingAssets.add(res.rel || dataOrig);
    }
  }

  for (const a of node.attrs || []) {
    const k = a.name.toLowerCase();
    if (k === 'style' || k === 'data-original' || k === 'unselectable' || k.startsWith('on')) continue;
    if (k === 'class') {
      const cleaned = a.value.replace(/\blazyload\b/g, '').trim();
      if (cleaned) attrsOut.push(`className=${JSON.stringify(cleaned)}`);
    } else if (k === 'for') {
      attrsOut.push(`htmlFor=${JSON.stringify(a.value)}`);
    } else if (k === 'colspan') {
      attrsOut.push(`colSpan={${Number(a.value) || 1}}`);
    } else if (k === 'rowspan') {
      attrsOut.push(`rowSpan={${Number(a.value) || 1}}`);
    } else if (k === 'cellspacing' || k === 'cellpadding' || k === 'border') {
      attrsOut.push(`${k === 'cellspacing' ? 'cellSpacing' : k === 'cellpadding' ? 'cellPadding' : 'border'}=${JSON.stringify(a.value)}`);
    } else {
      attrsOut.push(`${a.name}=${JSON.stringify(a.value)}`);
    }
  }
  if (Object.keys(styleObj).length > 0) {
    attrsOut.push(`style={${JSON.stringify(styleObj)}}`);
  }

  const open = attrsOut.length ? `<${tag} ${attrsOut.join(' ')}` : `<${tag}`;
  if (VOID_TAGS.has(tag)) return `${open} />`;
  const inner = (node.childNodes || []).map((c) => serializeNode(c, ctx)).join('');
  return `${open}>${inner}</${tag}>`;
}

function findNode(n, pred) {
  if (!n) return null;
  if (pred(n)) return n;
  for (const c of n.childNodes || []) {
    const found = findNode(c, pred);
    if (found) return found;
  }
  return null;
}

const sources = parseSources();
if (fs.existsSync(docsDir)) fs.rmSync(docsDir, { recursive: true, force: true });
if (fs.existsSync(imgOutDir)) fs.rmSync(imgOutDir, { recursive: true, force: true });
fs.mkdirSync(docsDir, { recursive: true });
fs.mkdirSync(imgOutDir, { recursive: true });

// Copy favicon
const favSrc = path.join(archRoot, 'favicon.ico');
if (fs.existsSync(favSrc)) {
  fs.mkdirSync(staticDir, { recursive: true });
  fs.writeFileSync(path.join(staticDir, 'favicon.ico'), readMaybeGzBuf(favSrc));
}

// Build scoped CSS stylesheet
const cssParts = [];
const selectCss = readMaybeGz(path.join(archRoot, 'starting/css/select.css'));
cssParts.push(rewriteAndScopeCss(selectCss, 'starting/css/select.css', '.ddon-starting-page', false));

const startingStyleCss = readMaybeGz(path.join(archRoot, 'starting/css/style.css'));
let scopedStarting = rewriteAndScopeCss(startingStyleCss, 'starting/css/style.css', '.ddon-starting-page', false);
// Fallback gradient bar for missing h3_bg.png & h3_sidebg.png
scopedStarting += `
.ddon-starting-page {
  background: url(/img/starting/img/bg.gif) center top #444;
  padding: 18px 0 36px;
  min-height: calc(100vh - 88px);
  font-family: Osaka, "メイリオ", Meiryo, "ＭＳ Ｐゴシック", sans-serif;
  font-size: 13px;
  line-height: 1.5;
  color: #222;
}
.ddon-starting-page .wrapper { padding-top: 1px; padding-bottom: 12px; }
.ddon-starting-page .contents h3 {
  background: linear-gradient(180deg, #b6ae93 0%, #8e8569 50%, #766e54 100%);
  border: 1px solid #443e2d;
  border-radius: 4px;
  color: #1f1b10;
  white-space: normal;
  padding: 0 12px;
}
.ddon-starting-page .Topic > h3 {
  background: url(/img/starting/img/icon_topic.png) no-repeat 4px top #a09980;
  border: none;
  border-radius: 0;
  padding: 8px 4px 8px 46px;
  color: #fff;
}
.ddon-starting-page .Caution > h3 {
  background: #600;
  border: none;
  border-radius: 0;
  color: #fff;
}
.ddon-starting-page .contents h3:before,
.ddon-starting-page .contents h3:after { display: none; content: none; }
.ddon-starting-page .platform_select { padding-bottom: 12px; }
.ddon-starting-page .platform_select .netcafe-extra {
  margin: 18px auto 6px;
  text-align: center;
}
.ddon-starting-page .platform_select .netcafe-extra a {
  display: inline-block;
  padding: 8px 18px;
  background: #23201b;
  color: #f0dfaa;
  border: 1px solid #8a7c52;
  border-radius: 4px;
  text-decoration: none;
  font-weight: bold;
}
.ddon-starting-page .platform_select .netcafe-extra a:hover { background: #363026; color: #fff6d6; }
`;
cssParts.push(scopedStarting);

const lpCss = readMaybeGz(path.join(archRoot, 'lp/css/common.min.css'));
cssParts.push(rewriteAndScopeCss(lpCss, 'lp/css/common.min.css', '.ddon-lp-page', true));

const lpDefultCss = readMaybeGz(path.join(archRoot, 'lp/css/lp.defult.css'));
cssParts.push(rewriteAndScopeCss(lpDefultCss, 'lp/css/lp.defult.css', '.ddon-lp-page', true));

fs.mkdirSync(path.dirname(cssOutPath), { recursive: true });
fs.writeFileSync(cssOutPath, cssParts.join('\n\n'), 'utf8');

// Port pages
const PAGES = [
  { rel: 'index.html', docId: 'index', slug: '/', label: '公式トップ', isLp: true, rootPred: (n) => n.tagName === 'div' && attr(n, 'id') === 'wrap' },
  { rel: 'starting/index.html', docId: 'starting/index', slug: '/starting', label: 'プラットフォーム選択', isLp: false, rootPred: (n) => n.tagName === 'div' && (attr(n, 'class') || '').includes('platform_select') },
  { rel: 'starting/ps4.html', docId: 'starting/ps4', slug: '/starting/ps4', label: 'PlayStation®4', isLp: false, rootPred: (n) => n.tagName === 'div' && (attr(n, 'class') || '').includes('wrapper') },
  { rel: 'starting/ps3.html', docId: 'starting/ps3', slug: '/starting/ps3', label: 'PlayStation®3', isLp: false, rootPred: (n) => n.tagName === 'div' && (attr(n, 'class') || '').includes('wrapper') },
  { rel: 'starting/win.html', docId: 'starting/win', slug: '/starting/win', label: 'Windows®', isLp: false, rootPred: (n) => n.tagName === 'div' && (attr(n, 'class') || '').includes('wrapper') },
  { rel: 'starting/netcafe.html', docId: 'starting/netcafe', slug: '/starting/netcafe', label: '公認ネットカフェ', isLp: false, rootPred: (n) => n.tagName === 'div' && (attr(n, 'class') || '').includes('wrapper') },
];

const dates = {};
for (const p of PAGES) {
  const html = readMaybeGz(path.join(archRoot, p.rel));
  const doc = parse(html);
  const titleNode = findNode(doc, (n) => n.tagName === 'title');
  const titleText = (titleNode?.childNodes?.[0]?.value || p.label).trim();
  const rootNode = findNode(doc, p.rootPred);
  if (!rootNode) throw new Error(`Could not locate root element in ${p.rel}`);
  let bodyJsx = serializeNode(rootNode, { isLp: p.isLp, docId: p.docId, fromRel: p.rel });

  if (p.docId === 'starting/index') {
    bodyJsx = bodyJsx.replace(
      /(<\/div>\s*)$/,
      `<div className="netcafe-extra"><Link to="/starting/netcafe">公認ネットカフェでの始め方</Link></div>$1`
    );
  }

  const wrapCls = p.isLp ? 'ddon-lp-page' : 'ddon-starting-page';
  const mdx = [
    '---',
    `id: ${JSON.stringify(path.posix.basename(p.docId))}`,
    `title: ${JSON.stringify(titleText)}`,
    `slug: ${JSON.stringify(p.slug)}`,
    'hide_title: true',
    'custom_edit_url: null',
    '---',
    '',
    `{/* Ported from archive/${p.rel} by tools/port.mjs */}`,
    '',
    `<div className=${JSON.stringify(wrapCls)}>`,
    bodyJsx,
    '</div>',
    '',
  ].join('\n');

  const outPath = path.join(docsDir, p.docId + '.mdx');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, mdx, 'utf8');

  const srcMeta = sources.get(p.rel) || {};
  dates[p.docId] = {
    origPath: p.rel === 'index.html' ? '' : p.rel,
    captured: formatCaptured(srcMeta.ts),
    url: srcMeta.url || '',
  };
}

fs.mkdirSync(path.dirname(datesOutPath), { recursive: true });
fs.writeFileSync(datesOutPath, JSON.stringify(dates, null, 2) + '\n', 'utf8');

const sidebars = {
  starting: [
    { type: 'doc', id: 'index', label: '公式サイトトップ' },
    {
      type: 'category',
      label: 'ゲームの始め方',
      collapsible: false,
      collapsed: false,
      items: [
        { type: 'doc', id: 'starting/index', label: 'プラットフォーム選択' },
        { type: 'doc', id: 'starting/ps4', label: 'PlayStation®4' },
        { type: 'doc', id: 'starting/ps3', label: 'PlayStation®3' },
        { type: 'doc', id: 'starting/win', label: 'Windows®' },
        { type: 'doc', id: 'starting/netcafe', label: '公認ネットカフェ' },
      ],
    },
  ],
};
fs.writeFileSync(sidebarsOutPath, JSON.stringify(sidebars, null, 2) + '\n', 'utf8');

console.log(`port: ${PAGES.length} pages ported, ${copiedImages.size} assets copied to static/img/, ${missingAssets.size} missing decorative assets`);
if (missingAssets.size) console.log('  missing:', [...missingAssets].sort().join(', '));
