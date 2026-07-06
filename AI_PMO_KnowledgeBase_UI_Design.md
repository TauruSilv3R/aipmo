# AI-PMO Suite — Knowledge Base UI Design Specification

**Document Type:** UI/UX Design Markdown  
**Scope:** PRD Addendum v2.2 — Historical Knowledge Base Architecture  
**Feature Area:** Knowledge Base, Historical Intelligence, Project Archive Ingestion  
**Target Product:** AI-PMO Suite  
**Design Goal:** Convert completed project documents into reusable historical intelligence and make that intelligence visible, manageable, and usable inside the PMO authoring workflow.

---

## 1. Purpose of This Design

This design covers the new UI changes required for the AI-PMO Suite Knowledge Base architecture.

The addendum changes the backend model from live SharePoint document search to one-time ingestion into Dataverse. Because of that, the UI must now support:

1. Admin visibility into completed project ingestion.
2. Admin control over extracted knowledge entities.
3. PMO-facing historical suggestion cards during document authoring.
4. Project completion flow that explains and tracks knowledge ingestion.
5. Feedback actions that improve future knowledge suggestions.

The main product experience should make users feel that the platform is not only generating documents, but also learning from completed projects.

---

## 2. Core Design Principle

The Knowledge Base should feel like an enterprise-grade PMO intelligence layer.

It should not look like a generic AI chat feature. It should look reliable, auditable, structured, and controllable.

### UI Personality

- Professional
- Clean
- Microsoft enterprise friendly
- PMO-first
- Structured
- Minimal
- Trustworthy
- Audit-friendly

### Visual Direction

- White and light gray workspace
- Dark text
- Thin borders
- Compact cards
- Clear tables
- Subtle status badges
- No heavy gradients
- No cartoon AI visuals
- Use amber only for Knowledge Base suggestion badges
- Use green/red/blue/gray only for operational statuses

---

## 3. New Information Architecture

Add a new Admin navigation item called **Knowledge Base**.

```text
AI-PMO Suite
├── PMO Workspace
│   ├── Projects
│   ├── Authoring Sessions
│   ├── Documents
│   ├── Collaboration
│   └── Project Completion
│
├── Admin
│   ├── Dashboard
│   ├── Projects
│   ├── Templates
│   ├── Users
│   ├── Knowledge Base       ← New
│   ├── App Configuration
│   └── Audit Logs
│
└── Copilot Authoring Experience
    ├── Response Box
    ├── Adoption Box
    ├── Source Files Panel
    └── Historical Suggestions ← New
```

---

## 4. MVP Screen List

For MVP, design these screens first:

1. **Admin Knowledge Base Dashboard**
2. **Project Ingestion Table**
3. **Entity Browser Drawer**
4. **Ingestion Configuration Panel**
5. **PMO Historical Suggestion Cards**
6. **Project Completion / Archive Confirmation**
7. **Ingestion Status View**
8. **Knowledge Base Empty State**
9. **Failed Ingestion Error State**

---

## 5. Screen 1 — Admin Knowledge Base Dashboard

### Route

```text
/admin/knowledge-base
```

### Purpose

Give Admins a complete overview of the historical knowledge base.

Admins should immediately understand:

- How many completed projects have been ingested.
- Whether any ingestion failed.
- How many knowledge entities exist.
- Whether PMOs are actually using the suggestions.
- When the knowledge base was last updated.

### Layout

```text
┌──────────────────────────────────────────────────────────────┐
│ Admin / Knowledge Base                                        │
│ Historical intelligence extracted from completed projects     │
├──────────────────────────────────────────────────────────────┤
│ [Total Projects] [Total Entities] [Avg Adoption] [Last Run]   │
├──────────────────────────────────────────────────────────────┤
│ Warning Banner if failed ingestions exist                     │
├──────────────────────────────────────────────────────────────┤
│ Search | Category Filter | Status Filter | Entity Type Filter │
├──────────────────────────────────────────────────────────────┤
│ Project Ingestion Table                                      │
├──────────────────────────────────────────────────────────────┤
│ Ingestion Configuration                                      │
└──────────────────────────────────────────────────────────────┘
```

### Top Metric Cards

#### Card 1: Total Projects Ingested

