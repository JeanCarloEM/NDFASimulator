/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import models from "./examples.json" with { type: "json" };
/** Modelos editáveis. A palavra não inclui os resultados esperados. */
type Model = [string, (string | number)[][], number[]];
const count = Array.from({ length: 1000 }, (_, i) => [i === 999 ? "" : i + 1]);
export const all: Model[] = [
  ...(models as Model[]),
  ["ε", [[1], [0]], [1]],
  [
    "01",
    [
      [1, 0],
      [1, 2],
      [1, 0],
    ],
    [2],
  ],
  [
    "01",
    [
      [0, 1],
      [2, 0],
      [1, 2],
    ],
    [0],
  ],
  ["a", count, [999]],
  ["", [[]], []],
  [
    "01abε",
    [
      [0, 0, 1, 1, 1],
      ["", "", "", "", ""],
    ],
    [1],
  ],
];
export const samples = [
  ["1010", "10", "11", "1x", ""],
  ["0011", "01", ""],
  ["12,34", "12,3"],
  ["a1@b2.info", "a1@b2.co", "a1@"],
  ["", "a"],
  ["1101", "1010"],
  ["110", "101", ""],
  ["a".repeat(999), "a".repeat(998)],
  [],
  ["01a", "b", "ab", ""],
];
