const fs = require("fs")
const path = require("path")
const {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, PageNumber, Packer, Paragraph,
  ShadingType, Table, TableCell, TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType,
} = require("docx")
const { config } = require("./config")

const BLUE = "0078D4"
const DARK_BLUE = "0F3464"
const GREEN = "107C41"
const LIGHT_BLUE = "EAF5FC"
const LIGHT_GREEN = "E8F7F0"
const BORDER = "B9DDF3"
const TEXT = "243746"
const TEMPLATE_NAME = "102. Project Charter Template.docx"

const emptyProjectCharter = () => ({
  projectBasics: { projectName: "", projectId: "", projectType: "", businessUnitsRequesting: [], buProjectLeads: [], projectSponsors: [], assignedProjectManager: "", businessAnalyst: "", proposedStartDate: "", proposedEndDate: "" },
  businessCase: { businessNeed: "", projectJustification: "", projectPurpose: "", reasonForInitiation: [], baselineData: "", dataSources: [] },
  descriptionAndBenefits: { projectDescription: "", futureState: "", expectedBenefits: [], benefitType: "", businessValue: "" },
  scopeAndRequirements: { highLevelRequirements: [], projectScope: "", productScope: "", inScope: [], outOfScope: [], deliverables: [], projectWillAchieve: [], projectWillNotInclude: [] },
  successCriteria: { successCriteria: [], successMetrics: [{ metricName: "", baselineValue: "", targetValue: "", measurementMethod: "", metricOwner: "", benefitCategory: "" }] },
  risksAssumptionsConstraints: { risks: [{ risk: "", probability: "", impact: "", mitigationPlan: "" }], assumptions: [], constraints: [{ constraint: "", type: "", impact: "" }] },
  timeline: { milestones: [{ phase: "", milestoneName: "", description: "", targetDate: "", owner: "", status: "" }] },
  stakeholders: { keyStakeholders: [{ name: "", role: "", department: "", influence: "", interestOrImpact: "" }], affectedBusinessUnits: [] },
  budget: { budgetEstimate: "", roughCostRange: "", authorizedBudget: "", capexAmount: "", opexAmount: "", budgetSource: "", budgetNotes: "" },
})

const string = { type: "string" }
const strings = { type: "array", items: string }
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties) })
const objects = (properties) => ({ type: "array", items: object(properties) })

const projectCharterSchema = object({
  projectBasics: object({ projectName: string, projectId: string, projectType: string, businessUnitsRequesting: strings, buProjectLeads: strings, projectSponsors: strings, assignedProjectManager: string, businessAnalyst: string, proposedStartDate: string, proposedEndDate: string }),
  businessCase: object({ businessNeed: string, projectJustification: string, projectPurpose: string, reasonForInitiation: strings, baselineData: string, dataSources: strings }),
  descriptionAndBenefits: object({ projectDescription: string, futureState: string, expectedBenefits: strings, benefitType: string, businessValue: string }),
  scopeAndRequirements: object({ highLevelRequirements: strings, projectScope: string, productScope: string, inScope: strings, outOfScope: strings, deliverables: strings, projectWillAchieve: strings, projectWillNotInclude: strings }),
  successCriteria: object({ successCriteria: strings, successMetrics: objects({ metricName: string, baselineValue: string, targetValue: string, measurementMethod: string, metricOwner: string, benefitCategory: string }) }),
  risksAssumptionsConstraints: object({ risks: objects({ risk: string, probability: string, impact: string, mitigationPlan: string }), assumptions: strings, constraints: objects({ constraint: string, type: string, impact: string }) }),
  timeline: object({ milestones: objects({ phase: string, milestoneName: string, description: string, targetDate: string, owner: string, status: string }) }),
  stakeholders: object({ keyStakeholders: objects({ name: string, role: string, department: string, influence: string, interestOrImpact: string }), affectedBusinessUnits: strings }),
  budget: object({ budgetEstimate: string, roughCostRange: string, authorizedBudget: string, capexAmount: string, opexAmount: string, budgetSource: string, budgetNotes: string }),
})

const hasText = (value) => typeof value === "string" && Boolean(value.trim())
const hasStrings = (value) => Array.isArray(value) && value.some(hasText)
const hasRows = (value, key) => Array.isArray(value) && value.some((row) => row && hasText(row[key]))
const filledStrings = (value) => Array.isArray(value) ? value.filter(hasText) : []
const filledRows = (value, key) => Array.isArray(value) ? value.filter((row) => row && hasText(row[key])) : []
const wordCount = (value) => hasText(value) ? value.trim().split(/\s+/).length : 0

