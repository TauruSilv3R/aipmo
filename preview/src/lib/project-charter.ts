import { z } from "zod"

const hasText = (value: unknown) => typeof value === "string" && Boolean(value.trim())
const hasStrings = (value: unknown) => Array.isArray(value) && value.some(hasText)
const hasRows = (value: unknown, key: string) => Array.isArray(value) && value.some((row) => row && typeof row === "object" && hasText((row as Record<string, unknown>)[key]))
const filledStrings = (value: unknown) => Array.isArray(value) ? value.filter(hasText) : []
const filledRows = (value: unknown, key: string) => Array.isArray(value) ? value.filter((row) => row && typeof row === "object" && hasText((row as Record<string, unknown>)[key])) as Array<Record<string, unknown>> : []
const wordCount = (value: string) => value.trim() ? value.trim().split(/\s+/).length : 0

const successMetricSchema = z.object({ metricName: z.string(), baselineValue: z.string(), targetValue: z.string(), measurementMethod: z.string(), metricOwner: z.string(), benefitCategory: z.string() })
const riskSchema = z.object({ risk: z.string(), probability: z.string(), impact: z.string(), mitigationPlan: z.string() })
const constraintSchema = z.object({ constraint: z.string(), type: z.string(), impact: z.string() })
const milestoneSchema = z.object({ phase: z.string(), milestoneName: z.string(), description: z.string(), targetDate: z.string(), owner: z.string(), status: z.string() })
const stakeholderSchema = z.object({ name: z.string(), role: z.string(), department: z.string(), influence: z.string(), interestOrImpact: z.string() })

const charterShape = z.object({
  projectBasics: z.object({ projectName: z.string(), projectId: z.string(), projectType: z.string(), businessUnitsRequesting: z.array(z.string()), buProjectLeads: z.array(z.string()), projectSponsors: z.array(z.string()), assignedProjectManager: z.string(), businessAnalyst: z.string(), proposedStartDate: z.string(), proposedEndDate: z.string() }),
  businessCase: z.object({ businessNeed: z.string(), projectJustification: z.string(), projectPurpose: z.string(), reasonForInitiation: z.array(z.string()), baselineData: z.string(), dataSources: z.array(z.string()) }),
  descriptionAndBenefits: z.object({ projectDescription: z.string(), futureState: z.string(), expectedBenefits: z.array(z.string()), benefitType: z.string(), businessValue: z.string() }),
  scopeAndRequirements: z.object({ highLevelRequirements: z.array(z.string()), projectScope: z.string(), productScope: z.string(), inScope: z.array(z.string()), outOfScope: z.array(z.string()), deliverables: z.array(z.string()), projectWillAchieve: z.array(z.string()), projectWillNotInclude: z.array(z.string()) }),
  successCriteria: z.object({ successCriteria: z.array(z.string()), successMetrics: z.array(successMetricSchema) }),
  risksAssumptionsConstraints: z.object({ risks: z.array(riskSchema), assumptions: z.array(z.string()), constraints: z.array(constraintSchema) }),
  timeline: z.object({ milestones: z.array(milestoneSchema) }),
  stakeholders: z.object({ keyStakeholders: z.array(stakeholderSchema), affectedBusinessUnits: z.array(z.string()) }),
  budget: z.object({ budgetEstimate: z.string(), roughCostRange: z.string(), authorizedBudget: z.string(), capexAmount: z.string(), opexAmount: z.string(), budgetSource: z.string(), budgetNotes: z.string() }),
})

