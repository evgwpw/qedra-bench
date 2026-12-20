// Численная проверка первообразной без внешнего CAS: дифференцирует ответ системой
// (diff), подставляет точки и параметры (subst) и считает значения (eval-num).
import { parseLisp } from './sexpr.mjs';

export const TOL = 1e-8;

const REAL_POINTS = [-3.7, -2.3, -1.23, -0.77, -0.41, -0.13, 0.07, 0.41, 0.77, 1.23, 1.91, 2.67, 3.7];
const COMPLEX_POINTS = [[0.6, 0.8], [-1.2, 0.4]];
// Узкая область определения (√(1−2x)·√(5x+3) — интервал (−0,6; 0,5)): если основных точек вычислилось меньше 7,
// второй проход — сетка на [−4; 4] шагом 0,1 со сдвигом 0,0137 (не попадает в целые и половины).
// Дальше сетки — несколько точек с большим |x|: log(x − 5), √(x − ln 3) и т. п. вещественны только при больших x
// (значения, где double переполняется, пропускаются как и прочие невычислимые).
// exp(exp(c − x)) с c ≈ 55 и т. п. не переполняются только при x ≳ 50; exp(x⁸·e³²) — только при |x| ≲ 0,05.
const FAR_POINTS = [4.37, 5.13, 6.21, 7.77, 9.3, 12.9, 17.3, 24.1, -4.9, -6.1, -8.3, -12.7,
  35.3, 44.9, 47.7, 52.6, 58.1, 66.9, 75.1, 83.3, 98.4, 121.3, 150.7, 210.3, 0.0031, 0.0113, 0.0297, 0.0471, -0.0031, -0.0113, -0.0297, -0.0471];
const EXTRA_POINTS = Array.from({ length: 81 }, (_, i) => Math.round((-4 + 0.1 * i + 0.0137) * 1e4) / 1e4).concat(FAR_POINTS);

const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'asin', 'acos', 'atan', 'acot', 'asec', 'acsc',
  'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch', 'asinh', 'acosh', 'atanh', 'acoth', 'asech', 'acsch',
  'exp', 'log', 'sqrt', 'abs', 'erf', 'erfc', 'erfi', 'Ei', 'li', 'Si', 'Ci', 'Shi', 'Chi', 'gamma',
  'BesselJ', 'BesselY', 'BesselI', 'BesselK', 'AiryAi', 'AiryBi', 'AiryAiPrime', 'AiryBiPrime',
  'LegendreP', 'LegendreQ', 'EllipticF', 'EllipticE', 'EllipticK', 'EllipticPi', 'diff', 'integrate',
  'root_of', 'rootsum', 'piecewise']);

export function paramsOf(text, variable) {
  const out = new Set();
  const re = /[A-Za-z_][A-Za-z_0-9]*/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const name = m[0];
    if (name === variable || name === 'pi' || name === 'e' || name === 'inf' || name === '%i') continue;
    if (FUNCS.has(name)) continue;
    // имя непосредственно перед '(' — функция (polylog, lambert_w, psi, абстрактная F …), а не параметр:
    // иначе подстановка значения параметра ломала голову вызова
    if (/^\s*\(/.test(text.slice(m.index + name.length))) continue;
    out.add(name);
  }
  return [...out].filter((n) => !FUNCS.has(n) && n !== variable);
}