function validateProjectCharter(data) {
  const requirements = [
    [hasText(data?.projectBasics?.projectName), "projectBasics.projectName", "Project name", "projectBasics"],
    [hasStrings(data?.projectBasics?.businessUnitsRequesting), "projectBasics.businessUnitsRequesting", "Business units requesting", "projectBasics"],
    [hasStrings(data?.projectBasics?.buProjectLeads), "projectBasics.buProjectLeads", "BU project leads", "projectBasics"],
    [hasStrings(data?.projectBasics?.projectSponsors), "projectBasics.projectSponsors", "Project sponsors", "projectBasics"],
    [hasText(data?.projectBasics?.assignedProjectManager), "projectBasics.assignedProjectManager", "Assigned project manager", "projectBasics"],
    [hasText(data?.projectBasics?.proposedStartDate), "projectBasics.proposedStartDate", "Proposed start date", "projectBasics"],
    [hasText(data?.projectBasics?.proposedEndDate), "projectBasics.proposedEndDate", "Proposed end date", "projectBasics"],
    [hasText(data?.businessCase?.businessNeed), "businessCase.businessNeed", "Business need", "businessCase"],
    [hasText(data?.businessCase?.projectJustification), "businessCase.projectJustification", "Project justification", "businessCase"],
    [hasText(data?.businessCase?.projectPurpose), "businessCase.projectPurpose", "Project purpose", "businessCase"],
    [hasText(data?.descriptionAndBenefits?.projectDescription), "descriptionAndBenefits.projectDescription", "Project description", "descriptionAndBenefits"],
    [hasStrings(data?.descriptionAndBenefits?.expectedBenefits), "descriptionAndBenefits.expectedBenefits", "Expected benefits", "descriptionAndBenefits"],
    [hasStrings(data?.scopeAndRequirements?.highLevelRequirements), "scopeAndRequirements.highLevelRequirements", "High-level requirements", "scopeAndRequirements"],
    [hasText(data?.scopeAndRequirements?.projectScope), "scopeAndRequirements.projectScope", "Project scope", "scopeAndRequirements"],
    [hasStrings(data?.scopeAndRequirements?.inScope), "scopeAndRequirements.inScope", "In scope", "scopeAndRequirements"],
    [hasStrings(data?.scopeAndRequirements?.outOfScope), "scopeAndRequirements.outOfScope", "Out of scope", "scopeAndRequirements"],
    [hasStrings(data?.successCriteria?.successCriteria), "successCriteria.successCriteria", "Success criteria", "successCriteria"],
    [Array.isArray(data?.successCriteria?.successMetrics) && data.successCriteria.successMetrics.some((metric) => hasText(metric?.metricName) && hasText(metric?.targetValue)), "successCriteria.successMetrics", "Success metric name and target value", "successCriteria"],
    [hasRows(data?.risksAssumptionsConstraints?.risks, "risk"), "risksAssumptionsConstraints.risks", "Risks", "risksAssumptionsConstraints"],
    [hasStrings(data?.risksAssumptionsConstraints?.assumptions), "risksAssumptionsConstraints.assumptions", "Assumptions", "risksAssumptionsConstraints"],
    [hasRows(data?.risksAssumptionsConstraints?.constraints, "constraint"), "risksAssumptionsConstraints.constraints", "Constraints", "risksAssumptionsConstraints"],
    [Array.isArray(data?.timeline?.milestones) && data.timeline.milestones.some((milestone) => hasText(milestone?.milestoneName) && hasText(milestone?.targetDate)), "timeline.milestones", "Milestone name and target date", "timeline"],
    [Array.isArray(data?.stakeholders?.keyStakeholders) && data.stakeholders.keyStakeholders.some((stakeholder) => hasText(stakeholder?.name) && hasText(stakeholder?.role) && hasText(stakeholder?.department) && hasText(stakeholder?.influence)), "stakeholders.keyStakeholders", "Stakeholder name, role, department, and influence", "stakeholders"],
    [hasText(data?.budget?.budgetEstimate), "budget.budgetEstimate", "Budget estimate", "budget"],
  ]
  const issues = requirements.flatMap(([valid, fieldPath, label, section]) => valid ? [] : [{ path: fieldPath, label, section }])
  const addIssue = (path, label, section) => issues.push({ path, label, section })
  const words = (path, label, value, min, max, section, optional = false) => {
    if (!hasText(value)) return
    const count = wordCount(value)
    if (count < min || count > max) addIssue(path, `${label} must contain ${min}-${max} words`, section)
  }
  const listRange = (path, label, value, min, max, section, optional = false) => {
    const count = filledStrings(value).length
    if (count === 0) return
    if (count < min || count > max) addIssue(path, `${label} must contain ${min}-${max} items`, section)
  }
  if (hasText(data?.projectBasics?.projectName) && (data.projectBasics.projectName.trim().length < 3 || data.projectBasics.projectName.trim().length > 120)) addIssue("projectBasics.projectName", "Project name must contain 3-120 characters", "projectBasics")
  if (hasText(data?.projectBasics?.projectId) && !/^[a-z0-9-]+$/i.test(data.projectBasics.projectId.trim())) addIssue("projectBasics.projectId", "Project ID must be alphanumeric and may include hyphens", "projectBasics")
  words("businessCase.businessNeed", "Business need", data?.businessCase?.businessNeed, 100, 500, "businessCase")
  words("businessCase.projectJustification", "Project justification", data?.businessCase?.projectJustification, 100, 500, "businessCase")
  words("businessCase.projectPurpose", "Project purpose", data?.businessCase?.projectPurpose, 50, 250, "businessCase")
  words("descriptionAndBenefits.projectDescription", "Project description", data?.descriptionAndBenefits?.projectDescription, 150, 600, "descriptionAndBenefits")
  words("descriptionAndBenefits.futureState", "Future state", data?.descriptionAndBenefits?.futureState, 100, 400, "descriptionAndBenefits", true)
  words("descriptionAndBenefits.businessValue", "Business value", data?.descriptionAndBenefits?.businessValue, 50, 250, "descriptionAndBenefits", true)
  listRange("descriptionAndBenefits.expectedBenefits", "Expected benefits", data?.descriptionAndBenefits?.expectedBenefits, 3, 10, "descriptionAndBenefits")
  listRange("scopeAndRequirements.highLevelRequirements", "High-level requirements", data?.scopeAndRequirements?.highLevelRequirements, 5, 15, "scopeAndRequirements")
  listRange("scopeAndRequirements.inScope", "In-scope items", data?.scopeAndRequirements?.inScope, 3, 15, "scopeAndRequirements")
  listRange("scopeAndRequirements.outOfScope", "Out-of-scope items", data?.scopeAndRequirements?.outOfScope, 3, 15, "scopeAndRequirements")
  listRange("scopeAndRequirements.deliverables", "Deliverables", data?.scopeAndRequirements?.deliverables, 3, 10, "scopeAndRequirements", true)
  listRange("scopeAndRequirements.projectWillAchieve", "Project outcomes", data?.scopeAndRequirements?.projectWillAchieve, 3, 10, "scopeAndRequirements", true)
  listRange("scopeAndRequirements.projectWillNotInclude", "Project exclusions", data?.scopeAndRequirements?.projectWillNotInclude, 3, 10, "scopeAndRequirements", true)
  listRange("successCriteria.successCriteria", "Success criteria", data?.successCriteria?.successCriteria, 3, 10, "successCriteria")
  if (Array.isArray(data?.successCriteria?.successMetrics)) data.successCriteria.successMetrics.filter((metric) => metric && Object.values(metric).some(hasText)).forEach((metric) => {
    if (!hasText(metric.metricName) || !hasText(metric.targetValue)) addIssue("successCriteria.successMetrics", "Every success metric requires a metric name and target value", "successCriteria")
  })
  const risks = filledRows(data?.risksAssumptionsConstraints?.risks, "risk")
  if (risks.length > 0 && (risks.length < 3 || risks.length > 10)) addIssue("risksAssumptionsConstraints.risks", "High-level risks must contain 3-10 items", "risksAssumptionsConstraints")
  listRange("risksAssumptionsConstraints.assumptions", "Assumptions", data?.risksAssumptionsConstraints?.assumptions, 3, 10, "risksAssumptionsConstraints")
  const constraints = filledRows(data?.risksAssumptionsConstraints?.constraints, "constraint")
  if (constraints.length > 0 && (constraints.length < 3 || constraints.length > 10)) addIssue("risksAssumptionsConstraints.constraints", "Constraints must contain 3-10 items", "risksAssumptionsConstraints")
  filledRows(data?.timeline?.milestones, "milestoneName").forEach((milestone) => {
    const length = milestone.milestoneName.trim().length
    if (length < 3 || length > 100) addIssue("timeline.milestones", "Milestone names must contain 3-100 characters", "timeline")
    if (!hasText(milestone.targetDate)) addIssue("timeline.milestones", "Every milestone requires a target date", "timeline")
  })
  filledRows(data?.stakeholders?.keyStakeholders, "name").forEach((stakeholder) => {
    if (!hasText(stakeholder.role) || !hasText(stakeholder.department) || !hasText(stakeholder.influence)) addIssue("stakeholders.keyStakeholders", "Every stakeholder requires a role, department, and influence level", "stakeholders")
  })
  const start = data?.projectBasics?.proposedStartDate
  const end = data?.projectBasics?.proposedEndDate
  if (hasText(start) && hasText(end) && end < start) issues.push({ path: "projectBasics.proposedEndDate", label: "Proposed end date must be on or after the start date", section: "projectBasics" })
  return issues
}

