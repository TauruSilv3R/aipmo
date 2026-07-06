import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Icon } from "@fluentui/react/lib/Icon"
import { initializeIcons } from "@fluentui/react/lib/Icons"
import { getFileTypeIconProps, initializeFileTypeIcons } from "@fluentui/react-file-type-icons"
import {
  ArchiveIcon,
  ArrowLeftIcon,
  BellIcon,
  ChevronDownIcon,
  CheckCircle2Icon,
  CheckSquareIcon,
  CloudIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  LayoutTemplateIcon,
  LoaderCircleIcon,
  LogOutIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  Settings2Icon,
  ShieldCheckIcon,
  Trash2Icon,
  UploadIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { DocumentPreview } from "@/components/document-preview"
import { ProjectCharterForm, ProjectCharterReviewDocument, userTemplatesKey, type ManualFormProgress, type SectionId } from "@/components/project-charter-form"
import { Badge } from "@/components/ui/badge"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { AgentPlan, type AgentPlanStatus, type AgentPlanTask } from "@/components/ui/agent-plan"
import { MultimodalAIChatInput, type ChatAttachment, type ChatMessage } from "@/components/ui/multimodal-ai-chat-input"
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { api, fileDownloadUrl, type Connections, type Run, type Settings } from "@/lib/api"
import { loadProjectCharterDraft, projectCharterDraftKey, validateProjectCharter, type ProjectCharterData, type ValidationIssue } from "@/lib/project-charter"
import { cn } from "@/lib/utils"

initializeIcons()
initializeFileTypeIcons()

const defaultConnections: Connections = {
  gemini: { configured: false, connected: false, profile: null },
  microsoft: { configured: false, connected: false, profile: null },
  google: { configured: false, connected: false, profile: null },
}

const defaultSettings: Settings = {
  projectName: "",
  deleteImportsAfterGeneration: false,
  autoPublish: false,
}

function useOutsideDismiss<T extends HTMLElement>(open: boolean, onDismiss: () => void) {
  const ref = useRef<T | null>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Node && ref.current && !ref.current.contains(target)) {
        onDismiss()
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onDismiss()
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, onDismiss])

  return ref
}

type WorkspaceTab = "ai" | "manual"
type CreateProjectFormValues = {
  projectId: string
  projectName: string
  projectType: string
  projectDescription: string
  businessUnit: string
  sponsor: string
  projectManager: string
  businessAnalyst: string
  startDate: string
  deadline: string
  priority: string
  complexity: string
  methodology: string
  governanceCadence: string
  riskLevel: string
  budgetEstimate: string
  budgetSource: string
  highLevelScope: string
  successCriteria: string
  assumptions: string
  constraints: string
  invitePeople: string
  sourceFiles: File[]
  aiExtraction: boolean
  requireSponsorApproval: boolean
  autoPublish: boolean
  allowCollaboratorEdits: boolean
  notifyCollaborators: boolean
}
type ProjectSourceFile = { name: string; size: number; uploadedAt: string }
type DisplaySourceFile = ProjectSourceFile & { reference?: boolean }
type SavedUserTemplate = {
  id: string
  name: string
  baseTemplate: string
  updatedAt: string
  data?: ProjectCharterData
  customDraft?: unknown
}
type TemplateLibraryRow = {
  id: string
  name: string
  description: string
  format: string
  sections: string
  source: string
  updatedAt: string
  template: TemplateDocument
  saved?: SavedUserTemplate
}

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })
const openCharterChecklistEvent = "pmo-open-project-charter-checklist"
const openCharterSectionBuilderEvent = "pmo-open-project-charter-section-builder"
const archivedProjectIdsKey = "pmo-archived-project-ids"
const deletedProjectIdsKey = "pmo-deleted-project-ids"
const generatedDocuments = [
  { fileName: "000. Project Lifecycle Workflow.vsdx", label: "Project Lifecycle Workflow" },
  { fileName: "100. Project Intake Data Checklist.docx", label: "Project Intake Data Checklist" },
  { fileName: "101. Business Case.xlsx", label: "Business Case" },
  { fileName: "102. Project Charter Template.docx", label: "Project Charter" },
  { fileName: "103. 2025 CI PMO Project Kick-Off Deck.pptx", label: "Project Kick-Off Deck" },
  { fileName: "104. Stakeholder Register Template.xlsx", label: "Stakeholder Register" },
  { fileName: "106. RAID Log Template.xlsx", label: "RAID Log" },
  { fileName: "109. CI-PMO One Pager Project Status Update.pptx", label: "One Pager Project Status Update" },
] as const
type TemplateDocument = { fileName: string; label: string }
const referenceSourceFiles: DisplaySourceFile[] = [
  { name: "000. Project Lifecycle Workflow.vsdx", size: 142000, uploadedAt: "2026-01-15T08:55:00.000Z", reference: true },
  { name: "100. Project Intake Data Checklist.docx", size: 182000, uploadedAt: "2026-01-15T09:00:00.000Z", reference: true },
  { name: "101. Business Case.xlsx", size: 246000, uploadedAt: "2026-01-15T09:05:00.000Z", reference: true },
  { name: "102. Project Charter Template.docx", size: 214000, uploadedAt: "2026-01-15T09:10:00.000Z", reference: true },
  { name: "103. 2025 CI PMO Project Kick-Off Deck.pptx", size: 392000, uploadedAt: "2026-01-15T09:12:00.000Z", reference: true },
  { name: "106. RAID Log Template.xlsx", size: 168000, uploadedAt: "2026-01-15T09:15:00.000Z", reference: true },
]

function OfficeFileIcon({ fileName }: { fileName: string }) {
  const extension = fileName.split(".").pop()?.toLowerCase() || ""
  return (
    <Icon
      {...getFileTypeIconProps({ extension, size: 32, imageFileType: "svg" })}
      className="size-9 shrink-0"
      aria-label={`Microsoft 365 ${extension || "file"} icon`}
    />
  )
}

function MicrosoftFolderIcon({ open = false, className }: { open?: boolean; className?: string }) {
  return (
    <Icon
      iconName={open ? "FabricOpenFolderHorizontal" : "FabricFolderFill"}
      className={className}
      aria-hidden="true"
    />
  )
}

function MicrosoftOpenFolderIcon({ className }: { className?: string }) {
  return <MicrosoftFolderIcon open className={className} />
}

function progressTone(value: number) {
  if (value >= 80) return "text-[var(--brand-green-4)]"
  if (value >= 50) return "text-[var(--brand-blue-3)]"
  if (value >= 20) return "text-amber-600"
  return "text-muted-foreground"
}

function clampProgress(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function CircularProgress({ value, label = "Progress", size = "md" }: { value: number; label?: string; size?: "sm" | "md" }) {
  const normalized = clampProgress(value)
  const radius = 18
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (normalized / 100) * circumference
  const dimension = size === "sm" ? "size-12" : "size-14"
  const textSize = size === "sm" ? "text-[10px]" : "text-xs"

  return (
    <div className={cn("relative inline-flex shrink-0 items-center justify-center", dimension)} aria-label={`${label}: ${normalized}%`}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={radius} fill="none" stroke="currentColor" strokeWidth="4" className="text-muted/80" />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-[stroke-dashoffset]", progressTone(normalized))}
        />
      </svg>
      <span className={cn("relative font-semibold tabular-nums", textSize)}>{normalized}%</span>
    </div>
  )
}

function readUserTemplates() {
  try {
    return JSON.parse(window.localStorage.getItem(userTemplatesKey) || "[]") as SavedUserTemplate[]
  } catch {
    return []
  }
}

function keySegment(value: string, fallback = "item") {
  return (value || fallback).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || fallback
}

function readStringSet(key: string) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]")
    return new Set(Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [])
  } catch {
    return new Set<string>()
  }
}

function writeStringSet(key: string, values: Set<string>) {
  window.localStorage.setItem(key, JSON.stringify(Array.from(values)))
}

function workspaceDraftKey(projectName: string, template: TemplateDocument | SavedUserTemplate | string) {
  const templateName = typeof template === "string" ? template : "fileName" in template ? template.fileName : template.id
  return `${projectCharterDraftKey}:${keySegment(projectName, "new-project")}:${keySegment(templateName, "project-charter")}`
}

function workspaceAiDraftKey(draftKey: string) {
  return `${draftKey}:ai`
}

function templateProgress(projectName: string, template: TemplateDocument, sourceFiles: ProjectSourceFile[]) {
  const draftKey = workspaceDraftKey(projectName, template)
  const draft = loadProjectCharterDraft(draftKey)
  const hasDraft = hasUsefulValue(draft)
  const sourceFile = sourceFiles.find((file) => file.name.toLowerCase() === template.fileName.toLowerCase())

  if (hasDraft) {
    const issues = validateProjectCharter(draft)
    const issueSections = new Set(issues.map((issue) => issue.section))
    const completedSections = Math.max(0, 9 - issueSections.size)
    const completion = clampProgress((completedSections / 9) * 100)
    return Math.max(sourceFile ? 35 : 15, completion)
  }

  if (sourceFile) return 40
  return 0
}

function projectProgress(project: Pick<ProjectRow, "name" | "status" | "documents" | "sourceFiles" | "progress">) {
  if ("progress" in project && typeof project.progress === "number") return clampProgress(project.progress)
  if (project.status === "Completed") return 100
  const templateAverage = generatedDocuments.reduce((total, template) => total + templateProgress(project.name, template, project.sourceFiles), 0) / generatedDocuments.length
  const documentSignal = (project.documents / generatedDocuments.length) * 20
  return clampProgress(Math.max(templateAverage, documentSignal))
}

function readScopedProjectDrafts(settings: Settings) {
  const drafts: ProjectRow[] = []
  const seen = new Set<string>()
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index) || ""
    if (!key.startsWith(`${projectCharterDraftKey}:`) || key.endsWith(":custom-sections") || key.endsWith(":ai")) continue
    const draft = loadProjectCharterDraft(key)
    const name = draft.projectBasics.projectName.trim() || settings.projectName.trim()
    if (!name || !hasUsefulValue(draft) || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    drafts.push({
      id: `draft:${key}`,
      name,
      source: "Project/template draft",
      status: "In progress",
      updatedAt: new Date().toISOString(),
      documents: generatedDocuments.length,
      collaborators: projectCollaborators(name, "Project/template draft"),
      sourceFiles: [],
    })
  }
  return drafts
}

function documentTitle(fileName: string) {
  return generatedDocuments.find((document) => document.fileName === fileName)?.label || cleanDocumentName(fileName)
}

function cleanDocumentName(fileName: string) {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/^\d+\.\s*/, "")
    .replace(/\bTemplate\b/gi, "")
    .replace(/^2025\s+CI\s+PMO\s+/i, "")
    .replace(/\s+/g, " ")
    .trim()
}

const defaultCreateProjectForm: CreateProjectFormValues = {
  projectId: "",
  projectName: "",
  projectType: "Transformation",
  projectDescription: "",
  businessUnit: "",
  sponsor: "",
  projectManager: "Project Manager",
  businessAnalyst: "",
  startDate: "",
  deadline: "",
  priority: "Medium",
  complexity: "Medium",
  methodology: "Hybrid",
  governanceCadence: "Weekly",
  riskLevel: "Medium",
  budgetEstimate: "",
  budgetSource: "",
  highLevelScope: "",
  successCriteria: "",
  assumptions: "",
  constraints: "",
  invitePeople: "",
  sourceFiles: [],
  aiExtraction: true,
  requireSponsorApproval: true,
  autoPublish: false,
  allowCollaboratorEdits: true,
  notifyCollaborators: true,
}

function splitIntakeList(value: string) {
  return value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean)
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0] || "PM").slice(0, 2)).toUpperCase()
}

function projectCollaborators(name: string, source: string) {
  const seed = [name, source].join(" ")
  if (/draft/i.test(source)) return ["Project Manager", "Sponsor", "Business Analyst"]
  if (/skill/i.test(seed)) return ["Preet", "Priya Menon", "Asha Rao", "Nina Patel"]
  return ["Preet", "Sponsor", "Reviewer"]
}

function projectOwner(project: Pick<ProjectRow, "collaborators" | "source">) {
  return project.collaborators[0] || (project.source.includes("draft") ? "Project Manager" : "Preet")
}

function CollaboratorStack({ names }: { names: string[] }) {
  return (
    <AvatarGroup className="justify-end">
      {names.slice(0, 4).map((name) => (
        <Avatar key={name} title={name}>
          <AvatarFallback className="font-semibold text-primary">{initials(name)}</AvatarFallback>
        </Avatar>
      ))}
      {names.length > 4 ? <AvatarGroupCount>+{names.length - 4}</AvatarGroupCount> : null}
    </AvatarGroup>
  )
}

