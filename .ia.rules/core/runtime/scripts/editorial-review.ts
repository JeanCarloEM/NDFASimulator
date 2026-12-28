// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const cp = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

/** Só consulta objetos Git. Nunca executa filtros, diff externo ou comandos do consumidor. */
function git(workspace, args, maxBuffer = 8 * 1024 * 1024) {
  return cp.execFileSync("git", ["--no-replace-objects", ...args], { cwd: workspace, maxBuffer, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
}

/** Resolve revisões uma vez e preserva nomes com espaços por delimitação NUL. */
function changedPaths(workspace, base, head) {
  /** Fixa a revisão validada antes de calcular qualquer mudança. */
  const commit = (ref) => git(workspace, ["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"]).toString().trim();
  base = commit(base);
  head = commit(head);
  const fields = new TextDecoder("utf-8", { fatal: true }).decode(git(workspace, ["diff-tree", "-r", "--no-commit-id", "--no-ext-diff", "--no-textconv", "-M", "--raw", "--no-abbrev", "-z", base, head, "--"])).split("\0");
  const changes = [];
  for (let i = 0; fields[i];) {
    const [, mode, previous, blob, status] = fields[i++].split(" ");
    const first = fields[i++];
    const renamed = status.startsWith("R");
    changes.push({ path: renamed ? fields[i++] : first, from: renamed ? first : undefined, mode, blob, previous, status });
  }
  return { base, head, changes };
}

/** Aceita somente caminhos relativos portáveis que possam constar do parecer. */
function safePath(value) {
  return typeof value === "string" && value.length > 0 && !/[\\:\x00-\x1f\x7f]/u.test(value) &&
    value.split("/").every((part) => part && part !== "." && part !== ".." && part.toLowerCase() !== ".git");
}

/** A política local declara roots e limites positivos antes de qualquer cópia ou chamada externa. */
function validatePolicy(policy) {
  if (!policy || !Array.isArray(policy.roots) || !policy.roots.length ||
      !policy.roots.every((root) => safePath(root.path) && typeof root.class === "string" && root.class.trim()) ||
      new Set(policy.roots.map((root) => root.path)).size !== policy.roots.length ||
      !Array.isArray(policy.extensions) || !policy.extensions.every((ext) => /^\.[a-z0-9]+$/u.test(ext)) ||
      !["maxFiles", "maxFileBytes", "maxTotalBytes"].every((key) => Number.isSafeInteger(policy[key]) && policy[key] > 0) ||
      typeof policy.prompt !== "string" || !policy.prompt.trim()) throw new Error("EDITORIAL_POLITICA_INVALIDA");
}

/** Usa o blob imutável do head e exclui links também nos ancestrais presentes no checkout. */
function classifyPath(workspace, change, policy) {
  const name = change.path;
  if (!safePath(name)) return { reason: "unsafe_path" };
  const root = policy.roots.filter((item) => name.startsWith(item.path + "/")).sort((a, b) => b.path.length - a.path.length)[0];
  if (!root || !policy.extensions.includes(path.posix.extname(name).toLowerCase())) return { reason: "out_of_scope" };
  if (change.status === "D") return { path: name, reason: "removed" };
  if (!["100644", "100755"].includes(change.mode)) return { path: name, reason: "not_regular" };
  let current = workspace;
  for (const part of name.split("/")) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (stat && (stat.isSymbolicLink() || (current === path.join(workspace, name) && !stat.isFile()))) return { path: name, reason: "not_regular" };
  }
  if (change.previous === change.blob && !change.from) return { path: name, reason: "unchanged_content" };
  const bytes = Number(git(workspace, ["cat-file", "-s", change.blob]).toString());
  if (!Number.isSafeInteger(bytes) || bytes > policy.maxFileBytes) return { path: name, reason: "file_limit" };
  const from = safePath(change.from) && policy.roots.some((item) => change.from.startsWith(item.path + "/")) ? change.from : undefined;
  return { path: name, from, class: root.class, bytes, blob: change.blob };
}

/** Publica um pacote completo em diretório temporário exclusivo depois da seleção global. */
function prepareReviewPackage(workspace, base, head, policy) {
  validatePolicy(policy);
  if (fs.realpathSync(workspace) !== fs.realpathSync(git(workspace, ["rev-parse", "--show-toplevel"]).toString().trim())) throw new Error("EDITORIAL_RAIZ_DIVERGENTE");
  const diff = changedPaths(workspace, base, head);
  const selected = [], excluded = [];
  let totalBytes = 0;
  for (const change of diff.changes) {
    const item = classifyPath(workspace, change, policy);
    if (item.reason) excluded.push(item);
    else {
      totalBytes += item.bytes;
      selected.push(item);
      if (selected.length > policy.maxFiles || totalBytes > policy.maxTotalBytes) throw new Error("EDITORIAL_LIMITE_LOTE");
    }
  }
  const manifest = { schema: "agents-editorial-review/v1", provider: { status: "pending", reason: "provider_not_configured" }, base: diff.base, head: diff.head, roots: policy.roots, extensions: policy.extensions, limits: { maxFiles: policy.maxFiles, maxFileBytes: policy.maxFileBytes, maxTotalBytes: policy.maxTotalBytes }, totalBytes, selected: [], excluded };
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "agents-editorial-"));
  const stage = path.join(temporary, "partial"), directory = path.join(temporary, "package");
  try {
    fs.mkdirSync(stage);
    for (const item of selected) {
      const data = git(workspace, ["cat-file", "blob", item.blob], Math.max(1, item.bytes + 1));
      const copy = String(manifest.selected.length + 1) + ".document";
      const { blob, ...entry } = item;
      fs.writeFileSync(path.join(stage, copy), data);
      manifest.selected.push({ ...entry, copy, sha256: crypto.createHash("sha256").update(data).digest("hex") });
    }
    fs.writeFileSync(path.join(stage, "prompt.md"), policy.prompt);
    fs.writeFileSync(path.join(stage, "manifest.json"), JSON.stringify(manifest));
    fs.renameSync(stage, directory);
    return { manifest, directory };
  } catch (error) {
    fs.rmSync(temporary, { recursive: true, force: true });
    throw error;
  }
}