function normalizeCharter(value) {
  const fallback = emptyProjectCharter()
  const input = value && typeof value === "object" ? value : {}
  for (const section of Object.keys(fallback)) {
    const source = input[section] && typeof input[section] === "object" ? input[section] : {}
    for (const key of Object.keys(fallback[section])) {
      const expected = fallback[section][key]
      const received = source[key]
      fallback[section][key] = Array.isArray(expected) ? (Array.isArray(received) ? received : expected) : (typeof received === "string" ? received : "")
    }
  }
  fallback.successCriteria.successMetrics = fallback.successCriteria.successMetrics.map((metric) => ({
    metricName: typeof metric?.metricName === "string" ? metric.metricName : "",
    baselineValue: typeof metric?.baselineValue === "string" ? metric.baselineValue : "",
    targetValue: typeof metric?.targetValue === "string" ? metric.targetValue : "",
    measurementMethod: typeof metric?.measurementMethod === "string" ? metric.measurementMethod : "",
    metricOwner: typeof metric?.metricOwner === "string" ? metric.metricOwner : "",
    benefitCategory: typeof metric?.benefitCategory === "string" ? metric.benefitCategory : (typeof metric?.benefitType === "string" ? metric.benefitType : ""),
  }))
  return fallback
}

function useful(value) {
  if (typeof value === "string") return Boolean(value.trim())
  if (Array.isArray(value)) return value.some((item) => typeof item === "string" ? Boolean(item.trim()) : item && Object.values(item).some(useful))
  return false
}