Shows total number of completed projects successfully ingested.

Example:

```text
Total Projects Ingested
124
+8 this month
```

#### Card 2: Total Entities

Shows total reusable knowledge entities extracted.

Example:

```text
Total Entities
4,860
Risks, lessons, assumptions, constraints
```

#### Card 3: Average Adoption Rate

Shows how often PMOs accept suggestions.

Example:

```text
Average Adoption Rate
62%
Accepted by PMOs after review
```

#### Card 4: Last Ingestion Date

Shows latest completed ingestion.

Example:

```text
Last Ingestion
Today, 10:42 AM
Project: Cloud Migration Wave 2
```

### Failed Ingestion Banner

Only show if one or more projects failed ingestion.

```text
3 projects failed ingestion. Review errors and retry.
[View failed projects]
```

### Primary Actions

Top-right actions:

- **Run Pending Ingestions**
- **Export Knowledge Audit**
- **Open Configuration**

### MVP Notes

For MVP, keep export optional. The most important action is **Run Pending Ingestions**.

---

## 6. Screen 2 — Project Ingestion Table

### Purpose

Show the ingestion state of every completed project.

### Table Columns

| Column | Description |
|---|---|
| Project Name | Name of completed project |
| Category | Technology, Infrastructure, Business Process, etc. |
| Scope Keywords | Short keyword chips |
| Ingestion Date | When ingestion completed |
| Status | Pending, In Progress, Completed, Failed, Excluded |
| Documents | Number of documents processed |
| Entities | Number of extracted knowledge entities |
| Adoption Rate | Accepted / surfaced |
| Actions | View Entities, Re-ingest, Exclude |

### Status Badge Rules

| Status | UI Style |
|---|---|
| Completed | Green badge |
| In Progress | Blue badge with spinner |
| Failed | Red badge |
| Pending | Gray badge |
| Excluded | Gray badge with strikethrough row |

### Row Actions

#### View Entities

Opens the Entity Browser Drawer.

#### Re-ingest

Triggers re-ingestion for the selected project.

Before running, show confirmation:

```text
Re-ingest this project?

Existing entities will be soft-deleted and replaced with newly extracted entities.
Historical usage and adoption metrics will be preserved where possible.

[Cancel] [Re-ingest]
```

#### Exclude

Marks the project as excluded from future historical suggestions.

Confirmation text:

```text
Exclude this project from the Knowledge Base?

The project documents will remain archived, but its knowledge entities will no longer be used in AI suggestions.

[Cancel] [Exclude Project]
```

---

## 7. Screen 3 — Entity Browser Drawer

### Trigger

Admin clicks **View Entities** from a project row.

### Purpose

Allow Admins to inspect, search, filter, and soft-delete individual extracted knowledge entities.

### Layout

```text
┌─────────────────────────────────────────────┐
│ Entity Browser                              │
│ Project: Cloud Migration Wave 2             │
│ Category: Technology                        │
├─────────────────────────────────────────────┤
│ Tabs: All | Risks | Assumptions | Lessons   │
│ Search extracted entity text...             │
├─────────────────────────────────────────────┤
│ Entity Card                                 │
│ Entity Card                                 │
│ Entity Card                                 │
└─────────────────────────────────────────────┘
```

### Entity Type Filters

MVP filters:

- All
- Risks
- Assumptions
- Constraints
- Issues
- Lessons Learned

Post-MVP filters:

- Budget Benchmarks
- Stakeholder Patterns
- Timeline Patterns

### Entity Card Fields

Each entity card should display:

```text
[Risk] [High relevance]

Scope creep due to undefined stakeholder requirements.

Suggested mitigation:
Conduct weekly scope review meetings with business owners.

Source:
Cloud Migration Wave 2 / RAID Log.xlsx

Usage:
Surfaced 14 times · Adopted 9 times · Adoption 64%

[Soft delete] [View full details]
```

### Entity Details Modal

When Admin clicks **View full details**, show:

- Entity ID
- Entity type
- Full text
- Summary
- Mitigation text
- Source project
- Source document
- Scope keywords
- Relevance score
- Usage count
- Adopted count
- Extracted date
- Soft deleted flag
- Prompt version used during extraction

### Recommended Extra Field

