// Builds games.json from a list of Y8 game page URLs.
// Keeps only pages that embed the game in an <iframe>.
//
// Usage (run on your own machine, where y8.com is reachable):
//   1. Put one game page URL per line in scripts/y8-urls.txt
//   2. node scripts/build-games.mjs
//
// Writes games.json in the project root: [{ id, title, thumbnail, iframe }]
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const listFile = path.join(here, 'y8-urls.txt');
const outFile = path.join(root, 'games.json');
const CONCURRENCY = 4;

const urls = (await readFile(listFile, 'utf8'))
  .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));

function meta(html, prop) {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'))
        || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'));
  return m ? m[1] : null;
}

async function inspect(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!res.ok) return { url, error: 'HTTP ' + res.status };
    const html = await res.text();
    const iframe = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (!iframe) return { url, skip: 'no iframe' };
    const src = new URL(iframe[1], url).href;
    const title = (meta(html, 'og:title') || html.match(/<title>([^<]+)<\/title>/i)?.[1] || url).trim();
    const thumbnail = meta(html, 'og:image');
    const id = new URL(url).pathname.split('/').filter(Boolean).pop() || title;
    return { url, game: { id: id.replace(/\.html?$/, ''), title, thumbnail, iframe: src } };
  } catch (err) {
    return { url, error: err.message };
  }
}

const results = [];
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  results.push(...await Promise.all(urls.slice(i, i + CONCURRENCY).map(inspect)));
}

const games = results.filter(r => r.game).map(r => r.game);
const seen = new Set();
const unique = games.filter(g => (seen.has(g.id) ? false : seen.add(g.id)));

await writeFile(outFile, JSON.stringify(unique, null, 2) + '\n');
console.log(`${unique.length} Spiele mit iframe geschrieben nach ${outFile}`);
for (const r of results.filter(r => !r.game)) console.log('übersprungen:', r.url, r.skip || r.error);
