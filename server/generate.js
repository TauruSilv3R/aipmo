const fs = require("fs")
const path = require("path")
const ExcelJS = require("exceljs")
const PptxGenJS = require("pptxgenjs")
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, WidthType, ShadingType } = require("docx")
const { config } = require("./config")

const BLUE = "0078D4"
const DARK_BLUE = "0F3464"
const GREEN = "107C41"
const PALE_BLUE = "EAF5FC"
const WHITE = "FFFFFF"

function value(input) {
  if (input === null || input === undefined || input === "") return "Not provided"
  return String(input)
}

function list(input) {
  return Array.isArray(input) && input.length ? input : ["Not provided"]
}

function heading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({ heading: level, spacing: { before: 220, after: 100 }, children: [new TextRun({ text, color: level === HeadingLevel.HEADING_1 ? DARK_BLUE : GREEN, bold: true })] })
}

function bullet(text) {
  return new Paragraph({ text: value(text), bullet: { level: 0 }, spacing: { after: 60 } })
}

function fieldTable(rows) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map(([label, content]) => new TableRow({ children: [
      new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: PALE_BLUE }, children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, color: DARK_BLUE })] })] }),
      new TableCell({ width: { size: 70, type: WidthType.PERCENTAGE }, children: [new Paragraph(value(content))] }),
    ] })),
  })
}

async function writeDocx(filePath, title, children) {
  const document = new Document({ sections: [{ properties: {}, children: [
    new Paragraph({ spacing: { after: 180 }, children: [new TextRun({ text: title, bold: true, size: 34, color: DARK_BLUE })] }),
    new Paragraph({ spacing: { after: 280 }, children: [new TextRun({ text: "AI-generated from approved source evidence", size: 18, color: GREEN })] }),
    ...children,
  ] }] })
  fs.writeFileSync(filePath, await Packer.toBuffer(document))
}

function styleSheet(sheet, widths = []) {
  sheet.views = [{ state: "frozen", ySplit: 1 }]
  sheet.getRow(1).height = 24
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: WHITE } }
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BLUE } }
    cell.alignment = { vertical: "middle" }
  })
  sheet.columns.forEach((column, index) => { column.width = widths[index] || 24 })
  sheet.autoFilter = { from: "A1", to: `${sheet.getColumn(sheet.columnCount).letter}1` }
}

async function writeBusinessCase(filePath, data) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "PMO Document Automation"
  const overview = workbook.addWorksheet("Overview")
  overview.addRows([
    ["Field", "Value"], ["Project Name", data.project.name], ["Project ID", data.project.id], ["Business Unit", data.project.businessUnit],
    ["Sponsor", data.project.sponsor], ["Project Lead", data.project.lead], ["Objective", data.project.objective], ["Justification", data.project.justification],
    ["Planned Start", data.project.plannedStart], ["Planned End", data.project.plannedEnd], ["Budget", `${data.budget.total} ${data.budget.currency}`],
  ])
  styleSheet(overview, [26, 90])
  const change = workbook.addWorksheet("Case for Change")
  change.addRows([["Area", "Evidence"], ["Current State", data.caseForChange.currentState], ["Future State", data.caseForChange.futureState], ["Impact if No Change", data.caseForChange.impactIfNoChange]])
  styleSheet(change, [28, 96])
  const benefits = workbook.addWorksheet("Benefits")
  benefits.addRow(["Benefit"]); list(data.caseForChange.benefits).forEach((item) => benefits.addRow([item])); styleSheet(benefits, [110])
  const metrics = workbook.addWorksheet("Success Metrics")
  metrics.addRow(["Metric"]); list(data.successMetrics).forEach((item) => metrics.addRow([item])); styleSheet(metrics, [110])
  const milestones = workbook.addWorksheet("Milestones")
  milestones.addRow(["Milestone", "Date", "Status"]); list(data.milestones).forEach((item) => typeof item === "string" ? milestones.addRow([item, "Not provided", "Not provided"]) : milestones.addRow([item.name, item.date, item.status])); styleSheet(milestones, [55, 22, 22])
  await workbook.xlsx.writeFile(filePath)
}

async function writeStakeholders(filePath, data) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet("Stakeholder Register")
  sheet.addRow(["Name", "Title", "Department", "Project Role", "Influence", "Engagement Strategy"])
  if (data.stakeholders.length) data.stakeholders.forEach((item) => sheet.addRow([item.name, item.title, item.department, item.role, item.influence, item.strategy]))
  styleSheet(sheet, [25, 28, 26, 28, 18, 55])
  const guidance = workbook.addWorksheet("Guidance")
  guidance.addRows([["Field", "Purpose"], ["Influence", "Record the source-supported degree of influence."], ["Engagement Strategy", "Record the planned approach without inventing stakeholder preferences."]])
  styleSheet(guidance, [30, 90])
  await workbook.xlsx.writeFile(filePath)
}