const requiredFields: Array<[path: string, label: string, valid: (data: z.infer<typeof charterShape>) => boolean]> = [
  ["projectBasics.projectName", "Project name", (data) => hasText(data.projectBasics.projectName)],
  ["projectBasics.businessUnitsRequesting", "Business units requesting", (data) => hasStrings(data.projectBasics.businessUnitsRequesting)],
  ["projectBasics.buProjectLeads", "BU project leads", (data) => hasStrings(data.projectBasics.buProjectLeads)],
  ["projectBasics.projectSponsors", "Project sponsors", (data) => hasStrings(data.projectBasics.projectSponsors)],
  ["projectBasics.assignedProjectManager", "Assigned project manager", (data) => hasText(data.projectBasics.assignedProjectManager)],
  ["projectBasics.proposedStartDate", "Proposed start date", (data) => hasText(data.projectBasics.proposedStartDate)],
  ["projectBasics.proposedEndDate", "Proposed end date", (data) => hasText(data.projectBasics.proposedEndDate)],
  ["businessCase.businessNeed", "Business need", (data) => hasText(data.businessCase.businessNeed)],
  ["businessCase.projectJustification", "Project justification", (data) => hasText(data.businessCase.projectJustification)],
  ["businessCase.projectPurpose", "Project purpose", (data) => hasText(data.businessCase.projectPurpose)],
  ["descriptionAndBenefits.projectDescription", "Project description", (data) => hasText(data.descriptionAndBenefits.projectDescription)],
  ["descriptionAndBenefits.expectedBenefits", "Expected benefits", (data) => hasStrings(data.descriptionAndBenefits.expectedBenefits)],
  ["scopeAndRequirements.highLevelRequirements", "High-level requirements", (data) => hasStrings(data.scopeAndRequirements.highLevelRequirements)],
  ["scopeAndRequirements.projectScope", "Project scope", (data) => hasText(data.scopeAndRequirements.projectScope)],
  ["scopeAndRequirements.inScope", "In scope", (data) => hasStrings(data.scopeAndRequirements.inScope)],
  ["scopeAndRequirements.outOfScope", "Out of scope", (data) => hasStrings(data.scopeAndRequirements.outOfScope)],
  ["successCriteria.successCriteria", "Success criteria", (data) => hasStrings(data.successCriteria.successCriteria)],
  ["successCriteria.successMetrics", "Success metric name and target value", (data) => data.successCriteria.successMetrics.some((metric) => hasText(metric.metricName) && hasText(metric.targetValue))],
  ["risksAssumptionsConstraints.risks", "Risks", (data) => hasRows(data.risksAssumptionsConstraints.risks, "risk")],
  ["risksAssumptionsConstraints.assumptions", "Assumptions", (data) => hasStrings(data.risksAssumptionsConstraints.assumptions)],
  ["risksAssumptionsConstraints.constraints", "Constraints", (data) => hasRows(data.risksAssumptionsConstraints.constraints, "constraint")],
  ["timeline.milestones", "Milestone name and target date", (data) => data.timeline.milestones.some((milestone) => hasText(milestone.milestoneName) && hasText(milestone.targetDate))],
  ["stakeholders.keyStakeholders", "Stakeholder name, role, department, and influence", (data) => data.stakeholders.keyStakeholders.some((stakeholder) => hasText(stakeholder.name) && hasText(stakeholder.role) && hasText(stakeholder.department) && hasText(stakeholder.influence))],
  ["budget.budgetEstimate", "Budget estimate", (data) => hasText(data.budget.budgetEstimate)],
]

