// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");
const { loadConfiguration } = require("../../../core/runtime/scripts/configuration");
const { assertRepositoryTarget, replaceRepositoryFile, resolveRepositoryBoundary } = require("../../../core/runtime/scripts/repository-boundary");
const { normalizeReleaseVersion } = require("./release-workflow");

const ROOT_DIR = path.resolve(__dirname, "..", "..", "..", "..");
const CONFIGURATION = loadConfiguration(ROOT_DIR);

/** Representa entrada inválida da publicação sem mascarar falha operacional do release. */
class UsageError extends Error {}

/** Executa main no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function main(argv = process.argv.slice(2), resume = null) {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write(help());
    return 0;
  }
  const version = normalizeReleaseVersion(options.version);
  const preflight = inspectPreflight(version, options);

  if (options.dryRun) {
    printJson({ code: "RELEASE_PUBLISH_DRY_RUN", ...preflight, configuration: publicOptions(options), version, watch: !options.noWatch });
    return 0;
  }

  if (resume) resume.assertPreflight(preflight);
  else assertPreflight(preflight);
  if (resume && preflight.selection.versionFiles) {
    const commit = preflight.selection.metadata?.commit || run("git", ["rev-parse", "HEAD"]).stdout.trim();
    const pathName = assertRepositoryTarget(resolveRepositoryBoundary(ROOT_DIR), ".ia.rules/cache/version-" + version + ".json");
    const projection = JSON.parse(fs.readFileSync(pathName, "utf8"));
    verifyLinkedCommit(version, projection, commit);
  }
  if (!resume) prepareVersionCommit(version, preflight.selection);
  const product = prepareArtifactCommit(version, preflight.selection, resume?.runTransient);
  const trigger = createAndPushTrigger(version, options);
  const remote = options.noWatch || !preflight.gh ? null : waitForRemoteRelease(version, trigger.commit, options, product);

  printJson({
    code: remote ? "RELEASE_PUBLISH_OK" : "RELEASE_TRIGGER_ENVIADO",
    configuration: publicOptions(options),
    githubCli: preflight.gh,
    resumed: Boolean(resume),
    triggerCommit: trigger.commit,
    version,
    ...(remote ? remote : {}),
  });
  return 0;
}

/** Executa parseArgs no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function parseArgs(argv) {
  const options = {
    branch: process.env.AGENTS_RELEASE_BRANCH || CONFIGURATION.lifecycle.developmentBranch,
    dryRun: false,
    help: false,
    noWatch: false,
    primary: process.env.AGENTS_RELEASE_PRIMARY || "",
    remote: process.env.AGENTS_RELEASE_REMOTE || CONFIGURATION.lifecycle.remote,
    version: "",
    workflow: process.env.AGENTS_RELEASE_WORKFLOW || CONFIGURATION.lifecycle.workflow,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--dry-run") {
      options.dryRun = true;
    } else if (value === "--help") {
      options.help = true;
    } else if (value === "--no-watch") {
      options.noWatch = true;
    } else if (["--branch", "--primary", "--remote", "--workflow"].includes(value)) {
      const key = value.slice(2);
      options[key] = argv[++index] || "";
      if (!options[key]) throw new UsageError(`PARAMETRO_NORMATIVO_AUSENTE:${key}`);
    } else if (value.startsWith("-")) {
      throw new UsageError(`PARAMETRO_INVALIDO:${value}`);
    } else if (!options.version) {
      options.version = value;
    } else {
      throw new UsageError(`PARAMETRO_INVALIDO:${value}`);
    }
  }
  if (!options.help && !options.version) {
    throw new UsageError("PARAMETRO_NORMATIVO_AUSENTE:version");
  }
  for (const key of ["branch", "primary", "remote"]) {
    if (options[key] && !/^[A-Za-z0-9._/-]+$/u.test(options[key])) throw new UsageError(`PARAMETRO_INVALIDO:${key}`);
  }
  if (!/^[A-Za-z0-9._-]+\.ya?ml$/u.test(options.workflow)) throw new UsageError("PARAMETRO_INVALIDO:workflow");
  return options;
}

/** Executa help no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function help() {
  return "Uso: release:publish <versao> [--dry-run] [--no-watch] [--branch <nome>] [--primary <nome>] [--remote <nome>] [--workflow <arquivo.yml>]\n";
}

/** Executa publicOptions no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function publicOptions(options) {
  return { branch: options.branch, primary: options.primary, remote: options.remote, workflow: options.workflow };
}

/** Executa inspectPreflight no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function inspectPreflight(version, options = { branch: "dev", workflow: "release.yml" }) {
  require("../../../core/runtime/scripts/shared-lifecycle").verifyLifecycle(ROOT_DIR, "release", options.workflow);
  const branch = run("git", ["branch", "--show-current"]).stdout.trim();
  const dirty = run("git", ["--no-optional-locks", "status", "--porcelain"], { optional: true }).stdout.trim().split(/\r?\n/u).filter(Boolean);
  const tag = `v${version}`;
  const localTag = run("git", ["rev-parse", "--verify", `refs/tags/${tag}`], { optional: true }).status === 0;
  const workflow = assertRepositoryTarget(resolveRepositoryBoundary(ROOT_DIR), path.join(".github", "workflows", options.workflow));
  const gh = run("gh", ["--version"], { optional: true }).status === 0;
  const selection = require("../../../core/runtime/scripts/repo-tools").releasePlan(version);
  return { selection, branch, dirty, expectedBranch: options.branch, gh, localTag, tag, workflow: fs.existsSync(workflow) };
}

/** Executa assertPreflight no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function assertPreflight(preflight) {
  if (preflight.branch !== preflight.expectedBranch) {
    throw new Error(`BRANCH_RELEASE_INVALIDA:${preflight.branch || "(vazia)"}`);
  }
  if (preflight.dirty.length) {
    throw new Error(`WORKTREE_NAO_LIMPO:${preflight.dirty.join(",")}`);
  }
  if (preflight.localTag) {
    throw new Error(`VERSAO_JA_PUBLICADA:${preflight.tag}`);
  }
  if (!preflight.workflow) {
    throw new Error("WORKFLOW_RELEASE_AUSENTE:.github/workflows/release.yml");
  }
}

/** Lê a saída Git da raiz com os mesmos limites e tratamento de erros da publicação. */
function readGit(...args) {
  return run("git", args).stdout.trim();
}

