// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const fs = require("fs");
const path = require("path");
const { loadConfiguration } = require("./configuration");
const { assertHookSuccess } = require("./extension-contract");
const { RELEASE_METADATA, metadataHash } = require("./distribution-map");
const { assertRepositoryTarget, resolveRepositoryBoundary } = require("./repository-boundary");

const ROOT_DIR = path.resolve(__dirname, "..", "..", "..", "..");

/** Aceita só delegação integral. Argumentos fixos, operadores e redirecionamentos exigem hook. */
function delegatedScript(command) {
  return typeof command === "string" && /^npm[ \t]+(?:run|run-script)[ \t]+([a-zA-Z0-9_:.-]+)(?:[ \t]+--)?$/u.exec(command.trim())?.[1];
}

/** Explica a primeira quebra da prova sem imprimir comandos, opções ou segredos do produto. */
function rejectRoute(entry, operation, reason) {
  throw new Error("ROTA_OFICIAL_INVALIDA:" + entry + ":" + reason +
    ". Obrigação: " + operation + ". Delegue integralmente ao comando oficial e use os hooks declarados ou update:agents.");
}

/** Confere as entradas de uma finalidade, inclusive aliases indiretos e scripts implícitos do npm. */
function traceScripts(scripts, reference, operation, terminal, entries) {
  const reached = new Set();
  for (const entry of entries) {
    const chain = new Set();
    let name = entry;
    while (!reached.has(name)) {
      if (chain.has(name)) rejectRoute(entry, operation, "ciclo em " + name);
      chain.add(name);
      for (const prefix of ["pre", "post"]) {
        if (scripts[prefix + name]) rejectRoute(prefix + name, operation, "efeito fora do hook oficial");
      }
      const command = scripts[name];
      if (!Object.hasOwn(scripts, name) || !command) rejectRoute(entry, operation, "entrada ausente " + name);
      if (name === terminal) {
        if (command !== reference[terminal]) rejectRoute(name, operation, "orquestrador substituído");
        break;
      }
      const next = delegatedScript(command);
      if (!next) rejectRoute(entry, operation, "delegação não comprovada em " + name);
      name = next;
    }
    for (const member of chain) reached.add(member);
  }

  // Um alias não listado que chama a rota também não pode contorná-la com um segundo efeito.
  const callers = new Map();
  for (const [name, command] of Object.entries(scripts)) {
    if (typeof command !== "string") continue;
    if (operation === "release" && /\bgh\s+release\s+create\b/u.test(command)) {
      rejectRoute(name, operation, "publicação concorrente fora do workflow");
    }
    for (const [, target] of command.matchAll(/\bnpm\s+(?:run|run-script)\s+([\w:.-]+)/gu)) {
      if (!callers.has(target)) callers.set(target, []);
      callers.get(target).push(name);
    }
  }
  for (const target of reached) {
    for (const name of callers.get(target) || []) {
      if (reached.has(name)) continue;
      if (delegatedScript(scripts[name]) !== target || scripts["pre" + name] || scripts["post" + name]) {
        rejectRoute(name, operation, "composição externa ao orquestrador");
      }
      reached.add(name);
    }
  }
  return reached;
}