export const projectCharterSchema = charterShape.superRefine((data, context) => {
  const issue = (path: string, message: string) => context.addIssue({ code: "custom", path: path.split("."), message })
  const words = (path: string, label: string, value: string, min: number, max: number, optional = false) => {
    if (!hasText(value)) return
    const count = wordCount(value)
    if (count < min || count > max) issue(path, `${label} must contain ${min}-${max} words`)
  }
  const listRange = (path: string, label: string, value: string[], min: number, max: number, optional = false) => {
    const count = filledStrings(value).length
    if (count === 0) return
    if (count < min || count > max) issue(path, `${label} must contain ${min}-${max} items`)
  }

  for (const [path, label, valid] of requiredFields) {
    if (!valid(data)) issue(path, label)
  }
  if (hasText(data.projectBasics.projectName) && (data.projectBasics.projectName.trim().length < 3 || data.projectBasics.projectName.trim().length > 120)) issue("projectBasics.projectName", "Project name must contain 3-120 characters")
  if (hasText(data.projectBasics.projectId) && !/^[a-z0-9-]+$/i.test(data.projectBasics.projectId.trim())) issue("projectBasics.projectId", "Project ID must be alphanumeric and may include hyphens")
  words("businessCase.businessNeed", "Business need", data.businessCase.businessNeed, 100, 500)
  words("businessCase.projectJustification", "Project justification", data.businessCase.projectJustification, 100, 500)
  words("businessCase.projectPurpose", "Project purpose", data.businessCase.projectPurpose, 50, 250)
  words("descriptionAndBenefits.projectDescription", "Project description", data.descriptionAndBenefits.projectDescription, 150, 600)
  words("descriptionAndBenefits.futureState", "Future state", data.descriptionAndBenefits.futureState, 100, 400, true)
  words("descriptionAndBenefits.businessValue", "Business value", data.descriptionAndBenefits.businessValue, 50, 250, true)
  listRange("descriptionAndBenefits.expectedBenefits", "Expected benefits", data.descriptionAndBenefits.expectedBenefits, 3, 10)
  listRange("scopeAndRequirements.highLevelRequirements", "High-level requirements", data.scopeAndRequirements.highLevelRequirements, 5, 15)
  listRange("scopeAndRequirements.inScope", "In-scope items", data.scopeAndRequirements.inScope, 3, 15)
  listRange("scopeAndRequirements.outOfScope", "Out-of-scope items", data.scopeAndRequirements.outOfScope, 3, 15)
  listRange("scopeAndRequirements.deliverables", "Deliverables", data.scopeAndRequirements.deliverables, 3, 10, true)
  listRange("scopeAndRequirements.projectWillAchieve", "Project outcomes", data.scopeAndRequirements.projectWillAchieve, 3, 10, true)
  listRange("scopeAndRequirements.projectWillNotInclude", "Project exclusions", data.scopeAndRequirements.projectWillNotInclude, 3, 10, true)
  listRange("successCriteria.successCriteria", "Success criteria", data.successCriteria.successCriteria, 3, 10)
  data.successCriteria.successMetrics.filter((metric) => Object.values(metric).some(hasText)).forEach((metric) => {
    if (!hasText(metric.metricName) || !hasText(metric.targetValue)) issue("successCriteria.successMetrics", "Every success metric requires a metric name and target value")
  })
  const risks = filledRows(data.risksAssumptionsConstraints.risks, "risk")
  if (risks.length > 0 && (risks.length < 3 || risks.length > 10)) issue("risksAssumptionsConstraints.risks", "High-level risks must contain 3-10 items")
  listRange("risksAssumptionsConstraints.assumptions", "Assumptions", data.risksAssumptionsConstraints.assumptions, 3, 10)
  const constraints = filledRows(data.risksAssumptionsConstraints.constraints, "constraint")
  if (constraints.length > 0 && (constraints.length < 3 || constraints.length > 10)) issue("risksAssumptionsConstraints.constraints", "Constraints must contain 3-10 items")
  data.timeline.milestones.filter((milestone) => hasText(milestone.milestoneName)).forEach((milestone) => {
    const length = milestone.milestoneName.trim().length
    if (length < 3 || length > 100) issue("timeline.milestones", "Milestone names must contain 3-100 characters")
    if (!hasText(milestone.targetDate)) issue("timeline.milestones", "Every milestone requires a target date")
  })
  data.stakeholders.keyStakeholders.filter((stakeholder) => hasText(stakeholder.name)).forEach((stakeholder) => {
    if (!hasText(stakeholder.role) || !hasText(stakeholder.department) || !hasText(stakeholder.influence)) issue("stakeholders.keyStakeholders", "Every stakeholder requires a role, department, and influence level")
  })
  if (hasText(data.projectBasics.proposedStartDate) && hasText(data.projectBasics.proposedEndDate) && data.projectBasics.proposedEndDate < data.projectBasics.proposedStartDate) {
    issue("projectBasics.proposedEndDate", "Proposed end date must be on or after the start date")
  }
})

export type ProjectCharterData = z.infer<typeof charterShape>
export type SuccessMetric = z.infer<typeof successMetricSchema>
export type Risk = z.infer<typeof riskSchema>
export type Constraint = z.infer<typeof constraintSchema>
export type Milestone = z.infer<typeof milestoneSchema>
export type Stakeholder = z.infer<typeof stakeholderSchema>

export type CharterSectionId = keyof ProjectCharterData | "review"
export type ValidationIssue = { path: string; label: string; section: keyof ProjectCharterData }

export const projectCharterDraftKey = "pmo-project-charter-draft-v1"
export const projectCharterAiDraftKey = "pmo-project-charter-ai-draft-v1"

export const emptyMetric = (): SuccessMetric => ({ metricName: "", baselineValue: "", targetValue: "", measurementMethod: "", metricOwner: "", benefitCategory: "" })
export const emptyRisk = (): Risk => ({ risk: "", probability: "", impact: "", mitigationPlan: "" })
export const emptyConstraint = (): Constraint => ({ constraint: "", type: "", impact: "" })
export const emptyMilestone = (): Milestone => ({ phase: "", milestoneName: "", description: "", targetDate: "", owner: "", status: "" })
export const emptyStakeholder = (): Stakeholder => ({ name: "", role: "", department: "", influence: "", interestOrImpact: "" })

