const fs = require("fs")
const path = require("path")
const express = require("express")
const cors = require("cors")
const session = require("express-session")
const FileStore = require("session-file-store")(session)
const multer = require("multer")
const archiver = require("archiver")
const { config } = require("./config")
const storage = require("./storage")
const auth = require("./auth")
const { listFiles, importItem, publishRun, mimeByExtension } = require("./providers")
const { extractFile, extractSnapshot } = require("./extract")
const { analyzeEvidence, chatWithPackage, chatForIntake, extractProjectCharter } = require("./gemini")
const { generatePackage } = require("./generate")
const { normalizeCharter, validateProjectCharter, writeProjectCharter } = require("./project-charter")

const app = express()
if (config.isProduction) app.set("trust proxy", 1)
app.use(cors({ origin: config.frontendUrl, credentials: true }))
app.use(express.json({ limit: "2mb" }))
app.use(session({
  name: "pmo.sid",
  secret: config.sessionSecret,
  store: new FileStore({ path: path.join(config.dataRoot, "sessions"), retries: 1, ttl: 7 * 24 * 60 * 60 }),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: config.cookieSecure, maxAge: 7 * 24 * 60 * 60 * 1000 },
}))

const upload = multer({ dest: path.join(config.dataRoot, "uploads"), limits: { fileSize: 100 * 1024 * 1024, files: 30 } })
const realtimeClients = new Set()

function realtimeSnapshot() {
  return {
    settings: storage.getSettings(),
    connections: null,
    runs: storage.listRuns(),
    time: new Date().toISOString(),
  }
}

function sendRealtime(res, event, payload) {
  res.write(`event: ${event}\n`)
  res.write(`data: ${JSON.stringify(payload)}\n\n`)
}

function broadcastRealtime(event, payload = {}) {
  const message = { ...payload, time: new Date().toISOString() }
  for (const res of realtimeClients) sendRealtime(res, event, message)
}

function addUploadedFiles(snapshot, files) {
  for (const file of files || []) {
    const original = storage.safeSegment(file.originalname, "source-file")
    const parsed = path.parse(original)
    let destination = path.join(snapshot.directory, original)
    let sequence = 2
    while (fs.existsSync(destination)) destination = path.join(snapshot.directory, `${parsed.name} (${sequence++})${parsed.ext}`)
    fs.renameSync(file.path, destination)
    snapshot.files.push({ name: path.basename(destination), path: destination, size: file.size, importedAt: new Date().toISOString() })
  }
}

function appendManualEvidence(snapshot, content) {
  const text = String(content || "").trim()
  if (!text) return
  const name = "PM-provided project details.txt"
  const filePath = path.join(snapshot.directory, name)
  fs.appendFileSync(filePath, `${text}\n\n`, "utf8")
  const stat = fs.statSync(filePath)
  const existing = snapshot.files.find((file) => file.name === name)
  if (existing) {
    existing.size = stat.size
    existing.importedAt = new Date().toISOString()
  } else {
    snapshot.files.push({ name, path: filePath, size: stat.size, importedAt: new Date().toISOString() })
  }
}

app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString(), configuration: config.status }))
app.get("/api/settings", (req, res) => res.json({ settings: storage.getSettings(), connections: auth.connectionStatus(req) }))
app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream")
  res.setHeader("Cache-Control", "no-cache, no-transform")
  res.setHeader("Connection", "keep-alive")
  res.flushHeaders?.()
  realtimeClients.add(res)
  sendRealtime(res, "sync", { ...realtimeSnapshot(), connections: auth.connectionStatus(req) })
  const heartbeat = setInterval(() => sendRealtime(res, "heartbeat", { time: new Date().toISOString() }), 25000)
  req.on("close", () => {
    clearInterval(heartbeat)
    realtimeClients.delete(res)
  })
})
app.put("/api/settings", (req, res) => {
  const settings = storage.saveSettings(req.body || {})
  broadcastRealtime("settings", { settings })
  res.json({ settings, connections: auth.connectionStatus(req) })
})
app.get("/api/connections", (req, res) => res.json(auth.connectionStatus(req)))

app.get("/api/auth/microsoft/start", auth.microsoftStart)
app.get("/api/auth/microsoft/callback", auth.microsoftCallback)
app.get("/api/auth/google/start", auth.googleStart)
app.get("/api/auth/google/callback", auth.googleCallback)
app.post("/api/auth/:provider/disconnect", (req, res) => {
  if (!["microsoft", "google"].includes(req.params.provider)) return res.status(400).json({ error: "Unknown provider" })
  delete req.session[req.params.provider]
  const connections = auth.connectionStatus(req)
  broadcastRealtime("connections", { provider: req.params.provider })
  res.json(connections)
})