/** Valida campos, severidade e região contra as linhas do documento incluído no pacote. */
function validFinding(item, prepared) {
  const fields = ["path", "region", "severity", "rule", "explanation", "suggestion"];
  if (!item || Object.keys(item).length !== fields.length ||
      !fields.every((key) => typeof item[key] === "string" && item[key].trim() && item[key].length <= 4096) ||
      !["info", "warning", "error"].includes(item.severity) || !/^[1-9]\d*(?:-[1-9]\d*)?$/u.test(item.region)) return false;
  const entry = prepared.manifest.selected.find((file) => file.path === item.path);
  if (!entry) return false;
  const [start, end = start] = item.region.split("-").map(Number);
  const lineCount = fs.readFileSync(path.join(prepared.directory, entry.copy), "utf8").split(/\r?\n/u).length;
  return start <= end && end <= lineCount;
}

/** O provedor é injetado pelo chamador autorizado. Falhas ou achados inválidos deixam revisão pendente. */
async function review(prepared, provider, timeoutMs = 30000) {
  if (!provider) return { status: "pending", reason: "provider_not_configured" };
  const controller = new AbortController();
  let timer;
  try {
    const response = await Promise.race([Promise.resolve().then(() => provider(prepared, controller.signal)), new Promise((_, reject) => {
      timer = setTimeout(() => { controller.abort(); reject(new Error("timeout")); }, timeoutMs);
    })]);
    if (!Array.isArray(response) || response.length > 100 || !response.every((item) => validFinding(item, prepared))) throw new Error("output");
    return { status: "reviewed", findings: response };
  } catch { return { status: "pending", reason: "provider_failed_or_invalid" }; }
  finally { clearTimeout(timer); }
}

/** CLI local e workflow compartilham a mesma política e nunca invocam provedor implicitamente. */
async function main([base, head, config]) {
  const prepared = prepareReviewPackage(process.cwd(), base, head, JSON.parse(fs.readFileSync(config, "utf8")));
  console.log(JSON.stringify({ directory: prepared.directory, ...await review(prepared) }));
}

if (require.main === module) main(process.argv.slice(2)).catch((error) => { console.error(error.message); process.exitCode = 1; });
module.exports = { changedPaths, classifyPath, prepareReviewPackage, review };
