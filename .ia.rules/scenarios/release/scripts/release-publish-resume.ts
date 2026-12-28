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
const { main: standardMain, parseArgs } = require("./release-publish");
const { normalizeReleaseVersion } = require("./release-workflow");

const ROOT_DIR = path.resolve(__dirname, "..", "..", "..", "..");
const PACKAGE_PATH = path.join(ROOT_DIR, "package.json");

/** Executa main no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help || options.dryRun) return standardMain(argv);
  const version = normalizeReleaseVersion(options.version);
  if (!isResumable(version)) return standardMain(argv);
  return standardMain(argv, { assertPreflight, runTransient });
}

/** Executa isResumable no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function isResumable(version) {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8"));
  if (pkg.version !== version) return false;
  const prepared = run("git", ["log", "--format=%s", "--fixed-strings", "--grep", `chore: prepara release v${version}`], { optional: true });
  return prepared.stdout.split(/\r?\n/u).some((subject) => subject.trim() === `chore: prepara release v${version}`);
}

/** Executa assertPreflight no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function assertPreflight(preflight) {
  if (preflight.branch !== preflight.expectedBranch) throw new Error(`BRANCH_RELEASE_INVALIDA:${preflight.branch || "(vazia)"}`);
  const unsafeDirty = preflight.dirty.filter((line) => !/^(?:.. |. )(?:dist(?:[\\/]|$)|index\.json$)/u.test(line));
  if (unsafeDirty.length) throw new Error(`WORKTREE_NAO_LIMPO:${unsafeDirty.join(",")}`);
  if (preflight.localTag) throw new Error(`VERSAO_JA_PUBLICADA:${preflight.tag}`);
  if (!preflight.workflow) throw new Error("WORKFLOW_RELEASE_AUSENTE:.github/workflows/release.yml");
}

/** Executa runTransient no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function runTransient(command, args) {
  let result;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    result = run(command, args, { optional: true, timeout: 900000 });
    if (result.status === 0 && !result.error) return result;
    const output = `${result.stderr || ""}${result.stdout || ""}`;
    if (!/\b(?:EBUSY|ENOTEMPTY|EPERM)\b/u.test(output) || attempt === 2) break;
    sleep(500 * (attempt + 1));
  }
  throw new Error(`${command} ${args.join(" ")} falhou: ${result.error ? result.error.message : result.stderr || result.stdout}`);
}

/** Executa run no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function run(command, args, options = {}) {
  const result = childProcess.spawnSync(command, args, { cwd: ROOT_DIR, encoding: "utf8", shell: false, timeout: options.timeout || 30000 });
  if (!options.optional && (result.error || result.status !== 0)) throw new Error(`${command} ${args.join(" ")} falhou: ${result.error ? result.error.message : result.stderr || result.stdout}`);
  return result;
}

/** Executa sleep no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function sleep(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { assertPreflight, isResumable, main, runTransient };
