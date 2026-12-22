# Lean: 2026-12-22, снимок cad569120d45d13ab27c2a19103443285bc7c3be

- вход: `qedra_ref=rubi-pilot`, осколков 4, таймаут на пакет 900 с
- прогон: https://github.com/evgwpw/qedra-bench/actions/runs/51183158882
- всего теорем: 91
| статус | теорем |
|---|---|
| passed | 88 |
| failed | 2 |
| failed-axioms | 0 |
| timeout | 1 |
| vacuous? | 0 |
| unknown | 0 |

| осколок | всего | passed | failed | failed-axioms | timeout | vacuous? | unknown |
|---|---|---|---|---|---|---|---|
| lean-1 | 23 | 22 | 0 | 0 | 1 | 0 | 0 |
| lean-2 | 23 | 21 | 2 | 0 | 0 | 0 | 0 |
| lean-3 | 23 | 23 | 0 | 0 | 0 | 0 | 0 |
| lean-4 | 22 | 22 | 0 | 0 | 0 | 0 | 0 |
## Не passed

- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_755` — timeout: (deterministic) timeout at `«Mathlib.Tactic.Linarith.SimplexAlgorithm.runSimplexAlgorithm»`, maximum number of heartbeats (2000000) has been reached
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_2207` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 1 + 5 * x | h3 : 0 < 3 * x + 2
- `rubi_rubi_t_1_algebraic_functions_t_1_3_miscellaneous_t_1_3_1_369` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 1 + 5 * x | h3 : 0 < 3 * x + 2
