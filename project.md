# Product Requirements Document

## Product

**Name:** PMO AI Document Workspace  
**Delivery:** Cross-platform responsive web application  
**Architecture:** React, TypeScript, shadcn/ui, Node.js, Express, Gemini, Microsoft Graph, Google Drive API  
**Supported clients:** Current desktop and mobile browsers on Windows, macOS, Linux, iOS, Android, and ChromeOS

This product is a standalone web application. It does not require Dataverse, Power Apps, Power Automate, Copilot Studio, PCF, or a Power Platform environment.

## Purpose

PMO teams provide project evidence through local uploads, manual intake details, Microsoft 365, or Google Drive. The application reads every selected file, asks Gemini to consolidate source-grounded project facts, and creates a controlled eight-document PMO package. Controlled output templates remain internal and are never shown as input files.

The application must never invent missing project facts. Missing scalar values are written as `Not provided`, and absent collections remain empty.

## Core Experience

1. Open the responsive PM intake workspace in a browser.
2. Open the AI tab to type project details, attach local evidence, or combine both.
3. Use the intake conversation to extract facts and identify important missing details before generation. The Manual tab remains reserved for future implementation.
4. Connect Microsoft 365 or Google Workspace from Settings when cloud files are required.
5. Browse connected folders with breadcrumbs and a dedicated back action.
6. Select cloud source files or continue with the saved AI intake snapshot.
7. Start the automated generation workflow.
8. Read every selected source or stop with a file-specific error.
9. Detect the project name from source content, with filename inference and an optional administrator override.
10. Create eight native Office deliverables.
11. Store the package under `<Project Name>/<Version ID>/`.
12. Preview, download, or publish each version to Microsoft 365 or Google Drive.
13. Select a generated version from the AI chat context selector to ask source-grounded questions.

## Generated Package

- Project Lifecycle Workflow (`.vsdx`)
- Project Intake Data Checklist (`.docx`)
- Business Case (`.xlsx`)
- Project Charter (`.docx`)
- Project Kick-Off Deck (`.pptx`)
- Stakeholder Register (`.xlsx`)
- RAID Log (`.xlsx`)
- Project Status Update (`.pptx`)

## Source Formats

The evidence pipeline supports modern Word, Excel, PowerPoint, and Visio files; PDF; OpenDocument; common image formats; CSV/TSV; and common text or structured formats. Legacy binary `.doc`, `.xls`, and `.ppt` files require conversion to modern Office formats.

Every selected file must be processed. Unsupported, unreadable, encrypted, empty, or oversized input stops generation and identifies the affected file.

## Application Architecture

### Frontend

- React and TypeScript built with Vite
- shadcn/ui and Lucide icons
- Outlook Web-inspired three-pane responsive workspace
- Collapsible hover navigation on desktop and compact rail on mobile
- Live source browser, settings, version ledger, output tree, previews, and downloads
- Generated-package AI chat with version selection and filename-grounded answers

### Backend

- Node.js and Express REST API
- Office and PDF extraction using local parsers
- Gemini structured-output generation
- OAuth 2.0 delegated Microsoft and Google connections
- Native DOCX, XLSX, PPTX, VSDX, and ZIP generation
- Static frontend and API served by one production process

### Persistence

- Application settings: `.data/settings.json`
- OAuth sessions: `.data/sessions/`
- Imported snapshots: `.data/imports/<Snapshot ID>/`
- Generated versions: `.data/runs/<Project Name>/<Version ID>/`
- Cloud publication: `<Project Name>/<Version ID>/` in the connected drive

No Dataverse database is used. The `.data` directory must be mounted on durable storage in production.

## Security

- Secrets are supplied through environment variables and never committed.
- OAuth uses delegated permissions and refresh tokens held in server-side sessions.
- Source access is limited to the connected account's provider permissions.
- File paths and generated folder names are sanitized.
- Production deployments use HTTPS, secure cookies, a strong session secret, persistent encrypted storage, and restricted network access.
- A multi-tenant SaaS release must add application-level authentication, tenant isolation, quotas, audit retention, privacy controls, and secret management.

## Deployment

### Development

`npm run dev` starts Vite on port 8181 and the API on port 8787.

### Production

`npm run build` creates the frontend bundle. `npm start` serves the frontend and API together on `HOST` and `API_PORT`.

The included Dockerfile creates a Linux container that runs on Windows, macOS, Linux, and common container/cloud platforms. Persist `/app/.data` as a volume.

## Distribution

The application can be self-hosted or deployed as SaaS. A future Microsoft Marketplace submission should use an appropriate SaaS offer and web application deployment, not a Dynamics 365/Dataverse managed-solution package.

Marketplace submission still requires production hosting, customer authentication, tenant isolation, billing or offer fulfillment integration where applicable, legal policies, support details, and certification evidence.
