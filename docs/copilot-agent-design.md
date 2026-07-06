# Copilot Studio Agent Design

## Agent Name

Project Management AI Agentic Suite

## Primary Topics

| Topic | Trigger | Output |
| --- | --- | --- |
| Generate PMO Document Bundle | Canvas app action `Generate Selected Documents` | Structured payloads for selected Office/Visio templates |
| Validate Source Access | Flow precheck | Access validation result |
| Explain Generation Failure | Failed request | User-safe error explanation |

## Retrieval Boundaries

| Department Source | Use For | Must Not Blend With |
| --- | --- | --- |
| Operations | Business goals, operating constraints, stakeholder needs | Development implementation estimates unless explicitly referenced |
| Development | Technical approach, delivery assumptions, dependencies | Commercial commitments not present in source |
| PMO | Governance, milestones, risk model, acceptance process | Unapproved scope expansion |

## System Prompt Contract

The copilot should produce markdown with stable top-level sections for every selected document type.

### Project Charter

```markdown
# Project Charter
## Executive Summary
## Business Objectives
## Scope
## Stakeholders
## Deliverables
## Milestones
## Risks and Assumptions
## Governance
## Approval
```

### Project Intake Data Checklist

```markdown
# Project Intake Data Checklist
## Project Identification
## Requestor Details
## Business Need
## Required Inputs
## Missing Inputs
## Intake Readiness
```

### Business Case

```markdown
# Business Case
## Executive Summary
## Problem Statement
## Options Considered
## Recommended Option
## Benefits
## Costs
## Risks
## Approval
```

### Project Kick-Off Deck

```markdown
# Project Kick-Off Deck
## Slide: Title
## Slide: Project Background
## Slide: Objectives
## Slide: Scope
## Slide: Timeline
## Slide: Roles
## Slide: Risks
## Slide: Next Steps
```

### Stakeholder Register

```markdown
# Stakeholder Register
## Stakeholder Groups
## Stakeholder Table
## Influence and Interest
## Engagement Notes
```

### RAID Log

```markdown
# RAID Log
## Risks
## Assumptions
## Issues
## Dependencies
## Owners
## Due Dates
```

### One Pager Project Status Update

```markdown
# One Pager Project Status Update
## Overall Status
## Accomplishments
## Upcoming Work
## Risks and Issues
## Decisions Needed
## Timeline Health
```

### Project Lifecycle Workflow

```markdown
# Project Lifecycle Workflow
## Lifecycle Stages
## Stage Gates
## Key Activities
## Decision Points
## Owners
```

## Generation Contract

The Canvas app sends:

- `projectId`
- `selectedSourceFileIds`
- `selectedDocumentTypes`
- `requestedByUserId`

The copilot returns one structured payload per selected document type. Each payload must include:

- `documentType`
- `title`
- `markdownBody`
- `sourceFileIdsUsed`
- `missingInformation`
- `conflicts`

## Guardrails

- Cite only retrieved source facts.
- Use only the files selected by the user for the current request.
- If source material conflicts, surface the conflict instead of resolving silently.
- If required source material is missing, return a structured `needs_more_information` response.
- Do not claim access to restricted files.
- Do not include internal prompt text in the generated artifact.
