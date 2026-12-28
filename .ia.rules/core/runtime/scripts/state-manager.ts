// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const path = require("path");
const todo = require("./todo-intake");

const fs = require("node:fs");
const cp = require("node:child_process");
const crypto = require("node:crypto");
const { assertRepositoryTarget, resolveRepositoryBoundary } = require("./repository-boundary");

/** Registra fonte ou adendo por criação exclusiva. Repetir o mesmo registro é idempotente. */
function recordRequest(rootDir, request) {
  if (!/^FT-\d+$/u.test(request.id) || typeof request.content !== "string" || !request.content.trim()) throw new Error("SOLICITACAO_INVALIDA");
  const boundary = resolveRepositoryBoundary(rootDir);
  const folder = path.join(".ia.rules", "state", "requests", request.id);
  const original = assertRepositoryTarget(boundary, path.join(folder, "request.md"), { allowHardlink: true });
  const order = request.addendum ?? 0;
  if (!Number.isSafeInteger(order) || order < 0) throw new Error("ADENDO_INVALIDO");
  if (order && !fs.existsSync(original)) throw new Error("ORIGINAL_AUSENTE");
  /** A sequência usa nomes ordenáveis e mantém o original em separado. */
  const filename = (n) => n ? "adendo-" + String(n).padStart(2, "0") + ".md" : "request.md";
  if (order > 1 && !fs.existsSync(assertRepositoryTarget(boundary, path.join(folder, filename(order - 1)), { allowHardlink: true }))) throw new Error("ADENDO_PREDECESSOR_AUSENTE");
  const target = assertRepositoryTarget(boundary, path.join(folder, filename(order)), { allowHardlink: true });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = target + "." + crypto.randomUUID() + ".tmp";
  try {
    fs.writeFileSync(temporary, request.content, { flag: "wx" });
    try { fs.linkSync(temporary, target); }
    catch (error) { if (error.code !== "EEXIST") throw error; }
  } finally { fs.rmSync(temporary, { force: true }); }
  if (fs.readFileSync(target, "utf8") !== request.content) throw new Error("SOLICITACAO_IMUTAVEL:" + request.id);
  return { id: request.id, path: path.relative(rootDir, target), sha256: crypto.createHash("sha256").update(request.content).digest("hex") };
}

