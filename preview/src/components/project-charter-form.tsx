import { useEffect, useState } from "react"
import {
  BriefcaseBusinessIcon, CalendarDaysIcon, CheckCircle2Icon,
  CircleDollarSignIcon, ClipboardListIcon, Layers3Icon, PencilIcon, PlusIcon,
  SparklesIcon, StarIcon, TargetIcon, Trash2Icon, TriangleAlertIcon, UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  emptyConstraint, emptyMetric, emptyMilestone, emptyProjectCharter, emptyRisk, emptyStakeholder,
  loadProjectCharterDraft, mergeProjectCharter, projectCharterAiDraftKey, projectCharterDraftKey,
  validateProjectCharter, type ProjectCharterData, type ValidationIssue,
} from "@/lib/project-charter"
import { cn } from "@/lib/utils"

const sections = [
  { id: "projectBasics", label: "Project basics", description: "Identity, ownership, and proposed dates", icon: ClipboardListIcon },
  { id: "businessCase", label: "Business case", description: "Need, purpose, and supporting evidence", icon: BriefcaseBusinessIcon },
  { id: "descriptionAndBenefits", label: "Description and benefits", description: "Current proposal and future value", icon: StarIcon },
  { id: "scopeAndRequirements", label: "Scope and requirements", description: "Boundaries, requirements, and deliverables", icon: Layers3Icon },
  { id: "successCriteria", label: "Success criteria", description: "Outcomes and measurable targets", icon: TargetIcon },
  { id: "risksAssumptionsConstraints", label: "Risks and constraints", description: "Delivery conditions and mitigations", icon: TriangleAlertIcon },
  { id: "timeline", label: "Timeline", description: "Phases, milestones, and owners", icon: CalendarDaysIcon },
  { id: "stakeholders", label: "Stakeholders", description: "Key people and affected units", icon: UsersIcon },
  { id: "budget", label: "Budget", description: "Funding, CAPEX, and OPEX", icon: CircleDollarSignIcon },
] as const

export type SectionId = (typeof sections)[number]["id"]
export type ManualFormProgress = { current: number; total: number; value: number }
export const userTemplatesKey = "pmo-user-templates"

type CustomFieldType = "text" | "long-text" | "number" | "currency" | "percentage" | "date" | "time" | "email" | "phone" | "url" | "yes-no"
type CustomField = { id: string; label: string; type: CustomFieldType; required: boolean }
type CustomSection = { id: string; label: string; fields: CustomField[] }
type CustomDraft = { sections: CustomSection[]; values: Record<string, string> }
type SavedUserTemplate = { id: string; name: string; baseTemplate: string; updatedAt: string; data: ProjectCharterData; customDraft: CustomDraft }

const fieldInputClass = "bg-background border-border text-foreground focus-visible:border-[var(--brand-blue-3)] focus-visible:ring-[rgb(0_120_212/0.18)]"
const labelClass = "font-semibold text-foreground"
const projectTypeOptions = ["Strategic", "IT", "Operations", "Compliance", "Customer", "Other"]
const initiationReasonOptions = ["Market demand", "Organizational need", "Customer request", "Technology", "Legal", "Environmental", "ROI"]
const benefitTypeOptions = ["Tangible", "Intangible", "Both"]
const benefitCategoryOptions = ["Revenue", "Cost", "Efficiency", "Compliance", "Customer", "ROI", "O&M Reduction"]
const riskProbabilityOptions = ["Low", "Medium", "High"]
const riskImpactOptions = ["Low", "Medium", "High", "Critical"]
const constraintTypeOptions = ["Time", "Budget", "Resource", "Technology", "Compliance", "Vendor", "IT", "PMO"]
const phaseOptions = ["Discovery", "Planning", "Design", "Build", "Test", "Deploy", "Close"]
const milestoneStatusOptions = ["Not Started", "Planned", "In Progress", "Completed", "Delayed", "At Risk"]
const stakeholderRoleOptions = ["Sponsor", "Lead", "User", "Approver", "SME", "Vendor", "IT"]
const influenceOptions = ["High", "Medium", "Low"]
const budgetSourceOptions = ["BU", "IT", "PMO", "Shared", "External", "Not Confirmed"]
const openChecklistEvent = "pmo-open-project-charter-checklist"
const openSectionBuilderEvent = "pmo-open-project-charter-section-builder"

function inputPropsForType(type: CustomFieldType | React.HTMLInputTypeAttribute): { type: React.HTMLInputTypeAttribute; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; placeholder?: string } {
  if (type === "currency") return { type: "text", inputMode: "decimal", placeholder: "$0.00" }
  if (type === "percentage") return { type: "number", inputMode: "decimal", placeholder: "0%" }
  if (type === "number") return { type: "number", inputMode: "decimal" }
  if (type === "phone") return { type: "tel", inputMode: "tel" }
  if (type === "long-text" || type === "yes-no") return { type: "text" }
  return { type: type as React.HTMLInputTypeAttribute }
}

function CharterInput({ id, label, value, onChange, type = "text", inputMode, required = false, placeholder, description, minLength, maxLength }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: React.HTMLInputTypeAttribute; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; required?: boolean; placeholder?: string; description?: string; minLength?: number; maxLength?: number }) {
  return (
    <Field>
      <FieldLabel htmlFor={id} className={labelClass}>{label}{required ? <span className="text-red-600"> *</span> : null}</FieldLabel>
      <Input id={id} type={type} inputMode={inputMode} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} minLength={minLength} maxLength={maxLength} className={fieldInputClass} />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}