async function writeRaid(filePath, data) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet("RAID Log")
  sheet.addRow(["Type", "Statement", "Owner", "Due Date", "Status", "Response / Mitigation"])
  if (data.raid.length) data.raid.forEach((item) => sheet.addRow([item.type, item.statement, item.owner, item.dueDate, item.status, item.response]))
  styleSheet(sheet, [16, 65, 24, 18, 18, 55])
  const values = workbook.addWorksheet("Reference Values")
  values.addRows([["Type", "Status"], ["Risk", "Open"], ["Assumption", "In review"], ["Issue", "Closed"], ["Dependency", "Monitoring"]])
  styleSheet(values, [24, 24])
  await workbook.xlsx.writeFile(filePath)
}

function addPptTitle(slide, title, subtitle = "") {
  slide.background = { color: WHITE }
  slide.addShape("rect", { x: 0, y: 0, w: 13.333, h: 0.14, fill: { color: GREEN }, line: { color: GREEN } })
  slide.addText(title, { x: 0.65, y: 0.42, w: 12, h: 0.5, fontFace: "Aptos Display", fontSize: 25, bold: true, color: DARK_BLUE, margin: 0 })
  if (subtitle) slide.addText(subtitle, { x: 0.67, y: 0.96, w: 11.8, h: 0.3, fontFace: "Aptos", fontSize: 10, color: GREEN, margin: 0 })
  slide.addShape("line", { x: 0.65, y: 1.3, w: 12, h: 0, line: { color: "D7E8F5", width: 1 } })
}

function addBulletSlide(pptx, title, items, subtitle) {
  const slide = pptx.addSlide()
  addPptTitle(slide, title, subtitle)
  const text = list(items).map((item) => ({ text: value(typeof item === "object" ? item.name || item.statement : item), options: { bullet: { indent: 18 }, breakLine: true } }))
  slide.addText(text, { x: 0.85, y: 1.62, w: 11.7, h: 4.9, fontFace: "Aptos", fontSize: 20, color: "243746", breakLine: false, valign: "top", margin: 0.08, paraSpaceAfterPt: 12 })
}

async function writeKickoff(filePath, data) {
  const pptx = new PptxGenJS()
  pptx.layout = "LAYOUT_WIDE"
  pptx.author = "PMO Document Automation"
  pptx.subject = data.project.name
  const title = pptx.addSlide()
  title.background = { color: DARK_BLUE }
  title.addShape("rect", { x: 0, y: 0, w: 0.22, h: 7.5, fill: { color: GREEN }, line: { color: GREEN } })
  title.addText(value(data.project.name), { x: 0.85, y: 2.2, w: 11.5, h: 0.9, fontSize: 34, bold: true, color: WHITE, margin: 0 })
  title.addText("Project Kick-Off", { x: 0.88, y: 3.25, w: 6, h: 0.4, fontSize: 18, color: "54DAFF", margin: 0 })
  title.addText(`${value(data.project.sponsor)}  |  ${value(data.project.plannedStart)}`, { x: 0.88, y: 4, w: 8, h: 0.3, fontSize: 11, color: WHITE, margin: 0 })
  addBulletSlide(pptx, "Agenda", ["Case for change", "Objectives and scope", "Governance and stakeholders", "Milestones", "Success measures", "Next steps"], data.project.name)
  addBulletSlide(pptx, "Case for Change", [data.caseForChange.currentState, data.caseForChange.futureState, data.caseForChange.impactIfNoChange], data.project.name)
  addBulletSlide(pptx, "Objectives & Deliverables", [data.project.objective, ...data.deliverables], data.project.name)
  addBulletSlide(pptx, "In Scope", data.scope.inScope, data.project.name)
  addBulletSlide(pptx, "Out of Scope", data.scope.outOfScope, data.project.name)
  addBulletSlide(pptx, "Stakeholders", data.stakeholders.map((item) => `${item.name} - ${item.role}`), data.project.name)
  addBulletSlide(pptx, "Milestones", data.milestones.map((item) => `${item.name} | ${item.date} | ${item.status}`), data.project.name)
  addBulletSlide(pptx, "Success Measures", data.successMetrics, data.project.name)
  addBulletSlide(pptx, "Next Steps", data.status.nextSteps, data.project.name)
  await pptx.writeFile({ fileName: filePath })
}

