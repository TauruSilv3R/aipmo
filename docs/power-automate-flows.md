# Power Automate Flows

## Flow: `projagent_ImportSourceFiles`

Triggered from Power Apps after the user selects source files.

### Input Contract

| Field | Type | Required |
| --- | --- | --- |
| `projectId` | Text | Yes |
| `selectedSourceFileIds` | Array | Yes |
| `requestedByUserId` | Text | Yes |

### Steps

1. Validate source, staging, and project configuration.
2. Validate delegated access to every selected source file.
3. Create the next project version folder under `projagent_StagingRootUrl`.
4. Copy selected source files into the versioned `source/imported` folder.
5. Capture source metadata: name, original URL, drive item ID, ETag, size, selected department, and import timestamp.
6. Create a `projagent_SourceSnapshot` row.
7. Return the source snapshot ID and version label to the Canvas app.

## Flow: `projagent_GenerateDocumentBundle`

Triggered from Power Apps.

### Input Contract

| Field | Type | Required |
| --- | --- | --- |
| `projectId` | Text | Yes |
| `sourceSnapshotId` | Text | Yes |
| `selectedDocumentTypes` | Array | Yes |
| `requestedByUserId` | Text | Yes |

### Steps

1. Validate environment variables.
2. Validate requesting user's role.
3. Create `projagent_GenerationRequest` row with status `Running`.
4. Load the selected `projagent_SourceSnapshot`.
5. Create a project/version output folder using the project name and source snapshot version.
6. Invoke Copilot Studio bundle topic with the versioned source snapshot and department metadata.
7. Receive one structured markdown payload per selected document type.
8. For each payload, select the matching template from `projagent_TemplateLibraryUrl`.
9. Route to the correct assembly branch by file type.
10. Save each generated document into the project/version output folder under `projagent_OutputRootUrl`.
11. Create one `projagent_GeneratedArtifact` row per generated document.
12. If `projagent_EnableAutomaticPublish` is enabled, call `projagent_PublishGeneratedOutputs`.
13. Update request status to `Completed`.
14. Return generated file URLs, publish status, version folder URL, and request ID to Canvas app.

### v1.0 Document Types

| Document Type | Template | Assembly Branch |
| --- | --- | --- |
| `project_intake_checklist` | `100. Project Intake Data Checklist.docx` | Word Online template |
| `business_case` | `101. Business Case.xlsx` | Excel Online workbook |
| `project_charter` | `102. Project Charter Template.docx` | Word Online template |
| `kickoff_deck` | `103. 2025 CI PMO Project Kick-Off Deck.pptx` | PowerPoint file copy and placeholder replacement |
| `stakeholder_register` | `104. Stakeholder Register Template.xlsx` | Excel Online workbook |
| `raid_log` | `106. RAID Log Template.xlsx` | Excel Online workbook |
| `one_pager_status_update` | `109. CI-PMO One Pager Project Status Update.pptx` | PowerPoint file copy and placeholder replacement |
| `project_lifecycle_workflow` | `000. Project Lifecycle Workflow.vsdx` | Visio template copy or controlled diagram update |

## Assembly Branches

| File Type | Recommended v1.0 Handling |
| --- | --- |
| `.docx` | Use Word Online (Business) connector to populate content controls/placeholders |
| `.xlsx` | Use Excel Online (Business) tables with stable table names for generated rows |
| `.pptx` | Copy template, then replace placeholders through Office Scripts, Graph, or a premium document-generation connector |
| `.vsdx` | Copy approved template for v1.0; add dynamic Visio generation only if required after pilot |

### Failure Behavior

On failure:

- Update request status to `Failed`.
- Store sanitized error text.
- Write `projagent_AuditEvent` when audit logging is enabled.
- Return a user-safe message to the Canvas app.

## Flow: `projagent_ValidateSetup`

Triggered from Power Apps on app start.

### Output Contract

| Field | Type |
| --- | --- |
| `isConfigured` | Boolean |
| `missingVariables` | Array |
| `isAdmin` | Boolean |

## Flow: `projagent_SaveSetup`

Admin-only flow that writes environment variable values and verifies folder/template access.

## Flow: `projagent_PublishGeneratedOutputs`

Triggered manually from Power Apps or automatically from `projagent_GenerateDocumentBundle`.

### Input Contract

| Field | Type | Required |
| --- | --- | --- |
| `generationRequestId` | Text | Yes |
| `artifactIds` | Array | No |
| `requestedByUserId` | Text | Yes |

### Steps

1. Validate `projagent_SharePointPublishRootUrl`.
2. Load generated artifacts for the request.
3. Create `{ProjectName}/{VersionFolderName}` under the publish root if missing.
4. Copy selected generated files into the publish folder.
5. Update each artifact with `publishstatus` and `publishedurl`.
6. Return publish results to the Canvas app.
