# Lean: 2026-11-30, снимок cca67e7c9e985165d8eb2c671b9bb5cf7bcfe3ab

- вход: `qedra_ref=rubi-pilot`, осколков 6, таймаут на пакет 900 с
- прогон: https://github.com/evgwpw/qedra-bench/actions/runs/46509724517
- всего теорем: 20
- генератор: `2cba01deed4323816e5a489d2c3dbb95664136a1`, ответов OK 1000, выборка 500 (seed 1), пакетов по 20, тактов на теорему 200000/undefined
| статус | теорем |
|---|---|
| passed | 11 |
| failed | 8 |
| failed-axioms | 0 |
| timeout | 1 |
| vacuous? | 0 |
| unknown | 0 |

| осколок | всего | passed | failed | failed-axioms | timeout | vacuous? | unknown |
|---|---|---|---|---|---|---|---|
| lean-3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| lean-4 | 20 | 11 | 8 | 0 | 1 | 0 | 0 |
## Пилот: по наборам

Всего ответов OK: 367 (из них не переведено генератором: 347); проценты — от проверенных.

| набор | проверено | passed | failed | failed-axioms | timeout | vacuous? | unknown | не переведено | passed, % |
|---|---|---|---|---|---|---|---|---|---|
| rubi | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 289 | 0 |
| uchebnye | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 58 | 0 |
| hebisch | 13 | 7 | 5 | 0 | 1 | 0 | 0 | 0 | 54 |
| independent | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 100 |
| blake | 2 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 50 |
| mit_bee | 2 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| **всего** | **20** | **11** | **8** | **0** | **1** | **0** | **0** | **347** | **55** |

## Пилот: Rubi по подглавам

Всего ответов OK: 289 (из них не переведено генератором: 289); проценты — от проверенных.

| подглава | проверено | passed | failed | failed-axioms | timeout | vacuous? | unknown | не переведено | passed, % |
|---|---|---|---|---|---|---|---|---|---|
| (не переведено) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 289 | 0 |
| **всего** | **0** | **0** | **0** | **0** | **0** | **0** | **0** | **289** | **0** |

## Пилот: почему не переведено

| причина | ответов |
|---|---|
| символьный показатель степени | 94 |
| голова sec | 59 |
| голова %i | 36 |
| голова e1 | 17 |
| голова EllipticF | 15 |
| голова EllipticE | 13 |
| голова root-sum | 13 |
| голова csc | 9 |
| голова appell-f1 | 9 |
| вещественная константа (не рациональная) | 8 |
| голова polylog | 8 |
| голова cot | 8 |
| голова acoth | 7 |
| голова fresnel_s | 5 |
| голова sech | 5 |
| unsupported error | 5 |
| голова Ci | 4 |
| голова lambert_w | 4 |
| голова hypergeometric-2f1 | 4 |
| голова csch | 4 |
| голова coth | 3 |
| голова asec | 2 |
| голова fresnel_c | 2 |
| голова acsc | 2 |
| голова asinh | 2 |
| голова erf | 2 |
| голова floor | 2 |
| голова gamma | 2 |
| голова Si | 1 |
| голова ceiling | 1 |
| голова acot | 1 |

## Не passed

- `blake_blake_blake_333` — failed: `ring_nf` made no progress on the goal
- `hebisch_hebisch_hebisch_1786` — failed: Type mismatch: After simplification, term | h3 | has type | -5 - 2 * x - 16 * x ^ 2 - 8 * x ^ 4 - x ^ 6 - rexp 2 ≠ 0 | but is expected to have type
- `hebisch_hebisch_hebisch_666` — failed: unsolved goals | x : ℝ | h3 : 2 ≠ 0 | hp2_h1 : 400 - x * 800 + x ^ 2 * 600 - x ^ 3 * 200 + x ^ 4 * 25 ≠ 0 | hp2_h2 : 64 - x * 64 + x ^ 2 * 16 ≠ 0
- `hebisch_hebisch_hebisch_7257` — failed: unsolved goals | case e'_9 | x : ℝ | h1 : x ^ 2 - 4 * x + 4 ≠ 0 | h2 : 2 * rexp (rexp (rexp 3 * rexp (rexp (x + 6)))) ≠ 0
- `hebisch_hebisch_hebisch_7338` — failed: unsolved goals | x : ℝ | h1 : x ^ 3 + x ^ 2 ≠ 0 | h2 : x ≠ 0 | h3 : 5 * log x ^ 3 / (x ^ 2 + x) ≠ 0
- `hebisch_hebisch_hebisch_7693` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (200000) has been reached
- `hebisch_hebisch_hebisch_9398` — failed: unsolved goals | x : ℝ | h2 : x ≠ 0 | h3 : 5 ≠ 0 | h4 : x + log x ≠ 0
- `mit_bee_mit_bee_mit_bee_131` — failed: unsolved goals | x : ℝ | h1 : sin x ^ 4 + cos x ^ 4 ≠ 0 | h2 : 0 < 2 | h3 : cos x ≠ 0
- `mit_bee_mit_bee_mit_bee_65` — failed: `simp` made no progress
