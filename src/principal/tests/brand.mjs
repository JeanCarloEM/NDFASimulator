/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import fs from "node:fs";
import assert from "node:assert/strict";
import sharp from "sharp";
const root = "preview/principal/marca/";
async function size(name, width, height) {
  const image = await sharp(root + name + ".png").metadata();
  assert.equal(image.format, "png");
  assert.equal(image.width, width);
  assert.equal(image.height, height);
}
for (const n of [16, 32, 180, 192, 512]) await size("icone-" + n, n, n);
await size("social", 1200, 630);
for (const kind of ["simbolo", "assinatura"]) {
  for (const variant of ["cor", "branco", "preto", "cinza", "escuro"]) {
    const file = kind + "-" + variant;
    const svg = fs.readFileSync(root + file + ".svg", "utf8");
    const width = Number(svg.match(/width="(\d+)"/)[1]);
    assert.equal(kind === "simbolo", width === 100);
    for (const n of [512, 1024, 2048])
      await size(file + "-" + n, n, Math.round((n * 100) / width));
    const lines = fs.readFileSync(root + file + ".obj", "utf8").split(/\r?\n/);
    assert.equal(lines[0], "mtllib " + file + ".mtl");
    const materials = fs.readFileSync(root + file + ".mtl", "utf8");
    const edges = new Map();
    let vertices = 0;
    for (const line of lines) {
      if (line.startsWith("v ")) vertices++;
      if (line.startsWith("usemtl "))
        assert.ok(materials.includes("newmtl " + line.slice(7)));
      if (!line.startsWith("f ")) continue;
      const face = line.split(" ").slice(1).map(Number);
      assert.equal(new Set(face).size, 3);
      for (const [i, v] of face.entries()) {
        assert.ok(v > 0 && v <= vertices);
        const other = face[(i + 1) % 3],
          key = [v, other].sort().join("-");
        edges.set(key, (edges.get(key) || 0) + 1);
      }
    }
    assert.ok(edges.size > 0);
    assert.equal(
      [...edges.values()].filter((count) => count !== 2).length,
      0,
      file,
    );
  }
}
console.log("36 PNG, 10 SVG e 10 malhas OBJ com materiais e arestas fechadas.");
