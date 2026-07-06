const fs = require("fs")
const path = require("path")
const crypto = require("crypto")
const sanitizeFilename = require("sanitize-filename")
const { config } = require("./config")

const importsRoot = path.join(config.dataRoot, "imports")
const runsRoot = path.join(config.dataRoot, "runs")
const settingsPath = path.join(config.dataRoot, "settings.json")

for (const directory of [config.dataRoot, importsRoot, runsRoot]) {
  fs.mkdirSync(directory, { recursive: true })
}

function safeSegment(value, fallback = "item") {
  return sanitizeFilename(String(value || "")).trim() || fallback
}

const documentNamePattern = /\b(pm[ -]+provided\s+project\s+details|project\s+intake(?:\s+data)?\s+checklist|business\s+case|project\s+charter|charter|project\s+kick[ -]?off(?:\s+deck)?|kick[ -]?off(?:\s+deck)?|stakeholder\s+register|raid\s+log|project\s+status(?:\s+update)?|status\s+update|project\s+lifecycle\s+workflow|lifecycle\s+workflow|one\s+pager|template|source|document|final|draft|copy)\b/gi

function inferProjectName(files) {
  const candidates = files.map((file) => path.parse(file.name || file).name
    .replace(/^\s*\d{1,4}[. _-]+/, "")
    .replace(documentNamePattern, " ")
    .replace(/\b(?:v|version)\s*\d+(?:[._-]\d+)*\b/gi, " ")
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim())
    .filter((name) => name.length >= 3)
  if (!candidates.length) return ""
  const normalizedFirst = candidates[0].toLowerCase()
  const exactMatch = candidates.every((candidate) => candidate.toLowerCase() === normalizedFirst)
  if (exactMatch) return candidates[0]
  const tokenLists = candidates.map((candidate) => candidate.split(" "))
  const shared = tokenLists[0].filter((token) => tokenLists.every((tokens) => tokens.some((item) => item.toLowerCase() === token.toLowerCase())))
  return shared.length ? shared.join(" ") : candidates[0]
}

function resolveProjectName({ override, detected, suggested, files = [] }) {
  const detectedName = detected && detected !== "Not provided" ? String(detected).trim() : ""
  return String(override || "").trim() || detectedName || String(suggested || "").trim() || inferProjectName(files) || "Imported Project"
}

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"))
  } catch {
    return fallback
  }
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf8")
}

function getSettings() {
  return {
    projectName: config.defaults.projectName,
    deleteImportsAfterGeneration: config.defaults.deleteImportsAfterGeneration,
    autoPublish: config.defaults.autoPublish,
    ...readJson(settingsPath, {}),
  }
}

function saveSettings(nextSettings) {
  const current = getSettings()
  const saved = {
    projectName: typeof nextSettings.projectName === "string" ? nextSettings.projectName.trim() : current.projectName,
    deleteImportsAfterGeneration: typeof nextSettings.deleteImportsAfterGeneration === "boolean" ? nextSettings.deleteImportsAfterGeneration : current.deleteImportsAfterGeneration,
    autoPublish: typeof nextSettings.autoPublish === "boolean" ? nextSettings.autoPublish : current.autoPublish,
  }
  writeJson(settingsPath, saved)
  return saved
}

function createSnapshot(projectName, provider) {
  const id = crypto.randomUUID()
  const directory = path.join(importsRoot, id)
  fs.mkdirSync(directory, { recursive: true })
  const snapshot = { id, projectName: String(projectName || "").trim(), suggestedProjectName: "", provider, createdAt: new Date().toISOString(), files: [] }
  writeJson(path.join(directory, "snapshot.json"), snapshot)
  return { ...snapshot, directory }
}

function updateSnapshot(snapshot) {
  writeJson(path.join(importsRoot, snapshot.id, "snapshot.json"), snapshot)
  return snapshot
}

function getSnapshot(id) {
  const directory = path.resolve(importsRoot, safeSegment(id))
  if (!directory.startsWith(importsRoot)) return null
  const snapshot = readJson(path.join(directory, "snapshot.json"), null)
  return snapshot ? { ...snapshot, directory } : null
}

function listRuns() {
  const manifests = []
  for (const project of fs.readdirSync(runsRoot, { withFileTypes: true })) {
    if (!project.isDirectory()) continue
    const projectDirectory = path.join(runsRoot, project.name)
    for (const run of fs.readdirSync(projectDirectory, { withFileTypes: true })) {
      if (!run.isDirectory()) continue
      const manifest = readJson(path.join(projectDirectory, run.name, "manifest.json"), null)
      if (manifest) manifests.push(manifest)
    }
  }
  return manifests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

function nextRun(projectName) {
  const projectRuns = listRuns().filter((run) => run.projectName === projectName)
  const sequence = String(projectRuns.length + 1).padStart(3, "0")
  const now = new Date()
  const pad = (value) => String(value).padStart(2, "0")
  const milliseconds = String(now.getMilliseconds()).padStart(3, "0")
  const id = `v${sequence}_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}${milliseconds}`
  const directory = path.join(runsRoot, safeSegment(projectName, "New Project"), id)
  fs.mkdirSync(path.join(directory, "output"), { recursive: true })
  return { id, directory, outputDirectory: path.join(directory, "output") }
}

function saveRunManifest(runDirectory, manifest) {
  writeJson(path.join(runDirectory, "manifest.json"), manifest)
  return manifest
}

function resolveRun(runId) {
  const manifest = listRuns().find((run) => run.id === runId) || null
  if (!manifest) return null
  const directory = path.join(runsRoot, safeSegment(manifest.projectName, "New Project"), safeSegment(manifest.id))
  return { ...manifest, directory, outputDirectory: path.join(directory, "output") }
}

function removeSnapshot(id) {
  const snapshot = getSnapshot(id)
  if (snapshot) fs.rmSync(snapshot.directory, { recursive: true, force: true })
}

module.exports = {
  config,
  importsRoot,
  runsRoot,
  safeSegment,
  inferProjectName,
  resolveProjectName,
  readJson,
  writeJson,
  getSettings,
  saveSettings,
  createSnapshot,
  updateSnapshot,
  getSnapshot,
  listRuns,
  nextRun,
  saveRunManifest,
  resolveRun,
  removeSnapshot,
}