function mergeProjectCharter(currentValue, incomingValue) {
  const current = normalizeCharter(currentValue)
  const incoming = normalizeCharter(incomingValue)
  const merged = emptyProjectCharter()
  for (const section of Object.keys(merged)) {
    for (const key of Object.keys(merged[section])) merged[section][key] = useful(incoming[section][key]) ? incoming[section][key] : current[section][key]
  }
  return merged
}

const text = (value) => {
  if (!hasText(value)) return "Not provided"
  const normalized = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    const [year, month, day] = normalized.split("-")
    return `${day}/${month}/${year}`
  }
  return normalized
}
const list = (value) => Array.isArray(value) ? value.filter(hasText).map((item) => item.trim()) : []
const rows = (value, key) => Array.isArray(value) ? value.filter((item) => item && hasText(item[key])) : []
const display = (value) => {
  if (Array.isArray(value)) {
    const values = value.map((item) => typeof item === "string" ? item.trim() : Object.values(item || {}).filter(hasText).join(" | ")).filter(hasText)
    return values.length ? values.join("; ") : "Not provided"
  }
  return text(value)
}

function paragraph(value, options = {}) {
  return new Paragraph({ spacing: { after: 100 }, ...options, children: [new TextRun({ text: text(value), size: 20, color: TEXT })] })
}

function heading(value, level = HeadingLevel.HEADING_1) {
  return new Paragraph({ heading: level, keepNext: true, spacing: { before: level === HeadingLevel.HEADING_1 ? 300 : 180, after: 100 }, border: level === HeadingLevel.HEADING_1 ? { bottom: { color: BORDER, size: 8, style: BorderStyle.SINGLE, space: 4 } } : undefined, children: [new TextRun({ text: value, bold: true, color: level === HeadingLevel.HEADING_1 ? DARK_BLUE : GREEN, size: level === HeadingLevel.HEADING_1 ? 28 : 22 })] })
}

