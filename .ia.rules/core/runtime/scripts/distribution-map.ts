// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { FORMAT, MARKER, VERSION } = require("../../update/migrations/v1-to-v2");

const RELEASE_METADATA = Object.freeze({
  format: "agents-release-metadata/v1",
  version: ".ia.rules/release-version",
  manifest: ".ia.rules/release-manifest.json",
  package: ".ia.rules/package.release.json",
});

/** Projeta o inventário já selecionado; o hash do próprio manifesto fica no envelope externo, sem autorreferência. */
function createReleaseMetadata(manifest, version) {
  distributionMapFileName(version);
  return {
    format: FORMAT, marker: MARKER, schema: VERSION, version, generated: true,
    id: "agents.release-manifest", authority: "AGENTS.md#0.14", scope: "managed-governance",
    integrity: { algorithm: "sha256-utf8-lf", self: "release.json#canonicalUpdate" },
    preservedNamespaces: defaultPotentialEntries().filter((entry) => entry.updatePolicy === "preserve-local").map((entry) => entry.path),
    files: [...manifest.files, {
      path: RELEASE_METADATA.manifest, source: RELEASE_METADATA.manifest, profile: "generated-release",
    }].map((entry) => ({ ...entry, type: "file", destination: entry.path }))
      .sort((a, b) => a.path.localeCompare(b.path, "en")),
  };
}

/** Valida o trio antes de efeitos; ausência integral só admite releases anteriores, e o envelope ancora a autoentrada. */
function readReleaseMetadata(rootDir, release) {
  const paths = [RELEASE_METADATA.version, RELEASE_METADATA.manifest, RELEASE_METADATA.package];
  const present = paths.map((relativePath) => fs.existsSync(path.join(rootDir, relativePath)));
  if (!release.releaseMetadata && present.every((value) => !value)) return null;
  if (!present.every(Boolean)) throw new Error("RELEASE_METADATA_INCOMPLETA");
  const declared = release.releaseMetadata;
  if (declared && (declared.format !== RELEASE_METADATA.format || declared.manifest !== RELEASE_METADATA.manifest)) {
    throw new Error("RELEASE_METADATA_DESCRITOR_INVALIDO");
  }
  const version = fs.readFileSync(path.join(rootDir, RELEASE_METADATA.version), "utf8").replace(/\r\n/gu, "\n");
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, RELEASE_METADATA.manifest), "utf8"));
  const projection = fs.readFileSync(path.join(rootDir, RELEASE_METADATA.package), "utf8");
  const pkg = JSON.parse(projection);
  if (manifest.format !== FORMAT || manifest.marker !== MARKER || manifest.schema !== VERSION ||
    manifest.generated !== true || manifest.id !== "agents.release-manifest" || manifest.authority !== "AGENTS.md#0.14" ||
    manifest.scope !== "managed-governance" || !Array.isArray(manifest.files) || !manifest.integrity ||
    manifest.integrity.algorithm !== "sha256-utf8-lf" || manifest.integrity.self !== "release.json#canonicalUpdate") {
    throw new Error("RELEASE_METADATA_MANIFESTO_INVALIDO");
  }
  distributionMapFileName(manifest.version);
  if (version !== `${manifest.version}\n` || pkg.version !== manifest.version ||
    (declared && declared.version !== manifest.version) || (release.release && release.release.version !== manifest.version)) {
    throw new Error("RELEASE_METADATA_VERSAO_DIVERGENTE");
  }
  const preserved = defaultPotentialEntries().filter((entry) => entry.updatePolicy === "preserve-local").map((entry) => entry.path);
  if (JSON.stringify(manifest.preservedNamespaces) !== JSON.stringify(preserved)) throw new Error("RELEASE_METADATA_PRESERVACAO_DIVERGENTE");
  if (!pkg.agentsGovernance || pkg.agentsGovernance.repositoryProfile !== "consumer" ||
    metadataHash(projection) !== metadataHash(fs.readFileSync(path.join(rootDir, "package.json")))) {
    throw new Error("RELEASE_METADATA_PACOTE_DIVERGENTE");
  }
  const expected = release.canonicalUpdate && release.canonicalUpdate.files;
  if (!Array.isArray(expected)) throw new Error("RELEASE_METADATA_ANCORA_AUSENTE");
  const managed = expected;
  const anchors = new Map(managed.map((entry) => [entry.path, entry]));
  if (anchors.size !== managed.length) throw new Error("RELEASE_METADATA_ANCORA_DUPLICADA");
  const seen = new Set();
  for (const entry of manifest.files) {
    const relativePath = normalizeMapPath(entry.path);
    const key = relativePath.toLocaleLowerCase("en-US");
    const anchor = anchors.get(relativePath);
    if (seen.has(key) || !anchor || entry.type !== "file" || entry.destination !== relativePath ||
      entry.source !== anchor.source || entry.profile !== anchor.profile || entry.condition !== anchor.condition || entry.kind !== anchor.kind) {
      throw new Error(`RELEASE_METADATA_INVENTARIO_DIVERGENTE:${relativePath}`);
    }
    seen.add(key);
    if (!/^[a-f0-9]{64}$/u.test(anchor.sha256 || "") || (relativePath === RELEASE_METADATA.manifest ? entry.sha256 !== undefined : entry.sha256 !== anchor.sha256)) {
      throw new Error(`RELEASE_METADATA_HASH_DIVERGENTE:${relativePath}`);
    }
  }
  if (seen.size !== anchors.size) throw new Error("RELEASE_METADATA_INVENTARIO_INCOMPLETO");
  for (const relativePath of paths) {
    const anchor = anchors.get(relativePath);
    if (!anchor || metadataHash(fs.readFileSync(path.join(rootDir, relativePath))) !== anchor.sha256) {
      throw new Error(`RELEASE_METADATA_HASH_DIVERGENTE:${relativePath}`);
    }
  }
  // A entrada sem auto-hash recebe somente o hash externo já conferido, para o coletor v2 existente.
  return { ...manifest, files: manifest.files.map((entry) => ({ ...entry, sha256: anchors.get(entry.path).sha256 })) };
}

