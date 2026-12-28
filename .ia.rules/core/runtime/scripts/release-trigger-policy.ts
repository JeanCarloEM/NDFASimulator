// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { assertRepositoryTarget, resolveRepositoryBoundary, replaceRepositoryFile } = require("./repository-boundary");

/** Executa resolveExistingReleaseTrigger no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function resolveExistingReleaseTrigger(existingVersion, requestedVersion, published) {
  if (existingVersion === requestedVersion) {
    return "preserve";
  }
  return published ? "replace" : "conflict";
}

/** Mantém o ZIP documental fora da seleção por extensão dos atualizadores legados. */
function documentationArchiveName(version) {
  return `documentation-v${version}.pkzip`;
}

/** Confirma no GitHub que todos os ativos obrigatórios terminaram o upload. */
function assertReleaseAssets(version, assets, code = "ASSETS_RELEASE_INCOMPLETOS") {
  for (const name of [`agents-v${version}.zip`, "release-note.txt", documentationArchiveName(version)]) {
    if (!Array.isArray(assets) || !assets.some((asset) => asset.name === name && asset.size > 0 && String(asset.state).toLowerCase() === "uploaded")) {
      throw new Error(`${code}:${name}`);
    }
  }
  if (assets.filter(asset => /\.zip$/iu.test(asset.name)).length !== 1) throw new Error(`${code}:ZIP_NORMATIVO_AMBIGUO`);
}

