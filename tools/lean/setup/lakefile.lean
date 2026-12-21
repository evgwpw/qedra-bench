import Lake
open Lake DSL

-- LEAN.L2: проект проверки .lean из lean/catalog. Версии — пин пары
-- (lean-toolchain: v4.36.0, mathlib rev fc4f59e5…; тег mathlib v4.36.0).
-- Пакет проверки называется qedraCheck, чтобы не конфликтовать с зависимостью qedraLean
-- (QedraLean.Cert.Combinators и lemмы lever_* импортируются из публичного qedra-lean).
package qedraCheck

require mathlib from git
  "https://github.com/leanprover-community/mathlib4.git" @ "fc4f59e577feb1a4956671bc04ac18aaaf8cd842"

require qedraLean from git
  "https://github.com/evgwpw/qedra-lean.git" @ "121cd0ede072f722ffe810eee49b4cbcf7a8bd1e"