Add **Prompt Version** even though the addendum does not explicitly define it. This helps debugging when extraction prompts change later.

---

## 8. Screen 4 — Ingestion Configuration Panel

### Location

Bottom section of Admin Knowledge Base screen or separate tab:

```text
/admin/knowledge-base/configuration
```

### Purpose

Allow Admins to control how future project ingestion works.

### Fields

#### Extraction Prompt

Large textarea.

Label:

```text
Extraction Prompt
```

Helper text:

```text
This prompt is used when extracting reusable knowledge entities from completed project documents.
Changes apply only to future ingestions unless a project is manually re-ingested.
```

#### Auto-Ingest on Project Archive

Toggle.

Default: ON.

Label:

```text
Auto-ingest completed projects
```

Helper text:

```text
When enabled, completed projects are automatically processed into the Knowledge Base.
```

#### Max Entities Per Project

Number input.

Default: 50.

Label:

```text
Maximum entities per project
```

Helper text:

```text
Controls how many extracted entities are saved per completed project.
```

#### Require Admin Review

Optional MVP-disabled toggle.

Label:

```text
Require Admin review before entities become active
```

Helper text:

```text
Recommended for regulated environments. If disabled, entities become available immediately after ingestion.
```

### Buttons

- Save Configuration
- Reset to Default Prompt
- Test Prompt on Sample Project

### MVP Scope

For MVP, include:

- Extraction Prompt
- Auto-ingest toggle
- Max entities per project
- Save button

Delay:

- Test prompt
- Prompt version comparison
- Approval workflow

---

## 9. Screen 5 — PMO Historical Suggestion Cards

### Location

Inside the document authoring experience.

Appears in:

- RAID Log creation
- Risk Register creation
- Stakeholder Register creation
- Project Charter assumptions/constraints sections

### Purpose

Give PMOs useful historical suggestions from completed similar projects.

### Placement

Historical suggestions should appear inside the **AI Response Box**, above or beside general AI suggestions.

```text
┌──────────────────────────────────────────────────────────────┐
│ AI Response Box                                               │
├──────────────────────────────────────────────────────────────┤
│ Historical Suggestions                                        │
│ [From Knowledge Base] cards                                   │
├──────────────────────────────────────────────────────────────┤
│ General AI Suggestions                                        │
└──────────────────────────────────────────────────────────────┘
```

### Suggestion Card Design

```text
┌──────────────────────────────────────────────────────────────┐
│ [From Knowledge Base] Cloud Migration Wave 2 · RAID Log.xlsx  │
│ Relevance: High                                               │
├──────────────────────────────────────────────────────────────┤
│ Risk                                                          │
│ Scope creep may occur due to unclear stakeholder requirements. │
│                                                              │
│ Suggested mitigation:                                         │
│ Conduct weekly scope review meetings with business owners.    │
├──────────────────────────────────────────────────────────────┤
│ [Use this] [Edit then use] [Skip]                             │
└──────────────────────────────────────────────────────────────┘
```

### Required Card Elements

| Element | Requirement |
|---|---|
| Badge | “From Knowledge Base” |
| Source project | Visible |
| Source document | Visible |
| Relevance | Low / Medium / High |
| Entity type | Risk, Assumption, Constraint, etc. |
| Entity text | Full reusable content |
| Mitigation | Only for Risk entities |
| Actions | Use this, Edit then use, Skip |

### Action Behavior

#### Use this

Copies the entity into the Adoption Box or the current document field.

Also calls:

```text
UpdateEntityUsage
usage_count +1
adopted_count +1
```

#### Edit then use

Copies the entity into editable mode in the Adoption Box.

After PMO confirms, call:

```text
UpdateEntityUsage
usage_count +1
adopted_count +1
```

#### Skip

Dismisses the suggestion.

Calls:

```text
UpdateEntityUsage
usage_count +1
adopted_count unchanged
```

### Batch Actions

After all suggestions:

```text
[Use all above] [Skip all]
```

### UX Rule

Historical suggestions must be clearly separated from general AI suggestions.

Use labels:

- **From Knowledge Base**
- **Generated by AI**

This prevents users from confusing historical project data with general AI-generated content.

---

## 10. Screen 6 — Project Completion / Archive Confirmation

### Location