function CharterTextarea({ id, label, value, onChange, placeholder, description, required = false }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder?: string; description?: string; required?: boolean }) {
  return (
    <Field className="sm:col-span-2">
      <FieldLabel htmlFor={id} className={labelClass}>{label}{required ? <span className="text-red-600"> *</span> : null}</FieldLabel>
      <Textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={4} required={required} className={fieldInputClass} />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}

function CharterSelect({ id, label, value, onChange, options, placeholder, description, required = false }: { id: string; label: string; value: string; onChange: (value: string) => void; options: string[]; placeholder: string; description?: string; required?: boolean }) {
  return (
    <Field>
      <FieldLabel htmlFor={id} className={labelClass}>{label}{required ? <span className="text-red-600"> *</span> : null}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className={fieldInputClass}><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent><SelectGroup>{options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectGroup></SelectContent>
      </Select>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}

function MultiCheckboxField({ id, label, values, onChange, options, description }: { id: string; label: string; values: string[]; onChange: (values: string[]) => void; options: string[]; description?: string }) {
  return (
    <FieldSet className="sm:col-span-2">
      <FieldLegend variant="label" className={labelClass}>{label}</FieldLegend>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldGroup data-slot="checkbox-group" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {options.map((option, index) => (
          <Field key={option} orientation="horizontal" className="rounded-md border bg-background px-3 py-2">
            <Checkbox id={`${id}-${index}`} checked={values.includes(option)} onCheckedChange={(checked) => onChange(checked ? [...values, option] : values.filter((value) => value !== option))} />
            <FieldLabel htmlFor={`${id}-${index}`}>{option}</FieldLabel>
          </Field>
        ))}
      </FieldGroup>
    </FieldSet>
  )
}

function CompactListInput({ id, label, values, onChange, required = false, placeholder, description }: { id: string; label: string; values: string[]; onChange: (values: string[]) => void; required?: boolean; placeholder: string; description?: string }) {
  return <Field><FieldLabel htmlFor={id} className={labelClass}>{label}{required ? <span className="text-red-600"> *</span> : null}</FieldLabel><Input id={id} value={values.join(", ")} onChange={(event) => onChange(event.target.value.split(",").map((item) => item.trim()).filter(Boolean))} placeholder={placeholder} className={fieldInputClass} />{description ? <FieldDescription>{description}</FieldDescription> : null}</Field>
}

function TextListField({ id, label, values, onChange, itemLabel, required = false, description }: { id: string; label: string; values: string[]; onChange: (values: string[]) => void; itemLabel: string; required?: boolean; description?: string }) {
  return (
    <FieldSet className="sm:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <p className={cn("text-sm", labelClass)}>{label}{required ? <span className="text-red-600"> *</span> : null}</p>
        <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => onChange([...values, ""])}>
          <PlusIcon data-icon="inline-start" />
          Add
        </Button>
      </div>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {values.length ? <FieldGroup className="gap-2">
        {values.map((value, index) => (
          <div key={`${id}-${index}`} className="grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-2">
            <Input value={value} onChange={(event) => onChange(values.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} aria-label={`${itemLabel} ${index + 1}`} placeholder={itemLabel} className={fieldInputClass} />
            <Button type="button" size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${itemLabel} ${index + 1}`}><Trash2Icon /></Button>
          </div>
        ))}
      </FieldGroup> : <p className="text-sm text-muted-foreground">No entries added.</p>}
    </FieldSet>
  )
}

type RecordField<T> = { key: keyof T; label: string; type?: React.HTMLInputTypeAttribute; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; placeholder?: string; wide?: boolean; required?: boolean; options?: string[]; description?: string }

function RecordListField<T extends object>({ id, label, rows, fields, emptyRow, onChange, required = false, description }: { id: string; label: string; rows: T[]; fields: RecordField<T>[]; emptyRow: () => T; onChange: (rows: T[]) => void; required?: boolean; description?: string }) {
  return (
    <FieldSet className="sm:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <p className={cn("text-sm", labelClass)}>{label}{required ? <span className="text-red-600"> *</span> : null}</p>
        <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => onChange([...rows, emptyRow()])}>
          <PlusIcon data-icon="inline-start" />
          Add row
        </Button>
      </div>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {rows.length ? <div className="flex flex-col gap-3">
        {rows.map((row, rowIndex) => (
          <div key={`${id}-${rowIndex}`} className="rounded-md border bg-background p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-muted-foreground">{label} {rowIndex + 1}</p>
              <Button type="button" size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== rowIndex))} aria-label={`Remove ${label} row ${rowIndex + 1}`}><Trash2Icon /></Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {fields.map((field) => (
                <Field key={String(field.key)} className={field.wide ? "sm:col-span-2 xl:col-span-3" : undefined}>
                  <FieldLabel htmlFor={`${id}-${rowIndex}-${String(field.key)}`} className={labelClass}>{field.label}{field.required ? <span className="text-red-600"> *</span> : null}</FieldLabel>
                  {field.options ? (
                    <Select value={String(row[field.key] || "")} onValueChange={(value) => onChange(rows.map((item, itemIndex) => itemIndex === rowIndex ? { ...item, [field.key]: value } : item))}>
                      <SelectTrigger id={`${id}-${rowIndex}-${String(field.key)}`} className={fieldInputClass}><SelectValue placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`} /></SelectTrigger>
                      <SelectContent><SelectGroup>{field.options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectGroup></SelectContent>
                    </Select>
                  ) : <Input id={`${id}-${rowIndex}-${String(field.key)}`} type={field.type || "text"} inputMode={field.inputMode} placeholder={field.placeholder} value={String(row[field.key] || "")} onChange={(event) => onChange(rows.map((item, itemIndex) => itemIndex === rowIndex ? { ...item, [field.key]: event.target.value } : item))} required={field.required} className={fieldInputClass} />}
                  {field.description ? <FieldDescription>{field.description}</FieldDescription> : null}
                </Field>
              ))}
            </div>
          </div>
        ))}
      </div> : <p className="text-sm text-muted-foreground">No rows added.</p>}
    </FieldSet>
  )
}

function buildInitialDraft(draftKey: string, initialProjectName = "") {
  const draft = loadProjectCharterDraft(draftKey)
  if (initialProjectName && !draft.projectBasics.projectName.trim()) {
    return { ...draft, projectBasics: { ...draft.projectBasics, projectName: initialProjectName } }
  }
  return draft
}

function readAiDraft(key: string) {
  try {
    const saved = window.localStorage.getItem(key)
    return saved ? mergeProjectCharter(emptyProjectCharter(), JSON.parse(saved) as ProjectCharterData) : null
  } catch {
    return null
  }
}

function readCustomSections(key: string) {
  try {
    const saved = window.localStorage.getItem(`${key}:custom-sections`)
    return saved ? JSON.parse(saved) as CustomDraft : { sections: [], values: {} }
  } catch {
    return { sections: [], values: {} }
  }
}

function saveUserTemplate(name: string, data: ProjectCharterData, customDraft: CustomDraft) {
  const saved = JSON.parse(window.localStorage.getItem(userTemplatesKey) || "[]") as SavedUserTemplate[]
  const template: SavedUserTemplate = {
    id: `template-${Date.now()}`,
    name,
    baseTemplate: "Project Charter",
    updatedAt: new Date().toISOString(),
    data,
    customDraft,
  }
  window.localStorage.setItem(userTemplatesKey, JSON.stringify([template, ...saved]))
  window.dispatchEvent(new CustomEvent("pmo-user-templates-updated"))
}

function hasAnyValue(value: unknown): boolean {
  if (typeof value === "string") return Boolean(value.trim())
  if (Array.isArray(value)) return value.some((item) => hasAnyValue(item))
  if (value && typeof value === "object") return Object.values(value).some((item) => hasAnyValue(item))
  return Boolean(value)
}

function reviewValue(value: unknown) {
  if (Array.isArray(value)) {
    const items = value.map((item) => typeof item === "string" ? item : Object.values(item || {}).filter(Boolean).join(" | ")).filter(Boolean)
    return items.length ? items.join("; ") : "Not provided"
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-")
    return `${day}/${month}/${year}`
  }
  return typeof value === "string" && value.trim() ? value : "Not provided"
}

function editValue(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => typeof item === "string" ? item : Object.values(item || {}).join(" | ")).join("\n")
  }
  return typeof value === "string" ? value : reviewValue(value)
}

function textList(value: string) {
  return value.split(/\r?\n|;/).map((item) => item.trim()).filter(Boolean)
}

function recordList(value: string, keys: string[]) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const parts = line.split("|").map((part) => part.trim())
    return Object.fromEntries(keys.map((key, index) => [key, parts[index] || ""]))
  })
}

type ReviewItem = { label: string; value: unknown; onChange?: (value: string) => void }

