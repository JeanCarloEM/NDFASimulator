/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { build } from "esbuild";
import { compile } from "sass";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const dir = "preview/principal";
fs.mkdirSync(dir, { recursive: true });
const packages = new Set();
const common = {
  bundle: true,
  minify: true,
  legalComments: "inline",
  metafile: true,
  target: "es2022",
};
// A entrada do navegador é a única composição. O motor também é utilizável fora do navegador.
for (const [file, entry] of [
  ["lab", "integration/index.ts"],
  ["motor", "integration/worker.ts"],
  ["core", "core/index.ts"],
]) {
  const { metafile } = await build({
    ...common,
    entryPoints: [entry],
    outfile: dir + "/" + file + ".js",
    format: file === "core" ? "esm" : "iife",
  });
  // Restringir os avisos aos módulos presentes nos arquivos entregues.
  for (const output of Object.values(metafile.outputs)) {
    for (const [input, record] of Object.entries(output.inputs)) {
      if (!input.includes("node_modules/") || !record.bytesInOutput) continue;
      const at = input.lastIndexOf("node_modules/") + "node_modules/".length;
      const name = input
        .slice(at)
        .split("/")
        .slice(0, input[at] === "@" ? 2 : 1)
        .join("/");
      packages.add(input.slice(0, at) + name);
    }
  }
  for (const [name, data] of Object.entries(metafile.inputs)) {
    if (name.startsWith("core/") && data.imports.length)
      throw Error("Import externo no núcleo: " + name);
    if (
      name.startsWith("ui/") &&
      data.imports.some((i) => /^(core|integration)\//.test(i.path))
    )
      throw Error(name);
  }
}
fs.writeFileSync(
  dir + "/lab.css",
  compile("ui/lab.scss", { style: "compressed" }).css,
);
// Esta lista também exige que os créditos visíveis sejam revisados quando o pacote mudar.
const licenses = new Map([
  ["cytoscape", "LICENSE"],
  ["@awesome.me/webawesome", "LICENSE.md"],
  ["@fortawesome/free-solid-svg-icons", "LICENSE.txt"],
  ["@fortawesome/free-brands-svg-icons", "LICENSE.txt"],
  ["@shoelace-style/localize", "LICENSE.md"],
  ...["lit", "lit-html", "lit-element", "@lit/reactive-element"].map((name) => [
    name,
    "LICENSE",
  ]),
]);
const notices = new Map();
for (const folder of [...packages].sort()) {
  const pkg = JSON.parse(fs.readFileSync(folder + "/package.json", "utf8"));
  const file = licenses.get(pkg.name);
  if (!file) throw Error("Revisar créditos e licença de " + pkg.name);
  const notice = fs
    .readFileSync(folder + "/" + file, "utf8")
    .replaceAll("\r\n", "\n")
    .trim();
  if (!notice) throw Error("Aviso vazio em " + folder);
  if (!notices.has(notice)) notices.set(notice, []);
  notices.get(notice).push(pkg.name + " " + pkg.version + " · " + pkg.license);
}
notices.set(fs.readFileSync("ui/font/LICENSE", "utf8").trim(), [
  "Manrope · OFL-1.1",
]);
fs.writeFileSync(
  dir + "/avisos.txt",
  [
    "NDFASimulator · Jean Carlo EM · Código próprio novo sob MPL-2.0",
    "https://www.mozilla.org/MPL/2.0/",
    "https://github.com/JeanCarloEM/NDFASimulator/tree/master/src/principal",
    "Acervo histórico e exceções em https://github.com/JeanCarloEM/NDFASimulator#licenciamento--licensing",
    ...[...notices].map(
      ([text, names]) => "\n" + names.join("\n") + "\n\n" + text + "\n",
    ),
  ].join("\n"),
);
fs.cpSync("ui/font", dir + "/font", { recursive: true });
for (const file of fs.readdirSync("ui"))
  if (file.includes("-LICENSE"))
    fs.copyFileSync("ui/" + file, dir + "/" + file);
fs.writeFileSync(
  dir + "/index.html",
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../"><title>NDFASimulator</title><a href="../">Abrir simulador</a></html>',
);
const metadata = fs.existsSync("ui/metadata.html")
  ? fs.readFileSync("ui/metadata.html", "utf8")
  : "";
// Pages pode manter o JS anterior em cache depois de publicar o HTML novo.
// Referenciar cada conteúdo por uma URL estável evita misturar versões.
function versioned(path) {
  const hash = createHash("sha256")
    .update(fs.readFileSync("preview/" + path))
    .digest("hex");
  return path + "?v=" + hash.slice(0, 16);
}
fs.writeFileSync(
  "preview/index.html",
  fs
    .readFileSync("ui/index.html", "utf8")
    .replace("<!-- metadata -->", metadata)
    .replaceAll("principal/lab.js", versioned("principal/lab.js"))
    .replaceAll("principal/lab.css", versioned("principal/lab.css"))
    .replaceAll("principal/avisos.txt", versioned("principal/avisos.txt")),
);
if (fs.existsSync("brand/build.mjs")) await import("./brand/build.mjs");