function bullets(items) {
  const values = list(items)
  return (values.length ? values : ["Not provided"]).map((item) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 70 }, children: [new TextRun({ text: item, size: 20, color: TEXT })] }))
}

const cellBorders = { top: { style: BorderStyle.SINGLE, size: 2, color: BORDER }, bottom: { style: BorderStyle.SINGLE, size: 2, color: BORDER }, left: { style: BorderStyle.SINGLE, size: 2, color: BORDER }, right: { style: BorderStyle.SINGLE, size: 2, color: BORDER } }

function dataTable(headers, dataRows, widths) {
  const header = new TableRow({ tableHeader: true, children: headers.map((label, index) => new TableCell({ width: { size: widths[index], type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: DARK_BLUE }, borders: cellBorders, verticalAlign: VerticalAlign.CENTER, margins: { top: 90, bottom: 90, left: 100, right: 100 }, children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, color: "FFFFFF", size: 18 })] })] })) })
  const body = (dataRows.length ? dataRows : [headers.map(() => "Not provided")]).map((row, rowIndex) => new TableRow({ cantSplit: true, children: headers.map((_, index) => new TableCell({ width: { size: widths[index], type: WidthType.PERCENTAGE }, shading: rowIndex % 2 ? { type: ShadingType.CLEAR, fill: "F7FBFE" } : undefined, borders: cellBorders, verticalAlign: VerticalAlign.TOP, margins: { top: 80, bottom: 80, left: 100, right: 100 }, children: [new Paragraph({ children: [new TextRun({ text: text(row[index]), size: 18, color: TEXT })] })] })) }))
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, rows: [header, ...body] })
}

function fieldTable(items) {
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, rows: items.map(([label, value], index) => new TableRow({ cantSplit: true, children: [
    new TableCell({ width: { size: 32, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: index % 2 ? LIGHT_GREEN : LIGHT_BLUE }, borders: cellBorders, margins: { top: 80, bottom: 80, left: 100, right: 100 }, children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, color: DARK_BLUE, size: 18 })] })] }),
    new TableCell({ width: { size: 68, type: WidthType.PERCENTAGE }, borders: cellBorders, margins: { top: 80, bottom: 80, left: 100, right: 100 }, children: [new Paragraph({ children: [new TextRun({ text: display(value), color: TEXT, size: 18 })] })] }),
  ] })) })
}

function spacer() { return new Paragraph({ spacing: { after: 100 } }) }
function sectionBlock(title, items) { return [heading(title), fieldTable(items), spacer()] }

