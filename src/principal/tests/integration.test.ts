/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { build } from "esbuild";
import { simulate } from "../core/index.ts";
import type { RequestData, Result } from "../contracts/index.ts";
import { all } from "../ui/models.ts";

/** Executa a mesma fronteira que o Web Worker usa e compara inclusive arcos e diagnósticos. */
test("integração e cópias isoladas", async () => {
  let reply: { result: Result; id: number };
  const context = {
    postMessage: (message: typeof reply) => {
      reply = structuredClone(message);
    },
    onmessage: undefined as any,
  };
  Object.assign(globalThis, { self: context });
  await import("../integration/worker.ts");
  let id = 0;
  function compare(input: RequestData) {
    const before = structuredClone(input);
    context.onmessage({
      data: { input: structuredClone(input), version: 1, id: ++id },
    });
    const expected = simulate(input);
    assert.deepEqual(input, before);
    assert.equal(reply.id, id);
    assert.deepEqual(reply.result, expected);
    return expected;
  }
  const cases: [number, string, boolean][] = [
    [0, "10", true],
    [0, "11", false],
    [0, "1x", false],
    [1, "0011", true],
    [1, "01", false],
    [2, "12,34", true],
    [2, "12,3", false],
    [3, "a1@b2.co", true],
    [3, "a1@b2.info", true],
    [3, "a1@", false],
    [4, "", true],
    [5, "1101", true],
    [6, "110", true],
    [6, "101", false],
    [7, "a".repeat(999), true],
    [9, "01a", true],
    [9, "ab", false],
  ];
  // O caso "1" termina em q1. O primeiro símbolo correto não basta para aceitar.
  for (const c of JSON.parse(fs.readFileSync("tests/casos.json", "utf8")))
    cases.push([c.model, c.word, c.accepted]);
  for (const [model, word, accepted] of cases) {
    const [alphabet, rows, finals] = all[model];
    const out = compare({
      alphabet,
      rows: rows.map((r) => r.map(String)),
      finals,
      initial: 0,
      word,
    });
    assert.ok(out.ok && out.accepted === accepted, model + " " + word);
    if (model === 9 && word === "01a") {
      assert.equal(out.arcs.length, 5);
      assert.deepEqual(
        out.steps[1].used.map((a) => a.column),
        [0, 4],
      );
      assert.deepEqual(
        out.steps[2].used.map((a) => a.column),
        [1, 4],
      );
    }
  }
  for (const cell of ["1,,2", "1,0", "0,0", ""])
    compare({
      alphabet: "a",
      rows: [[cell], [""]],
      initial: 0,
      finals: [1],
      word: "a",
    });
  assert.throws(() => context.onmessage({ data: { version: 2 } }));
});

/** Compila cada parte sozinha, sem permitir que um intermediário importe o outro lado. */
test("grafo de dependências", async () => {
  for (const [entry, forbidden] of [
    ["ui/index.tsx", /^(core|integration)\//],
    ["core/index.ts", /^(?!core\/)/],
  ] as const) {
    const output = await build({
      entryPoints: [entry],
      metafile: true,
      bundle: true,
      write: false,
      format: "esm",
    });
    for (const p of Object.keys(output.metafile.inputs))
      assert.doesNotMatch(p, forbidden);
  }
  const core = fs.readFileSync("core/index.ts", "utf8");
  assert.doesNotMatch(
    core,
    /^import |\b(?:JSON|RegExp|parseInt|eval)\b|\.(?:split|includes|indexOf|filter|map|sort|match|replace)\(/m,
  );
});
