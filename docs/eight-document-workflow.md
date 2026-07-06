# Eight-Document Automatic Workflow

This is the next product workflow to build in Power Apps and Power Automate.

## User Flow

1. User launches the Power App.
2. App validates setup and role access.
3. User selects a project.
4. App lists available source files from the configured SharePoint or OneDrive source folder.
5. User selects the files to use for generation.
6. User confirms the 8 output documents to generate.
7. App calls `projagent_GenerateDocumentBundle`.
8. Flow validates delegated access to selected files.
9. Copilot Studio generates structured content for each selected document.
10. Flow populates the matching Office/Visio templates.
11. Flow saves generated files to the configured output folder.
12. App shows all generated links in the request result screen.

## Required 8 Documents From Current PMO Set

| Order | Output File | Format | Generation Branch |
| --- | --- | --- | --- |
| 1 | `100. Project Intake Data Checklist.docx` | Word | Populate Word template |
| 2 | `101. Business Case.xlsx` | Excel | Populate workbook tables/sheets |
| 3 | `102. Project Charter Template.docx` | Word | Populate Word template |
| 4 | `103. 2025 CI PMO Project Kick-Off Deck.pptx` | PowerPoint | Populate slide placeholders |
| 5 | `104. Stakeholder Register Template.xlsx` | Excel | Populate workbook tables/sheets |
| 6 | `106. RAID Log Template.xlsx` | Excel | Populate RAID workbook tables |
| 7 | `109. CI-PMO One Pager Project Status Update.pptx` | PowerPoint | Populate slide placeholders |
| 8 | `000. Project Lifecycle Workflow.vsdx` | Visio | Generate/update workflow diagram metadata or copy approved template |

## Power Apps Screen Requirement

The generation screen should contain:

- Project selector
- Source file picker with department metadata
- `Select all files` action
- Document checklist with all 8 outputs preselected
- `Generate selected` button
- Result panel showing one row per generated document
- Error panel for inaccessible files or missing source evidence

## Dataverse Tracking

One `projagent_GenerationRequest` row represents the bundle run.

Each generated file creates a separate `projagent_GeneratedArtifact` row linked to the request.

## Connector Notes

The workflow needs separate branches by file type:

- `.docx`: Word Online (Business) template population.
- `.xlsx`: Excel Online (Business) table/worksheet updates.
- `.pptx`: PowerPoint generation is best handled with Microsoft Graph file copy plus placeholder replacement through Office Scripts, Graph, or a premium document-generation connector.
- `.vsdx`: Visio automation is limited in Power Automate. For v1.0, use a controlled template-copy workflow unless the customer requires dynamic diagram generation.