export const emptyProjectCharter = (): ProjectCharterData => ({
  projectBasics: { projectName: "", projectId: "", projectType: "", businessUnitsRequesting: [], buProjectLeads: [], projectSponsors: [], assignedProjectManager: "", businessAnalyst: "", proposedStartDate: "", proposedEndDate: "" },
  businessCase: { businessNeed: "", projectJustification: "", projectPurpose: "", reasonForInitiation: [], baselineData: "", dataSources: [] },
  descriptionAndBenefits: { projectDescription: "", futureState: "", expectedBenefits: [], benefitType: "", businessValue: "" },
  scopeAndRequirements: { highLevelRequirements: [], projectScope: "", productScope: "", inScope: [], outOfScope: [], deliverables: [], projectWillAchieve: [], projectWillNotInclude: [] },
  successCriteria: { successCriteria: [], successMetrics: [emptyMetric()] },
  risksAssumptionsConstraints: { risks: [emptyRisk()], assumptions: [], constraints: [emptyConstraint()] },
  timeline: { milestones: [emptyMilestone()] },
  stakeholders: { keyStakeholders: [emptyStakeholder()], affectedBusinessUnits: [] },
  budget: { budgetEstimate: "", roughCostRange: "", authorizedBudget: "", capexAmount: "", opexAmount: "", budgetSource: "", budgetNotes: "" },
})

export function loadProjectCharterDraft(key = projectCharterDraftKey) {
  try {
    const saved = window.localStorage.getItem(key)
    if (!saved) return emptyProjectCharter()
    const parsed = charterShape.safeParse(normalizeProjectCharter(JSON.parse(saved)))
    return parsed.success ? parsed.data : emptyProjectCharter()
  } catch {
    return emptyProjectCharter()
  }
}

function normalizeProjectCharter(value: unknown): ProjectCharterData {
  const fallback = emptyProjectCharter()
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {}
  for (const section of Object.keys(fallback) as Array<keyof ProjectCharterData>) {
    const source = input[section] && typeof input[section] === "object" ? input[section] as Record<string, unknown> : {}
    const target = fallback[section] as Record<string, unknown>
    for (const key of Object.keys(target)) {
      const expected = target[key]
      const received = source[key]
      target[key] = Array.isArray(expected) ? (Array.isArray(received) ? received : expected) : (typeof received === "string" ? received : expected)
    }
  }
  fallback.successCriteria.successMetrics = (Array.isArray(fallback.successCriteria.successMetrics) ? fallback.successCriteria.successMetrics : []).map((metric) => {
    const legacy = metric as SuccessMetric & { benefitType?: string }
    return { ...emptyMetric(), ...metric, benefitCategory: metric.benefitCategory || legacy.benefitType || "" }
  })
  return fallback
}

export function validateProjectCharter(data: ProjectCharterData): ValidationIssue[] {
  const result = projectCharterSchema.safeParse(data)
  if (result.success) return []
  return result.error.issues.map((issue) => ({ path: issue.path.join("."), label: issue.message, section: issue.path[0] as keyof ProjectCharterData }))
}

function useful(value: unknown) {
  if (typeof value === "string") return Boolean(value.trim())
  if (Array.isArray(value)) return value.some((item) => typeof item === "string" ? Boolean(item.trim()) : item && Object.values(item).some(useful))
  return false
}

function choose<T>(current: T, incoming: T): T {
  return useful(incoming) ? incoming : current
}

export function mergeProjectCharter(current: ProjectCharterData, incoming: ProjectCharterData): ProjectCharterData {
  const normalizedCurrent = normalizeProjectCharter(current)
  const normalizedIncoming = normalizeProjectCharter(incoming)
  const merged = emptyProjectCharter()
  for (const section of Object.keys(merged) as Array<keyof ProjectCharterData>) {
    const currentSection = normalizedCurrent[section] as Record<string, unknown>
    const incomingSection = normalizedIncoming[section] as Record<string, unknown> | undefined
    const target = merged[section] as Record<string, unknown>
    for (const key of Object.keys(target)) target[key] = choose(currentSection?.[key], incomingSection?.[key])
  }
  return merged
}