/** Aplica a convenção textual já usada pelo manifesto v2, preservando bytes binários fora deste contrato. */
function metadataHash(content) {
  return crypto.createHash("sha256").update(Buffer.from(content).toString("utf8").replace(/\r\n/gu, "\n"), "utf8").digest("hex");
}

const DISTRIBUTION_MAP_FORMAT = "agents-distribution-map/v1";
const DISTRIBUTION_MAP_SCHEMA = 1;
const ACTIVE_MAP_PATH = ".ia.rules/distribution/active-map.json";
const DEFAULT_MIN_PROCESSOR_VERSION = "1.0.0";

/** Executa distributionMapFileName no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function distributionMapFileName(version) {
  const normalized = String(version || "").trim();
  if (!/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/u.test(normalized)) {
    throw new Error(`VERSAO_MAPA_DISTRIBUICAO_INVALIDA:${version}`);
  }
  return `distribution-map-${normalized}.json`;
}

/** Executa distributionMapRelativePath no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function distributionMapRelativePath(version) {
  return `.ia.rules/distribution/${distributionMapFileName(version)}`;
}

/** Executa buildDistributionMap no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function buildDistributionMap(options = {}) {
  const version = String(options.version || "").trim();
  const rootDir = path.resolve(String(options.rootDir || "."));
  const effective = Array.isArray(options.files) ? options.files : [];
  const potential = Array.isArray(options.potentialFiles) ? options.potentialFiles : defaultPotentialEntries();
  const selfPath = options.selfPath ? normalizeMapPath(options.selfPath) : distributionMapRelativePath(version);
  const entries = [];

  for (const file of effective) {
    const relativePath = normalizeMapPath(file.path || file.relativePath);
    const absolute = path.join(rootDir, relativePath);
    const isSelf = relativePath === selfPath;
    const stat = fs.existsSync(absolute) && fs.statSync(absolute).isFile() ? fs.statSync(absolute) : null;
    entries.push(compactEntry({
      condition: file.condition || "",
      destination: relativePath,
      path: relativePath,
      profile: file.profile || "",
      property: file.property || "managed",
      removalPolicy: file.removalPolicy || "remove-when-obsolete-managed",
      required: file.required !== false,
      sha256: stat && !isSelf ? hashFile(absolute) : "",
      size: stat ? stat.size : 0,
      source: normalizeMapPath(file.source || file.sourcePath || relativePath),
      status: file.status || (file.generated ? "generated" : "required"),
      type: file.type || "file",
      updatePolicy: file.updatePolicy || "replace-if-managed",
    }));
  }

  for (const file of potential) {
    const relativePath = normalizeMapPath(file.path || file.relativePath);
    entries.push(compactEntry({
      condition: file.condition || "",
      destination: relativePath,
      path: relativePath,
      profile: file.profile || "",
      property: file.property || "local",
      removalPolicy: file.removalPolicy || "preserve",
      required: false,
      sha256: "",
      size: 0,
      source: file.source ? normalizeMapPath(file.source) : relativePath,
      status: file.status || "optional",
      type: file.type || "directory",
      updatePolicy: file.updatePolicy || "preserve-local",
      userModifiable: file.userModifiable !== false,
    }));
  }

  const map = {
    format: DISTRIBUTION_MAP_FORMAT,
    generatedAt: new Date(0).toISOString(),
    minProcessorVersion: DEFAULT_MIN_PROCESSOR_VERSION,
    schema: DISTRIBUTION_MAP_SCHEMA,
    self: selfPath,
    version,
    units: Array.isArray(options.units) ? options.units : [],
    entries: entries.sort((a, b) => a.path.localeCompare(b.path, "en")),
  };
  validateDistributionMap(map, { rootDir, requireFiles: options.requireFiles !== false });
  return map;
}

/** Executa compactEntry no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function compactEntry(entry) {
  const result = {
    path: normalizeMapPath(entry.path),
    type: entry.type || "file",
    status: entry.status || "required",
    property: entry.property || "managed",
    updatePolicy: entry.updatePolicy || "replace-if-managed",
    removalPolicy: entry.removalPolicy || "remove-when-obsolete-managed",
    source: normalizeMapPath(entry.source || entry.path),
    destination: normalizeMapPath(entry.destination || entry.path),
    minProcessorVersion: entry.minProcessorVersion || DEFAULT_MIN_PROCESSOR_VERSION,
    required: Boolean(entry.required),
  };
  if (entry.condition) result.condition = String(entry.condition);
  if (entry.profile) result.profile = String(entry.profile);
  if (entry.sha256) result.sha256 = String(entry.sha256).toLocaleLowerCase("en-US");
  if (Number.isFinite(entry.size) && entry.size > 0) result.size = entry.size;
  if (entry.userModifiable) result.userModifiable = true;
  return result;
}

/** Executa defaultPotentialEntries no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function defaultPotentialEntries() {
  return [
    { path: "agents.local.md", status: "optional", type: "file", property: "local", updatePolicy: "preserve-local", removalPolicy: "preserve", userModifiable: true },
    { path: ".ia.rules/local/", status: "optional", type: "directory", property: "local", updatePolicy: "preserve-local", removalPolicy: "preserve", userModifiable: true },
    { path: ".ia.rules/hooks/", status: "optional", type: "directory", property: "extension", updatePolicy: "preserve-local", removalPolicy: "preserve", userModifiable: true },
    { path: ".ia.rules/cache/", status: "generated", type: "directory", property: "generated", updatePolicy: "ignore", removalPolicy: "remove-generated", userModifiable: true },
  ];
}

/** Executa validateDistributionMap no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function validateDistributionMap(map, options = {}) {
  if (!map || map.format !== DISTRIBUTION_MAP_FORMAT || map.schema !== DISTRIBUTION_MAP_SCHEMA ||
    !map.version || !Array.isArray(map.entries) || map.entries.length === 0) {
    throw new Error("MAPA_DISTRIBUICAO_INVALIDO");
  }

  const rootDir = options.rootDir ? path.resolve(options.rootDir) : "";
  if (map.units !== undefined && (!Array.isArray(map.units) || map.units.some((unit) => !unit || !unit.id || !["skill", "subagent"].includes(unit.kind) || !/^[a-f0-9]{64}$/u.test(unit.sha256 || "")))) {
    throw new Error("MAPA_DISTRIBUICAO_UNIDADES_INVALIDAS");
  }
  const seen = new Map();
  for (const entry of map.entries) {
    const relativePath = normalizeMapPath(entry && entry.path);
    const key = relativePath.toLocaleLowerCase("en-US");
    if (seen.has(key)) throw new Error(`MAPA_DISTRIBUICAO_PATH_DUPLICADO:${relativePath}`);
    seen.set(key, relativePath);
    normalizeMapPath(entry.source || relativePath);
    normalizeMapPath(entry.destination || relativePath);
    if (!["file", "directory"].includes(entry.type)) throw new Error(`MAPA_DISTRIBUICAO_TIPO_INVALIDO:${relativePath}`);
    if (!["required", "optional", "conditional", "generated", "obsolete"].includes(entry.status)) throw new Error(`MAPA_DISTRIBUICAO_STATUS_INVALIDO:${relativePath}`);
    if (entry.profile && !["consumer-core", "consumer-runtime", "consumer-scenario", "consumer-bootstrap", "generated-release"].includes(entry.profile)) {
      throw new Error(`MAPA_DISTRIBUICAO_PERFIL_INVALIDO:${relativePath}`);
    }
    if (entry.sha256 && !/^[a-f0-9]{64}$/u.test(entry.sha256)) throw new Error(`MAPA_DISTRIBUICAO_HASH_INVALIDO:${relativePath}`);
    if (options.requireFiles && rootDir && entry.required && entry.type === "file" && entry.status !== "obsolete" && relativePath !== map.self) {
      const absolute = path.join(rootDir, relativePath);
      if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) throw new Error(`MAPA_DISTRIBUICAO_ARQUIVO_AUSENTE:${relativePath}`);
      if (entry.sha256 && hashFile(absolute) !== entry.sha256) throw new Error(`MAPA_DISTRIBUICAO_HASH_DIVERGENTE:${relativePath}`);
    }
  }
  normalizeMapPath(map.self || distributionMapRelativePath(map.version));
  return map;
}

/** Executa readDistributionMap no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function readDistributionMap(filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error(`MAPA_DISTRIBUICAO_AUSENTE:${toPosixPath(filePath)}`);
  }
  let map;
  try {
    map = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    throw new Error(`MAPA_DISTRIBUICAO_JSON_INVALIDO:${toPosixPath(filePath)}:${error.message}`);
  }
  try {
    return validateDistributionMap(map, { rootDir: findMapRoot(filePath), requireFiles: false });
  } catch (error) {
    throw new Error(`MAPA_DISTRIBUICAO_SEMANTICA_INVALIDA:${toPosixPath(filePath)}:${error.message}`);
  }
}

/** Executa findInstalledDistributionMap no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function findInstalledDistributionMap(rootDir) {
  const releasePath = path.join(rootDir, "release.json");
  if (fs.existsSync(releasePath)) {
    const release = JSON.parse(fs.readFileSync(releasePath, "utf8"));
    const declared = release.distributionMap && release.distributionMap.path;
    if (declared) {
      const target = path.join(rootDir, normalizeMapPath(declared));
      return readDistributionMap(target);
    }
  }
  const activePath = path.join(rootDir, ACTIVE_MAP_PATH);
  if (fs.existsSync(activePath)) {
    let active;
    try {
      active = JSON.parse(fs.readFileSync(activePath, "utf8"));
    } catch (error) {
      throw new Error(`MAPA_DISTRIBUICAO_ATIVO_JSON_INVALIDO:${toPosixPath(activePath)}:${error.message}`);
    }
    const target = path.join(rootDir, normalizeMapPath(active.path));
    return readDistributionMap(target);
  }
  return null;
}

/** Executa compareDistributionMaps no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function compareDistributionMaps(previousMap, currentMap, rootDir = "") {
  const previous = indexEntries(previousMap);
  const current = indexEntries(currentMap);
  const result = { added: [], conflicts: [], kept: [], moved: [], preserved: [], removed: [], updated: [] };

  for (const [entryPath, currentEntry] of current) {
    const prior = previous.get(entryPath);
    if (!prior) {
      const moved = [...previous.values()].find((entry) => entry.sha256 && currentEntry.sha256 && entry.sha256 === currentEntry.sha256 && entry.path !== currentEntry.path);
      if (moved) result.moved.push({ from: moved.path, to: currentEntry.path });
      else result.added.push(currentEntry.path);
      continue;
    }
    if (prior.sha256 && currentEntry.sha256 && prior.sha256 !== currentEntry.sha256) result.updated.push(currentEntry.path);
    else result.kept.push(currentEntry.path);
  }

  for (const [entryPath, prior] of previous) {
    if (current.has(entryPath)) continue;
    if (prior.removalPolicy === "preserve" || prior.userModifiable || prior.property === "local" || prior.property === "extension") {
      result.preserved.push(prior.path);
      continue;
    }
    if (rootDir && prior.sha256) {
      const localPath = path.join(rootDir, prior.path);
      if (fs.existsSync(localPath) && fs.statSync(localPath).isFile() && hashFile(localPath) !== prior.sha256) {
        result.conflicts.push({ path: prior.path, reason: "local-modified" });
        continue;
      }
    }
    result.removed.push(prior.path);
  }

  return result;
}

/** Executa indexEntries no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function indexEntries(map) {
  const result = new Map();
  if (!map || !Array.isArray(map.entries)) return result;
  for (const entry of map.entries) result.set(normalizeMapPath(entry.path), entry);
  return result;
}

/** Executa normalizeMapPath no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function normalizeMapPath(value) {
  const raw = String(value || "").trim().replace(/\\/gu, "/").replace(/^\.\//u, "");
  if (!raw || /^[A-Za-z]:\//u.test(raw) || path.posix.isAbsolute(raw) || raw === "." || raw === ".." || raw.startsWith("../") || raw.includes("/../") || raw.includes("//")) {
    throw new Error(`PATH_MAPA_DISTRIBUICAO_INSEGURO:${value}`);
  }
  return raw.endsWith("/") ? raw : raw;
}

/** Executa hashFile no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function hashFile(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

/** Executa findMapRoot no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function findMapRoot(filePath) {
  const normalized = toPosixPath(path.resolve(filePath));
  const marker = "/.ia.rules/distribution/";
  const index = normalized.lastIndexOf(marker);
  if (index === -1) return path.dirname(path.dirname(path.dirname(filePath)));
  return path.resolve(normalized.slice(0, index));
}

/** Executa toPosixPath no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function toPosixPath(value) {
  return String(value || "").replace(/\\/gu, "/");
}

module.exports = {
  RELEASE_METADATA,
  metadataHash,
  createReleaseMetadata,
  readReleaseMetadata,
  ACTIVE_MAP_PATH,
  DISTRIBUTION_MAP_FORMAT,
  DISTRIBUTION_MAP_SCHEMA,
  buildDistributionMap,
  compareDistributionMaps,
  distributionMapFileName,
  distributionMapRelativePath,
  findInstalledDistributionMap,
  normalizeMapPath,
  readDistributionMap,
  validateDistributionMap,
};
