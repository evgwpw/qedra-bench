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
const ZERO_F = 1e-12;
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
    const t = { values: set.values, noise: 0, low: 0, match: 0, strong: 0, tolerated: 0, tc: 0, ti: 0, tb: 0, tm: 0, hard: 0, realMatch: 0, zf: 0, mid: 0 };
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
        if (!isC) { t.realMatch += 1; if (av <= ZERO_F) t.zf += 1; if (isStrong(av, absErr)) { t.strong += 1; if (av >= 1e-12 && av <= 1e12) t.mid += 1; side(row[0]); if (av <= LOW_MAX) t.low += 1; } }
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
      if (err <= NOISE_MAX && noiseConfirmed >= NOISE_EXACT) { t.match += 1; t.realMatch += 1; if (isStrong(av, absErr)) { t.strong += 1; if (av >= 1e-12 && av <= 1e12) t.mid += 1; side(row[0]); if (av <= LOW_MAX) t.low += 1; } continue; }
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
      if (ex === 'zero') { if (err <= NOISE_MAX) noiseConfirmed += 1; t.match += 1; t.realMatch += 1; if (isStrong(av, absErr)) { t.strong += 1; if (av >= 1e-12 && av <= 1e12) t.mid += 1; side(row[0]); if (av <= LOW_MAX) t.low += 1; } continue; }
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

// degenerate: ни одно сильное совпадение не лежит при 1e-12 ≤ |f| ≤ 1e12 — масштаб вырожденный (f ~ 1e-47 или 1e90): слагаемое,
// ничтожное по сравнению с f (подделка «без последнего слагаемого», вклад 1e-143), double не видит
function decide(j, zeroFOk = false, strictSets = false) {
  const d = decide0(j, zeroFOk, strictSets);
  if (d.ok) d.degenerate = j.tally.reduce((s, t) => s + t.mid, 0) === 0 && !d.zero_integrand;
  return d;
}
function decide0(j, zeroFOk = false, strictSets = false) {
  // → { ok, reason, points, ... }
  // strictSets (ORACLE.CONSTS): параметры-атомы положительны, «другой области знаков» нет — набор, в котором нет ни одного
  // совпадения, не отбрасывается (так принималась подделка константы, совпадавшая лишь в наборе с атомом ≈ 1: ζ^0,001 = 1)
  const clean = [];
  const failedSets = [];
  for (const t of j.tally) {
    if (t.hard === 0) clean.push(t);
    else if (t.realMatch === 0 && !strictSets) failedSets.push(t);
    else return { ok: false, reason: 'расхождение в double, точная проверка неубедительна', ...j.unresolved };
  }
  const match = clean.reduce((s, t) => s + t.match, 0);
  const strong = clean.reduce((s, t) => s + t.strong, 0);
  const tolerated = clean.reduce((s, t) => s + t.tolerated, 0);
  const kinds = { tc: clean.reduce((s, t) => s + t.tc, 0), ti: clean.reduce((s, t) => s + t.ti, 0), tb: clean.reduce((s, t) => s + t.tb, 0) };
  if (clean.length === 0) return { ok: false, reason: 'расхождение в double, точная проверка неубедительна', ...j.unresolved };
  const noise = clean.reduce((s, t) => s + t.noise, 0);
  const low = clean.reduce((s, t) => s + t.low, 0);
  // ORACLE.ZEROF: подынтегральная функция тождественно нулевая ((cos x + cos(x + 2π/3) + cos(x − 2π/3))²): во всех вещественных
  // точках всех наборов |f| ≤ 1e-12 и |F′| совпала с ней до TOL (абсолютно). Сильных совпадений по определению нет (там
  // |f| ≥ 1e-2); различающая сила — у абсолютного допуска: добавка вида c·x с c ≥ 1e-8 даёт расхождение. Ответ — константа
  // (любая константа — первообразная нуля), поэтому подделка «× (1 + 1e-3)» такого ответа остаётся первообразной.
  const zfN = clean.reduce((s, t) => s + t.zf, 0);
  const realN = clean.reduce((s, t) => s + t.realMatch, 0);
  if (zeroFOk && zfN >= 7 && zfN === realN && noise === 0 && failedSets.length === 0) return { ok: true, points: match, strong, noise, zero_integrand: true };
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
  if (PIECEWISE_RE.test(F)) return checkPiecewise(lisp, f, F, variable, params, timeoutMs);
  return checkCore(lisp, f, F, variable, params, timeoutMs);
}

