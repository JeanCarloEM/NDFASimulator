/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { simulate, alphabet } from "../core/index.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

/** Exige definição válida para distinguir erros de modelagem de rejeições. */
function run(
  alphabet: string,
  rows: string[][],
  word: string,
  finals = [rows.length - 1],
  initial = 0,
) {
  const input = { alphabet, rows, word, finals, initial };
  const before = structuredClone(input);
  const out = simulate(input);
  assert.deepEqual(input, before);
  assert.ok(out.ok);
  return out;
}
test("fecho inicial, ciclo, convergência e caminho sem saída", () => {
  const result = run(
    "aε",
    [
      ["2,1", "1"],
      ["2", "0"],
      ["", ""],
    ],
    "a",
  );
  assert.deepEqual(result.steps[0].active, [0, 1]);
  assert.deepEqual(result.steps[1].direct, [1, 2]);
  assert.deepEqual(result.steps[1].epsilon, [0]);
  assert.equal(result.steps[1].used.length, 5);
  assert.ok(result.accepted);
  assert.ok(run("ε", [["1"], ["0"]], "").accepted);
  assert.ok(run("", [[]], "").accepted);
  assert.equal(run("a", [[""]], "aa").reason, "empty");
  assert.equal(run("a", [["0"]], "ab").position, 2);
  assert.equal(run("a", [["0"]], "a", []).reason, "nonfinal");
});
test("classes, prioridade da coluna vazia, espaço e Unicode", () => {
  const table = [
    ["", "1", "1", "0"],
    ["", "", "", ""],
  ];
  assert.equal(run("1Δαω", table, "1").accepted, false);
  for (const c of ["9", "Z", "a"]) assert.ok(run("1Δαω", table, c).accepted);
  assert.ok(run("ω", [["0"]], "0AaZ9").accepted);
  assert.equal(run("ω", [["0"]], "ω").reason, "outside");
  assert.equal(run(" 🐙", [["0", "0"]], "🐙 ").position, 2);
  assert.equal(run("a", [["1"], ["0"]], "a", [0], 1).accepted, true);
  assert.deepEqual(alphabet("🐙🐙"), {
    ok: false,
    code: "duplicate",
    column: 1,
    row: -1,
    position: -1,
  });
  for (const word of ["ε", "\ud800", "\udc00"])
    assert.equal(
      simulate({ alphabet: "", rows: [[]], word, initial: 0, finals: [] }).ok,
      false,
    );
});
test("decimais, listas e índices inválidos", () => {
  const rows = Array.from({ length: 11 }, () => ["10"]);
  rows[0] = [" 10 , 10 "];
  assert.equal(run("x", rows, "x").kind, "AFD");
  for (const cell of [
    "1,,2",
    "-1",
    "11",
    "0,",
    "  ",
    "5.5",
    "1 0",
    "9".repeat(500),
  ]) {
    rows[0] = [cell];
    assert.deepEqual(
      simulate({ alphabet: "a", rows, word: "", initial: 0, finals: [] }),
      { ok: false, code: "destination", row: 0, column: 0, position: -1 },
    );
  }
});
test("dez mil estados em ciclo e dez mil consumos", () => {
  const rows = Array.from({ length: 10000 }, (_, i) => [
    String((i + 1) % 10000),
  ]);
  const cycle = run("ε", rows, "");
  assert.equal(cycle.steps[0].active.length, 10000);
  assert.equal(cycle.steps[0].used.length, 10000);
  assert.ok(cycle.accepted);
  assert.equal(run("01", [["0", "0"]], "01".repeat(5000)).steps.length, 10001);
});
