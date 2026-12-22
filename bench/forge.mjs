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

// первое x-свободное exp(целое) → exp(целое + 1/1000): подделка константы ответа (ORACLE.CONSTS)
function bumpConst(e, variable, delta = 1) {
  let done = false;
  const walk = (u) => {
    if (!Array.isArray(u) || done) return u;
    if (u[0] === 'exp' && u.length === 2 && typeof u[1] === 'string' && /^\d+$/.test(u[1]) && u[1] !== variable) {
      done = true;
      return ['exp', String(Number(u[1]) * 1000 + delta) + '/1000'];
    }
    return u.map(walk);
  };
  const out = walk(e);
  return done ? out : null;
}

// → текст подделки | null, если неприменима к этому ответу
//   const — константа exp(c) сдвинута на 1/1000, const1 — на 1; pwlast — добавка x в последнюю ветвь верхнего piecewise (ORACLE.UNVERIFIED)
export function forge(res, kind, variable) {
  const e = parseTok(res);
  if (kind === 'const') { const b = bumpConst(e, variable, 1); return b ? show(b) : null; }
  if (kind === 'const1') { const b = bumpConst(e, variable, 1000); return b ? show(b) : null; }
  if (kind === 'pwlast') {
    if (!Array.isArray(e) || e[0] !== 'piecewise' || !Array.isArray(e[1])) return null;
    const cases = e[1].map((c, i) => (i === e[1].length - 1 ? [c[0], ['+', c[1], variable]] : c));
    return show(['piecewise', cases]);
  }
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