async function writeProjectCharter(filePath, rawData) {
  const templatePath = path.join(config.sampleRoot, TEMPLATE_NAME)
  if (!fs.existsSync(templatePath)) throw Object.assign(new Error(`Required Project Charter template is missing: ${TEMPLATE_NAME}`), { status: 422 })
  const data = normalizeCharter(rawData)
  const basics = data.projectBasics
  const scope = data.scopeAndRequirements
  const rac = data.risksAssumptionsConstraints
  const metricRows = rows(data.successCriteria.successMetrics, "metricName")
  const riskRows = rows(rac.risks, "risk")
  const constraintRows = rows(rac.constraints, "constraint")
  const milestoneRows = rows(data.timeline.milestones, "milestoneName")
  const stakeholderRows = rows(data.stakeholders.keyStakeholders, "name")
  const children = [
    new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 80, after: 120 }, children: [new TextRun({ text: "Project Charter", bold: true, color: DARK_BLUE, size: 40 })] }),
    new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 260 }, children: [new TextRun({ text: text(basics.projectName), bold: true, color: BLUE, size: 28 })] }),
    ...sectionBlock("Project basics", [["Project name", basics.projectName], ["Project ID", basics.projectId], ["Project type", basics.projectType], ["Business units requesting", basics.businessUnitsRequesting], ["BU project leads", basics.buProjectLeads], ["Project sponsors", basics.projectSponsors], ["Assigned project manager", basics.assignedProjectManager], ["Business analyst", basics.businessAnalyst], ["Proposed start date", basics.proposedStartDate], ["Proposed end date", basics.proposedEndDate]]),
    ...sectionBlock("Business need & justification", [["Business need / problem statement", data.businessCase.businessNeed], ["Project justification", data.businessCase.projectJustification], ["Project purpose", data.businessCase.projectPurpose], ["Reason for initiation", data.businessCase.reasonForInitiation], ["Current state / baseline", data.businessCase.baselineData], ["Data sources used", data.businessCase.dataSources]]),
    ...sectionBlock("Description & benefits", [["Project description", data.descriptionAndBenefits.projectDescription], ["Future state", data.descriptionAndBenefits.futureState], ["Expected benefits", data.descriptionAndBenefits.expectedBenefits], ["Benefit type", data.descriptionAndBenefits.benefitType], ["Business value", data.descriptionAndBenefits.businessValue]]),
    ...sectionBlock("Scope & requirements", [["Project scope", scope.projectScope], ["Product scope", scope.productScope], ["High-level requirements", scope.highLevelRequirements], ["In scope", scope.inScope], ["Out of scope", scope.outOfScope], ["Deliverables", scope.deliverables], ["Project will achieve", scope.projectWillAchieve], ["Project will not include", scope.projectWillNotInclude]]),
    heading("Success criteria & metrics"),
    fieldTable([["Project success criteria", data.successCriteria.successCriteria]]),
    heading("Success metrics", HeadingLevel.HEADING_2),
    dataTable(["Metric name", "Baseline", "Target", "Measurement method", "Metric owner", "Benefit category"], metricRows.map((item) => [item.metricName, item.baselineValue, item.targetValue, item.measurementMethod, item.metricOwner, item.benefitCategory]), [18, 12, 12, 22, 16, 20]),
    spacer(),
    heading("Risks, assumptions & constraints"),
    heading("High-level risks", HeadingLevel.HEADING_2),
    dataTable(["Risk", "Probability", "Impact", "Mitigation plan"], riskRows.map((item) => [item.risk, item.probability, item.impact, item.mitigationPlan]), [36, 14, 14, 36]),
    heading("Assumptions", HeadingLevel.HEADING_2),
    ...bullets(rac.assumptions),
    heading("Constraints", HeadingLevel.HEADING_2),
    dataTable(["Constraint", "Type", "Impact"], constraintRows.map((item) => [item.constraint, item.type, item.impact]), [40, 25, 35]),
    spacer(),
    heading("Milestones timeline"),
    dataTable(["Phase", "Milestone", "Description", "Target date", "Owner", "Status"], milestoneRows.map((item) => [item.phase, item.milestoneName, item.description, item.targetDate, item.owner, item.status]), [12, 18, 24, 13, 15, 18]),
    spacer(),
    heading("Stakeholders"),
    dataTable(["Name", "Role", "Department", "Influence", "Interest / impact"], stakeholderRows.map((item) => [item.name, item.role, item.department, item.influence, item.interestOrImpact]), [20, 15, 20, 12, 33]),
    heading("Business unit(s) affected", HeadingLevel.HEADING_2),
    ...bullets(data.stakeholders.affectedBusinessUnits),
    spacer(),
    ...sectionBlock("Budget estimate", [["Budget estimate", data.budget.budgetEstimate], ["Rough cost range", data.budget.roughCostRange], ["Authorized budget", data.budget.authorizedBudget], ["CAPEX", data.budget.capexAmount], ["OPEX", data.budget.opexAmount], ["Budget source", data.budget.budgetSource], ["Notes", data.budget.budgetNotes]]),
  ]
  const document = new Document({
    creator: "PMO AI Workspace", title: `${text(basics.projectName)} - Project Charter`, description: "Generated Project Charter",
    styles: { default: { document: { run: { font: "Aptos", size: 20, color: TEXT }, paragraph: { spacing: { line: 276 } } } } },
    sections: [{
      properties: { page: { margin: { top: 900, right: 900, bottom: 900, left: 900 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { top: { style: BorderStyle.SINGLE, size: 4, color: BORDER, space: 4 } }, children: [new TextRun({ text: "Project Charter  |  Page ", color: "5B7184", size: 16 }), new TextRun({ children: [PageNumber.CURRENT], color: "5B7184", size: 16 })] })] }) },
      children,
    }],
  })
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, await Packer.toBuffer(document))
  return filePath
}

module.exports = { TEMPLATE_NAME, emptyProjectCharter, mergeProjectCharter, normalizeCharter, projectCharterSchema, validateProjectCharter, writeProjectCharter }
