# Lean: 2026-12-14, снимок 3be23662f94f5d793742a311d8a6895424465c7b

- вход: `qedra_ref=rubi-pilot`, осколков 6, таймаут на пакет 900 с
- прогон: https://github.com/evgwpw/qedra-bench/actions/runs/49408586902
- всего теорем: 219
| статус | теорем |
|---|---|
| passed | 199 |
| failed | 6 |
| failed-axioms | 0 |
| timeout | 14 |
| vacuous? | 0 |
| unknown | 0 |

| осколок | всего | passed | failed | failed-axioms | timeout | vacuous? | unknown |
|---|---|---|---|---|---|---|---|
| lean-1 | 40 | 40 | 0 | 0 | 0 | 0 | 0 |
| lean-2 | 40 | 39 | 0 | 0 | 1 | 0 | 0 |
| lean-3 | 40 | 40 | 0 | 0 | 0 | 0 | 0 |
| lean-4 | 39 | 31 | 4 | 0 | 4 | 0 | 0 |
| lean-5 | 40 | 33 | 2 | 0 | 5 | 0 | 0 |
| lean-6 | 20 | 16 | 0 | 0 | 4 | 0 | 0 |
## Не passed

- `t_4_3_1_2_144` — failed: unsolved goals | a c d x : ℂ | h32 h68 : cos (c + d * x) ≠ 0 | h_a : a ≠ 0 | h_c : c ≠ 0
- `t_4_3_1_2_145` — failed: unsolved goals | a c d x : ℂ | h32 h68 : cos (c + d * x) ≠ 0 | h_a : a ≠ 0 | h_c : c ≠ 0
- `t_4_3_1_2_154` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_162` — failed: unsolved goals | a c d x : ℂ | h32 h68 h109 : cos (c + d * x) ≠ 0 | h_a : a ≠ 0 | h_c : c ≠ 0
- `t_4_3_1_2_163` — failed: unsolved goals | a c d x : ℂ | h32 h68 h109 : cos (c + d * x) ≠ 0 | h_a : a ≠ 0 | h_c : c ≠ 0
- `t_4_3_1_2_171` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_172` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_173` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_181` — timeout: (deterministic) timeout at `isDefEq`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_182` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_87` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_88` — timeout: (deterministic) timeout at `isDefEq`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_94` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_1_2_95` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_2_1_949` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_3_1_724` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_3_1_735` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_3_3_1_737` — timeout: (deterministic) timeout at `whnf`, maximum number of heartbeats (4000000) has been reached
- `t_4_7_2_161` — failed: unsolved goals | a c d x : ℂ | h28 h57 h85 h113 : sin (c + d * x) ≠ 0 | h_a : a ≠ 0 | h_c : c ≠ 0
- `t_4_7_2_172` — failed: unsolved goals | a c d x : ℂ | h30 h59 h87 h115 h143 : sin (c + d * x) ≠ 0 | h_a : a ≠ 0 | h_c : c ≠ 0
