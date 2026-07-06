# Environment Variables

The managed solution must expose only tenant-specific configuration values. Product prompts, core flow logic, and internal orchestration details should remain managed components.

| Display Name | Schema Name | Type | Required | Purpose |
| --- | --- | --- | --- | --- |
| Source Root URL | `projagent_SourceRootUrl` | Text | Yes | SharePoint or OneDrive folder where source files live |
| Staging Root URL | `projagent_StagingRootUrl` | Text | Yes | Customer-tenant folder where imported source snapshots are stored |
| Output Root URL | `projagent_OutputRootUrl` | Text | Yes | Folder where generated artifacts are saved |
| SharePoint Publish Root URL | `projagent_SharePointPublishRootUrl` | Text | No | Final SharePoint folder where approved outputs are published |
| Template Library URL | `projagent_TemplateLibraryUrl` | Text | Yes | Folder containing the 8 Office/Visio templates |
| Project Manager Group ID | `projagent_ProjectManagerGroupId` | Text | Yes | Entra ID group allowed to generate documents |
| Team Contributor Group ID | `projagent_TeamContributorGroupId` | Text | No | Entra ID group allowed to view history |
| Enable Audit Logging | `projagent_EnableAuditLogging` | Boolean | Yes | Controls Dataverse audit-event writes |
| Enable Automatic Publish | `projagent_EnableAutomaticPublish` | Boolean | Yes | Publishes generated outputs to SharePoint after generation when enabled |
| Max Source Documents | `projagent_MaxSourceDocuments` | Number | Yes | Defaults to 10 for v1.0 |
| Max Output Documents | `projagent_MaxOutputDocuments` | Number | Yes | Defaults to 8 for v1.0 |
| Copilot Locale | `projagent_CopilotLocale` | Text | No | Localized language/region hint for generated documents |

## v1.0 Output Templates

| Document | Expected Template File |
| --- | --- |
| Project Intake Data Checklist | `100. Project Intake Data Checklist.docx` |
| Business Case | `101. Business Case.xlsx` |
| Project Charter | `102. Project Charter Template.docx` |
| Project Kick-Off Deck | `103. 2025 CI PMO Project Kick-Off Deck.pptx` |
| Stakeholder Register | `104. Stakeholder Register Template.xlsx` |
| RAID Log | `106. RAID Log Template.xlsx` |
| One Pager Project Status Update | `109. CI-PMO One Pager Project Status Update.pptx` |
| Project Lifecycle Workflow | `000. Project Lifecycle Workflow.vsdx` |

## First-Run Setup Behavior

The Canvas app checks these values on launch. If any required value is blank, the app routes administrators to the setup wizard before generation screens are available.

Non-admin users see a setup-blocked state with a request to contact their environment administrator.