// Параметры-порядки полилогарифма (polylog(k, …)): значения целые ≥ 3 — polylog-num считает только целый порядок,
// а производная даёт порядки k − 1 и k + 1.
export function intParamsOf(text, params) {
  const out = [];
  const re = /(?:polylog\(\s*|\(polylog\s+)([A-Za-z_][A-Za-z_0-9]*)(?=\s*,|\s)/g;
  let m;
  while ((m = re.exec(text)) !== null) if (params.includes(m[1]) && !out.includes(m[1])) out.push(m[1]);
  return out;
}

// Значения параметров в одном наборе все различны: иначе совпадение (c = a, d = b) обнуляет слагаемые вроде
// (b·c − a·d) и ошибка в них не видна ни в одной точке набора.
// округление до сотых: двоичный шум (1.9000000000000001) делает точную проверку рационалями неподъёмной
function baseValue(k) { return Math.round((0.7 + 0.4 * ((k * 7) % 5) + 0.13 * Math.floor(k / 5)) * 100) / 100; }
const IRRATIONAL = [1.4142135623730951, 0.7853981633974483, 0.9060939428196813, 0.8660254037844386,
  1.2599210498948732, 0.6931471805599453, 1.1447298858494002, 0.5772156649015329, 1.6180339887498949, 0.3010299956639812];
function irrationalValue(k) { return IRRATIONAL[k % IRRATIONAL.length] + 0.0173 * Math.floor(k / IRRATIONAL.length); }

// ints — параметры-порядки polylog: во всех наборах целые 3, 5, … (сдвиг на номер набора)
function intValue(setNo, i) { return 3 + setNo + 2 * i; }

function paramSets(params, ints = []) {
  const sets = [];
  for (const sgn of [1, -1]) {
    const obj = {};
    params.forEach((p, k) => {
      const base = baseValue(k);
      obj[p] = ints.includes(p) ? intValue(sets.length, ints.indexOf(p)) : (sgn > 0 ? base : -base);
    });
    sets.push(obj);
  }
  const irr = {};
  params.forEach((p, k) => { irr[p] = ints.includes(p) ? intValue(2, ints.indexOf(p)) : irrationalValue(k); });
  sets.push(irr);
  return sets;
}

// Четвёртый набор — параметры чередующихся знаков (a > 0, b < 0, …): аргумент гипергеометрических функций
// 1 + (b/a)·x² попадает в область z < 1, где eval-num их считает. Берётся только во втором проходе.
function altSet(params, ints = []) {
  const obj = {};
  params.forEach((p, k) => { obj[p] = ints.includes(p) ? intValue(3, ints.indexOf(p)) : (k % 2 ? -1 : 1) * baseValue(k); });
  return obj;
}

// Случайные наборы третьего прохода (детерминированные: зерно — имена параметров и номер). Значения — сотые, по модулю
// 0,3…3,0, знак случайный, попарно различаются не меньше чем на 0,25 по модулю (близкие значения дают сокращение
// слагаемых — шум double — как у иррационального набора a ≈ b), не целые и не полуцелые (иначе вырождаются показатели).
// Нужны там, где стандартные наборы не попадают в область вычислимости ответа (F₁ Аппеля при |y| ≥ 1, ветви радикалов
// при единственном знаке параметров): тождество dF = f в ≥ 7 вещественных точках любого набора доказывает его так же.
function lcg(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function seedOf(params, no) { let h = 2166136261 >>> 0; for (const ch of params.join(',') + '#' + no) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function randomSet(params, ints, no) {
  const rnd = lcg(seedOf(params, no));
  const free = params.filter((p) => !ints.includes(p));
  if (free.length > 10) return null;
  // модули — ячейки сетки с шагом 0,27 (≥ 0,25 между соседними с учётом сдвига ±0,01), перемешанные; сдвиг уводит
  // значение от целых и полуцелых (шаг 0,31: соседние отличаются не меньше чем на 0,22)
  const slots = Array.from({ length: 10 }, (_, k) => k);
  for (let k = slots.length - 1; k > 0; k -= 1) { const r = Math.floor(rnd() * (k + 1)); [slots[k], slots[r]] = [slots[r], slots[k]]; }
  const obj = {};
  let at = 0;
  params.forEach((p) => {
    if (ints.includes(p)) { obj[p] = intValue(no % 3, ints.indexOf(p)); return; }
    let mag = Math.round((0.37 + 0.31 * slots[at] + 0.01 * Math.floor(rnd() * 3)) * 100) / 100;
    at += 1;
    const dist = Math.abs(mag * 2 - Math.round(mag * 2));
    if (dist < 0.1) mag = Math.round((mag + 0.07) * 100) / 100;
    obj[p] = (rnd() < 0.5 ? -1 : 1) * mag;
  });
  return obj;
}

// Производная ответа системой. Производная polylog содержит нераскрытые узлы (diff u x) — вычисление давало nil и
// ответ с polylog оставался UNVERIFIED; узлы раскрываются тем же diff (аргументы узла: выражение, затем переменная).
function derivCode(variable, F) {
  const fx = `(letrec ((fx (lambda (e) (cond ((not (pair? e)) e) ((and (equal? (car e) 'diff) (= (length e) 3)) `
    + `(fx (diff (caddr e) (cadr e)))) (else (map fx e)))))) (fx (diff '${variable} '${F})))`;
  return /polylog/.test(F) ? fx : `(diff '${variable} '${F})`;
}

// Комплексные atan2 и Π: eval-num с комплексными аргументами возвращает форму (ответы главы 6: E(i·x/2 − atan2(−i·b, a)/2, k),
// Π с комплексной амплитудой). Подставляем число, посчитанное на Lisp (elliptic-atan2-num / elliptic-pi-num, как в
// lib/integrate/check.lisp), до eval-num. Вещественные узлы не трогаются — их считает встроенная ветвь. Только вычисление
// значений: производная по-прежнему берётся системой (diff), так что ошибка ответа не прячется.
const PREP_BINDINGS = `(oc-cx (lambda (v) (cond ((number? v) (cons (* 1.0 v) 0.0)) `
  + `((and (pair? v) (equal? (car v) '*) (= (length v) 3) (equal? (caddr v) '%i) (number? (cadr v))) (cons 0.0 (* 1.0 (cadr v)))) `
  + `((and (pair? v) (equal? (car v) '+) (= (length v) 3) (number? (cadr v))) `
  + `(let ((q (oc-cx (caddr v)))) (and q (cons (+ (cadr v) (car q)) (cdr q))))) (else #f)))) `
  + `(oc-prep (lambda (e) (cond ((not (pair? e)) e) `
  + `((and (equal? (car e) 'atan2) (= (length e) 3)) `
  + `(let* ((y (oc-prep (cadr e))) (z (oc-prep (caddr e))) (yc (oc-cx (try (eval-num y) (lambda (er) #f)))) (zc (oc-cx (try (eval-num z) (lambda (er) #f))))) `
  + `(if (and yc zc (or (not (= (cdr yc) 0.0)) (not (= (cdr zc) 0.0)))) `
  + `(let ((v (try (elliptic-atan2-num yc zc) (lambda (er) #f)))) (if v (elliptic-num-expr v) (list 'atan2 y z))) (list 'atan2 y z)))) `
  + `((and (equal? (car e) 'elliptic-pi) (= (length e) 4)) `
  + `(let* ((n (oc-prep (cadr e))) (ph (oc-prep (caddr e))) (k (oc-prep (nth e 3))) `
  + `(nc (oc-cx (try (eval-num n) (lambda (er) #f)))) (pc (oc-cx (try (eval-num ph) (lambda (er) #f)))) (kc (oc-cx (try (eval-num k) (lambda (er) #f))))) `
  + `(if (and nc pc kc (or (not (= (cdr nc) 0.0)) (not (= (cdr pc) 0.0)) (not (= (cdr kc) 0.0)))) `
  + `(let ((v (try (elliptic-pi-num nc pc kc) (lambda (er) #f)))) (if v (elliptic-num-expr v) (list 'elliptic-pi n ph k))) (list 'elliptic-pi n ph k)))) `
  + `(else (cons (car e) (map oc-prep (cdr e)))))))`;
const withPrep = (body) => `(letrec (${PREP_BINDINGS}) ${body})`;

function valueText(v) {
  if (Array.isArray(v)) return `(+ ${v[0]} (* ${v[1]} %i))`;
  return String(v);
}

// Разбор точек проверки: ряды [x, f, dF, F] → вердикт. Чистая функция (кроме точной проверки exactFn).
//
// Почему дополнительные случаи НЕ могут подтвердить неверный ответ. Ответ F — аналитическая функция, поэтому
// равенство dF = f в ≥ 7 вещественных точках, где подынтегральное вещественно («сильные» совпадения),
// доказывает тождество dF = f на связной области; неверный ответ (любое возмущение: коэффициент, знак,
// слагаемое, функция) расходится с f во всех таких точках, а не в одной. Поэтому:
//  - расхождение в комплексной точке, при комплексном f (подынтегральное нереально) или при комплексных
//    F/dF и вещественном f — это выбор ветви корня/логарифма, а не ошибка; такие точки не засчитываются
//    и не отвергают, но тогда вердикт OK требует ≥ 7 сильных совпадений (иначе — как раньше: ≥ 7 совпадений
//    и ни одного пропуска);
//  - «жёсткое» расхождение (вещественные f, dF, F) — отказ: точная проверка рационалями (WRONG / UNVERIFIED);
//  - расхождение 1e-8…1e-5 в double — шум вычитания; принимается только после трёх точных подтверждений
//    рационалями (zero) в той же задаче, до этого каждая такая точка проверяется точно;
//  - набор параметров, в котором ни одна вещественная точка не совпала (ответ верен только в другой области
//    знаков параметров — корни кубические/квадратные от отрицательных), не учитывается, если остальные наборы
//    дали ≥ 7 сильных совпадений и ни одного жёсткого расхождения. Подделка не может так «спрятаться»:
//    она расходится и в чистых наборах.
// «сильное» совпадение должно быть различающим: при |f| ≤ 1e4 допуск TOL·max(1,|f|) ≤ 1e-4, и возмущение
// порядка 1e-3 (в ответе или в его производной) уже видно.
// Допуск TOL·max(1,|f|) — относительный при |f| ≥ 1, поэтому большие значения не мешают различать возмущение 1e-3:
// верхней границы «сильного» совпадения нет, кроме границы double (BIG; пилот hebisch: exp(2·e³)-множители ~1e17…1e180).
const STRONG_MAX = 1e100;
const BIG = 1e100;
// Снизу: при |f| < 1e-2 возмущение ×1,001 (невязка < 1e-5) почти не отличается от допуска TOL·1, поэтому там
// совпадение «сильное» только по относительной невязке |dF − f| ≤ TOL·|f| (и |f| ≥ 1e-200, чтобы не считать нули).
const STRONG_MIN = 1e-2;
const TINY_MIN = 1e-200;
// Маскировка: при |f| ~ 1e40 (exp(e⁶/4 + …)) слагаемое порядка 1 (потерянное «+x», знак у «x») лежит ниже относительной
// точности double и не видно ни в одной точке. Поэтому хотя бы LOW_NEEDED сильных совпадений должны быть при |f| ≤ LOW_MAX
// (там возмущение 1e-3 видно); если таких нет, ответ принимает только точная проверка (exactPoints), иначе UNVERIFIED.
const LOW_MAX = 1e4;
const LOW_NEEDED = 3;
function isStrong(av, absErr) {
  if (av > STRONG_MAX) return false;
  if (av >= STRONG_MIN) return true;
  return av >= TINY_MIN && absErr <= TOL * av;
}
// порог «достаточно точных совпадений»: по данным пилота верные ответы с ветвями имеют ≥ 21, подделки — 0
const STRONG_SURE = 20;
const NOISE_MAX = 1e-5;
const SOFT_NOISE = 1e-4;
const NOISE_EXACT = 3;
// Число точных/разностных проверок жёстких точек за один суд: до 150 вызовов, но не дольше EXACT_MS (раньше — 40 вызовов:
// у рациональных ответов 1/((a+bx)(c+dx)…) проверка занимает 25 мс, и остальные ≈ 100 шумовых точек оставались неразрешёнными).
const EXACT_BUDGET = 150;
const EXACT_MS = 25000;
const FDWRONG_NEEDED = 3;
const FDWRONG_MAX_STRONG = 3;

function isImagSmall(c, av) { return Math.abs(c[1]) <= 1e-12 * Math.max(1, av); }

async function judge(sets, exactFn) {
  let noiseConfirmed = 0;
  let exactCalls = 0;
  const exactT0 = Date.now();
  let wrong = null;
  let unresolved = null;
  const tally = [];
  // Зеркальные точки (см. ниже) и стороны оси, на которых были сильные совпадения.
  const strongSide = { neg: 0, pos: 0 };
  const side = (x) => { if (typeof x === 'number') strongSide[x < 0 ? 'neg' : 'pos'] += 1; };
  const mirror = [];
  const fdWrong = [];
  for (const set of sets) {
    const t = { values: set.values, noise: 0, low: 0, match: 0, strong: 0, tolerated: 0, tc: 0, ti: 0, tb: 0, tm: 0, hard: 0, realMatch: 0 };
    tally.push(t);
    for (const row of set.rows) {
      const fv = toComplex(row[1]);
      const dv = toComplex(row[2]);
      if (!fv || !dv) continue;
      const av = Math.hypot(fv[0], fv[1]);
      const ad = Math.hypot(dv[0], dv[1]);
      if (!Number.isFinite(av) || !Number.isFinite(ad) || av > BIG || ad > BIG) continue;
      const Fv = row.length > 3 ? toComplex(row[3]) : null;
      const isC = Array.isArray(row[0]);
      const fReal = isImagSmall(fv, av);
      const err = Math.hypot(dv[0] - fv[0], dv[1] - fv[1]) / Math.max(1, av);
      const absErr = err * Math.max(1, av);
      // «сильным» может быть и совпадение комплексных f, dF (подынтегральное комплексно на всей оси, напр. log(log(x/eˣ))):
      // равенство двух комплексных чисел до 1e-8 различает подделку не слабее вещественного.
      if (err <= TOL) {
        t.match += 1;
        if (!isC) { t.realMatch += 1; if (isStrong(av, absErr)) { t.strong += 1; side(row[0]); if (av <= LOW_MAX) t.low += 1; } }
        continue;
      }
      if (isC) { t.tolerated += 1; t.tc += 1; continue; }
      if (!fReal) { t.tolerated += 1; t.ti += 1; continue; }
      // другая ветвь: f вещественно, а F комплексно (log/корень отрицательного, log(x)+log(1+x) при x<0 и т. п.);
      // dF при этом комплексно или вещественно — не важно: решает число сильных совпадений там, где всё вещественно
      if (Fv && !isImagSmall(Fv, Math.hypot(Fv[0], Fv[1]))) { t.tolerated += 1; t.tb += 1; continue; }
      // зеркальная точка: все вещественные, dF = −f до TOL (знак производной обратный). Так выглядит ответ, записанный
      // через (a + b/x)^(1/4) вместо (a·x⁴ + b·x³)^(1/4) = |x|·(a + b/x)^(1/4): он верен при x > 0, а при x < 0 теряет |x|
      // и даёт F′ = −f. Точка не отвергает сразу; итог — после цикла (полуось должна быть одна, на другой — ≥ 7 сильных).
      if (isImagSmall(dv, ad) && av >= STRONG_MIN && av <= STRONG_MAX
        && Math.hypot(dv[0] + fv[0], dv[1] + fv[1]) <= TOL * Math.max(1, av)) {
        // точка не подтверждает ответ: считается расхождением (hard) — набор с ней не «чистый», OK не выйдет
        t.hard += 1; t.tm += 1;
        mirror.push({ x: row[0], f: row[1], dF: row[2], err, params: set.values });
        continue;
      }
      // жёсткое расхождение: вещественные f, dF, F
      if (err <= NOISE_MAX && noiseConfirmed >= NOISE_EXACT) { t.match += 1; t.realMatch += 1; if (isStrong(av, absErr)) { t.strong += 1; side(row[0]); if (av <= LOW_MAX) t.low += 1; } continue; }
      let ex = 'unknown';
      if (exactCalls < EXACT_BUDGET && Date.now() - exactT0 < EXACT_MS) {
        exactCalls += 1;
        ex = await exactFn(row[0], set.values, dv);
      }
      // ORACLE.WRONG: центральная разность самого F подтвердила dF (производную системой) и разошлась с f ≥ 1e-3 —
      // расхождение настоящее, но точная проверка рационалями не решилась (F^(b/(c+dx)³) и т. п.). Точка копится;
      // итог — после цикла (нужно ≥ FDWRONG_NEEDED таких точек и почти нет сильных совпадений).
      if (ex === 'fdwrong') {
        fdWrong.push({ x: row[0], f: row[1], dF: row[2], err, params: set.values });
        t.hard += 1;
        if (!unresolved) unresolved = fdWrong[0];
        continue;
      }
      if (ex === 'zero') { if (err <= NOISE_MAX) noiseConfirmed += 1; t.match += 1; t.realMatch += 1; if (isStrong(av, absErr)) { t.strong += 1; side(row[0]); if (av <= LOW_MAX) t.low += 1; } continue; }
      if (ex === 'nonzero') {
        wrong = { x: row[0], f: row[1], dF: row[2], err, params: set.values };
        return { wrong, tally };
      }
      // Малое расхождение (< 1e-4, тысячной доли подделки), которое ни точная проверка, ни центральная разность не
      // подтвердили и не опровергли: шум double у полюса/при сокращении больших слагаемых. Такая точка ничего не
      // доказывает и не отвергает; ответ принимается только при ≥ 7 сильных совпадениях в остальных точках, а подделка
      // сильных совпадений (≤ 1e-8) не даёт.
      if (err <= SOFT_NOISE) { t.noise += 1; continue; }
      t.hard += 1;
      if (!unresolved) unresolved = { x: row[0], f: row[1], dF: row[2], err, params: set.values };
    }
  }
  // Явное расхождение: ≥ FDWRONG_NEEDED точек, где две независимые производные F (diff и центральная разность)
  // совпадают между собой и расходятся с f, и (почти) нет сильных совпадений вообще: верный ответ в другой ветви/области
  // знаков параметров совпадает с f хотя бы в части точек (≥ FDWRONG_MAX_STRONG), подделка — ни в одной.
  if (fdWrong.length >= FDWRONG_NEEDED && tally.reduce((s, t) => s + t.strong, 0) < FDWRONG_MAX_STRONG
    && tally.reduce((s, t) => s + t.tb + t.tm, 0) === 0) {
    return { wrong: { ...fdWrong[0], fd_confirmed: fdWrong.length }, tally };
  }
  // Итог по зеркальным точкам: любая зеркальная точка — WRONG (ответ верен не везде, где f вещественна). Если они все при
  // x < 0, а при x > 0 есть ≥ 7 сильных совпадений и ни одного зеркального, в detail добавляется halfline (диагностика).
  let halfline = null;
  if (mirror.length > 0) {
    const sides = new Set(mirror.map((m) => (typeof m.x === 'number' && m.x < 0 ? 'neg' : 'pos')));
    // допускается только «верно при x > 0» (потерян |x|); обратное (верно при x < 0, например −F) — не засчитывается
    const bad = sides.size !== 1 || !sides.has('neg');
    const mside = 'neg';
    const other = 'pos';
    if (bad || strongSide[other] < 7 || strongSide[mside] > 0) {
      // не «потерян |x|»: зеркальность от знака параметров (asin(x/a) при a < 0 и т. п.) — как прежде: не доказано,
      // ответ не подтверждён (UNVERIFIED), а не WRONG (пилот 82d21b4: 124 таких ответа стали ложными WRONG)
      if (!unresolved) unresolved = mirror[0];
      return { wrong, unresolved, tally };
    }
    // ответ верен лишь при x > 0 (потерян |x|) — по правилу INT.BR это ложный ответ: WRONG, пометка — для диагностики
    halfline = { valid: 'x>0', mirrored: mirror.length, strong_on_valid_side: strongSide[other] };
    return { wrong: { ...mirror[0], halfline }, tally };
  }
  return { wrong, unresolved, tally };
}

function decide(j) {
  // → { ok, reason, points, ... }
  const clean = [];
  const failedSets = [];
  for (const t of j.tally) {
    if (t.hard === 0) clean.push(t);
    else if (t.realMatch === 0) failedSets.push(t);
    else return { ok: false, reason: 'расхождение в double, точная проверка неубедительна', ...j.unresolved };
  }
  const match = clean.reduce((s, t) => s + t.match, 0);
  const strong = clean.reduce((s, t) => s + t.strong, 0);
  const tolerated = clean.reduce((s, t) => s + t.tolerated, 0);
  const kinds = { tc: clean.reduce((s, t) => s + t.tc, 0), ti: clean.reduce((s, t) => s + t.ti, 0), tb: clean.reduce((s, t) => s + t.tb, 0) };
  if (clean.length === 0) return { ok: false, reason: 'расхождение в double, точная проверка неубедительна', ...j.unresolved };
  const noise = clean.reduce((s, t) => s + t.noise, 0);
  const low = clean.reduce((s, t) => s + t.low, 0);
  if (low < LOW_NEEDED) return { ok: false, reason: 'меньше 7 различающих точек: сильных совпадений при |f| ≤ 1e4 — ' + low + ' (из ' + strong + ')', points: match, strong, low, noise };
  // Шумовых точек должно быть мало (≤ ¼ сильных): настоящая малая ошибка (убывающая с |x|, вроде O(e⁻¹⁰)·log) даёт
  // много неподтверждённых точек вблизи и сильные совпадения лишь вдали.
  if (noise > 0 && (strong < 7 || noise * 4 > strong)) return { ok: false, reason: 'расхождение в double, точная проверка неубедительна: шумовых точек ' + noise + ', сильных совпадений ' + strong, points: match, strong, noise, ...j.unresolved };
  // ≥ 3 сильных совпадения обязательны и здесь: если |f| < 1e-2 во всех точках (exp(−20)·…), допуск TOL·max(1,|f|) абсолютный,
  // и «совпадают» любые ответы, включая подделку ×1,001; сильное совпадение при малом |f| — относительное (1e-8).
  if (tolerated === 0 && failedSets.length === 0 && match >= 7 && strong >= 3) return { ok: true, points: match, strong, noise };
  if (tolerated === 0 && match < 7) return { ok: false, reason: 'меньше 7 вычислимых точек', points: match, strong, tolerated };
  // Точки «другой ветви» (F комплексно, dF вещественно) не должны преобладать: ветвь — часть вещественной оси,
  // а подделка в области, где F комплексно везде, расходилась бы почти во всех точках.
  if (strong >= 7 && kinds.tb <= strong) return { ok: true, points: match, strong, tolerated, kinds, failed_sets: failedSets.length };
  // Достаточно много точных совпадений (≥ STRONG_SURE различных точек и наборов параметров, где f, dF, F вещественны
  // и dF = f до 1e-8) доказывают тождество dF = f на интервале, а значит и на всей связной области аналитичности;
  // перевес точек другой ветви (область, где F комплексно, — типично эллиптические интегралы) тогда не мешает.
  // Подделка с возмущением ≥ 1e-3 расходится во всех таких точках, а не в части.
  if (strong >= STRONG_SURE) return { ok: true, points: match, strong, tolerated, kinds, failed_sets: failedSets.length };
  if (strong < 7) return { ok: false, reason: 'правило числа точных совпадений: strong < 7 (точных совпадений мало: ' + strong + ')', points: match, strong, tolerated, kinds };
  return { ok: false, reason: 'правило ветвей: точек другой ветви (' + kinds.tb + ') больше точных совпадений (' + strong + '), а их меньше ' + STRONG_SURE, points: match, strong, tolerated, kinds };
}

// Ответ с суммой по корням (root-sum): eval-num находит корни многочлена Q(t) в double и уточняет их многоразрядным
// Ньютоном только при точных коэффициентах. При параметрах-дробях (подстановка до eval-num) коэффициенты точные;
// при параметрах double (a ≈ b: коэффициенты старшего порядка ∝ (a − b)) корни теряют разряды, и верный ответ даёт
// F′ ≠ f на 1e-3…1 (rubi t_6_1_7/243: невязка 0,0024 при a = 0,906, b = 0,866; при дробях — 1e-13). Поэтому для таких
// ответов параметры и точки подставляются десятичными дробями (литерал «n/10^k»), если число записывается десятичной дробью.
const ROOTS_RE = /root_of|rootsum|root-sum/;
function numLit(v, exact) {
  if (exact && typeof v === 'number') return decimalToFraction(v) || String(v);
  return String(v);
}

async function sampleSet(lisp, f, F, variable, params, values, pts, timeoutMs) {
  const exact = ROOTS_RE.test(F);
  const pointLits = pts.map((p) => (Array.isArray(p) ? valueText(p) : numLit(p, exact))).join(' ');
  const ruleLits = [`(list '${variable} p)`]
    .concat(params.map((p) => `(list '${p} ${numLit(values[p], exact)})`)).join(' ');
  // eval-num не считает polylog и lambert_w (их значения — в модуле polylog, polylog-evalf: вещественные аргументы);
  // для остальных выражений вычисление прежнее
  const ev = /polylog|lambert_w/.test(f + F) ? 'num*' : 'ev1';
  const code = withPrep(`(let ((D ${derivCode(variable, F)}) (ev1 (lambda (e) (eval-num (oc-prep e)))) `
    + `(num* (lambda (e) (let ((q (oc-prep e))) (or (polylog-evalf q) (eval-num q)))))) `
    + `(map (lambda (p) (list p (${ev} (subst (list ${ruleLits}) '${f})) `
    + `(${ev} (subst (list ${ruleLits}) D)) (${ev} (subst (list ${ruleLits}) '${F})))) '(${pointLits})))`);
  const res = await lisp.ask(code, Math.max(timeoutMs, 15000));
  if (!res.ans || typeof res.ans.result !== 'string') return [];
  let rows;
  try { rows = parseLisp(res.ans.result); } catch { return []; }
  return Array.isArray(rows) ? rows.filter((r) => Array.isArray(r) && r.length >= 3) : [];
}

// → { verdict, detail }
export async function checkIndefinite(lisp, fText, F, variable, timeoutMs) {
  if (/integrate/.test(F)) {
    return { verdict: 'UNVERIFIED', detail: { reason: 'ответ содержит непроверяемую форму' } };
  }
  const fRes = await lisp.math(fText, timeoutMs);
  if (!fRes.ans || typeof fRes.ans.result !== 'string') {
    return { verdict: 'UNVERIFIED', detail: { reason: 'исходная функция не разобрана' } };
  }
  const f = fRes.ans.result;
  const params = paramsOf(fText, variable);
  if (ABSTRACT_CALL.test(f) || ABSTRACT_CALL.test(F)) return checkAbstract(lisp, f, F, variable, params, timeoutMs);
  return checkCore(lisp, f, F, variable, params, timeoutMs);
}

async function checkCore(lisp, f, F, variable, params, timeoutMs) {
  const ints = intParamsOf(f + ' ' + F, params);
  const sets = paramSets(params, ints).map((values) => ({ values, rows: [] }));
  // Ответ с суммой по корням: точная проверка рационалями (simplify) на root-sum не решается, а производная root-sum
  // в eval-num иногда вычисляется неточно (0 или отклонение 1e-3 у верного ответа). Независимая сверка — центральная
  // разность самого F (значения F в x±h), без дифференцирования root-sum.
  const hasRoots = /root_of|rootsum|root-sum/.test(F);
  const exactFn = hasRoots
    ? (x, values) => fdDiff(lisp, F, f, variable, x, values, params, timeoutMs)
    : async (x, values, dv) => {
      // Шум вычитания в double у верного ответа (производная — сумма больших слагаемых) не должен делать задачу
      // непроверяемой: независимая сверка — центральная разность самого F (она не использует diff); «zero» — F′ = f
      // до 1e-6, подделка с возмущением 1e-3 дала бы «nonzero»/«unknown». Опровергает (WRONG) только точная проверка.
      if (await fdDiff(lisp, F, f, variable, x, values, params, timeoutMs, 0, FD_MAX) === 'zero') return 'zero';
      const ex0 = await exactDiff(lisp, F, f, variable, x, values, params, timeoutMs);
      const ex = ex0 === 'unknown' ? await trigRatDiff(lisp, F, f, variable, x, values, params, timeoutMs) : ex0;
      if (ex !== 'unknown' || !dv) return ex;
      return (await fdConfirmsDiff(lisp, F, f, variable, x, values, params, timeoutMs, dv)) ? 'fdwrong' : ex;
    };
  let verdict = null;
  let lastJ = null;
  for (const pass of [0, 1]) {
    const base = [...REAL_POINTS, ...COMPLEX_POINTS];
    if (pass === 1 && params.length > 0) sets.push({ values: altSet(params, ints), rows: [], fresh: true });
    for (const set of sets) {
      const pts = pass === 0 ? base : (set.fresh ? base.concat(EXTRA_POINTS) : EXTRA_POINTS);
      set.fresh = false;
      const rows = await sampleSet(lisp, f, F, variable, params, set.values, pts, timeoutMs);
      set.rows = set.rows.concat(rows);
    }
    const j = await judge(sets, exactFn);
    if (j.wrong) {
      return { verdict: 'WRONG', detail: { ...j.wrong, f: j.wrong.f, points: 0, exact: true } };
    }
    const d = decide(j);
    if (d.ok) {
      verdict = { verdict: 'OK', detail: { points: d.points, strong: d.strong, tolerated: d.tolerated, kinds: d.kinds, failed_sets: d.failed_sets, noise: d.noise } };
      break;
    }
    verdict = { verdict: 'UNVERIFIED', detail: d };
    lastJ = j;
  }
  // Третий проход (STAND.UNVERIFIED): тождество не подтвердилось, потому что стандартные наборы параметров не попали в
  // область вычислимости ответа («меньше 7 различающих точек») или один из них шумит из-за близких значений параметров
  // («расхождение в double»). Берутся случайные хорошо разделённые наборы; наборы с одним лишь шумом (ни одной жёсткой
  // точки) отбрасываются, жёсткие расхождения остаются в суде. Критерий принятия — прежний decide().
  if (verdict && verdict.verdict === 'UNVERIFIED' && params.length > 0 && /^(меньше 7|расхождение)/.test(verdict.detail.reason || '')) {
    const adapt = await adaptivePass(lisp, f, F, variable, params, ints, sets, lastJ, exactFn, timeoutMs);
    if (adapt.wrong) return { verdict: 'WRONG', detail: { ...adapt.wrong, f: adapt.wrong.f, points: 0, exact: true } };
    if (adapt.ok) return { verdict: 'OK', detail: { how: 'adaptive-sets', ...adapt.ok } };
    verdict.detail.adaptive = adapt.note;
  }
  // Значения двойной точности переполняются во всех точках (exp(exp(16)), exp(x⁸·e³²), exp((2e²⁵/x)²) …): число
  // доказывается точно — D − f тождественно 0 при подстановке рациональной точки (simplify, а при остатке — expand).
  // Нужно ≥ 5 различных точек с точным нулём; любой точный ненуль — WRONG. Подделка в такой точке не обнуляется.
  if (verdict && verdict.verdict === 'UNVERIFIED' && /^меньше 7/.test(verdict.detail.reason || '')) {
    const ex = await exactPoints(lisp, F, f, variable, params, exactFn0(lisp, F, f, variable, params, timeoutMs));
    if (ex.wrong) return { verdict: 'WRONG', detail: { x: ex.wrong, exact: true, points: 0 } };
    if (ex.zeros >= EXACT_POINTS_NEEDED) return { verdict: 'OK', detail: { how: 'exact', exact_zeros: ex.zeros, points: verdict.detail.points } };
    verdict.detail.exact_zeros = ex.zeros;
  }
  // Остались неразрешённые «жёсткие» точки (шум double у полюса, сокращение больших слагаемых, D вычисляется как 0 при
  // переполнении промежуточных величин). Независимая сверка без diff: центральная разность самого F в 12 точках;
  // принимается при ≥ 8 «zero» (F′ = f до 1e-6) и ни одном «nonzero». Подделка с возмущением 1e-3 даёт «nonzero».
  if (verdict && verdict.verdict === 'UNVERIFIED' && /^расхождение/.test(verdict.detail.reason || '')) {
    const values = paramSets(params, ints)[0];
    let zeros = 0;
    let nonzero = 0;
    for (const x of FD_X) {
      const r = await fdDiff(lisp, F, f, variable, x, values, params, timeoutMs, STRONG_MIN, FD_MAX);
      if (r === 'zero') zeros += 1; else if (r === 'nonzero') nonzero += 1;
    }
    if (nonzero === 0 && zeros >= 8) return { verdict: 'OK', detail: { how: 'fd', fd_zeros: zeros, points: verdict.detail.points } };
    verdict.detail.fd_zeros = zeros;
    verdict.detail.fd_nonzero = nonzero;
  }
  return verdict;
}

const ADAPT_SETS = 8;
const ADAPT_KEEP = 3;
const ADAPT_F_MAX = 1e8;
const isRealNum = (v) => { const c = toComplex(v); return !!c && Math.abs(c[1]) <= 1e-12 * Math.max(1, Math.abs(c[0])); };

// Третий проход. Наборы выбираются ТОЛЬКО по вычислимости f и dF и по размеру самой f, но не по тому, сошлась ли
// производная ответа: отбор «чистых» наборов пропускал бы подделку там, где её слагаемое не видно (коэффициент при log
// мал на этом наборе). Поэтому все выбранные случайные наборы идут в суд и каждый обязан быть чистым; наборы стандартного
// прохода остаются в суде (их жёсткие точки — вето), кроме плохо обусловленных — значения параметров ближе 0,25 по модулю
// (иррациональный набор a = 0,906, b = 0,866: коэффициенты ответа ~ 1/(a − b)⁵, сокращение слагаемых 1e-6…1e9 — это шум
// обусловленности, не ошибка ответа; подделка не зависит от того, близки ли параметры).
// → { wrong } | { ok: {...} } | { note }
async function adaptivePass(lisp, f, F, variable, params, ints, sets, j, exactFn, timeoutMs) {
  const separated = (values) => { const m = params.filter((p) => !ints.includes(p)).map((p) => Math.abs(values[p])); return m.every((u, i) => m.every((w, k) => k <= i || Math.abs(u - w) >= 0.25)); };
  const kept = sets.filter((s) => separated(s.values));
  const base = [...REAL_POINTS, ...COMPLEX_POINTS];
  const chosen = [];
  for (let no = 0; no < ADAPT_SETS && chosen.length < ADAPT_KEEP; no += 1) {
    const values = randomSet(params, ints, no);
    if (!values) continue;
    const rows = await sampleSet(lisp, f, F, variable, params, values, base, timeoutMs);
    // вычислимо: ≥ 1 вещественная точка с числом для f (|f| ≤ ADAPT_F_MAX: при огромных f double теряет все разряды) и dF
    // (аргументы F₁ Аппеля лежат в круге сходимости лишь на узкой части оси; дальше судит decide: ≥ 7 сильных совпадений)
    const ev = rows.filter((r) => typeof r[0] === 'number' && isRealNum(r[1]) && toComplex(r[2]));
    const fmax = ev.reduce((m, r) => Math.max(m, Math.abs(toComplex(r[1])[0])), 0);
    if (ev.length < 1 || fmax > ADAPT_F_MAX) continue;
    chosen.push({ values, rows: rows.concat(await sampleSet(lisp, f, F, variable, params, values, EXTRA_POINTS, timeoutMs)) });
  }
  if (chosen.length === 0) return { note: 'ни один случайный набор не вычислился' };
  const all = kept.concat(chosen);
  const j2 = await judge(all, exactFn);
  if (process.env.ORACLE_DEBUG) {
    console.error('adaptive: старые наборы', sets.length, 'оставлено', kept.length, 'случайных', chosen.length);
    j2.tally.forEach((t, i) => console.error(' набор', i, JSON.stringify(all[i].values), 'match', t.match, 'strong', t.strong, 'low', t.low, 'noise', t.noise, 'hard', t.hard, 'tol', t.tolerated, 'tc/ti/tb/tm', t.tc, t.ti, t.tb, t.tm));
    console.error(' wrong', !!j2.wrong, 'unresolved', j2.unresolved && JSON.stringify(j2.unresolved).slice(0, 200));
  }
  if (j2.wrong) return { wrong: j2.wrong };
  const d = decide(j2);
  if (d.ok) return { ok: { points: d.points, strong: d.strong, tolerated: d.tolerated, noise: d.noise, random_sets: chosen.length, dropped_unseparated: sets.length - kept.length } };
  return { note: d.reason };
}

// ---------- абстрактная функция F / F0 ----------
// Вход содержит F(u), F0(x), F(c, d, cot(a + b*x), r, s) — неинтерпретируемую функцию. Замкнутый ответ (без невзятого
// интеграла от F) верен, только если тождество F′ = f выполнено для ЛЮБОЙ F; проверяется подстановкой нескольких
// конкретных функций от всех аргументов вызова: каждая подстановка судится тем же оракулом (checkCore), принимает —
// только согласие всех, один WRONG — WRONG. Невзятый интеграл от F приходит сюда не может (отсечён раньше как partial).
const ABSTRACT_CALL = /\(F0?[\s)]/;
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
function showTok(e) { return Array.isArray(e) ? '(' + e.map(showTok).join(' ') + ')' : e; }
const ABSTRACT_TEMPLATES = [
  ['exp', (s) => ['exp', ['*', '1/3', s]]],
  ['sin', (s) => ['sin', s]],
  ['rational', (s) => ['/', '1', ['+', '2', ['^', s, '2']]]],
];
function weightedSum(args) { return args.length === 1 ? args[0] : ['+', ...args.map((a, k) => (k === 0 ? a : ['*', String(k + 1), a]))]; }
function substAbstract(e, make) {
  if (!Array.isArray(e)) return e;
  if ((e[0] === 'F' || e[0] === 'F0') && e.length >= 2) return make(weightedSum(e.slice(1).map((u) => substAbstract(u, make))));
  return e.map((u) => substAbstract(u, make));
}
async function checkAbstract(lisp, f, F, variable, params, timeoutMs) {
  const fe = parseTok(f);
  const Fe = parseTok(F);
  const parts = [];
  // узел (diff u x) от подставленной функции — производная считается системой (после подстановки F′ известна)
  const resolve = async (text) => {
    if (!/\(diff /.test(text)) return text;
    const r = await lisp.ask(`(letrec ((fx (lambda (e) (cond ((not (pair? e)) e) ((and (equal? (car e) 'diff) (= (length e) 3)) (fx (diff (caddr e) (cadr e)))) (else (map fx e)))))) (fx '${text}))`, Math.max(timeoutMs, 15000));
    return r.ans && typeof r.ans.result === 'string' ? r.ans.result : text;
  };
  for (const [name, make] of ABSTRACT_TEMPLATES) {
    const v = await checkCore(lisp, await resolve(showTok(substAbstract(fe, make))), await resolve(showTok(substAbstract(Fe, make))), variable, params, timeoutMs);
    if (v.verdict === 'WRONG') return { verdict: 'WRONG', detail: { ...v.detail, abstract: name } };
    parts.push([name, v.verdict]);
  }
  if (parts.every(([, v]) => v === 'OK')) return { verdict: 'OK', detail: { how: 'abstract-substitution', functions: parts.map(([n]) => n) } };
  return { verdict: 'UNVERIFIED', detail: { reason: 'абстрактная функция: подстановка подтвердила не все функции', parts } };
}

const FD_MAX = 100;
const FD_X =[0.31, 0.77, 1.23, 1.7, 1.91, 2.9, 0.41, 2.67, 3.7, 5.5, 9.1, 0.07];

const EXACT_POINTS_NEEDED = 5;
const EXACT_X = [0.77, 1.23, 1.91, 0.41, 2.67, 3.7, 0.07, 1.57];
function exactFn0(lisp, F, f, variable, params, timeoutMs) {
  const values = paramSets(params)[0];
  return (x) => exactDiff(lisp, F, f, variable, x, values, params, timeoutMs);
}
async function exactPoints(lisp, F, f, variable, params, fn) {
  if (/root_of|rootsum|root-sum/.test(F)) return { zeros: 0 };
  let zeros = 0;
  let unknownRun = 0;
  for (const x of EXACT_X) {
    const r = await fn(x);
    if (r === 'zero') { zeros += 1; unknownRun = 0; } else if (r === 'nonzero') return { zeros, wrong: x };
    else { unknownRun += 1; if (unknownRun >= 3 && zeros === 0) break; }
    if (zeros >= EXACT_POINTS_NEEDED) break;
  }
  return { zeros };
}

// десятичное число (-2.3, 0.7) → точная дробь «-23/10»; экспонента или нечисло — null
function decimalToFraction(v) {
  if (Array.isArray(v)) return null;
  const s = String(v);
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return null;
  const frac = m[3] || '';
  const num = BigInt(m[2] + frac);
  const den = 10n ** BigInt(frac.length);
  return `${m[1]}${num}/${den}`;
}

// 'zero' — D − f тождественно 0 в точной арифметике; 'nonzero' — отличное от 0 число; 'unknown' — не решилось
async function exactDiff(lisp, F, f, variable, xVal, values, params, timeoutMs) {
  const xr = decimalToFraction(xVal);
  if (!xr) return 'unknown';
  const rules = [`(list '${variable} ${xr})`];
  for (const p of params) {
    const pr = decimalToFraction(values[p]);
    if (!pr) return 'unknown';
    rules.push(`(list '${p} ${pr})`);
  }
  // ORACLE.POLE: в точке, где у D знаменатель точно 0 (ответ 3.5/151: (x − log eˣ)⁻¹ при вещественном x), simplify сводит 0⁻¹·0
  // к 0, и «D − f = −f ≠ 0» выглядело точным опровержением (ложный WRONG ответа, совпадающего с эталоном). Такая точка — 'unknown.
  // (subst упрощает сразу, поэтому основания проверяются по одному, до подстановки во всё D)
  const code = `(letrec ((zp (lambda (e r) (cond ((not (pair? e)) #f) `
    + `((and (equal? (car e) '^) (= (length e) 3) (number? (caddr e)) (< (caddr e) 0) (equal? (subst r (cadr e)) 0)) #t) `
    + `(else (any? (lambda (u) (zp u r)) (cdr e))))))) `
    + `(let* ((D ${derivCode(variable, F)}) (r (list ${rules.join(' ')}))) `
    + `(if (zp D r) 'pole (let ((s (simplify (- (subst r D) (subst r '${f}))))) (if (pair? s) (simplify (expand s)) s)))))`;
  const res = await lisp.ask(code, Math.max(timeoutMs, 30000));
  if (!res.ans || typeof res.ans.result !== 'string') return 'unknown';
  const t = res.ans.result.trim();
  if (t === '0') return 'zero';
  if (/^-?\d+(\/\d+)?$/.test(t)) return 'nonzero';
  return 'unknown';
}

// Точная проверка в рациональной точке окружности (ORACLE.TRIGRAT). Ответы вида Σ c_k·cos(u)^(−k)·sin(u)^j (4.1.2.2/783, /833,
// /839: слагаемые до cos⁻¹¹ сокращаются до |f| ~ 1e3, в double — расхождение 2…7 %) зависят от x только через sin u, cos u
// одного аргумента u. В рациональной x значения sin/cos иррациональны, и exactDiff не решает (unknown). Здесь вместо x берётся
// точка u* = 2·atan(t) с рациональным t ≈ tan(u(x)/2) (шаг 1e-4, рядом с судимой точкой): sin u* = 2t/(1+t²), cos u* = (1−t²)/(1+t²) —
// рациональны, и D − f в u* считается точно. 'zero — ровно 0; 'nonzero — рациональное ≠ 0 (F′ ≠ f в вещественной точке u*);
// иначе (несколько аргументов, x вне sin/cos/tan/…, полюс, иррациональный остаток) — 'unknown.
// ORACLE.TRIGSHIFT (r217, 4.5.2.1/9, /18, /19): аргументы, отличающиеся от u на k·π/2 (u + π/2 у ответа через
// cos(e + π/2 + f·x)), — тот же u: sin(u + n·π/2), cos(u + n·π/2) — точные повороты (±s, ±c). Иначе tr-args видел два
// аргумента ('many) и точная проверка не решалась у ответа, верного (совпадает с эталоном), но с устранимыми
// особенностями cos(u + π/2)⁻⁹ − tan⁹: в double у u ≈ π сокращение 1e37 → расхождение, вердикт UNVERIFIED.
const TRIG_RAT_LISP = `(letrec ((tr-heads '(sin cos tan cot sec csc)) `
  + `(tr-split (lambda (w) (if (and (pair? w) (equal? (car w) '+)) `
  + `(let ((pis (filter (lambda (a) (or (equal? a 'pi) (and (pair? a) (equal? (car a) '*) (= (length a) 3) (number? (cadr a)) (equal? (caddr a) 'pi)))) (cdr w)))) `
  + `(if (= (length pis) 1) (let* ((p (car pis)) (n2 (* 2 (if (equal? p 'pi) 1 (cadr p))))) `
  + `(if (integer? n2) (let ((rest (filter (lambda (a) (not (equal? a p))) (cdr w)))) `
  + `(cons (if (= (length rest) 1) (car rest) (cons '+ rest)) (mod (+ (mod n2 4) 4) 4))) (cons w 0))) (cons w 0))) (cons w 0)))) `
  + `(tr-args (lambda (e acc) (cond ((not (pair? e)) acc) `
  + `((and (member? (car e) tr-heads) (= (length e) 2) (contains-sym? (cadr e) VAR)) (let ((b (car (tr-split (cadr e))))) (if (member? b acc) acc (cons b acc)))) `
  + `(else (foldl (lambda (a s) (tr-args s a)) acc (cdr e)))))) `
  + `(tr-rep (lambda (e u s c) (cond ((not (pair? e)) e) `
  + `((and (member? (car e) tr-heads) (= (length e) 2) (equal? (car (tr-split (cadr e))) u)) `
  + `(let* ((n (cdr (tr-split (cadr e)))) `
  + `(s1 (cond ((= n 0) s) ((= n 1) c) ((= n 2) (- 0 s)) (else (- 0 c)))) `
  + `(c1 (cond ((= n 0) c) ((= n 1) (- 0 s)) ((= n 2) (- 0 c)) (else s)))) `
  + `(cond ((equal? (car e) 'sin) s1) ((equal? (car e) 'cos) c1) ((equal? (car e) 'tan) (/ s1 c1)) ((equal? (car e) 'cot) (/ c1 s1)) ((equal? (car e) 'sec) (/ 1 c1)) (else (/ 1 s1))))) `
  + `(else (map (lambda (a) (tr-rep a u s c)) e))))))`;
async function trigRatDiff(lisp, F, f, variable, xVal, values, params, timeoutMs) {
  const xr = decimalToFraction(xVal);
  if (!xr) return 'unknown';
  const prules = [];
  for (const p of params) {
    const pr = decimalToFraction(values[p]);
    if (!pr) return 'unknown';
    prules.push(`(list '${p} ${pr})`);
  }
  const head = TRIG_RAT_LISP.replace('VAR', `'${variable}`);
  // 1) единственный аргумент u и его значение в судимой точке
  const q1 = `${head.slice(0, -1)}) (let* ((D ${derivCode(variable, F)}) (us (tr-args (list '- D '${f}) '()))) `
    + `(if (= (length us) 1) (list 'u (eval-num (subst (list (list '${variable} ${xr}) ${prules.join(' ')}) (car us)))) 'many)))`;
  const r1 = await lisp.ask(q1, Math.max(timeoutMs, 30000));
  if (!r1.ans || typeof r1.ans.result !== 'string') return 'unknown';
  let v1;
  try { v1 = parseLisp(r1.ans.result); } catch { return 'unknown'; }
  if (!Array.isArray(v1) || v1[0] !== 'u') return 'unknown';
  const u0 = toComplex(v1[1]);
  if (!u0 || u0[1] !== 0) return 'unknown';
  const tn = Math.tan(u0[0] / 2);
  if (!Number.isFinite(tn) || Math.abs(tn) > 1e6) return 'unknown';
  const t = `${Math.round(tn * 1e4)}/10000`;
  // 2) точная подстановка: sin, cos → рациональные, затем параметры; x не должен остаться
  // ORACLE.POLE и здесь: знаменатель D, точно равный 0 в u* (3.5/178: sin u − log(e^(sin u))), — 'unknown, а не опровержение
  const q2 = `(letrec ((zp (lambda (e r) (cond ((not (pair? e)) #f) `
    + `((and (equal? (car e) '^) (= (length e) 3) (number? (caddr e)) (< (caddr e) 0) (equal? (subst r (cadr e)) 0)) #t) `
    + `(else (any? (lambda (w) (zp w r)) (cdr e))))))) `
    + `${head.slice(0, -1)}) (let* ((D ${derivCode(variable, F)}) (e (list '- D '${f})) (u (car (tr-args e '()))) `
    + `(t ${t}) (s (/ (* 2 t) (+ 1 (* t t)))) (c (/ (- 1 (* t t)) (+ 1 (* t t)))) (pr (list ${prules.join(' ')})) `
    + `(e2 (subst pr (tr-rep e u s c)))) `
    + `(cond ((contains-sym? e2 '${variable}) 'xleft) ((zp (tr-rep D u s c) pr) 'pole) `
    + `(else (let ((z (simplify e2))) (if (pair? z) (simplify (expand z)) z)))))))`;
  const r2 = await lisp.ask(q2, Math.max(timeoutMs, 30000));
  if (!r2.ans || typeof r2.ans.result !== 'string') return 'unknown';
  const out = r2.ans.result.trim();
  if (out === '0') return 'zero';
  if (/^-?\d+(\/\d+)?$/.test(out)) return 'nonzero';
  return 'unknown';
}

// Для ответов с root-sum: (F(x+h) − F(x−h))/(2h) против f(x). 'zero' — совпали до 1e-6, 'nonzero' — расходятся
// больше чем на 1e-3 (отн. к max(1,|f|)), иначе / комплексные значения / нет значений — 'unknown'.
async function fdDiff(lisp, F, f, variable, xVal, values, params, timeoutMs, minAbsF = 0, maxAbsF = Infinity) {
  if (typeof xVal !== 'number') return 'unknown';
  const h = 1e-4;
  const exact = ROOTS_RE.test(F);
  const rules = (xv) => `(list ${[`(list '${variable} ${xv})`].concat(params.map((p) => `(list '${p} ${numLit(values[p], exact)})`)).join(' ')})`;
  // x ± h дробями (десятичная запись x не длиннее 4 знаков → шаг 1e-4 попадает в ту же сетку); иначе числом double
  const xr = exact ? decimalToFraction(xVal) : null;
  let xPlus = xVal + h;
  let xMinus = xVal - h;
  if (xr) {
    const [nStr, dStr] = xr.split('/');
    const k = dStr.length - 1;
    const sc = 10n ** BigInt(Math.max(k, 4));
    const X = BigInt(nStr) * (sc / 10n ** BigInt(k));
    const H = sc / 10n ** 4n;
    xPlus = `${X + H}/${sc}`;
    xMinus = `${X - H}/${sc}`;
  }
  const code = withPrep(`(let ((num* (lambda (e) (let ((q (oc-prep e))) (or (polylog-evalf q) (eval-num q)))))) `
    + `(list (num* (subst ${rules(numLit(xVal, exact))} '${f})) (num* (subst ${rules(xPlus)} '${F})) `
    + `(num* (subst ${rules(xMinus)} '${F}))))`);
  const res = await lisp.ask(code, Math.max(timeoutMs, 30000));
  if (!res.ans || typeof res.ans.result !== 'string') return 'unknown';
  let rows;
  try { rows = parseLisp(res.ans.result); } catch { return 'unknown'; }
  if (!Array.isArray(rows) || rows.length !== 3) return 'unknown';
  const [fv, a, b] = rows.map(toComplex);
  if (!fv || !a || !b) return 'unknown';
  const av = Math.hypot(a[0], a[1]);
  const bv = Math.hypot(b[0], b[1]);
  if (!isImagSmall(fv, Math.hypot(fv[0], fv[1])) || !isImagSmall(a, av) || !isImagSmall(b, bv)) return 'unknown';
  // при малом |f| допуск max(1,|f|) абсолютный и ничего не различает: такая точка «unknown»
  if (Math.abs(fv[0]) < minAbsF) return 'unknown';
  // при большом |f| допуск 1e-6·|f| шире возмущения 1e-3 (абсолютного): центральная разность там ничего не доказывает
  if (Math.abs(fv[0]) > maxAbsF) return 'unknown';
  const fd = (a[0] - b[0]) / (2 * h);
  const err = Math.abs(fd - fv[0]) / Math.max(1, Math.abs(fv[0]));
  if (err <= 1e-6) return 'zero';
  if (err >= 1e-3) return 'nonzero';
  return 'unknown';
}

// true — в точке x (все значения вещественны, |f| ≤ FD_MAX): центральная разность F совпала с dF (производной системой)
// до 1e-5 и разошлась с f на ≥ 1e-3 (отн. к max(1,|f|)). Две независимые производные против f.
async function fdConfirmsDiff(lisp, F, f, variable, xVal, values, params, timeoutMs, dv) {
  if (typeof xVal !== 'number' || !dv || Math.abs(dv[1]) > 1e-12 * Math.max(1, Math.abs(dv[0]))) return false;
  const h = 1e-4;
  const rules = (xv) => `(list ${[`(list '${variable} ${xv})`].concat(params.map((p) => `(list '${p} ${values[p]})`)).join(' ')})`;
  // ORACLE.POLE: знаменатель ответа точно 0 в этой точке (x − log eˣ при вещественном x) — значения F там — артефакт
  // упрощения 0⁻¹·0 → 0, а не функция; «две производные согласны» ничего не опровергают
  const xr = decimalToFraction(xVal);
  const pr = params.map((p) => decimalToFraction(values[p]));
  if (xr && pr.every(Boolean)) {
    const rr = `(list (list '${variable} ${xr}) ${params.map((p, i) => `(list '${p} ${pr[i]})`).join(' ')})`;
    const pc = `(letrec ((zp (lambda (e r) (cond ((not (pair? e)) #f) `
      + `((and (equal? (car e) '^) (= (length e) 3) (number? (caddr e)) (< (caddr e) 0) (equal? (subst r (cadr e)) 0)) #t) `
      + `(else (any? (lambda (u) (zp u r)) (cdr e))))))) (if (zp '${F} ${rr}) 'pole 'fine))`;
    const pres = await lisp.ask(pc, Math.max(timeoutMs, 30000));
    if (pres.ans && typeof pres.ans.result === 'string' && pres.ans.result.trim() === 'pole') return false;
  }
  const code = withPrep(`(let ((num* (lambda (e) (let ((q (oc-prep e))) (or (polylog-evalf q) (eval-num q)))))) `
    + `(list (num* (subst ${rules(xVal)} '${f})) (num* (subst ${rules(xVal + h)} '${F})) `
    + `(num* (subst ${rules(xVal - h)} '${F}))))`);
  const res = await lisp.ask(code, Math.max(timeoutMs, 30000));
  if (!res.ans || typeof res.ans.result !== 'string') return false;
  let rows;
  try { rows = parseLisp(res.ans.result); } catch { return false; }
  if (!Array.isArray(rows) || rows.length !== 3) return false;
  const [fv, a, b] = rows.map(toComplex);
  if (!fv || !a || !b) return false;
  if (!isImagSmall(fv, Math.hypot(fv[0], fv[1])) || !isImagSmall(a, Math.hypot(a[0], a[1])) || !isImagSmall(b, Math.hypot(b[0], b[1]))) return false;
  if (Math.abs(fv[0]) > FD_MAX) return false;
  const sc = Math.max(1, Math.abs(fv[0]));
  const fd = (a[0] - b[0]) / (2 * h);
  return Math.abs(fd - dv[0]) / sc <= 1e-5 && Math.abs(fd - fv[0]) / sc >= 1e-3;
}

export { randomSet, judge, decide, sampleSet, paramSets, altSet, exactDiff, fdDiff, toComplex, REAL_POINTS, COMPLEX_POINTS, EXTRA_POINTS };

function toComplex(v) {
  if (typeof v === 'number') return [v, 0];
  if (typeof v === 'string') {
    if (v === '%i') return [0, 1];
    if (v === 'nan' || v === 'inf' || v === '-inf') return null;
    const n = Number(v);
    if (Number.isFinite(n)) return [n, 0];
    return null;
  }
  if (Array.isArray(v) && v.length === 3) {
    const op = v[0];
    const a = toComplex(v[1]);
    const b = toComplex(v[2]);
    if (!a || !b) return null;
    if (op === '+') return [a[0] + b[0], a[1] + b[1]];
    if (op === '-') return [a[0] - b[0], a[1] - b[1]];
    if (op === '*') return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
    if (op === '/') {
      const d = b[0] * b[0] + b[1] * b[1];
      return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
    }
    if (op === '^') return complexPow(a, b);
    return null;
  }
  if (Array.isArray(v) && v.length === 2) {
    const neg = toComplex(v[1]);
    if (!neg) return null;
    if (v[0] === '-') return [-neg[0], -neg[1]];
    return null;
  }
  return null;
}

function complexPow(a, b) {
  // показатель вещественный (типичный случай), база комплексная
  if (b[1] === 0) {
    const r = Math.hypot(a[0], a[1]);
    const th = Math.atan2(a[1], a[0]);
    const rn = Math.pow(r, b[0]);
    const tn = th * b[0];
    return [rn * Math.cos(tn), rn * Math.sin(tn)];
  }
  return null;
}

async function evalNum(lisp, sexpr, timeoutMs) {
  const r = await lisp.ask(`(eval-num '${sexpr})`, timeoutMs);
  if (!r.ans || typeof r.ans.result !== 'string') return null;
  try { return toComplex(parseLisp(r.ans.result)); } catch { return null; }
}

async function mathSexpr(lisp, text, timeoutMs) {
  const r = await lisp.math(text, timeoutMs);
  if (!r.ans || typeof r.ans.result !== 'string') return null;
  return r.ans.result;
}

// Определённый интеграл: наше значение против value корпуса, при расхождении — квадратура Симпсона.
export async function checkDefinite(lisp, F, corpusValue, fText, variable, lower, upper, timeoutMs) {
  const ours = await evalNum(lisp, F, timeoutMs);
  const wantText = translateValue(corpusValue, variable);
  let want = null;
  if (wantText) {
    const w = await mathSexpr(lisp, wantText, timeoutMs);
    if (w) want = await evalNum(lisp, w, timeoutMs);
  }
  if (!ours) return { verdict: 'UNVERIFIED', detail: { reason: 'наше значение не вычисляется' } };
  if (want) {
    const err = Math.hypot(ours[0] - want[0], ours[1] - want[1]) / Math.max(1, Math.hypot(want[0], want[1]));
    if (err <= TOL) return { verdict: 'OK', detail: { how: 'value' } };
  }
  const fSexpr = await mathSexpr(lisp, fText, timeoutMs);
  const a = await evalNum(lisp, (await mathSexpr(lisp, lower, timeoutMs)) || lower, timeoutMs);
  const b = await evalNum(lisp, (await mathSexpr(lisp, upper, timeoutMs)) || upper, timeoutMs);
  if (!fSexpr || !a || !b) return { verdict: 'UNVERIFIED', detail: { reason: 'нет квадратуры' } };
  if (a[1] !== 0 || b[1] !== 0) return { verdict: 'UNVERIFIED', detail: { reason: 'комплексные пределы' } };
  if (!Number.isFinite(a[0]) || !Number.isFinite(b[0])) return { verdict: 'UNVERIFIED', detail: { reason: 'бесконечные пределы' } };
  const n = 200;
  const h = (b[0] - a[0]) / n;
  const terms = [];
  for (let k = 0; k <= n; k += 1) {
    const x = a[0] + k * h;
    const w = (k === 0 || k === n) ? 1 : (k % 2 ? 4 : 2);
    terms.push(`(* ${(w * h) / 3} (eval-num (subst (list (list '${variable} ${x})) '${fSexpr})))`);
  }
  const qr = await lisp.ask(`(+ ${terms.join(' ')})`, Math.max(timeoutMs, 20000));
  if (!qr.ans || typeof qr.ans.result !== 'string') return { verdict: 'UNVERIFIED', detail: { reason: 'квадратура не вычислилась' } };
  let q;
  try { q = toComplex(parseLisp(qr.ans.result)); } catch { q = null; }
  if (!q) return { verdict: 'UNVERIFIED', detail: { reason: 'квадратура не число' } };
  const err = Math.hypot(ours[0] - q[0], ours[1] - q[1]) / Math.max(1, Math.hypot(q[0], q[1]));
  if (err <= 1e-7) return { verdict: 'OK', detail: { how: 'квадратура', value: corpusValue } };
  // Симпсон по 200 интервалам на разрывной подынтегральной (floor/ceiling) ничего не доказывает: значение корпуса не
  // вычислилось (вроде factorial(2021)) — не ложный ответ, а непроверенный
  if (/\b(floor|ceiling)\b/.test(fText)) {
    return { verdict: 'UNVERIFIED', detail: { reason: 'квадратура разрывной подынтегральной ненадёжна', quad: q, ours, value: corpusValue } };
  }
  return { verdict: 'WRONG', detail: { how: 'квадратура', quad: q, ours, value: corpusValue, err } };
}

function translateValue(text, variable) {
  if (!text) return null;
  return String(text)
    .replace(/\*\*/g, '^')
    .replace(/\bpi\b/g, 'pi')
    .replace(/\boo\b/g, 'inf')
    .replace(/\bE\b/g, 'e')
    .replace(/\bI\b/g, '%i')
    .replace(/\bln\(/g, 'log(')
    .replace(/\bAbs\(/g, 'abs(')
    .replace(/\belliptic_f\(/g, 'EllipticF(')
    .replace(/\belliptic_e\(/g, 'EllipticE(')
    .replace(/\belliptic_pi\(/g, 'EllipticPi(');
}
