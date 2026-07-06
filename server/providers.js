const fs = require("fs")
const path = require("path")
const { config } = require("./config")
const { safeSegment } = require("./storage")
const { ensureMicrosoft, ensureGoogle } = require("./auth")

const mimeByExtension = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".docm": "application/vnd.ms-word.document.macroenabled.12",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".xlsm": "application/vnd.ms-excel.sheet.macroenabled.12",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".pptm": "application/vnd.ms-powerpoint.presentation.macroenabled.12",
  ".vsdx": "application/vnd.ms-visio.drawing",
  ".vsdm": "application/vnd.ms-visio.drawing.macroenabled.12",
  ".odt": "application/vnd.oasis.opendocument.text",
  ".ods": "application/vnd.oasis.opendocument.spreadsheet",
  ".odp": "application/vnd.oasis.opendocument.presentation",
  ".pdf": "application/pdf",
  ".csv": "text/csv",
  ".tsv": "text/tab-separated-values",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".json": "application/json",
  ".xml": "application/xml",
  ".html": "text/html",
  ".htm": "text/html",
  ".yaml": "application/yaml",
  ".yml": "application/yaml",
  ".rtf": "application/rtf",
  ".eml": "message/rfc822",
  ".ics": "text/calendar",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
}

async function graphJson(url, token) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || "Microsoft Graph request failed"), { status: response.status })
  return payload
}

function microsoftDriveRoot() {
  if (config.microsoft.driveId) return `https://graph.microsoft.com/v1.0/drives/${encodeURIComponent(config.microsoft.driveId)}`
  if (config.microsoft.siteId) return `https://graph.microsoft.com/v1.0/sites/${encodeURIComponent(config.microsoft.siteId)}/drive`
  return "https://graph.microsoft.com/v1.0/me/drive"
}

async function listMicrosoft(req, folderId = "root") {
  const token = await ensureMicrosoft(req)
  const root = microsoftDriveRoot()
  const endpoint = folderId === "root" ? `${root}/root/children` : `${root}/items/${encodeURIComponent(folderId)}/children`
  const payload = await graphJson(`${endpoint}?$select=id,name,size,lastModifiedDateTime,folder,file,webUrl,parentReference&$top=200`, token)
  return {
    provider: "microsoft",
    folderId,
    items: (payload.value || []).map((item) => ({
      id: item.id,
      name: item.name,
      kind: item.folder ? "folder" : "file",
      size: item.folder ? null : item.size,
      modified: item.lastModifiedDateTime,
      mimeType: item.folder ? "folder" : item.file?.mimeType || "application/octet-stream",
      webUrl: item.webUrl,
      parentId: item.parentReference?.id,
    })),
  }
}

async function googleJson(url, token, options = {}) {
  const response = await fetch(url, { ...options, headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) } })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || "Google Drive request failed"), { status: response.status })
  return payload
}

async function listGoogle(req, folderId = config.google.rootFolderId) {
  const token = await ensureGoogle(req)
  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`)
  const fields = encodeURIComponent("files(id,name,mimeType,size,modifiedTime,webViewLink,parents)")
  const payload = await googleJson(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&pageSize=200&orderBy=folder,name`, token)
  return {
    provider: "google",
    folderId,
    items: (payload.files || []).map((item) => ({
      id: item.id,
      name: item.name,
      kind: item.mimeType === "application/vnd.google-apps.folder" ? "folder" : "file",
      size: item.size ? Number(item.size) : null,
      modified: item.modifiedTime,
      mimeType: item.mimeType,
      webUrl: item.webViewLink,
      parentId: item.parents?.[0],
    })),
  }
}

async function listFiles(req, provider, folder = "") {
  if (provider === "microsoft") return listMicrosoft(req, folder || "root")
  if (provider === "google") return listGoogle(req, folder || config.google.rootFolderId)
  throw Object.assign(new Error("Unknown file provider"), { status: 400 })
}

async function downloadMicrosoft(req, item, destination) {
  const token = await ensureMicrosoft(req)
  const response = await fetch(`${microsoftDriveRoot()}/items/${encodeURIComponent(item.id)}/content`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw Object.assign(new Error(`Could not download ${item.name} from Microsoft`), { status: response.status })
  fs.writeFileSync(destination, Buffer.from(await response.arrayBuffer()))
}

async function downloadGoogle(req, item, destination) {
  const token = await ensureGoogle(req)
  const nativeExports = {
    "application/vnd.google-apps.document": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
    "application/vnd.google-apps.spreadsheet": ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"],
    "application/vnd.google-apps.presentation": ["application/vnd.openxmlformats-officedocument.presentationml.presentation", ".pptx"],
  }
  const exportType = nativeExports[item.mimeType]
  const url = exportType
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(item.id)}/export?mimeType=${encodeURIComponent(exportType[0])}`
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(item.id)}?alt=media`
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw Object.assign(new Error(`Could not download ${item.name} from Google Drive`), { status: response.status })
  const finalDestination = exportType && !path.extname(destination) ? `${destination}${exportType[1]}` : destination
  fs.writeFileSync(finalDestination, Buffer.from(await response.arrayBuffer()))
  return finalDestination
}