/** Confere a projeção antes de permitir o preparo e compara os blobs do único commit resultante. */
function prepareLinkedVersion(version, versionFiles) {
  const { runReleaseHook } = require("./release-hooks");
  const before = readGit("rev-parse", "HEAD");
  const branch = readGit("branch", "--show-current");
  const files = runReleaseHook("projectVersion", { version }).result[0].result?.files;
  if (!Array.isArray(files) || files.length !== versionFiles.length || versionFiles.some(name =>
    !files.some(file => file?.path === name && /^[a-f0-9]{64}$/u.test(file.sha256))) ||
    before !== readGit("rev-parse", "HEAD") || branch !== readGit("branch", "--show-current") || readGit("status", "--porcelain")) {
    throw new Error("RELEASE_PROJECAO_INVALIDA");
  }
  const projection = { before, branch, files };
  replaceRepositoryFile(resolveRepositoryBoundary(ROOT_DIR), ".ia.rules/cache/version-" + version + ".json", JSON.stringify(projection));
  runReleaseHook("prepareVersion", { version, files });
  verifyLinkedCommit(version, projection, readGit("rev-parse", "HEAD"));
}

/** Também rejeita a retomada de um commit que falhou na conferência da projeção. */
function verifyLinkedCommit(version, { before, branch, files }, commit) {
  if (!/^[a-f0-9]{40,64}$/u.test(before)) throw new Error("RELEASE_BASE_INVALIDA");
  const changed = readGit("diff", "--name-only", "--no-renames", before, commit).split("\n");
  const previous = JSON.parse(readGit("show", before + ":package.json"));
  const current = JSON.parse(readGit("show", commit + ":package.json"));
  previous.version = version;
  if (JSON.stringify(previous) !== JSON.stringify(current) ||
      readGit("log", "-1", "--format=%P", commit) !== before || readGit("log", "-1", "--format=%s", commit) !== "chore: prepara release v" + version ||
      branch !== readGit("branch", "--show-current") || readGit("status", "--porcelain") || changed.length !== files.length) {
    throw new Error("RELEASE_COMMIT_INVALIDO");
  }
  for (const file of files) {
    const bytes = childProcess.execFileSync("git", ["show", commit + ":" + file.path],
      { cwd: ROOT_DIR, windowsHide: true, timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
    if (!changed.includes(file.path) || require("crypto").createHash("sha256").update(bytes).digest("hex") !== file.sha256) {
      throw new Error("RELEASE_PROJECAO_DIVERGENTE:" + file.path);
    }
    if (["package.json", "package-lock.json", "npm-shrinkwrap.json"].includes(file.path)) {
      const pkg = JSON.parse(bytes.toString("utf8"));
      if (pkg.version !== version || pkg.packages?.[""] && pkg.packages[""].version !== version) {
        throw new Error("RELEASE_VERSAO_DIVERGENTE:" + file.path);
      }
    }
  }
}

/** Usa a projeção contratada somente no consumidor que declarou versões vinculadas. */
function prepareVersionCommit(version, selection) {
  if (selection.versionFiles) return prepareLinkedVersion(version, selection.versionFiles);
  const boundary = resolveRepositoryBoundary(ROOT_DIR);
  const locks = ["package-lock.json", "npm-shrinkwrap.json"].filter((name) => fs.existsSync(path.join(ROOT_DIR, name)));
  const files = ["package.json", ...locks];
  const manifests = files.map((name) => {
    const target = assertRepositoryTarget(boundary, name, { allowHardlink: true });
    const manifest = JSON.parse(fs.readFileSync(target, "utf8"));
    manifest.version = version;
    if (name !== "package.json" && manifest.packages?.[""]) manifest.packages[""].version = version;
    return { name, content: JSON.stringify(manifest, null, 2) + "\n" };
  });
  for (const { name, content } of manifests) replaceRepositoryFile(boundary, name, content);
  run("git", ["add", "--", ...files]);
  assertStagedPaths(files);
  run("git", ["commit", "-m", `chore: prepara release v${version}`]);
}

/** Verifica a entrega inteira localmente. Só o gatilho envia os três commits em sequência. */
function prepareArtifactCommit(version, selection, retry) {
  const repoTools = path.join(ROOT_DIR, ".ia.rules", "core", "runtime", "scripts", "repo-tools.js");
  const product = selection.profile === "consumer";
  for (const args of [["agent:release", version], ["agent:verify"]]) {
    if (!product && retry) retry(process.execPath, [repoTools, ...args]);
    else run(process.execPath, [repoTools, ...args], { timeout: 900000 });
  }
  const plan = product && require("../../../core/runtime/scripts/repo-tools").releasePlan(version);
  if (product && !plan.metadata) throw new Error("RELEASE_PRODUTO_NAO_MATERIALIZADA");
  const files = product ? ["release.json", ...plan.metadata.assets.map(asset => asset.name)].map(name => plan.directory + "/" + name) : ["dist", "index.json"];
  run("git", ["add", ...(product ? ["-f"] : []), "--", ...files]);
  if (run("git", ["diff", "--cached", "--name-only"]).stdout.trim()) {
    assertStagedPaths(product ? files : ["dist/", "index.json"], { prefixes: !product });
    run("git", ["commit", "-m", `chore: gera artefato v${version}`]);
  } else if (!run("git", ["log", "-1", "--format=%H", "--", ...files]).stdout.trim()) {
    throw new Error("COMMIT_ARTEFATO_RELEASE_AUSENTE:v" + version);
  }
  if (run("git", ["status", "--porcelain"]).stdout.trim()) throw new Error("ALTERACAO_FORA_DA_ENTREGA");
  return plan;
}

/** Executa createAndPushTrigger no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function createAndPushTrigger(version, options) {
  runReleaseTrigger(version);
  run("git", ["add", "--", "release"]);
  const stagedRelease = run("git", ["diff", "--cached", "--name-status", "--", "release"]).stdout.trim();
  if (!stagedRelease) {
    const commit = run("git", ["log", "-1", "--format=%H", "--", "release"]).stdout.trim();
    if (!commit) throw new Error(`COMMIT_GATILHO_RELEASE_AUSENTE:v${version}`);
    run("git", ["push", options.remote, options.branch], { timeout: 120000 });
    return { commit, reused: true };
  }
  assertStagedPaths(["release"], { statuses: ["A", "M"] });
  run("git", ["commit", "-m", `chore: aciona release v${version}`]);
  const commit = run("git", ["rev-parse", "HEAD"]).stdout.trim();
  run("git", ["push", options.remote, options.branch], { timeout: 120000 });
  return { commit };
}

/** Executa runReleaseTrigger no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function runReleaseTrigger(version) {
  const result = run(process.execPath, [path.join(ROOT_DIR, ".ia.rules", "core", "runtime", "scripts", "repo-tools.js"), "agent:release:trigger", version], { optional: true });
  if (!result.error && result.status === 0) return result;
  if (isExistingTriggerResult(result)) return result;
  throw new Error(`${process.execPath} .ia.rules/core/runtime/scripts/repo-tools.js agent:release:trigger ${version} falhou: ${result.error ? result.error.message : result.stderr || result.stdout}`);
}

/** Executa isExistingTriggerResult no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function isExistingTriggerResult(result) {
  const output = `${result.stdout || ""}\n${result.stderr || ""}`;
  return /\b(?:RELEASE_TRIGGER_EXISTENTE|GATILHO_RELEASE_EXISTENTE)\b/u.test(output);
}

/** Executa waitForRemoteRelease no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function waitForRemoteRelease(version, triggerCommit, options, product) {
  const runId = findWorkflowRun(triggerCommit, options);
  run("gh", ["run", "watch", runId, "--exit-status"], { timeout: 900000 });
  const primary = resolvePrimaryBranch(options);
  run("git", ["fetch", options.remote, options.branch, primary], { timeout: 120000 });
  run("git", ["pull", "--ff-only", options.remote, options.branch], { timeout: 120000 });
  const dev = run("git", ["rev-parse", `${options.remote}/${options.branch}`]).stdout.trim();
  const primaryCommit = run("git", ["rev-parse", `${options.remote}/${primary}`]).stdout.trim();
  if (dev !== primaryCommit) {
    throw new Error(`CONVERGENCIA_REMOTA_PENDENTE:dev=${dev};${primary}=${primaryCommit}`);
  }
  const release = JSON.parse(run("gh", ["release", "view", `v${version}`, "--json", "url,tagName,isDraft,isPrerelease,assets,body"], { timeout: 120000 }).stdout);
  if (release.tagName !== `v${version}` || release.isDraft || release.isPrerelease) {
    throw new Error(`RELEASE_REMOTO_INVALIDO:v${version}`);
  }
  const policy = require("../../../core/runtime/scripts/release-trigger-policy");
  const tag = "refs/tags/v" + version;
  run("git", ["fetch", options.remote, tag], { timeout: 120000 });
  const revision = run("git", ["rev-parse", "FETCH_HEAD^{commit}"]).stdout.trim();
  if (revision !== triggerCommit) throw new Error("RELEASE_TAG_DIVERGENTE:" + revision);
  run("git", ["merge-base", "--is-ancestor", revision, dev]);
  if (product) {
    run("git", ["merge-base", "--is-ancestor", product.metadata.commit, revision]);
    if (product.publisher) policy.assertProductProof(product.metadata, triggerCommit, release);
    else policy.assertProductAssets(product.metadata, release.assets);
  } else policy.assertReleaseAssets(version, release.assets);
  return { primary, releaseUrl: release.url, workflowRun: Number(runId) };
}

/** Executa findWorkflowRun no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function findWorkflowRun(triggerCommit, options) {
  for (const delay of [0, 1000, 3000, 7000, 15000, 30000]) {
    if (delay) {
      sleep(delay);
    }
    const result = run("gh", ["run", "list", "--workflow", options.workflow, "--branch", options.branch, "--event", "push", "--limit", "20", "--json", "databaseId,headSha"], { optional: true, timeout: 120000 });
    if (result.status !== 0) {
      continue;
    }
    const match = JSON.parse(result.stdout).find((entry) => entry.headSha === triggerCommit);
    if (match) {
      return String(match.databaseId);
    }
  }
  throw new Error(`WORKFLOW_RELEASE_NAO_ENCONTRADO:${triggerCommit}`);
}

/** Executa resolvePrimaryBranch no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function resolvePrimaryBranch(options) {
  const candidates = options.primary ? [options.primary] : ["main", "master"];
  for (const branch of candidates) {
    if (run("git", ["ls-remote", "--exit-code", "--heads", options.remote, branch], { optional: true, timeout: 120000 }).status === 0) {
      return branch;
    }
  }
  throw new Error("BRANCH_PRIMARIA_AUSENTE");
}

/** Executa assertStagedPaths no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function assertStagedPaths(allowed, options = {}) {
  const entries = run("git", ["diff", "--cached", "--name-status"]).stdout.trim().split(/\r?\n/u).filter(Boolean)
    .map((line) => {
      const [status, filePath] = line.split(/\t/u);
      return { filePath, status };
    });
  if (!entries.length || entries.some((entry) => {
    const pathAllowed = options.prefixes ? allowed.some((prefix) => entry.filePath === prefix || entry.filePath.startsWith(prefix)) : allowed.includes(entry.filePath);
    const statusAllowed = !options.statuses || options.statuses.includes(entry.status);
    return !pathAllowed || !statusAllowed;
  })) {
    throw new Error(`STAGING_RELEASE_INVALIDO:${entries.map((entry) => `${entry.status}:${entry.filePath}`).join(",")}`);
  }
}

/** Executa run no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function run(command, args, options = {}) {
  const result = childProcess.spawnSync(command, args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
    shell: false,
    timeout: options.timeout || 30000,
  });
  if (!options.optional && (result.error || result.status !== 0)) {
    throw new Error(`${command} ${args.join(" ")} falhou: ${result.error ? result.error.message : result.stderr || result.stdout}`);
  }
  return result;
}

/** Executa sleep no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function sleep(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

/** Executa printJson no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function printJson(value) {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}

module.exports = { help, inspectPreflight, isExistingTriggerResult, main, parseArgs, runReleaseTrigger };
