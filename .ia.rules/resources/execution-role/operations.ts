/** Operações portáveis da FT-113. O provedor conserva suas guardas e o controle de efeitos. */
const { createHash } = require("node:crypto");
const { execFile } = require("node:child_process");
const { lstatSync, realpathSync } = require("node:fs");
const path = require("node:path");
const { promisify } = require("node:util");
const { resolveExecutionRole } = require("./route.js");

const supervisorTools = new Set(["local_analyze", "local_status", "local_result", "local_monitor",
  "local_review", "local_cancel", "local_delete"]);
const workerTools = new Set(["repo_tree", "list_dir", "read_file", "search_text", "git_status",
  "git_diff", "git_commit_unit", "file_info", "write_file", "move_file", "delete_file",
  "run_authorized_command", "edit_file", "run_command", "delegate_readonly_subagent", "context_recall"]);

/** Adapta somente a ponte oficial explicitamente instalada e autorizada, sem efeitos na descoberta. */
function createBridgeHost({ installRoot, allow, ownsJob }) {
  if (!path.isAbsolute(installRoot) || typeof allow !== "function" || typeof ownsJob !== "function") {
    throw new Error("Instalação verificada e autorização do anfitrião são obrigatórias");
  }
  const root = realpathSync.native(installRoot);
  const bridge = path.join(root, "mcp-call.mjs");
  const server = path.join(root, "server.mjs");
  const supported = new Set(["local_analyze", "local_status", "local_result", "local_monitor", "local_review"]);
  return {
    ownsJob,
    authorize(context) {
      if (context.role !== "SUPERVISOR" || !supported.has(context.name) || allow(context) !== true) return undefined;
      const json = Buffer.from(JSON.stringify(context.args), "utf8");
      if (json.length > 256 * 1024) throw new Error("Argumentos excedem 256 KiB");
      return async () => {
        for (const file of [bridge, server]) {
          if (!lstatSync(file).isFile() || path.relative(file, realpathSync.native(file)) !== "") {
            throw new Error("Instalação da ponte divergente");
          }
        }
        const env = { ...process.env, LOCAL_WORKER_BRIDGE_SERVER: server };
        try {
          const result = await promisify(execFile)(process.execPath, [bridge, context.name, json.toString("base64")],
            { cwd: root, env, shell: false, windowsHide: true, maxBuffer: 8 * 1024 * 1024, timeout: 255000 });
          return result.stdout;
        } catch (error) {
          // O erro de execFile contém a linha de comando e pode incluir credenciais Q8S.
          throw new Error("Falha da ponte (" + (error.code ?? error.signal ?? "indeterminada") +
            "); reconciliar o efeito antes de qualquer nova chamada");
        }
      };
    },
  };
}

/** Entrega exatamente uma chamada à capacidade do host vinculada à sessão e autorização atuais. */
function invokeOperation(launch, repository, host, name, args) {
  const { role } = resolveExecutionRole(launch, repository);
  const available = role === "SUPERVISOR" ? supervisorTools : role === "LOCALWORKER" ? workerTools : null;
  if (!available?.has(name) || !args || typeof args !== "object" || Array.isArray(args)) {
    throw new Error("Operação incompatível com o papel ou argumentos inválidos");
  }
  const binding = role === "SUPERVISOR" ? launch.supervisor : launch.dispatch;
  if (name === "local_analyze" || name === "local_review") {
    const review = name === "local_review";
    const repoPath = review ? args.reviewer_repo_path : args.repoPath;
    const threadId = review ? args.reviewer_thread_id : args.thread_id;
    if (threadId !== binding.threadId || resolveExecutionRole({ ...launch, repoPath }, repository).role !== role) {
      throw new Error("Operação dirigida a outra raiz ou conversa");
    }
  }
  if (role === "SUPERVISOR" && name !== "local_monitor" && name !== "local_analyze" &&
      (typeof args.job_id !== "string" || host?.ownsJob?.(binding.threadId, args.job_id, repository) !== true)) {
    throw new Error("Job sem vínculo confirmado");
  }
  // O anfitrião confere autorização atual para os argumentos exatos, inclusive cancelamento/exclusão.
  // Retorna uma capacidade já vinculada ao canal real da sessão; ausência impede o despacho.
  const operation = host?.authorize?.({ role, runId: launch.runId, repository, threadId: binding.threadId,
    jobId: role === "LOCALWORKER" ? binding.jobId : undefined, name, args });
  if (typeof operation !== "function") throw new Error("Capacidade indisponível ou não autorizada");
  return operation();
}

/** Serialização SW-HYBRID v1 de dados JSON, em ordem de chave UTF-16 e ordem original de array. */
function canonical(value) {
  if (Array.isArray(value)) return "[" + Array.from(value, canonical).join(",") + "]";
  if (value !== null && typeof value === "object") {
    const fields = Object.keys(value).filter(key => value[key] !== undefined).sort();
    return "{" + fields.map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  if (value === undefined || (typeof value === "number" && !Number.isFinite(value)) ||
      ["function", "symbol", "bigint"].includes(typeof value)) throw new Error("Valor fora do domínio JSON");
  return JSON.stringify(value);
}

/** Projeta o pedido como o contrato delegation-policy.mts v1 da origem 89cbd33 (licença ISC). */
function scopeHash(request) {
  const mode = request.mode ?? "read-only";
  const resolved = path.resolve(request.repoPath);
  const material = {
    repoPath: process.platform === "win32" ? resolved.toLowerCase() : resolved,
    task: request.task, thread_id: request.thread_id, mode,
    expect_changes: request.expect_changes ?? (mode === "write"), commit_policy: request.commit_policy ?? "worker",
    required_change_paths: request.required_change_paths ?? [], required_read_paths: request.required_read_paths ?? [],
    required_command_ids: request.required_command_ids ?? [], command_sequence: request.command_sequence ?? [],
    response_contract: request.response_contract,
    authorized_commands: (request.authorized_commands ?? []).map(command => ({
      ...command, mode: command.mode ?? "write", network: command.network ?? false, repeatable: command.repeatable ?? false,
    })),
  };
  const evidence = request.provided_evidence;
  if (evidence !== undefined) {
    if (typeof evidence?.source !== "string" || typeof evidence?.content !== "string") throw new Error("Evidência inválida");
    material.provided_evidence = { source: evidence.source.trim(), content: evidence.content.trim() };
  }
  if (request.maintenance_supervision) {
    const { scope_sha256, ...assessment } = request.maintenance_supervision;
    material.assessment = assessment;
  }
  return createHash("sha256").update(canonical(material), "utf8").digest("hex");
}

if (require.main === module) {
  try {
    const [, , option, encoded] = process.argv;
    if (option === "--help") console.log("Uso: node operations.js --hash-base64 <pedido JSON UTF-8 Base64>");
    else {
      if (option !== "--hash-base64" || !encoded || encoded.length > 100000 || process.argv.length !== 4) {
        throw new Error("Argumentos inválidos; consulte --help");
      }
      console.log(scopeHash(JSON.parse(Buffer.from(encoded, "base64").toString("utf8"))));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

module.exports = { createBridgeHost, invokeOperation, scopeHash };