async function writeStatus(filePath, data) {
  const pptx = new PptxGenJS()
  pptx.layout = "LAYOUT_WIDE"
  const slide = pptx.addSlide()
  addPptTitle(slide, `${data.project.name} | Project Status`, `Overall status: ${data.status.overall}`)
  slide.addText(data.status.summary, { x: 0.75, y: 1.55, w: 12, h: 0.8, fontSize: 17, color: "243746", bold: true, margin: 0.08 })
  const columns = [
    ["Accomplishments", data.status.accomplishments, BLUE],
    ["Next Steps", data.status.nextSteps, GREEN],
    ["Decisions Needed", data.status.decisionsNeeded, DARK_BLUE],
  ]
  columns.forEach(([title, items, color], index) => {
    const x = 0.75 + index * 4.15
    slide.addShape("rect", { x, y: 2.55, w: 3.75, h: 0.42, fill: { color }, line: { color } })
    slide.addText(title, { x: x + 0.14, y: 2.64, w: 3.3, h: 0.2, fontSize: 12, bold: true, color: WHITE, margin: 0 })
    slide.addText(list(items).map((item) => ({ text: value(item), options: { bullet: { indent: 14 }, breakLine: true } })), { x: x + 0.12, y: 3.15, w: 3.45, h: 2.8, fontSize: 14, color: "243746", margin: 0.05, valign: "top" })
  })
  await pptx.writeFile({ fileName: filePath })
}

async function generatePackage(outputDirectory, data) {
  const project = value(data.project.name)
  const files = [
    ["100. Project Intake Data Checklist.docx", () => writeDocx(path.join(outputDirectory, "100. Project Intake Data Checklist.docx"), `${project} - Project Intake`, [
      heading("Project Identification"), fieldTable([["Project Name", data.project.name], ["Project ID", data.project.id], ["Business Unit", data.project.businessUnit], ["Sponsor", data.project.sponsor], ["Project Lead", data.project.lead], ["Project Manager", data.project.manager]]),
      heading("Strategic Alignment"), fieldTable([["Objective", data.project.objective], ["Justification", data.project.justification], ["Description", data.project.description]]),
      heading("Timeline and Budget"), fieldTable([["Planned Start", data.project.plannedStart], ["Planned End", data.project.plannedEnd], ["Budget", data.budget.total], ["Currency", data.budget.currency], ["Budget Notes", data.budget.notes]]),
    ])],
    ["101. Business Case.xlsx", () => writeBusinessCase(path.join(outputDirectory, "101. Business Case.xlsx"), data)],
    ["102. Project Charter Template.docx", () => writeDocx(path.join(outputDirectory, "102. Project Charter Template.docx"), `${project} - Project Charter`, [
      fieldTable([["Project ID", data.project.id], ["Sponsor", data.project.sponsor], ["Project Manager", data.project.manager], ["Planned Start", data.project.plannedStart], ["Planned End", data.project.plannedEnd]]),
      heading("Purpose and Objective"), new Paragraph(value(data.project.description)), new Paragraph(value(data.project.objective)),
      heading("Scope"), heading("In Scope", HeadingLevel.HEADING_2), ...list(data.scope.inScope).map(bullet), heading("Out of Scope", HeadingLevel.HEADING_2), ...list(data.scope.outOfScope).map(bullet),
      heading("Deliverables"), ...list(data.deliverables).map(bullet), heading("Success Criteria"), ...list(data.successMetrics).map(bullet),
      heading("Risks, Assumptions, Issues and Dependencies"), ...list(data.raid).map((item) => bullet(typeof item === "string" ? item : `${item.type}: ${item.statement} (${item.status})`)),
      heading("Milestones"), ...list(data.milestones).map((item) => bullet(typeof item === "string" ? item : `${item.name} - ${item.date} - ${item.status}`)),
    ])],
    ["103. 2025 CI PMO Project Kick-Off Deck.pptx", () => writeKickoff(path.join(outputDirectory, "103. 2025 CI PMO Project Kick-Off Deck.pptx"), data)],
    ["104. Stakeholder Register Template.xlsx", () => writeStakeholders(path.join(outputDirectory, "104. Stakeholder Register Template.xlsx"), data)],
    ["106. RAID Log Template.xlsx", () => writeRaid(path.join(outputDirectory, "106. RAID Log Template.xlsx"), data)],
    ["109. CI-PMO One Pager Project Status Update.pptx", () => writeStatus(path.join(outputDirectory, "109. CI-PMO One Pager Project Status Update.pptx"), data)],
  ]
  for (const [, writer] of files) await writer()
  const workflowName = "000. Project Lifecycle Workflow.vsdx"
  const workflowSource = path.join(config.sampleRoot, workflowName)
  if (!fs.existsSync(workflowSource)) throw Object.assign(new Error(`Required lifecycle template is missing: ${workflowName}`), { status: 422 })
  fs.copyFileSync(workflowSource, path.join(outputDirectory, workflowName))
  return [workflowName, ...files.map(([name]) => name)].map((name) => {
    const stat = fs.statSync(path.join(outputDirectory, name))
    return { name, size: stat.size, createdAt: stat.mtime.toISOString() }
  })
}

module.exports = { generatePackage }
