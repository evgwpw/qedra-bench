# Lean: 2026-12-20, снимок cad569120d45d13ab27c2a19103443285bc7c3be

- вход: `qedra_ref=rubi-pilot`, осколков 12, таймаут на пакет 900 с
- прогон: https://github.com/evgwpw/qedra-bench/actions/runs/50671946607
- всего теорем: 91
| статус | теорем |
|---|---|
| passed | 72 |
| failed | 19 |
| failed-axioms | 0 |
| timeout | 0 |
| vacuous? | 0 |
| unknown | 0 |

| осколок | всего | passed | failed | failed-axioms | timeout | vacuous? | unknown |
|---|---|---|---|---|---|---|---|
| lean-1 | 8 | 7 | 1 | 0 | 0 | 0 | 0 |
| lean-10 | 8 | 8 | 0 | 0 | 0 | 0 | 0 |
| lean-11 | 8 | 7 | 1 | 0 | 0 | 0 | 0 |
| lean-12 | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| lean-2 | 8 | 7 | 1 | 0 | 0 | 0 | 0 |
| lean-3 | 8 | 4 | 4 | 0 | 0 | 0 | 0 |
| lean-4 | 8 | 8 | 0 | 0 | 0 | 0 | 0 |
| lean-5 | 8 | 6 | 2 | 0 | 0 | 0 | 0 |
| lean-6 | 8 | 3 | 5 | 0 | 0 | 0 | 0 |
| lean-7 | 8 | 6 | 2 | 0 | 0 | 0 | 0 |
| lean-8 | 8 | 7 | 1 | 0 | 0 | 0 | 0 |
| lean-9 | 8 | 6 | 2 | 0 | 0 | 0 | 0 |
## Не passed

- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_326` — failed: unsolved goals | x a B b A : ℝ | h1 : 0 < a | h2 : 0 < b | h3 : a * b * (a + b * x) ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_429` — failed: unsolved goals | x A b a B : ℝ | h1 : 0 < a + b * x | h2 : 7 * b ^ 6 ≠ 0 | h3 : b ^ 6 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_755` — failed: Tactic `apply` failed: could not unify the conclusion of `sqrt_pos.mpr` | 0 < √?m.4632 | with the goal | ((28 / 3) ^ (1 / 2))⁻¹ * (4 / 5) ^ (1 / 2) * ((1 / 5) ^ (1 / 2))⁻¹ * (2 / 3) ^ (1 / 2) < 1
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_2_quadratic_t_1_1_2_4_216` — failed: unsolved goals | x b d a c : ℝ | h1 : 0 < a | h2 : 3 * a * x ^ 3 ≠ 0 | h3 : 3 * a ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_2_1639` — failed: unsolved goals | x b a : ℝ | h1 : 0 < a | h2 : 0 < b | h3 : a * (a * x + b) ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_1_62` — failed: unsolved goals | x c a : ℝ | h1 : 7 * a * (a + c * x ^ 2) ^ (7 / 2) ≠ 0 | h2 : 7 * a ≠ 0 | h3 : a ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_1771` — failed: unsolved goals | x c d b a : ℝ | h1 : 0 < a + b * x | h2 : 0 < c + d * x | h3 : -a * d + b * c ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_2207` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 1 + 5 * x | h3 : 0 < 3 * x + 2
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_2_895` — failed: Tactic `apply` failed: could not unify the conclusion of `sqrt_pos.mpr` | 0 < √?m.1832 | with the goal | 1 + 2 ^ (1 / 2) * (9 / 4) * (√2 - 1)⁻¹ < 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_3_124` — failed: unsolved goals | x d a e c : ℝ | h1 : 0 < d | h2 : 0 < e | h3 : e ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_3_246` — failed: unsolved goals | x b d a e c : ℝ | h1 : 0 < d | h2 : 0 < e | h3 : e ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_6_94` — failed: unsolved goals | x : ℝ | h1 : 4 * (x ^ 4 + 3 * x ^ 2 + 2) ^ 2 ≠ 0 | h2 : (x ^ 4 + 3 * x ^ 2 + 2) ^ 2 ≠ 0 | h3 : x ^ 4 + 3 * x ^ 2 + 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_3_miscellaneous_t_1_3_1_318` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 2 * x + x ^ 2 | h2 : 0 < x ^ 2 + 2 * x + 2 | h3 : (x ^ 2 + 2 * x + 2) ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_3_miscellaneous_t_1_3_1_369` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 1 + 5 * x | h3 : 0 < 3 * x + 2
- `rubi_rubi_t_4_trig_functions_t_4_1_sine_t_4_1_12_206` — failed: unsolved goals | x b a d c : ℝ | h1 : 0 < c + d * x | h2 : b * d ≠ 0 | h3 : b ≠ 0
- `rubi_rubi_t_4_trig_functions_t_4_1_sine_t_4_1_7_196` — failed: Tactic `apply` failed: could not unify the conclusion of `sqrt_pos.mpr` | 0 < √?m.2453 | with the goal | 0 < 1 + cos 13 * (((1 / 5) ^ (1 / 2) + 2) ^ (1 / 2))⁻¹ * (1 / 5) ^ (1 / 4)
- `rubi_rubi_t_4_trig_functions_t_4_2_cosine_t_4_2_2_1_871` — failed: ring failed, ring expressions not equal | x B b d c A : ℝ | h1 : 0 ≤ b * cos (c + d * x) | h2 : 0 ≤ cos (c + d * x) | h3 : b ^ 2 * d * √(b * cos (c + d * x)) ≠ 0
- `rubi_rubi_t_4_trig_functions_t_4_2_cosine_t_4_2_4_1_323` — failed: ring failed, ring expressions not equal | x A C b d c B : ℝ | h1 : 0 ≤ cos (c + d * x) | h2 : 0 ≤ b * cos (c + d * x) | h3 : 0 < cos (c + d * x)
- `rubi_rubi_t_7_inverse_hyperbolic_functions_t_7_3_inverse_hyperbolic_tangent_t_7_3_4_26` — failed: unsolved goals | x a d c b : ℝ | h1 : 0 < 1 + c * x | h2 : 0 < 1 - c * x | h3 : 0 < x
