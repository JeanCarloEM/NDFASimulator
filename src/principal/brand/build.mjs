/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import fs from "node:fs";
import { openSync } from "fontkit";
import { Shape, Path, ExtrudeGeometry, Vector2, CubicBezierCurve } from "three";
import polygons from "polygon-clipping";
import sharp from "sharp";

const output = "preview/principal/marca";
fs.mkdirSync(output, { recursive: true });
const colors = {
  cor: ["#112842", "#00796B"],
  preto: ["#000000", "#000000"],
  branco: ["#FFFFFF", "#FFFFFF"],
  cinza: ["#404040", "#898989"],
  escuro: ["#EDF7FF", "#57E6C1"],
};
const point = (x, y) => new Vector2(x, y);
/** Contorno circular comum ao SVG e à extrusão. */
function disk(x, y, r) {
  const ring = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i * Math.PI) / 48;
    ring.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
  }
  ring[96] = ring[0];
  return [ring];
}
/** Aproxima o traço vetorial de largura 14 pelo deslocamento nas duas normais. */
function branch(y, end) {
  const curve = new CubicBezierCurve(
    point(28, 50),
    point(49, 50),
    point(41, y),
    point(end, y),
  );
  const left = [],
    right = [];
  for (let i = 0; i <= 72; i++) {
    const t = i / 72,
      p = curve.getPoint(t),
      v = curve.getTangent(t);
    left.push([p.x - 7 * v.y, p.y + 7 * v.x]);
    right.push([p.x + 7 * v.y, p.y - 7 * v.x]);
  }
  return [[...left, ...right.reverse(), left[0]]];
}
const ring = disk(77, 21, 21);
const body = polygons.difference(
  polygons.union(
    disk(12, 50, 12),
    [
      [
        [12, 43],
        [28, 43],
        [28, 57],
        [12, 57],
        [12, 43],
      ],
    ],
    branch(21, 58),
    branch(79, 64),
    disk(75, 79, 14),
  ),
  ring,
);
const marker = [
  ...polygons.difference(ring, disk(77, 21, 11)),
  disk(77, 21, 5),
];
/** Converte os glifos aprovados em curvas independentes da fonte instalada. */
function lettering() {
  let x = 100 + (100 * 0.42) / 1.48;
  const contours = [],
    holes = [];
  for (const [weight, text] of [
    [700, "NDFA"],
    [500, "Simulator"],
  ]) {
    const font = openSync("ui/font/" + weight + ".woff2"),
      run = font.layout(text),
      k = 100 / 1.48 / font.unitsPerEm;
    for (const [i, glyph] of run.glyphs.entries()) {
      let path;
      for (const { command, args } of glyph.path.commands) {
        const a = args.map((value, j) =>
          j % 2 ? 74.3 - value * k : x + value * k,
        );
        if (command === "moveTo") {
          path = new Path();
          path.moveTo(...a);
        } else if (command === "lineTo") path.lineTo(...a);
        else if (command === "quadraticCurveTo") path.quadraticCurveTo(...a);
        else if (command === "bezierCurveTo") path.bezierCurveTo(...a);
        else if (command === "closePath") {
          const points = path.getPoints(12).map((p) => p.toArray());
          points.push(points[0]);
          const area = points
            .slice(1)
            .reduce(
              (sum, [x, y], j) => sum + points[j][0] * y - x * points[j][1],
              0,
            );
          if (area > 0) contours.push([points]);
          else holes.push([points]);
        } else throw Error(command);
      }
      x += run.positions[i].xAdvance * k - (0.055 * 100) / 1.48;
    }
  }
  // Manrope usa componentes sobrepostos. Unir traços de mesmo sentido antes de recortar os olhos.
  return {
    shapes: polygons.difference(polygons.union(...contours), ...holes),
    width: Math.ceil(x + 6),
  };
}
const letters = lettering();
const round = (n) => Number(n.toFixed(4));
/** Um único caminho por tinta. A mesma geometria dá origem ao PNG e ao OBJ. */
function vector(geometry, fill) {
  const d = geometry
    .flatMap((poly) =>
      poly.map(
        (r) => "M" + r.map((p) => p.map(round).join(",")).join("L") + "Z",
      ),
    )
    .join("");
  return '<path fill="' + fill + '" fill-rule="evenodd" d="' + d + '"/>';
}
/** Gera faces triangulares com índice compartilhado, origem no canto inferior esquerdo. */
function mesh(groups) {
  const vertices = [],
    faces = [];
  for (const [name, polys] of groups) {
    faces.push("usemtl " + name);
    for (const [outer, ...holes] of polys) {
      const indices = new Map();
      const loop = (r) => r.slice(0, -1).map(([x, y]) => point(x, 100 - y));
      const shape = new Shape(loop(outer));
      shape.holes = holes.map((r) => new Path(loop(r)));
      const g = new ExtrudeGeometry(shape, {
        depth: 6,
        bevelSize: 0.75,
        bevelThickness: 1,
        bevelSegments: 2,
      });
      const coords = g.getAttribute("position");
      for (let i = 0; i < coords.count; i += 3) {
        const ids = [];
        for (let j = i; j < i + 3; j++) {
          const key = [coords.getX(j), coords.getY(j), coords.getZ(j) + 1]
            .map(round)
            .join(" ");
          if (!indices.has(key)) indices.set(key, vertices.push(key));
          ids.push(indices.get(key));
        }
        if (new Set(ids).size === 3) faces.push("f " + ids.join(" "));
      }
      g.dispose();
    }
  }
  return (
    vertices
      .map((v) => "v " + v)
      .concat(faces)
      .join("\n") + "\n"
  );
}
for (const signature of [false, true]) {
  const base = signature ? "assinatura" : "simbolo",
    width = signature ? letters.width : 100;
  const front = signature ? [...body, ...letters.shapes] : body;
  const obj = mesh([
    ["base", front],
    ["anel", marker],
  ]);
  for (const [name, [ink, accent]] of Object.entries(colors)) {
    const id = base + "-" + name,
      file = output + "/" + id;
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      width +
      ' 100" width="' +
      width +
      '" height="100"><title>NDFASimulator</title>' +
      vector(front, ink) +
      vector(marker, accent) +
      "</svg>";
    fs.writeFileSync(file + ".svg", svg);
    fs.writeFileSync(
      file + ".obj",
      "mtllib " + id + ".mtl\no " + id + "\n" + obj,
    );
    fs.writeFileSync(
      file + ".mtl",
      [
        ["base", ink],
        ["anel", accent],
      ]
        .map(
          ([label, c]) =>
            "newmtl " +
            label +
            "\nKd " +
            [1, 3, 5]
              .map((i) => round(parseInt(c.slice(i, i + 2), 16) / 255))
              .join(" ") +
            "\n",
        )
        .join("\n"),
    );
    for (const size of [512, 1024, 2048]) {
      await sharp(Buffer.from(svg), { density: Math.ceil((72 * size) / width) })
        .resize(size)
        .png()
        .toFile(file + "-" + size + ".png");
    }
  }
}
for (const size of [16, 32, 180, 192, 512]) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#091828" rx="21"/><g transform="translate(9,8) scale(.84)">' +
    vector(body, "#EDF7FF") +
    vector(size === 16 ? marker.slice(0, 1) : marker, "#57E6C1") +
    "</g></svg>";
  await sharp(Buffer.from(svg), { density: 500 })
    .resize(size)
    .png()
    .toFile(output + "/icone-" + size + ".png");
}
const logo = await sharp(output + "/assinatura-escuro-2048.png")
  .resize(960)
  .png()
  .toBuffer();
await sharp({
  create: { width: 1200, height: 630, channels: 3, background: "#091828" },
})
  .composite([{ input: logo, gravity: "center" }])
  .png()
  .toFile(output + "/social.png");
fs.copyFileSync("brand/manual.html", output + "/manual.html");