/** Examina somente chamadas reconhecíveis de CI. Nunca importa adaptadores para inferir seu efeito. */
function verifyAutomation(boundary, operation, reached, workflow, publisher) {
  const dir = assertRepositoryTarget(boundary, ".github/workflows");
  if (publisher && !fs.existsSync(assertRepositoryTarget(boundary, path.join(dir, workflow)))) rejectRoute(workflow, operation, "workflow ausente");
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir).filter(name => /\.ya?ml$/iu.test(name))) {
    const target = assertRepositoryTarget(boundary, path.join(dir, file));
    const source = fs.readFileSync(target, "utf8");
    const lines = source.split(/\r?\n/u)
      .map(line => line.trim().replace(/^(?:-\s*)?run:\s*/u, "")).filter(line => !line.startsWith("#"));
    let calls = 0;
    for (const line of lines) {
      for (const [, entry] of line.matchAll(/\bnpm\s+(?:run|run-script)\s+([\w:.-]+)/gu)) {
        if (!reached.has(entry)) continue;
        calls++;
        if (/[;&|]|\$\(/u.test(line)) rejectRoute(file, operation, "chamada composta de " + entry);
      }
    }
    if (operation === "publish" && calls && lines.some(line => /uses:\s*actions\/deploy-pages@|^gh-pages\s/u.test(line))) {
      rejectRoute(file, operation, "publicação paralela ao hook");
    }
    if (operation !== "release") continue;
    const creates = lines.filter(line => /\bgh\s+release\s+create\b|uses:\s*(?:softprops\/action-gh-release|actions\/create-release)@/u.test(line));
    const delegates = lines.filter(line => /release-hooks\.js\s+publisher\b/u.test(line));
    if (delegates.length && (!publisher || file !== workflow) || publisher && lines.some(line => line.includes(publisher))) {
      rejectRoute(file, operation, "publicador fora da cadeia oficial");
    }
    if (file !== workflow) {
      if (creates.length) rejectRoute(file, operation, "workflow concorrente");
      continue;
    }
    // A publicação externa deve estar entre o preparo oficial e a confirmação publicada.
    const prepare = lines.findIndex(line => /^node\s+(?:\.\/)?\.ia\.rules\/core\/runtime\/scripts\/repo-tools\.js\s+agent:release\s/u.test(line));
    const published = lines.findIndex(line => /^node\s+(?:\.\/)?\.ia\.rules\/scenarios\/release\/scripts\/release-hooks\.js\s+published\s/u.test(line));
    if (publisher) {
      // As três chamadas devem ser passos consecutivos ou um único bloco de shell com falha propagada.
      const effect = lines.indexOf(delegates[0]);
      const route = lines.filter(line => /repo-tools\.js\s+agent:release\s|release-hooks\.js\s+(?:publisher|published)\b/u.test(line));
      const commands = ["node .ia.rules/core/runtime/scripts/repo-tools.js agent:release",
        "node .ia.rules/scenarios/release/scripts/release-hooks.js publisher",
        "node .ia.rules/scenarios/release/scripts/release-hooks.js published"];
      const raw = source.split(/\r?\n/u).filter(line => line.trim() && !line.trim().startsWith("#"));
      const start = raw.findIndex(line => line.includes(commands[0]));
      const prefix = start >= 0 ? raw[start].split(commands[0])[0] : "";
      const block = /^\s+$/u.test(prefix) && /^\s*(?:-\s+)?run:\s*\|[-+]?\s*$/u.test(raw[start - 1] || "");
      if (calls || creates.length || delegates.length !== 1 || route.length !== 3 || prepare < 0 ||
          effect !== prepare + 1 || published !== effect + 1 || !block && !/^\s*-\s+run:\s+$/u.test(prefix) ||
          commands.some((cmd, i) => raw[start + i]?.trimEnd() !== prefix + cmd + ' "$VERSION"') ||
          lines.some(line => /^continue-on-error:\s*(?!false\s*$)\S/u.test(line))) {
        rejectRoute(file, operation, "cadeia de publicação do consumidor não comprovada");
      }
      continue;
    }
    const effect = lines.indexOf(creates[0]);
    if (calls || creates.length !== 1 || prepare < 0 || effect <= prepare || published <= effect ||
        [prepare, published].some(index => /\|\||;|&&/u.test(lines[index]))) {
      rejectRoute(file, operation, "cadeia de release não comprovada");
    }
  }
}