When PMO clicks:

```text
Mark Project as Complete
```

### Purpose

Explain that completing a project will also trigger Knowledge Base ingestion.

### Modal Design

```text
Complete and archive this project?

This will:
✓ Move project documents to Project History
✓ Trigger Knowledge Base ingestion
✓ Extract reusable risks, assumptions, constraints, issues, and lessons learned
✓ Make approved historical intelligence available for future similar projects

You can monitor ingestion status from Admin > Knowledge Base.

[Cancel] [Complete Project]
```

### Post-Completion State

After project completion, show a progress card:

```text
Knowledge Base Ingestion
Status: In Progress

Processing generated project documents...
Documents found: 5
Estimated entities: pending

[View status]
```

### Status Variants

#### Pending

```text
Knowledge Base ingestion is queued.
```

#### In Progress

```text
Knowledge Base ingestion is running.
```

#### Completed

```text
Knowledge Base updated.
42 entities extracted from this project.
```

#### Failed

```text
Knowledge Base ingestion failed.
Admin review required.
```

---

## 11. Screen 7 — Ingestion Status View

### Purpose

Let users see the ingestion lifecycle for a completed project.

### Who Sees This?

- Admin: full details
- PMO: limited status only

### Admin View

Shows:

- Status
- Documents processed
- Entities extracted
- Error details
- Retry button
- Entity browser link

### PMO View

Shows:

- Status only
- Entity count after completion
- No technical error stack
- No prompt configuration

### PMO Limited Example

```text
Historical intelligence extraction completed.

38 reusable knowledge items were extracted from this project and added to the Knowledge Base.
```

---

## 12. Screen 8 — Knowledge Base Empty State

### When It Appears

When no matching historical entities exist for a new project.

### PMO-Facing Empty State

```text
No historical entries found for Technology projects.

I’ll generate suggestions using general AI knowledge instead.
Please review carefully before adding them to your document.
```

Actions:

- Continue with AI suggestions
- Add manually
- Ask Admin about historical data

### Admin-Facing Empty State

```text
Your Knowledge Base is empty.

Completed projects will appear here after they are archived and ingested.
To make historical suggestions useful on day one, consider running a seed ingestion using completed project documents.

[Run Pending Ingestions] [Open Configuration]
```

---

## 13. Screen 9 — Failed Ingestion Error State

### Admin Error Panel

When a project fails ingestion, show this in the table and drawer.

```text
Ingestion failed

Project: ERP Rollout Phase 1
Failed at: Document parsing step
Error: RAID Log.xlsx could not be read

Suggested actions:
1. Check whether the source document exists.
2. Confirm file permissions.
3. Re-run ingestion.
4. Exclude project if source files are incomplete.

[Re-ingest] [Exclude Project]
```

### UX Rule

Do not show raw stack traces to normal PMO users.

Only Admins should see technical error details.

---

## 14. Screen Connections and Flow

### Flow 1: Project Completion to Knowledge Base

```text
PMO completes project
↓
Project archive confirmation modal
↓
Power Automate ingestion triggered
↓
Admin Knowledge Base table shows In Progress
↓
Documents processed
↓
Entities extracted into Dataverse
↓
Status becomes Completed
↓
Admin sees entity count
↓
Future PMO sessions can use those entities
```

### Flow 2: Historical Suggestions During Authoring

```text
PMO starts RAID Log
↓
Agent reads project category + scope keywords
↓
Agent calls GetHistoricalEntities
↓
Dataverse returns matching entities
↓
AI Response Box shows historical suggestion cards
↓
PMO clicks Use / Edit / Skip
↓
UpdateEntityUsage action updates usage/adoption metrics
↓
Adoption rate improves future ranking
```

### Flow 3: Admin Re-Ingestion

```text
Admin opens Knowledge Base
↓
Selects project
↓
Clicks Re-ingest
↓
Confirmation modal
↓
Existing entities are soft-deleted
↓
Documents are processed again
↓
New entities are created
↓
Status updated
```

---

## 15. Data Requirements for UI

### Knowledge Base Project Object

