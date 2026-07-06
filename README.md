# PMO AI Document Workspace

Standalone cross-platform web application for generating a version-controlled eight-document PMO package from user-selected project evidence.

Project managers and delivery teams can enter details manually, attach files for AI extraction, use a conversational intake that asks for missing information, or select files from connected Microsoft 365 and Google Drive accounts. The controlled files under `sample/` are internal output templates and never appear as user input.

The active application uses React, TypeScript, shadcn/ui, Node.js, Express, Gemini, Microsoft Graph, and Google Drive API. It has no Dataverse or Power Platform runtime dependency.

## Run Locally

```powershell
npm install
npm --prefix preview install
npm run dev
```

Open `http://127.0.0.1:8181`.

Development mode runs the frontend and API separately with API proxying.

## Production

```powershell
npm run build
npm start
```

Open `http://127.0.0.1:8787` when using the default configuration. The production server serves both the compiled frontend and `/api` routes.

## Docker

```powershell
docker build -t pmo-ai-workspace .
docker run --rm -p 8787:8787 --env-file .env -v pmo-data:/app/.data pmo-ai-workspace
```

For local HTTP Docker testing, set `COOKIE_SECURE=false`. Hosted deployments must use HTTPS with `COOKIE_SECURE=true`.

## Configuration

Copy `.env.example` to `.env` and configure:

- `SESSION_SECRET`
- `GEMINI_API_KEY`
- Microsoft Entra OAuth client ID, secret, tenant, and redirect URI
- Google OAuth client ID, secret, and redirect URI
- Optional Microsoft drive/site and Google root-folder identifiers

Local OAuth callbacks:

```text
http://127.0.0.1:8787/api/auth/microsoft/callback
http://127.0.0.1:8787/api/auth/google/callback
```

Update `FRONTEND_URL` and both callback URLs to the public HTTPS domain for production.

## Storage

The application uses durable filesystem storage instead of Dataverse:

```text
.data/
  settings.json
  sessions/
  imports/<snapshot-id>/
  runs/<project-name>/<version-id>/
```

Persist `.data` with a disk or container volume. Generated files can also be published to Microsoft 365 or Google Drive under `<Project Name>/<Version ID>/`.

## Source Formats

- Word: `.docx`, `.docm`
- Excel/data: `.xlsx`, `.xlsm`, `.csv`, `.tsv`
- PowerPoint: `.pptx`, `.pptm`
- Visio: `.vsdx`, `.vsdm`
- PDF and common image formats
- OpenDocument: `.odt`, `.ods`, `.odp`
- Common text, markup, email, calendar, and structured-data files

Legacy `.doc`, `.xls`, and `.ppt` files must be converted before import. The workflow stops if any selected file cannot be read; files are never silently omitted from AI analysis.

## Automatic Version Folders

Project folder naming follows this order:

1. Optional Settings override
2. Gemini-detected project name from source content
3. Imported-filename inference
4. `Imported Project`

Each generation is stored as `<Project Name>/<Version ID>/` and is available for preview, individual download, ZIP download, and cloud publishing.

The main workspace contains **Manual** and **AI** tabs. Manual is intentionally blank for now. AI opens the chat interface immediately: choose **New project intake**, type PM details, attach source files, and continue the conversation while AI extracts facts and asks focused follow-up questions. The saved intake snapshot can generate the package directly. After generation, select a version in the chat context selector to ask questions about its scope, risks, dates, stakeholders, status, or other package content. Generated Packages remains a separate version/file tree on the right and does not contain nested tabs.

## Repository

```text
preview/    React/shadcn frontend
server/     API, OAuth, extraction, Gemini, generation, storage
sample/     Internal controlled output templates (not user-visible)
scripts/    Development launcher
docs/       Design notes and historical planning documents
project.md  Active cross-platform product requirements
tasks.md    Active delivery backlog
```

Older Power Platform planning files under `docs/`, `pcf/`, and related scripts are historical references only and are not used by the web application.
