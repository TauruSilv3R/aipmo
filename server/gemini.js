const { config } = require("./config")
const { mergeProjectCharter, projectCharterSchema, validateProjectCharter } = require("./project-charter")

const schema = {
  type: "object",
  properties: {
    project: {
      type: "object",
      properties: {
        name: { type: "string" }, id: { type: "string" }, businessUnit: { type: "string" }, sponsor: { type: "string" }, lead: { type: "string" }, manager: { type: "string" },
        plannedStart: { type: "string" }, plannedEnd: { type: "string" }, description: { type: "string" }, justification: { type: "string" }, objective: { type: "string" },
      }, required: ["name", "id", "businessUnit", "sponsor", "lead", "manager", "plannedStart", "plannedEnd", "description", "justification", "objective"],
    },
    caseForChange: { type: "object", properties: { currentState: { type: "string" }, futureState: { type: "string" }, impactIfNoChange: { type: "string" }, benefits: { type: "array", items: { type: "string" } } }, required: ["currentState", "futureState", "impactIfNoChange", "benefits"] },
    scope: { type: "object", properties: { inScope: { type: "array", items: { type: "string" } }, outOfScope: { type: "array", items: { type: "string" } }, assumptions: { type: "array", items: { type: "string" } } }, required: ["inScope", "outOfScope", "assumptions"] },
    deliverables: { type: "array", items: { type: "string" } },
    successMetrics: { type: "array", items: { type: "string" } },
    stakeholders: { type: "array", items: { type: "object", properties: { name: { type: "string" }, title: { type: "string" }, department: { type: "string" }, role: { type: "string" }, influence: { type: "string" }, strategy: { type: "string" } }, required: ["name", "title", "department", "role", "influence", "strategy"] } },
    raid: { type: "array", items: { type: "object", properties: { type: { type: "string" }, statement: { type: "string" }, owner: { type: "string" }, dueDate: { type: "string" }, status: { type: "string" }, response: { type: "string" } }, required: ["type", "statement", "owner", "dueDate", "status", "response"] } },
    milestones: { type: "array", items: { type: "object", properties: { name: { type: "string" }, date: { type: "string" }, status: { type: "string" } }, required: ["name", "date", "status"] } },
    budget: { type: "object", properties: { total: { type: "string" }, currency: { type: "string" }, notes: { type: "string" } }, required: ["total", "currency", "notes"] },
    status: { type: "object", properties: { overall: { type: "string" }, summary: { type: "string" }, accomplishments: { type: "array", items: { type: "string" } }, nextSteps: { type: "array", items: { type: "string" } }, decisionsNeeded: { type: "array", items: { type: "string" } } }, required: ["overall", "summary", "accomplishments", "nextSteps", "decisionsNeeded"] },
  },
  required: ["project", "caseForChange", "scope", "deliverables", "successMetrics", "stakeholders", "raid", "milestones", "budget", "status"],
}

async function analyzeEvidence(evidence, requestedProjectName) {
  if (!config.gemini.apiKey) throw Object.assign(new Error("Add GEMINI_API_KEY to .env before generating documents"), { status: 503 })
  const prompt = `You are a PMO document analyst. Read every supplied source and consolidate its facts into the JSON schema. Use only source evidence. Never invent names, dates, budgets, statuses, risks, benefits, or metrics. For any absent scalar use exactly \"Not provided\". For absent collections use an empty array. Preserve concise business language. Extract the project name exactly when it is present in the evidence. An administrator-supplied project-name override, when present, takes precedence: ${requestedProjectName || "No override supplied"}.`
  const parts = [{ text: prompt }]
  for (const item of evidence) {
    parts.push({ text: `\n--- SOURCE: ${item.name} ---\n${item.text || "Read the attached visual document."}` })
    if (item.data && item.mimeType) parts.push({ inlineData: { mimeType: item.mimeType, data: item.data } })
  }
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent?key=${encodeURIComponent(config.gemini.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0.1 },
    }),
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || "Gemini analysis failed"), { status: response.status })
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("")
  if (!text) throw Object.assign(new Error("Gemini returned no structured project data"), { status: 502 })
  try {
    const data = JSON.parse(text)
    if (requestedProjectName && (!data.project.name || data.project.name === "Not provided")) data.project.name = requestedProjectName
    return data
  } catch {
    throw Object.assign(new Error("Gemini returned invalid structured project data"), { status: 502 })
  }
}

