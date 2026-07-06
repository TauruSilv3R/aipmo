const fs = require("fs")
const path = require("path")
const mammoth = require("mammoth")
const ExcelJS = require("exceljs")
const JSZip = require("jszip")
const { PDFParse } = require("pdf-parse")

const imageMimeTypes = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
}

const textExtensions = new Set([".txt", ".md", ".csv", ".tsv", ".json", ".xml", ".html", ".htm", ".yaml", ".yml", ".rtf", ".log", ".ini", ".sql", ".eml", ".ics", ".svg"])

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim()
}

function decodeXml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
}

function textFromXml(xml) {
  return cleanText(decodeXml(xml.replace(/<a:br\s*\/?\s*>/g, "\n").replace(/<w:tab\s*\/?\s*>/g, "\t").replace(/<[^>]+>/g, " ")))
}

async function extractDocx(filePath) {
  const result = await mammoth.extractRawText({ path: filePath })
  return cleanText(result.value)
}

async function extractXlsx(filePath) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(filePath)
  const sections = []
  workbook.eachSheet((sheet) => {
    const rows = []
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values = row.values.slice(1).map((cell) => {
        if (cell && typeof cell === "object") {
          if (cell.text) return cell.text
          if (cell.result !== undefined) return cell.result
          if (Array.isArray(cell.richText)) return cell.richText.map((part) => part.text).join("")
        }
        return cell
      }).map(cleanText).filter(Boolean)
      if (values.length) rows.push(values.join(" | "))
    })
    if (rows.length) sections.push(`Sheet: ${sheet.name}\n${rows.join("\n")}`)
  })
  return sections.join("\n\n")
}

async function extractOfficeArchive(filePath, prefixes) {
  const zip = await JSZip.loadAsync(fs.readFileSync(filePath))
  const names = Object.keys(zip.files)
    .filter((name) => prefixes.some((prefix) => name.startsWith(prefix)) && name.endsWith(".xml"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const sections = []
  for (const name of names) {
    const text = textFromXml(await zip.file(name).async("string"))
    if (text) sections.push(`${name}: ${text}`)
  }
  return sections.join("\n")
}

async function extractOpenDocument(filePath) {
  const zip = await JSZip.loadAsync(fs.readFileSync(filePath))
  const content = zip.file("content.xml")
  if (!content) return ""
  return textFromXml(await content.async("string"))
}

async function extractPdf(filePath) {
  const parser = new PDFParse({ data: fs.readFileSync(filePath) })
  try {
    const result = await parser.getText()
    return cleanText(result.text)
  } finally {
    await parser.destroy()
  }
}

function extractTextFile(filePath, extension) {
  const raw = fs.readFileSync(filePath, "utf8")
  if (extension === ".html" || extension === ".htm" || extension === ".xml") return textFromXml(raw)
  if (extension === ".rtf") return cleanText(raw.replace(/\\'[0-9a-f]{2}/gi, " ").replace(/\\[a-z]+-?\d* ?/gi, " ").replace(/[{}]/g, " "))
  return cleanText(raw)
}

async function extractFile(filePath) {
  const extension = path.extname(filePath).toLowerCase()
  if ([".docx", ".docm"].includes(extension)) return extractDocx(filePath)
  if ([".xlsx", ".xlsm"].includes(extension)) return extractXlsx(filePath)
  if ([".pptx", ".pptm"].includes(extension)) return extractOfficeArchive(filePath, ["ppt/slides/slide"])
  if ([".vsdx", ".vsdm"].includes(extension)) return extractOfficeArchive(filePath, ["visio/pages/page"])
  if ([".odt", ".ods", ".odp"].includes(extension)) return extractOpenDocument(filePath)
  if (extension === ".pdf") return extractPdf(filePath)
  if (textExtensions.has(extension)) return extractTextFile(filePath, extension)
  throw Object.assign(new Error(`Unsupported source format: ${extension || "unknown"}`), { status: 415 })
}

async function extractSnapshot(snapshot) {
  const evidence = []
  let inlineBytes = 0
  const maxInlineBytes = 18 * 1024 * 1024
  for (const file of snapshot.files) {
    const extension = path.extname(file.path).toLowerCase()
    try {
      if (imageMimeTypes[extension]) {
        const buffer = fs.readFileSync(file.path)
        if (inlineBytes + buffer.length > maxInlineBytes) throw new Error("Combined visual attachments exceed the 18 MB inline AI limit")
        inlineBytes += buffer.length
        evidence.push({ name: file.name, text: "", mimeType: imageMimeTypes[extension], data: buffer.toString("base64"), status: "read" })
        continue
      }
      const text = await extractFile(file.path)
      if (extension === ".pdf" && text.length < 100) {
        const buffer = fs.readFileSync(file.path)
        if (inlineBytes + buffer.length <= maxInlineBytes) {
          inlineBytes += buffer.length
          evidence.push({ name: file.name, text, mimeType: "application/pdf", data: buffer.toString("base64"), status: "read" })
          continue
        }
      }
      if (!text) throw new Error("No readable text was found")
      evidence.push({ name: file.name, text: text.slice(0, 120000), status: "read" })
    } catch (error) {
      evidence.push({ name: file.name, text: "", status: "skipped", error: error.message })
    }
  }
  const skipped = evidence.filter((item) => item.status === "skipped")
  if (skipped.length) throw Object.assign(new Error(`Could not read every selected file: ${skipped.map((item) => `${item.name} (${item.error})`).join(", ")}`), { status: 422 })
  if (!evidence.length) throw Object.assign(new Error("No readable files were imported"), { status: 422 })
  return evidence
}

module.exports = { extractFile, extractSnapshot }
