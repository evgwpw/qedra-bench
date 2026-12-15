// Подделки ответа для проверки оракула: заведомо неверная первообразная обязана получить WRONG/UNVERIFIED, но не OK.
// kind: scale — ответ × (1 + 1e-3); addx — ответ + x; flip — смена знака первого слагаемого; drop — без последнего
// слагаемого; part — первое слагаемое × (1 + 1e-3); tiny — ответ + x/1000; branch — первый log(u) → log(u + 1/1000).
function parseTok(text) {
  const toks = String(text).match(/\(|\)|[^\s()]+/g) || [];
  let i = 0;
  function expr() {
    const t = toks[i]; i += 1;
    if (t === '(') { const a = []; while (i < toks.length && toks[i] !== ')') a.push(expr()); i += 1; return a; }
    return t;
  }
  return expr();
}
function show(e) { return Array.isArray(e) ? '(' + e.map(show).join(' ') + ')' : e; }

function firstLog(e) {
  if (!Array.isArray(e)) return null;
  if (e[0] === 'log' && e.length === 2) return e;
  for (const u of e) { const r = firstLog(u); if (r) return r; }
  return null;
}

// → текст подделки | null, если неприменима к этому ответу
export function forge(res, kind, variable) {
  const e = parseTok(res);
  const terms = Array.isArray(e) && e[0] === '+' ? e.slice(1) : null;
  switch (kind) {
    case 'scale': return show(['*', '1001/1000', e]);
    case 'addx': return show(['+', e, variable]);
    case 'tiny': return show(['+', e, ['*', '1/1000', variable]]);
    case 'flip': return terms ? show(['+', ['-', terms[0]], ...terms.slice(1)]) : show(['-', e]);
    case 'drop': return terms && terms.length > 1 ? show(terms.length === 2 ? terms[0] : ['+', ...terms.slice(0, -1)]) : null;
    case 'part': return terms ? show(['+', ['*', '1001/1000', terms[0]], ...terms.slice(1)]) : null;
    case 'branch': {
      const l = firstLog(e);
      if (!l) return null;
      const orig = show(l);
      const repl = show(['log', ['+', l[1], '1/1000']]);
      return show(e).replace(orig, repl);
    }
    default: return null;
  }
}