function CreateProjectPage({ onCreate, onCancel }: {
  onCreate: (values: CreateProjectFormValues) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState<CreateProjectFormValues>(defaultCreateProjectForm)
  const [dragActive, setDragActive] = useState(false)
  const update = <K extends keyof CreateProjectFormValues>(key: K, value: CreateProjectFormValues[K]) => setForm((current) => ({ ...current, [key]: value }))

  function addFiles(files: FileList | File[]) {
    const incoming = Array.from(files)
    setForm((current) => {
      const unique = [...current.sourceFiles]
      incoming.forEach((file) => {
        if (!unique.some((existing) => existing.name === file.name && existing.size === file.size)) unique.push(file)
      })
      return { ...current, sourceFiles: unique }
    })
  }

  function removeFile(index: number) {
    update("sourceFiles", form.sourceFiles.filter((_, fileIndex) => fileIndex !== index))
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.projectName.trim()) {
      toast.error("Project name is required")
      return
    }
    onCreate(form)
    setForm(defaultCreateProjectForm)
  }

  return (
    <div data-create-project-view className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">Create project</h2>
        <p className="text-sm text-muted-foreground">Set up the PMO workspace, collaborators, source files, and automation controls.</p>
      </div>
      <form id="create-project-form" onSubmit={submit} className="flex flex-col gap-4">
        <section className="rounded-lg border bg-background p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="new-project-id">Project ID</FieldLabel>
              <Input id="new-project-id" value={form.projectId} onChange={(event) => update("projectId", event.target.value)} placeholder="PMO-2026-014" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-type">Project type</FieldLabel>
              <Select value={form.projectType} onValueChange={(value) => update("projectType", value)}>
                <SelectTrigger id="new-project-type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Transformation">Transformation</SelectItem>
                    <SelectItem value="Technology">Technology</SelectItem>
                    <SelectItem value="Compliance">Compliance</SelectItem>
                    <SelectItem value="Process improvement">Process improvement</SelectItem>
                    <SelectItem value="Product launch">Product launch</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="new-project-name">Project name</FieldLabel>
              <Input id="new-project-name" value={form.projectName} onChange={(event) => update("projectName", event.target.value)} placeholder="Enter project name" required />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="new-project-description">Project description</FieldLabel>
              <Textarea id="new-project-description" value={form.projectDescription} onChange={(event) => update("projectDescription", event.target.value)} placeholder="Describe the PMO intake, goals, and business context" rows={4} />
            </Field>
          </div>
        </section>

        <section className="rounded-lg border bg-background">
          <div className="border-b px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium"><FileTextIcon data-icon="inline-start" />Project intake details</p>
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="new-project-business-unit">Business unit</FieldLabel>
              <Input id="new-project-business-unit" value={form.businessUnit} onChange={(event) => update("businessUnit", event.target.value)} placeholder="Operations, Finance, IT" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-sponsor">Executive sponsor</FieldLabel>
              <Input id="new-project-sponsor" value={form.sponsor} onChange={(event) => update("sponsor", event.target.value)} placeholder="Sponsor name" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-manager">Project manager</FieldLabel>
              <Input id="new-project-manager" value={form.projectManager} onChange={(event) => update("projectManager", event.target.value)} placeholder="Project manager" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-ba">Business analyst</FieldLabel>
              <Input id="new-project-ba" value={form.businessAnalyst} onChange={(event) => update("businessAnalyst", event.target.value)} placeholder="Business analyst" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-start-date">Start date</FieldLabel>
              <Input id="new-project-start-date" type="date" value={form.startDate} onChange={(event) => update("startDate", event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-deadline">Deadline</FieldLabel>
              <Input id="new-project-deadline" type="date" value={form.deadline} onChange={(event) => update("deadline", event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-priority">Priority</FieldLabel>
              <Select value={form.priority} onValueChange={(value) => update("priority", value)}>
                <SelectTrigger id="new-project-priority"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Critical">Critical</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-complexity">Complexity</FieldLabel>
              <Select value={form.complexity} onValueChange={(value) => update("complexity", value)}>
                <SelectTrigger id="new-project-complexity"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Enterprise">Enterprise</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-risk-level">Risk level</FieldLabel>
              <Select value={form.riskLevel} onValueChange={(value) => update("riskLevel", value)}>
                <SelectTrigger id="new-project-risk-level"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-methodology">Delivery method</FieldLabel>
              <Select value={form.methodology} onValueChange={(value) => update("methodology", value)}>
                <SelectTrigger id="new-project-methodology"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Agile">Agile</SelectItem>
                    <SelectItem value="Waterfall">Waterfall</SelectItem>
                    <SelectItem value="Hybrid">Hybrid</SelectItem>
                    <SelectItem value="Lean">Lean</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-governance">Governance cadence</FieldLabel>
              <Select value={form.governanceCadence} onValueChange={(value) => update("governanceCadence", value)}>
                <SelectTrigger id="new-project-governance"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Weekly">Weekly</SelectItem>
                    <SelectItem value="Biweekly">Biweekly</SelectItem>
                    <SelectItem value="Monthly">Monthly</SelectItem>
                    <SelectItem value="Milestone based">Milestone based</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-budget">Budget estimate</FieldLabel>
              <Input id="new-project-budget" value={form.budgetEstimate} onChange={(event) => update("budgetEstimate", event.target.value)} placeholder="$250K - $500K" />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-project-budget-source">Budget source</FieldLabel>
              <Input id="new-project-budget-source" value={form.budgetSource} onChange={(event) => update("budgetSource", event.target.value)} placeholder="Capex, Opex, department" />
            </Field>
            <Field className="lg:col-span-3">
              <FieldLabel htmlFor="new-project-scope">High-level scope</FieldLabel>
              <Textarea id="new-project-scope" value={form.highLevelScope} onChange={(event) => update("highLevelScope", event.target.value)} placeholder="List major in-scope outcomes, deliverables, systems, or teams" rows={3} />
            </Field>
            <Field className="lg:col-span-3">
              <FieldLabel htmlFor="new-project-success">Success criteria</FieldLabel>
              <Textarea id="new-project-success" value={form.successCriteria} onChange={(event) => update("successCriteria", event.target.value)} placeholder="One success criterion per line" rows={3} />
            </Field>
            <Field className="lg:col-span-3">
              <FieldLabel htmlFor="new-project-assumptions">Assumptions</FieldLabel>
              <Textarea id="new-project-assumptions" value={form.assumptions} onChange={(event) => update("assumptions", event.target.value)} placeholder="Known assumptions for planning, resourcing, dependencies, or approvals" rows={3} />
            </Field>
            <Field className="lg:col-span-3">
              <FieldLabel htmlFor="new-project-constraints">Constraints</FieldLabel>
              <Textarea id="new-project-constraints" value={form.constraints} onChange={(event) => update("constraints", event.target.value)} placeholder="One constraint per line, such as budget, date, compliance, vendor, or resource limits" rows={3} />
            </Field>
          </div>
        </section>

        <section className="rounded-lg border bg-background p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="new-project-invites">Invite people</FieldLabel>
              <Input id="new-project-invites" value={form.invitePeople} onChange={(event) => update("invitePeople", event.target.value)} placeholder="names or emails" />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="new-project-files">Upload source files</FieldLabel>
              <label
                htmlFor="new-project-files"
                className={cn(
                  "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center transition-colors",
                  dragActive ? "border-primary bg-primary/5" : "border-border bg-muted/20 hover:bg-muted/40"
                )}
                onDragEnter={(event) => {
                  event.preventDefault()
                  setDragActive(true)
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={(event) => {
                  event.preventDefault()
                  setDragActive(false)
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragActive(false)
                  addFiles(event.dataTransfer.files)
                }}
              >
                <span className="flex size-11 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <UploadIcon className="size-5" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-medium">Drop project files here or browse</span>
                  <span className="text-sm text-muted-foreground">Word, Excel, PowerPoint, Visio, and PDF files</span>
                </span>
                <Badge variant="outline">Microsoft 365 compatible</Badge>
              </label>
              <Input
                id="new-project-files"
                className="sr-only"
                type="file"
                accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.vsd,.vsdx,.pdf"
                multiple
                onChange={(event) => {
                  if (event.target.files) addFiles(event.target.files)
                  event.target.value = ""
                }}
              />
              {form.sourceFiles.length ? (
                <div className="flex flex-col gap-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium">Selected files</p>
                    <Badge variant="secondary">{form.sourceFiles.length}</Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    {form.sourceFiles.map((file, index) => (
                      <div key={`${file.name}-${file.size}`} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/50">
                        <OfficeFileIcon fileName={file.name} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                        </div>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove ${file.name}`} onClick={() => removeFile(index)}>
                          <XIcon />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </Field>
          </div>
        </section>

        <section className="rounded-lg border bg-background">
          <div className="border-b px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium"><ShieldCheckIcon data-icon="inline-start" />PMO settings</p>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              AI extraction
              <Switch checked={form.aiExtraction} onCheckedChange={(checked) => update("aiExtraction", checked)} />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              Sponsor approval
              <Switch checked={form.requireSponsorApproval} onCheckedChange={(checked) => update("requireSponsorApproval", checked)} />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              Auto publish
              <Switch checked={form.autoPublish} onCheckedChange={(checked) => update("autoPublish", checked)} />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              Notify collaborators
              <Switch checked={form.notifyCollaborators} onCheckedChange={(checked) => update("notifyCollaborators", checked)} />
            </label>
          </div>
        </section>

        <section className="rounded-lg border bg-background">
          <div className="border-b px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium"><UsersIcon data-icon="inline-start" />Collaborator controls</p>
          </div>
          <div className="p-4">
            <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
              Allow collaborators to edit workspace documents
              <Switch checked={form.allowCollaboratorEdits} onCheckedChange={(checked) => update("allowCollaboratorEdits", checked)} />
            </label>
          </div>
        </section>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit"><UploadIcon data-icon="inline-start" />Create project</Button>
        </div>
      </form>
    </div>
  )
}

function documentKind(fileName: string) {
  const ext = fileName.split(".").pop()?.toLowerCase() || ""
  if (ext === "docx") return "Word"
  if (ext === "xlsx") return "Excel"
  if (ext === "pptx") return "PowerPoint"
  if (ext === "vsdx") return "Visio"
  if (ext === "pdf") return "PDF"
  return ext ? ext.toUpperCase() : "Document"
}

function formatBytes(bytes: number | null | undefined) {
  if (!bytes) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function fileListFromChatAttachments(attachments: ChatAttachment[]) {
  const files = attachments.map((attachment) => attachment.file).filter((file): file is File => Boolean(file))
  if (!files.length || typeof DataTransfer === "undefined") return null
  const transfer = new DataTransfer()
  files.forEach((file) => transfer.items.add(file))
  return transfer.files
}

function hasUsefulValue(value: unknown): boolean {
  if (typeof value === "string") return Boolean(value.trim())
  if (Array.isArray(value)) return value.some((item) => hasUsefulValue(item))
  if (value && typeof value === "object") return Object.values(value).some((item) => hasUsefulValue(item))
  return false
}

function sectionProgressStatus(done: boolean, hasContent: boolean, hasIssue: boolean): AgentPlanStatus {
  if (done) return "completed"
  if (hasIssue && hasContent) return "in-progress"
  if (hasIssue) return "need-help"
  return hasContent ? "in-progress" : "pending"
}

function fieldProgressStatus(done: boolean, required = false): AgentPlanStatus {
  if (done) return "completed"
  return required ? "need-help" : "pending"
}

function buildProjectCharterPlan(data: ProjectCharterData, issues: ValidationIssue[]): AgentPlanTask[] {
  const issueSections = new Set(issues.map((issue) => issue.section))
  const needs = (path: string) => issues.some((issue) => issue.path === path)
  const statusFromSubtasks = (section: keyof ProjectCharterData, subtasks: AgentPlanTask["subtasks"]): AgentPlanStatus => {
    const allDone = subtasks.every((subtask) => subtask.status === "completed")
    const hasContent = hasUsefulValue(data[section])
    return sectionProgressStatus(allDone && !issueSections.has(section), hasContent, issueSections.has(section))
  }
  const task = (section: keyof ProjectCharterData, title: string, description: string, subtasks: AgentPlanTask["subtasks"]): AgentPlanTask => ({
    id: section,
    title,
    description,
    status: statusFromSubtasks(section, subtasks),
    priority: issueSections.has(section) ? "high" : "medium",
    level: 0,
    dependencies: [],
    subtasks,
  })
  return [
    task("projectBasics", "Project basics", "Identity, ownership, sponsors, dates, and business units", [
      { id: "projectName", title: "Project name", description: "Confirm the charter title and project identity.", status: fieldProgressStatus(Boolean(data.projectBasics.projectName.trim()), needs("projectBasics.projectName")), priority: "high", tools: ["manual-form", "ai-extraction"] },
      { id: "ownership", title: "Sponsors and PM ownership", description: "Capture project sponsors and assigned project manager.", status: fieldProgressStatus(Boolean(data.projectBasics.assignedProjectManager.trim()) && data.projectBasics.projectSponsors.length > 0, needs("projectBasics.projectSponsors") || needs("projectBasics.assignedProjectManager")), priority: "high", tools: ["stakeholder-evidence"] },
      { id: "dates", title: "Proposed start and end dates", description: "Validate target delivery dates.", status: fieldProgressStatus(Boolean(data.projectBasics.proposedStartDate && data.projectBasics.proposedEndDate), needs("projectBasics.proposedStartDate") || needs("projectBasics.proposedEndDate")), priority: "high", tools: ["timeline-parser"] },
      { id: "businessUnits", title: "Business units and leads", description: "Confirm requesting business units and BU project leads.", status: fieldProgressStatus(data.projectBasics.businessUnitsRequesting.length > 0 && data.projectBasics.buProjectLeads.length > 0, needs("projectBasics.businessUnitsRequesting") || needs("projectBasics.buProjectLeads")), priority: "medium", tools: ["source-files"] },
    ]),
    task("businessCase", "Business case", "Need, justification, purpose, and data sources", [
      { id: "businessNeed", title: "Business need", description: "Extract the problem or opportunity driving the project.", status: fieldProgressStatus(Boolean(data.businessCase.businessNeed.trim()), needs("businessCase.businessNeed")), priority: "high", tools: ["ai-extraction"] },
      { id: "justification", title: "Project justification", description: "Confirm why the work should be initiated now.", status: fieldProgressStatus(Boolean(data.businessCase.projectJustification.trim()), needs("businessCase.projectJustification")), priority: "high", tools: ["business-case-review"] },
      { id: "purpose", title: "Project purpose", description: "State the intended purpose and business outcome.", status: fieldProgressStatus(Boolean(data.businessCase.projectPurpose.trim()), needs("businessCase.projectPurpose")), priority: "high", tools: ["ai-summary"] },
      { id: "evidence", title: "Baseline data and sources", description: "Track supporting evidence and source references.", status: fieldProgressStatus(Boolean(data.businessCase.baselineData.trim()) || data.businessCase.dataSources.length > 0), priority: "medium", tools: ["file-reader"] },
    ]),
    task("descriptionAndBenefits", "Description and benefits", "Current proposal, future state, and expected value", [
      { id: "description", title: "Project description", description: "Summarize the work in business-ready language.", status: fieldProgressStatus(Boolean(data.descriptionAndBenefits.projectDescription.trim()), needs("descriptionAndBenefits.projectDescription")), priority: "high", tools: ["ai-summary"] },
      { id: "futureState", title: "Future state", description: "Describe the intended operating model after delivery.", status: fieldProgressStatus(Boolean(data.descriptionAndBenefits.futureState.trim())), priority: "medium", tools: ["pm-follow-up"] },
      { id: "benefits", title: "Expected benefits", description: "List measurable or qualitative benefits.", status: fieldProgressStatus(data.descriptionAndBenefits.expectedBenefits.length >= 3, needs("descriptionAndBenefits.expectedBenefits")), priority: "high", tools: ["benefits-parser"] },
    ]),
    task("scopeAndRequirements", "Scope and requirements", "Boundaries, requirements, deliverables, and exclusions", [
      { id: "requirements", title: "High-level requirements", description: "Capture core project requirements.", status: fieldProgressStatus(data.scopeAndRequirements.highLevelRequirements.length >= 5, needs("scopeAndRequirements.highLevelRequirements")), priority: "high", tools: ["requirements-reader"] },
      { id: "projectScope", title: "Project scope", description: "Describe the work required to deliver the project.", status: fieldProgressStatus(Boolean(data.scopeAndRequirements.projectScope.trim()), needs("scopeAndRequirements.projectScope")), priority: "high", tools: ["scope-parser"] },
      { id: "scope", title: "In scope and out of scope", description: "Separate included and excluded work.", status: fieldProgressStatus(data.scopeAndRequirements.inScope.length >= 3 && data.scopeAndRequirements.outOfScope.length >= 3, needs("scopeAndRequirements.inScope") || needs("scopeAndRequirements.outOfScope")), priority: "high", tools: ["scope-parser"] },
      { id: "deliverables", title: "Deliverables", description: "List expected project outputs.", status: fieldProgressStatus(data.scopeAndRequirements.deliverables.length > 0), priority: "medium", tools: ["document-generator"] },
    ]),
    task("successCriteria", "Success criteria", "Outcomes, metrics, baselines, and targets", [
      { id: "criteria", title: "Success criteria", description: "Define what success means for the project.", status: fieldProgressStatus(data.successCriteria.successCriteria.length >= 3, needs("successCriteria.successCriteria")), priority: "high", tools: ["metrics-review"] },
      { id: "metrics", title: "Success metrics", description: "Capture metric name, baseline, target, method, and owner.", status: fieldProgressStatus(data.successCriteria.successMetrics.some((metric) => Boolean(metric.metricName.trim() && metric.targetValue.trim())), needs("successCriteria.successMetrics")), priority: "high", tools: ["excel-reader"] },
    ]),
    task("risksAssumptionsConstraints", "Risks and constraints", "Risks, assumptions, constraints, impact, and mitigation", [
      { id: "risks", title: "Risks", description: "Identify risks with probability, impact, and mitigation.", status: fieldProgressStatus(data.risksAssumptionsConstraints.risks.filter((risk) => Boolean(risk.risk.trim())).length >= 3, needs("risksAssumptionsConstraints.risks")), priority: "high", tools: ["risk-analyzer"] },
      { id: "assumptions", title: "Assumptions", description: "Capture assumptions that require validation.", status: fieldProgressStatus(data.risksAssumptionsConstraints.assumptions.length >= 3, needs("risksAssumptionsConstraints.assumptions")), priority: "medium", tools: ["pm-follow-up"] },
      { id: "constraints", title: "Constraints", description: "Document delivery constraints and impacts.", status: fieldProgressStatus(data.risksAssumptionsConstraints.constraints.filter((constraint) => Boolean(constraint.constraint.trim())).length >= 3, needs("risksAssumptionsConstraints.constraints")), priority: "medium", tools: ["constraint-review"] },
    ]),
    task("timeline", "Timeline", "Phases, milestones, owners, dates, and status", [
      { id: "milestones", title: "Milestones", description: "Build the project milestone sequence.", status: fieldProgressStatus(data.timeline.milestones.some((milestone) => Boolean(milestone.milestoneName.trim() && milestone.targetDate.trim())), needs("timeline.milestones")), priority: "high", tools: ["timeline-generator"] },
    ]),
    task("stakeholders", "Stakeholders", "Key stakeholders and affected business units", [
      { id: "keyStakeholders", title: "Key stakeholders", description: "Confirm stakeholder names, roles, departments, influence, and impact.", status: fieldProgressStatus(data.stakeholders.keyStakeholders.some((stakeholder) => Boolean(stakeholder.name.trim() && stakeholder.role.trim() && stakeholder.department.trim() && stakeholder.influence.trim())), needs("stakeholders.keyStakeholders")), priority: "high", tools: ["stakeholder-register"] },
      { id: "affectedUnits", title: "Affected business units", description: "List impacted teams or departments.", status: fieldProgressStatus(data.stakeholders.affectedBusinessUnits.length > 0), priority: "medium", tools: ["source-files"] },
    ]),
    task("budget", "Budget", "Funding, estimates, CAPEX, OPEX, source, and notes", [
      { id: "budgetEstimate", title: "Budget estimate", description: "Capture the required budget estimate.", status: fieldProgressStatus(Boolean(data.budget.budgetEstimate.trim()), needs("budget.budgetEstimate")), priority: "high", tools: ["budget-reader"] },
      { id: "budgetBreakdown", title: "Funding source and breakdown", description: "Review rough cost range, authorized budget, CAPEX, OPEX, and notes.", status: fieldProgressStatus(Boolean(data.budget.budgetSource.trim() || data.budget.capexAmount.trim() || data.budget.opexAmount.trim())), priority: "medium", tools: ["finance-review"] },
    ]),
  ]
}

type InfoTab = "terms" | "privacy" | "support"

function LegalSupportDialog({ open, onOpenChange, initialTab }: { open: boolean; onOpenChange: (open: boolean) => void; initialTab: InfoTab }) {
  const [tab, setTab] = useState<InfoTab>(initialTab)
  const [question, setQuestion] = useState("")
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hello. I can help with templates, approvals, Microsoft 365 files, project setup, or document generation." },
  ])
  useEffect(() => setTab(initialTab), [initialTab, open])
  const sendSupportMessage = () => {
    const text = question.trim()
    if (!text) return
    setMessages((current) => [...current, { role: "user", text }, { role: "assistant", text: "I have logged your question. Check the relevant project and template names, then share any error message or affected file so support can investigate it." }])
    setQuestion("")
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] max-w-3xl flex-col overflow-hidden">
        <DialogHeader><DialogTitle>PMO AI information and support</DialogTitle><DialogDescription>Review policies or ask the support assistant for help.</DialogDescription></DialogHeader>
        <Tabs value={tab} onValueChange={(value) => setTab(value as InfoTab)} className="min-h-0">
          <TabsList className="w-full"><TabsTrigger value="terms">Terms</TabsTrigger><TabsTrigger value="privacy">Privacy</TabsTrigger><TabsTrigger value="support">Help & support</TabsTrigger></TabsList>
          <ScrollArea className="mt-4 h-[55dvh] pr-3">
            <TabsContent value="terms" className="m-0 flex flex-col gap-4 text-sm leading-6">
              <h3 className="font-semibold">Terms and conditions</h3>
              <p>PMO AI assists teams with extracting, organizing, reviewing, and generating project-management information. Users remain responsible for checking generated documents, approvals, dates, budgets, and decisions before relying on or publishing them.</p>
              <p>Only upload information you are authorized to process. Access to projects, templates, Microsoft 365 files, and collaboration records must follow your organization’s policies and assigned permissions.</p>
              <p>Generated outputs may contain incomplete or incorrect information when source documents conflict or are missing. The application should support professional judgment and does not replace formal governance, legal review, financial approval, or security review.</p>
            </TabsContent>
            <TabsContent value="privacy" className="m-0 flex flex-col gap-4 text-sm leading-6">
              <h3 className="font-semibold">Privacy policy</h3>
              <p>Project data, uploaded documents, template values, activity logs, and collaboration requests are used to provide the PMO workspace and AI-assisted document workflows.</p>
              <p>Information should remain within the authorized customer environment and connected Microsoft 365 services. Access is limited by project membership and organizational permissions. Activity records may be retained for governance, audit, and approval history.</p>
              <p>Do not include unnecessary personal, confidential, or regulated information. Contact your organization’s administrator for retention, deletion, access, or data-export requests.</p>
            </TabsContent>
            <TabsContent value="support" className="m-0 flex h-[52dvh] flex-col gap-3">
              <div className="flex-1 overflow-y-auto rounded-md border bg-muted/20 p-3">
                <div className="flex flex-col gap-3">{messages.map((message, index) => <div key={`${message.role}-${index}`} className={cn("max-w-[85%] rounded-md px-3 py-2 text-sm", message.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-background border")}>{message.text}</div>)}</div>
              </div>
              <div className="flex gap-2"><Textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask PMO AI support..." className="min-h-20" /><Button type="button" size="icon" onClick={sendSupportMessage} aria-label="Send support question"><SendIcon /></Button></div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

function CollaborationSheet({ open, onOpenChange, names, projectName, templateName }: { open: boolean; onOpenChange: (open: boolean) => void; names: string[]; projectName: string; templateName: string }) {
  const [request, setRequest] = useState("")
  const [requestType, setRequestType] = useState("Review")
  const scope = `${projectName} / ${templateName}`
  const storageKey = `pmo-collaboration-requests:${scope.toLowerCase()}`
  const [requests, setRequests] = useState<Array<{ id: string; type: string; text: string; author: string; time: string }>>([])
  useEffect(() => {
    try { setRequests(JSON.parse(window.localStorage.getItem(storageKey) || "[]")) } catch { setRequests([]) }
  }, [storageKey])
  const logs = [
    { title: "Template opened for review", detail: `${templateName} opened in ${projectName}.`, actor: names[0] || "Project Manager", time: "Just now" },
    { title: "Source fields synchronized", detail: "AI and manual values were compared and the latest draft was retained.", actor: "PMO AI", time: "12 minutes ago" },
    { title: "Sponsor approval requested", detail: "Approval requested for the current document version.", actor: names[1] || "Sponsor", time: "Yesterday" },
    { title: "Project file updated", detail: "A new file version was recorded without overwriting prior history.", actor: names[2] || "Reviewer", time: "2 days ago" },
  ]
  const submitRequest = () => {
    const text = request.trim()
    if (!text) return
    const next = [{ id: crypto.randomUUID(), type: requestType, text, author: "Project Manager", time: "Just now" }, ...requests]
    setRequests(next)
    window.localStorage.setItem(storageKey, JSON.stringify(next))
    setRequest("")
    toast.success(`${requestType} request sent`)
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col data-[side=right]:sm:max-w-xl">
        <SheetHeader><SheetTitle>Collaboration activity</SheetTitle><SheetDescription>{scope}. Logs and requests are stored separately for this project and template.</SheetDescription></SheetHeader>
        <div className="flex items-center gap-2 px-4"><CollaboratorStack names={names} /><span className="text-xs text-muted-foreground">{names.length} collaborators</span></div>
        <Tabs defaultValue="logs" className="flex min-h-0 flex-1 flex-col px-4 pb-4">
          <TabsList className="w-full"><TabsTrigger value="logs"><HistoryIcon data-icon="inline-start" />Logs</TabsTrigger><TabsTrigger value="requests"><MessageSquareIcon data-icon="inline-start" />Requests</TabsTrigger></TabsList>
          <TabsContent value="logs" className="min-h-0 flex-1"><ScrollArea className="h-full"><div className="flex flex-col gap-0">{logs.map((log) => <div key={log.title} className="border-b py-4"><div className="flex items-start justify-between gap-3"><p className="font-medium">{log.title}</p><span className="shrink-0 text-xs text-muted-foreground">{log.time}</span></div><p className="mt-1 text-sm text-muted-foreground">{log.detail}</p><p className="mt-2 text-xs">{log.actor} · {projectName} · {templateName}</p></div>)}</div></ScrollArea></TabsContent>
          <TabsContent value="requests" className="min-h-0 flex-1"><div className="flex h-full flex-col gap-3"><div className="rounded-md border p-3"><div className="flex gap-2"><Select value={requestType} onValueChange={setRequestType}><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectGroup>{["Approval", "Review", "Question"].map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectGroup></SelectContent></Select><Textarea value={request} onChange={(event) => setRequest(event.target.value)} placeholder="Tag @someone and describe the request..." className="min-h-20 flex-1" /></div><div className="mt-2 flex justify-end"><Button type="button" size="sm" onClick={submitRequest}><SendIcon data-icon="inline-start" />Send request</Button></div></div><ScrollArea className="min-h-0 flex-1"><div className="flex flex-col gap-2">{requests.map((item) => <div key={item.id} className="rounded-md border p-3"><div className="flex items-center justify-between gap-2"><Badge variant="outline">{item.type}</Badge><span className="text-xs text-muted-foreground">{item.time}</span></div><p className="mt-2 text-sm">{item.text}</p><p className="mt-2 text-xs text-muted-foreground">{item.author} · {scope}</p></div>)}{!requests.length ? <p className="py-8 text-center text-sm text-muted-foreground">No requests for this project and template.</p> : null}</div></ScrollArea></div></TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}

function AccountSettingsDialog({ open, onOpenChange, archivedProjects, onRestoreProject, onDeleteProject }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  archivedProjects: ProjectRow[]
  onRestoreProject: (project: ProjectRow) => void
  onDeleteProject: (project: ProjectRow) => void
}) {
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [approvalDigest, setApprovalDigest] = useState(true)
  const [microsoftSync, setMicrosoftSync] = useState(true)
  const [auditRetention, setAuditRetention] = useState(true)
  const [deleteProject, setDeleteProject] = useState<ProjectRow | null>(null)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex h-[min(86dvh,46rem)] w-[min(64rem,calc(100vw-1.5rem))]! max-w-[calc(100vw-1.5rem)]! flex-col overflow-hidden p-0 sm:max-w-5xl!">
          <DialogHeader className="border-b px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <DialogTitle>Account settings</DialogTitle>
                <DialogDescription className="mt-1 max-w-2xl">Manage workspace preferences, Microsoft 365 sync, security, and archived projects from one place.</DialogDescription>
              </div>
              <Badge variant="secondary" className="w-fit shrink-0">{archivedProjects.length} archived</Badge>
            </div>
          </DialogHeader>
          <Tabs defaultValue="profile" className="grid min-h-0 flex-1 gap-0 md:grid-cols-[13.5rem_minmax(0,1fr)]">
            <TabsList className="flex h-auto w-full flex-wrap justify-start rounded-none border-b bg-background p-2 md:flex md:h-full md:flex-col md:flex-nowrap md:items-stretch md:justify-start md:border-b-0 md:border-r">
              <TabsTrigger value="profile" className="h-9 min-w-[9.25rem] flex-none justify-start px-3 md:w-full md:min-w-0"><UsersIcon data-icon="inline-start" />Profile</TabsTrigger>
              <TabsTrigger value="notifications" className="h-9 min-w-[9.25rem] flex-none justify-start px-3 md:w-full md:min-w-0"><BellIcon data-icon="inline-start" />Notifications</TabsTrigger>
              <TabsTrigger value="security" className="h-9 min-w-[9.25rem] flex-none justify-start px-3 md:w-full md:min-w-0"><ShieldCheckIcon data-icon="inline-start" />Security</TabsTrigger>
              <TabsTrigger value="integrations" className="h-9 min-w-[9.25rem] flex-none justify-start px-3 md:w-full md:min-w-0"><CloudIcon data-icon="inline-start" />Microsoft 365</TabsTrigger>
              <TabsTrigger value="archive" className="h-9 min-w-[9.25rem] flex-none justify-start px-3 md:w-full md:min-w-0"><ArchiveIcon data-icon="inline-start" />Archived</TabsTrigger>
            </TabsList>
            <ScrollArea className="min-h-0 flex-1">
              <div className="p-4 sm:p-6">
              <TabsContent value="profile" className="m-0 flex flex-col gap-4">
                <div className="rounded-lg border bg-muted/20 p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">PM</span>
                      <div className="min-w-0">
                        <p className="font-medium">Project Manager</p>
                        <p className="text-sm text-muted-foreground">PMO workspace administrator</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center sm:min-w-72">
                      <div className="rounded-md border bg-background px-3 py-2">
                        <p className="font-medium">Owner</p>
                        <p className="text-xs text-muted-foreground">Role</p>
                      </div>
                      <div className="rounded-md border bg-background px-3 py-2">
                        <p className="font-medium">Active</p>
                        <p className="text-xs text-muted-foreground">Account</p>
                      </div>
                      <div className="rounded-md border bg-background px-3 py-2">
                        <p className="font-medium">{archivedProjects.length}</p>
                        <p className="text-xs text-muted-foreground">Archived</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className="rounded-lg border p-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheckIcon className="mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-medium">Default role</p>
                        <p className="mt-1 text-sm text-muted-foreground">Project owner with approval, template editing, and collaborator request permissions.</p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border p-4">
                    <div className="flex items-start gap-3">
                      <FileTextIcon className="mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-medium">Workspace scope</p>
                        <p className="mt-1 text-sm text-muted-foreground">Projects, templates, source files, approvals, and PMO AI activity logs.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="notifications" className="m-0 flex flex-col gap-3">
                <div>
                  <h3 className="font-medium">Notification preferences</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Choose how PMO requests, approvals, and document changes reach you.</p>
                </div>
                <label className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <span className="min-w-0">
                    <span className="block font-medium">Email and in-app alerts</span>
                    <span className="block text-sm text-muted-foreground">Notify me when collaborators request approval, review, or clarification.</span>
                  </span>
                  <Switch checked={emailAlerts} onCheckedChange={setEmailAlerts} />
                </label>
                <label className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <span className="min-w-0">
                    <span className="block font-medium">Approval digest</span>
                    <span className="block text-sm text-muted-foreground">Group lower-priority PMO changes into a daily summary.</span>
                  </span>
                  <Switch checked={approvalDigest} onCheckedChange={setApprovalDigest} />
                </label>
              </TabsContent>
              <TabsContent value="security" className="m-0 flex flex-col gap-3">
                <div>
                  <h3 className="font-medium">Security and governance</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Keep project administration predictable and audit-friendly.</p>
                </div>
                <div className="rounded-lg border p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheckIcon className="mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-medium">Approval-safe workspace</p>
                      <p className="mt-1 text-sm text-muted-foreground">Archive, delete, source-file, and template-impact actions use confirmation flows and audit logs.</p>
                    </div>
                  </div>
                </div>
                <label className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <span className="min-w-0">
                    <span className="block font-medium">Retain audit history</span>
                    <span className="block text-sm text-muted-foreground">Keep approval, archive, restore, and delete events visible for workspace governance.</span>
                  </span>
                  <Switch checked={auditRetention} onCheckedChange={setAuditRetention} />
                </label>
              </TabsContent>
              <TabsContent value="integrations" className="m-0 flex flex-col gap-3">
                <div>
                  <h3 className="font-medium">Microsoft 365 integration</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Manage how PMO AI connects with Office files and collaboration channels.</p>
                </div>
                <label className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-medium"><CloudIcon />Microsoft 365 file sync</span>
                    <span className="mt-1 block text-sm text-muted-foreground">Keep source files, generated outputs, and project updates aligned with Microsoft 365.</span>
                  </span>
                  <Switch checked={microsoftSync} onCheckedChange={setMicrosoftSync} />
                </label>
                <div className="rounded-lg border p-4">
                  <p className="font-medium">Connected services</p>
                  <p className="mt-1 text-sm text-muted-foreground">SharePoint, OneDrive, Teams notifications, and Office document templates are ready for workspace-level configuration.</p>
                </div>
              </TabsContent>
              <TabsContent value="archive" className="m-0 flex flex-col gap-3">
                <div className="flex flex-col gap-3 rounded-lg border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium">Archived projects</p>
                    <p className="text-sm text-muted-foreground">Projects archived from the Projects tab appear here for restore or permanent removal.</p>
                  </div>
                  <Badge variant="secondary">{archivedProjects.length}</Badge>
                </div>
                {archivedProjects.length ? (
                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Project</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Last updated</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {archivedProjects.map((project) => (
                          <TableRow key={project.id}>
                            <TableCell>
                              <div className="flex min-w-0 items-center gap-3">
                                <MicrosoftFolderIcon className="text-[1.6rem] leading-none text-[#ffb900]" />
                                <div className="min-w-0">
                                  <p className="truncate font-medium">{project.name}</p>
                                  <p className="truncate text-xs text-muted-foreground">{project.documents} PMO documents</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell><Badge variant="outline">{project.status}</Badge></TableCell>
                            <TableCell className="text-muted-foreground">{dateTime.format(new Date(project.updatedAt))}</TableCell>
                            <TableCell>
                              <div className="flex justify-end gap-2">
                                <Button type="button" size="sm" variant="outline" onClick={() => onRestoreProject(project)}><ArchiveIcon data-icon="inline-start" />Restore</Button>
                                <Button type="button" size="sm" variant="destructive" onClick={() => setDeleteProject(project)}><Trash2Icon data-icon="inline-start" />Delete</Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">No archived projects yet.</div>
                )}
              </TabsContent>
              </div>
            </ScrollArea>
          </Tabs>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteProject)} onOpenChange={(nextOpen) => { if (!nextOpen) setDeleteProject(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia><Trash2Icon /></AlertDialogMedia>
            <AlertDialogTitle>Delete {deleteProject?.name}?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the archived project from this preview workspace. Local draft data is cleared when available.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteProject) onDeleteProject(deleteProject)
                setDeleteProject(null)
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function AppShell({ children, active, setActive, headerTitle, breadcrumbItems, onBackToProjects, onBreadcrumbNavigate, collaborators, projectName, templateName, archivedProjects, onRestoreArchivedProject, onDeleteArchivedProject }: {
  children: React.ReactNode
  active: string
  setActive: (value: string) => void
  headerTitle: string
  breadcrumbItems: string[]
  onBackToProjects: () => void
  onBreadcrumbNavigate: (item: string) => void
  collaborators: string[]
  projectName: string
  templateName: string
  archivedProjects: ProjectRow[]
  onRestoreArchivedProject: (project: ProjectRow) => void
  onDeleteArchivedProject: (project: ProjectRow) => void
}) {
  const inTemplateWorkspace = active === "workspace"
  const fullBleedContent = active === "workspace" || active === "project-templates"
  const showBackButton = active === "workspace" || active === "project-templates"
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [infoTab, setInfoTab] = useState<InfoTab>("terms")
  const [collaborationOpen, setCollaborationOpen] = useState(false)
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false)
  const showCollaboration = active === "workspace" || active === "project-templates"
  const closeHeaderMenus = useCallback(() => {
    setNotificationsOpen(false)
    setProfileOpen(false)
  }, [])
  const notificationsMenuRef = useOutsideDismiss<HTMLDivElement>(notificationsOpen, () => setNotificationsOpen(false))
  const profileMenuRef = useOutsideDismiss<HTMLDivElement>(profileOpen, () => setProfileOpen(false))
  const openInfo = (tab: InfoTab) => {
    closeHeaderMenus()
    setInfoTab(tab)
    setInfoOpen(true)
  }
  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboardIcon },
    { id: "create-project", label: "Create project", icon: PlusIcon },
    { id: "projects", label: "Projects", icon: MicrosoftOpenFolderIcon },
    { id: "templates", label: "Templates", icon: LayoutTemplateIcon },
  ]
  const isNavActive = (id: string) => id === "projects"
    ? active === "projects" || active === "project-templates"
    : active === id

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {!inTemplateWorkspace ? <aside data-main-sidebar className="group/sidebar fixed inset-y-0 left-0 z-30 hidden w-16 overflow-hidden border-r bg-[var(--brand-blue-5)] text-white shadow-xl transition-[width] duration-200 ease-out hover:w-64 lg:block">
        <div className="flex h-full flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[var(--brand-green-2)] text-white"><FileTextIcon className="size-5" /></div>
          <div className="min-w-0 opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100">
            <p className="truncate font-semibold">PMO AI Workspace</p>
            <p className="truncate text-xs text-white/70">Document automation</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {nav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                closeHeaderMenus()
                setActive(id)
              }}
              title={label}
              className={cn(
                "flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors",
                id === "create-project"
                  ? "bg-white font-semibold text-[var(--brand-blue-5)] shadow-sm hover:bg-white/90 hover:text-[var(--brand-blue-5)]"
                  : isNavActive(id) ? "bg-[var(--brand-blue-3)] text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="min-w-0 truncate opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100">{label}</span>
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          {([{ label: "Terms and conditions", tab: "terms" }, { label: "Privacy policy", tab: "privacy" }, { label: "Help & support", tab: "support" }] as const).map((item) => (
            <button key={item.tab} type="button" onClick={() => openInfo(item.tab)} className="block w-full truncate rounded-md px-3 py-2 text-left text-xs text-white/75 opacity-0 transition-opacity duration-150 hover:bg-white/10 hover:text-white group-hover/sidebar:opacity-100">{item.label}</button>
          ))}
        </div>
        </div>
      </aside> : null}
      <div className={cn("min-w-0", !inTemplateWorkspace && "lg:pl-16")}>
        <header data-app-header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {showBackButton ? (
              <Button type="button" size="icon-sm" variant="ghost" onClick={onBackToProjects} aria-label="Back to projects">
                <ArrowLeftIcon />
              </Button>
            ) : null}
            <div className={cn("min-w-0", active === "projects" && "sr-only")}>
              <h1 className="truncate text-lg font-semibold">{headerTitle}</h1>
              <Breadcrumb className="hidden sm:block">
                <BreadcrumbList className="text-xs">
                  {breadcrumbItems.map((item, index) => {
                    const last = index === breadcrumbItems.length - 1
                    return (
                      <Fragment key={`${item}-${index}`}>
                        <BreadcrumbItem>
                          {last ? (
                            <BreadcrumbPage>{item}</BreadcrumbPage>
                          ) : (
                            <BreadcrumbLink asChild>
                              <button type="button" onClick={() => onBreadcrumbNavigate(item)}>{item}</button>
                            </BreadcrumbLink>
                          )}
                        </BreadcrumbItem>
                        {!last ? <BreadcrumbSeparator /> : null}
                      </Fragment>
                    )
                  })}
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </div>
          <div className="relative flex items-center gap-2">
            {showCollaboration ? <button type="button" onClick={() => { closeHeaderMenus(); setCollaborationOpen(true) }} className="rounded-full p-0.5" aria-label="Open collaborator activity"><CollaboratorStack names={collaborators} /></button> : null}
            <div ref={notificationsMenuRef} className="relative">
              <Button type="button" size="icon-sm" variant="ghost" onClick={() => { setProfileOpen(false); setNotificationsOpen((open) => !open) }} aria-label="Notifications">
                <BellIcon />
                <span className="absolute right-1 top-1 size-2 rounded-full bg-red-500" />
              </Button>
              {notificationsOpen ? (
                <div className="absolute right-0 top-10 w-[min(22rem,calc(100vw-1.5rem))] rounded-lg border bg-background p-2 text-sm shadow-lg">
                  <p className="px-2 py-1 font-medium">Notifications</p>
                  {[{ title: "Approval requested", detail: "Project Charter is ready for sponsor approval.", time: "5m" }, { title: "You were mentioned", detail: "Priya tagged you in a budget review request.", time: "32m" }, { title: "Document updated", detail: "RAID Log has a new version from PMO AI.", time: "2h" }].map((item) => <button key={item.title} type="button" className="flex w-full gap-3 rounded-md px-2 py-2 text-left hover:bg-muted"><span className="mt-1 size-2 shrink-0 rounded-full bg-primary" /><span className="min-w-0 flex-1"><span className="block font-medium">{item.title}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span><span className="text-xs text-muted-foreground">{item.time}</span></button>)}
                </div>
              ) : null}
            </div>
            <div ref={profileMenuRef} className="relative">
              <Button type="button" variant="ghost" className="h-9 gap-2 px-1 sm:px-2" onClick={() => { setNotificationsOpen(false); setProfileOpen((open) => !open) }} aria-label="Profile menu">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">PM</span>
                <ChevronDownIcon className="hidden sm:block" />
              </Button>
              {profileOpen ? (
                <div className="absolute right-0 top-11 w-[min(14rem,calc(100vw-1.5rem))] rounded-lg border bg-background p-2 text-sm shadow-lg">
                  <div className="border-b px-2 py-2">
                    <p className="font-medium">Project Manager</p>
                    <p className="text-xs text-muted-foreground">PMO workspace</p>
                  </div>
                  <button
                    type="button"
                    className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-muted"
                    onClick={() => {
                      setProfileOpen(false)
                      setAccountSettingsOpen(true)
                    }}
                  >
                    <Settings2Icon />Account settings
                  </button>
                  <button type="button" className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-muted"><LogOutIcon />Sign out</button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
        <main data-app-content className={cn(fullBleedContent ? "p-0" : "p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-4 sm:pb-[calc(5rem+env(safe-area-inset-bottom))] lg:p-6")}>{children}</main>
      </div>
      {!inTemplateWorkspace ? (
        <nav data-mobile-dock aria-label="Primary navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[var(--brand-blue-5)] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-8px_24px_rgb(15_52_100/0.16)] lg:hidden">
          <div className="grid h-16 grid-cols-4">
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  closeHeaderMenus()
                  setActive(id)
                }}
                aria-current={isNavActive(id) ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors",
                  id === "create-project"
                    ? "m-2 rounded-md bg-white font-semibold text-[var(--brand-blue-5)] shadow-sm hover:bg-white/90 hover:text-[var(--brand-blue-5)]"
                    : isNavActive(id) ? "bg-[var(--brand-blue-3)] text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="size-5 shrink-0" />
                <span className="max-w-full truncate">{label}</span>
              </button>
            ))}
          </div>
        </nav>
      ) : null}
      <LegalSupportDialog open={infoOpen} onOpenChange={setInfoOpen} initialTab={infoTab} />
      <CollaborationSheet open={collaborationOpen} onOpenChange={setCollaborationOpen} names={collaborators} projectName={projectName} templateName={templateName} />
      <AccountSettingsDialog open={accountSettingsOpen} onOpenChange={setAccountSettingsOpen} archivedProjects={archivedProjects} onRestoreProject={onRestoreArchivedProject} onDeleteProject={onDeleteArchivedProject} />
    </div>
  )
}

function CharterPreviewPanel({ busy, onGenerate, draftKey, compact = false, onEditSection, checklistOpen, onChecklistOpenChange }: {
  busy: boolean
  onGenerate: (data: ProjectCharterData) => Promise<void>
  draftKey: string
  compact?: boolean
  onEditSection?: (section: SectionId) => void
  checklistOpen: boolean
  onChecklistOpenChange: (open: boolean) => void
}) {
  const [draft, setDraft] = useState<ProjectCharterData>(() => loadProjectCharterDraft(draftKey))
  const issues = useMemo(() => validateProjectCharter(draft), [draft])

  useEffect(() => {
    const sync = (event?: Event) => {
      const key = event instanceof StorageEvent ? event.key : (event as CustomEvent<{ draftKey?: string }> | undefined)?.detail?.draftKey
      if (!key || key === draftKey) setDraft(loadProjectCharterDraft(draftKey))
    }
    sync()
    window.addEventListener("pmo-project-charter-draft", sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener("pmo-project-charter-draft", sync)
      window.removeEventListener("storage", sync)
    }
  }, [draftKey])

  function saveDraft(next: ProjectCharterData) {
    setDraft(next)
    window.localStorage.setItem(draftKey, JSON.stringify(next))
    window.dispatchEvent(new CustomEvent("pmo-project-charter-draft", { detail: { draftKey } }))
  }

  async function generateFromPreview() {
    if (issues.length) {
      toast.error(`${issues.length} required field${issues.length === 1 ? " is" : "s are"} missing`)
      return
    }
    await onGenerate(draft)
  }

  function openInWord() {
    window.open("https://www.office.com/launch/word", "_blank", "noopener,noreferrer")
  }

  return (
    <div className={compact ? "h-full min-h-0 bg-background" : "min-h-0 bg-background"}>
      <ProjectCharterReviewDocument
        data={draft}
        issues={issues}
        className="max-w-none"
        onChange={saveDraft}
        checklistOpen={checklistOpen}
        onChecklistOpenChange={onChecklistOpenChange}
        wordAction={<Button type="button" variant="outline" onClick={openInWord}><ExternalLinkIcon data-icon="inline-start" />Open in Word</Button>}
        generateAction={<Button type="button" disabled={busy} onClick={generateFromPreview} className="bg-[var(--brand-green-3)] text-white hover:bg-[var(--brand-green-4)]">{busy ? <LoaderCircleIcon data-icon="inline-start" className="animate-spin" /> : <FileTextIcon data-icon="inline-start" />}{busy ? "Generating..." : "Generate charter"}</Button>}
      />
    </div>
  )
}

function WorkspaceTabsHeader({
  activeTab,
  onTabChange,
  onOpenChecklist,
  manualProgress,
  manualTemplateName,
  onManualTemplateNameChange,
  manualOnly = false,
}: {
  activeTab: WorkspaceTab
  onTabChange: (tab: WorkspaceTab) => void
  onOpenChecklist: () => void
  manualProgress: ManualFormProgress
  manualTemplateName: string
  onManualTemplateNameChange: (value: string) => void
  manualOnly?: boolean
}) {
  const manualProgressTone = manualProgress.value < 34
    ? "[&>[data-slot=progress-indicator]]:bg-red-500"
    : manualProgress.value < 67
      ? "[&>[data-slot=progress-indicator]]:bg-[var(--brand-blue-3)]"
      : "[&>[data-slot=progress-indicator]]:bg-[var(--brand-green-2)]"
  const openManualChecklist = () => window.dispatchEvent(new Event(openCharterChecklistEvent))
  const openSectionBuilder = () => window.dispatchEvent(new Event(openCharterSectionBuilderEvent))

  return (
    <div className="flex flex-col gap-2 border-b px-3 py-2 sm:px-4 xl:flex-row xl:items-center">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
        {manualOnly ? <p className="font-semibold">Manual template editor</p> : (
          <Tabs value={activeTab} onValueChange={(value) => onTabChange(value as WorkspaceTab)} className="min-w-0">
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="ai" className="data-[state=active]:bg-[var(--brand-blue-3)] data-[state=active]:text-white">PMO AI</TabsTrigger>
              <TabsTrigger value="manual" className="data-[state=active]:bg-[var(--brand-blue-3)] data-[state=active]:text-white">Manual</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        {activeTab === "manual" ? (
          <div className="flex min-w-[14rem] flex-1 items-center gap-3">
            <span className="shrink-0 text-xs font-medium text-muted-foreground">Section {manualProgress.current} of {manualProgress.total}</span>
            <Progress value={manualProgress.value} className={cn("h-1.5 max-w-56 flex-1", manualProgressTone)} />
          </div>
        ) : null}
      </div>
      {activeTab === "manual" ? (
        <div className="flex w-full flex-wrap items-center justify-end gap-2 xl:w-auto">
          <Input value={manualTemplateName} onChange={(event) => onManualTemplateNameChange(event.target.value)} placeholder="Template name" aria-label="Template name" className="h-8 min-w-0 flex-1 bg-background sm:w-56 sm:flex-none" />
          <Button type="button" variant="outline" size="sm" onClick={openManualChecklist} aria-label="Checklist"><CheckSquareIcon data-icon="inline-start" />Checklist</Button>
          <Button type="button" variant="outline" size="sm" onClick={openSectionBuilder} aria-label="Add a section"><PlusIcon data-icon="inline-start" />Add a section</Button>
          <Button type="submit" form="project-charter-form" size="sm" className="bg-[var(--brand-green-3)] text-white hover:bg-[var(--brand-green-4)]"><CheckCircle2Icon data-icon="inline-start" />Save</Button>
        </div>
      ) : (
        <Button type="button" size="icon-sm" variant="outline" className="ml-auto shrink-0" onClick={onOpenChecklist} aria-label="Open document checklist">
          <CheckSquareIcon />
        </Button>
      )}
    </div>
  )
}

function AiWorkspace({
  busy,
  onGeneratePackage,
  onGenerateCharter,
  onEditSection,
  draftKey,
  checklistOpen,
  onChecklistOpenChange,
}: {
  busy: boolean
  onGeneratePackage: (files: FileList | null, projectName: string, details: string) => Promise<void>
  onGenerateCharter: (data: ProjectCharterData) => Promise<void>
  onEditSection: (section: SectionId) => void
  draftKey: string
  checklistOpen: boolean
  onChecklistOpenChange: (open: boolean) => void
}) {
  const [draft, setDraft] = useState<ProjectCharterData>(() => loadProjectCharterDraft(draftKey))
  const [attachments, setAttachments] = useState<ChatAttachment[]>([])
  const [chatGenerating, setChatGenerating] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "initial-user",
      role: "user",
      content: "Create the Project Charter and PMO package from the uploaded project evidence.",
    },
    {
      id: "initial-ai",
      role: "assistant",
      content: "I will read the selected files and notes, extract the required Project Charter fields, identify missing checklist items, and keep the preview synchronized with the manual review document.",
    },
  ])
  const issues = useMemo(() => validateProjectCharter(draft), [draft])
  const planTasks = useMemo(() => buildProjectCharterPlan(draft, issues), [draft, issues])
  const suggestions = [
    {
      title: "Summarize evidence",
      label: "for the Project Charter",
      action: "Summarize the uploaded evidence for the Project Charter.",
    },
    {
      title: "Find missing fields",
      label: "sponsor, scope, budget, risk",
      action: "Find missing sponsor, scope, budget, risk, and timeline fields.",
    },
    {
      title: "Draft follow-ups",
      label: "before generating",
      action: "Draft PM follow-up questions before generating the package.",
    },
    {
      title: "Generate package",
      label: "from files and notes",
      action: "Generate the PMO package using the attached source files and the current Project Charter draft.",
    },
  ]

  useEffect(() => {
    const sync = (event?: Event) => {
      const key = event instanceof StorageEvent ? event.key : (event as CustomEvent<{ draftKey?: string }> | undefined)?.detail?.draftKey
      if (!key || key === draftKey) setDraft(loadProjectCharterDraft(draftKey))
    }
    sync()
    window.addEventListener("pmo-project-charter-draft", sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener("pmo-project-charter-draft", sync)
      window.removeEventListener("storage", sync)
    }
  }, [draftKey])

  async function sendChatMessage({ input, attachments: sentAttachments }: { input: string; attachments: ChatAttachment[] }) {
    const messageText = input || `Use ${sentAttachments.length} attached source file${sentAttachments.length === 1 ? "" : "s"} for PMO generation.`
    const files = fileListFromChatAttachments(sentAttachments)
    const projectName = draft.projectBasics.projectName.trim()
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: messageText,
      attachments: sentAttachments,
    }

    setMessages((current) => [...current, userMessage, {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "I am sending this intake to the document automation workflow and checking the Project Charter requirements against the source evidence.",
    }])
    setChatGenerating(true)
    try {
      await onGeneratePackage(files, projectName, messageText)
    } finally {
      setChatGenerating(false)
    }
  }

  return (
    <div className="grid h-full w-full min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] overflow-y-auto bg-background lg:grid-cols-2 lg:overflow-hidden">
      <section className="flex h-[calc(100dvh-7rem)] min-h-[32rem] min-w-0 flex-col border-b lg:h-auto lg:min-h-0 lg:border-r lg:border-b-0">
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          <div className="mb-4">
            <AgentPlan tasks={planTasks} title="Project Charter progress" />
          </div>
          <div className="flex flex-col gap-3">
            {messages.map((message) => (
              <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[88%] rounded-lg px-4 py-3 text-sm leading-6 shadow-sm",
                  message.role === "user" ? "bg-primary text-primary-foreground" : "border bg-background"
                )}>
                  <p className={cn("mb-1 text-xs font-semibold", message.role === "user" ? "text-primary-foreground/80" : "text-primary")}>{message.role === "user" ? "Project manager" : "PMO AI"}</p>
                  <p>{message.content}</p>
                  {message.attachments?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {message.attachments.map((attachment) => <Badge key={attachment.id} variant={message.role === "user" ? "secondary" : "outline"}>{attachment.name}</Badge>)}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="shrink-0 border-t bg-muted/30 p-3 sm:p-4">
          <MultimodalAIChatInput
            chatId="project-intake"
            messages={messages}
            attachments={attachments}
            setAttachments={setAttachments}
            onSendMessage={sendChatMessage}
            onStopGenerating={() => setChatGenerating(false)}
            isGenerating={busy || chatGenerating}
            canSend
            selectedVisibilityType="private"
            suggestedActions={suggestions}
            alwaysShowSuggestions
            onFilesRejected={(_, reason) => toast.warning(reason)}
          />
        </div>
      </section>
      <section data-ai-document-preview className="h-[calc(100dvh-7rem)] min-h-[32rem] min-w-0 lg:h-auto lg:min-h-0">
        <CharterPreviewPanel busy={busy} onGenerate={onGenerateCharter} draftKey={draftKey} compact onEditSection={onEditSection} checklistOpen={checklistOpen} onChecklistOpenChange={onChecklistOpenChange} />
      </section>
    </div>
  )
}

function ManualWorkspace({
  busy,
  onGenerateCharter,
  initialSection,
  saveTemplateName,
  draftKey,
  aiDraftKey,
  projectName,
  onSaved,
  onProgressChange,
  blankTemplate,
}: {
  busy: boolean
  onGenerateCharter: (data: ProjectCharterData) => Promise<void>
  initialSection?: SectionId | null
  saveTemplateName: string
  draftKey: string
  aiDraftKey: string
  projectName: string
  onSaved: () => void
  onProgressChange: (progress: ManualFormProgress) => void
  blankTemplate?: boolean
}) {
  return (
    <div className="h-full min-h-0 overflow-hidden bg-background">
      <ProjectCharterForm busy={busy} onGenerate={onGenerateCharter} draftKey={draftKey} aiDraftKey={aiDraftKey} initialProjectName={projectName} initialSection={initialSection || undefined} saveTemplateName={saveTemplateName} blankTemplate={blankTemplate} onSaveComplete={onSaved} onProgressChange={onProgressChange} />
    </div>
  )
}

function WorkspaceView({
  busy,
  onGeneratePackage,
  onGenerateCharter,
  activeTab,
  onTabChange,
  onEditSection,
  targetSection,
  templateName,
  projectName,
  draftKey,
  aiDraftKey,
  manualOnly = false,
  onSaved,
  blankTemplate = false,
}: {
  busy: boolean
  onGeneratePackage: (files: FileList | null, projectName: string, details: string) => Promise<void>
  onGenerateCharter: (data: ProjectCharterData) => Promise<void>
  activeTab: WorkspaceTab
  onTabChange: (tab: WorkspaceTab) => void
  onEditSection: (section: SectionId) => void
  targetSection: SectionId | null
  templateName: string
  projectName: string
  draftKey: string
  aiDraftKey: string
  manualOnly?: boolean
  onSaved?: () => void
  blankTemplate?: boolean
}) {
  const [previewChecklistOpen, setPreviewChecklistOpen] = useState(false)
  const [manualTemplateName, setManualTemplateName] = useState(templateName)
  const [manualProgress, setManualProgress] = useState<ManualFormProgress>({ current: 1, total: 9, value: 11 })
  useEffect(() => setManualTemplateName(templateName), [templateName])
  const changeTab = (tab: WorkspaceTab) => {
    setPreviewChecklistOpen(false)
    onTabChange(tab)
  }

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 flex-col bg-background">
      <WorkspaceTabsHeader activeTab={activeTab} onTabChange={changeTab} onOpenChecklist={() => setPreviewChecklistOpen(true)} manualProgress={manualProgress} manualTemplateName={manualTemplateName} onManualTemplateNameChange={setManualTemplateName} manualOnly={manualOnly} />
      <div className="min-h-0 flex-1">
      {activeTab === "ai" ? (
        <AiWorkspace
          busy={busy}
          onGeneratePackage={onGeneratePackage}
          onGenerateCharter={onGenerateCharter}
          onEditSection={onEditSection}
          draftKey={draftKey}
          checklistOpen={previewChecklistOpen}
          onChecklistOpenChange={setPreviewChecklistOpen}
        />
      ) : (
        <ManualWorkspace
          busy={busy}
          onGenerateCharter={onGenerateCharter}
          initialSection={targetSection}
          saveTemplateName={manualTemplateName}
          draftKey={draftKey}
          aiDraftKey={aiDraftKey}
          projectName={projectName}
          onSaved={() => onSaved ? onSaved() : changeTab("ai")}
          onProgressChange={setManualProgress}
          blankTemplate={blankTemplate}
        />
      )}
      </div>
    </div>
  )
}

function TemplatesView({ onOpenTemplate, onCreateTemplate }: { onOpenTemplate: (template: TemplateDocument, saved?: SavedUserTemplate) => void; onCreateTemplate: () => void }) {
  const [savedTemplates, setSavedTemplates] = useState<SavedUserTemplate[]>(() => readUserTemplates())
  const projectCharter = generatedDocuments.find((document) => document.label === "Project Charter") || generatedDocuments[3]

  useEffect(() => {
    const sync = () => setSavedTemplates(readUserTemplates())
    window.addEventListener("pmo-user-templates-updated", sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener("pmo-user-templates-updated", sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  const rows: TemplateLibraryRow[] = [{
    id: "project-charter",
    name: "Project Charter",
    description: "Nine-section charter form and AI-assisted document generation workflow.",
    format: "Word",
    sections: "9 sections",
    source: "System template",
    updatedAt: "Ready",
    template: projectCharter,
  }, ...savedTemplates.map((saved) => ({
    id: saved.id,
    name: saved.name,
    description: `User custom version of ${saved.baseTemplate || "Project Charter"}.`,
    format: "Word",
    sections: "Custom",
    source: "Saved by user",
    updatedAt: dateTime.format(new Date(saved.updatedAt)),
    template: projectCharter,
    saved,
  }))]

  return (
    <div data-templates className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Templates</h2>
          <p className="mt-1 text-sm text-muted-foreground">Reusable PMO document templates available for project teams.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={onCreateTemplate}>
            <PlusIcon data-icon="inline-start" />
            Create a template
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
          <Table className="min-w-[48rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Template</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Coverage</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer hover:bg-muted/60"
                  onClick={() => onOpenTemplate(row.template, row.saved)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      onOpenTemplate(row.template, row.saved)
                    }
                  }}
                >
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <OfficeFileIcon fileName={row.template.fileName} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{row.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{row.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{row.format}</TableCell>
                  <TableCell>{row.sections}</TableCell>
                  <TableCell className="text-muted-foreground">{row.source}</TableCell>
                  <TableCell className="text-muted-foreground">{row.updatedAt}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
      </div>
    </div>
  )
}

function storyValue(value: unknown, fallback = "Not captured") {
  if (typeof value === "string") return value.trim() || fallback
  if (Array.isArray(value)) {
    const items = value.map((item) => {
      if (typeof item === "string") return item.trim()
      if (item && typeof item === "object") return Object.values(item).map((part) => String(part || "").trim()).filter(Boolean).join(" / ")
      return ""
    }).filter(Boolean)
    return items.length ? items.join("; ") : fallback
  }
  return fallback
}

function deriveRagStatus(data: ProjectCharterData, issues: ValidationIssue[]) {
  const highRisk = data.risksAssumptionsConstraints.risks.some((risk) => ["High", "Critical"].includes(risk.impact) || risk.probability === "High")
  if (highRisk || issues.length > 8) return "Red"
  if (issues.length > 0) return "Amber"
  return "Green"
}

function nextMilestones(data: ProjectCharterData) {
  return data.timeline.milestones
    .filter((milestone) => milestone.milestoneName.trim())
    .map((milestone) => `${milestone.milestoneName}${milestone.targetDate ? ` (${milestone.targetDate})` : ""}`)
    .slice(0, 3)
}

const lifecycleSteps = ["Intake", "Business Case", "Charter", "Kickoff", "Execution", "Status Reporting", "Closure"]

function progressFromIssues(issues: ValidationIssue[]) {
  return Math.max(0, Math.min(100, Math.round(((24 - issues.length) / 24) * 100)))
}

function projectPhase(data: ProjectCharterData) {
  const milestonePhase = data.timeline.milestones.find((milestone) => milestone.status === "In Progress")?.phase || data.timeline.milestones.find((milestone) => milestone.phase)?.phase
  if (milestonePhase) return milestonePhase
  if (data.projectBasics.projectName.trim() && data.businessCase.businessNeed.trim()) return "Charter"
  if (data.projectBasics.projectName.trim()) return "Intake"
  return "Not started"
}

function lifecycleIndex(phase: string) {
  const normalized = phase.toLowerCase()
  if (normalized.includes("business")) return 1
  if (normalized.includes("charter")) return 2
  if (normalized.includes("kick")) return 3
  if (normalized.includes("execution") || normalized.includes("build") || normalized.includes("deploy")) return 4
  if (normalized.includes("status")) return 5
  if (normalized.includes("close")) return 6
  return 0
}

function healthBadge(needsAttention: boolean) {
  return needsAttention ? "Needs attention" : "On track"
}

function hasHighRisk(data: ProjectCharterData) {
  return data.risksAssumptionsConstraints.risks.some((risk) => ["High", "Critical"].includes(risk.impact) || risk.probability === "High")
}

function buildAttentionItems(data: ProjectCharterData, issues: ValidationIssue[], sourceFiles: ProjectSourceFile[]) {
  const items = [
    !sourceFiles.length ? "No source files are attached to support the project story." : "",
    !data.descriptionAndBenefits.projectDescription.trim() ? "Project description is missing for collaborator context." : "",
    !data.projectBasics.projectSponsors.length ? "Sponsor is not captured." : "",
    !data.projectBasics.assignedProjectManager.trim() ? "Project manager is not captured." : "",
    !data.projectBasics.proposedEndDate.trim() ? "Target end date is missing." : "",
    !nextMilestones(data).length ? "Next milestone or decision point is missing." : "",
    ...data.risksAssumptionsConstraints.risks
      .filter((risk) => risk.risk.trim() && (["High", "Critical"].includes(risk.impact) || risk.probability === "High"))
      .map((risk) => `High risk: ${risk.risk}`),
    ...issues.slice(0, 4).map((issue) => `Missing field: ${issue.label}`),
  ].filter(Boolean)
  return items.length ? items.slice(0, 8) : ["No major blockers detected from the captured project details."]
}

function documentStatus(document: TemplateDocument, data: ProjectCharterData, issues: ValidationIssue[], sourceFiles: ProjectSourceFile[]) {
  const source = sourceFiles.find((file) => {
    const name = file.name.toLowerCase()
    return name.includes(cleanDocumentName(document.fileName).toLowerCase()) || name.includes(document.label.toLowerCase()) || name.includes(document.fileName.toLowerCase())
  })
  if (document.label === "Project Charter" && issues.length) return { status: "AI issues", source }
  if (source) {
    const uploaded = new Date(source.uploadedAt).getTime()
    const old = Number.isFinite(uploaded) && Date.now() - uploaded > 1000 * 60 * 60 * 24 * 30
    return { status: old ? "Outdated" : "Completed", source }
  }
  if (document.label === "Project Charter" && data.projectBasics.projectName.trim()) return { status: "In progress", source }
  return { status: "Missing", source }
}

function ProjectDetailsPanel({ projectName, sourceFiles, draftKey }: { projectName: string; sourceFiles: ProjectSourceFile[]; draftKey: string }) {
  const [draft, setDraft] = useState<ProjectCharterData>(() => loadProjectCharterDraft(draftKey))
  const issues = useMemo(() => validateProjectCharter(draft), [draft])
  const projectTitle = draft.projectBasics.projectName.trim() || projectName
  const phase = projectPhase(draft)
  const phaseIndex = lifecycleIndex(phase)
  const progress = progressFromIssues(issues)
  const status = deriveRagStatus(draft, issues)
  const description = draft.descriptionAndBenefits.projectDescription.trim() || draft.businessCase.projectPurpose.trim()
  const summary = description || `${projectTitle} is being shaped from the available PMO source files. Add a project description and source evidence so AI can explain the purpose, business value, and next action in plain language.`
  const nextAction = nextMilestones(draft)[0] || issues[0]?.label || "Confirm the project description, owner, sponsor, target date, and source documents."
  const collaborators = useMemo(() => {
    const names = [
      ...draft.projectBasics.projectSponsors,
      draft.projectBasics.assignedProjectManager,
      ...draft.projectBasics.buProjectLeads,
      ...draft.stakeholders.keyStakeholders.map((stakeholder) => stakeholder.name),
    ].map((name) => name.trim()).filter(Boolean)
    return Array.from(new Set(names)).slice(0, 8)
  }, [draft])
  const upcoming = nextMilestones(draft)
  const highRisks = draft.risksAssumptionsConstraints.risks
    .filter((risk) => risk.risk.trim())
    .map((risk) => `${risk.risk}${risk.impact ? ` (${risk.impact})` : ""}`)
    .slice(0, 3)
  const passportFields = [
    { label: "Category", value: storyValue(draft.projectBasics.projectType) },
    { label: "Phase", value: phase },
    { label: "Status", value: status },
    { label: "Progress", value: `${progress}%` },
    { label: "Sponsor", value: storyValue(draft.projectBasics.projectSponsors) },
    { label: "Project manager", value: storyValue(draft.projectBasics.assignedProjectManager) },
    { label: "Start date", value: storyValue(draft.projectBasics.proposedStartDate) },
    { label: "Target end", value: storyValue(draft.projectBasics.proposedEndDate) },
    { label: "Last updated", value: dateTime.format(new Date()) },
  ]
  const health = [
    { label: "Schedule", value: healthBadge(!draft.projectBasics.proposedEndDate.trim() || draft.timeline.milestones.some((milestone) => milestone.status === "Delayed")) },
    { label: "Budget", value: healthBadge(!draft.budget.budgetEstimate.trim() && !draft.budget.authorizedBudget.trim()) },
    { label: "Scope", value: healthBadge(!draft.scopeAndRequirements.projectScope.trim() && !draft.scopeAndRequirements.inScope.length) },
    { label: "Risks", value: healthBadge(hasHighRisk(draft)) },
    { label: "Issues", value: healthBadge(issues.length > 0) },
    { label: "Stakeholders", value: healthBadge(!draft.projectBasics.projectSponsors.length || !draft.projectBasics.assignedProjectManager.trim()) },
    { label: "Benefits", value: healthBadge(!draft.descriptionAndBenefits.expectedBenefits.length && !draft.descriptionAndBenefits.businessValue.trim()) },
  ]
  const attentionItems = buildAttentionItems(draft, issues, sourceFiles)
  const fiveAnswers = [
    { question: "What is it?", answer: summary },
    { question: "Why matters?", answer: storyValue(draft.businessCase.businessNeed || draft.businessCase.projectPurpose || draft.descriptionAndBenefits.businessValue) },
    { question: "Healthy?", answer: `${status}, ${progress}% complete` },
    { question: "Blocking?", answer: attentionItems[0] || "No blockers detected" },
    { question: "Next?", answer: nextAction },
  ]
  const collaboratorNotes = [
    { label: "Why this project exists", value: storyValue(draft.businessCase.businessNeed || draft.businessCase.projectPurpose) },
    { label: "Expected value", value: storyValue(draft.descriptionAndBenefits.expectedBenefits.length ? draft.descriptionAndBenefits.expectedBenefits : draft.descriptionAndBenefits.businessValue) },
    { label: "Scope", value: storyValue(draft.scopeAndRequirements.inScope.length ? draft.scopeAndRequirements.inScope : draft.scopeAndRequirements.projectScope) },
    { label: "Next steps", value: storyValue(upcoming.length ? upcoming : draft.successCriteria.successCriteria) },
    { label: "Watch items", value: storyValue(highRisks.length ? highRisks : issues.slice(0, 3).map((issue) => issue.label)) },
  ]
  const raidRows = [
    ...draft.risksAssumptionsConstraints.risks.filter((risk) => risk.risk.trim()).map((risk) => ({ type: "Risk", text: risk.risk, owner: "", status: risk.impact || risk.probability || "Open" })),
    ...draft.risksAssumptionsConstraints.assumptions.filter(Boolean).map((assumption) => ({ type: "Assumption", text: assumption, owner: "", status: "Tracked" })),
    ...draft.risksAssumptionsConstraints.constraints.filter((constraint) => constraint.constraint.trim()).map((constraint) => ({ type: "Dependency", text: constraint.constraint, owner: "", status: constraint.impact || "Open" })),
  ]

  useEffect(() => {
    const sync = (event?: Event) => {
      const key = event instanceof StorageEvent ? event.key : (event as CustomEvent<{ draftKey?: string }> | undefined)?.detail?.draftKey
      if (!key || key === draftKey) setDraft(loadProjectCharterDraft(draftKey))
    }
    sync()
    window.addEventListener("pmo-project-charter-draft", sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener("pmo-project-charter-draft", sync)
      window.removeEventListener("storage", sync)
    }
  }, [draftKey])

  return (
    <section className="flex h-full min-h-0 flex-col bg-background">
      <div className="shrink-0 border-b px-4 py-4 lg:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{projectTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Project passport for collaborators and PMO reviewers.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Badge variant="secondary">{status}</Badge>
            <Badge variant={issues.length ? "outline" : "secondary"}>{issues.length ? `${issues.length} gaps` : "Complete"}</Badge>
          </div>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {passportFields.map((item) => (
            <div key={item.label} className="min-w-0 border-b pb-2">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 truncate text-sm font-medium">{item.value}</dd>
            </div>
          ))}
        </dl>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {fiveAnswers.map((item) => (
            <div key={item.question} className="min-w-0 border-b pb-2">
              <dt className="text-xs font-medium text-muted-foreground">{item.question}</dt>
              <dd className="mt-1 line-clamp-2 text-sm">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:px-5">
        <div className="flex flex-col gap-5">
          <section className="border-b pb-4">
            <h3 className="text-sm font-semibold">AI Project Summary</h3>
            <p className="mt-2 text-sm leading-6 text-foreground">{summary}</p>
            <p className="mt-2 text-sm"><span className="font-medium">Next important action:</span> {nextAction}</p>
          </section>

          <section className="border-b pb-4">
            <h3 className="text-sm font-semibold">Project Health Snapshot</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {health.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3 border-b pb-2 text-sm">
                  <span className="text-muted-foreground">{item.label}</span>
                  <Badge variant={item.value === "On track" ? "secondary" : "outline"}>{item.value}</Badge>
                </div>
              ))}
            </div>
          </section>

          <section className="border-b pb-4">
            <h3 className="text-sm font-semibold">Lifecycle Progress</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {lifecycleSteps.map((step, index) => (
                <Badge key={step} variant={index <= phaseIndex ? "secondary" : "outline"}>{step}</Badge>
              ))}
            </div>
          </section>

          <section className="border-b pb-4">
            <h3 className="text-sm font-semibold">Needs Attention</h3>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {attentionItems.map((item) => <li key={item} className="border-b pb-2 last:border-b-0">{item}</li>)}
            </ul>
          </section>

          <Tabs defaultValue="overview" className="min-w-0">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="raid">RAID</TabsTrigger>
              <TabsTrigger value="stakeholders">Stakeholders</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="ai">AI Insights</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="mt-4">
              <dl className="flex flex-col gap-3">
                {collaboratorNotes.map((item) => (
                  <div key={item.label} className="border-b pb-3 last:border-b-0">
                    <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
                    <dd className={cn("mt-1 line-clamp-3 text-sm leading-6", item.value === "Not captured" ? "text-muted-foreground" : "text-foreground")}>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </TabsContent>
            <TabsContent value="timeline" className="mt-4">
              <Table>
                <TableHeader><TableRow><TableHead>Phase</TableHead><TableHead>Milestone</TableHead><TableHead>Target</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {draft.timeline.milestones.filter((milestone) => milestone.milestoneName.trim()).map((milestone, index) => (
                    <TableRow key={`${milestone.milestoneName}-${index}`}><TableCell>{storyValue(milestone.phase)}</TableCell><TableCell>{milestone.milestoneName}</TableCell><TableCell>{storyValue(milestone.targetDate)}</TableCell><TableCell>{storyValue(milestone.status)}</TableCell></TableRow>
                  ))}
                  {!draft.timeline.milestones.some((milestone) => milestone.milestoneName.trim()) ? <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No timeline milestones captured.</TableCell></TableRow> : null}
                </TableBody>
              </Table>
            </TabsContent>
            <TabsContent value="raid" className="mt-4">
              <Table>
                <TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Item</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {raidRows.map((row, index) => <TableRow key={`${row.type}-${index}`}><TableCell>{row.type}</TableCell><TableCell>{row.text}</TableCell><TableCell>{row.status}</TableCell></TableRow>)}
                  {!raidRows.length ? <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">No RAID items captured.</TableCell></TableRow> : null}
                </TableBody>
              </Table>
            </TabsContent>
            <TabsContent value="stakeholders" className="mt-4">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Collaborators</h3>
                  {collaborators.length ? <CollaboratorStack names={collaborators} /> : null}
                </div>
                <Table>
                  <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Department</TableHead><TableHead>Influence</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {draft.stakeholders.keyStakeholders.filter((stakeholder) => stakeholder.name.trim()).map((stakeholder) => (
                      <TableRow key={`${stakeholder.name}-${stakeholder.role}`}><TableCell>{stakeholder.name}</TableCell><TableCell>{storyValue(stakeholder.role)}</TableCell><TableCell>{storyValue(stakeholder.department)}</TableCell><TableCell>{storyValue(stakeholder.influence)}</TableCell></TableRow>
                    ))}
                    {!draft.stakeholders.keyStakeholders.some((stakeholder) => stakeholder.name.trim()) ? <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No stakeholders captured.</TableCell></TableRow> : null}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="documents" className="mt-4">
              <Table>
                <TableHeader><TableRow><TableHead>PMO document</TableHead><TableHead>Status</TableHead><TableHead>Source</TableHead></TableRow></TableHeader>
                <TableBody>
                  {generatedDocuments.map((document) => {
                    const result = documentStatus(document, draft, issues, sourceFiles)
                    return <TableRow key={document.fileName}><TableCell>{document.label}</TableCell><TableCell><Badge variant={result.status === "Completed" ? "secondary" : "outline"}>{result.status}</Badge></TableCell><TableCell className="text-muted-foreground">{result.source?.name || "Not attached"}</TableCell></TableRow>
                  })}
                </TableBody>
              </Table>
            </TabsContent>
            <TabsContent value="ai" className="mt-4">
              <div className="flex flex-col gap-3 text-sm leading-6">
                <p><span className="font-medium">Health explanation:</span> {status === "Green" ? "Captured information indicates the project is broadly on track." : "AI sees gaps or risk signals that need review before leadership can rely on the project story."}</p>
                <p><span className="font-medium">Missing fields:</span> {issues.length ? issues.slice(0, 8).map((issue) => issue.label).join(", ") : "No required gaps detected."}</p>
                <p><span className="font-medium">Cross-file check:</span> {sourceFiles.length > 1 ? "Multiple source files are available for comparison." : "Attach more PMO source files to compare conflicts across documents."}</p>
                <p><span className="font-medium">Recommended next action:</span> {nextAction}</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </section>
  )
}

function openOfficeTemplate(template: TemplateDocument) {
  const absoluteUrl = `${window.location.origin}/sample/${encodeURIComponent(template.fileName)}`
  const extension = template.fileName.split(".").pop()?.toLowerCase()
  const protocol = extension === "docx" ? "ms-word:ofe|u|" : extension === "xlsx" ? "ms-excel:ofe|u|" : extension === "pptx" ? "ms-powerpoint:ofe|u|" : extension === "vsdx" ? "ms-visio:ofe|u|" : ""
  if (protocol) {
    window.location.href = `${protocol}${absoluteUrl}`
    toast.success("Opening desktop Office", { description: `${template.label} is being opened from the project template list.` })
  } else {
    window.open(absoluteUrl, "_blank", "noopener,noreferrer")
  }
}

function ProjectProgressSheet({ open, onOpenChange, projectName, template, progress, collaborators }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectName: string
  template: TemplateDocument | null
  progress: number
  collaborators: string[]
}) {
  const now = new Date()
  const logs = [
    { title: "Sponsor approval requested", actor: "Project Manager", detail: "Approval package routed for sponsor review.", time: dateTime.format(new Date(now.getTime() - 1000 * 60 * 35)) },
    { title: "Requirements section completed", actor: "Business Analyst", detail: "Scope, assumptions, and stakeholder inputs marked complete.", time: dateTime.format(new Date(now.getTime() - 1000 * 60 * 90)) },
    { title: "Source evidence reviewed", actor: "PMO AI", detail: "Uploaded source files checked against selected document templates.", time: dateTime.format(new Date(now.getTime() - 1000 * 60 * 150)) },
  ]
  const completedSections = [
    { section: "Project basics", owner: "Project Manager", completedAt: dateTime.format(new Date(now.getTime() - 1000 * 60 * 220)) },
    { section: "Stakeholders", owner: collaborators[0] || "Sponsor", completedAt: dateTime.format(new Date(now.getTime() - 1000 * 60 * 180)) },
    { section: "Source files", owner: "PMO AI", completedAt: dateTime.format(new Date(now.getTime() - 1000 * 60 * 150)) },
  ]
  const history = collaborators.length ? collaborators.map((name, index) => ({
    name,
    action: index === 0 ? "Created project workspace" : index === 1 ? "Reviewed approval request" : "Updated project evidence",
    time: dateTime.format(new Date(now.getTime() - 1000 * 60 * (45 + index * 28))),
  })) : [{ name: "Project Manager", action: "Created project workspace", time: dateTime.format(now) }]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col gap-0 sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{template ? `${template.label} progress` : "Progress details"}</SheetTitle>
          <SheetDescription>{projectName} / {progress}% complete with approval, section, and collaborator history.</SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
          <div className="flex flex-col gap-5">
            <section>
              <h3 className="text-sm font-semibold">Approval logs</h3>
              <div className="mt-3 flex flex-col gap-3">
                {logs.map((log) => (
                  <div key={log.title} className="rounded-md border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium">{log.title}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{log.time}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{log.detail}</p>
                    <p className="mt-2 text-xs">{log.actor}</p>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-sm font-semibold">Completed sections</h3>
              <div className="mt-3 flex flex-col gap-2">
                {completedSections.map((item) => (
                  <div key={item.section} className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                    <span className="font-medium">{item.section}</span>
                    <span className="text-right text-xs text-muted-foreground">{item.owner}<br />{item.completedAt}</span>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-sm font-semibold">Collaborator history</h3>
              <div className="mt-3 flex flex-col gap-2">
                {history.map((item) => (
                  <div key={`${item.name}-${item.action}`} className="flex items-center gap-3 rounded-md border p-3">
                    <Avatar><AvatarFallback>{initials(item.name)}</AvatarFallback></Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.action}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{item.time}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}

function ProjectTemplatesView({ projectName, sourceFiles }: {
  projectName: string
  sourceFiles: ProjectSourceFile[]
}) {
  const [uploadedSourceFiles, setUploadedSourceFiles] = useState<ProjectSourceFile[]>([])
  const baseSourceFiles: DisplaySourceFile[] = sourceFiles.length ? sourceFiles : referenceSourceFiles
  const displayedSourceFiles: DisplaySourceFile[] = [...baseSourceFiles, ...uploadedSourceFiles]
  const [filesGenerated, setFilesGenerated] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [progressTemplate, setProgressTemplate] = useState<{ template: TemplateDocument; progress: number } | null>(null)
  const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(() => new Set(generatedDocuments.map((template) => template.fileName)))
  const [selectedSources, setSelectedSources] = useState<Set<string>>(() => new Set(baseSourceFiles.map((file) => file.name)))
  const collaborators = projectCollaborators(projectName, "Project workspace")
  const selectedSourceRows = displayedSourceFiles.filter((file) => selectedSources.has(file.name))
  const templateRows = useMemo(() => generatedDocuments.map((template) => ({
    template,
    progress: templateProgress(projectName, template, selectedSourceRows),
  })).filter(({ template }) => selectedTemplates.has(template.fileName)), [projectName, selectedSourceRows, selectedTemplates])

  const toggleTemplate = (fileName: string, checked: boolean) => {
    setSelectedTemplates((current) => {
      const next = new Set(current)
      if (checked) next.add(fileName)
      else next.delete(fileName)
      return next
    })
  }

  const toggleSource = (fileName: string, checked: boolean) => {
    setSelectedSources((current) => {
      const next = new Set(current)
      if (checked) next.add(fileName)
      else next.delete(fileName)
      return next
    })
  }

  const addProjectSourceFiles = (files: FileList | null) => {
    const incoming = Array.from(files || [])
    if (!incoming.length) return
    const uploadedAt = new Date().toISOString()
    const nextFiles = incoming.map((file) => ({ name: file.name, size: file.size, uploadedAt }))
    setUploadedSourceFiles((current) => {
      const existing = new Set([...baseSourceFiles, ...current].map((file) => `${file.name}:${file.size}`))
      return [...current, ...nextFiles.filter((file) => !existing.has(`${file.name}:${file.size}`))]
    })
    setSelectedSources((current) => {
      const next = new Set(current)
      nextFiles.forEach((file) => next.add(file.name))
      return next
    })
    toast.success("Source files added", { description: `${incoming.length} file${incoming.length === 1 ? "" : "s"} selected for ${projectName}.` })
  }

  return (
    <div data-project-templates className="h-[calc(100dvh-4rem)] min-h-0 bg-background">
      {!filesGenerated ? (
        <div className="flex h-full items-center justify-center p-6">
          <div className="flex max-w-md flex-col items-center gap-4 text-center">
            <div className="flex size-14 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <FileTextIcon />
            </div>
            <h2 className="text-2xl font-semibold">{projectName}</h2>
            <Button type="button" size="lg" onClick={() => setFilesGenerated(true)}>
              <FileTextIcon data-icon="inline-start" />
              Generate files
            </Button>
            <Button type="button" variant="outline" onClick={() => setSettingsOpen(true)}>
              <Settings2Icon data-icon="inline-start" />
              Project settings
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 lg:px-6">
            <div>
              <h2 className="text-lg font-semibold">Generated templates</h2>
              <p className="text-sm text-muted-foreground">{selectedTemplates.size} templates / {selectedSourceRows.length} source files selected</p>
            </div>
            <Button type="button" variant="outline" onClick={() => setSettingsOpen(true)}>
              <Settings2Icon data-icon="inline-start" />
              Project settings
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-4 lg:p-6">
            <Table className="min-w-[40rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Template</TableHead>
                <TableHead>Progress</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templateRows.map(({ template, progress }) => (
                <TableRow
                  key={template.fileName}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer hover:bg-muted/60"
                  onClick={() => openOfficeTemplate(template)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      openOfficeTemplate(template)
                    }
                  }}
                >
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <OfficeFileIcon fileName={template.fileName} />
                      <p className="truncate font-medium">{template.label}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <button type="button" onClick={(event) => { event.stopPropagation(); setProgressTemplate({ template, progress }) }} aria-label={`Open ${template.label} progress details`}>
                      <CircularProgress value={progress} label={`${template.label} progress`} size="sm" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
              {!templateRows.length ? <TableRow><TableCell colSpan={2} className="py-10 text-center text-muted-foreground">No templates selected. Use Project settings to choose default templates.</TableCell></TableRow> : null}
            </TableBody>
          </Table>
          </div>
        </div>
      )}
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent className="flex flex-col gap-0 sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Project settings</SheetTitle>
            <SheetDescription>Select the default templates and source files required for this project.</SheetDescription>
          </SheetHeader>
          <ScrollArea className="min-h-0 flex-1 px-4 pb-4">
            <div className="flex flex-col gap-6">
              <section>
                <h3 className="text-sm font-semibold">Default templates</h3>
                <div className="mt-3 flex flex-col gap-2">
                  {generatedDocuments.map((template) => (
                    <label key={template.fileName} className="flex items-center gap-3 rounded-md border p-3 text-sm">
                      <Checkbox checked={selectedTemplates.has(template.fileName)} onCheckedChange={(checked) => toggleTemplate(template.fileName, checked === true)} />
                      <OfficeFileIcon fileName={template.fileName} />
                      <span className="min-w-0 flex-1 truncate">{template.label}</span>
                    </label>
                  ))}
                </div>
              </section>
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Source files</h3>
                  <Button type="button" size="sm" variant="outline" asChild>
                    <label htmlFor="project-settings-source-upload" className="cursor-pointer">
                      <UploadIcon data-icon="inline-start" />
                      Upload files
                    </label>
                  </Button>
                  <Input
                    id="project-settings-source-upload"
                    className="sr-only"
                    type="file"
                    accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx,.vsd,.vsdx,.pdf"
                    multiple
                    onChange={(event) => {
                      addProjectSourceFiles(event.target.files)
                      event.target.value = ""
                    }}
                  />
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  {displayedSourceFiles.map((file) => (
                    <label key={`${file.name}-${file.uploadedAt}`} className="flex items-center gap-3 rounded-md border p-3 text-sm">
                      <Checkbox checked={selectedSources.has(file.name)} onCheckedChange={(checked) => toggleSource(file.name, checked === true)} />
                      <OfficeFileIcon fileName={file.name} />
                      <span className="min-w-0 flex-1 truncate">{file.name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(file.size) || "Reference"}</span>
                    </label>
                  ))}
                </div>
              </section>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
      <ProjectProgressSheet open={Boolean(progressTemplate)} onOpenChange={(open) => !open && setProgressTemplate(null)} projectName={projectName} template={progressTemplate?.template || null} progress={progressTemplate?.progress || 0} collaborators={collaborators} />
    </div>
  )
}

function ProjectActionsMenu({ project, onArchive, onDelete }: {
  project: ProjectRow
  onArchive: (project: ProjectRow) => void
  onDelete: (project: ProjectRow) => void
}) {
  const [inviteOpen, setInviteOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [inviteText, setInviteText] = useState("")
  const [approvalRequired, setApprovalRequired] = useState(true)
  const [notifyChanges, setNotifyChanges] = useState(true)

  const submitInvite = () => {
    const people = inviteText.split(/[,;\n]/).map((value) => value.trim()).filter(Boolean)
    if (!people.length) {
      toast.warning("Add at least one collaborator", { description: "Enter an email or name before sending the invitation." })
      return
    }
    setInviteOpen(false)
    setInviteText("")
    toast.success("Invitation request created", { description: `${people.length} collaborator${people.length === 1 ? "" : "s"} will be invited to ${project.name}.` })
  }

  const saveProjectSettings = () => {
    setSettingsOpen(false)
    toast.success("Project settings saved", {
      description: `${project.name} will ${approvalRequired ? "require" : "not require"} approval gates and ${notifyChanges ? "notify" : "not notify"} collaborators on changes.`,
    })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Project actions for ${project.name}`}
            onClick={(event) => event.stopPropagation()}
          >
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>{project.name}</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setInviteOpen(true)}>
              <UserPlusIcon />
              Invite people
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
              <Settings2Icon />
              Settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setArchiveOpen(true)}>
              <ArchiveIcon />
              Archive project
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
              <Trash2Icon />
              Delete project
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent onClick={(event) => event.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Invite people to {project.name}</DialogTitle>
            <DialogDescription>Add collaborators for reviews, approvals, or project delivery support.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor={`invite-${project.id}`}>People</FieldLabel>
            <Textarea
              id={`invite-${project.id}`}
              value={inviteText}
              onChange={(event) => setInviteText(event.target.value)}
              placeholder="alex@contoso.com, priya@contoso.com"
              className="min-h-24"
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="button" onClick={submitInvite}><UserPlusIcon data-icon="inline-start" />Send invite</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent onClick={(event) => event.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Project settings</DialogTitle>
            <DialogDescription>Control workspace safeguards for {project.name}.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <label className="flex items-center justify-between gap-4 rounded-md border p-3">
              <span className="min-w-0">
                <span className="block font-medium">Require approval gates</span>
                <span className="block text-sm text-muted-foreground">Warn before template, scope, or status changes are accepted.</span>
              </span>
              <Switch checked={approvalRequired} onCheckedChange={setApprovalRequired} />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-md border p-3">
              <span className="min-w-0">
                <span className="block font-medium">Notify collaborators</span>
                <span className="block text-sm text-muted-foreground">Send a request log entry when key project files change.</span>
              </span>
              <Switch checked={notifyChanges} onCheckedChange={setNotifyChanges} />
            </label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSettingsOpen(false)}>Cancel</Button>
            <Button type="button" onClick={saveProjectSettings}><Settings2Icon data-icon="inline-start" />Save settings</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialogContent onClick={(event) => event.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogMedia><ArchiveIcon /></AlertDialogMedia>
            <AlertDialogTitle>Archive {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This moves the project out of the active Projects view. Its source documents and history stay available for audit and recovery.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onArchive(project)}>Archive project</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent onClick={(event) => event.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogMedia><Trash2Icon /></AlertDialogMedia>
            <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the project from the preview workspace. Local draft data for this project is deleted when available. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => onDelete(project)}>Delete project</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function ProjectActionCell({ project, onArchive, onDelete }: {
  project: ProjectRow
  onArchive: (project: ProjectRow) => void
  onDelete: (project: ProjectRow) => void
}) {
  return (
    <div
      className="flex justify-end"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <ProjectActionsMenu project={project} onArchive={onArchive} onDelete={onDelete} />
    </div>
  )
}

type ProjectRow = {
  id: string
  name: string
  source: string
  status: "In progress" | "Completed"
  updatedAt: string
  documents: number
  collaborators: string[]
  sourceFiles: ProjectSourceFile[]
  progress?: number
}

const demoProjectRows: ProjectRow[] = [
  {
    id: "demo:customer-onboarding-modernization",
    name: "Customer Onboarding Modernization",
    source: "Demo PMO workspace",
    status: "In progress",
    updatedAt: "2026-07-05T14:20:00.000Z",
    documents: 7,
    progress: 82,
    collaborators: ["Preet", "Priya Menon", "Asha Rao", "Nina Patel", "Sponsor"],
    sourceFiles: [
      { name: "Executive intake notes.docx", size: 186000, uploadedAt: "2026-07-03T09:30:00.000Z" },
      { name: "Current onboarding metrics.xlsx", size: 248000, uploadedAt: "2026-07-03T09:34:00.000Z" },
      { name: "Stakeholder interview summary.docx", size: 172000, uploadedAt: "2026-07-04T11:15:00.000Z" },
    ],
  },
  {
    id: "demo:finance-cloud-migration",
    name: "Finance Cloud Migration",
    source: "Demo PMO workspace",
    status: "Completed",
    updatedAt: "2026-07-04T17:45:00.000Z",
    documents: 8,
    progress: 100,
    collaborators: ["Project Manager", "Ravi Shah", "Elena Morris", "Security Lead"],
    sourceFiles: [
      { name: "Migration business case.xlsx", size: 312000, uploadedAt: "2026-06-28T10:00:00.000Z" },
      { name: "Application inventory.xlsx", size: 420000, uploadedAt: "2026-06-29T13:20:00.000Z" },
      { name: "Architecture decision log.docx", size: 214000, uploadedAt: "2026-07-01T15:10:00.000Z" },
      { name: "Cutover readiness deck.pptx", size: 598000, uploadedAt: "2026-07-04T16:12:00.000Z" },
    ],
  },
  {
    id: "demo:vendor-risk-remediation",
    name: "Vendor Risk Remediation",
    source: "Demo PMO workspace",
    status: "In progress",
    updatedAt: "2026-07-02T12:10:00.000Z",
    documents: 5,
    progress: 58,
    collaborators: ["Preet", "Compliance Owner", "Business Analyst"],
    sourceFiles: [
      { name: "Vendor assessment export.xlsx", size: 276000, uploadedAt: "2026-07-01T08:40:00.000Z" },
      { name: "Remediation scope notes.docx", size: 158000, uploadedAt: "2026-07-02T10:05:00.000Z" },
    ],
  },
]

const demoProjectRuns: Run[] = [
  {
    id: "demo-run-finance-cloud-migration",
    projectName: "Finance Cloud Migration",
    createdAt: "2026-07-04T17:45:00.000Z",
    sourceProvider: "SharePoint",
    sourceFiles: demoProjectRows[1].sourceFiles.map((file) => ({ name: file.name, size: file.size })),
    outputs: [
      { name: "102. Project Charter Template.docx", size: 226000, createdAt: "2026-07-04T17:45:00.000Z" },
      { name: "103. 2025 CI PMO Project Kick-Off Deck.pptx", size: 612000, createdAt: "2026-07-04T17:42:00.000Z" },
      { name: "106. RAID Log Template.xlsx", size: 184000, createdAt: "2026-07-04T17:38:00.000Z" },
    ],
    status: "completed",
    published: [{ provider: "SharePoint", folderId: "demo-finance-cloud-migration", publishedAt: "2026-07-04T18:00:00.000Z" }],
    ai: { provider: "Gemini", model: "gemini-demo" },
  },
  {
    id: "demo-run-customer-onboarding",
    projectName: "Customer Onboarding Modernization",
    createdAt: "2026-07-05T14:20:00.000Z",
    sourceProvider: "SharePoint",
    sourceFiles: demoProjectRows[0].sourceFiles.map((file) => ({ name: file.name, size: file.size })),
    outputs: [
      { name: "100. Project Intake Data Checklist.docx", size: 198000, createdAt: "2026-07-05T14:20:00.000Z" },
      { name: "101. Business Case.xlsx", size: 286000, createdAt: "2026-07-05T14:18:00.000Z" },
      { name: "104. Stakeholder Register Template.xlsx", size: 164000, createdAt: "2026-07-05T14:15:00.000Z" },
    ],
    status: "completed",
    published: [],
    ai: { provider: "Gemini", model: "gemini-demo" },
  },
]

function collectProjectRows(runs: Run[], settings: Settings) {
  const projects = new Map<string, ProjectRow>()
  const draft = loadProjectCharterDraft(projectCharterDraftKey)
  const draftName = draft.projectBasics.projectName.trim() || settings.projectName.trim()

  if (draftName && hasUsefulValue(draft)) {
    projects.set(`draft:${draftName.toLowerCase()}`, {
      id: `draft:${draftName.toLowerCase()}`,
      name: draftName,
      source: "Manual or AI draft",
      status: "In progress",
      updatedAt: new Date().toISOString(),
      documents: generatedDocuments.length,
      collaborators: projectCollaborators(draftName, "Manual or AI draft"),
      sourceFiles: [],
    })
  }

  readScopedProjectDrafts(settings).forEach((project) => {
    projects.set(project.id, project)
  })

  runs.forEach((run) => {
    const name = run.projectName || "Untitled project"
    const key = `run:${name.toLowerCase()}`
    const existing = projects.get(key)
    if (!existing || run.createdAt.localeCompare(existing.updatedAt) > 0) {
      projects.set(key, {
        id: key,
        name,
        source: run.id,
        status: "Completed",
        updatedAt: run.createdAt,
        documents: run.outputs.length,
        collaborators: projectCollaborators(name, run.id),
        sourceFiles: run.sourceFiles.map((file) => ({ name: file.name, size: file.size, uploadedAt: run.createdAt })),
      })
    }
  })

  demoProjectRows.forEach((project) => {
    if (!projects.has(project.id)) projects.set(project.id, project)
  })

  return Array.from(projects.values()).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
}

function DashboardOverviewView({ projects, runs, onOpenProject, onCreateProject, onOpenDocuments }: {
  projects: ProjectRow[]
  runs: Run[]
  onOpenProject: (project: ProjectRow) => void
  onCreateProject: () => void
  onOpenDocuments: () => void
}) {
  const carouselRef = useRef<HTMLDivElement | null>(null)
  const analytics = useMemo(() => {
    const totalProjects = projects.length
    const completedProjects = projects.filter((project) => project.status === "Completed").length
    const inProgressProjects = Math.max(0, totalProjects - completedProjects)
    const totalDocuments = projects.reduce((total, project) => total + project.documents, 0)
    const totalSourceFiles = projects.reduce((total, project) => total + project.sourceFiles.length, 0)
    const uniqueCollaborators = new Set(projects.flatMap((project) => project.collaborators)).size
    const averageProgress = totalProjects
      ? clampProgress(projects.reduce((total, project) => total + projectProgress(project), 0) / totalProjects)
      : 0
    const generatedOutputs = runs.reduce((total, run) => total + run.outputs.length, 0)
    const latestUpdate = projects[0]?.updatedAt

    return {
      totalProjects,
      completedProjects,
      inProgressProjects,
      totalDocuments,
      totalSourceFiles,
      uniqueCollaborators,
      averageProgress,
      generatedOutputs,
      latestUpdate,
    }
  }, [projects, runs])
  const activityRuns = runs.length ? runs : demoProjectRuns
  const recentOutputs = useMemo(() => activityRuns
    .flatMap((run) => run.outputs.map((output) => ({
      id: `${run.id}:${output.name}`,
      projectName: run.projectName,
      fileName: output.name,
      title: documentTitle(output.name),
      date: output.createdAt || run.createdAt,
    })))
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 5), [activityRuns])

  const scrollCarousel = (direction: "previous" | "next") => {
    const target = carouselRef.current
    if (!target) return
    const distance = Math.max(280, Math.floor(target.clientWidth * 0.82))
    target.scrollBy({ left: direction === "next" ? distance : -distance, behavior: "smooth" })
  }

  const kpis = [
    { label: "Total projects", value: analytics.totalProjects, detail: `${analytics.inProgressProjects} in progress`, icon: MicrosoftOpenFolderIcon },
    { label: "Average progress", value: `${analytics.averageProgress}%`, detail: `${analytics.completedProjects} completed`, icon: CheckCircle2Icon },
    { label: "Document cards", value: analytics.totalDocuments, detail: `${analytics.generatedOutputs} generated outputs`, icon: FileTextIcon },
    { label: "Source files", value: analytics.totalSourceFiles, detail: `${analytics.uniqueCollaborators} collaborators`, icon: UsersIcon },
  ]

  return (
    <div data-dashboard-overview className="flex flex-col gap-5">
      <div className="flex justify-end">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onOpenDocuments}><FileTextIcon data-icon="inline-start" />Document Center</Button>
          <Button type="button" onClick={onCreateProject}><PlusIcon data-icon="inline-start" />Create project</Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, detail, icon: Icon }) => (
          <Card key={label} size="sm">
            <CardHeader>
              <CardTitle>{label}</CardTitle>
              <CardDescription>{detail}</CardDescription>
              <CardAction>
                <div className="flex size-9 items-center justify-center rounded-md bg-muted text-primary">
                  <Icon />
                </div>
              </CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader>
            <CardTitle>Project analytics carousel</CardTitle>
            <CardDescription>Each active project card shows readiness, ownership, collaborators, documents, source files, and latest activity.</CardDescription>
            <CardAction>
              <div className="flex gap-1">
                <Button type="button" size="icon-sm" variant="outline" onClick={() => scrollCarousel("previous")} aria-label="Previous project card"><ArrowLeftIcon /></Button>
                <Button type="button" size="icon-sm" variant="outline" onClick={() => scrollCarousel("next")} aria-label="Next project card"><ChevronDownIcon className="-rotate-90" /></Button>
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            {projects.length ? (
              <div ref={carouselRef} className="flex snap-x gap-3 overflow-x-auto pb-2">
                {projects.map((project) => {
                  const progress = projectProgress(project)
                  const owner = projectOwner(project)
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => onOpenProject(project)}
                      className="min-w-[18rem] snap-start rounded-lg border bg-background p-4 text-left transition-colors hover:bg-muted/40 sm:min-w-[22rem]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{project.name}</p>
                          <p className="mt-1 truncate text-xs text-muted-foreground">Created by {owner}</p>
                        </div>
                        <Badge variant={project.status === "Completed" ? "secondary" : "outline"}>{project.status}</Badge>
                      </div>
                      <div className="mt-4">
                        <CircularProgress value={progress} label={`${project.name} readiness`} />
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-md bg-muted/50 p-2">
                          <p className="font-semibold tabular-nums">{project.documents}</p>
                          <p className="text-[11px] text-muted-foreground">Documents</p>
                        </div>
                        <div className="rounded-md bg-muted/50 p-2">
                          <p className="font-semibold tabular-nums">{project.sourceFiles.length}</p>
                          <p className="text-[11px] text-muted-foreground">Sources</p>
                        </div>
                        <div className="rounded-md bg-muted/50 p-2">
                          <p className="font-semibold tabular-nums">{project.collaborators.length}</p>
                          <p className="text-[11px] text-muted-foreground">People</p>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium">Collaborators</p>
                          <p className="truncate text-xs text-muted-foreground">{project.collaborators.join(", ")}</p>
                        </div>
                        <CollaboratorStack names={project.collaborators} />
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-dashed text-center">
                <p className="font-medium">No active project cards yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">Create a project or generate a PMO package to populate portfolio analytics.</p>
                <Button type="button" onClick={onCreateProject}><PlusIcon data-icon="inline-start" />Create project</Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Portfolio health</CardTitle>
              <CardDescription>Current active-project mix.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span>Completion rate</span>
                  <span className="font-medium tabular-nums">{analytics.totalProjects ? clampProgress((analytics.completedProjects / analytics.totalProjects) * 100) : 0}%</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border p-3">
                  <p className="text-2xl font-semibold tabular-nums">{analytics.inProgressProjects}</p>
                  <p className="text-xs text-muted-foreground">In progress</p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-2xl font-semibold tabular-nums">{analytics.completedProjects}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent document activity</CardTitle>
              <CardDescription>Latest generated PMO outputs.</CardDescription>
            </CardHeader>
            <CardContent>
              {recentOutputs.length ? (
                <div className="flex flex-col gap-3">
                  {recentOutputs.map((output) => (
                    <div key={output.id} className="flex min-w-0 items-center gap-3">
                      <OfficeFileIcon fileName={output.fileName} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{output.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{output.projectName} / {dateTime.format(new Date(output.date))}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Generated outputs will appear here after the first package run.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function ProjectsView({ runs, settings, archivedProjectIds, deletedProjectIds, onOpenWorkspace, onArchiveProject, onDeleteProject }: {
  runs: Run[]
  settings: Settings
  archivedProjectIds: Set<string>
  deletedProjectIds: Set<string>
  onOpenWorkspace: (project: ProjectRow) => void
  onArchiveProject: (project: ProjectRow) => void
  onDeleteProject: (project: ProjectRow) => void
}) {
  const [progressProject, setProgressProject] = useState<ProjectRow | null>(null)
  const rows = useMemo<ProjectRow[]>(() => {
    return collectProjectRows(runs, settings)
      .filter((project) => !archivedProjectIds.has(project.id) && !deletedProjectIds.has(project.id))
  }, [archivedProjectIds, deletedProjectIds, runs, settings.projectName])

  return (
    <div data-projects-view>
          <Table className="min-w-[54rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Last updated</TableHead>
                <TableHead className="text-right">Collaborators</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const progress = projectProgress(row)
                return (
                <TableRow key={row.id} role="button" tabIndex={0} onClick={() => onOpenWorkspace(row)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onOpenWorkspace(row) }} className="cursor-pointer">
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-9 items-center justify-center" aria-hidden="true">
                        <MicrosoftFolderIcon className="text-[2rem] leading-none text-[#ffb900]" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{row.name}</p>
                        <p className="truncate text-xs text-muted-foreground">PMO document workspace</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        setProgressProject(row)
                      }}
                      aria-label={`Open ${row.name} progress details`}
                    >
                      <CircularProgress value={progress} label={`${row.name} progress`} />
                    </button>
                  </TableCell>
                  <TableCell><Badge variant={row.status === "Completed" ? "secondary" : "outline"}>{row.status}</Badge></TableCell>
                  <TableCell>{row.documents}</TableCell>
                  <TableCell className="text-muted-foreground">{dateTime.format(new Date(row.updatedAt))}</TableCell>
                  <TableCell>
                    <CollaboratorStack names={row.collaborators} />
                  </TableCell>
                  <TableCell>
                    <ProjectActionCell project={row} onArchive={onArchiveProject} onDelete={onDeleteProject} />
                  </TableCell>
                </TableRow>
                )
              })}
              {!rows.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">No projects yet. Create a new project to start the PMO intake workflow.</TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
          <ProjectProgressSheet
            open={Boolean(progressProject)}
            onOpenChange={(open) => !open && setProgressProject(null)}
            projectName={progressProject?.name || ""}
            template={null}
            progress={progressProject ? projectProgress(progressProject) : 0}
            collaborators={progressProject?.collaborators || []}
          />
    </div>
  )
}

type DocumentCenterRow = {
  id: string
  projectName: string
  title: string
  fileName: string
  type: string
  status: "Generated" | "Planned"
  date: string
  size: number | null
  runId?: string
}

function openGeneratedPreview(runId: string, fileName: string) {
  const url = new URL(window.location.href)
  url.search = ""
  url.searchParams.set("previewRun", runId)
  url.searchParams.set("file", fileName)
  window.open(url, "_blank", "noopener,noreferrer")
}

function DocumentCenterView({ runs, settings }: { runs: Run[]; settings: Settings }) {
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const rows = useMemo<DocumentCenterRow[]>(() => {
    const draft = loadProjectCharterDraft(projectCharterDraftKey)
    const plannedProject = draft.projectBasics.projectName.trim() || settings.projectName.trim() || "Current Workspace"
    const plannedDate = new Date().toISOString()
    const generatedRows = runs.flatMap((run) => run.outputs.map((output) => ({
      id: `${run.id}:${output.name}`,
      projectName: run.projectName,
      title: documentTitle(output.name),
      fileName: output.name,
      type: documentKind(output.name),
      status: "Generated" as const,
      date: output.createdAt || run.createdAt,
      size: output.size,
      runId: run.id,
    })))
    const plannedRows = generatedDocuments.map((document) => ({
      id: `planned:${document.fileName}`,
      projectName: plannedProject,
      title: document.label,
      fileName: document.fileName,
      type: documentKind(document.fileName),
      status: "Planned" as const,
      date: plannedDate,
      size: null,
    }))
    return [...generatedRows, ...plannedRows].sort((left, right) => right.date.localeCompare(left.date))
  }, [runs, settings.projectName])
  const types = useMemo(() => Array.from(new Set(rows.map((row) => row.type))).sort(), [rows])
  const filteredRows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return rows.filter((row) => {
      const haystack = `${row.projectName} ${row.title} ${row.fileName} ${row.type} ${row.status}`.toLowerCase()
      return (!term || haystack.includes(term)) && (statusFilter === "all" || row.status === statusFilter) && (typeFilter === "all" || row.type === typeFilter)
    })
  }, [query, rows, statusFilter, typeFilter])
  const generatedCount = rows.filter((row) => row.status === "Generated").length
  const plannedCount = rows.filter((row) => row.status === "Planned").length

  return (
    <div data-document-center className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Document Center</h2>
          <p className="mt-1 text-sm text-muted-foreground">List view of planned and generated documents with project names, dates, timestamps, filters, previews, and downloads.</p>
          <div className="mt-3 flex flex-wrap gap-2"><Badge variant="secondary">{generatedCount} generated</Badge><Badge variant="outline">{plannedCount} planned</Badge><Badge variant="outline">{filteredRows.length} shown</Badge></div>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(14rem,1fr)_10rem_10rem] xl:w-[44rem]">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Filter project, document, type, or status" aria-label="Filter documents" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All statuses</SelectItem><SelectItem value="Generated">Generated</SelectItem><SelectItem value="Planned">Planned</SelectItem></SelectGroup></SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger aria-label="Filter by type"><SelectValue /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All types</SelectItem>{types.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
        </div>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table className="min-w-[58rem]">
            <TableHeader><TableRow><TableHead>Document</TableHead><TableHead>Project</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Date & time</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filteredRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="min-w-0"><p className="truncate font-medium">{row.title}</p><p className="truncate text-xs text-muted-foreground">{row.type}{row.size ? ` / ${formatBytes(row.size)}` : ""}</p></div>
                  </TableCell>
                  <TableCell className="font-medium">{row.projectName}</TableCell>
                  <TableCell>{row.type}</TableCell>
                  <TableCell><Badge variant={row.status === "Generated" ? "secondary" : "outline"}>{row.status}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{dateTime.format(new Date(row.date))}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {row.runId ? <><Button type="button" size="sm" variant="ghost" onClick={() => openGeneratedPreview(row.runId!, row.fileName)}><ExternalLinkIcon data-icon="inline-start" />Preview</Button><Button asChild size="sm" variant="ghost"><a href={fileDownloadUrl(row.runId, row.fileName)}><DownloadIcon data-icon="inline-start" />Download</a></Button></> : <Badge variant="outline">Planned</Badge>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!filteredRows.length ? <TableRow><TableCell colSpan={6} className="py-12 text-center text-muted-foreground">No documents match the selected filters.</TableCell></TableRow> : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function ConnectionCard({ label, connection, connectHref, onDisconnect }: { label: string; connection: Connections["microsoft"]; connectHref: string; onDisconnect: () => void }) {
  const ready = Boolean(connection.configured)
  const connected = Boolean(connection.connected)
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="flex size-10 items-center justify-center rounded-md bg-muted text-primary"><CloudIcon className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <CardTitle>{label}</CardTitle>
            <CardDescription>{connected ? `${connection.profile?.name || "Connected account"} / ${connection.profile?.email || ""}` : ready ? "Configured and ready to connect" : "Add OAuth credentials to .env"}</CardDescription>
          </div>
          <Badge variant={connected ? "secondary" : "outline"}>{connected ? "Connected" : ready ? "Ready" : "Not configured"}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {connected ? <Button variant="outline" onClick={onDisconnect}><LogOutIcon data-icon="inline-start" />Disconnect</Button> : <Button asChild disabled={!ready}><a href={connectHref}><PlusIcon data-icon="inline-start" />Connect</a></Button>}
      </CardContent>
    </Card>
  )
}

function SettingsView({ settings, setSettings, connections, onSave, onDisconnect }: {
  settings: Settings
  setSettings: (settings: Settings) => void
  connections: Connections
  onSave: () => Promise<void>
  onDisconnect: (provider: "microsoft" | "google") => Promise<void>
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <h2 className="text-2xl font-semibold">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">Runtime controls for generation, source imports, and cloud publishing.</p>
      </div>
      <ConnectionCard label="Microsoft 365" connection={connections.microsoft} connectHref="/api/auth/microsoft/start" onDisconnect={() => onDisconnect("microsoft")} />
      <ConnectionCard label="Google Workspace" connection={connections.google} connectHref="/api/auth/google/start" onDisconnect={() => onDisconnect("google")} />
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Automation</CardTitle>
          <CardDescription>Configure generation defaults and post-generation handling.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="settings-project-name">Project name override</FieldLabel>
            <Input id="settings-project-name" value={settings.projectName} onChange={(event) => setSettings({ ...settings, projectName: event.target.value })} placeholder="Leave blank to detect from imported files" />
          </Field>
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Gemini AI</p>
              <p className="text-xs text-muted-foreground">{connections.gemini.configured ? `${connections.gemini.model || "Model"} configured` : "Add GEMINI_API_KEY to .env"}</p>
            </div>
            <Badge variant={connections.gemini.configured ? "secondary" : "outline"}>{connections.gemini.configured ? "Ready" : "Setup needed"}</Badge>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div><p className="text-sm font-medium">Delete imported files after generation</p><p className="text-xs text-muted-foreground">Generated packages remain available.</p></div>
            <Switch checked={settings.deleteImportsAfterGeneration} onCheckedChange={(checked) => setSettings({ ...settings, deleteImportsAfterGeneration: checked })} />
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div><p className="text-sm font-medium">Publish automatically</p><p className="text-xs text-muted-foreground">Uses the source cloud provider.</p></div>
            <Switch checked={settings.autoPublish} onCheckedChange={(checked) => setSettings({ ...settings, autoPublish: checked })} />
          </div>
          <div className="md:col-span-2"><Button onClick={onSave}><CheckCircle2Icon data-icon="inline-start" />Save settings</Button></div>
        </CardContent>
      </Card>
    </div>
  )
}

function Workspace() {
  const [active, setActive] = useState("overview")
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("ai")
  const [workspaceOrigin, setWorkspaceOrigin] = useState<"projects" | "templates">("projects")
  const [blankTemplate, setBlankTemplate] = useState(false)
  const [targetSection, setTargetSection] = useState<SectionId | null>(null)
  const [workspaceProjectName, setWorkspaceProjectName] = useState("")
  const [workspaceSourceFiles, setWorkspaceSourceFiles] = useState<ProjectSourceFile[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateDocument>(generatedDocuments[3])
  const [selectedTemplateDraftId, setSelectedTemplateDraftId] = useState<string>(generatedDocuments[3].fileName)
  const [settings, setSettings] = useState<Settings>(defaultSettings)
  const [connections, setConnections] = useState<Connections>(defaultConnections)
  const [runs, setRuns] = useState<Run[]>([])
  const [archivedProjectIds, setArchivedProjectIds] = useState<Set<string>>(() => readStringSet(archivedProjectIdsKey))
  const [deletedProjectIds, setDeletedProjectIds] = useState<Set<string>>(() => readStringSet(deletedProjectIdsKey))
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async (showError = true) => {
    try {
      const [setup, history] = await Promise.all([api.settings(), api.runs()])
      setSettings(setup.settings)
      setConnections(setup.connections)
      setRuns(history.runs)
    } catch (error) {
      if (showError) toast.error("Could not reach the application API", { description: (error as Error).message })
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  useEffect(() => api.realtime({
    onSync: (payload) => {
      if (payload.settings) setSettings(payload.settings)
      if (payload.connections) setConnections(payload.connections)
      if (payload.runs) setRuns(payload.runs)
    },
    onRuns: (payload) => {
      if (payload.run) setRuns((current) => [payload.run!, ...current.filter((run) => run.id !== payload.run!.id)])
      else void refresh(false)
    },
    onSettings: (payload) => {
      if (payload.settings) setSettings(payload.settings)
      else void refresh(false)
    },
    onConnections: () => { void refresh(false) },
    onImport: () => { void refresh(false) },
  }), [refresh])

  useEffect(() => {
    const syncProjectName = (event?: Event) => {
      const key = event instanceof StorageEvent ? event.key : (event as CustomEvent<{ draftKey?: string }> | undefined)?.detail?.draftKey
      if (key && key !== projectCharterDraftKey) return
      setWorkspaceProjectName((current) => current || loadProjectCharterDraft(projectCharterDraftKey).projectBasics.projectName.trim())
    }
    syncProjectName()
    window.addEventListener("pmo-project-charter-draft", syncProjectName)
    window.addEventListener("storage", syncProjectName)
    return () => {
      window.removeEventListener("pmo-project-charter-draft", syncProjectName)
      window.removeEventListener("storage", syncProjectName)
    }
  }, [])

  async function generatePackage(files: FileList | null, projectName: string, details: string) {
    setBusy(true)
    try {
      const imported = await api.upload(files, projectName || settings.projectName, details)
      const result = await api.generate(imported.snapshot.id, imported.snapshot.projectName || projectName || settings.projectName)
      setRuns((current) => [result.run, ...current.filter((run) => run.id !== result.run.id)])
      setActive("document-center")
      toast.success("PMO package generated", { description: `${result.run.id} is ready to download.` })
    } catch (error) {
      toast.error("Package generation failed", { description: (error as Error).message })
    } finally {
      setBusy(false)
    }
  }

  async function generateCharter(data: ProjectCharterData) {
    setBusy(true)
    try {
      const result = await api.generateProjectCharter(data)
      setRuns((current) => [result.run, ...current.filter((run) => run.id !== result.run.id)])
      const link = document.createElement("a")
      link.href = result.downloadUrl
      link.download = result.fileName
      link.click()
      setActive("document-center")
      toast.success("Project Charter generated", { description: result.fileName })
    } catch (error) {
      toast.error("Project Charter generation failed", { description: (error as Error).message })
    } finally {
      setBusy(false)
    }
  }

  async function saveSettings() {
    try {
      const result = await api.saveSettings(settings)
      setSettings(result.settings)
      setConnections(result.connections)
      toast.success("Settings saved")
    } catch (error) {
      toast.error("Could not save settings", { description: (error as Error).message })
    }
  }

  async function disconnect(provider: "microsoft" | "google") {
    try {
      const next = await api.disconnect(provider)
      setConnections(next)
      toast.success(`${provider === "microsoft" ? "Microsoft 365" : "Google Workspace"} disconnected`)
    } catch (error) {
      toast.error("Disconnect failed", { description: (error as Error).message })
    }
  }

  function createNewProject(values: CreateProjectFormValues) {
    const projectName = values.projectName.trim()
    const draftKey = workspaceDraftKey(projectName, generatedDocuments[3])
    const draft = loadProjectCharterDraft(draftKey)
    const invitedPeople = splitIntakeList(values.invitePeople)
    const businessUnits = splitIntakeList(values.businessUnit)
    const successCriteria = splitIntakeList(values.successCriteria)
    const assumptions = splitIntakeList(values.assumptions)
    const constraints = splitIntakeList(values.constraints)
    const stakeholders = [
      values.sponsor.trim() ? { name: values.sponsor.trim(), role: "Executive sponsor", department: values.businessUnit || "Sponsoring business unit", influence: "High", interestOrImpact: "Accountable for funding, decisions, and business outcomes" } : null,
      values.projectManager.trim() ? { name: values.projectManager.trim(), role: "Project manager", department: "PMO", influence: "High", interestOrImpact: "Owns delivery coordination, governance, and status reporting" } : null,
      values.businessAnalyst.trim() ? { name: values.businessAnalyst.trim(), role: "Business analyst", department: values.businessUnit || "Project team", influence: "Medium", interestOrImpact: "Owns requirements, process analysis, and stakeholder alignment" } : null,
      ...invitedPeople.map((name) => ({ name, role: "Collaborator", department: "Project team", influence: "Medium", interestOrImpact: "Invited to project workspace" })),
    ].filter((stakeholder): stakeholder is ProjectCharterData["stakeholders"]["keyStakeholders"][number] => Boolean(stakeholder))
    const nextDraft: ProjectCharterData = {
      ...draft,
      projectBasics: {
        ...draft.projectBasics,
        projectId: values.projectId || draft.projectBasics.projectId,
        projectName,
        projectType: values.projectType || draft.projectBasics.projectType,
        businessUnitsRequesting: businessUnits.length ? businessUnits : draft.projectBasics.businessUnitsRequesting,
        buProjectLeads: values.projectManager.trim() ? [values.projectManager.trim()] : draft.projectBasics.buProjectLeads,
        projectSponsors: values.sponsor.trim() ? [values.sponsor.trim()] : draft.projectBasics.projectSponsors,
        assignedProjectManager: values.projectManager || draft.projectBasics.assignedProjectManager,
        businessAnalyst: values.businessAnalyst || draft.projectBasics.businessAnalyst,
        proposedStartDate: values.startDate || draft.projectBasics.proposedStartDate,
        proposedEndDate: values.deadline || draft.projectBasics.proposedEndDate,
      },
      businessCase: {
        ...draft.businessCase,
        projectPurpose: values.projectDescription || draft.businessCase.projectPurpose,
        reasonForInitiation: [values.priority, values.complexity, values.methodology].filter(Boolean),
      },
      descriptionAndBenefits: {
        ...draft.descriptionAndBenefits,
        projectDescription: values.projectDescription || draft.descriptionAndBenefits.projectDescription,
        benefitType: values.priority || draft.descriptionAndBenefits.benefitType,
      },
      scopeAndRequirements: {
        ...draft.scopeAndRequirements,
        projectScope: values.highLevelScope || draft.scopeAndRequirements.projectScope,
        inScope: splitIntakeList(values.highLevelScope).length ? splitIntakeList(values.highLevelScope) : draft.scopeAndRequirements.inScope,
      },
      successCriteria: {
        ...draft.successCriteria,
        successCriteria: successCriteria.length ? successCriteria : draft.successCriteria.successCriteria,
      },
      risksAssumptionsConstraints: {
        ...draft.risksAssumptionsConstraints,
        risks: values.riskLevel ? [{ risk: `${values.riskLevel} delivery risk`, probability: values.riskLevel, impact: values.riskLevel, mitigationPlan: "Review during governance cadence and assign mitigation owners." }] : draft.risksAssumptionsConstraints.risks,
        assumptions: assumptions.length ? assumptions : draft.risksAssumptionsConstraints.assumptions,
        constraints: constraints.length ? constraints.map((constraint) => ({ constraint, type: "Project constraint", impact: "May affect scope, budget, timeline, or approval path" })) : draft.risksAssumptionsConstraints.constraints,
      },
      stakeholders: {
        ...draft.stakeholders,
        keyStakeholders: stakeholders.length ? stakeholders : draft.stakeholders.keyStakeholders,
        affectedBusinessUnits: businessUnits.length ? businessUnits : draft.stakeholders.affectedBusinessUnits,
      },
      budget: {
        ...draft.budget,
        budgetEstimate: values.budgetEstimate || draft.budget.budgetEstimate,
        roughCostRange: values.budgetEstimate || draft.budget.roughCostRange,
        budgetSource: values.budgetSource || draft.budget.budgetSource,
        budgetNotes: [values.priority ? `Priority: ${values.priority}` : "", values.complexity ? `Complexity: ${values.complexity}` : "", values.methodology ? `Delivery method: ${values.methodology}` : "", values.governanceCadence ? `Governance cadence: ${values.governanceCadence}` : ""].filter(Boolean).join("; ") || draft.budget.budgetNotes,
      },
    }
    window.localStorage.setItem(draftKey, JSON.stringify(nextDraft))
    window.dispatchEvent(new CustomEvent("pmo-project-charter-draft", { detail: { draftKey } }))
    setSelectedTemplate(generatedDocuments[3])
    setSelectedTemplateDraftId(generatedDocuments[3].fileName)
    setWorkspaceProjectName(projectName)
    setWorkspaceSourceFiles(values.sourceFiles.map((file) => ({ name: file.name, size: file.size, uploadedAt: new Date().toISOString() })))
    setTargetSection(null)
    setActive("project-templates")
  }

  function openProjectWorkspace(project?: ProjectRow) {
    setWorkspaceOrigin("projects")
    setBlankTemplate(false)
    if (project?.name) setWorkspaceProjectName(project.name)
    if (project?.id.startsWith("draft:")) {
      const draftKey = project.id.replace(/^draft:/, "")
      const templateId = draftKey.split(":").pop()
      if (templateId) setSelectedTemplateDraftId(templateId)
    }
    setWorkspaceSourceFiles(project?.sourceFiles || [])
    setTargetSection(null)
    setActive("project-templates")
  }

  function archiveProject(project: ProjectRow) {
    setArchivedProjectIds((current) => {
      const next = new Set(current)
      next.add(project.id)
      writeStringSet(archivedProjectIdsKey, next)
      return next
    })
    toast.success("Project archived", { description: `${project.name} has been moved out of the active Projects view.` })
  }

  function restoreArchivedProject(project: ProjectRow) {
    setArchivedProjectIds((current) => {
      const next = new Set(current)
      next.delete(project.id)
      writeStringSet(archivedProjectIdsKey, next)
      return next
    })
    toast.success("Project restored", { description: `${project.name} is back in the active Projects view.` })
  }

  function deleteProject(project: ProjectRow) {
    if (project.id.startsWith("draft:")) {
      const draftKey = project.id.replace(/^draft:/, "")
      window.localStorage.removeItem(draftKey)
      window.localStorage.removeItem(`${draftKey}:ai`)
      window.localStorage.removeItem(`${draftKey}:custom-sections`)
      window.dispatchEvent(new CustomEvent("pmo-project-charter-draft", { detail: { draftKey } }))
    }

    setDeletedProjectIds((current) => {
      const next = new Set(current)
      next.add(project.id)
      writeStringSet(deletedProjectIdsKey, next)
      return next
    })
    toast.success("Project deleted", { description: `${project.name} has been removed from this preview workspace.` })
  }

  function prepareTemplateDraft(template: TemplateDocument, saved: SavedUserTemplate | undefined, scope: string) {
    const draftKey = workspaceDraftKey(scope, saved?.id || template.fileName)
    if (saved?.data) {
      const data = {
        ...saved.data,
        projectBasics: {
          ...saved.data.projectBasics,
          projectName: saved.data.projectBasics.projectName.trim() || (scope === "Template library" ? "" : scope),
        },
      }
      window.localStorage.setItem(draftKey, JSON.stringify(data))
      if (saved.customDraft) window.localStorage.setItem(`${draftKey}:custom-sections`, JSON.stringify(saved.customDraft))
      window.dispatchEvent(new CustomEvent("pmo-project-charter-draft", { detail: { draftKey } }))
    }
    setSelectedTemplate(saved ? { ...template, label: saved.name } as TemplateDocument : template)
    setSelectedTemplateDraftId(saved?.id || template.fileName)
    setTargetSection(null)
    setWorkspaceTab("manual")
  }

  function openLibraryTemplateEditor(template: TemplateDocument, saved?: SavedUserTemplate) {
    setWorkspaceOrigin("templates")
    setBlankTemplate(false)
    prepareTemplateDraft(template, saved, "Template library")
    setActive("workspace")
  }

  function createBlankTemplate() {
    const blankId = `blank-template-${Date.now()}`
    setWorkspaceOrigin("templates")
    setBlankTemplate(true)
    setSelectedTemplate({ ...generatedDocuments[3], label: "Untitled template" })
    setSelectedTemplateDraftId(blankId)
    setTargetSection(null)
    setWorkspaceTab("manual")
    setActive("workspace")
  }

  function editPreviewSection(section: SectionId) {
    setTargetSection(section)
    setWorkspaceTab("manual")
  }

  const currentProjectName = workspaceProjectName || settings.projectName.trim() || "New project"
  const currentDraftScope = workspaceOrigin === "templates" ? "Template library" : currentProjectName
  const currentDraftKey = workspaceDraftKey(currentDraftScope, selectedTemplateDraftId)
  const currentAiDraftKey = workspaceAiDraftKey(currentDraftKey)
  const allProjectRows = useMemo(() => collectProjectRows(runs, settings), [runs, settings.projectName])
  const activeProjectRows = useMemo(
    () => allProjectRows.filter((project) => !archivedProjectIds.has(project.id) && !deletedProjectIds.has(project.id)),
    [allProjectRows, archivedProjectIds, deletedProjectIds]
  )
  const visibleProjectRows = activeProjectRows
  const dashboardRuns = useMemo(() => [...demoProjectRuns, ...runs], [runs])
  const archivedProjects = useMemo(
    () => allProjectRows.filter((project) => archivedProjectIds.has(project.id) && !deletedProjectIds.has(project.id)),
    [allProjectRows, archivedProjectIds, deletedProjectIds]
  )
  const activeTitle = active === "overview" ? "Overview" : active === "projects" ? "Projects" : active === "templates" ? "Templates" : active === "create-project" ? "Create project" : active === "document-center" ? "Document Center" : active === "settings" ? "Settings" : active === "workspace" && workspaceOrigin === "templates" ? selectedTemplate.label : currentProjectName
  const breadcrumbs = active === "workspace"
    ? workspaceOrigin === "templates" ? ["Templates", selectedTemplate.label] : ["Projects", currentProjectName, selectedTemplate.label]
    : active === "project-templates" ? ["Projects", currentProjectName] : [activeTitle]
  const navigateBreadcrumb = (item: string) => {
    if (item === "Projects") setActive("projects")
    else if (item === currentProjectName) setActive("project-templates")
    else if (item === "Templates") setActive("templates")
  }

  return (
    <AppShell active={active} setActive={setActive} headerTitle={activeTitle} breadcrumbItems={breadcrumbs} onBackToProjects={() => setActive(workspaceOrigin === "templates" ? "templates" : "projects")} onBreadcrumbNavigate={navigateBreadcrumb} collaborators={projectCollaborators(currentProjectName, selectedTemplateDraftId)} projectName={workspaceOrigin === "templates" ? "Template library" : currentProjectName} templateName={selectedTemplate.label} archivedProjects={archivedProjects} onRestoreArchivedProject={restoreArchivedProject} onDeleteArchivedProject={deleteProject}>
      {active === "overview" ? <DashboardOverviewView projects={visibleProjectRows} runs={dashboardRuns} onOpenProject={openProjectWorkspace} onCreateProject={() => setActive("create-project")} onOpenDocuments={() => setActive("document-center")} /> : null}
      {active === "projects" ? <ProjectsView runs={runs} settings={settings} archivedProjectIds={archivedProjectIds} deletedProjectIds={deletedProjectIds} onOpenWorkspace={openProjectWorkspace} onArchiveProject={archiveProject} onDeleteProject={deleteProject} /> : null}
      {active === "create-project" ? <CreateProjectPage onCreate={createNewProject} onCancel={() => setActive("projects")} /> : null}
      {active === "project-templates" ? <ProjectTemplatesView projectName={currentProjectName} sourceFiles={workspaceSourceFiles} /> : null}
      {active === "workspace" ? <WorkspaceView busy={busy} onGeneratePackage={generatePackage} onGenerateCharter={generateCharter} activeTab={workspaceTab} onTabChange={setWorkspaceTab} onEditSection={editPreviewSection} targetSection={targetSection} templateName={selectedTemplate.label} projectName={workspaceOrigin === "templates" ? "" : currentProjectName} draftKey={currentDraftKey} aiDraftKey={currentAiDraftKey} manualOnly={workspaceOrigin === "templates"} blankTemplate={blankTemplate} onSaved={workspaceOrigin === "templates" ? () => setActive("templates") : undefined} /> : null}
      {active === "templates" ? <TemplatesView onOpenTemplate={openLibraryTemplateEditor} onCreateTemplate={createBlankTemplate} /> : null}
      {active === "document-center" ? <DocumentCenterView runs={runs} settings={settings} /> : null}
      {active === "settings" ? <SettingsView settings={settings} setSettings={setSettings} connections={connections} onSave={saveSettings} onDisconnect={disconnect} /> : null}
    </AppShell>
  )
}

export default function App() {
  const params = new URLSearchParams(window.location.search)
  const runId = params.get("previewRun")
  const fileName = params.get("file")

  return (
    <TooltipProvider>
      {runId && fileName ? <DocumentPreview runId={runId} fileName={fileName} /> : <Workspace />}
      <Toaster richColors={false} position="top-center" offset={72} />
    </TooltipProvider>
  )
}