async function checkCore(lisp, f, F, variable, params, timeoutMs, opts = {}) {
  const ints = intParamsOf(f + ' ' + F, params);
  const pos = opts.pos || new Set();
  const sets = paramSets(params, ints).map((values) => ({ values: posFix(values, pos), rows: [] }));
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
      let ex = ex0 === 'unknown' ? await trigRatDiff(lisp, F, f, variable, x, values, params, timeoutMs) : ex0;
      // ORACLE.HP: ни точная подстановка, ни тригонометрическая рациональная точка не решили (корни, log, atan в ответе):
      // строгое включение разности D − f интервальной арифметикой (40 знаков, рациональные x и параметры)
      if (ex === 'unknown') ex = await hpDiff(lisp, F, f, variable, x, values, params, timeoutMs);
      if (ex !== 'unknown' || !dv) return ex;
      return (await fdConfirmsDiff(lisp, F, f, variable, x, values, params, timeoutMs, dv)) ? 'fdwrong' : ex;
    };
  let verdict = null;
  let lastJ = null;
  const zeroFOk = isTrigPoly(f);
  for (const pass of [0, 1]) {
    const base = [...REAL_POINTS, ...COMPLEX_POINTS];
    if (pass === 1 && params.length > 0) sets.push({ values: posFix(altSet(params, ints), pos), rows: [], fresh: true });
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
    if (process.env.ORACLE_DEBUG) j.tally.forEach((t, i) => console.error(' pass', pass, 'набор', i, JSON.stringify(t.values), 'match', t.match, 'strong', t.strong, 'low', t.low, 'noise', t.noise, 'hard', t.hard, 'tol', t.tolerated, 'zf', t.zf));
    const d = decide(j, zeroFOk, !!opts.strictSets);
    if (d.ok && d.degenerate && !opts.noAbstract) {
      // ORACLE.DEGEN: OK по double только при вырожденном масштабе (f ~ 1e-47, 1e90): ничтожное слагаемое не видно. Если в ответе есть
      // замкнутые exp(c) — решает замена констант (с проверкой чувствительности); слепая — UNVERIFIED.
      const abd = await abstractConsts(lisp, f, F, variable, params, timeoutMs);
      if (abd && abd.verdict !== 'UNVERIFIED') return abd;
      if (abd && abd.detail.blind) return { verdict: 'UNVERIFIED', detail: { reason: 'вырожденный масштаб f, ' + abd.detail.reason } };
    }
    if (d.ok) {
      verdict = { verdict: 'OK', detail: { points: d.points, strong: d.strong, tolerated: d.tolerated, kinds: d.kinds, failed_sets: d.failed_sets, noise: d.noise, ...(d.zero_integrand ? { zero_integrand: true } : {}) } };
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
    const adapt = await adaptivePass(lisp, f, F, variable, params, ints, sets, lastJ, exactFn, timeoutMs, pos, !!opts.strictSets);
    if (adapt.wrong) return { verdict: 'WRONG', detail: { ...adapt.wrong, f: adapt.wrong.f, points: 0, exact: true } };
    if (adapt.ok) return { verdict: 'OK', detail: { how: 'adaptive-sets', ...adapt.ok } };
    verdict.detail.adaptive = adapt.note;
  }
  // APPELL.UNVER: ответ с F₁ Аппеля / ₂F₁, аргументы которых вне круга сходимости на всей вещественной оси (форма источника:
  // (a ± b)/(a + b·sin(c + d·x)), |·| ≥ 1 при вещественном x) — eval-num на вещественных точках отказывает, и верный ответ
  // оставался UNVERIFIED. Проверка там, где ряд сходится: комплексные x с большой мнимой частью (|sin| велик, аргументы
  // малы). Тождество dF = f в ≥ 7 различающих комплексных точках двух чистых наборов параметров доказывает его так же, как
  // вещественные точки (F аналитична; подделка расходится во всех точках).
  if (verdict && verdict.verdict === 'UNVERIFIED' && params.length > 0 && APPELL_RE.test(F)) {
    const cx = await complexAxisPass(lisp, f, F, variable, params, ints, pos, timeoutMs);
    if (cx.ok) return { verdict: 'OK', detail: { how: 'complex-axis', ...cx.ok } };
    verdict.detail.complex_axis = cx.note;
  }
  // Значения двойной точности переполняются во всех точках (exp(exp(16)), exp(x⁸·e³²), exp((2e²⁵/x)²) …): число
  // доказывается точно — D − f тождественно 0 при подстановке рациональной точки (simplify, а при остатке — expand).
  // Нужно ≥ 5 различных точек с точным нулём; любой точный ненуль — WRONG. Подделка в такой точке не обнуляется.
  if (verdict && verdict.verdict === 'UNVERIFIED' && /^меньше 7/.test(verdict.detail.reason || '')) {
    // Замена констант — первой: у неё есть проверка чувствительности (сдвиг атома ×1,001 обязан быть виден), а точная/интервальная точка
    // при ничтожном слагаемом (подделка «без последнего слагаемого» у hebisch/7034: вклад 1e-143 от f) его не видит.
    let ab = null;
    if (!opts.noAbstract) {
      ab = await abstractConsts(lisp, f, F, variable, params, timeoutMs);
      if (ab && ab.verdict !== 'UNVERIFIED') return ab;
      // слепая замена (сдвиг константы не наблюдаем): численные запасные пути (точка, центральная разность) тоже слепы — они
      // сравнивают значения при настоящих константах, где exp(exp(…)) уже 0 или inf
      if (ab && ab.detail.blind) return { verdict: 'UNVERIFIED', detail: { reason: ab.detail.reason, blind: true } };
    }
    const ex = await exactPoints(lisp, F, f, variable, params, exactFn0(lisp, F, f, variable, params, timeoutMs));
    if (ex.wrong) return { verdict: 'WRONG', detail: { x: ex.wrong, exact: true, points: 0 } };
    if (ex.zeros >= EXACT_POINTS_NEEDED) {
      // точка принята, но замена констант не подтвердила (атомы есть): значит чувствительности к константам у проверки нет
      if (ab) return { verdict: 'UNVERIFIED', detail: { reason: 'точная проверка принимает, замена констант не подтвердила: ' + ab.detail.reason, exact_zeros: ex.zeros } };
      return { verdict: 'OK', detail: { how: 'exact', exact_zeros: ex.zeros, points: verdict.detail.points } };
    }
    verdict.detail.exact_zeros = ex.zeros;
    // ORACLE.CONSTS: замкнутые константы exp(c) (exp(exp(exp 3)) переполняет double; exp(25)·… делает |f| > 1e4 во всех точках)
    // заменяются положительными параметрами (после разложения exp суммы в произведение): тождество dF = f как функция
    // параметров доказывает его и при настоящих значениях констант (параметры судятся теми же правилами, что и обычные)
    if (!opts.noAbstract) verdict.detail.abstraction = ab ? ab.detail.reason : 'нет замкнутых констант exp(c)';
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
    if (nonzero === 0 && zeros >= 8 && !opts.noAbstract) {
      // ответ с замкнутыми exp(c): значения при настоящих константах могут быть 0 / inf у подделки и оригинала одинаково
      const abf = await abstractConsts(lisp, f, F, variable, params, timeoutMs);
      if (abf && abf.verdict !== 'UNVERIFIED') return abf;
      if (abf && abf.detail.blind) return { verdict: 'UNVERIFIED', detail: { reason: 'центральная разность принимает, ' + abf.detail.reason } };
    }
    if (nonzero === 0 && zeros >= 8) return { verdict: 'OK', detail: { how: 'fd', fd_zeros: zeros, points: verdict.detail.points } };
    // ORACLE.FDWRONG: центральная разность самого F (она не использует diff) разошлась с f на ≥ 1e-3 в ≥ 8 из 24 точек и не совпала
    // ни в одной: ответ с Shi/Chi/polylog, у которого нет ни точной, ни интервальной проверки, — неверный (подделка даёт «nonzero»
    // во всех точках; верный ответ даёт «zero» в большинстве). Не засчитывается, если знаменатель ответа точно 0 (ORACLE.POLE: 0/0).
    // Верный ответ с большими слагаемыми (Shi/Chi при больших аргументах) может давать «nonzero» из-за шума значений F в double, но
    // тогда его производная diff совпадает с f в большинстве точек: поэтому WRONG — только если сильных совпадений diff почти нет
    // (< FDWRONG_MAX_STRONG, как у правила fdwrong).
    // Считаются совпадения при \|f\| ≤ 1e4 (low): при огромных \|f\| (≥ 1e8) совпадает и подделка «+ x» — слагаемое 1 ниже TOL·\|f\|.
    const strongAll = lastJ ? lastJ.tally.reduce((s, t) => s + t.low, 0) : 0;
    if (process.env.ORACLE_DEBUG) console.error('fd stage: zeros', zeros, 'nonzero', nonzero, 'lowAll', strongAll, 'lastJ', !!lastJ);
    if (zeros === 0 && nonzero >= 8 && strongAll < FDWRONG_MAX_STRONG && !(await anyPole(lisp, F, variable, values, params, timeoutMs))) {
      return { verdict: 'WRONG', detail: { how: 'fd-nonzero', fd_nonzero: nonzero, points: verdict.detail.points } };
    }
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
async function adaptivePass(lisp, f, F, variable, params, ints, sets, j, exactFn, timeoutMs, pos = new Set(), strictSets = false) {
  const separated = (values) => { const m = params.filter((p) => !ints.includes(p)).map((p) => Math.abs(values[p])); return m.every((u, i) => m.every((w, k) => k <= i || Math.abs(u - w) >= 0.25)); };
  const kept = sets.filter((s) => separated(s.values));
  const base = [...REAL_POINTS, ...COMPLEX_POINTS];
  const chosen = [];
  for (let no = 0; no < ADAPT_SETS && chosen.length < ADAPT_KEEP; no += 1) {
    const rv = randomSet(params, ints, no);
    if (!rv) continue;
    const values = posFix(rv, pos);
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
  const d = decide(j2, false, strictSets);
  if (d.ok) return { ok: { points: d.points, strong: d.strong, tolerated: d.tolerated, noise: d.noise, random_sets: chosen.length, dropped_unseparated: sets.length - kept.length } };
  return { note: d.reason };
}

// APPELL.UNVER: проверка ответа с F₁/₂F₁ в комплексных точках с большой мнимой частью (re ∈ {0; 0,31; −0,43}, |im| ∈ {2…5}).
// Ряд F₁ eval-num считает при |аргументов| ≤ 0,9; при |sin(c + d·x)| ≳ 5 аргументы вида (a ± b)/(a + b·sin) малы.
// Строгий суд: набор «чист» — ≥ 3 совпадений dF = f (допуск CX_TOL·max(1,|f|)) и ни одного расхождения (в том числе «шума»
// CX_TOL…1e-5); набор «провален» — расхождения без единого совпадения (иная ветвь степеней/корней при данных знаках
// параметров); набор с совпадениями И расхождениями — отказ. Принятие: ≥ 2 чистых наборов, провалов не больше, чем чистых,
// и ≥ 7 различающих совпадений (|f| ≤ LOW_MAX, «сильных» по isStrong) всего.
const APPELL_RE = /appell|hypergeometric|hyper/i;
// Допуск строже вещественного: аргументы F₁ при большой |Im x| малы (~e^−|Im d·x|), и возмущение аргумента на 1e-3 даёт
// невязку 5e-9 при |Im| = 2, 5e-13 при 4, 5e-15 при 5 (проба подделки «x·1,001»); невязка верного ответа — ≤ 4e-15.
// Поэтому допуск 1e-12, и принятие требует чувствительности: возмущение каждого вызова F₁ на 1e-3 обязано быть замечено
// (≥ CX_SENS_NEEDED расходящихся точек) — иначе точки ничего не доказывают о слагаемом (cxSensitivity).
const CX_TOL = 1e-12;
const CX_SENS_NEEDED = 4;
const CX_SENS_MAX_NODES = 8;
const CX_AXIS_POINTS = [];
for (const re of [0, 0.31, -0.43]) for (const im of [1, 1.5, 2, 3, 4, 5]) for (const sg of [1, -1]) CX_AXIS_POINTS.push([re, sg * im]);
const CX_CLEAN_NEEDED = 2;
const CX_LOW_NEEDED = 7;
// пути к узлам appell-f1 / hypergeometric-* в разборе ответа
function hypNodes(e, path = [], acc = []) {
  if (!Array.isArray(e)) return acc;
  if (typeof e[0] === 'string' && /^(appell|hypergeometric)/i.test(e[0])) acc.push(path);
  for (let i = 1; i < e.length; i += 1) hypNodes(e[i], path.concat(i), acc);
  return acc;
}
// узел с аргументом(ами) z (последние два у F₁, последний у ₂F₁), умноженными на 1 + 1/1000
function scaleHypArgs(e, path) {
  const walk = (u, p) => {
    if (p.length === 0) {
      const m = u.slice();
      const isApp = /^appell/i.test(u[0]);
      for (let k = (isApp ? Math.max(1, u.length - 2) : u.length - 1); k < u.length; k += 1) m[k] = ['*', '1001/1000', m[k]];
      return m;
    }
    const c = u.slice();
    c[p[0]] = walk(u[p[0]], p.slice(1));
    return c;
  };
  return walk(e, path);
}
function cxAxisTally(rows) {
  const t = { match: 0, strong: 0, low: 0, bad: 0, noise: 0 };
  for (const row of rows) {
    if (!Array.isArray(row[0])) continue;
    const fv = toComplex(row[1]);
    const dv = toComplex(row[2]);
    if (!fv || !dv) continue;
    const av = Math.hypot(fv[0], fv[1]);
    const ad = Math.hypot(dv[0], dv[1]);
    if (!Number.isFinite(av) || !Number.isFinite(ad) || av > BIG || ad > BIG) continue;
    const absErr = Math.hypot(dv[0] - fv[0], dv[1] - fv[1]);
    const err = absErr / Math.max(1, av);
    if (process.env.ORACLE_DEBUG_CX) console.error('  cx', JSON.stringify(row[0]).slice(0, 40), 'f', av.toExponential(2), 'err', err.toExponential(2));
    if (err <= CX_TOL) {
      t.match += 1;
      if (isStrong(av, absErr)) { t.strong += 1; if (av <= LOW_MAX) t.low += 1; }
    } else if (err <= NOISE_MAX) t.noise += 1;
    else t.bad += 1;
  }
  return t;
}
// Чувствительность: возмущённый ответ (один вызов F₁ за раз) обязан расходиться на этом же наборе параметров
async function cxSensitivity(lisp, f, F, variable, params, values, timeoutMs) {
  let e;
  try { e = parseTok(F); } catch { return 'ответ не разобран'; }
  const nodes = hypNodes(e);
  if (nodes.length === 0) return 'нет вызовов F₁/₂F₁';
  if (nodes.length > CX_SENS_MAX_NODES) return 'вызовов F₁/₂F₁ больше ' + CX_SENS_MAX_NODES;
  for (const path of nodes) {
    const rows = await sampleSet(lisp, f, showTok(scaleHypArgs(e, path)), variable, params, values, CX_AXIS_POINTS, timeoutMs);
    const t = cxAxisTally(rows);
    if (t.bad + t.noise < CX_SENS_NEEDED) return 'возмущение вызова F₁ не замечено (' + (t.bad + t.noise) + ' расхождений)';
  }
  return null;
}
// → { ok } | { note }: только комплексная проверка (для испытания подделок без долгих запасных путей)
export async function complexAxisCheck(lisp, fText, F, variable, timeoutMs) {
  const fRes = await lisp.math(fText, timeoutMs);
  if (!fRes.ans || typeof fRes.ans.result !== 'string') return { note: 'f не разобрана' };
  const params = paramsOf(fText, variable);
  const ints = intParamsOf(fRes.ans.result + ' ' + F, params);
  return complexAxisPass(lisp, fRes.ans.result, F, variable, params, ints, new Set(), timeoutMs);
}
async function complexAxisPass(lisp, f, F, variable, params, ints, pos, timeoutMs) {
  const candidates = paramSets(params, ints).concat([altSet(params, ints)]);
  for (let no = 0; no < 3; no += 1) { const rv = randomSet(params, ints, no); if (rv) candidates.push(rv); }
  let clean = 0;
  let failed = 0;
  let low = 0;
  let points = 0;
  let firstClean = null;
  const notes = [];
  for (const raw of candidates) {
    const values = posFix(raw, pos);
    const rows = await sampleSet(lisp, f, F, variable, params, values, CX_AXIS_POINTS, timeoutMs);
    const t = cxAxisTally(rows);
    if (t.match + t.bad + t.noise === 0) { notes.push('набор не вычислился'); continue; }
    if (t.match > 0 && (t.bad > 0 || t.noise > 0)) return { note: 'комплексные точки: набор частично совпал (' + t.match + '/' + t.bad + '/' + t.noise + ')' };
    if (t.match === 0) { failed += 1; continue; }
    if (t.match < 3) { notes.push('набор: совпадений меньше 3'); continue; }
    clean += 1; low += t.low; points += t.match;
    if (!firstClean) firstClean = values;
    if (clean >= CX_CLEAN_NEEDED && low >= CX_LOW_NEEDED) break;
  }
  if (clean >= CX_CLEAN_NEEDED && failed <= clean && low >= CX_LOW_NEEDED) {
    const sens = await cxSensitivity(lisp, f, F, variable, params, firstClean, timeoutMs);
    if (sens) return { note: 'комплексные точки: ' + sens };
    return { ok: { points, low, clean_sets: clean, failed_sets: failed } };
  }
  return { note: 'комплексные точки: чистых наборов ' + clean + ', провалов ' + failed + ', различающих ' + low + (notes.length ? '; ' + notes.join('; ') : '') };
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
// ORACLE.FDX: вторые 12 точек (ответы с Shi/Chi/polylog: eval-num даёт ~1e-10 точности, и из 12 точек «zero» набирается 4…7
// при пороге 8; критерий — ≥ 8 «zero» и ни одного «nonzero» — не менялся, точек стало вдвое больше)
const FD_X =[0.31, 0.77, 1.23, 1.7, 1.91, 2.9, 0.41, 2.67, 3.7, 5.5, 9.1, 0.07,
  0.19, 0.53, 0.97, 1.37, 1.57, 2.13, 2.33, 3.1, 4.3, 6.7, 0.23, 0.61];

const EXACT_POINTS_NEEDED = 5;
const EXACT_X = [0.77, 1.23, 1.91, 0.41, 2.67, 3.7, 0.07, 1.57];
function exactFn0(lisp, F, f, variable, params, timeoutMs) {
  const values = paramSets(params)[0];
  return async (x) => {
    const r = await exactDiff(lisp, F, f, variable, x, values, params, timeoutMs);
    return r === 'unknown' ? hpDiff(lisp, F, f, variable, x, values, params, timeoutMs) : r;
  };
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

// ---------- ORACLE.UNVERIFIED ----------

// Параметры-константы (атомы exp(c)) положительны: значения берутся из |v| со сдвигом, чтобы не совпасть с обычными параметрами.
function posFix(values, pos) {
  if (!pos || pos.size === 0) return values;
  const out = { ...values };
  // значения атомов — около 1 (0,92…1,4): степень ζ^32 тогда ощутима (ζ = 0,81 даёт ζ^32 ≈ 1e-3 и подделку константы exp(16) → exp(16,001)
  // не видно), а ζ^k не переполняется (ζ = 1,5 даёт ζ^32 ≈ 4e5 и exp от неё — переполнение во всех точках)
  let i = 0;
  for (const p of pos) {
    const fr = (Math.abs(out[p]) * 3.7 + 0.13 * i) % 1;
    if (pos.mode === 'far') {
      // вдали от 1 и от 0: [2, 7] или [1/7, 1/2] (детерминированно по значению параметра набора)
      out[p] = fr < 0.5 ? Math.round((2 + 10 * fr) * 100) / 100 : Math.round((1 / 7 + (fr - 0.5) * 2 * (0.5 - 1 / 7)) * 100) / 100;
    } else {
      out[p] = Math.round((0.92 + 0.06 * i + 0.3 * fr) * 100) / 100;
    }
    i += 1;
  }
  return out;
}

// ORACLE.ZEROF: тригонометрический многочлен (только + * - / ^ с целым показателем, sin, cos, числа, pi, x и параметры): такая
// функция не «обнуляется» недоступным для double масштабом (недо- и переполнение exp), а тождественный нуль на ≥ 7 различных
// точках серии — настоящий нуль, а не артефакт.
function isTrigPoly(f) {
  let e;
  try { e = parseTok(f); } catch { return false; }
  const ok = (u) => {
    if (!Array.isArray(u)) return true;
    const h = u[0];
    if (['+', '*', '-', 'sin', 'cos'].includes(h)) return u.slice(1).every(ok);
    if (h === '/') return u.slice(1).every(ok);
    if (h === '^') return u.length === 3 && /^-?\d+$/.test(u[2]) && ok(u[1]);
    return false;
  };
  return ok(e);
}

// ответ в одной из первых точек FD_X имеет знаменатель, точно равный 0 (x − log eˣ): значения F там — артефакт упрощения 0⁻¹·0
async function anyPole(lisp, F, variable, values, params, timeoutMs) {
  const prules = [];
  for (const p of params) {
    const pr = decimalToFraction(values[p]);
    if (!pr) return true;
    prules.push(`(list '${p} ${pr})`);
  }
  for (const x of FD_X.slice(0, 4)) {
    const xr = decimalToFraction(x);
    const code = `(letrec ((zp (lambda (e r) (cond ((not (pair? e)) #f) `
      + `((and (equal? (car e) '^) (= (length e) 3) (number? (caddr e)) (< (caddr e) 0) (equal? (subst r (cadr e)) 0)) #t) `
      + `(else (any? (lambda (u) (zp u r)) (cdr e))))))) (if (zp '${F} (list (list '${variable} ${xr}) ${prules.join(' ')})) 'pole 'fine))`;
    const res = await lisp.ask(code, Math.max(timeoutMs, 30000));
    if (!res.ans || typeof res.ans.result !== 'string' || res.ans.result.trim() === 'pole') return true;
  }
  return false;
}

// ORACLE.HP. Строгое включение D − f интервальной арифметикой модуля interval (40 знаков) в рациональной точке и при
// рациональных параметрах. 'nonzero' — включение не содержит 0 (строго: разность ≠ 0); 'zero' — |D − f| ≤ 1e-20·max(1, |f|)
// (совпадение до 20 знаков, возмущение 1e-3 так не выглядит); иначе / неподдерживаемая функция (atanh, Shi, корень
// отрицательного, …) / переполнение — 'unknown'. Константы с вложенными exp (exp(exp(exp 3))) не считаются: рациональное
// число с 10^8 цифр.
// Список рациональных «n/d» из ответа Lisp → числа double (BigInt: числитель и знаменатель могут быть по 10^300 и больше).
function ratList(text) {
  const toks = String(text).match(/-?\d+(?:\/\d+)?/g);
  if (!toks || /fail|nan/.test(text)) return null;
  return toks.map((t) => {
    const [a, b] = t.split('/');
    const n = BigInt(a);
    const d = BigInt(b || '1');
    if (d === 0n) return NaN;
    const K = 10n ** 60n;
    const q = (n * K) / d;
    return Number(q) / 1e60;
  });
}
// Приведение выражения к головам, которые считает iv-eval (+ * - / ^ exp log sin cos atan sqrt): (^ b n/2) → (^ (sqrt b) n)
// (iv-eval считает дробную степень с шириной 1e-12 при любой точности, iv-sqrt — до 10^-digits); гиперболические, их обратные,
// tan/cot/sec/csc — тождествами для вещественных аргументов (атанх — при |u| < 1, иначе log отрицательного — отказ, 'unknown').
// hplog: log рационального числа с числителем > 10^60 (значение, упрощённое до литерала: log(2022^2021/2021!)) — iv-log от такого
// литерала не считается за минуту; log q = j·log 10 + log(q/10^j), второй аргумент округлён до 10^-45 (ошибка ≤ 1e-45, далеко
// ниже порога совпадения 1e-20); результат — рациональное число (середина включения)
const HPR_LISP = `(hplog (lambda (q) (let* ((n (numer q)) (d (denom q)) `
  + `(j (- (string-length (number->string n)) (string-length (number->string d)))) (m (/ q (^ 10 j))) `
  + `(mm (/ (round (* m (^ 10 45))) (^ 10 45))) (L1 (iv-log (iv mm mm))) (L10 (iv-log (iv 10 10)))) `
  + `(+ (* j (/ (+ (iv-lo L10) (iv-hi L10)) 2)) (/ (+ (iv-lo L1) (iv-hi L1)) 2))))) `
  + `(hpr (lambda (e) (cond ((not (pair? e)) e) `
  + `((and (equal? (car e) 'log) (= (length e) 2) (number? (cadr e)) (> (cadr e) 0) `
  + `(> (string-length (number->string (numer (cadr e)))) 60)) (hplog (cadr e))) `
  + `((and (equal? (car e) '^) (= (length e) 3) (number? (caddr e)) (not (integer? (caddr e))) (= (denom (caddr e)) 2)) `
  + `(list '^ (list 'sqrt (hpr (cadr e))) (numer (caddr e)))) `
  + `((and (equal? (car e) '^) (= (length e) 3) (not (number? (caddr e)))) `
  + `(list 'exp (list '* (hpr (caddr e)) (list 'log (hpr (cadr e)))))) `
  + `(else (let* ((a (cons (car e) (map hpr (cdr e)))) (h (car a)) (u (if (pair? (cdr a)) (cadr a) #f)) `
  + `(e2u (if u (list 'exp (list '* 2 u)) #f)) (ep (if u (list 'exp u) #f)) (em (if u (list 'exp (list '- u)) #f))) `
  + `(cond ((not u) a) `
  + `((equal? h 'tanh) (list '/ (list '- e2u 1) (list '+ e2u 1))) ((equal? h 'coth) (list '/ (list '+ e2u 1) (list '- e2u 1))) `
  + `((equal? h 'sinh) (list '* 1/2 (list '- ep em))) ((equal? h 'cosh) (list '* 1/2 (list '+ ep em))) `
  + `((equal? h 'sech) (list '/ 2 (list '+ ep em))) ((equal? h 'csch) (list '/ 2 (list '- ep em))) `
  + `((equal? h 'atanh) (list '* 1/2 (list 'log (list '/ (list '+ 1 u) (list '- 1 u))))) `
  + `((equal? h 'asinh) (list 'log (list '+ u (list 'sqrt (list '+ (list '^ u 2) 1))))) `
  + `((equal? h 'acosh) (list 'log (list '+ u (list 'sqrt (list '- (list '^ u 2) 1))))) `
  + `((equal? h 'tan) (list '/ (list 'sin u) (list 'cos u))) ((equal? h 'cot) (list '/ (list 'cos u) (list 'sin u))) `
  + `((equal? h 'sec) (list '/ 1 (list 'cos u))) ((equal? h 'csc) (list '/ 1 (list 'sin u))) `
  + `(else a)))))))`;
const HP_SKIP =/\(exp \(exp \(exp|\(exp -?\d{4,}\)/;
// Два яруса точности: 40 знаков; если включение слишком широкое (сокращение слагаемых порядка 10^100), ещё раз при 140.
async function hpDiff(lisp, F, f, variable, xVal, values, params, timeoutMs) {
  const r = await hpDiffAt(lisp, F, f, variable, xVal, values, params, timeoutMs, 40);
  return r === 'unknown' ? hpDiffAt(lisp, F, f, variable, xVal, values, params, timeoutMs, 140) : r;
}
async function hpDiffAt(lisp, F, f, variable, xVal, values, params, timeoutMs, digits) {
  if (HP_SKIP.test(F + f)) return 'unknown';
  const xr = decimalToFraction(xVal);
  if (!xr) return 'unknown';
  const rules = [`(list '${variable} ${xr})`];
  for (const p of params) {
    const pr = decimalToFraction(values[p]);
    if (!pr) return 'unknown';
    rules.push(`(list '${p} ${pr})`);
  }
  // zp: ORACLE.POLE — знаменатель D точно 0 в точке (ответ 0/0): не опровержение и не подтверждение
  const code = `(letrec (${HPR_LISP} `
    + `(zp (lambda (e r) (cond ((not (pair? e)) #f) `
    + `((and (equal? (car e) '^) (= (length e) 3) (number? (caddr e)) (< (caddr e) 0) (equal? (subst r (cadr e)) 0)) #t) `
    + `(else (any? (lambda (u) (zp u r)) (cdr e))))))) `
    + `(let* ((r (list ${rules.join(' ')})) (D ${derivCode(variable, F)}) (g (subst r '${f})) (e (subst r (list '- D '${f}))) `
    + `(pp (iv-set-precision! ${digits})) `
    + `(S (if (zp D r) 'pole (try (iv-eval (hpr e) 'zz-none (iv 0 0)) (lambda (er) (list 'err er))))) `
    + `(G (if (iv? S) (try (iv-eval (hpr g) 'zz-none (iv 0 0)) (lambda (er) (list 'err er))) #f))) `
    + `(if (and (iv? S) (iv? G)) (list (iv-lo S) (iv-hi S) (iv-lo G) (iv-hi G)) (list 'fail S))))`;
  const res = await lisp.ask(code, Math.max(timeoutMs, 30000));
  if (!res.ans || typeof res.ans.result !== 'string') return 'unknown';
  const v = ratList(res.ans.result);
  if (!v || v.length !== 4) return 'unknown';
  const [lo, hi, glo, ghi] = v;
  if (![lo, hi, glo, ghi].every(Number.isFinite)) return 'unknown';
  const a = Math.max(Math.abs(glo), Math.abs(ghi));
  if (process.env.ORACLE_DEBUG) console.error('hp', digits, 'D-f in', lo, hi, 'f in', glo, ghi);
  // 'zero': |D − f| ≤ 1e-9·min(1, |f|): абсолютный допуск при |f| ≥ 1 (добавка c·x с c ≥ 1e-9 и любая подделка ×(1 ± 1e-9) при \|f\| ≥ 1
  // видны, даже когда \|f\| ~ 1e30: интервал при 140 знаках уже уже допуска), относительный при |f| < 1 (подделка ×1,001 при |f| ~ 1e-25
  // не должна сливаться с нулём: так принималась подделка ответа hebisch/7034 с f ~ 1e-24)
  const tol = 1e-9 * Math.min(1, a);
  // f должна быть разрешена включением: a > 0 и ширина ≤ 1e-6·a (exp(−22400) в 40 знаков — включение [0, 0]: подделка ×1,001 так
  // не отличается от верного ответа; hebisch/10112)
  const resolved = a > 0 && (ghi - glo) <= 1e-6 * a;
  if (resolved && Math.abs(lo) <= tol && Math.abs(hi) <= tol) return 'zero';
  // 'nonzero': строгое включение не содержит 0 (оценка строгая; ширина включения ≪ его удаления от 0 не требуется)
  if (lo > 0 || hi < 0) return 'nonzero';
  return 'unknown';
}

// ORACLE.HPVALUE. Определённый интеграл: наше значение против значения корпуса в строгих интервалах (40 знаков), когда
// double не справляется (2024^2025 ≈ 1e6700 переполняет; разность двух больших слагаемых). Отношение ours/want:
// внутри [1 − 1e-20, 1 + 1e-20] — OK (совпадение до 20 знаков с независимым значением корпуса); строго вне
// [1 − 1e-9, 1 + 1e-9] — WRONG; иначе 'unknown' (при want = 0 сравнивается разность с 1e-20).
async function hpValue(lisp, F, wantSexpr, timeoutMs) {
  const code = `(letrec (${HPR_LISP}) `
    + `(let* ((o (hpr '${F})) (w (hpr '${wantSexpr})) (pp (iv-set-precision! 40)) `
    + `(W (try (iv-eval w 'zz-none (iv 0 0)) (lambda (er) #f))) `
    + `(O (and W (try (iv-eval o 'zz-none (iv 0 0)) (lambda (er) #f)))) `
    + `(R (and O (or (> (iv-lo W) 0) (< (iv-hi W) 0)) (try (iv-eval (list '/ o w) 'zz-none (iv 0 0)) (lambda (er) #f))))) `
    + `(if R (list (iv-lo R) (iv-hi R)) 'fail)))`;
  const res = await lisp.ask(code, Math.max(timeoutMs, 60000));
  if (process.env.ORACLE_DEBUG) console.error('hpValue raw:', JSON.stringify(res.ans || res).slice(0, 400));
  if (!res.ans || typeof res.ans.result !== 'string') return 'unknown';
  const v = ratList(res.ans.result);
  if (!v || v.length !== 2) return 'unknown';
  const [lo, hi] = v;
  if (process.env.ORACLE_DEBUG) console.error('hpValue ratio in', lo, hi);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return 'unknown';
  if (lo >= 1 - 1e-20 && hi <= 1 + 1e-20) return 'zero';
  if (lo > 1 + 1e-9 || hi < 1 - 1e-9) return 'nonzero';
  return 'unknown';
}

// ---------- piecewise ----------
// Ответ (piecewise ((условие выражение) …)): каждая ветвь судится отдельно тем же оракулом.
//  (!= e r) — общий случай: ветвь судится при обычных наборах параметров (условие не обращается в равенство: значения
//    параметров набора — сотые и иррациональные, не совпадающие с особыми целыми);
//  (= e r)  — особый случай: решается линейное (по одному параметру p) уравнение e − r = 0 — p = −g(0)/(g(1) − g(0)), решение
//    проверяется подстановкой точно (simplify = 0); p заменяется найденным значением в f и в ветви, параметр исключается.
//    Если после подстановки подынтегральная функция не определена (деление на 0: 1/(a + √a·x) при a = 0), ветвь пуста —
//    интегрировать нечего, она не проверяется и в вердикт не входит (detail.vacuous).
// OK — все непустые ветви OK; любой WRONG — WRONG; иначе UNVERIFIED. Подделка (коэффициент, знак, лишнее слагаемое) в
// непустой ветви расходится там же, как и в обычном ответе. Пустую ветвь подделать нельзя — функции там нет.
const PIECEWISE_RE = /\(piecewise\s/;
function findPw(e, path = []) {
  if (!Array.isArray(e)) return null;
  if (e[0] === 'piecewise' && e.length === 2 && Array.isArray(e[1])) return path;
  for (let i = 0; i < e.length; i += 1) { const r = findPw(e[i], path.concat(i)); if (r) return r; }
  return null;
}
const getAt = (e, path) => path.reduce((a, i) => a[i], e);
function replaceAt(e, path, val) {
  if (path.length === 0) return val;
  const out = e.slice();
  out[path[0]] = replaceAt(e[path[0]], path.slice(1), val);
  return out;
}
function substTree(e, p, val) {
  if (!Array.isArray(e)) return e === p ? val : e;
  return e.map((u) => substTree(u, p, val));
}
async function solveBranch(lisp, cond, params, timeoutMs) {
  const L = showTok(cond[1]);
  const R = showTok(cond[2]);
  const mentions = (p) => new RegExp('(^|[\\s()])' + p + '($|[\\s()])').test(L + ' ' + R);
  for (const p of params.filter(mentions)) {
    const code = `(let* ((e '(- ${L} ${R})) (g0 (subst (list (list '${p} 0)) e)) (g1 (subst (list (list '${p} 1)) e)) (d (simplify (- g1 g0)))) `
      + `(if (equal? d 0) 'fail (let ((v (simplify (/ (- 0 g0) d)))) `
      + `(if (equal? (simplify (subst (list (list '${p} v)) e)) 0) (list 'sol v) 'fail))))`;
    const r = await lisp.ask(code, Math.max(timeoutMs, 15000));
    if (!r.ans || typeof r.ans.result !== 'string') continue;
    const t = parseTok(r.ans.result);
    if (Array.isArray(t) && t[0] === 'sol') return { p, val: t[1] };
  }
  return null;
}
// после подстановки p := val: определена ли f (нет деления на 0 и т. п.)
async function definedAfter(lisp, f, p, valText, timeoutMs) {
  const r = await lisp.ask(`(try (subst (list (list '${p} ${valText})) '${f}) (lambda (er) 'undefined))`, Math.max(timeoutMs, 15000));
  if (!r.ans || typeof r.ans.result !== 'string') return false;
  // subst оставляет деление на ноль символом (^ 0 -k)
  return !/undefined|\bnan\b|\binf\b|zoo|division|\bdiv|\(\^ 0 -/.test(r.ans.result);
}
async function checkWith(lisp, f, F, variable, params, timeoutMs) {
  if (PIECEWISE_RE.test(F)) return checkPiecewise(lisp, f, F, variable, params, timeoutMs);
  return checkCore(lisp, f, F, variable, params, timeoutMs);
}
async function checkPiecewise(lisp, f, F, variable, params, timeoutMs) {
  const Fe = parseTok(F);
  const path = findPw(Fe);
  const node = getAt(Fe, path);
  const parts = [];
  let vacuous = 0;
  for (const c of node[1]) {
    const cond = c[0];
    const expr = c[1];
    const Fi = replaceAt(Fe, path, expr);
    if (!Array.isArray(cond) || cond.length !== 3 || !['!=', '='].includes(cond[0])) {
      return { verdict: 'UNVERIFIED', detail: { reason: 'условие ветви piecewise не разобрано', cond: showTok(cond) } };
    }
    if (cond[0] === '!=') {
      const v = await checkWith(lisp, f, showTok(Fi), variable, params, timeoutMs);
      parts.push([showTok(cond), v.verdict]);
      if (v.verdict === 'WRONG') return { verdict: 'WRONG', detail: { ...v.detail, branch: showTok(cond) } };
      continue;
    }
    const sol = await solveBranch(lisp, cond, params, timeoutMs);
    if (!sol) return { verdict: 'UNVERIFIED', detail: { reason: 'условие равенства ветви не решено', cond: showTok(cond) } };
    const valText = showTok(sol.val);
    if (!(await definedAfter(lisp, f, sol.p, valText, timeoutMs))) {
      vacuous += 1;
      parts.push([showTok(cond), 'vacuous']);
      continue;
    }
    const f2 = (await lisp.ask(`(subst (list (list '${sol.p} ${valText})) '${f})`, Math.max(timeoutMs, 15000))).ans;
    if (!f2 || typeof f2.result !== 'string') return { verdict: 'UNVERIFIED', detail: { reason: 'ветвь: подстановка в f не вычислилась', cond: showTok(cond) } };
    const F2 = showTok(substTree(Fi, sol.p, sol.val));
    const params2 = params.filter((q) => q !== sol.p);
    const v = await checkWith(lisp, f2.result, F2, variable, params2, timeoutMs);
    parts.push([showTok(cond), v.verdict]);
    if (v.verdict === 'WRONG') return { verdict: 'WRONG', detail: { ...v.detail, branch: showTok(cond) } };
  }
  if (parts.length > vacuous && parts.every(([, v]) => v === 'OK' || v === 'vacuous')) {
    return { verdict: 'OK', detail: { how: 'piecewise', branches: parts, vacuous } };
  }
  return { verdict: 'UNVERIFIED', detail: { reason: 'piecewise: подтверждены не все ветви', branches: parts } };
}

// ---------- замкнутые константы exp(c) → положительные параметры (ORACLE.CONSTS) ----------
// Тождество dF = f доказывается как тождество по параметрам-атомам (множители exp(c) после разложения exp суммы в произведение
// exp слагаемых; общий множитель-рациональный показатель q: exp(q·u) = exp(u)^q): оно верно и при настоящих значениях
// констант. Все преобразования — тождества для вещественных аргументов (exp(a + b) = exp a · exp b), значит, f₂ = f и F₂ = F
// при настоящих значениях атомов. Принять можно только то, что верно при ЛЮБЫХ значениях атомов; отказ (разные атомы для
// равных по значению констант — exp(6) и exp(3)² приводятся к exp(3)^2 и exp(6) соответственно) даёт UNVERIFIED либо WRONG,
// поэтому каждое такое WRONG проверяется отдельно (detail.abstracted).
// Аргументы exp раскрываются системой (expand): (* (^ x -1) (+ a b (* 4 x))) → a/x + b/x + 4, и константа 4 отделяется как атом
// (иначе exp(4x/x) остаётся «настоящей» константой внутри exp, а в других местах e заменено параметром — связь потеряна).
async function expandExps(lisp, text, timeoutMs) {
  const code = `(letrec ((ex (lambda (e) (cond ((not (pair? e)) e) ((and (equal? (car e) 'exp) (= (length e) 2)) `
    + `(list 'exp (expand (ex (cadr e))))) (else (map ex e)))))) (ex '${text}))`;
  const r = await lisp.ask(code, Math.max(timeoutMs, 30000));
  return r.ans && typeof r.ans.result === 'string' ? r.ans.result : text;
}
const isRatTok = (t) => typeof t === 'string' && /^-?\d+(\/\d+)?$/.test(t);
// Рациональные числа на BigInt — для нормальной формы одночленов от атомов (exp(4)² и exp(8) — один одночлен).
const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; };
function rat(n, d = 1n) { if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return { n: n / g, d: d / g }; }
const ratOfTok = (t) => { const [a, b] = t.split('/'); return rat(BigInt(a), BigInt(b || '1')); };
const ratMul = (x, y) => rat(x.n * y.n, x.d * y.d);
const ratAdd = (x, y) => rat(x.n * y.d + y.n * x.d, x.d * y.d);
const ratTok = (x) => (x.d === 1n ? String(x.n) : `${x.n}/${x.d}`);
const isAtomName = (e) => typeof e === 'string' && /^zq\d+$/.test(e);
// Одночлен c·∏ атом^показатель (атомы zqN, pi, e): { c: рациональное, a: Map имя → рациональный показатель } | null
function mono(e) {
  if (typeof e === 'string') {
    if (isRatTok(e)) return { c: ratOfTok(e), a: new Map() };
    if (isAtomName(e) || e === 'pi' || e === 'e') return { c: rat(1n), a: new Map([[e, rat(1n)]]) };
    return null;
  }
  if (e[0] === '*') {
    let acc = { c: rat(1n), a: new Map() };
    for (const u of e.slice(1)) {
      const m = mono(u);
      if (!m) return null;
      acc = { c: ratMul(acc.c, m.c), a: new Map(acc.a) };
      for (const [k, v] of m.a) acc.a.set(k, acc.a.has(k) ? ratAdd(acc.a.get(k), v) : v);
    }
    return acc;
  }
  if (e[0] === '^' && e.length === 3 && isRatTok(e[2])) {
    const b = mono(e[1]);
    if (!b) return null;
    const r = ratOfTok(e[2]);
    let c;
    if (b.c.n === 1n && b.c.d === 1n) c = b.c;
    else if (r.d === 1n && r.n >= 0n && r.n <= 64n) c = rat(b.c.n ** r.n, b.c.d ** r.n);
    else if (r.d === 1n && r.n < 0n && r.n >= -64n && b.c.n !== 0n) c = rat(b.c.d ** -r.n, b.c.n ** -r.n);
    else return null;
    const a = new Map();
    for (const [k, v] of b.a) a.set(k, ratMul(v, r));
    return { c, a };
  }
  return null;
}
const monoKey = (a) => [...a.entries()].filter(([, v]) => v.n !== 0n).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => `${k}^${ratTok(v)}`).join('*');
function closedTree(e) {
  if (typeof e === 'string') return isRatTok(e) || /^-?\d+\.\d+$/.test(e) || e === 'pi' || e === 'e' || e === '%i' || isAtomName(e);
  return e.slice(1).every(closedTree);
}
// Слагаемые аргумента exp: вложенные суммы разворачиваются, рациональный множитель распределяется по сумме
// ((* -2 (+ 2 (* -1 x) E)) → −4, 2x, −2E): иначе константа 2 остаётся внутри exp и не отделяется как атом.
function flatTerms(arg) {
  if (!Array.isArray(arg)) return [arg];
  if (arg[0] === '+') return arg.slice(1).flatMap(flatTerms);
  if (arg[0] === '*' && arg.length >= 3) {
    const sums = arg.slice(1).filter((u) => Array.isArray(u) && u[0] === '+');
    const rest = arg.slice(1).filter((u) => !(Array.isArray(u) && u[0] === '+'));
    if (sums.length === 1 && rest.length > 0 && rest.every(isRatTok)) {
      const c = rest.reduce((a, t) => ratMul(a, ratOfTok(t)), rat(1n));
      return flatTerms(sums[0]).map((t) => (isRatTok(t) ? ratTok(ratMul(c, ratOfTok(t))) : ['*', ratTok(c), t]));
    }
  }
  return [arg];
}
// ORACLE.CONSTS.2 (согласованная замена): атом заменяется параметром, только если все вхождения замкнутой константы, из которой он
// построен, выражаются через этот атом. Базы атома — замкнутые константы в его ключе (log 5, sqrt 2, pi, e, дробные степени);
// если база остаётся в f или F вне атомов (например, 4·log 5·log x внутри открытого exp при атоме exp(2·(log 5)²)), связь
// (log 5)² = log 5 · log 5 теряется: атом блокируется (его exp остаётся настоящей функцией), замена повторяется до неподвижной точки.
const isNumTok = (t) => typeof t === 'string' && /^-?\d+(\.\d+)?(\/\d+)?$/.test(t);
function collectBases(e) {
  if (typeof e === 'string') return e === 'pi' || e === 'e' ? [e] : [];
  if (['log', 'sqrt', 'exp'].includes(e[0]) && closedTree(e)) return [e];
  if (e[0] === '^' && e.length === 3 && closedTree(e) && !(isRatTok(e[2]) && ratOfTok(e[2]).d === 1n) && !isRatTok(e[1])) return [e];
  return e.slice(1).flatMap(collectBases);
}
const hasSub = (e, s) => JSON.stringify(e) === JSON.stringify(s) || (Array.isArray(e) && e.slice(1).some((u) => hasSub(u, s)));
// доказуемо положительная замкнутая величина
function provPos(u) {
  if (typeof u === 'string') return u === 'pi' || u === 'e' || (isNumTok(u) && Number(u.split('/')[0]) > 0 && !u.startsWith('-')) || isAtomName(u);
  if (u[0] === 'exp') return true;
  if (u[0] === '+' || u[0] === '*') return u.slice(1).every(provPos);
  if (u[0] === '^' && u.length === 3) return provPos(u[1]);
  if (u[0] === 'sqrt' && u.length === 2) return provPos(u[1]);
  return false;
}
function realTree(e) {
  if (!Array.isArray(e)) return true;
  if (e[0] === 'log' && e.length === 2 && !provPos(e[1])) return false;
  if (e[0] === '^' && e.length === 3 && !(isRatTok(e[2]) && ratOfTok(e[2]).d === 1n) && !provPos(e[1])) return false;
  if (e[0] === 'sqrt' && e.length === 2 && !provPos(e[1])) return false;
  return e.slice(1).every(realTree);
}
// ключи атомов, база которых осталась вне атомов в f2 или F2
function leakedKeys(st, f2, F2) {
  const out = [];
  for (const [key, bases] of st.info) {
    if (!st.atoms.has(key)) continue;
    if (bases.some((b) => hasSub(f2, b) || hasSub(F2, b))) out.push(key);
  }
  return out;
}
function canonConsts(e, st) {
  if (!Array.isArray(e)) return e;
  const mapped = e.map((u, i) => (i === 0 ? u : canonConsts(u, st)));
  if (mapped[0] !== 'exp' || mapped.length !== 2) return mapped;
  const arg = mapped[1];
  const terms = flatTerms(arg);
  const open = [];
  const factors = [];
  const atom = (key, q) => {
    if (!st.atoms.has(key)) st.atoms.set(key, `zq${st.atoms.size + 1}`);
    const name = st.atoms.get(key);
    factors.push(q === '1' ? name : ['^', name, q]);
  };
  for (const t of terms) {
    if (!closedTree(t)) { open.push(t); continue; }
    // exp(q·log u) = u^q (u > 0): u — рациональное число или одночлен из атомов
    let lg = null;
    let lq = '1';
    if (Array.isArray(t) && t[0] === 'log' && t.length === 2) lg = t[1];
    else if (Array.isArray(t) && t[0] === '*' && t.length === 3 && isRatTok(t[1]) && Array.isArray(t[2]) && t[2][0] === 'log' && t[2].length === 2) { lq = t[1]; lg = t[2][1]; }
    if (lg !== null && mono(lg) && mono(lg).c.n > 0n) { factors.push(lq === '1' ? lg : ['^', lg, lq]); continue; }
    // exp(A·log u) = u^A, A — одночлен из атомов и рациональных (5^e = exp(e·log 5)), u > 0 — рациональное или одночлен
    if (Array.isArray(t) && t[0] === '*') {
      const lgs = t.slice(1).filter((u) => Array.isArray(u) && u[0] === 'log' && u.length === 2);
      if (lgs.length === 1) {
        const restA = t.slice(1).filter((u) => u !== lgs[0]);
        const mu = mono(lgs[0][1]);
        const ma = mono(restA.length === 1 ? restA[0] : ['*', ...restA]);
        if (mu && mu.c.n > 0n && ma) { factors.push(['^', lgs[0][1], restA.length === 1 ? restA[0] : ['*', ...restA]]); continue; }
      }
    }
    const m = mono(t);
    if (m) {
      if (m.c.n === 0n) continue;
      // exp(c·∏ атом^p): атом — по ключу одночлена (c — показатель при атоме; без атомов — степень exp(1))
      const key = m.a.size === 0 ? '1' : monoKey(m.a);
      // ORACLE.CONSTS.2: атом заблокирован (константа входит и в другие места) — exp остаётся настоящей функцией
      if (st.blocked && st.blocked.has(key)) { open.push(t); continue; }
      if (st.info && key !== '1' && !st.info.has(key)) st.info.set(key, [...m.a.keys()].filter((k) => !isAtomName(k)).map((k) => k));
      // ORACLE.CONSTS.E: в выражении есть функция, неявно содержащая e (Ei, Γ, erf, sinh …: Γ(−1, (1−x)/5) несёт e^{(x−1)/5}) —
      // замена e параметром рвёт связь e^{1/5}·e^{(x−1)/5} = e^{x/5} (hebisch/3857: верный ответ получил WRONG). Малая степень e
      // остаётся настоящим числом; большая (переполняет double) заменяется, но опровержение по такой замене не засчитывается.
      if (key === '1' && st.keepE) {
        const c = Number(m.c.n) / Number(m.c.d);
        if (Math.abs(c) <= 50) { open.push(t); continue; }
        st.unsoundE = true;
      }
      atom(key, ratTok(m.c));
    } else {
      // не одночлен (в нём log, корень, сумма): рациональные множители вложенных произведений выносятся в показатель
      const facs = [];
      const walk = (u) => { if (Array.isArray(u) && u[0] === '*') u.slice(1).forEach(walk); else facs.push(u); };
      walk(t);
      let c = rat(1n);
      const rest = [];
      for (const u of facs) { if (isRatTok(u)) c = ratMul(c, ratOfTok(u)); else rest.push(u); }
      if (c.n === 0n) continue;
      rest.sort((x, y) => (showTok(x) < showTok(y) ? -1 : 1));
      const tree = rest.length === 1 ? rest[0] : ['*', ...rest];
      const tkey = showTok(tree);
      // ORACLE.CONSTS.2: показатель обязан быть вещественным: log/дробная степень от не доказуемо положительного (log(e^{1/4} − 2) < 0 →
      // комплексный показатель) — exp(T) не «произвольный положительный параметр»
      if (st.strict && !realTree(tree)) { open.push(t); continue; }
      if (st.blocked && st.blocked.has(tkey)) { open.push(t); continue; }
      if (st.info && !st.info.has(tkey)) st.info.set(tkey, collectBases(tree));
      atom(tkey, ratTok(c));
    }
  }
  if (factors.length === 0) return mapped;
  if (open.length > 0) factors.push(['exp', open.length === 1 ? open[0] : ['+', ...open]]);
  return factors.length === 1 ? factors[0] : ['*', ...factors];
}
// Головы, производные и значения которых не содержат e неявно: при них степень e можно заменять параметром.
const E_FREE_HEADS = new Set(['+', '*', '^', '/', '-', 'exp', 'log', 'sqrt', 'abs', 'sign', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'asin', 'acos', 'atan', 'acot', 'asec', 'acsc', 'asinh', 'acosh', 'atanh', 'acoth', 'asech', 'acsch']);
function hasImplicitE(e) {
  if (!Array.isArray(e)) return false;
  if (typeof e[0] === 'string' && !E_FREE_HEADS.has(e[0])) return true;
  return e.slice(1).some(hasImplicitE);
}
async function abstractConsts(lisp, f0, F0, variable, params, timeoutMs) {
  if (/root_of|rootsum|root-sum|polylog/.test(F0)) return null;
  const f = await expandExps(lisp, f0, timeoutMs);
  const F = await expandExps(lisp, F0, timeoutMs);
  let fe;
  let Fe;
  try { fe = parseTok(f); Fe = parseTok(F); } catch { return null; }
  const keepE = hasImplicitE(fe) || hasImplicitE(Fe);
  // ORACLE.CONSTS.2: A — согласованная замена (блокировка атомов, чья база осталась вне атомов, и нереальных показателей, до
  // неподвижной точки); B — прежняя полная замена: принимается только OK (доказательство тождества по независимым параметрам верно
  // и при настоящих значениях), а WRONG по ней недоказателен (несогласованная замена рвёт связи) → UNVERIFIED.
  const blocked = new Set();
  let sa;
  for (let it = 0; it < 6; it += 1) {
    sa = { atoms: new Map(), keepE, unsoundE: false, strict: true, blocked, info: new Map() };
    sa.f2 = canonConsts(fe, sa);
    sa.F2 = canonConsts(Fe, sa);
    const lk = leakedKeys(sa, sa.f2, sa.F2).filter((k) => !blocked.has(k));
    if (lk.length === 0) break;
    lk.forEach((k) => blocked.add(k));
  }
  const sb = { atoms: new Map(), keepE, unsoundE: false };
  sb.f2 = canonConsts(fe, sb);
  sb.F2 = canonConsts(Fe, sb);
  const consistent = JSON.stringify([sa.f2, sa.F2]) === JSON.stringify([sb.f2, sb.F2]);
  if (consistent) {
    if (sb.atoms.size === 0 || sb.atoms.size > 10) return null;
    return abstractRun(lisp, sb, sb.f2, sb.F2, variable, params, timeoutMs);
  }
  let ra = null;
  if (sa.atoms.size > 0 && sa.atoms.size <= 10) {
    ra = await abstractRun(lisp, sa, sa.f2, sa.F2, variable, params, timeoutMs);
    if (ra.verdict === 'OK' || ra.verdict === 'WRONG') return { ...ra, detail: { ...ra.detail, blocked: [...blocked] } };
  }
  if (sb.atoms.size === 0 || sb.atoms.size > 10) return ra ? { ...ra, detail: { ...ra.detail, blocked: [...blocked] } } : null;
  const rb = await abstractRun(lisp, sb, sb.f2, sb.F2, variable, params, timeoutMs);
  if (rb.verdict === 'OK') return { ...rb, detail: { ...rb.detail, blocked: [...blocked], incons: true } };
  if (rb.verdict === 'WRONG') return { verdict: 'UNVERIFIED', detail: { reason: 'замена констант несогласована (база атома вне атомов): опровержение по ней не засчитывается', atoms: [...sb.atoms.keys()], blocked: [...blocked] } };
  return ra || rb;
}
async function abstractRun(lisp, st, f2, F2, variable, params, timeoutMs) {
  const names = [...st.atoms.values()];
  if (process.env.ORACLE_DEBUG) console.error('abstract:', JSON.stringify([...st.atoms.entries()]), '\n f2=', showTok(f2), '\n F2=', showTok(F2));
  // Два режима значений атомов: «far» (из [1/7, 1/2] и [2, 7]) и «near» (около 1: при больших показателях ζ^32 вдали от 1 переполняет
  // exp(exp(…)) во всех точках). OK принимается только после проверки чувствительности: подделка «атом × 1001/1000» (сдвиг константы
  // на 1e-3, как exp(c) → exp(c + 1e-3)) в F, по каждому атому отдельно, этим же оракулом и в том же режиме обязана НЕ стать OK.
  // Если сдвиг ненаблюдаем (показатель внутри exp(exp(…)), множитель ≈ 0 …) — OK не выдаётся (UNVERIFIED).
  let note = null;
  let sawBlind = false;
  for (const mode of ['far', 'near']) {
    const mk = () => { const s = new Set(names); s.mode = mode; return s; };
    const v = await checkCore(lisp, showTok(f2), showTok(F2), variable, params.concat(names), timeoutMs, { pos: mk(), noAbstract: true, strictSets: true });
    if (v.verdict === 'WRONG' && st.unsoundE) {
      return { verdict: 'UNVERIFIED', detail: { reason: 'замена констант: e заменено параметром при функции, неявно содержащей e', atoms: [...st.atoms.keys()], mode } };
    }
    if (v.verdict === 'WRONG') return { verdict: 'WRONG', detail: { ...v.detail, abstracted: [...st.atoms.keys()], mode } };
    if (v.verdict !== 'OK') { note = `${mode}: ${v.detail && v.detail.reason}`; continue; }
    // чувствительность — по каждому ВХОЖДЕНИЮ атома в F отдельно (подделка меняет одно вхождение; при сдвиге всех сразу эффект другой);
    // не больше 16 вхождений (равномерно), больше — тест неполон, и OK не выдаётся
    const occ = [];
    const walk = (e, path) => { if (!Array.isArray(e)) return; e.forEach((u, i) => { if (typeof u === 'string' && names.includes(u) && i > 0) occ.push([path.concat(i), u]); else walk(u, path.concat(i)); }); };
    walk(F2, []);
    let blind = null;
    if (occ.length > 16) blind = `вхождений атомов ${occ.length} > 16`;
    else {
      for (const [p, nm] of occ) {
        // множитель 1 + 5e-4 при вхождении как степень ζ^q — на весь узел (^ ζ q): так выглядит сдвиг константы exp(c) → exp(c + 1e-3)
        // (множитель 1 + 1e-3·ln ζ ≥ 7e-4 при ζ ∈ [2, 7]); при вхождении голого ζ — на сам ζ
        const par = p.slice(0, -1);
        const parent = getAt(F2, par);
        const target = Array.isArray(parent) && parent[0] === '^' && p[p.length - 1] === 1 ? par : p;
        const Fs = showTok(replaceAt(F2, target, ['*', mode === 'far' ? '2001/2000' : '100001/100000', getAt(F2, target)]));
        const w = await checkCore(lisp, showTok(f2), Fs, variable, params.concat(names), timeoutMs, { pos: mk(), noAbstract: true, strictSets: true });
        if (w.verdict === 'OK') { blind = nm; break; }
      }
    }
    if (blind === null) return { verdict: 'OK', detail: { how: 'const-abstraction', mode, atoms: [...st.atoms.keys()], ...v.detail } };
    note = `${mode}: сдвиг константы ${blind} (×1,001) не наблюдаем`;
    sawBlind = true;
  }
  return { verdict: 'UNVERIFIED', detail: { reason: 'замена констант параметрами не подтвердила: ' + note, atoms: [...st.atoms.keys()], blind: sawBlind } };
}

export { hpDiff, hpValue, randomSet, judge, decide, sampleSet, paramSets, altSet, exactDiff, fdDiff, toComplex, REAL_POINTS, COMPLEX_POINTS, EXTRA_POINTS };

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
  let wantS = null;
  if (wantText) {
    wantS = await mathSexpr(lisp, wantText, timeoutMs);
    if (wantS) want = await evalNum(lisp, wantS, timeoutMs);
  }
  if (ours && want) {
    const err = Math.hypot(ours[0] - want[0], ours[1] - want[1]) / Math.max(1, Math.hypot(want[0], want[1]));
    if (err <= TOL) return { verdict: 'OK', detail: { how: 'value' } };
  }
  // ORACLE.HPVALUE: значение double не вычислилось (переполнение) или разошлось — строгое сравнение с значением корпуса.
  // Расхождение со значением корпуса само по себе не опровергает (значение корпуса бывает другой ветвью/условностью):
  // 'nonzero' ничего не меняет — дальше прежняя квадратура; совпадение до 20 знаков — OK.
  // Там, где квадратура ничего не доказывает (значение не вычисляется в double; разрывная подынтегральная), строгое расхождение
  // с значением корпуса (ключ ответов) — WRONG: подделка ответа даёт отношение, строго вне [1 − 1e-9, 1 + 1e-9].
  let hp = null;
  if (wantS && /^\(/.test(F)) {
    hp = await hpValue(lisp, F, wantS, timeoutMs);
    if (hp === 'zero') return { verdict: 'OK', detail: { how: 'value-hp' } };
  }
  if (!ours) {
    if (hp === 'nonzero') return { verdict: 'WRONG', detail: { how: 'value-hp', value: corpusValue } };
    return { verdict: 'UNVERIFIED', detail: { reason: 'наше значение не вычисляется' } };
  }
  const fSexpr = await mathSexpr(lisp, fText, timeoutMs);
  // ORACLE.IMPROPER: один предел бесконечный (inf / -inf), другой конечный: подстановка x = a + t/(1 − t) (или x = b − t/(1 − t)),
  // Симпсон по 400 интервалам t ∈ [0, 1], в t = 1 значение 0 (подынтегральная убывает быстрее 1/x²: проверяется в t = 1 − 1/800);
  // допуск относительный 1e-6 (абсолютный max(1, |q|) при значениях ~1e-4 ничего не различает)
  const upInf = /^\s*\+?inf\s*$/i.test(upper);
  const loInf = /^\s*-inf\s*$/i.test(lower);
  if (fSexpr && ours && upInf !== loInf) {
    const fin = await evalNum(lisp, (await mathSexpr(lisp, upInf ? lower : upper, timeoutMs)) || (upInf ? lower : upper), timeoutMs);
    if (fin && fin[1] === 0 && Number.isFinite(fin[0])) {
      const sgn = upInf ? 1 : -1;
      const g = (t) => `(/ (eval-num (subst (list (list '${variable} ${fin[0] + sgn * (t / (1 - t))})) '${fSexpr})) ${(1 - t) * (1 - t)})`;
      const nI = 400;
      const tms = [];
      for (let k = 0; k < nI; k += 1) {
        const t = k / nI;
        const w = k === 0 ? 1 : (k % 2 ? 4 : 2);
        tms.push(`(* ${(w / nI) / 3} ${g(t)})`);
      }
      const tail = await lisp.ask(`(list (+ ${tms.join(' ')}) ${g(1 - 1 / 800)})`, Math.max(timeoutMs, 60000));
      let pair = null;
      try { pair = tail.ans && typeof tail.ans.result === 'string' ? parseLisp(tail.ans.result) : null; } catch { pair = null; }
      const qv = pair && toComplex(pair[0]);
      const tv = pair && toComplex(pair[1]);
      if (qv && tv && qv[1] === 0 && Math.abs(tv[0]) <= 1e-6 * Math.max(1e-12, Math.abs(qv[0]))) {
        const errI = Math.abs(ours[0] - qv[0]) / Math.max(1e-12, Math.abs(qv[0]));
        if (errI <= 1e-6) return { verdict: 'OK', detail: { how: 'квадратура-несобственный', value: corpusValue, q: qv[0] } };
        return { verdict: 'WRONG', detail: { how: 'квадратура-несобственный', quad: qv, ours, err: errI } };
      }
    }
  }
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
    if (hp === 'nonzero') return { verdict: 'WRONG', detail: { how: 'value-hp', value: corpusValue } };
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
