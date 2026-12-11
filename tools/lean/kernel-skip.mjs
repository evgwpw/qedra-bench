// Список id для дозапуска: из emission.txt пакета убрать те, что уже имеют статус в results.jsonl.
//   node tools/lean/kernel-skip.mjs <emission.txt|pack.tgz> <results.jsonl…> > skip-ids.txt
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const pack = process.argv[2];
if (!pack) {
  console.error('нужен пакет (emission.txt или .tgz)');
  process.exit(2);
}
const text = pack.endsWith('.tgz')
  ? execSync(`tar -xzOf "${pack}" emission.txt`, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  : readFileSync(pack, 'utf8');
const ids = [];
let cur = null;
for (const l of text.split('\n')) {
  if (l.startsWith('##')) { cur = l.slice(2).trim(); continue; }
  if (cur && l.trim()) { if (l.startsWith('#eval ')) ids.push(cur); cur = null; }
}
const have = new Set();
for (const f of process.argv.slice(3)) {
  if (!existsSync(f)) continue;
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    if (!l.trim()) continue;
    try { const r = JSON.parse(l); if (r.id && r.status) have.add(r.id); } catch { /* битая строка */ }
  }
}
for (const id of ids) if (!have.has(id)) console.log(id);