async function importItem(req, provider, item, destinationDirectory) {
  const name = safeSegment(item.name, "source-file")
  const destination = path.join(destinationDirectory, name)
  if (provider === "microsoft") {
    await downloadMicrosoft(req, item, destination)
    return destination
  }
  if (provider === "google") return downloadGoogle(req, item, destination)
  throw Object.assign(new Error("Unknown file provider"), { status: 400 })
}

async function microsoftCreateFolder(token, parentId, name) {
  const root = microsoftDriveRoot()
  const endpoint = parentId === "root" ? `${root}/root/children` : `${root}/items/${encodeURIComponent(parentId)}/children`
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name, folder: {}, "@microsoft.graph.conflictBehavior": "rename" }),
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || `Could not create Microsoft folder ${name}`), { status: response.status })
  return payload.id
}

async function microsoftFindChild(token, parentId, name) {
  const root = microsoftDriveRoot()
  const endpoint = parentId === "root" ? `${root}/root/children` : `${root}/items/${encodeURIComponent(parentId)}/children`
  const payload = await graphJson(`${endpoint}?$select=id,name,folder&$top=200`, token)
  return (payload.value || []).find((item) => item.folder && item.name.toLowerCase() === name.toLowerCase())?.id || null
}

async function microsoftEnsureFolder(token, parentId, name) {
  return await microsoftFindChild(token, parentId, name) || microsoftCreateFolder(token, parentId, name)
}

async function publishMicrosoft(req, manifest, outputDirectory) {
  const token = await ensureMicrosoft(req)
  const projectFolder = await microsoftEnsureFolder(token, "root", safeSegment(manifest.projectName, "Project"))
  const versionFolder = await microsoftEnsureFolder(token, projectFolder, manifest.id)
  for (const output of manifest.outputs) {
    const response = await fetch(`${microsoftDriveRoot()}/items/${encodeURIComponent(versionFolder)}:/${encodeURIComponent(output.name)}:/content`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": mimeByExtension[path.extname(output.name).toLowerCase()] || "application/octet-stream" },
      body: fs.readFileSync(path.join(outputDirectory, output.name)),
    })
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      throw Object.assign(new Error(payload.error?.message || `Could not upload ${output.name} to Microsoft`), { status: response.status })
    }
  }
  return { provider: "microsoft", folderId: versionFolder }
}

async function googleCreateFolder(token, parentId, name) {
  const payload = await googleJson("https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", parents: [parentId] }),
  })
  return payload.id
}

async function googleEnsureFolder(token, parentId, name) {
  const escaped = name.replace(/'/g, "\\'")
  const query = encodeURIComponent(`'${parentId}' in parents and name = '${escaped}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`)
  const fields = encodeURIComponent("files(id,name)")
  const existing = await googleJson(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&pageSize=1`, token)
  return existing.files?.[0]?.id || googleCreateFolder(token, parentId, name)
}

async function googleUpload(token, folderId, filePath, name) {
  const boundary = `pmo-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const metadata = Buffer.from(JSON.stringify({ name, parents: [folderId] }))
  const content = fs.readFileSync(filePath)
  const mimeType = mimeByExtension[path.extname(name).toLowerCase()] || "application/octet-stream"
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`), metadata,
    Buffer.from(`\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`), content,
    Buffer.from(`\r\n--${boundary}--`),
  ])
  const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || `Could not upload ${name} to Google Drive`), { status: response.status })
  return payload
}

async function publishRun(req, provider, manifest, outputDirectory) {
  if (provider === "microsoft") return publishMicrosoft(req, manifest, outputDirectory)
  if (provider === "google") {
    const token = await ensureGoogle(req)
    const projectFolder = await googleEnsureFolder(token, config.google.rootFolderId, safeSegment(manifest.projectName, "Project"))
    const versionFolder = await googleEnsureFolder(token, projectFolder, manifest.id)
    for (const output of manifest.outputs) await googleUpload(token, versionFolder, path.join(outputDirectory, output.name), output.name)
    return { provider: "google", folderId: versionFolder }
  }
  throw Object.assign(new Error("Publishing is available for Microsoft and Google connections"), { status: 400 })
}

module.exports = { listFiles, importItem, publishRun, mimeByExtension, microsoftDriveRoot }
