// Imports archived www.dd-on.jp and bimg.dd-on.jp landing & /starting/ captures byte-exact into archive/.
// usage: node tools/import-archive.mjs [<ddon-web-archive site dir>]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const webArchiveSite = process.argv[2] || 'D:\\ddon-web-archive\\site';
const wwwRoot = path.join(webArchiveSite, 'www.dd-on.jp');
const bimgRoot = path.join(webArchiveSite, 'bimg.dd-on.jp');
const archRoot = path.join(root, 'archive');

function loadSources(tsvPath) {
  const map = new Map();
  if (!fs.existsSync(tsvPath)) return map;
  for (const line of fs.readFileSync(tsvPath, 'utf8').split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    if (cols.length >= 3) map.set(cols[0], { url: cols[1], ts: cols[2] });
  }
  return map;
}

const wwwSources = loadSources(path.join(wwwRoot, 'SOURCES.tsv'));
const bimgSources = loadSources(path.join(bimgRoot, 'SOURCES.tsv'));
const sourcesOut = [['archive_path', 'source_host', 'timestamp', 'snapshot_url']];

function copyByteExact(srcAbs, destRel, hostLabel, srcKey, srcMap) {
  if (!fs.existsSync(srcAbs)) throw new Error(`Missing source file: ${srcAbs}`);
  const dstAbs = path.join(archRoot, destRel);
  fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
  fs.copyFileSync(srcAbs, dstAbs);
  const info = srcMap.get(srcKey) || {};
  sourcesOut.push([destRel, hostLabel, info.ts || '', info.url || '']);
}

if (fs.existsSync(archRoot)) fs.rmSync(archRoot, { recursive: true, force: true });
fs.mkdirSync(archRoot, { recursive: true });

// 1. Specific best captures for the landing page & 5 starting pages
const htmlSelections = [
  {
    src: path.join(wwwRoot, '_versions/index.html@20190706124846'),
    dst: 'index.html',
    host: 'www.dd-on.jp',
    key: 'index.html',
    ts: '20190706124846',
    url: 'https://web.archive.org/web/20190706124846/http://www.dd-on.jp/',
  },
  { src: path.join(wwwRoot, 'starting/index.html'), dst: 'starting/index.html', host: 'www.dd-on.jp', key: 'starting/index.html', map: wwwSources },
  { src: path.join(wwwRoot, 'starting/ps4.html'), dst: 'starting/ps4.html', host: 'www.dd-on.jp', key: 'starting/ps4.html', map: wwwSources },
  { src: path.join(wwwRoot, 'starting/ps3.html%3F_%3D1521650590176'), dst: 'starting/ps3.html', host: 'www.dd-on.jp', key: 'starting/ps3.html%3F_%3D1521650590176', map: wwwSources },
  { src: path.join(wwwRoot, 'starting/win.html%3F_%3D1521650594806'), dst: 'starting/win.html', host: 'www.dd-on.jp', key: 'starting/win.html%3F_%3D1521650594806', map: wwwSources },
  { src: path.join(wwwRoot, 'starting/netcafe.html%3F_%3D1521650665596'), dst: 'starting/netcafe.html', host: 'www.dd-on.jp', key: 'starting/netcafe.html%3F_%3D1521650665596', map: wwwSources },
];

for (const item of htmlSelections) {
  const dstAbs = path.join(archRoot, item.dst);
  fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
  fs.copyFileSync(item.src, dstAbs);
  const info = item.map ? item.map.get(item.key) : null;
  sourcesOut.push([item.dst, item.host, item.ts || info?.ts || '', item.url || info?.url || '']);
}

// 2. Favicon & PC download button
copyByteExact(path.join(wwwRoot, 'favicon.ico'), 'favicon.ico', 'www.dd-on.jp', 'favicon.ico', wwwSources);
copyByteExact(path.join(bimgRoot, 'pc/img/common/starting_download.png'), 'pc/img/common/starting_download.png', 'bimg.dd-on.jp', 'pc/img/common/starting_download.png', bimgSources);

// 3. Assets under lp/ and starting/ (preferring bimg.dd-on.jp for starting/ CDN assets, plus www.dd-on.jp files)
function walkAssetDir(baseRoot, subDir, hostLabel, srcMap, overwrite = true) {
  const dir = path.join(baseRoot, subDir);
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    const rel = path.posix.join(subDir, e.name);
    if (e.isDirectory()) {
      walkAssetDir(baseRoot, rel, hostLabel, srcMap, overwrite);
    } else {
      if (/\.html?(?:%3[fF].*)?$/i.test(e.name)) continue;
      if (/%3[fF]/.test(e.name)) continue;
      const dstAbs = path.join(archRoot, rel);
      if (!overwrite && fs.existsSync(dstAbs)) continue;
      copyByteExact(abs, rel, hostLabel, rel, srcMap);
    }
  }
}

walkAssetDir(wwwRoot, 'lp', 'www.dd-on.jp', wwwSources, true);
walkAssetDir(bimgRoot, 'lp', 'bimg.dd-on.jp', bimgSources, false);
walkAssetDir(bimgRoot, 'starting', 'bimg.dd-on.jp', bimgSources, true);
walkAssetDir(wwwRoot, 'starting', 'www.dd-on.jp', wwwSources, false);

// Deduplicate SOURCES.tsv keeping latest copy written per archive_path
const seen = new Map();
for (const row of sourcesOut.slice(1)) seen.set(row[0], row);
const finalTsv = [sourcesOut[0], ...seen.values()].map((r) => r.join('\t')).join('\n') + '\n';
fs.writeFileSync(path.join(archRoot, 'SOURCES.tsv'), finalTsv, 'utf8');

console.log(`import-archive: copied ${seen.size} files into archive/`);
