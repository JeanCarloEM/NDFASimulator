// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const cp = require("node:child_process");
const { documentPage, inspectRcf, localLink, relativeName } = require("../../../core/runtime/scripts/document-markdown");
const { createZipFromDirectory } = require("../../../core/runtime/scripts/archive");
const { documentationArchiveName } = require("../../../core/runtime/scripts/release-trigger-policy");
const { resolveRepositoryBoundary, assertRepositoryTarget, replaceRepositoryFile } = require("../../../core/runtime/scripts/repository-boundary");
const CONFIG = "config/documentation.json";
const CACHE = ".ia.rules/cache/documentation";

/** Consulta objetos Git sem checkout, filtros de conversão ou execução de código das revisões. */
function git(root, args) {
  return cp.execFileSync("git", ["-C", root, ...args], { maxBuffer: 64 * 1024 * 1024, timeout: 60000, windowsHide: true });
}

/** Expõe somente blobs regulares da revisão e conserva os bytes originais das fontes. */
function revisionView(root, ref, cache = new Map()) {
  const revision = git(root, ["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"]).toString().trim();
  const tree = git(root, ["ls-tree", "-rz", revision]).toString().split("\0");
  const blobs = new Map();
  for (const item of tree) {
    const match = /^100(?:644|755) blob ([a-f0-9]+)\t(.+)$/su.exec(item);
    if (match) blobs.set(match[2], match[1]);
  }
  /** Enumera apenas descendentes, evitando confusão entre prefixos de nomes. */
  const list = dir => [...blobs.keys()].filter(name => name.startsWith(dir + "/"));
  return { revision, list, exists: name => blobs.has(name) || list(name).length > 0,
    read: name => {
      if (!blobs.has(name)) throw new Error("FONTE_DOCUMENTAL_AUSENTE:" + name);
      const oid = blobs.get(name);
      if (!cache.has(oid)) cache.set(oid, git(root, ["cat-file", "blob", oid]));
      return cache.get(oid);
    } };
}

/** Lê a mesma configuração ao verificar um RCF local ou uma revisão histórica. */
function configuration(view) {
  return view.exists(CONFIG) ? JSON.parse(view.read(CONFIG).toString()) : {};
}

/** Inspeciona alterações ainda sem commit usando os mesmos critérios do arquivo publicado. */
function workingRcf(root) {
  const boundary = resolveRepositoryBoundary(root);
  /** Confina inclusive os links locais consultados durante a verificação. */
  const resolve = name => assertRepositoryTarget(boundary, name, { allowHardlink: true });
  /** Enumera Markdown regular sem atravessar links ou repositórios aninhados. */
  function list(name) {
    const directory = resolve(name);
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
      const child = name + "/" + entry.name;
      return entry.isDirectory() ? list(child) : entry.isFile() ? [child] : [];
    });
  }
  const view = { read: name => fs.readFileSync(resolve(name)), exists: name => fs.existsSync(resolve(name)), list };
  return inspectRcf(view, configuration(view).rcf);
}