```json
{
  "knowledgeBaseId": "KB-000124",
  "projectStateId": "PROJ-000872",
  "projectName": "Cloud Migration Wave 2",
  "projectCategory": "Technology",
  "scopeKeywords": ["cloud", "migration", "security", "integration"],
  "ingestionStatus": "Completed",
  "ingestionDate": "2026-06-28T10:42:00Z",
  "entityCount": 42,
  "documentsProcessed": 5,
  "ingestionError": null,
  "isExcluded": false,
  "adoptionRate": 64
}
```

### Knowledge Entity Object

```json
{
  "entityId": "ENT-009812",
  "knowledgeBaseId": "KB-000124",
  "entityType": "Risk",
  "entityText": "Scope creep may occur due to unclear stakeholder requirements.",
  "entitySummary": "Scope creep from unclear requirements",
  "mitigationText": "Conduct weekly scope review meetings with business owners.",
  "projectCategory": "Technology",
  "scopeKeywords": ["cloud", "migration", "stakeholders"],
  "relevanceScore": 87,
  "usageCount": 14,
  "adoptedCount": 9,
  "sourceDocument": "RAID Log.xlsx",
  "sourceProject": "Cloud Migration Wave 2",
  "extractedDate": "2026-06-28T10:42:00Z",
  "isSoftDeleted": false,
  "promptVersion": "v1.0"
}
```

---

## 16. Component Library

### New Components

#### KnowledgeMetricCard

Used for top dashboard cards.

Props:

```text
title
value
description
trend
```

#### IngestionStatusBadge

Used in tables and status views.

Props:

```text
status: Pending | InProgress | Completed | Failed | Excluded
```

#### ProjectIngestionTable

Main Admin table.

Props:

```text
projects
filters
onViewEntities
onReingest
onExclude
```

#### KnowledgeEntityCard

Used in Entity Browser and authoring suggestions.

Props:

```text
entityType
entityText
summary
mitigationText
sourceProject
sourceDocument
relevanceScore
usageCount
adoptedCount
mode: admin | pmo
```

#### HistoricalSuggestionCard

PMO-facing card.

Props:

```text
entity
onUse
onEditThenUse
onSkip
```

#### IngestionConfigurationForm

Admin settings form.

Props:

```text
extractionPrompt
autoIngest
maxEntities
requireReview
onSave
```

#### EmptyKnowledgeState

Used when there are no historical entities.

Props:

```text
context: admin | pmo
projectCategory
```

---

## 17. UX Copy Library

### Badge Text

```text
From Knowledge Base
```

### Suggestion Section Heading

```text
Historical suggestions from completed projects
```

### General AI Section Heading

```text
General AI suggestions
```

### Empty State

```text
No historical entries found for this project type.
```

### Project Completion Notice

```text
Completing this project will archive its documents and update the Knowledge Base.
```

### Ingestion Complete Notice

```text
Knowledge Base updated successfully.
```

### Failed Ingestion Notice

```text
Knowledge Base ingestion failed. Admin review required.
```

### Configuration Helper

```text
Changes apply only to future ingestions unless a project is manually re-ingested.
```

---

## 18. MVP vs Post-MVP Scope

### MVP

Include:

- Admin Knowledge Base Dashboard
- Project ingestion table
- Entity browser drawer
- Extraction prompt configuration
- Auto-ingest toggle
- Max entities per project
- Re-ingest project action
- Exclude project action
- Historical suggestion cards in authoring
- Use / Edit then use / Skip actions
- Empty state
- Failed ingestion state

### Post-MVP

Delay:

- Daily digest review
- Entity approval queue
- Prompt version comparison
- Export knowledge audit
- Bulk seed ingestion wizard
- Duplicate entity detection UI
- Advanced analytics
- Per-entity quality scoring
- Cross-project pattern visualization
- Timeline benchmark charts
- Budget benchmark charts

---

## 19. Google Stitch Screen Prompts

Use these prompts to generate the UI screens.

---

### Prompt 1 — Admin Knowledge Base Dashboard

Create a clean Microsoft enterprise-style Admin screen for an AI-PMO Suite called “Knowledge Base”. The screen manages historical intelligence extracted from completed project documents. Use a white background, light gray panels, thin borders, compact spacing, and professional typography.

