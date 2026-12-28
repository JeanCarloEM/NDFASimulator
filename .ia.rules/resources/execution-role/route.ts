/** Seleciona a especialização a partir do lançamento confiável; não concede autoridade. */
const { readFileSync, realpathSync } = require("node:fs");
const path = require("node:path");

const modules = Object.freeze({
  SOBERANO: [],
  SUPERVISOR: ["shared.md", "supervisor.md"],
  LOCALWORKER: ["shared.md", "worker.md"],
});
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/iu;

/** Rejeita metadata ambígua e evita abrir o corpo de um papel para identificá-lo. */
function resolveExecutionRole(launch, repository) {
  const unresolved = (reason) => ({ role: null, reason, modules: [] });
  if (!launch || launch.version !== 1 || typeof launch.runId !== "string" || !launch.runId.trim()) {
    return unresolved("lançamento ausente ou inválido");
  }
  if (typeof launch.repoPath !== "string" || !path.isAbsolute(launch.repoPath)) return unresolved("raiz ausente");
  try {
    if (path.relative(realpathSync.native(repository), realpathSync.native(launch.repoPath)) !== "") {
      return unresolved("raiz divergente");
    }
  } catch {
    return unresolved("raiz indisponível");
  }
  const { autonomous, supervisor, dispatch } = launch;
  if (typeof autonomous !== "boolean" || Number(autonomous) + Number(supervisor !== undefined) + Number(dispatch !== undefined) !== 1) {
    return unresolved("atribuições ausentes ou conflitantes");
  }
  let role = "SOBERANO";
  if (!autonomous) {
    const binding = supervisor ?? dispatch;
    if (!binding || binding.runId !== launch.runId || typeof binding.threadId !== "string" || !uuid.test(binding.threadId)) {
      return unresolved("atribuição sem vínculo com a execução e a conversa");
    }
    if (dispatch !== undefined && (typeof dispatch.jobId !== "string" || !uuid.test(dispatch.jobId))) {
      return unresolved("despacho sem job válido");
    }
    role = dispatch === undefined ? "SUPERVISOR" : "LOCALWORKER";
  }
  return { role, modules: [...modules[role]] };
}

/** Entrega somente os textos autorizados pelo resultado do roteamento neste lançamento. */
function loadExecutionRole(launch, repository) {
  const result = resolveExecutionRole(launch, repository);
  return { ...result, rules: result.modules.map((file) => readFileSync(path.join(__dirname, file), "utf8")) };
}

// O descritor 3 é reservado ao anfitrião. stdin e argumentos da tarefa não fornecem atribuições.
if (require.main === module) {
  try {
    if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== "--load")) throw new Error("opção inválida");
    const launch = JSON.parse(readFileSync(3, "utf8"));
    const action = process.argv[2] === "--load" ? loadExecutionRole : resolveExecutionRole;
    const result = action(launch, process.cwd());
    console.log(JSON.stringify(result));
    if (!result.role) process.exitCode = 2;
  } catch {
    console.log(JSON.stringify({ role: null, reason: "metadados de lançamento indisponíveis", modules: [] }));
    process.exitCode = 2;
  }
}

module.exports = { loadExecutionRole, resolveExecutionRole };
