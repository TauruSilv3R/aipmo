# Dataverse Schema

Use publisher prefix `projagent_` for all custom tables, columns, choices, flows, and apps.

## Tables

### `projagent_Project`

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `projagent_name` | Text | Yes | Project display name |
| `projagent_projectcode` | Text | Yes | Customer project identifier |
| `projagent_department` | Choice | Yes | Operations, Development, PMO, Mixed |
| `projagent_status` | Choice | Yes | Active, Archived |

### `projagent_SourceDocumentMap`

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `projagent_name` | Text | Yes | Friendly file label |
| `projagent_project` | Lookup Project | No | Optional project-specific mapping |
| `projagent_department` | Choice | Yes | Department boundary for RAG |
| `projagent_fileurl` | URL | Yes | SharePoint or OneDrive URL |
| `projagent_fileid` | Text | No | Microsoft Graph drive item ID |
| `projagent_isactive` | Boolean | Yes | Include in retrieval |

### `projagent_SourceSnapshot`

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `projagent_name` | Text | Yes | Version label such as `v001_2026-06-19_1915` |
| `projagent_project` | Lookup Project | Yes | Related project |
| `projagent_versionnumber` | Number | Yes | Incrementing project version |
| `projagent_stagingfolderurl` | URL | Yes | Folder containing imported source copies |
| `projagent_importedby` | Lookup User | Yes | User who imported files |
| `projagent_importedon` | DateTime | Yes | Import timestamp |
| `projagent_manifestjson` | Multiline Text | Yes | Source file IDs, ETags, names, and hashes if available |

### `projagent_GenerationRequest`

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `projagent_name` | Text | Yes | Request title |
| `projagent_project` | Lookup Project | Yes | Target project |
| `projagent_sourcesnapshot` | Lookup SourceSnapshot | Yes | Versioned source set used for generation |
| `projagent_documenttypes` | Multiselect Choice | Yes | Selected outputs in the 8-document bundle |
| `projagent_status` | Choice | Yes | Draft, Running, Completed, Failed |
| `projagent_requestedby` | Lookup User | Yes | Calling user |
| `projagent_requestedon` | DateTime | Yes | Request timestamp |
| `projagent_error` | Multiline Text | No | Failure detail |

### `projagent_GeneratedArtifact`

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `projagent_name` | Text | Yes | Output document name |
| `projagent_request` | Lookup GenerationRequest | Yes | Parent request |
| `projagent_fileurl` | URL | Yes | Secure customer-tenant file link |
| `projagent_fileid` | Text | No | Microsoft Graph drive item ID |
| `projagent_documenttype` | Choice | Yes | One generated output type |
| `projagent_versionfolderurl` | URL | Yes | Output version folder |
| `projagent_publishstatus` | Choice | Yes | Not Published, Published, Failed |
| `projagent_publishedurl` | URL | No | Final SharePoint publish link |
| `projagent_createdon` | DateTime | Yes | Output timestamp |

### `projagent_AuditEvent`

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `projagent_name` | Text | Yes | Event label |
| `projagent_eventtype` | Choice | Yes | Setup, Generate, AccessDenied, Error |
| `projagent_actor` | Lookup User | Yes | User who triggered the action |
| `projagent_request` | Lookup GenerationRequest | No | Related generation request |
| `projagent_details` | Multiline Text | No | Sanitized operational detail |
| `projagent_occurredon` | DateTime | Yes | Event timestamp |

## Choices

| Choice | Values |
| --- | --- |
| `projagent_Department` | Operations, Development, PMO, Mixed |
| `projagent_DocumentType` | Project Intake Data Checklist, Business Case, Project Charter, Project Kick-Off Deck, Stakeholder Register, RAID Log, One Pager Project Status Update, Project Lifecycle Workflow |
| `projagent_RequestStatus` | Draft, Running, Completed, Failed |
| `projagent_PublishStatus` | Not Published, Published, Failed |
| `projagent_AuditEventType` | Setup, Generate, AccessDenied, Error |