Layout:
- Left Admin sidebar with items: Dashboard, Projects, Templates, Users, Knowledge Base selected, App Configuration, Audit Logs.
- Page header: “Knowledge Base” with subtitle “Historical intelligence extracted from completed projects.”
- Top-right buttons: “Run Pending Ingestions” and “Open Configuration”.
- Four metric cards in one row: Total Projects Ingested, Total Entities, Average Adoption Rate, Last Ingestion.
- Warning banner below cards if failed ingestions exist: “3 projects failed ingestion. Review errors and retry.”
- Filter row with search input, Category dropdown, Status dropdown, Entity Type dropdown.
- Large table with columns: Project Name, Category, Ingestion Date, Status, Documents, Entities, Adoption Rate, Actions.
- Status badges: Completed, In Progress, Failed, Pending, Excluded.
- Actions per row: View Entities, Re-ingest, Exclude.

Style:
- Enterprise SaaS
- PMO focused
- Minimal
- No gradients
- Clear readable table
- Knowledge Base selected in sidebar

---

### Prompt 2 — Entity Browser Drawer

Create an entity browser drawer for the AI-PMO Suite Admin Knowledge Base screen. The drawer opens from the right after clicking “View Entities” on a completed project.

Layout:
- Drawer title: “Entity Browser”
- Subtitle: “Project: Cloud Migration Wave 2”
- Small metadata row: Category Technology, Documents 5, Entities 42, Adoption Rate 64%
- Tabs: All, Risks, Assumptions, Constraints, Issues, Lessons Learned
- Search field: “Search entity text..."
- List of entity cards.
- Each card includes entity type badge, relevance indicator, short summary, full entity text, mitigation text if risk, source project, source document, usage count, adopted count, adoption rate.
- Card actions: View Full Details, Soft Delete.
- Right drawer footer: Close button.

Style:
- Clean enterprise UI
- Thin borders
- Light gray card backgrounds
- Compact information hierarchy
- Easy scanning for Admin review

---

### Prompt 3 — Ingestion Configuration Panel

Create an Admin configuration screen section for AI-PMO Suite Knowledge Base ingestion settings.

Layout:
- Section title: “Ingestion Configuration”
- Description: “Control how completed project documents are converted into reusable knowledge entities.”
- Large textarea labeled “Extraction Prompt”
- Helper text: “Changes apply only to future ingestions unless a project is manually re-ingested.”
- Toggle: “Auto-ingest completed projects”
- Number input: “Maximum entities per project” default 50
- Optional disabled toggle: “Require Admin review before entities become active”
- Buttons: Save Configuration, Reset to Default Prompt
- Small info panel explaining: “The extraction prompt identifies risks, assumptions, constraints, issues, lessons learned, budget figures, stakeholder patterns, and timeline patterns.”

Style:
- Microsoft enterprise settings UI
- White background
- Thin borders
- Clear labels
- Professional and admin-friendly

---

### Prompt 4 — PMO Historical Suggestion Cards

Create a PMO document authoring screen for AI-PMO Suite showing historical suggestions from the Knowledge Base.

Layout:
- Main page split into three areas:
  1. Left: Project context panel with project category, scope keywords, uploaded source documents.
  2. Center: AI Response Box.
  3. Right: Adoption Box / document fields.
- Inside AI Response Box, add section heading: “Historical suggestions from completed projects”.
- Show 3 suggestion cards.
- Each card has amber badge “From Knowledge Base”, source project name, source document name, relevance indicator, entity type, full entity text, mitigation text if risk, and action buttons: Use this, Edit then use, Skip.
- Below historical cards, show separate section “General AI suggestions”.
- Right Adoption Box shows accepted risks being added into the current RAID Log.

Style:
- PMO-first authoring workflow
- Clean and structured
- Historical suggestions should look trustworthy and clearly different from general AI suggestions
- Amber badge only for Knowledge Base source
- White background, thin borders, enterprise SaaS

---

### Prompt 5 — Project Completion / Archive Confirmation

Create a project completion confirmation modal for AI-PMO Suite.

Modal title:
“Complete and archive this project?”

Body:
Show a checklist:
- Move project documents to Project History
- Trigger Knowledge Base ingestion
- Extract reusable risks, assumptions, constraints, issues, and lessons learned
- Make historical intelligence available for future similar projects

Footer:
- Secondary button: Cancel
- Primary button: Complete Project

