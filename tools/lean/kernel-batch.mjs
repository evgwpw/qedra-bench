// Пилот рефлексивного ядра на стенде: генерация осколков из emission.txt и прогон `#eval`-проверок.
//   node tools/lean/kernel-batch.mjs gen <packDir> <shard> <shards> <chunk> <outDir>
//   node tools/lean/kernel-batch.mjs run <packDir> <outDir> <timeoutS> <resultsPath>
// Записи emission.txt: строка «##<id>», затем либо «#eval check…», либо текст «unsupported…».
// Таймаут — на проверку: если пачка не досчиталась (медленная проверка или ошибка), она делится
// пополам и перезапускается; одиночная проверка при таймауте помечается `timeout`.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, resolve, dirname, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const project = join(root, 'qedra-lean');
const mode = process.argv[2];

const HEADER = 'import Qedra.Kernel.Integral\nimport Qedra.Kernel.Rel\n\nopen Qedra.Kernel\n\n';

function records(packDir) {
  const lines = readFileSync(join(packDir, 'emission.txt'), 'utf8').split('\n').map((s) => s.trim());
  const out = new Map();
  let cur = null;
  for (const l of lines) {
    if (!l) continue;
    if (l.startsWith('##')) { cur = l.slice(2); continue; }
    if (!cur) continue;
    out.set(cur, l.startsWith('#eval ') ? l.slice(6) : null);
    cur = null;
  }
  return out;
}

if (mode === 'gen') {
  const [packDir, shardS, shardsS, chunkS, outDir, skipFile] = process.argv.slice(3);
  const shard = Number(shardS); const shards = Number(shardsS); const chunk = Number(chunkS);
  mkdirSync(outDir, { recursive: true });
  let all = [...records(packDir)].filter(([, e]) => e);
  // Дозапуск: id, уже имеющие статус в прошлых прогонах, не генерируются заново.
  if (skipFile) {
    const skip = new Set(readFileSync(skipFile, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean));
    all = all.filter(([id]) => !skip.has(id));
  }
  const mine = all.filter((_, i) => i % shards === shard - 1);
  const manifest = [];
  for (let c = 0; c * chunk < mine.length; c++) {
    const part = mine.slice(c * chunk, (c + 1) * chunk);
    const file = join(outDir, `chunk-${shard}-${c + 1}.lean`);
    const body = part.map(([id, e]) => `#eval IO.println (toString (${e}) ++ "|${id}")`).join('\n');
    writeFileSync(file, HEADER + body + '\n', 'utf8');
    manifest.push({ file, keys: part.map(([id]) => id) });
  }
  writeFileSync(join(outDir, `shard-${shard}.json`), JSON.stringify({ shard, shards, total: mine.length, chunks: manifest }, null, 1));
  console.log(`осколок ${shard}/${shards}: записей ${mine.length}, пачек ${manifest.length}`);
} else if (mode === 'run') {
  const [packDir, outDir, timeoutS, resultsPath] = process.argv.slice(3);
  const timeoutMs = Number(timeoutS) * 1000;
  mkdirSync(dirname(resultsPath), { recursive: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(resultsPath, '');
  const all = records(packDir);
  const manifest = JSON.parse(readFileSync(join(outDir, 'shard-' + process.env.SHARD + '.json'), 'utf8'));
  const leanBin = process.env.LEAN_BIN || '';
  const env = { ...process.env };
  if (leanBin) env.PATH = `${leanBin}${delimiter}${process.env.PATH || ''}`;

  const counts = { true: 0, false: 0, timeout: 0, error: 0 };
  let seq = 0;

  // Один запуск группы: пишет файл, гоняет lean, возвращает найденные вердикты и признак сбоя.
  const runGroup = (keys) => {
    const file = join(outDir, `run-${process.env.SHARD}-${++seq}.lean`);
    const body = keys.map((id) => `#eval IO.println (toString (${all.get(id)}) ++ "|${id}")`).join('\n');
    writeFileSync(file, HEADER + body + '\n', 'utf8');
    const started = Date.now();
    const p = spawnSync('timeout', ['--signal=KILL', `${timeoutS}s`, 'lake', 'env', 'lean', resolve(file)], {
      cwd: project, env, encoding: 'utf8', timeout: timeoutMs + 60000, maxBuffer: 256 * 1024 * 1024,
    });
    const ms = Date.now() - started;
    const seen = new Map();
    for (const line of (p.stdout || '').split('\n')) {
      const m = /^(true|false)\|(\S+)$/.exec(line.trim());
      if (m) seen.set(m[2], m[1]);
    }
    const killed = p.status === 124 || p.status === 137 || (p.error && p.error.code === 'ETIMEDOUT');
    if (seen.size < keys.length && (p.stderr || '').trim()) {
      const err = (p.stderr || '').trim().split('\n').slice(0, 2).join(' | ');
      console.log(`группа ${keys.length}: ${seen.size}/${keys.length}, ${err.slice(0, 200)}`);
    }
    return { seen, ms, killed };
  };

  const handle = (keys) => {
    const { seen, ms, killed } = runGroup(keys);
    for (const [id, v] of seen) {
      counts[v]++;
      appendFileSync(resultsPath, JSON.stringify({ id, status: v, ms, file: 'group-' + keys.length }) + '\n');
    }
    const missing = keys.filter((k) => !seen.has(k));
    if (!missing.length) return;
    if (missing.length === 1) {
      const st = killed ? 'timeout' : 'error';
      counts[st]++;
      appendFileSync(resultsPath, JSON.stringify({ id: missing[0], status: st, ms, file: 'group-1' }) + '\n');
      return;
    }
    // Пачка переживает таймаут одной проверки: делим остаток пополам и повторяем.
    const half = Math.ceil(missing.length / 2);
    handle(missing.slice(0, half));
    handle(missing.slice(half));
  };

  for (const ch of manifest.chunks) handle(ch.keys);
  console.log(`осколок ${manifest.shard}: true ${counts.true}, false ${counts.false}, timeout ${counts.timeout}, error ${counts.error}`);
  if (counts.true + counts.false + counts.timeout + counts.error !== manifest.total) {
    console.error('счёт не сходится с манифестом');
    process.exit(1);
  }
} else {
  console.error('режим: gen | run');
  process.exit(2);
}