/** Calcula a impressão dos bytes reais. Não normaliza binários ou finais de linha. */
function digest(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

/** Restringe a extensão a código e manifestos versionados, sem executá-los durante a descoberta. */
function productExtension(boundary, declaration) {
  const { versionFiles, assembly, publisher, ciAssets } = declaration;
  const required = [];
  if (assembly !== undefined && typeof assembly !== "boolean") throw new Error("RELEASE_ASSEMBLY_INVALIDA");
  if (assembly) required.push("assemble");
  if (versionFiles !== undefined) {
    if (!Array.isArray(versionFiles) || !versionFiles.includes("package.json") ||
        new Set(versionFiles.map(file => String(file).toLowerCase())).size !== versionFiles.length) {
      throw new Error("RELEASE_VERSION_FILES_INVALIDOS");
    }
    for (const lock of ["package-lock.json", "npm-shrinkwrap.json"]) {
      if (fs.existsSync(path.join(boundary.root, lock)) && !versionFiles.includes(lock)) throw new Error("RELEASE_LOCK_AUSENTE:" + lock);
    }
    required.push("projectVersion", "prepareVersion");
  }
  if (ciAssets !== undefined || publisher !== undefined) {
    if (!Array.isArray(ciAssets) || !ciAssets.length || typeof publisher !== "string" || !/\.[cm]?js$/u.test(publisher)) {
      throw new Error("RELEASE_CI_INVALIDA");
    }
  }
  const hook = ".ia.rules/hooks/release.js";
  const paths = [...(versionFiles || []), ...(publisher ? [publisher] : []), ...(required.length ? [hook] : [])];
  for (const file of paths) {
    if (typeof file !== "string" || !/^(?:\.[\w-]+-plugin\/)?(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/u.test(file) && file !== hook ||
        file === hook && (versionFiles?.includes(file) || publisher === file) || file === "release" || file.startsWith("dist/releases/") ||
        !fs.statSync(assertRepositoryTarget(boundary, file)).isFile()) throw new Error("RELEASE_EXTENSAO_INVALIDA");
  }
  if (paths.length) require("child_process").execFileSync("git", ["ls-files", "--error-unmatch", "--", ...paths],
    { cwd: boundary.root, windowsHide: true, timeout: 30000 });
  if (required.length) {
    const code = fs.readFileSync(assertRepositoryTarget(boundary, hook), "utf8");
    for (const event of required) {
      if (!new RegExp("^\\s*exports\\." + event + "\\s*=(?!=)", "mu").test(code)) throw new Error("RELEASE_HOOK_AUSENTE:" + event);
    }
  }
}

/** Resolve a lista positiva do consumidor sem invocar hooks nem escrever no ensaio. */
function productPlan(root, version, declaration) {
  const boundary = resolveRepositoryBoundary(root);
  const assets = declaration?.assets;
  if (!Array.isArray(assets) || !assets.length) throw new Error("RELEASE_PRODUTO_AUSENTE:agentsGovernance.release.assets");
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/u.test(version)) throw new Error("RELEASE_PRODUTO_VERSAO_INVALIDA");
  const directory = "dist/releases/v" + version;
  const destination = assertRepositoryTarget(boundary, directory);
  const reserved = new Set(["release.json", "release-note.txt", documentationArchiveName(version)]);
  const files = [];
  productExtension(boundary, declaration);
  const { assembly, versionFiles, publisher, ciAssets = [] } = declaration;
  const commit = assembly && (fs.existsSync(destination)
    ? JSON.parse(fs.readFileSync(assertRepositoryTarget(boundary, path.join(destination, "release.json")), "utf8")).commit
    : require("child_process").execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", windowsHide: true }).trim());
  if (assembly && !/^[0-9a-f]{40,64}$/u.test(commit)) throw new Error("RELEASE_REVISAO_INVALIDA");
  for (const [index, item] of [...assets, ...ciAssets].entries()) {
    const ci = index >= assets.length;
    const name = typeof item?.name === "string" && item.name.replaceAll("{version}", version);
    let source = typeof item?.source === "string" && item.source.replaceAll("{version}", version);
    if (!ci && assembly && source) source = source.replaceAll("{commit}", commit);
    if (!name || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/u.test(name) || name.endsWith(".") ||
        /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(name) || reserved.has(name.toLowerCase())) {
      throw new Error("RELEASE_PRODUTO_NOME_INVALIDO");
    }
    const relative = ci ? source && source.replace(/^\.runtime\/qualified\//u, "") :
      assembly && source && source.startsWith(".ia.rules/cache/assembly/" + commit + "/") ? source.split("/").slice(4).join("/") : source;
    if (!relative || !/^[\w./-]+$/u.test(relative) || relative.split("/").some(part => !part || part.startsWith(".") || part.endsWith(".")) ||
        /^dist\/releases\//iu.test(source) || files.some(file => file.source.toLowerCase() === source.toLowerCase())) {
      throw new Error("RELEASE_PRODUTO_ORIGEM_INVALIDA");
    }
    assertRepositoryTarget(boundary, source);
    reserved.add(name.toLowerCase());
    files.push({ name, source });
  }
  const plan = { profile: "consumer", version, directory, files: files.slice(0, assets.length),
    ciAssets: files.slice(assets.length), publisher, assembly, versionFiles };
  if (fs.existsSync(destination)) return verifyProduct(root, plan);
  if (!assembly) hashInputs(root, plan);
  return plan;
}

/** Exige os bytes locais no primeiro instante de disponibilidade contratual. */
function hashInputs(root, plan) {
  const boundary = resolveRepositoryBoundary(root);
  for (const file of plan.files) {
    const input = assertRepositoryTarget(boundary, file.source);
    if (!fs.statSync(input, { throwIfNoEntry: false })?.isFile() || !fs.statSync(input).size) {
      throw new Error("RELEASE_PRODUTO_ARQUIVO_AUSENTE:" + file.source);
    }
    file.sha256 = digest(fs.readFileSync(input));
  }
}

/** Confere somente os destinos declarados e o vínculo com a revisão de preparo da mesma linha Git. */
function verifyProduct(root, plan) {
  const boundary = resolveRepositoryBoundary(root);
  const output = assertRepositoryTarget(boundary, plan.directory);
  const metadata = JSON.parse(fs.readFileSync(assertRepositoryTarget(boundary, path.join(output, "release.json")), "utf8"));
  const expected = [...plan.files, { name: "release-note.txt" }, { name: documentationArchiveName(plan.version) }];
  if (JSON.stringify(metadata.ciAssets || []) !== JSON.stringify(plan.ciAssets || []) ||
      metadata.version !== plan.version || metadata.profile !== plan.profile || !/^[0-9a-f]{40,64}$/u.test(metadata.commit) ||
      !Array.isArray(metadata.assets) || metadata.assets.length !== expected.length ||
      fs.readdirSync(output).length !== expected.length + 1) throw new Error("RELEASE_PRODUTO_MANIFESTO_INVALIDO");
  const git = require("child_process").execFileSync;
  const options = { cwd: root, encoding: "utf8", windowsHide: true, timeout: 30000 };
  git("git", ["merge-base", "--is-ancestor", metadata.commit, "HEAD"], options);
  const revision = JSON.parse(git("git", ["show", metadata.commit + ":package.json"], options));
  if (revision.version !== plan.version || git("git", ["diff", "--name-only", metadata.commit, "HEAD", "--", ".", ":(exclude)" + plan.directory, ":(exclude)release"], options).trim()) {
    throw new Error("RELEASE_PRODUTO_REVISAO_DIVERGENTE");
  }
  for (const [index, file] of expected.entries()) {
    const recorded = metadata.assets[index];
    // A CI recebe os anexos no commit, mesmo que as entradas locais do build sejam ignoradas.
    if (file.source) {
      const input = assertRepositoryTarget(boundary, file.source);
      if (fs.existsSync(input) && digest(fs.readFileSync(input)) !== recorded.sha256) {
        throw new Error("RELEASE_PRODUTO_ORIGEM_DIVERGENTE:" + file.name);
      }
    }
    const bytes = fs.readFileSync(assertRepositoryTarget(boundary, path.join(output, file.name)));
    if (recorded.name !== file.name || recorded.source !== file.source || !bytes.length ||
        bytes.length !== recorded.size || digest(bytes) !== recorded.sha256 || file.sha256 && file.sha256 !== recorded.sha256) {
      throw new Error("RELEASE_PRODUTO_DIVERGENTE:" + file.name);
    }
  }
  return { ...plan, metadata };
}

/** Publica localmente por troca de diretório. O destino anterior nunca é removido ou mesclado. */
function assembleProduct(root, plan, commit, notes, documentation) {
  const boundary = resolveRepositoryBoundary(root);
  const output = assertRepositoryTarget(boundary, plan.directory);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const stage = fs.mkdtempSync(output + ".tmp-");
  try {
    const assets = [];
    for (const file of [...plan.files, { name: "release-note.txt" }, { name: documentationArchiveName(plan.version) }]) {
      const bytes = file.source ? fs.readFileSync(assertRepositoryTarget(boundary, file.source)) :
        file.name === "release-note.txt" ? Buffer.from(notes) : fs.readFileSync(assertRepositoryTarget(boundary, documentation.asset));
      const sha256 = digest(bytes);
      if (!bytes.length || file.source && sha256 !== file.sha256 || file.name === documentationArchiveName(plan.version) && sha256 !== documentation.sha256) {
        throw new Error("RELEASE_PRODUTO_DIVERGENTE:" + file.name);
      }
      replaceRepositoryFile(boundary, path.join(stage, file.name), bytes);
      assets.push({ ...file, size: bytes.length, sha256 });
    }
    const metadata = { profile: plan.profile, version: plan.version, commit, assets,
      ...(plan.ciAssets?.length ? { ciAssets: plan.ciAssets } : {}) };
    replaceRepositoryFile(boundary, path.join(stage, "release.json"), JSON.stringify(metadata));
    fs.renameSync(stage, output);
    return verifyProduct(root, plan);
  } finally {
    if (fs.existsSync(stage)) fs.rmSync(assertRepositoryTarget(boundary, stage), { recursive: true });
  }
}

/** Vincula anexos remotos ao manifesto local confirmado e recusa ambiguidade no provedor. */
function assertProductAssets(metadata, assets) {
  if (!Array.isArray(assets) || assets.length !== metadata.assets.length) throw new Error("ASSETS_PRODUTO_INCOMPLETOS");
  for (const file of metadata.assets) {
    const found = assets.filter(asset => asset.name === file.name);
    if (found.length !== 1 || found[0].size !== file.size || String(found[0].state).toLowerCase() !== "uploaded" ||
        found[0].digest !== "sha256:" + file.sha256) throw new Error("ASSET_PRODUTO_DIVERGENTE:" + file.name);
  }
}

/** A linha de prova cobre somente a identidade e os bytes, nunca caminhos da máquina de CI. */
function productProof(metadata, trigger, assets) {
  const identity = [metadata.version, metadata.commit, trigger, assets.map(file => [file.name, file.size, file.sha256])];
  return "<!-- agents-release-v1:" + digest(JSON.stringify(identity)) + " -->";
}

/** Reconstitui a prova no acompanhamento e usa os hashes medidos antes do upload na própria CI. */
function assertProductProof(metadata, trigger, release, measured = null) {
  if (release.tagName !== "v" + metadata.version || release.isDraft !== false || release.isPrerelease !== false ||
      !Array.isArray(release.assets) || !metadata.ciAssets?.length) throw new Error("RELEASE_CI_INVALIDA");
  const assets = measured || [...metadata.assets, ...metadata.ciAssets.map(({ name }) => {
    const file = release.assets.find(item => item.name === name);
    if (!Number.isSafeInteger(file?.size) || file.size <= 0 || !/^sha256:[a-f0-9]{64}$/u.test(file.digest)) {
      throw new Error("ASSET_CI_INVALIDO:" + name);
    }
    return { name, size: file.size, sha256: file.digest.slice(7) };
  })];
  assertProductAssets({ assets }, release.assets);
  const lines = String(release.body).split(/\r?\n/u).filter(line => line.startsWith("<!-- agents-release-v1:"));
  if (lines.length !== 1 || lines[0] !== productProof(metadata, trigger, assets)) throw new Error("RELEASE_PROVA_DIVERGENTE");
}

/** Publica unicamente no checkout do gatilho. A extensão recebe o manifesto já qualificado por caminho e hash. */
function publishProduct(root, version) {
  const boundary = resolveRepositoryBoundary(root);
  const exec = require("child_process").execFileSync;
  const options = { cwd: root, windowsHide: true, timeout: 120000, encoding: "utf8" };
  const trigger = exec("git", ["rev-parse", "HEAD"], options).trim();
  const marker = fs.readFileSync(assertRepositoryTarget(boundary, "release"), "utf8").trim();
  if (process.env.GITHUB_ACTIONS !== "true" || process.env.GITHUB_SHA !== trigger || marker !== version ||
      exec("git", ["diff-tree", "--no-commit-id", "--name-only", "-r", "HEAD"], options).trim() !== "release" ||
      exec("git", ["diff", "--name-only", "HEAD"], options).trim()) throw new Error("RELEASE_GATILHO_INVALIDO");
  require("./shared-lifecycle").verifyLifecycle(root, "release");
  const pkg = JSON.parse(fs.readFileSync(assertRepositoryTarget(boundary, "package.json"), "utf8"));
  if (pkg.version !== version || pkg.agentsGovernance?.repositoryProfile === "canonical-constructor") throw new Error("RELEASE_PERFIL_INVALIDO");
  const plan = productPlan(root, version, pkg.agentsGovernance?.release);
  const { metadata, directory, publisher } = plan;
  if (!metadata || !publisher) throw new Error("RELEASE_PUBLICADOR_AUSENTE");
  const assets = metadata.assets.map(({ name, size, sha256 }) => ({ name, size, sha256, path: directory + "/" + name }));
  for (const { name, source } of plan.ciAssets) {
    const file = assertRepositoryTarget(boundary, source);
    const stat = fs.statSync(file);
    if (!stat.isFile() || !stat.size) throw new Error("ASSET_CI_INVALIDO:" + name);
    const hash = crypto.createHash("sha256");
    const fd = fs.openSync(file, "r");
    try {
      const buffer = Buffer.alloc(1024 * 1024);
      let count;
      while ((count = fs.readSync(fd, buffer, 0, buffer.length, null))) hash.update(buffer.subarray(0, count));
    } finally { fs.closeSync(fd); }
    assets.push({ name, path: source, size: stat.size, sha256: hash.digest("hex") });
  }
  const proof = productProof(metadata, trigger, assets);
  const manifest = { schema: "agents-release-ci/v1", version, commit: metadata.commit, trigger, assets, proof };
  const file = ".ia.rules/cache/release-" + trigger + ".json";
  replaceRepositoryFile(boundary, file, JSON.stringify(manifest));
  exec(process.execPath, [assertRepositoryTarget(boundary, publisher), file], { ...options, timeout: 900000, stdio: "inherit" });
  const release = JSON.parse(exec("gh", ["release", "view", "v" + version, "--json", "tagName,isDraft,isPrerelease,assets,body"], options));
  const revision = exec("gh", ["api", "repos/{owner}/{repo}/commits/v" + version, "--jq", ".sha"], options).trim();
  if (revision !== trigger) throw new Error("RELEASE_TAG_DIVERGENTE");
  assertProductProof(metadata, trigger, release, assets);
  return { version, trigger, proof };
}

module.exports = { productPlan, assembleProduct, verifyProduct, hashInputs, publishProduct, productProof, assertProductProof,
  assertProductAssets, assertReleaseAssets, documentationArchiveName, resolveExistingReleaseTrigger };