app.get("/api/files", async (req, res, next) => {
  try { res.json(await listFiles(req, req.query.provider, req.query.folder || "")) } catch (error) { next(error) }
})

app.post("/api/import", async (req, res, next) => {
  const { provider, items = [], projectName } = req.body || {}
  if (!["microsoft", "google"].includes(provider)) return res.status(400).json({ error: "Choose Microsoft 365 or Google Drive as the cloud source" })
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: "Select at least one source file" })
  const snapshot = storage.createSnapshot(projectName || storage.getSettings().projectName, provider)
  try {
    for (const item of items) {
      if (item.kind === "folder") continue
      const filePath = await importItem(req, provider, item, snapshot.directory)
      const stat = fs.statSync(filePath)
      snapshot.files.push({ name: path.basename(filePath), path: filePath, size: stat.size, providerId: item.id, importedAt: new Date().toISOString() })
    }
    if (!snapshot.files.length) throw Object.assign(new Error("No files were imported"), { status: 400 })
    snapshot.suggestedProjectName = storage.inferProjectName(snapshot.files)
    storage.updateSnapshot(snapshot)
    broadcastRealtime("import", { snapshotId: snapshot.id, projectName: snapshot.projectName, provider: snapshot.provider })
    res.status(201).json({ snapshot: { ...snapshot, directory: undefined } })
  } catch (error) {
    storage.removeSnapshot(snapshot.id)
    next(error)
  }
})

app.post("/api/import/upload", upload.array("files"), (req, res, next) => {
  const snapshot = storage.createSnapshot(req.body.projectName || storage.getSettings().projectName, "upload")
  try {
    addUploadedFiles(snapshot, req.files)
    appendManualEvidence(snapshot, req.body.details)
    if (!snapshot.files.length) throw Object.assign(new Error("Upload files or enter project details"), { status: 400 })
    snapshot.suggestedProjectName = storage.inferProjectName(snapshot.files)
    storage.updateSnapshot(snapshot)
    broadcastRealtime("import", { snapshotId: snapshot.id, projectName: snapshot.projectName, provider: snapshot.provider })
    res.status(201).json({ snapshot: { ...snapshot, directory: undefined } })
  } catch (error) { storage.removeSnapshot(snapshot.id); next(error) }
})

app.get("/api/imports/:snapshotId", (req, res) => {
  const snapshot = storage.getSnapshot(req.params.snapshotId)
  if (!snapshot) return res.status(404).json({ error: "Import snapshot not found" })
  res.json({ snapshot: { ...snapshot, directory: undefined, files: snapshot.files.map(({ path: filePath, ...file }) => file) } })
})

app.post("/api/generate", async (req, res, next) => {
  try {
    const snapshot = storage.getSnapshot(req.body.snapshotId)
    if (!snapshot) throw Object.assign(new Error("Import source files before generating"), { status: 404 })
    const projectNameOverride = String(req.body.projectName || storage.getSettings().projectName || snapshot.projectName || "").trim()
    const evidence = await extractSnapshot(snapshot)
    const data = await analyzeEvidence(evidence, projectNameOverride)
    const projectName = storage.resolveProjectName({ override: projectNameOverride, detected: data.project?.name, suggested: snapshot.suggestedProjectName, files: snapshot.files })
    data.project.name = projectName
    const run = storage.nextRun(projectName)
    const outputs = await generatePackage(run.outputDirectory, data)
    let manifest = {
      id: run.id, projectName, createdAt: new Date().toISOString(), sourceProvider: snapshot.provider,
      sourceFiles: snapshot.files.map((file) => ({ name: file.name, size: file.size })),
      outputs, status: "generated", published: [], ai: { provider: "Gemini", model: config.gemini.model },
    }
    storage.saveRunManifest(run.directory, manifest)
    const settings = storage.getSettings()
    if (settings.autoPublish && ["microsoft", "google"].includes(snapshot.provider)) {
      const publication = await publishRun(req, snapshot.provider, manifest, run.outputDirectory)
      manifest.published.push({ ...publication, publishedAt: new Date().toISOString() })
      storage.saveRunManifest(run.directory, manifest)
    }
    if (settings.deleteImportsAfterGeneration) storage.removeSnapshot(snapshot.id)
    broadcastRealtime("runs", { run: manifest })
    res.status(201).json({ run: manifest })
  } catch (error) { next(error) }
})