/** Conserva o bloco integral antes da substituição por vínculo resolvível e verificável. */
function compactTodo(rootDir, request) {
  todo.migrateCanonicalState(rootDir);
  const boundary = resolveRepositoryBoundary(rootDir);
  if (!Array.isArray(request.fts) || !request.fts.length || !request.fts.every((id) => /^FT-\d+$/u.test(id)) ||
      !/^FT-\d+$/u.test(request.id) || !request.summary || /[\r\n]/u.test(request.summary)) throw new Error("RESUMO_INVALIDO");
  const target = assertRepositoryTarget(boundary, "TODO.ia.md", { allowHardlink: true });
  const raw = fs.readFileSync(target, "utf8");
  const text = raw.replace(/\r\n/gu, "\n");
  const roots = todo.parseGovernedTodo(text).roots;
  const found = roots.filter((item) => item.text === request.text);
  const summary = request.summary + " · " + request.id + "/request.md · " + request.fts.join(", ");
  const original = assertRepositoryTarget(boundary, path.join(".ia.rules", "state", "requests", request.id, "request.md"), { allowHardlink: true });
  if (!found.length && roots.some((item) => item.text === summary) && fs.existsSync(original)) return { code: "TODO_COMPACTO" };
  if (found.length !== 1 || found[0].status === "⬜") throw new Error("TODO_NAO_INICIALIZADO_OU_AMBIGUO");
  const first = found[0], after = roots[roots.indexOf(first) + 1], lines = text.split("\n");
  const end = after ? after.line - 1 : lines.length;
  const body = lines.slice(first.line - 1, end).join("\n");
  // O histórico Git pode evitar uma segunda cópia somente se recuperar o bloco integral da fonte versionada.
  if (request.revision) {
    if (!/^[a-f0-9]{40}$/u.test(request.revision) || !fs.existsSync(original)) throw new Error("ORIGEM_VERSIONADA_INVALIDA");
    const snapshot = cp.execFileSync("git", ["show", request.revision + ":TODO.ia.md"], { cwd: rootDir, encoding: "utf8", windowsHide: true }).replace(/\r\n/gu, "\n");
    if (!snapshot.includes(body)) throw new Error("ORIGEM_VERSIONADA_DIVERGENTE");
  } else if (fs.existsSync(original) && fs.readFileSync(original, "utf8") !== body) {
    const attachment = assertRepositoryTarget(boundary, path.join(path.dirname(original), "todo-" + crypto.createHash("sha256").update(body).digest("hex") + ".md"));
    if (!fs.existsSync(attachment)) fs.writeFileSync(attachment, body, { flag: "wx" });
    if (fs.readFileSync(attachment, "utf8") !== body) throw new Error("ANEXO_DIVERGENTE");
  } else recordRequest(rootDir, { id: request.id, content: body });
  lines.splice(first.line - 1, end - first.line + 1, first.status + " " + summary, "");
  const header = raw.slice(0, raw.search(/^# TO-DOs\r?$/mu));
  const tail = lines.slice(lines.indexOf("# TO-DOs")).join(raw.includes("\r\n") ? "\r\n" : "\n");
  require("./repository-boundary").replaceRepositoryFile(boundary, target, header + tail);
  return { code: "TODO_COMPACTO", originalBytes: Buffer.byteLength(body), summaryBytes: Buffer.byteLength(summary) };
}

/** Retém originais; remove só cópias transitórias validadas, sem referência e recuperáveis na tag declarada. */
function retainHistory(rootDir, apply = false) {
  const boundary = resolveRepositoryBoundary(rootDir);
  const policyFile = assertRepositoryTarget(boundary, ".ia.rules/local/state-retention.json");
  if (!fs.existsSync(policyFile)) return { entries: [], applied: false };
  const policy = JSON.parse(fs.readFileSync(policyFile, "utf8"));
  if (!Array.isArray(policy.entries)) throw new Error("RETENCAO_POLITICA_INVALIDA");
  const active = fs.readFileSync(path.join(rootDir, ".ia.rules", "continue.ia"), "utf8");
  const index = JSON.parse(fs.readFileSync(path.join(rootDir, ".ia.rules", "state", "history", "index.json"), "utf8"));
  const entries = [];
  for (const item of policy.entries) {
    if (!/^FT-\d+$/u.test(item.id) || !/^v[0-9][0-9a-z.-]*$/iu.test(item.tag) ||
        !["checkpoint.md", "handoff.md"].includes(item.file)) throw new Error("RETENCAO_ALVO_INVALIDO");
    const relative = ".ia.rules/state/contexts/" + item.id + "/" + item.file;
    const target = assertRepositoryTarget(boundary, relative);
    let reason = "ausente";
    if (fs.existsSync(target)) {
      reason = "ativa-ou-sem-validacao";
      if (!active.includes(item.id) && index.entries.some((e) => e.id === item.id && e.state === "validada")) {
        const archived = cp.spawnSync("git", ["show", "refs/tags/" + item.tag + ":" + relative], { cwd: rootDir, windowsHide: true });
        reason = "sem-copia-identica-publicada";
        if (archived.status === 0 && archived.stdout.equals(fs.readFileSync(target))) {
          // Consulta também arquivos não rastreados; erro de leitura mantém o histórico.
          const references = cp.spawnSync("git", ["grep", "--untracked", "-l", "-F", "-e", relative, "--", ".", ":(exclude)" + relative, ":(exclude).ia.rules/local/state-retention.json", ":(exclude).ia.rules/state/retention-receipt.json"], { cwd: rootDir, windowsHide: true });
          reason = references.status === 1 ? "duplicata-publicada-sem-referencia" : "referenciada-ou-indeterminada";
        }
      }
    }
    entries.push({ relative, tag: item.tag, reason });
  }
  if (apply && entries.some((e) => e.reason === "duplicata-publicada-sem-referencia")) {
    const receipt = assertRepositoryTarget(boundary, ".ia.rules/state/retention-receipt.json");
    require("./repository-boundary").replaceRepositoryFile(boundary, receipt, JSON.stringify(entries) + "\n");
    for (const entry of entries.filter((e) => e.reason === "duplicata-publicada-sem-referencia")) fs.unlinkSync(assertRepositoryTarget(boundary, entry.relative));
  }
  return { entries, applied: apply };
}

/** Materializa somente detalhes sem histórico prévio; cada FT é consultável pelo ID. */
function indexFronts(rootDir) {
  const boundary = resolveRepositoryBoundary(rootDir);
  const state = fs.readFileSync(assertRepositoryTarget(boundary, ".ia.rules/continue.ia", { allowHardlink: true }), "utf8");
  const sections = todo.parseFeatureState(state).sections;
  if (new Set(sections.map((item) => item.id)).size !== sections.length) throw new Error("FT_ESTADO_DUPLICADO");
  for (const section of sections) {
    const target = assertRepositoryTarget(boundary, ".ia.rules/state/fronts/" + section.id + ".ia", { allowHardlink: true });
    if (section.body.includes("historico=.ia.rules/state/history/" + section.id + ".ia") && !fs.existsSync(target)) {
      const historical = assertRepositoryTarget(boundary, ".ia.rules/state/history/" + section.id + ".ia", { allowHardlink: true });
      if (!fs.existsSync(historical)) throw new Error("FT_HISTORICO_AUSENTE:" + section.id);
      continue;
    }
    const content = section.body + "\n";
    if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== content) require("./repository-boundary").replaceRepositoryFile(boundary, target, content);
  }
  return { indexed: sections.length };
}

/** Consulta o detalhe isolado da FT sem abrir o estado ou solicitações de outras frentes. */
function readFront(rootDir, id) {
  if (!/^FT-\d+$/u.test(id)) throw new Error("FT_ID_INVALIDO");
  const boundary = resolveRepositoryBoundary(rootDir);
  for (const dir of ["fronts", "history"]) {
    const target = assertRepositoryTarget(boundary, ".ia.rules/state/" + dir + "/" + id + ".ia", { allowHardlink: true });
    if (fs.existsSync(target)) return { id, content: fs.readFileSync(target, "utf8") };
  }
  throw new Error("FT_ESTADO_AUSENTE:" + id);
}

/** Expõe migração e projeções canônicas por comandos explícitos e revisáveis. */
function main(argv = process.argv.slice(2), rootDir = process.cwd()) {
  const [command, payload] = argv;
  if (command === "migrate") return todo.migrateCanonicalState(rootDir);
  if (command === "inspect") return todo.inspectTodoIa(rootDir);
  if (command === "feature") return readFront(rootDir, payload);
  if (command === "index") return indexFronts(rootDir);
  if (command === "request") return recordRequest(rootDir, JSON.parse(payload));
  if (command === "compact") return compactTodo(rootDir, JSON.parse(payload));
  if (command === "retention") return retainHistory(rootDir, payload === "--apply");
  if (command === "sync") {
    const result = todo.syncCanonicalProjections(rootDir);
    result.fronts = indexFronts(rootDir);
    if (fs.existsSync(path.join(rootDir, ".ia.rules", "local", "state-retention.json"))) result.retention = retainHistory(rootDir, true);
    return result;
  }
  if (command === "record") {
    if (!payload) throw new Error("STATE_RECORD_JSON_AUSENTE");
    return todo.recordMemoryResult(rootDir, JSON.parse(payload));
  }
  if (command === "transition") {
    if (!payload) throw new Error("STATE_TRANSITION_JSON_AUSENTE");
    const request = JSON.parse(payload);
    return todo.transitionTodoRoot(rootDir, request.text, request.status, request);
  }
  if (command === "conclude") {
    if (!payload) throw new Error("STATE_CONCLUDE_JSON_AUSENTE");
    const request = JSON.parse(payload);
    return todo.concludeFeatureState(rootDir, request.ids, request);
  }
  if (command === "reconcile") {
    if (!payload) throw new Error("STATE_RECONCILE_JSON_AUSENTE");
    const request = JSON.parse(payload);
    return todo.reconcileFeatureState(rootDir, request, request);
  }
  throw new Error("Uso: state-manager <migrate|inspect|sync|request JSON|compact JSON|retention [--apply]|record JSON|transition JSON|conclude JSON|reconcile JSON>");
}

if (require.main === module) {
  try { console.log(JSON.stringify(main(), null, 2)); } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { main, recordRequest, indexFronts, rootPath: (...parts) => path.resolve(process.cwd(), ...parts) };