async function chatWithPackage({ run, evidence, question, history }) {
  if (!config.gemini.apiKey) throw Object.assign(new Error("Add GEMINI_API_KEY to .env before using AI chat"), { status: 503 })
  const sourceText = evidence.map((item) => `\n--- GENERATED FILE: ${item.name} ---\n${item.text}`).join("\n")
  const conversation = history.map((item) => `${item.role === "assistant" ? "Assistant" : "User"}: ${item.content}`).join("\n")
  const prompt = `You are the PMO package assistant for project \"${run.projectName}\" and version \"${run.id}\". Answer the user's question using only the generated-file evidence below. Do not invent facts or use outside knowledge. If the package does not contain the answer, say so plainly. Keep the answer concise and practical. Mention supporting filenames in square brackets, for example [102. Project Charter Template.docx].\n\nConversation so far:\n${conversation || "No earlier messages."}\n\nCurrent question: ${question}\n\nGenerated package evidence:${sourceText}`
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent?key=${encodeURIComponent(config.gemini.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.15, maxOutputTokens: 1200 } }),
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || "Gemini chat failed"), { status: response.status })
  const answer = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim()
  if (!answer) throw Object.assign(new Error("Gemini returned no chat response"), { status: 502 })
  return answer
}

async function chatForIntake({ evidence, question, history }) {
  if (!config.gemini.apiKey) throw Object.assign(new Error("Add GEMINI_API_KEY to .env before using AI intake"), { status: 503 })
  const sourceText = evidence.map((item) => `\n--- INTAKE SOURCE: ${item.name} ---\n${item.text || "Read the attached visual source."}`).join("\n")
  const conversation = history.map((item) => `${item.role === "assistant" ? "Assistant" : "User"}: ${item.content}`).join("\n")
  const prompt = `You are a PMO project-intake assistant for project managers and delivery teams. Read every supplied source and the user's manually entered details. Never invent project facts. Briefly acknowledge useful facts, then ask at most one focused follow-up question for the most important missing information needed for a project charter, business case, stakeholder register, RAID log, kickoff deck, lifecycle workflow, and status update. If the user asks a direct question, answer it from the supplied evidence first. Mention filenames in square brackets when a fact came from an attachment. Keep the response under 180 words.\n\nConversation so far:\n${conversation || "No earlier messages."}\n\nCurrent PM message: ${question}\n\nCurrent intake evidence:${sourceText}`
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent?key=${encodeURIComponent(config.gemini.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.15, maxOutputTokens: 700 } }),
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || "Gemini intake chat failed"), { status: response.status })
  const answer = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim()
  if (!answer) throw Object.assign(new Error("Gemini returned no intake response"), { status: 502 })
  return answer
}

async function extractProjectCharter({ evidence, question, history, currentData }) {
  if (!config.gemini.apiKey) throw Object.assign(new Error("Add GEMINI_API_KEY to .env before using AI charter intake"), { status: 503 })
  const sourceText = evidence.map((item) => `\n--- PROJECT CHARTER SOURCE: ${item.name} ---\n${item.text || "Read the attached visual source."}`).join("\n")
  const conversation = history.map((item) => `${item.role === "assistant" ? "Assistant" : "User"}: ${item.content}`).join("\n")
  const prompt = `You are a PMO Project Charter intake analyst. Extract only facts supported by the conversation and source evidence into the supplied Project Charter JSON schema. Preserve every useful value already present in Current editable charter data unless the user explicitly corrects it. Never invent names, dates, budgets, risks, metrics, stakeholders, or scope. Use empty strings and empty arrays for missing information. Return the complete JSON object only.\n\nCurrent editable charter data:\n${JSON.stringify(currentData || {})}\n\nConversation so far:\n${conversation || "No earlier messages."}\n\nCurrent PM message:\n${question || "Review the attached source files."}\n\nSource evidence:${sourceText}`
  const parts = [{ text: prompt }]
  for (const item of evidence) if (item.data && item.mimeType) parts.push({ inlineData: { mimeType: item.mimeType, data: item.data } })
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent?key=${encodeURIComponent(config.gemini.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: projectCharterSchema, temperature: 0.05 } }),
  })
  const payload = await response.json()
  if (!response.ok) throw Object.assign(new Error(payload.error?.message || "Gemini Project Charter extraction failed"), { status: response.status })
  const raw = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("")
  if (!raw) throw Object.assign(new Error("Gemini returned no Project Charter data"), { status: 502 })
  let extracted
  try { extracted = JSON.parse(raw) } catch { throw Object.assign(new Error("Gemini returned invalid Project Charter JSON"), { status: 502 }) }
  const data = mergeProjectCharter(currentData, extracted)
  const missingFields = validateProjectCharter(data)
  const nextSection = missingFields[0]?.section
  const nextGroup = nextSection ? missingFields.filter((issue) => issue.section === nextSection) : []
  const answer = missingFields.length
    ? `I updated the Project Charter draft. Next, please provide ${nextGroup.map((issue) => issue.label.toLowerCase()).join(", ")}.`
    : "The required Project Charter details are complete. Open Manual, apply the AI extraction, review the charter, and generate the DOCX."
  return { answer, data, missingFields, ready: missingFields.length === 0 }
}

module.exports = { analyzeEvidence, chatWithPackage, chatForIntake, extractProjectCharter }
