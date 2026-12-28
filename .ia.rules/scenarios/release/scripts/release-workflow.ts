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

const ROOT_DIR = path.resolve(__dirname, "..", "..", "..", "..");
const ZERO_SHA = "0000000000000000000000000000000000000000";

/** Vincula o ZIP documental ao mesmo commit e versão do artefato do produto. */
function documentationAsset(root, version, revision) {
  return require("../../content-publication/scripts/documentation-portal").packageDocumentation(root, normalizeReleaseVersion(version), revision);
}

/** Representa parâmetro inválido do workflow sem confundir uso e falha de infraestrutura. */
class UsageError extends Error {}

/** Executa main no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function main(argv = process.argv.slice(2)) {
  const [command, ...args] = argv;

  if (command === "--help") {
    console.log("Uso: release-workflow <detect <before> <after>|finalize <versao> [arquivo]> ");
    return 0;
  }

  if (command === "detect") {
    return detectReleaseTrigger(args);
  }

  if (command === "finalize") {
    return finalizeRelease(args);
  }

  throw new UsageError(`COMANDO_RELEASE_INVALIDO:${command || "(vazio)"}`);
}

/** Executa detectReleaseTrigger no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function detectReleaseTrigger(args = []) {
  const before = String(args[0] || "").trim();
  const after = String(args[1] || "").trim() || "HEAD";
  const commits = listRangeCommits(before, after);
  const match = commits
    .map((commit) => inspectCommitForRelease(commit))
    .filter(Boolean)
    .pop();

  if (!match) {
    printJson({ triggered: false });
    return 0;
  }

  printJson({
    commit: match.commit,
    file: match.file,
    triggered: true,
    version: match.version,
  });
  return 0;
}

/** Executa finalizeRelease no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function finalizeRelease(args = []) {
  const version = normalizeReleaseVersion(args[0] || "");
  const releaseFile = String(args.length > 1 ? args[1] : "release").trim();
  const relativeReleaseFile = releaseFile ? safeRelativePath(releaseFile) : "";
  let removed = false;

  if (relativeReleaseFile) {
    const releasePath = path.join(ROOT_DIR, relativeReleaseFile);
    if (fs.existsSync(releasePath)) {
      fs.rmSync(releasePath, { force: true });
      removed = true;
      runGit(["add", "--", relativeReleaseFile]);
    }
  }

  if (!removed) {
    runGit(["commit", "--allow-empty", "-m", `release: v${version}`]);
  } else {
    runGit(["commit", "-m", `release: v${version}`]);
  }

  printJson({
    commit: runGit(["rev-parse", "HEAD"]).stdout.trim(),
    removed,
    version,
  });
  return 0;
}

/** Executa listRangeCommits no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function listRangeCommits(before, after) {
  if (!after) {
    return [];
  }

  if (!before || before === ZERO_SHA) {
    return [after];
  }

  const result = runGit(["rev-list", "--reverse", `${before}..${after}`], { optional: true });
  return result.stdout.trim().split(/\r?\n/u).filter(Boolean);
}

/** Executa inspectCommitForRelease no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function inspectCommitForRelease(commit) {
  const changed = runGit(["diff-tree", "--no-commit-id", "--name-status", "-r", commit], { optional: true }).stdout
    .trim()
    .split(/\r?\n/u)
    .filter(Boolean)
    .map((line) => {
      const [status, ...rest] = line.split(/\s+/u);
      return {
        path: rest.join(" ").trim(),
        status: status.trim(),
      };
    });

  if (changed.length !== 1) {
    return null;
  }

  const entry = changed[0];

  if (!isReleaseTriggerChange(entry.status) || !isReleaseTriggerPath(entry.path)) {
    return null;
  }

  const version = normalizeReleaseVersion(runGit(["show", `${commit}:${entry.path}`]).stdout.trim());
  return {
    commit,
    file: entry.path,
    version,
  };
}

/** Aceita criação inicial ou substituição controlada do marcador já publicado. */
function isReleaseTriggerChange(status) {
  // FIX-BUG: atualização de marcador versionado é M quando uma release anterior foi sincronizada.
  return status === "A" || status === "M";
}

/** Executa isReleaseTriggerPath no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function isReleaseTriggerPath(filePath) {
  return String(filePath || "").trim() === "release";
}

/** Executa normalizeReleaseVersion no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function normalizeReleaseVersion(value) {
  const raw = String(value || "").trim();
  const match = raw.match(/^(\d+)\.(\d+)(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?$/u);

  if (!match) {
    throw new Error(`Versao de release invalida: ${value}`);
  }

  const major = match[1];
  const minor = match[2];
  const patch = match[3] || "0";
  const suffix = match[4] ? `-${match[4]}` : "";
  return `${major}.${minor}.${patch}${suffix}`;
}

/** Executa safeRelativePath no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function safeRelativePath(value) {
  const normalized = path.normalize(String(value || ""));

  if (!normalized || path.isAbsolute(normalized) || normalized.startsWith("..") || normalized.includes(`..${path.sep}`)) {
    throw new Error(`Path de release inseguro: ${value}`);
  }

  return normalized;
}

/** Executa runGit no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function runGit(args, options = {}) {
  const result = childProcess.spawnSync("git", ["-C", ROOT_DIR, ...args], {
    encoding: "utf8",
  });

  if (!options.optional && result.status !== 0) {
    throw new Error(`git ${args.join(" ")} falhou: ${result.stderr || result.stdout}`);
  }

  return result;
}

/** Executa printJson no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function printJson(value) {
  console.log(JSON.stringify(value));
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}

module.exports = {
  documentationAsset,
  detectReleaseTrigger,
  finalizeRelease,
  inspectCommitForRelease,
  isReleaseTriggerChange,
  isReleaseTriggerPath,
  normalizeReleaseVersion,
};