/** RCF §13.2.1. Usa a projeção recebida como referência e limita o bloqueio à finalidade ativa. */
function verifyLifecycle(root, selected = "", workflowOverride = "") {
  const boundary = resolveRepositoryBoundary(root);
  /** Lê somente metadados JSON dentro da fronteira verificada, sem importar módulos do produto. */
  const read = file => JSON.parse(fs.readFileSync(assertRepositoryTarget(boundary, file), "utf8"));
  const pkg = read("package.json");
  const scripts = pkg.scripts || {};
  const projection = fs.readFileSync(assertRepositoryTarget(boundary, RELEASE_METADATA.package), "utf8");
  const manifest = read(RELEASE_METADATA.manifest);
  const files = new Map(manifest.files.map(item => [item.path, item.sha256]));
  if (metadataHash(projection) !== files.get(RELEASE_METADATA.package)) {
    rejectRoute(RELEASE_METADATA.package, selected || "verificação", "projeção divergente");
  }
  const contract = JSON.parse(projection);
  const reference = contract.scripts;
  // Os nomes reservados são gerenciados pelo atualizador. Scripts instaláveis
  // do produto passam pela análise de finalidade abaixo, sem exigir texto idêntico.
  if (!selected) {
    for (const [name, command] of Object.entries(reference)) {
      if (contract.agentsGovernance.managedScriptPrefixes.some(prefix => name.startsWith(prefix)) &&
          (scripts[name] !== command || scripts["pre" + name] || scripts["post" + name])) {
        rejectRoute(name, name, "comando gerenciado ausente, alterado ou duplicado");
      }
    }
  }
  const { lifecycle } = loadConfiguration(root);
  const workflow = workflowOverride || lifecycle.workflow;
  const hooks = assertRepositoryTarget(boundary, lifecycle.hooksRoot);
  const operations = selected ? [selected] : ["publish", "release", "dev-live", "update:agents"];
  const checked = [];
  for (const operation of operations) {
    const release = operation === "release";
    const terminal = delegatedScript(reference[operation]);
    if (!terminal || !reference[terminal]) rejectRoute(operation, operation, "projeção ausente");
    // O build do construtor transpila os executáveis da próxima versão. A instalação
    // do consumidor deve usar os executáveis da versão recebida, inclusive o filtro.
    if (pkg.agentsGovernance?.repositoryProfile !== "canonical-constructor") {
      for (const [, file] of reference[terminal].matchAll(/\bnode\s+(\.ia\.rules\/[\w./-]+\.js)\b/gu)) {
        const target = assertRepositoryTarget(boundary, file);
        if (!fs.existsSync(target) || metadataHash(fs.readFileSync(target)) !== files.get(file)) {
          rejectRoute(file, operation, "executável ausente ou divergente");
        }
      }
    }
    const names = lifecycle.entries?.[operation] ?? [];
    if (!Array.isArray(names) || names.some(name => typeof name !== "string" || !name.trim())) {
      rejectRoute(operation, operation, "entradas inválidas");
    }
    const usesHooks = operation === "publish" || operation === "dev-live";
    const active = operation !== "update:agents" &&
      fs.existsSync(assertRepositoryTarget(boundary, path.join(hooks, operation + ".js")));
    const phases = usesHooks && ["pre", "post"].map(phase =>
      fs.existsSync(assertRepositoryTarget(boundary, path.join(hooks, operation + "." + phase + ".js"))));
    if (usesHooks && !active && (phases.includes(true) || names.length)) {
      rejectRoute(operation, operation, "hook principal ausente");
    }
    const workflowPresent = release && fs.existsSync(assertRepositoryTarget(boundary, path.join(".github/workflows", workflow)));
    // Um homônimo preservado sem evidência de aplicabilidade continua sendo do produto.
    const applicable = active || workflowPresent || names.length || operation === "update:agents" ||
      pkg.agentsGovernance?.installedScripts?.[operation] || selected === "release";
    const entries = [terminal];
    if (applicable || scripts[operation] === reference[operation] || !Object.hasOwn(scripts, operation)) {
      entries.push(operation, ...names);
      if (operation === "publish") entries.push("agent:publish");
      if (release) entries.push("release:publish", "agent:release:publish");
    }
    const reached = traceScripts(scripts, reference, operation, terminal, entries);
    const publisher = release && pkg.agentsGovernance?.repositoryProfile !== "canonical-constructor" && pkg.agentsGovernance?.release?.publisher;
    if (publisher) {
      for (const file of [".ia.rules/core/runtime/scripts/repo-tools.js", ".ia.rules/scenarios/release/scripts/release-hooks.js",
        ".ia.rules/core/runtime/scripts/release-trigger-policy.js"]) {
        if (metadataHash(fs.readFileSync(assertRepositoryTarget(boundary, file))) !== files.get(file)) rejectRoute(file, operation, "executor divergente");
      }
      if (Object.values(scripts).some(cmd => typeof cmd === "string" && (cmd.includes(publisher) || /release-hooks\.js\s+publisher/u.test(cmd)))) {
        rejectRoute("package.json", operation, "publicador concorrente");
      }
    }
    if (release || operation === "publish") verifyAutomation(boundary, operation, reached, workflow, publisher);
    checked.push({ operation, entries: [...reached] });
  }
  return checked;
}

/** Executa main no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
async function main(argv = process.argv.slice(2)) {
  const [operation, ...args] = argv;
  if (!operation || operation === "--help") {
    process.stdout.write("Uso: shared-lifecycle <publish|dev-live> [-- argumentos do hook]\n");
    return 0;
  }
  if (!new Set(["publish", "dev-live"]).has(operation)) throw new Error(`OPERACAO_INVALIDA:${operation}`);
  verifyLifecycle(ROOT_DIR, operation);
  const configuration = loadConfiguration(ROOT_DIR);
  const hooksRoot = path.resolve(ROOT_DIR, configuration.lifecycle.hooksRoot);
  const context = Object.freeze({ args: Object.freeze([...args]), configuration, operation, rootDir: ROOT_DIR });
  const results = [];
  for (const phase of ["pre", "main", "post"]) {
    const suffix = phase === "main" ? "" : `.${phase}`;
    const hookPath = path.join(hooksRoot, `${operation}${suffix}.js`);
    if (!fs.existsSync(hookPath)) continue;
    const hook = require(hookPath);
    const execute = typeof hook === "function" ? hook : hook.execute;
    if (typeof execute !== "function") throw new Error(`HOOK_INVALIDO:${path.relative(ROOT_DIR, hookPath)}`);
    const result = await execute(context);
    assertHookSuccess(result, operation + ":" + phase);
    results.push({ phase, result });
  }
  if (!results.some((item) => item.phase === "main")) {
    console.log(JSON.stringify({ code: `${operation.toUpperCase().replace("-", "_")}_NAO_APLICAVEL`, configuration: operation === "dev-live" ? configuration.devLive : undefined }));
    return 0;
  }
  console.log(JSON.stringify({ code: `${operation.toUpperCase().replace("-", "_")}_OK`, hooks: results.map((item) => item.phase) }));
  return 0;
}

if (require.main === module) main().then((code) => { process.exitCode = code; }).catch((error) => { console.error(error.message); process.exitCode = 1; });

module.exports = { main, verifyLifecycle };
