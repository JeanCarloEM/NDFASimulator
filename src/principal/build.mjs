/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { build } from "esbuild";
import { compile } from "sass";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const dir = "preview/principal";
fs.mkdirSync(dir, { recursive: true });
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
fs.writeFileSync(
  "preview/index.html",
  fs
    .readFileSync("ui/index.html", "utf8")
    .replace("<!-- metadata -->", metadata),
);
if (fs.existsSync("brand/build.mjs")) await import("./brand/build.mjs");