app.get("/api/runs", (req, res) => res.json({ runs: storage.listRuns() }))
app.get("/api/runs/:runId", (req, res) => {
  const run = storage.resolveRun(req.params.runId)
  if (!run) return res.status(404).json({ error: "Version not found" })
  const { directory, outputDirectory, ...manifest } = run
  res.json({ run: manifest })
})

function resolveOutput(req, res) {
  const run = storage.resolveRun(req.params.runId)
  if (!run) { res.status(404).json({ error: "Version not found" }); return null }
  const output = run.outputs.find((item) => item.name === req.params.fileName)
  if (!output) { res.status(404).json({ error: "Generated file not found" }); return null }
  const filePath = path.join(run.outputDirectory, output.name)
  if (!fs.existsSync(filePath)) { res.status(404).json({ error: "Generated file is missing on disk" }); return null }
  return { run, output, filePath }
}

app.get("/api/runs/:runId/files/:fileName/download", (req, res, next) => {
  const resolved = resolveOutput(req, res)
  if (!resolved) return
  res.attachment(resolved.output.name)
  const stream = fs.createReadStream(resolved.filePath)
  stream.on("error", next)
  stream.pipe(res)
})
app.get("/api/runs/:runId/files/:fileName/preview", async (req, res, next) => {
  try {
    const resolved = resolveOutput(req, res)
    if (!resolved) return
    const text = await extractFile(resolved.filePath)
    res.json({ name: resolved.output.name, text, downloadUrl: `/api/runs/${encodeURIComponent(resolved.run.id)}/files/${encodeURIComponent(resolved.output.name)}/download` })
  } catch (error) { next(error) }
})
app.get("/api/runs/:runId/download", (req, res) => {
  const run = storage.resolveRun(req.params.runId)
  if (!run) return res.status(404).json({ error: "Version not found" })
  res.attachment(`${storage.safeSegment(run.projectName, "Project")}_${run.id}.zip`)
  const archive = archiver("zip", { zlib: { level: 9 } })
  archive.on("error", (error) => res.destroy(error))
  archive.pipe(res)
  archive.directory(run.outputDirectory, false)
  archive.finalize()
})
app.post("/api/runs/:runId/publish", async (req, res, next) => {
  try {
    const run = storage.resolveRun(req.params.runId)
    if (!run) throw Object.assign(new Error("Version not found"), { status: 404 })
    const publication = await publishRun(req, req.body.provider, run, run.outputDirectory)
    const manifest = { ...run, directory: undefined, outputDirectory: undefined, published: [...(run.published || []), { ...publication, publishedAt: new Date().toISOString() }] }
    storage.saveRunManifest(run.directory, manifest)
    broadcastRealtime("runs", { run: manifest })
    res.json({ run: manifest })
  } catch (error) { next(error) }
})

app.post("/api/runs/:runId/chat", async (req, res, next) => {
  try {
    const run = storage.resolveRun(req.params.runId)
    if (!run) throw Object.assign(new Error("Version not found"), { status: 404 })
    const question = String(req.body.question || "").trim()
    if (!question) throw Object.assign(new Error("Enter a question about the generated package"), { status: 400 })
    if (question.length > 4000) throw Object.assign(new Error("Question must be 4,000 characters or fewer"), { status: 400 })
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-12).map((item) => ({
      role: item.role === "assistant" ? "assistant" : "user",
      content: String(item.content || "").slice(0, 4000),
    })).filter((item) => item.content) : []
    const evidence = await Promise.all(run.outputs.map(async (output) => ({
      name: output.name,
      text: (await extractFile(path.join(run.outputDirectory, output.name))).slice(0, 20000),
    })))
    const answer = await chatWithPackage({ run, evidence, question, history })
    res.json({ answer, runId: run.id, projectName: run.projectName })
  } catch (error) { next(error) }
})

app.post("/api/intake/chat", upload.array("files"), async (req, res, next) => {
  let snapshot
  try {
    const question = String(req.body.question || "").trim()
    if (!question && !(req.files || []).length) throw Object.assign(new Error("Enter project details or attach files"), { status: 400 })
    snapshot = req.body.snapshotId ? storage.getSnapshot(req.body.snapshotId) : storage.createSnapshot(req.body.projectName || storage.getSettings().projectName, "intake")
    if (!snapshot) throw Object.assign(new Error("Intake session not found; start a new intake"), { status: 404 })
    addUploadedFiles(snapshot, req.files)
    appendManualEvidence(snapshot, question)
    snapshot.suggestedProjectName = storage.inferProjectName(snapshot.files)
    storage.updateSnapshot(snapshot)
    const historyPayload = (() => { try { return JSON.parse(req.body.history || "[]") } catch { return [] } })()
    const history = Array.isArray(historyPayload) ? historyPayload.slice(-12).map((item) => ({ role: item.role === "assistant" ? "assistant" : "user", content: String(item.content || "").slice(0, 4000) })).filter((item) => item.content) : []
    const evidence = await extractSnapshot(snapshot)
    const answer = await chatForIntake({ evidence, question: question || "Review the attached files and identify the most important missing project detail.", history })
    res.json({ answer, snapshot: { ...snapshot, directory: undefined, files: snapshot.files.map(({ path: filePath, ...file }) => file) } })
  } catch (error) { next(error) }
})