/** Extrai apenas os comentários documentais de arquivos nativos explicitamente selecionados. */
function nativeMarkdown(file, source) {
  let blocks;
  if (/\.(?:[cm]?[jt]sx?)$/iu.test(file)) {
    blocks = [...source.matchAll(/\/\*\*([\s\S]*?)\*\//gu)].map(m => m[1].replace(/^\s*\* ?/gmu, "").trim());
  } else if (/\.(?:sh|bash)$/iu.test(file)) {
    blocks = [...source.matchAll(/^(?:##[^\n]*(?:\n|$))+/gmu)].map(m => m[0].replace(/^## ?/gmu, "").trim());
  } else throw new Error("FORMATO_DOCUMENTAL_NATIVO_INVALIDO:" + file);
  if (!blocks.filter(Boolean).length) throw new Error("DOCUMENTACAO_NATIVA_AUSENTE:" + file);
  return Buffer.from("# " + file + "\n\n" + blocks.filter(Boolean).join("\n\n") + "\n");
}

/** Seleciona documentos, mídias referenciadas e RCF, incluindo origem separada fixada no produto. */
function snapshot(root, ref, cache = new Map()) {
  const product = revisionView(root, ref, cache);
  const config = configuration(product);
  let view = product;
  if (config.source) {
    if (!config.source.repository || !/^[a-f0-9]{40,64}$/u.test(config.source.revision)) throw new Error("ORIGEM_DOCUMENTAL_NAO_FIXADA");
    view = revisionView(path.resolve(root, config.source.repository), config.source.revision, cache);
  }
  const rcf = inspectRcf(view, config.rcf);
  const selected = new Map();
  const paths = new Set(rcf.files);
  const defaults = ["README.md", "docs"].filter(name => view.exists(name));
  for (const name of config.documents ?? defaults) {
    relativeName(name);
    const files = name.endsWith(".md") ? [name] : view.list(name).filter(f => /\.md$/iu.test(f));
    if (!files.length) throw new Error("FONTE_DOCUMENTAL_AUSENTE:" + name);
    files.forEach(f => paths.add(f));
  }
  for (const file of paths) {
    relativeName(file);
    const bytes = view.read(file);
    selected.set(file, bytes);
    if (!bytes.includes("!")) continue;
    for (const link of documentPage(bytes.toString()).links.filter(l => l.image)) {
      const image = localLink(file, link.href);
      if (image && /\.(?:png|gif|jpe?g|webp|avif)$/iu.test(image.name)) selected.set(relativeName(image.name), view.read(image.name));
    }
  }
  for (const file of config.native || []) {
    relativeName(file);
    const target = file + ".md";
    if (selected.has(target)) throw new Error("COLISAO_DOCUMENTAL:" + target);
    selected.set(target, nativeMarkdown(file, view.read(file).toString()));
  }
  const entries = [...selected].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const digest = crypto.createHash("sha256");
  const portable = new Set();
  for (const [name, bytes] of entries) {
    const key = name.normalize("NFC").toLowerCase();
    if (portable.has(key)) throw new Error("COLISAO_DOCUMENTAL:" + name);
    portable.add(key);
    digest.update(JSON.stringify([name, bytes.length])).update(bytes);
  }
  return { files: new Map(entries), digest: digest.digest("hex"), revision: view.revision, product: product.revision,
    repository: config.source?.url || config.repositoryUrl || "", entry: paths.has("README.md") ? "README.md" : rcf.entry };
}

/** Materializa ZIP determinístico em diretório próprio e troca o destino somente após compactar. */
function packageDocumentation(root, version, revision = "HEAD") {
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/u.test(version)) throw new Error("VERSAO_DOCUMENTAL_INVALIDA");
  const boundary = resolveRepositoryBoundary(root);
  const data = snapshot(root, revision);
  const cache = assertRepositoryTarget(boundary, CACHE);
  fs.mkdirSync(cache, { recursive: true });
  const stage = fs.mkdtempSync(path.join(cache, "zip-"));
  try {
    const files = path.join(stage, "files");
    for (const [file, bytes] of data.files) replaceRepositoryFile(boundary, path.join(files, file), bytes);
    const asset = documentationArchiveName(version);
    const temp = path.join(stage, asset);
    createZipFromDirectory(files, temp);
    const bytes = fs.readFileSync(temp);
    const dest = path.join(CACHE, asset);
    replaceRepositoryFile(boundary, dest, bytes);
    return { asset: dest.split(path.sep).join("/"), revision: data.revision, contentSha256: data.digest,
      sha256: crypto.createHash("sha256").update(bytes).digest("hex"), files: [...data.files.keys()] };
  } finally { fs.rmSync(assertRepositoryTarget(boundary, stage), { recursive: true, force: true }); }
}

/** Escapa metadados e atributos antes de construir o documento HTML. */
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/gu, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Produz caminhos relativos compatíveis também com hospedagem em subdiretórios. */
function pagePath(state, file) {
  return "states/" + state.digest + "/" + file + (/\.md$/iu.test(file) ? ".html" : "");
}

/** Renderiza uma página com navegação nativa, seletor por teclado e links relativos à própria fonte. */
function renderPage(state, file, location, states) {
  /** Codifica os segmentos sem consumir separadores ou fragmentos. */
  const relative = target => path.posix.relative(path.posix.dirname(location), target).split("/").map(encodeURIComponent).join("/");
  /** Preserva a navegação entre documentos selecionados e referencia o restante na origem identificada. */
  const rewrite = href => {
    const link = localLink(file, href);
    if (!link) return href;
    const hash = link.fragment ? "#" + encodeURIComponent(link.fragment) : "";
    if (state.files.has(link.name)) return relative(pagePath(state, link.name)) + hash;
    if (/^https:\/\//u.test(state.repository)) return state.repository.replace(/\/$/u, "") + "/blob/" + state.revision + "/" + link.name.split("/").map(encodeURIComponent).join("/") + hash;
    return null;
  };
  const options = states.map(s => '<option value="' + escapeHtml(relative(pagePath(s, s.entry))) + '"' +
    (s.digest === state.digest ? " selected" : "") + ">" + escapeHtml(s.label) + "</option>").join("");
  const nav = [...state.files.keys()].filter(p => /\.md$/iu.test(p)).map(p => '<a href="' +
    escapeHtml(relative(pagePath(state, p))) + '">' + escapeHtml(p) + "</a>").join(" · ");
  return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>" + escapeHtml(file + " · " + state.label) + "</title><style>body{font:1rem/1.6 system-ui;max-width:78ch;margin:auto;padding:1.5rem;color:#192e39}a{color:#135c85}nav,pre,table{overflow:auto}header{border-bottom:1px solid #afbfc7;padding-bottom:1rem}img{max-width:100%}select,button{font:inherit}</style>" +
    '<header><label>Estado documental <select id="version">' + options + '</select></label> <button type="button" onclick="location.assign(document.getElementById(\'version\').value)">Abrir</button>' +
    '<nav aria-label="Documentos">' + nav + "</nav></header><main>" + documentPage(state.files.get(file).toString(), rewrite).html + "</main></html>";
}

/** Recebe releases publicadas em ordem cronológica; somente a ausência delas admite branch primária. */
function generatePortal(root, releases, primary, branchRef = "refs/heads/" + primary) {
  if (!Array.isArray(releases)) throw new Error("INVENTARIO_DE_RELEASES_AUSENTE");
  if (!releases.length && !["main", "master"].includes(primary)) throw new Error("BRANCH_PRIMARIA_NAO_COMPROVADA");
  const records = releases.length ? releases : [{ label: primary, ref: branchRef }];
  const states = new Map();
  const associations = [];
  const cache = new Map();
  let latest;
  for (const { label, ref } of records) {
    const state = snapshot(root, ref, cache);
    if (!states.has(state.digest)) states.set(state.digest, { ...state, label });
    latest = states.get(state.digest);
    associations.push({ label, product: state.product, repository: state.repository, revision: state.revision, digest: state.digest });
  }
  const choices = [...states.values()].reverse();
  const boundary = resolveRepositoryBoundary(root);
  const manifest = { latest: latest.digest, states: choices.map(s => ({ digest: s.digest, label: s.label })), releases: associations };
  const directory = assertRepositoryTarget(boundary, CACHE);
  fs.mkdirSync(directory, { recursive: true });
  const stage = fs.mkdtempSync(path.join(directory, "render-"));
  const output = assertRepositoryTarget(boundary, path.join(directory, "portal"));
  const backup = path.join(stage, "previous");
  const prepared = path.join(stage, "site");
  try {
    for (const state of choices) for (const [file, bytes] of state.files) {
      const destination = pagePath(state, file);
      const content = /\.md$/iu.test(file) ? renderPage(state, file, destination, choices) : bytes;
      replaceRepositoryFile(boundary, path.join(prepared, destination), content);
    }
    replaceRepositoryFile(boundary, path.join(prepared, "history.json"), JSON.stringify(manifest, null, 2));
    replaceRepositoryFile(boundary, path.join(prepared, "index.html"), renderPage(latest, latest.entry, "index.html", choices));
    if (fs.existsSync(output)) fs.renameSync(output, backup);
    try { fs.renameSync(prepared, output); }
    catch (error) {
      if (fs.existsSync(backup) && !fs.existsSync(output)) fs.renameSync(backup, output);
      throw error;
    }
  } finally {
    if (fs.existsSync(output) || !fs.existsSync(backup)) fs.rmSync(assertRepositoryTarget(boundary, stage), { recursive: true, force: true });
  }
  return { output, ...manifest };
}

/** Descobre releases publicadas no GitHub, inclusive pré-releases, sem confundir tags avulsas com releases. */
function publishedHistory(root) {
  const response = cp.execFileSync("gh", ["api", "--paginate", "--slurp", "repos/{owner}/{repo}/releases?per_page=100"],
    { cwd: root, encoding: "utf8", timeout: 120000, maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  return JSON.parse(response).flat().filter(r => !r.draft && r.published_at).sort((a,b) =>
    a.published_at.localeCompare(b.published_at) || a.id - b.id).map(r => ({ label: r.tag_name, ref: "refs/tags/" + r.tag_name }));
}

/** Gera a entrada do hook publish a partir do inventário real e da primária comprovada. */
function buildPublishedPortal(root) {
  const releases = publishedHistory(root);
  if (!releases.length) {
    const symbolic = cp.spawnSync("git", ["-C", root, "symbolic-ref", "-q", "refs/remotes/origin/HEAD"], { encoding: "utf8" });
    const preferred = symbolic.stdout?.trim().split("/").pop();
    for (const branch of [...new Set([preferred, "main", "master"])].filter(b => ["main", "master"].includes(b))) {
      for (const ref of ["refs/remotes/origin/" + branch, "refs/heads/" + branch]) {
        if (cp.spawnSync("git", ["-C", root, "show-ref", "--verify", "--quiet", ref]).status === 0) {
          return generatePortal(root, [], branch, ref);
        }
      }
    }
  }
  return generatePortal(root, releases);
}

module.exports = { buildPublishedPortal, configuration, generatePortal, packageDocumentation, publishedHistory, revisionView, snapshot, workingRcf };
