// Пилот рефлексивного ядра на стенде: генерация осколков из emission.txt и прогон `#eval`-проверок.
//   node tools/lean/kernel-batch.mjs gen <packDir> <shard> <shards> <chunk> <outDir>
//   node tools/lean/kernel-batch.mjs run <outDir> <timeoutMs> <resultsPath>
// Записи emission.txt: строка «##<id>», затем либо «#eval check…», либо текст «unsupported…».
// Проверки делятся по осколкам, внутри осколка — пачками по <chunk> (один процесс lean на пачку,
// падение по таймауту не теряет остальные пачки).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, resolve, dirname, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const project = join(root, 'qedra-lean');
const mode = process.argv[2];

const HEADER = 'import Qedra.Kernel.Integral\nimport Qedra.Kernel.Rel\n\nopen Qedra.Kernel\n\n';

function records(packDir) {
  const lines = readFileSync(join(packDir, 'emission.txt'), 'utf8').split('\n').map((s) => s.trim());
  const out = [];
  let cur = null;
  for (const l of lines) {
    if (!l) continue;
    if (l.startsWith('##')) { cur = l.slice(2); continue; }
    if (!cur) continue;
    out.push({ id: cur, eval: l.startsWith('#eval ') ? l.slice(6) : null });
    cur = null;
  }
  return out;
}

if (mode === 'gen') {
  const [packDir, shardS, shardsS, chunkS, outDir] = process.argv.slice(3);
  const shard = Number(shardS); const shards = Number(shardsS); const chunk = Number(chunkS);
  mkdirSync(outDir, { recursive: true });
  const all = records(packDir).filter((r) => r.eval);
  const mine = all.filter((_, i) => i % shards === shard - 1);
  const manifest = [];
  for (let c = 0; c * chunk < mine.length; c++) {
    const part = mine.slice(c * chunk, (c + 1) * chunk);
    const file = join(outDir, `chunk-${shard}-${c + 1}.lean`);
    const body = part.map((r) => `#eval IO.println (toString (${r.eval}) ++ "|${r.id}")`).join('\n');
    writeFileSync(file, HEADER + body + '\n', 'utf8');
    manifest.push({ file, keys: part.map((r) => r.id) });
  }
  writeFileSync(join(outDir, `shard-${shard}.json`), JSON.stringify({ shard, shards, total: mine.length, chunks: manifest }, null, 1));
  console.log(`осколок ${shard}/${shards}: записей ${mine.length}, пачек ${manifest.length}`);
} else if (mode === 'run') {
  const [outDir, timeoutS, resultsPath] = process.argv.slice(3);
  const timeoutMs = Number(timeoutS) * 1000;
  // каталога research/lean в чистом чек-ауте нет — создаём, иначе запись результатов падает
  mkdirSync(dirname(resultsPath), { recursive: true });
  writeFileSync(resultsPath, '');
  const manifest = JSON.parse(readFileSync(join(outDir, 'shard-' + process.env.SHARD + '.json'), 'utf8'));
  const leanBin = process.env.LEAN_BIN || '';
  const env = { ...process.env };
  if (leanBin) env.PATH = `${leanBin}${delimiter}${process.env.PATH || ''}`;
  let ok = 0; let bad = 0; let timeouts = 0; let errors = 0;
  for (const ch of manifest.chunks) {
    const abs = resolve(ch.file);
    const started = Date.now();
    const p = spawnSync('timeout', ['--signal=KILL', `${timeoutS}s`, 'lake', 'env', 'lean', abs], {
      cwd: project, env, encoding: 'utf8', timeout: timeoutMs + 60000, maxBuffer: 256 * 1024 * 1024,
    });
    const ms = Date.now() - started;
    const seen = new Map();
    for (const line of (p.stdout || '').split('\n')) {
      const m = /^(true|false)\|(\S+)$/.exec(line.trim());
      if (m) seen.set(m[2], m[1]);
    }
    for (const key of ch.keys) {
      let status = seen.get(key) ?? null;
      if (!status) status = p.status === 124 || p.status === 137 ? 'timeout' : 'error';
      if (status === 'true') ok++; else if (status === 'false') bad++; else if (status === 'timeout') timeouts++; else errors++;
      appendFileSync(resultsPath, JSON.stringify({ id: key, status, ms, file: ch.file }) + '\n');
    }
    if (seen.size < ch.keys.length && (p.stderr || '').trim()) {
      const err = (p.stderr || '').trim().split('\n').slice(0, 3).join(' | ');
      console.log(`пачка ${ch.file}: ${seen.size}/${ch.keys.length}, ${err.slice(0, 300)}`);
    }
  }
  console.log(`осколок ${manifest.shard}: true ${ok}, false ${bad}, timeout ${timeouts}, error ${errors}`);
  if (ok + bad + timeouts + errors !== manifest.total) {
    console.error('счёт не сходится с манифестом');
    process.exit(1);
  }
} else {
  console.error('режим: gen | run');
  process.exit(2);
}
