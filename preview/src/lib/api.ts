import type { ProjectCharterData, ValidationIssue } from "@/lib/project-charter"

export type Provider = "device" | "microsoft" | "google"

export type FileItem = {
  id: string
  name: string
  kind: "file" | "folder"
  size: number | null
  modified: string
  mimeType: string
  webUrl?: string
  parentId?: string
}

export type Settings = {
  projectName: string
  deleteImportsAfterGeneration: boolean
  autoPublish: boolean
}

export type Connection = {
  configured: boolean
  connected?: boolean
  profile?: { id: string; name: string; email: string } | null
  model?: string
}

export type Connections = {
  gemini: Connection
  microsoft: Connection
  google: Connection
}

export type Snapshot = {
  id: string
  projectName: string
  suggestedProjectName: string
  provider: Provider | "upload" | "intake"
  createdAt: string
  files: { name: string; size: number; importedAt: string }[]
}

export type OutputFile = { name: string; size: number; createdAt: string }

export type Run = {
  id: string
  projectName: string
  createdAt: string
  sourceProvider: string
  sourceFiles: { name: string; size: number }[]
  outputs: OutputFile[]
  status: string
  published: { provider: string; folderId: string; publishedAt: string }[]
  ai: { provider: string; model: string }
}

export type RealtimePayload = {
  settings?: Settings
  connections?: Connections | null
  runs?: Run[]
  run?: Run
  snapshotId?: string
  projectName?: string
  provider?: string
  time?: string
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: "include", ...init, headers: { ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(init?.headers || {}) } })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`)
  return payload as T
}

export const api = {
  settings: () => request<{ settings: Settings; connections: Connections }>("/api/settings"),
  saveSettings: (settings: Settings) => request<{ settings: Settings; connections: Connections }>("/api/settings", { method: "PUT", body: JSON.stringify(settings) }),
  disconnect: (provider: "microsoft" | "google") => request<Connections>(`/api/auth/${provider}/disconnect`, { method: "POST" }),
  files: (provider: Exclude<Provider, "device">, folder = "") => request<{ provider: Provider; folder?: string; folderId?: string; items: FileItem[] }>(`/api/files?provider=${provider}&folder=${encodeURIComponent(folder)}`),
  import: (provider: Exclude<Provider, "device">, items: FileItem[], projectName: string) => request<{ snapshot: Snapshot }>("/api/import", { method: "POST", body: JSON.stringify({ provider, items, projectName }) }),
  upload: (files: FileList | File[] | null, projectName: string, details = "") => {
    const body = new FormData()
    if (files) Array.from(files).forEach((file) => body.append("files", file))
    body.append("projectName", projectName)
    body.append("details", details)
    return request<{ snapshot: Snapshot }>("/api/import/upload", { method: "POST", body })
  },
  generate: (snapshotId: string, projectName: string) => request<{ run: Run }>("/api/generate", { method: "POST", body: JSON.stringify({ snapshotId, projectName }) }),
  runs: () => request<{ runs: Run[] }>("/api/runs"),
  publish: (runId: string, provider: "microsoft" | "google") => request<{ run: Run }>(`/api/runs/${encodeURIComponent(runId)}/publish`, { method: "POST", body: JSON.stringify({ provider }) }),
  chat: (runId: string, question: string, history: { role: "user" | "assistant"; content: string }[]) => request<{ answer: string; runId: string; projectName: string }>(`/api/runs/${encodeURIComponent(runId)}/chat`, { method: "POST", body: JSON.stringify({ question, history }) }),
  intakeChat: (question: string, history: { role: "user" | "assistant"; content: string }[], files: File[], snapshotId: string, projectName: string) => {
    const body = new FormData()
    files.forEach((file) => body.append("files", file))
    body.append("question", question)
    body.append("history", JSON.stringify(history))
    body.append("snapshotId", snapshotId)
    body.append("projectName", projectName)
    return request<{ answer: string; snapshot: Snapshot }>("/api/intake/chat", { method: "POST", body })
  },
  extractProjectCharter: (question: string, history: { role: "user" | "assistant"; content: string }[], files: File[], snapshotId: string, projectName: string, currentData: ProjectCharterData) => {
    const body = new FormData()
    files.forEach((file) => body.append("files", file))
    body.append("question", question)
    body.append("history", JSON.stringify(history))
    body.append("snapshotId", snapshotId)
    body.append("projectName", projectName)
    body.append("currentData", JSON.stringify(currentData))
    return request<{ answer: string; data: ProjectCharterData; missingFields: ValidationIssue[]; ready: boolean; snapshot: Snapshot }>("/api/project-charter/extract", { method: "POST", body })
  },
  generateProjectCharter: (data: ProjectCharterData, sourceMode: "manual" | "ai" = "manual") => request<{ run: Run; fileName: string; downloadUrl: string }>("/api/project-charter/generate", { method: "POST", body: JSON.stringify({ data, sourceMode }) }),
  preview: (runId: string, fileName: string) => request<{ name: string; text: string; downloadUrl: string }>(`/api/runs/${encodeURIComponent(runId)}/files/${encodeURIComponent(fileName)}/preview`),
  realtime: (handlers: {
    onSync?: (payload: RealtimePayload) => void
    onRuns?: (payload: RealtimePayload) => void
    onSettings?: (payload: RealtimePayload) => void
    onConnections?: (payload: RealtimePayload) => void
    onImport?: (payload: RealtimePayload) => void
    onError?: () => void
  }) => {
    const events = new EventSource("/api/events", { withCredentials: true })
    const parse = (event: MessageEvent<string>) => JSON.parse(event.data || "{}") as RealtimePayload
    events.addEventListener("sync", (event) => handlers.onSync?.(parse(event as MessageEvent<string>)))
    events.addEventListener("runs", (event) => handlers.onRuns?.(parse(event as MessageEvent<string>)))
    events.addEventListener("settings", (event) => handlers.onSettings?.(parse(event as MessageEvent<string>)))
    events.addEventListener("connections", (event) => handlers.onConnections?.(parse(event as MessageEvent<string>)))
    events.addEventListener("import", (event) => handlers.onImport?.(parse(event as MessageEvent<string>)))
    events.onerror = () => handlers.onError?.()
    return () => events.close()
  },
}

export function fileDownloadUrl(runId: string, fileName: string) {
  return `/api/runs/${encodeURIComponent(runId)}/files/${encodeURIComponent(fileName)}/download`
}

export function packageDownloadUrl(runId: string) {
  return `/api/runs/${encodeURIComponent(runId)}/download`
}
