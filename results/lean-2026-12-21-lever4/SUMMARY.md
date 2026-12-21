# Lean: 2026-12-21, снимок cad569120d45d13ab27c2a19103443285bc7c3be

- вход: `qedra_ref=rubi-pilot`, осколков 4, таймаут на пакет 900 с
- прогон: https://github.com/evgwpw/qedra-bench/actions/runs/50910789121
- всего теорем: 91
| статус | теорем |
|---|---|
| passed | 35 |
| failed | 54 |
| failed-axioms | 0 |
| timeout | 2 |
| vacuous? | 0 |
| unknown | 0 |

| осколок | всего | passed | failed | failed-axioms | timeout | vacuous? | unknown |
|---|---|---|---|---|---|---|---|
| lean-1 | 23 | 11 | 10 | 0 | 2 | 0 | 0 |
| lean-2 | 23 | 4 | 19 | 0 | 0 | 0 | 0 |
| lean-3 | 23 | 11 | 12 | 0 | 0 | 0 | 0 |
| lean-4 | 22 | 9 | 13 | 0 | 0 | 0 | 0 |
## Не passed

- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_2_239` — failed: unsolved goals | x b a : ℝ | h1 : 0 < x | h2 : 9 * x ^ 9 ≠ 0 | h3 : x ^ 9 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_1110` — failed: unsolved goals | x d a B e A b : ℝ | h1 : 0 < a + b * x | h2 : 0 < d + e * x | h3 : (-a * e + b * d) ^ 5 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_1132` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 3 * x + 2 | h3 : 81 * x + 54 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_1272` — failed: unsolved goals | x : ℝ | h1 : 0 < 3 + 5 * x | h2 : 0 < 5 * x + 3 | hs1 : HasDerivAt (fun t => t) 1 x
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_1368` — failed: unsolved goals | x : ℝ | h1 : 0 < 3 + 5 * x | h2 : 0 < 5 * x + 3 | hs1 : HasDerivAt (fun t => t) 1 x
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_1490` — failed: unsolved goals | x : ℝ | h1 : 0 < 1 + -2 * x | h2 : 0 < 2 + 3 * x | h3 : 0 < 3 + 5 * x
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_1537` — failed: unsolved goals | x : ℝ | h1 : 0 < 1 + -2 * x | h2 : 0 < 1 - 2 * x | h3 : 128 - 256 * x ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_2182` — timeout: Tactic `simp` failed with a nested error: | (deterministic) timeout at `isDefEq`, maximum number of heartbeats (2000000) has been reached
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_275` — failed: unsolved goals | x c b d a : ℝ | h1 : 0 < x | h2 : 0 < a + b * x | h3 : 2 * a ^ 2 * b ^ 2 * (a + b * x) ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_66` — failed: unsolved goals | x b B a A : ℝ | h1 : 0 < x | h2 : 2 * x ^ 2 ≠ 0 | h3 : x ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_1_linear_t_1_1_1_3_755` — timeout: (deterministic) timeout at `«Mathlib.Tactic.Linarith.SimplexAlgorithm.runSimplexAlgorithm»`, maximum number of heartbeats (2000000) has been reached
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_2_quadratic_t_1_1_2_2_167` — failed: unsolved goals | x b a : ℝ | h1 : 0 < a + b * x ^ 2 | h2 : 4 * b ^ 8 * (a + b * x ^ 2) ^ 2 ≠ 0 | h3 : 4 * b ^ 8 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_2_quadratic_t_1_1_2_2_374` — failed: ring failed, ring expressions not equal | x a b : ℝ | h1 : 0 < 1 + (a + b * x ^ 2) ^ (1 / 2) * (a ^ (1 / 2))⁻¹ | h2 : 0 < 1 - (a + b * x ^ 2) ^ (1 / 2) * (a ^ (1 / 2))⁻¹ | h3 : 0 < a
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_2_quadratic_t_1_1_2_2_416` — failed: ring failed, ring expressions not equal | x b a : ℝ | h1 : 0 < 1 + (a + b * x ^ 2) ^ (1 / 2) * (a ^ (1 / 2))⁻¹ | h2 : 0 < 1 - (a + b * x ^ 2) ^ (1 / 2) * (a ^ (1 / 2))⁻¹ | h3 : 0 < a + b * x ^ 2
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_2_quadratic_t_1_1_2_4_235` — failed: unsolved goals | x b a c d : ℝ | h1 : 0 < c + d * x ^ 2 | h2 : 0 < a + b * x ^ 2 | h3 : 0 < x
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_2_quadratic_t_1_1_2_8_0` — failed: ring failed, ring expressions not equal | x B b a A : ℝ | h1 : 0 < 1 + b ^ (1 / 2) * ((a + b * x ^ 2) ^ (1 / 2))⁻¹ * x | h2 : 0 < 1 - b ^ (1 / 2) * ((a + b * x ^ 2) ^ (1 / 2))⁻¹ * x | h3 : 0 < b
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_2_1246` — failed: unsolved goals | x b a : ℝ | h1 : 0 < x | h2 : 0 < a + b * x ^ 5 | h3 : 15 * a * x ^ 15 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_2_2639` — failed: unsolved goals | x b a : ℝ | h1 : 0 < x | h2 : 0 < a + b * x ^ 3 | h3 : a ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_2_519` — failed: unsolved goals | x b a : ℝ | h1 : 0 < a + b * x ^ 3 | h2 : 5 * b ^ 3 ≠ 0 | h3 : b ^ 3 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_4_297` — failed: ring failed, ring expressions not equal | x d c : ℝ | h1 : 0 < 1 + 1 / 3 * (c + d * x ^ 3) ^ (1 / 2) * (c ^ (1 / 2))⁻¹ | h2 : 0 < 1 - 1 / 3 * (c + d * x ^ 3) ^ (1 / 2) * (c ^ (1 / 2))⁻¹ | h3 : 0 < c
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_4_620` — failed: ring failed, ring expressions not equal | x a b d c : ℝ | h1 : 0 < 1 + b ^ (1 / 2) * (c + d * x ^ 4) ^ (1 / 2) * ((-1 * a * d + b * c) ^ (1 / 2))⁻¹ | h2 : 0 < 1 - b ^ (1 / 2) * (c + d * x ^ 4) ^ (1 / 2) * ((-1 * a * d + b * c) ^ (1 / 2))⁻¹ | h3 : 0 < b
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_4_78` — failed: ring failed, ring expressions not equal | x a B b A : ℝ | h1 : 0 < a | h2 : 0 < b | h3 : 0 < a ^ (1 / 3) + b ^ (1 / 3) * x
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_3_general_t_1_1_3_4_874` — failed: unsolved goals | x c b : ℝ | h1 : 0 < x | h2 : 0 < b + c * x ^ 2 | h3 : x * (b + c * x ^ 2) ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_4_improper_t_1_1_4_2_113` — failed: ring failed, ring expressions not equal | x b a : ℝ | h1 : 0 ≤ a * x + b * x ^ (1 / 2) | h2 : 3 * b ^ 3 * √x ≠ 0 | h3 : 3 * b ^ 3 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_4_improper_t_1_1_4_2_316` — failed: ring failed, ring expressions not equal | x b a : ℝ | h1 : 9 * a * x ^ 6 ≠ 0 | h2 : 9 * a ≠ 0 | h3 : a ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_1_binomial_products_t_1_1_4_improper_t_1_1_4_2_432` — failed: unsolved goals | x b a : ℝ | h1 : 0 < x ^ 2 * (a + b * x ^ 3) | h2 : 9 * b * x ^ 3 ≠ 0 | h3 : 9 * b ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_1160` — failed: unsolved goals | x a b d c : ℝ | h1 h2 : 0 < a + b * x + c * x ^ 2 | h3 : 2 * (a + b * x + c * x ^ 2) ^ 2 ≠ 0 | h4 : (a + b * x + c * x ^ 2) ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_13` — failed: ring failed, ring expressions not equal | x c b : ℝ | h1 : 0 < 1 + c ^ (1 / 2) * ((b * x + c * x ^ 2) ^ (1 / 2))⁻¹ * x | h2 : 0 < 1 - c ^ (1 / 2) * ((b * x + c * x ^ 2) ^ (1 / 2))⁻¹ * x | h3 : 0 < c
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_1492` — failed: unsolved goals | x d a e b : ℝ | h1 : 0 < a + b * x | h2 : 0 < d + e * x | h3 : (-a * e + b * d) ^ 6 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_1771` — failed: unsolved goals | x c d b a : ℝ | h1 : 0 < a + b * x | h2 : 0 < c + d * x | h3 : -a * d + b * c ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_2207` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 1 + 5 * x | h3 : 0 < 3 * x + 2
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_2_45` — failed: ring failed, ring expressions not equal | x b c : ℝ | h1 : 0 < 1 + c ^ (1 / 2) * ((b * x + c * x ^ 2) ^ (1 / 2))⁻¹ * x | h2 : 0 < 1 - c ^ (1 / 2) * ((b * x + c * x ^ 2) ^ (1 / 2))⁻¹ * x | h3 : 0 < 1 + √c * x / √(b * x + c * x ^ 2)
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_3_1152` — failed: unsolved goals | x c B e d b A : ℝ | h1 : 0 < d + e * x | h2 : 0 < b + c * x | h3 : 0 < x
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_3_1208` — failed: ring failed, ring expressions not equal | x e B d c b A : ℝ | h1 : 3 * b ^ 2 * c * (b * x + c * x ^ 2) ^ (3 / 2) ≠ 0 | h2 : 3 * b ^ 2 * c ≠ 0 | h3 : 3 * b ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_3_1801` — failed: unsolved goals | x a A e d b B : ℝ | h1 : 0 < d + e * x | h2 : 17 * e ^ 8 ≠ 0 | h3 : e ^ 8 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_4_553` — failed: unsolved goals | x f e g d : ℝ | h1 : 0 < d + -1 * e * x | h2 : 0 < d - e * x | h3 : e ^ 3 * (d - e * x) ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_4_562` — failed: unsolved goals | x f e g d : ℝ | h1 : 0 < d + -1 * e * x | h2 : 0 < d - e * x | h3 : e ^ 3 * (d - e * x) ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_9_142` — failed: ring failed, ring expressions not equal | x a C A c b : ℝ | h1 : 0 < 1 + ((b ^ 2 + -4 * a * c) ^ (1 / 2))⁻¹ * (b + 2 * c * x) | h2 : 0 < 1 - ((b ^ 2 + -4 * a * c) ^ (1 / 2))⁻¹ * (b + 2 * c * x) | h3 : 0 < 1 + (b + 2 * c * x) / √(-4 * a * c + b ^ 2)
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_1_quadratic_t_1_2_1_9_29` — failed: unsolved goals | x A a d B e c C : ℝ | h1 : 0 < d + e * x | h2 : 5 * e ^ 2 ≠ 0 | h3 : e ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_2_232` — failed: ring failed, ring expressions not equal | x c b : ℝ | h1 : 0 < 1 + ((b * x ^ 2 + c * x ^ 4) ^ (1 / 2))⁻¹ * b ^ (1 / 2) * x | h2 : 0 < 1 - ((b * x ^ 2 + c * x ^ 4) ^ (1 / 2))⁻¹ * b ^ (1 / 2) * x | h3 : 0 < b
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_2_246` — failed: unsolved goals | x c b : ℝ | h1 : 0 < b * x ^ 2 + c * x ^ 4 | h2 : 1155 * c ^ 4 * x ^ 5 ≠ 0 | h3 : 1155 * c ^ 4 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_2_895` — failed: ring failed, ring expressions not equal | x b a : ℝ | h1 : 0 ≤ a ^ (1 / 2) - b ^ (1 / 2) | h2 : 0 ≤ a ^ (1 / 2) + b ^ (1 / 2) | h3 : 0 < a
- `rubi_rubi_t_1_algebraic_functions_t_1_2_trinomial_products_t_1_2_2_quartic_t_1_2_2_4_126` — failed: ring failed, ring expressions not equal | x c a B b A : ℝ | h1 : 0 < 1 + ((b ^ 2 + -4 * a * c) ^ (1 / 2))⁻¹ * (b + 2 * c * x ^ 2) | h2 : 0 < 1 - ((b ^ 2 + -4 * a * c) ^ (1 / 2))⁻¹ * (b + 2 * c * x ^ 2) | h3 : 0 < 1 + (b + 2 * c * x ^ 2) / √(-4 * a * c + b ^ 2)
- `rubi_rubi_t_1_algebraic_functions_t_1_3_miscellaneous_t_1_3_1_318` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 2 * x + x ^ 2 | h2 : 0 < x ^ 2 + 2 * x + 2 | h3 : (x ^ 2 + 2 * x + 2) ^ 2 ≠ 0
- `rubi_rubi_t_1_algebraic_functions_t_1_3_miscellaneous_t_1_3_1_369` — failed: unsolved goals | x : ℝ | h1 : 0 < 2 + 3 * x | h2 : 0 < 1 + 5 * x | h3 : 0 < 3 * x + 2
- `rubi_rubi_t_1_algebraic_functions_t_1_3_miscellaneous_t_1_3_2_380` — failed: ring failed, ring expressions not equal | x d a c b : ℝ | h1 : √b * √(a * c ^ 2 - d ^ 2) ≠ 0 | h2 : 0 < b | h3 : 0 < a * c ^ 2 - d ^ 2
- `rubi_rubi_t_4_trig_functions_t_4_1_sine_t_4_1_1_1_28` — failed: ring failed, ring expressions not equal | x d c : ℝ | h1 : 16384 * d ≠ 0 | h2 : d ≠ 0 | h3 : 3 - sin (c + d * x) ≠ 0
- `rubi_rubi_t_4_trig_functions_t_4_1_sine_t_4_1_12_2` — failed: unsolved goals | x d c b a : ℝ | h1 : 2 * d ≠ 0 | h2 : d ≠ 0 | hs1 : HasDerivAt (fun t => t) 1 x
- `rubi_rubi_t_4_trig_functions_t_4_1_sine_t_4_1_12_206` — failed: unsolved goals | x b a d c : ℝ | h1 : 0 < c + d * x | h2 : b * d ≠ 0 | h3 : b ≠ 0
- `rubi_rubi_t_4_trig_functions_t_4_2_cosine_t_4_2_1_1_32` — failed: ring failed, ring expressions not equal | x d c : ℝ | h1 : 16384 * d ≠ 0 | h2 : d ≠ 0 | h3 : cos (c + d * x) + 3 ≠ 0
- `rubi_rubi_t_4_trig_functions_t_4_2_cosine_t_4_2_2_1_871` — failed: Tactic `simp` failed with a nested error: | maximum recursion depth has been reached | use `set_option maxRecDepth <num>` to increase limit | use `set_option diagnostics true` to get diagnostic information
- `rubi_rubi_t_4_trig_functions_t_4_2_cosine_t_4_2_4_1_323` — failed: Tactic `simp` failed with a nested error: | maximum recursion depth has been reached | use `set_option maxRecDepth <num>` to increase limit | use `set_option diagnostics true` to get diagnostic information
- `rubi_rubi_t_5_inverse_trig_functions_t_5_3_inverse_tangent_t_5_3_2_75` — failed: unsolved goals | x c b a : ℝ | h1 : 0 < 1 + c ^ 2 * x ^ 4 | h2 : 0 < c ^ 2 * x ^ 4 + 1 | h3 : 2 * c ≠ 0
- `rubi_rubi_t_5_inverse_trig_functions_t_5_3_inverse_tangent_t_5_3_4_1125` — failed: unsolved goals | x a d c e b : ℝ | h1 : 0 < 1 + c ^ 2 * x ^ 2 | h2 : 0 < c ^ 2 * x ^ 2 + 1 | h3 : 20 * c ≠ 0
- `rubi_rubi_t_5_inverse_trig_functions_t_5_3_inverse_tangent_t_5_3_5_44` — failed: unsolved goals | x b a : ℝ | h1 : 0 < 1 + (a + b * x) ^ 2 | h2 : 0 < (a + b * x) ^ 2 + 1 | h3 : b ^ 2 ≠ 0
- `rubi_rubi_t_7_inverse_hyperbolic_functions_t_7_3_inverse_hyperbolic_tangent_t_7_3_4_26` — failed: unsolved goals | x a d c b : ℝ | h1 : 0 < 1 + c * x | h2 : 0 < 1 - c * x | h3 : 0 < x
