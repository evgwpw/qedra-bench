// Сводка пилота ядра: собирает kernel-results-*.jsonl из артефактов в results/lean-kernel-<дата>[-<метка>].
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const artifacts = process.argv[2] || 'artifacts';
const label = (process.env.RUN_LABEL || '').trim();
const lispRef = (process.env.LISP_REF || '').trim();
const shards = process.env.SHARDS || '';
const timeoutS = process.env.TIMEOUT_S || '';
const date = new Date().toISOString().slice(0, 10);
const dirName = `lean-kernel-${date}${label ? '-' + label.replace(/[^\w.-]+/g, '-') : ''}`;
const outDir = join('results', dirName);
mkdirSync(outDir, { recursive: true });

const rows = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/^kernel-results-\d+\.jsonl$/.test(e.name)) {
      for (const l of readFileSync(p, 'utf8').split('\n')) {
        if (!l.trim()) continue;
        try { rows.push(JSON.parse(l)); } catch { /* пропуск битой строки */ }
      }
    }
  }
};
if (!existsSync(artifacts)) { console.error('нет каталога артефактов'); process.exit(1); }
walk(artifacts);
if (!rows.length) { console.error('нет результатов пилота'); process.exit(1); }
rows.sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(join(outDir, 'results.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

// «Не посчитано»: id из пакета (проверки с #eval), которых нет в результатах — снятые осколки.
const pack = (process.env.PACK || '').trim();
let missing = [];
if (pack) {
  try {
    const ids = [];
    let cur = null;
    for (const l of readFileSync(pack, 'utf8').split('\n')) {
      if (l.startsWith('##')) { cur = l.slice(2).trim(); continue; }
      if (cur && l.trim()) { if (l.startsWith('#eval ')) ids.push(cur); cur = null; }
    }
    const have = new Set(rows.map((r) => r.id));
    missing = ids.filter((id) => !have.has(id));
  } catch { /* пакета нет — колонку не пишем */ }
}

const count = (s) => rows.filter((r) => r.status === s).length;
const total = rows.length;
const summary = [
  `# Пилот рефлексивного ядра Qedra — ${date}`,
  '',
  `Источник: ${lispRef || '(не указан)'}. Осколков: ${shards}, таймаут пачки: ${timeoutS} с.`,
  '',
  '| статус | записей |',
  '|---|---|',
  `| true | ${count('true')} |`,
  `| false | ${count('false')} |`,
  `| timeout | ${count('timeout')} |`,
  `| error | ${count('error')} |`,
  `| **всего** | **${total}** |`,
  ...(pack ? [`| не посчитано | ${missing.length} |`] : []),
  '',
  ...(missing.length ? [`Первые не посчитанные (${missing.length}): ${missing.slice(0, 20).join(', ')}${missing.length > 20 ? ', …' : ''}`, ''] : []),
  'Проверок нет в `unsupported` (эмиттер их не печатает) — они в пилот не входят.',
  '',
];
writeFileSync(join(outDir, 'SUMMARY.md'), summary.join('\n'));
console.log(summary.join('\n'));
