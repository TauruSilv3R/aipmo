# Sample Template Analysis

The root `sample/` folder contains the eight PMO output templates used to shape the generation package.

| File | Structure used by the generator |
| --- | --- |
| `000. Project Lifecycle Workflow.vsdx` | PMO lifecycle stages, approval gates, and artifact flow; preserved as the controlled lifecycle artifact |
| `100. Project Intake Data Checklist.docx` | Project identification, sponsorship, strategic alignment, benefits, timeline, stakeholders, dependencies, resources, and budget |
| `101. Business Case.xlsx` | Overview, case for change, prioritization, risk, alternatives, cost-benefit, success metrics, and DCF concepts |
| `102. Project Charter Template.docx` | Identity, governance, dates, purpose, success criteria, scope, risks, milestones, stakeholders, and budget |
| `103. 2025 CI PMO Project Kick-Off Deck.pptx` | Agenda, case for change, scope, governance, deliverables, organization, roles, timeline, cadence, metrics, and next steps |
| `104. Stakeholder Register Template.xlsx` | Stakeholder register, analysis, engagement strategy, change impact, and meeting groups |
| `106. RAID Log Template.xlsx` | Risks, assumptions, issues, dependencies, ownership, due dates, response, status, and reference values |
| `109. CI-PMO One Pager Project Status Update.pptx` | Overall status, summary, accomplishments, milestones, next steps, and decisions needed |

Gemini receives text extracted from the user-selected source files. It must return `Not provided` or an empty collection when evidence is absent. The application does not invent project facts.