function ReviewSection({ title, section, items, editing, onToggleEdit }: { title: string; section: SectionId; items: ReviewItem[]; editing: boolean; onToggleEdit?: (section: SectionId) => void }) {
  return (
    <section className="border-b py-4 first:pt-0 last:border-b-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        {onToggleEdit ? (
          <Button type="button" size="icon-sm" variant="ghost" onClick={() => onToggleEdit(section)} aria-label={editing ? `Finish editing ${title}` : `Edit ${title}`}>
            {editing ? <CheckCircle2Icon /> : <PencilIcon />}
          </Button>
        ) : null}
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap text-sm">
              {editing && item.onChange ? (
                <Textarea value={editValue(item.value)} onChange={(event) => item.onChange?.(event.target.value)} rows={Array.isArray(item.value) ? 3 : 2} />
              ) : reviewValue(item.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function charterChecklist(_data: ProjectCharterData, issues: ValidationIssue[]) {
  const done = (section: SectionId) => !issues.some((issue) => issue.section === section)
  return sections.map((section) => ({ label: section.label, done: done(section.id) }))
}

export function ProjectCharterReviewDocument({ data, issues, onChange, generateAction, wordAction, checklistOpen, onChecklistOpenChange, className }: {
  data: ProjectCharterData
  issues: ValidationIssue[]
  onChange?: (data: ProjectCharterData) => void
  generateAction?: React.ReactNode
  wordAction?: React.ReactNode
  checklistOpen: boolean
  onChecklistOpenChange: (open: boolean) => void
  className?: string
}) {
  const [editingSection, setEditingSection] = useState<SectionId | null>(null)
  const checklist = charterChecklist(data, issues)
  const complete = checklist.filter((item) => item.done).length
  const editable = Boolean(onChange)
  const setValue = (section: SectionId, key: string, value: unknown) => {
    onChange?.({ ...data, [section]: { ...(data[section] as object), [key]: value } } as ProjectCharterData)
  }
  const stringField = (section: SectionId, key: string) => (value: string) => setValue(section, key, value)
  const listField = (section: SectionId, key: string) => (value: string) => setValue(section, key, textList(value))
  const rowsField = (section: SectionId, key: string, keys: string[]) => (value: string) => setValue(section, key, recordList(value, keys))
  const toggleEdit = (section: SectionId) => setEditingSection((current) => current === section ? null : section)
  const sectionProps = (section: SectionId) => ({ editing: editingSection === section, onToggleEdit: editable ? toggleEdit : undefined })

  return (
    <div data-project-charter-review-document className={cn("relative flex h-full w-full min-w-0 flex-col bg-background", className)}>
      <Sheet open={checklistOpen} onOpenChange={onChecklistOpenChange}>
        <SheetContent side="right" className="border-l bg-background text-foreground shadow-2xl sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Document checklist</SheetTitle>
            <SheetDescription>{complete} of {checklist.length} checks complete for the Project Charter.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-4">
            {checklist.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-md border bg-background px-3 py-2 text-sm">
                {item.done ? <CheckCircle2Icon className="text-[var(--brand-green-2)]" /> : <TriangleAlertIcon className="text-primary" />}
                <span className="min-w-0 flex-1">{item.label}</span>
              </div>
            ))}
          </div>
          {issues.length ? (
            <div className="px-4">
              <p className="mb-2 text-sm font-medium">Missing fields</p>
              <div className="flex flex-wrap gap-2">
                {issues.map((issue) => (
                  <Button key={issue.path} type="button" size="sm" variant="outline" onClick={() => setEditingSection(issue.section)}>
                    {issue.label}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <article className="px-4 py-4 sm:px-6 sm:py-5">
          <header className="border-b pb-5">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Project Charter</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-normal text-[var(--brand-blue-5)]">Project Charter</h2>
            <p className="mt-1 text-lg font-medium text-primary">{reviewValue(data.projectBasics.projectName)}</p>
          </header>
          <div className="py-2">
          <ReviewSection title="Project basics" section="projectBasics" {...sectionProps("projectBasics")} items={[{ label: "Project name", value: data.projectBasics.projectName, onChange: stringField("projectBasics", "projectName") }, { label: "Project ID", value: data.projectBasics.projectId, onChange: stringField("projectBasics", "projectId") }, { label: "Project type", value: data.projectBasics.projectType, onChange: stringField("projectBasics", "projectType") }, { label: "Business units requesting", value: data.projectBasics.businessUnitsRequesting, onChange: listField("projectBasics", "businessUnitsRequesting") }, { label: "BU project leads", value: data.projectBasics.buProjectLeads, onChange: listField("projectBasics", "buProjectLeads") }, { label: "Project sponsors", value: data.projectBasics.projectSponsors, onChange: listField("projectBasics", "projectSponsors") }, { label: "Assigned project manager", value: data.projectBasics.assignedProjectManager, onChange: stringField("projectBasics", "assignedProjectManager") }, { label: "Business analyst", value: data.projectBasics.businessAnalyst, onChange: stringField("projectBasics", "businessAnalyst") }, { label: "Proposed start date", value: data.projectBasics.proposedStartDate, onChange: stringField("projectBasics", "proposedStartDate") }, { label: "Proposed end date", value: data.projectBasics.proposedEndDate, onChange: stringField("projectBasics", "proposedEndDate") }]} />
          <ReviewSection title="Business need & justification" section="businessCase" {...sectionProps("businessCase")} items={[{ label: "Business need / problem statement", value: data.businessCase.businessNeed, onChange: stringField("businessCase", "businessNeed") }, { label: "Project justification", value: data.businessCase.projectJustification, onChange: stringField("businessCase", "projectJustification") }, { label: "Project purpose", value: data.businessCase.projectPurpose, onChange: stringField("businessCase", "projectPurpose") }, { label: "Reason for initiation", value: data.businessCase.reasonForInitiation, onChange: listField("businessCase", "reasonForInitiation") }, { label: "Current state / baseline", value: data.businessCase.baselineData, onChange: stringField("businessCase", "baselineData") }, { label: "Data sources used", value: data.businessCase.dataSources, onChange: listField("businessCase", "dataSources") }]} />
          <ReviewSection title="Description & benefits" section="descriptionAndBenefits" {...sectionProps("descriptionAndBenefits")} items={[{ label: "Project description", value: data.descriptionAndBenefits.projectDescription, onChange: stringField("descriptionAndBenefits", "projectDescription") }, { label: "Future state", value: data.descriptionAndBenefits.futureState, onChange: stringField("descriptionAndBenefits", "futureState") }, { label: "Expected benefits", value: data.descriptionAndBenefits.expectedBenefits, onChange: listField("descriptionAndBenefits", "expectedBenefits") }, { label: "Benefit type", value: data.descriptionAndBenefits.benefitType, onChange: stringField("descriptionAndBenefits", "benefitType") }, { label: "Business value", value: data.descriptionAndBenefits.businessValue, onChange: stringField("descriptionAndBenefits", "businessValue") }]} />
          <ReviewSection title="Scope & requirements" section="scopeAndRequirements" {...sectionProps("scopeAndRequirements")} items={[{ label: "High-level requirements", value: data.scopeAndRequirements.highLevelRequirements, onChange: listField("scopeAndRequirements", "highLevelRequirements") }, { label: "Project scope", value: data.scopeAndRequirements.projectScope, onChange: stringField("scopeAndRequirements", "projectScope") }, { label: "Product scope", value: data.scopeAndRequirements.productScope, onChange: stringField("scopeAndRequirements", "productScope") }, { label: "In scope", value: data.scopeAndRequirements.inScope, onChange: listField("scopeAndRequirements", "inScope") }, { label: "Out of scope", value: data.scopeAndRequirements.outOfScope, onChange: listField("scopeAndRequirements", "outOfScope") }, { label: "Deliverables", value: data.scopeAndRequirements.deliverables, onChange: listField("scopeAndRequirements", "deliverables") }, { label: "Project will achieve", value: data.scopeAndRequirements.projectWillAchieve, onChange: listField("scopeAndRequirements", "projectWillAchieve") }, { label: "Project will not include", value: data.scopeAndRequirements.projectWillNotInclude, onChange: listField("scopeAndRequirements", "projectWillNotInclude") }]} />
          <ReviewSection title="Success criteria & metrics" section="successCriteria" {...sectionProps("successCriteria")} items={[{ label: "Project success criteria", value: data.successCriteria.successCriteria, onChange: listField("successCriteria", "successCriteria") }, { label: "Success metrics", value: data.successCriteria.successMetrics, onChange: rowsField("successCriteria", "successMetrics", ["metricName", "baselineValue", "targetValue", "measurementMethod", "metricOwner", "benefitCategory"]) }]} />
          <ReviewSection title="Risks, assumptions & constraints" section="risksAssumptionsConstraints" {...sectionProps("risksAssumptionsConstraints")} items={[{ label: "Risks", value: data.risksAssumptionsConstraints.risks, onChange: rowsField("risksAssumptionsConstraints", "risks", ["risk", "probability", "impact", "mitigationPlan"]) }, { label: "Assumptions", value: data.risksAssumptionsConstraints.assumptions, onChange: listField("risksAssumptionsConstraints", "assumptions") }, { label: "Constraints", value: data.risksAssumptionsConstraints.constraints, onChange: rowsField("risksAssumptionsConstraints", "constraints", ["constraint", "type", "impact"]) }]} />
          <ReviewSection title="Milestones timeline" section="timeline" {...sectionProps("timeline")} items={[{ label: "Milestones", value: data.timeline.milestones, onChange: rowsField("timeline", "milestones", ["phase", "milestoneName", "description", "targetDate", "owner", "status"]) }]} />
          <ReviewSection title="Stakeholders" section="stakeholders" {...sectionProps("stakeholders")} items={[{ label: "Key stakeholders", value: data.stakeholders.keyStakeholders, onChange: rowsField("stakeholders", "keyStakeholders", ["name", "role", "department", "influence", "interestOrImpact"]) }, { label: "Affected business units", value: data.stakeholders.affectedBusinessUnits, onChange: listField("stakeholders", "affectedBusinessUnits") }]} />
          <ReviewSection title="Budget estimate" section="budget" {...sectionProps("budget")} items={[{ label: "Budget estimate", value: data.budget.budgetEstimate, onChange: stringField("budget", "budgetEstimate") }, { label: "Rough cost range", value: data.budget.roughCostRange, onChange: stringField("budget", "roughCostRange") }, { label: "Authorized budget", value: data.budget.authorizedBudget, onChange: stringField("budget", "authorizedBudget") }, { label: "CAPEX", value: data.budget.capexAmount, onChange: stringField("budget", "capexAmount") }, { label: "OPEX", value: data.budget.opexAmount, onChange: stringField("budget", "opexAmount") }, { label: "Budget source", value: data.budget.budgetSource, onChange: stringField("budget", "budgetSource") }, { label: "Notes", value: data.budget.budgetNotes, onChange: stringField("budget", "budgetNotes") }]} />
          </div>
        </article>
        {(wordAction || generateAction) ? (
          <div className="sticky bottom-0 z-20 flex justify-end bg-gradient-to-t from-background via-background/95 to-transparent px-3 py-3 sm:px-5 sm:py-4">
            <div className="flex w-full flex-wrap justify-end gap-2 rounded-lg border bg-background/95 p-2 shadow-lg backdrop-blur sm:w-auto">
              {wordAction}
              {generateAction}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function ProjectCharterForm({ busy, onGenerate, draftKey = projectCharterDraftKey, aiDraftKey = projectCharterAiDraftKey, initialProjectName = "", initialSection, saveTemplateName = "", blankTemplate = false, onSaveComplete, onProgressChange }: {
  busy: boolean
  onGenerate: (data: ProjectCharterData) => Promise<void>
  draftKey?: string
  aiDraftKey?: string
  initialProjectName?: string
  initialSection?: SectionId
  saveTemplateName?: string
  blankTemplate?: boolean
  onSaveComplete?: () => void
  onProgressChange?: (progress: ManualFormProgress) => void
}) {
  void onGenerate
  const [data, setData] = useState<ProjectCharterData>(() => buildInitialDraft(draftKey, initialProjectName))
  const [activeSection, setActiveSection] = useState<SectionId>("projectBasics")
  const [activeCustomSection, setActiveCustomSection] = useState<string | null>(null)
  const [aiDraft, setAiDraft] = useState<ProjectCharterData | null>(() => readAiDraft(aiDraftKey))
  const [customDraft, setCustomDraft] = useState(() => readCustomSections(draftKey))
  const [checklistOpen, setChecklistOpen] = useState(false)
  const [sectionBuilderOpen, setSectionBuilderOpen] = useState(false)
  const [newSectionName, setNewSectionName] = useState("")
  const [newSectionFields, setNewSectionFields] = useState<CustomField[]>([{ id: "field-1", label: "", type: "text", required: false }])
  const customSections = customDraft.sections
  const customValues = customDraft.values
  const standardSections = blankTemplate ? [] : sections
  const sectionIndex = standardSections.findIndex((section) => section.id === activeSection)
  const customSectionIndex = activeCustomSection ? customSections.findIndex((section) => section.id === activeCustomSection) : -1
  const currentSectionIndex = activeCustomSection && customSectionIndex >= 0 ? standardSections.length + customSectionIndex : sectionIndex
  const totalSections = standardSections.length + customSections.length
  const progressValue = totalSections ? ((currentSectionIndex + 1) / totalSections) * 100 : 0
  const progressTone = progressValue < 34 ? "[&>[data-slot=progress-indicator]]:bg-red-500" : progressValue < 67 ? "[&>[data-slot=progress-indicator]]:bg-[var(--brand-blue-3)]" : "[&>[data-slot=progress-indicator]]:bg-[var(--brand-green-2)]"
  const issues = validateProjectCharter(data)
  const checklist = charterChecklist(data, issues)

  useEffect(() => {
    setData(buildInitialDraft(draftKey, initialProjectName))
    setCustomDraft(readCustomSections(draftKey))
    setAiDraft(readAiDraft(aiDraftKey))
    setActiveSection("projectBasics")
    setActiveCustomSection(null)
  }, [draftKey, aiDraftKey, initialProjectName])

  useEffect(() => {
    if (initialSection) selectStandardSection(initialSection)
  }, [initialSection])

  useEffect(() => {
    const openChecklist = () => setChecklistOpen(true)
    const openSectionBuilder = () => setSectionBuilderOpen(true)
    window.addEventListener(openChecklistEvent, openChecklist)
    window.addEventListener(openSectionBuilderEvent, openSectionBuilder)
    return () => {
      window.removeEventListener(openChecklistEvent, openChecklist)
      window.removeEventListener(openSectionBuilderEvent, openSectionBuilder)
    }
  }, [])

  useEffect(() => {
    onProgressChange?.({ current: currentSectionIndex + 1, total: totalSections, value: progressValue })
  }, [currentSectionIndex, onProgressChange, progressValue, totalSections])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.localStorage.setItem(draftKey, JSON.stringify(data))
      window.dispatchEvent(new CustomEvent("pmo-project-charter-draft", { detail: { draftKey } }))
    }, 450)
    return () => window.clearTimeout(timer)
  }, [data, draftKey])

  useEffect(() => {
    const syncAiDraft = () => setAiDraft(readAiDraft(aiDraftKey))
    window.addEventListener("pmo-project-charter-ai-draft", syncAiDraft)
    return () => window.removeEventListener("pmo-project-charter-ai-draft", syncAiDraft)
  }, [aiDraftKey])

  useEffect(() => {
    window.localStorage.setItem(`${draftKey}:custom-sections`, JSON.stringify(customDraft))
  }, [customDraft, draftKey])

  function selectStandardSection(sectionId: SectionId) {
    setActiveSection(sectionId)
    setActiveCustomSection(null)
  }

  function selectCustomSection(sectionId: string) {
    setActiveCustomSection(sectionId)
  }

  function builtInSectionDone(sectionId: SectionId) {
    return !issues.some((issue) => issue.section === sectionId) && hasAnyValue(data[sectionId])
  }

  function customSectionDone(section: CustomSection) {
    const requiredDone = section.fields.every((field) => !field.required || Boolean(customValues[`${section.id}.${field.id}`]?.trim()))
    return requiredDone && section.fields.some((field) => Boolean(customValues[`${section.id}.${field.id}`]?.trim()))
  }

  function updateCustomValue(sectionId: string, fieldId: string, value: string) {
    setCustomDraft((current) => ({
      ...current,
      values: { ...current.values, [`${sectionId}.${fieldId}`]: value },
    }))
  }

  function updateNewField(fieldId: string, patch: Partial<CustomField>) {
    setNewSectionFields((current) => current.map((field) => field.id === fieldId ? { ...field, ...patch } : field))
  }

  function addNewField() {
    setNewSectionFields((current) => [...current, { id: `field-${Date.now()}`, label: "", type: "text", required: false }])
  }

  function removeNewField(fieldId: string) {
    setNewSectionFields((current) => current.filter((field) => field.id !== fieldId))
  }

  function saveCustomSection() {
    const label = newSectionName.trim()
    const fields = newSectionFields
      .map((field) => ({ ...field, label: field.label.trim() }))
      .filter((field) => field.label)

    if (!label) {
      toast.error("Section name is required")
      return
    }
    if (!fields.length) {
      toast.error("Add at least one field")
      return
    }

    const section: CustomSection = {
      id: `custom-${Date.now()}`,
      label,
      fields,
    }
    setCustomDraft((current) => ({ ...current, sections: [...current.sections, section] }))
    setActiveCustomSection(section.id)
    setNewSectionName("")
    setNewSectionFields([{ id: "field-1", label: "", type: "text", required: false }])
    setSectionBuilderOpen(false)
    toast.success("Section added")
  }

  function applyAiDraft() {
    if (!aiDraft) return
    setData((current) => mergeProjectCharter(current, aiDraft))
    window.localStorage.removeItem(aiDraftKey)
    setAiDraft(null)
    selectStandardSection("projectBasics")
    toast.success("AI extraction added to the editable charter")
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    window.localStorage.setItem(draftKey, JSON.stringify(data))
    window.localStorage.setItem(`${draftKey}:custom-sections`, JSON.stringify(customDraft))
    window.dispatchEvent(new CustomEvent("pmo-project-charter-draft", { detail: { draftKey } }))
    const namedTemplate = saveTemplateName.trim() || data.projectBasics.projectName.trim() || "Project Charter"
    saveUserTemplate(namedTemplate, data, customDraft)
    toast.success(issues.length ? `Draft saved with ${issues.length} checklist item${issues.length === 1 ? "" : "s"} pending` : "Project Charter saved", { description: `Template saved as ${namedTemplate}` })
    onSaveComplete?.()
  }

  function renderSection() {
    if (activeCustomSection) {
      const customSection = customSections.find((item) => item.id === activeCustomSection)
      if (!customSection) return null
      return <FieldGroup className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
        {customSection.fields.map((field) => {
          const value = customValues[`${customSection.id}.${field.id}`] || ""
          if (field.type === "long-text") {
            return (
              <Field key={field.id} className="sm:col-span-2">
                <FieldLabel htmlFor={`${customSection.id}-${field.id}`} className={labelClass}>{field.label}{field.required ? <span className="text-red-600"> *</span> : null}</FieldLabel>
                <Textarea id={`${customSection.id}-${field.id}`} value={value} onChange={(event) => updateCustomValue(customSection.id, field.id, event.target.value)} required={field.required} placeholder={field.label} className={cn(fieldInputClass, "min-h-28")} />
              </Field>
            )
          }
          if (field.type === "yes-no") {
            return (
              <Field key={field.id} orientation="horizontal">
                <Checkbox id={`${customSection.id}-${field.id}`} checked={value === "true"} onCheckedChange={(checked) => updateCustomValue(customSection.id, field.id, checked === true ? "true" : "")} />
                <FieldLabel htmlFor={`${customSection.id}-${field.id}`} className={labelClass}>{field.label}{field.required ? <span className="text-red-600"> *</span> : null}</FieldLabel>
              </Field>
            )
          }
          const props = inputPropsForType(field.type)
          return (
            <CharterInput
              key={field.id}
              id={`${customSection.id}-${field.id}`}
              label={field.label}
              type={props.type}
              inputMode={props.inputMode}
              value={value}
              onChange={(value) => updateCustomValue(customSection.id, field.id, value)}
              required={field.required}
              placeholder={props.placeholder || field.label}
            />
          )
        })}
      </FieldGroup>
    }

    if (blankTemplate) return (
      <Empty className="min-h-[26rem] border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><PlusIcon /></EmptyMedia>
          <EmptyTitle>Start with an empty template</EmptyTitle>
          <EmptyDescription>Add your first section and choose the fields needed for this PMO template.</EmptyDescription>
        </EmptyHeader>
        <Button type="button" variant="outline" onClick={() => setSectionBuilderOpen(true)}><PlusIcon data-icon="inline-start" />Add first section</Button>
      </Empty>
    )

    if (activeSection === "projectBasics") return <FieldGroup className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
      <CharterInput id="project-name" label="Project name" value={data.projectBasics.projectName} onChange={(projectName) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, projectName } }))} required placeholder="Enter project name" minLength={3} maxLength={120} description="3-120 characters" />
      <CharterInput id="project-id" label="Project ID" value={data.projectBasics.projectId} onChange={(projectId) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, projectId } }))} placeholder="PRJ-001" description="Optional alphanumeric identifier; hyphens are allowed" />
      <CharterSelect id="project-type" label="Project type" value={data.projectBasics.projectType} onChange={(projectType) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, projectType } }))} options={projectTypeOptions} placeholder="Select project type" description="Strategic, IT, Operations, Compliance, Customer, or Other" />
      <CompactListInput id="requesting-units" label="Business unit(s) requesting" values={data.projectBasics.businessUnitsRequesting} onChange={(businessUnitsRequesting) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, businessUnitsRequesting } }))} required placeholder="Operations, Finance" description="Enter one or more business units, separated by commas" />
      <CompactListInput id="bu-leads" label="BU project lead(s)" values={data.projectBasics.buProjectLeads} onChange={(buProjectLeads) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, buProjectLeads } }))} required placeholder="Name / role / email" description="Separate multiple people with commas" />
      <CompactListInput id="sponsors" label="Project sponsor(s)" values={data.projectBasics.projectSponsors} onChange={(projectSponsors) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, projectSponsors } }))} required placeholder="Name / role / email" description="Separate multiple people with commas" />
      <CharterInput id="project-manager" label="Assigned project manager" value={data.projectBasics.assignedProjectManager} onChange={(assignedProjectManager) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, assignedProjectManager } }))} required placeholder="Name / role / email" />
      <CharterInput id="business-analyst" label="Business analyst" value={data.projectBasics.businessAnalyst} onChange={(businessAnalyst) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, businessAnalyst } }))} placeholder="Name / role / email" />
      <CharterInput id="proposed-start" label="Proposed start date" type="date" value={data.projectBasics.proposedStartDate} onChange={(proposedStartDate) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, proposedStartDate } }))} required description="DD/MM/YYYY" />
      <CharterInput id="proposed-end" label="Proposed end date" type="date" value={data.projectBasics.proposedEndDate} onChange={(proposedEndDate) => setData((current) => ({ ...current, projectBasics: { ...current.projectBasics, proposedEndDate } }))} required description="DD/MM/YYYY" />
    </FieldGroup>

    if (activeSection === "businessCase") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <CharterTextarea id="business-need" label="Business need / problem statement" value={data.businessCase.businessNeed} onChange={(businessNeed) => setData((current) => ({ ...current, businessCase: { ...current.businessCase, businessNeed } }))} required description="100-500 words" />
      <CharterTextarea id="project-justification" label="Project justification" value={data.businessCase.projectJustification} onChange={(projectJustification) => setData((current) => ({ ...current, businessCase: { ...current.businessCase, projectJustification } }))} required description="100-500 words" />
      <CharterTextarea id="project-purpose" label="Project purpose" value={data.businessCase.projectPurpose} onChange={(projectPurpose) => setData((current) => ({ ...current, businessCase: { ...current.businessCase, projectPurpose } }))} required description="50-250 words" />
      <MultiCheckboxField id="initiation-reasons" label="Reason for initiation" values={data.businessCase.reasonForInitiation} onChange={(reasonForInitiation) => setData((current) => ({ ...current, businessCase: { ...current.businessCase, reasonForInitiation } }))} options={initiationReasonOptions} description="Select all applicable reasons" />
      <CharterTextarea id="baseline-data" label="Current state / baseline" value={data.businessCase.baselineData} onChange={(baselineData) => setData((current) => ({ ...current, businessCase: { ...current.businessCase, baselineData } }))} description="Current process, issue, cost, delay, risk, or performance level" />
      <TextListField id="data-sources" label="Data sources used" values={data.businessCase.dataSources} onChange={(dataSources) => setData((current) => ({ ...current, businessCase: { ...current.businessCase, dataSources } }))} itemLabel="Report, system, interview, business case, or email" description="Add each supporting source separately" />
    </FieldGroup>

    if (activeSection === "descriptionAndBenefits") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <CharterTextarea id="project-description" label="Project description" value={data.descriptionAndBenefits.projectDescription} onChange={(projectDescription) => setData((current) => ({ ...current, descriptionAndBenefits: { ...current.descriptionAndBenefits, projectDescription } }))} required description="150-600 words" />
      <CharterTextarea id="future-state" label="Future state" value={data.descriptionAndBenefits.futureState} onChange={(futureState) => setData((current) => ({ ...current, descriptionAndBenefits: { ...current.descriptionAndBenefits, futureState } }))} description="100-400 words" />
      <TextListField id="expected-benefits" label="Expected benefits" values={data.descriptionAndBenefits.expectedBenefits} onChange={(expectedBenefits) => setData((current) => ({ ...current, descriptionAndBenefits: { ...current.descriptionAndBenefits, expectedBenefits } }))} itemLabel="Benefit" required description="Add 3-10 benefit bullets" />
      <CharterSelect id="benefit-type" label="Benefit type" value={data.descriptionAndBenefits.benefitType} onChange={(benefitType) => setData((current) => ({ ...current, descriptionAndBenefits: { ...current.descriptionAndBenefits, benefitType } }))} options={benefitTypeOptions} placeholder="Select benefit type" />
      <CharterTextarea id="business-value" label="Business value" value={data.descriptionAndBenefits.businessValue} onChange={(businessValue) => setData((current) => ({ ...current, descriptionAndBenefits: { ...current.descriptionAndBenefits, businessValue } }))} description="50-250 words" />
    </FieldGroup>

    if (activeSection === "scopeAndRequirements") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TextListField id="requirements" label="High-level requirements" values={data.scopeAndRequirements.highLevelRequirements} onChange={(highLevelRequirements) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, highLevelRequirements } }))} itemLabel="Requirement" required description="Add 5-15 requirement items" />
      <CharterTextarea id="project-scope" label="Project scope" value={data.scopeAndRequirements.projectScope} onChange={(projectScope) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, projectScope } }))} required description="Describe the work required to deliver the project" />
      <CharterTextarea id="product-scope" label="Product scope" value={data.scopeAndRequirements.productScope} onChange={(productScope) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, productScope } }))} description="Describe features and functions of the final product or service" />
      <TextListField id="in-scope" label="In scope" values={data.scopeAndRequirements.inScope} onChange={(inScope) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, inScope } }))} itemLabel="In-scope item" required description="Add 3-15 scope items" />
      <TextListField id="out-of-scope" label="Out of scope" values={data.scopeAndRequirements.outOfScope} onChange={(outOfScope) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, outOfScope } }))} itemLabel="Out-of-scope item" required description="Add 3-15 exclusions" />
      <TextListField id="deliverables" label="Deliverables" values={data.scopeAndRequirements.deliverables} onChange={(deliverables) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, deliverables } }))} itemLabel="Deliverable" description="Recommended: 3-10 deliverables" />
      <TextListField id="will-achieve" label="Project will achieve" values={data.scopeAndRequirements.projectWillAchieve} onChange={(projectWillAchieve) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, projectWillAchieve } }))} itemLabel="Outcome" description="Recommended: 3-10 outcomes" />
      <TextListField id="will-not-include" label="Project will not include" values={data.scopeAndRequirements.projectWillNotInclude} onChange={(projectWillNotInclude) => setData((current) => ({ ...current, scopeAndRequirements: { ...current.scopeAndRequirements, projectWillNotInclude } }))} itemLabel="Exclusion" description="Recommended: 3-10 exclusions" />
    </FieldGroup>

    if (activeSection === "successCriteria") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TextListField id="success-criteria" label="Project success criteria" values={data.successCriteria.successCriteria} onChange={(successCriteria) => setData((current) => ({ ...current, successCriteria: { ...current.successCriteria, successCriteria } }))} itemLabel="Success criterion" required description="Add 3-10 criteria" />
      <RecordListField id="success-metrics" label="Success metrics" rows={data.successCriteria.successMetrics} emptyRow={emptyMetric} onChange={(successMetrics) => setData((current) => ({ ...current, successCriteria: { ...current.successCriteria, successMetrics } }))} required description="Define measurable baselines and targets" fields={[
        { key: "metricName", label: "Success metric name", required: true, placeholder: "Cost reduction, cycle time, adoption rate" }, { key: "baselineValue", label: "Baseline value", placeholder: "Current value" }, { key: "targetValue", label: "Target value", required: true, placeholder: "Desired value" }, { key: "measurementMethod", label: "Measurement method", placeholder: "Survey, system report, KPI dashboard" }, { key: "metricOwner", label: "Metric owner", placeholder: "Name / role" }, { key: "benefitCategory", label: "Benefit category", options: benefitCategoryOptions },
      ]} />
    </FieldGroup>

    if (activeSection === "risksAssumptionsConstraints") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <RecordListField id="risks" label="High-level risks" rows={data.risksAssumptionsConstraints.risks} emptyRow={emptyRisk} onChange={(risks) => setData((current) => ({ ...current, risksAssumptionsConstraints: { ...current.risksAssumptionsConstraints, risks } }))} required description="Add 3-10 risks" fields={[
        { key: "risk", label: "Risk", wide: true, required: true }, { key: "probability", label: "Risk probability", options: riskProbabilityOptions }, { key: "impact", label: "Risk impact", options: riskImpactOptions }, { key: "mitigationPlan", label: "Risk mitigation plan", wide: true, description: "1-3 lines" },
      ]} />
      <TextListField id="assumptions" label="Assumptions" values={data.risksAssumptionsConstraints.assumptions} onChange={(assumptions) => setData((current) => ({ ...current, risksAssumptionsConstraints: { ...current.risksAssumptionsConstraints, assumptions } }))} itemLabel="Assumption" required description="Add 3-10 assumptions" />
      <RecordListField id="constraints" label="Constraints" rows={data.risksAssumptionsConstraints.constraints} emptyRow={emptyConstraint} onChange={(constraints) => setData((current) => ({ ...current, risksAssumptionsConstraints: { ...current.risksAssumptionsConstraints, constraints } }))} required description="Add 3-10 constraints" fields={[
        { key: "constraint", label: "Constraint", wide: true, required: true }, { key: "type", label: "Constraint type", options: constraintTypeOptions }, { key: "impact", label: "Constraint impact", placeholder: "Short impact description" },
      ]} />
    </FieldGroup>

    if (activeSection === "timeline") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <RecordListField id="milestones" label="Milestones timeline" rows={data.timeline.milestones} emptyRow={emptyMilestone} onChange={(milestones) => setData((current) => ({ ...current, timeline: { milestones } }))} required fields={[
        { key: "phase", label: "Phase name", options: phaseOptions }, { key: "milestoneName", label: "Milestone name", required: true, description: "3-100 characters" }, { key: "targetDate", label: "Target date", type: "date", required: true, description: "DD/MM/YYYY" }, { key: "owner", label: "Milestone owner", placeholder: "Name / role" }, { key: "status", label: "Milestone status", options: milestoneStatusOptions }, { key: "description", label: "Milestone description", wide: true, description: "1-3 lines" },
      ]} />
    </FieldGroup>

    if (activeSection === "stakeholders") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <RecordListField id="stakeholders" label="Key stakeholders" rows={data.stakeholders.keyStakeholders} emptyRow={emptyStakeholder} onChange={(keyStakeholders) => setData((current) => ({ ...current, stakeholders: { ...current.stakeholders, keyStakeholders } }))} required fields={[
        { key: "name", label: "Stakeholder name", required: true, placeholder: "Full name" }, { key: "role", label: "Stakeholder role", required: true, options: stakeholderRoleOptions }, { key: "department", label: "Department", required: true, placeholder: "Business department or team" }, { key: "influence", label: "Influence level", required: true, options: influenceOptions }, { key: "interestOrImpact", label: "Interest / impact", wide: true, description: "1-3 lines" },
      ]} />
      <TextListField id="affected-units" label="Business unit(s) affected" values={data.stakeholders.affectedBusinessUnits} onChange={(affectedBusinessUnits) => setData((current) => ({ ...current, stakeholders: { ...current.stakeholders, affectedBusinessUnits } }))} itemLabel="Business unit" description="Add one or more affected business units" />
    </FieldGroup>

    if (activeSection === "budget") return <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <CharterInput id="budget-estimate" label="Budget estimate" inputMode="decimal" placeholder="INR 10L - INR 25L" value={data.budget.budgetEstimate} onChange={(budgetEstimate) => setData((current) => ({ ...current, budget: { ...current.budget, budgetEstimate } }))} required description="Enter a range or approved amount" />
      <CharterInput id="rough-cost-range" label="Rough cost range" inputMode="decimal" placeholder="Low - High estimate" value={data.budget.roughCostRange} onChange={(roughCostRange) => setData((current) => ({ ...current, budget: { ...current.budget, roughCostRange } }))} />
      <CharterInput id="authorized-budget" label="Authorized budget" inputMode="decimal" placeholder="INR 0.00" value={data.budget.authorizedBudget} onChange={(authorizedBudget) => setData((current) => ({ ...current, budget: { ...current.budget, authorizedBudget } }))} />
      <CharterInput id="capex-amount" label="CAPEX amount" inputMode="decimal" placeholder="INR 0.00" value={data.budget.capexAmount} onChange={(capexAmount) => setData((current) => ({ ...current, budget: { ...current.budget, capexAmount } }))} />
      <CharterInput id="opex-amount" label="OPEX amount" inputMode="decimal" placeholder="INR 0.00" value={data.budget.opexAmount} onChange={(opexAmount) => setData((current) => ({ ...current, budget: { ...current.budget, opexAmount } }))} />
      <CharterSelect id="budget-source" label="Budget source" value={data.budget.budgetSource} onChange={(budgetSource) => setData((current) => ({ ...current, budget: { ...current.budget, budgetSource } }))} options={budgetSourceOptions} placeholder="Select budget source" />
      <CharterTextarea id="budget-notes" label="Budget notes" value={data.budget.budgetNotes} onChange={(budgetNotes) => setData((current) => ({ ...current, budget: { ...current.budget, budgetNotes } }))} description="1-5 lines" />
    </FieldGroup>

    return null
  }

  return (
    <form id="project-charter-form" noValidate aria-busy={busy} className="grid h-full min-h-0 min-w-0 lg:grid-cols-[17.5rem_minmax(0,1fr)]" onSubmit={submit}>
      <aside className="hidden min-h-0 border-r bg-background lg:flex lg:flex-col">
        <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-3" aria-label="Project Charter sections">
          {standardSections.map((item) => {
            const missing = issues.filter((issue) => issue.section === item.id).length
            const verified = builtInSectionDone(item.id)
            return <Button key={item.id} type="button" variant="ghost" onClick={() => selectStandardSection(item.id)} className={cn("relative h-11 w-full justify-start gap-2 rounded-none px-3 text-sm", !activeCustomSection && activeSection === item.id ? "bg-[rgb(84_218_255/0.12)] font-medium text-primary shadow-[inset_3px_0_0_var(--brand-blue-3)]" : "text-foreground/80 hover:bg-muted")}><span className="min-w-0 flex-1 truncate text-left">{item.label}</span>{verified ? <Badge variant="secondary" className="bg-[rgb(51_196_129/0.15)] text-[var(--brand-green-4)]"><CheckCircle2Icon data-icon="inline-start" />Verified</Badge> : null}{missing ? <span className="sr-only">{missing} missing required fields</span> : null}</Button>
          })}
          {customSections.length ? (
            <div className="mt-2 border-t pt-2">
              {customSections.map((item) => {
                const verified = customSectionDone(item)
                return <Button key={item.id} type="button" variant="ghost" onClick={() => selectCustomSection(item.id)} className={cn("relative h-11 w-full justify-start gap-2 rounded-none px-3 text-sm", activeCustomSection === item.id ? "bg-[rgb(84_218_255/0.12)] font-medium text-primary shadow-[inset_3px_0_0_var(--brand-blue-3)]" : "text-foreground/80 hover:bg-muted")}><span className="min-w-0 flex-1 truncate text-left">{item.label}</span>{verified ? <Badge variant="secondary" className="bg-[rgb(51_196_129/0.15)] text-[var(--brand-green-4)]"><CheckCircle2Icon data-icon="inline-start" />Verified</Badge> : null}</Button>
              })}
            </div>
          ) : null}
        </nav>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-col">
        {totalSections ? <div className="shrink-0 border-b bg-background px-4 py-2 sm:px-6 lg:hidden">
            <Select value={activeCustomSection ? `custom:${activeCustomSection}` : activeSection} onValueChange={(value) => value.startsWith("custom:") ? selectCustomSection(value.replace("custom:", "")) : selectStandardSection(value as SectionId)}>
              <SelectTrigger className={cn("w-full", fieldInputClass)} aria-label="Project Charter section"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {standardSections.map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}
                  {customSections.map((item) => <SelectItem key={item.id} value={`custom:${item.id}`}>{item.label}</SelectItem>)}
                </SelectGroup>
              </SelectContent>
            </Select>
        </div> : null}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <div className="flex w-full flex-col gap-4">
            {!blankTemplate && aiDraft ? <Alert><SparklesIcon /><AlertTitle>AI-extracted charter is ready</AlertTitle><AlertDescription><div className="flex flex-wrap items-center justify-between gap-3"><span>Apply the extracted values to your editable draft, then continue completing missing fields.</span><Button type="button" size="sm" onClick={applyAiDraft}>Apply to form</Button></div></AlertDescription></Alert> : null}
            {renderSection()}
          </div>
        </div>
      </div>
      <Sheet open={checklistOpen} onOpenChange={setChecklistOpen}>
        <SheetContent side="right" className="border-l bg-background text-foreground shadow-2xl sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Checklist</SheetTitle>
            <SheetDescription>Approved and completed items for this Project Charter draft.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-4">
            {standardSections.map((item) => {
              const done = builtInSectionDone(item.id)
              return (
                <div key={item.id} className="flex items-center gap-3 rounded-md border bg-background px-3 py-2 text-sm">
                  {done ? <CheckCircle2Icon className="text-[var(--brand-green-2)]" /> : <TriangleAlertIcon className="text-red-500" />}
                  <span className="min-w-0 flex-1 font-medium">{item.label}</span>
                  <Badge variant={done ? "secondary" : "outline"} className={done ? "bg-[rgb(51_196_129/0.15)] text-[var(--brand-green-4)]" : undefined}>{done ? "Done" : "Pending"}</Badge>
                </div>
              )
            })}
            {customSections.map((item) => {
              const done = customSectionDone(item)
              return (
                <div key={item.id} className="flex items-center gap-3 rounded-md border bg-background px-3 py-2 text-sm">
                  {done ? <CheckCircle2Icon className="text-[var(--brand-green-2)]" /> : <TriangleAlertIcon className="text-red-500" />}
                  <span className="min-w-0 flex-1 font-medium">{item.label}</span>
                  <Badge variant={done ? "secondary" : "outline"} className={done ? "bg-[rgb(51_196_129/0.15)] text-[var(--brand-green-4)]" : undefined}>{done ? "Done" : "Pending"}</Badge>
                </div>
              )
            })}
            {checklist.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2 text-sm">
                {item.done ? <CheckCircle2Icon className="text-[var(--brand-green-2)]" /> : <TriangleAlertIcon className="text-red-500" />}
                <span className="min-w-0 flex-1">{item.label}</span>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={sectionBuilderOpen} onOpenChange={setSectionBuilderOpen}>
        <SheetContent side="right" className="flex flex-col border-l bg-background text-foreground shadow-2xl data-[side=right]:sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>Add a section</SheetTitle>
            <SheetDescription>Create a PMO-specific section with typed fields.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4">
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="new-section-name" className={labelClass}>Section name <span className="text-red-600">*</span></FieldLabel>
                <Input id="new-section-name" value={newSectionName} onChange={(event) => setNewSectionName(event.target.value)} placeholder="Example: Change approvals" className={fieldInputClass} />
              </Field>
              <FieldSet>
                <div className="flex items-center justify-between gap-3">
                  <p className={cn("text-sm", labelClass)}>Fields</p>
                  <Button type="button" size="sm" variant="outline" onClick={addNewField}><PlusIcon data-icon="inline-start" />Add field</Button>
                </div>
                <div className="flex flex-col gap-3">
                  {newSectionFields.map((field, index) => {
                    const canRemove = newSectionFields.length > 1
                    return (
                      <div key={field.id} className="rounded-md border bg-background p-3">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <p className="text-xs font-semibold text-muted-foreground">Field {index + 1}</p>
                          <Button type="button" size="icon-sm" variant="ghost" disabled={!canRemove} className="text-muted-foreground hover:text-destructive" onClick={() => removeNewField(field.id)} aria-label={`Remove field ${index + 1}`}><Trash2Icon /></Button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field>
                            <FieldLabel htmlFor={`${field.id}-label`} className={labelClass}>Field heading <span className="text-red-600">*</span></FieldLabel>
                            <Input id={`${field.id}-label`} value={field.label} onChange={(event) => updateNewField(field.id, { label: event.target.value })} placeholder="Field heading" className={fieldInputClass} />
                          </Field>
                          <Field>
                            <FieldLabel className={labelClass}>Field type</FieldLabel>
                            <Select value={field.type} onValueChange={(value) => updateNewField(field.id, { type: value as CustomFieldType })}>
                              <SelectTrigger className={fieldInputClass}><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectGroup>
                                  <SelectItem value="text">Short text</SelectItem>
                                  <SelectItem value="long-text">Long text</SelectItem>
                                  <SelectItem value="number">Number</SelectItem>
                                  <SelectItem value="currency">Currency</SelectItem>
                                  <SelectItem value="percentage">Percentage</SelectItem>
                                  <SelectItem value="date">Date</SelectItem>
                                  <SelectItem value="time">Time</SelectItem>
                                  <SelectItem value="email">Email address</SelectItem>
                                  <SelectItem value="phone">Phone number</SelectItem>
                                  <SelectItem value="url">Website / URL</SelectItem>
                                  <SelectItem value="yes-no">Yes / No</SelectItem>
                                </SelectGroup>
                              </SelectContent>
                            </Select>
                          </Field>
                          <Field orientation="horizontal" className="sm:col-span-2">
                            <Switch id={`${field.id}-required`} checked={field.required} onCheckedChange={(checked) => updateNewField(field.id, { required: checked })} />
                            <FieldLabel htmlFor={`${field.id}-required`} className={labelClass}>Mandatory field</FieldLabel>
                          </Field>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </FieldSet>
            </FieldGroup>
          </div>
          <div className="border-t p-4">
            <Button type="button" className="w-full bg-[var(--brand-blue-3)] text-white hover:bg-[var(--brand-blue-4)]" onClick={saveCustomSection}>Save section</Button>
          </div>
        </SheetContent>
      </Sheet>
    </form>
  )
}