Below the checklist, add small note:
“You can monitor ingestion status from Admin > Knowledge Base.”

Style:
- Centered modal
- Professional enterprise UI
- Calm confirmation design
- White modal, subtle border, dark text

---

### Prompt 6 — Ingestion Status Card

Create an ingestion status card for a completed project in AI-PMO Suite.

Card title:
“Knowledge Base Ingestion”

Show four possible states:
1. Pending: “Knowledge Base ingestion is queued.”
2. In Progress: “Processing generated project documents..."
3. Completed: “Knowledge Base updated. 42 entities extracted from this project.”
4. Failed: “Knowledge Base ingestion failed. Admin review required.”

Include:
- Status badge
- Documents found count
- Documents processed count
- Entity count
- View Status button
- For Admin only: Re-ingest button

Style:
- Compact status card
- Minimal enterprise style
- Clear operational feedback

---

### Prompt 7 — Knowledge Base Empty State

Create an empty state screen for the AI-PMO Suite Knowledge Base.

Admin version:
- Icon: simple database/document outline
- Heading: “Your Knowledge Base is empty”
- Body: “Completed projects will appear here after they are archived and ingested.”
- Secondary line: “To make historical suggestions useful on day one, consider running a seed ingestion using completed project documents.”
- Buttons: Run Pending Ingestions, Open Configuration

PMO version:
- Heading: “No historical entries found for this project type”
- Body: “I’ll generate suggestions using general AI knowledge instead. Please review carefully before adding them to your document.”
- Buttons: Continue with AI Suggestions, Add Manually

Style:
- Clean, calm, white background
- Empty state should feel helpful, not broken

---

### Prompt 8 — Failed Ingestion Error State

Create a failed ingestion detail panel for the AI-PMO Suite Admin Knowledge Base.

Layout:
- Header: “Ingestion failed”
- Project name: ERP Rollout Phase 1
- Failed step: Document parsing
- Error summary: RAID Log.xlsx could not be read
- Suggested actions checklist:
  1. Check whether the source document exists.
  2. Confirm file permissions.
  3. Re-run ingestion.
  4. Exclude project if source files are incomplete.
- Buttons: Re-ingest, Exclude Project, View Project Folder

Style:
- Enterprise error handling
- Red badge but not scary
- Clear recovery actions
- Admin-focused

---

## 20. Acceptance Criteria

### Admin Knowledge Base

- Admin can view total projects ingested.
- Admin can view total knowledge entities.
- Admin can see failed, pending, in-progress, completed, and excluded projects.
- Admin can open entity browser for a project.
- Admin can re-ingest a project.
- Admin can exclude a project.
- Admin can edit extraction prompt.
- Admin can toggle auto-ingestion.
- Admin can change max entities per project.

### PMO Authoring

- PMO can see historical suggestions when available.
- Historical suggestions are visually distinct from general AI suggestions.
- PMO can use a suggestion.
- PMO can edit then use a suggestion.
- PMO can skip a suggestion.
- Accepted suggestions appear in the Adoption Box.
- Usage and adopted counts are updated after actions.
- If no historical suggestions exist, PMO sees a clear empty state.

### Project Completion

- PMO sees confirmation before project completion.
- Completion flow explains Knowledge Base ingestion.
- Ingestion status is visible after completion.
- Failed ingestion is visible to Admin.

---

## 21. Recommended MVP Build Order

Build in this order:

1. Admin Knowledge Base route and dashboard shell.
2. Project ingestion table with fake data.
3. Entity browser drawer.
4. PMO historical suggestion card component.
5. Adoption Box connection.
6. Project completion confirmation modal.
7. Ingestion status card.
8. Ingestion configuration panel.
9. Empty and failed states.
10. Connect to Dataverse and Power Automate actions.

---

## 22. Final Product Experience Summary

The new Knowledge Base UI should make the AI-PMO Suite feel like a living PMO memory system.

The Admin should feel in control of what is learned.

The PMO should feel supported by relevant lessons from past projects.

The system should always show where historical suggestions came from, how reliable they are, and whether they were accepted by previous PMOs.

This is the key trust layer that turns AI-PMO Suite from a document generator into an enterprise PMO intelligence platform.