app.post("/api/project-charter/extract", upload.array("files"), async (req, res, next) => {
  let snapshot
  try {
    const question = String(req.body.question || "").trim()
    if (!question && !(req.files || []).length) throw Object.assign(new Error("Enter Project Charter details or attach source files"), { status: 400 })
    snapshot = req.body.snapshotId ? storage.getSnapshot(req.body.snapshotId) : storage.createSnapshot(req.body.projectName || storage.getSettings().projectName, "charter-ai")
    if (!snapshot) throw Object.assign(new Error("Project Charter intake session not found; start a new conversation"), { status: 404 })
    addUploadedFiles(snapshot, req.files)
    appendManualEvidence(snapshot, question)
    snapshot.suggestedProjectName = storage.inferProjectName(snapshot.files)
    storage.updateSnapshot(snapshot)
    const parseJson = (value, fallback) => { try { return JSON.parse(value || "") } catch { return fallback } }
    const historyPayload = parseJson(req.body.history, [])
    const history = Array.isArray(historyPayload) ? historyPayload.slice(-12).map((item) => ({ role: item.role === "assistant" ? "assistant" : "user", content: String(item.content || "").slice(0, 4000) })).filter((item) => item.content) : []
    const currentData = normalizeCharter(parseJson(req.body.currentData, {}))
    const evidence = await extractSnapshot(snapshot)
    const result = await extractProjectCharter({ evidence, question, history, currentData })
    res.json({ ...result, snapshot: { ...snapshot, directory: undefined, files: snapshot.files.map(({ path: filePath, ...file }) => file) } })
  } catch (error) { next(error) }
})

app.post("/api/project-charter/generate", async (req, res, next) => {
  try {
    const data = normalizeCharter(req.body?.data || req.body)
    const issues = validateProjectCharter(data)
    if (issues.length) throw Object.assign(new Error("Complete the required Project Charter fields before generation"), { status: 422, issues })
    const projectName = data.projectBasics.projectName.trim()
    const run = storage.nextRun(projectName)
    const fileName = "102. Project Charter.docx"
    const filePath = path.join(run.outputDirectory, fileName)
    await writeProjectCharter(filePath, data)
    const stat = fs.statSync(filePath)
    const manifest = {
      id: run.id, projectName, createdAt: new Date().toISOString(), sourceProvider: req.body?.sourceMode === "ai" ? "AI Charter" : "Manual Charter",
      sourceFiles: [], outputs: [{ name: fileName, size: stat.size, createdAt: stat.mtime.toISOString() }], status: "generated", published: [],
      ai: req.body?.sourceMode === "ai" ? { provider: "Gemini", model: config.gemini.model } : { provider: "Structured manual data", model: "Not used" },
    }
    storage.saveRunManifest(run.directory, manifest)
    broadcastRealtime("runs", { run: manifest })
    res.status(201).json({ run: manifest, fileName, downloadUrl: `/api/runs/${encodeURIComponent(run.id)}/files/${encodeURIComponent(fileName)}/download` })
  } catch (error) {
    if (error.issues) return res.status(error.status || 422).json({ error: error.message, issues: error.issues })
    next(error)
  }
})

app.use("/api", (req, res) => res.status(404).json({ error: "API route not found" }))

if (fs.existsSync(config.frontendDist)) {
  app.use(express.static(config.frontendDist, { index: false, maxAge: config.isProduction ? "1h" : 0 }))
  app.use((req, res, next) => {
    if (req.method !== "GET") return next()
    res.sendFile(path.join(config.frontendDist, "index.html"))
  })
}

app.use((error, req, res, next) => {
  console.error(error)
  if (res.headersSent) return next(error)
  res.status(error.status || 500).json({ error: error.message || "Unexpected server error" })
})

app.listen(config.port, config.host, () => {
  console.log(`PMO web app listening on http://${config.host}:${config.port}`)
})
