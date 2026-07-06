# Versioning and SharePoint Sync

This is the recommended v1.0 architecture for source ingestion, output versioning, and SharePoint publishing.

## Recommended Direction

Use a customer-tenant staging model:

1. Source files are selected from SharePoint or OneDrive.
2. Files are imported into the application's managed workspace inside the customer's tenant.
3. Every import creates a versioned source snapshot.
4. Document generation uses the versioned snapshots, not live-changing source files.
5. Generated outputs are saved into a project/version folder.
6. Outputs can be published back to SharePoint manually or automatically.

This is safer for AppSource than sending customer documents to a vendor-hosted platform. It preserves tenant data boundaries while still giving the product its own controlled workflow.

## Folder Model

Use the configured output root as the parent folder.

```text
{OutputRootUrl}/
  {ProjectName}/
    v001_2026-06-19_1915/
      source/
        imported/
        extraction-summary.json
      output/
        100. Project Intake Data Checklist.docx
        101. Business Case.xlsx
        102. Project Charter Template.docx
        103. 2025 CI PMO Project Kick-Off Deck.pptx
        104. Stakeholder Register Template.xlsx
        106. RAID Log Template.xlsx
        109. CI-PMO One Pager Project Status Update.pptx
        000. Project Lifecycle Workflow.vsdx
      audit/
        generation-manifest.json
    v002_2026-06-20_1040/
      source/
      output/
      audit/
```

## Version Rules

| Rule | Recommendation |
| --- | --- |
| Version source | Create a new version whenever selected source files are imported |
| Version outputs | Create a new output version for every generation run |
| Version naming | `v{number}_{yyyy-MM-dd_HHmm}` |
| Project folder naming | Use sanitized project name plus optional project code |
| Re-generation | Never overwrite previous output files |
| Publish behavior | Manual by default, automatic when admin enables it |
| Audit trail | Store source file IDs, source ETags, output links, user, timestamp, and generation settings |

## Dataverse Ownership

Dataverse should store metadata and control state:

- Project
- Source file map
- Imported source snapshot metadata
- Generation request
- Generated artifact rows
- Publish status
- Audit events

Dataverse should not store full document bodies unless the customer's licensing/security review explicitly approves file columns for this use case. Prefer SharePoint/OneDrive staging folders for file bytes.

## Publish Modes

| Mode | Behavior |
| --- | --- |
| Manual Publish | User reviews generated outputs in the app, selects files, then clicks `Publish to SharePoint` |
| Automatic Publish | Flow publishes all successful outputs to SharePoint immediately after generation |
| Hybrid | Auto-publish low-risk files, require manual approval for external decks/status reports |

## Recommended v1.0 Choice

Start with **manual publish plus an admin-controlled automatic publish toggle**.

Reason:

- Manual publish reduces accidental overwrites or premature sharing.
- Automatic publish is still available for mature teams.
- Marketplace review is cleaner because the app has visible user control over where files go.

## SharePoint Publish Folder

When publishing back to SharePoint, use:

```text
{SharePointPublishRootUrl}/
  {ProjectName}/
    {VersionFolderName}/
      {generated files}
```

The flow should create the project folder if missing and then create the version folder for each generation run.

## Required Flow Changes

Add these flows:

| Flow | Purpose |
| --- | --- |
| `projagent_ImportSourceFiles` | Copies selected SharePoint/OneDrive files into app staging and records source snapshot metadata |
| `projagent_GenerateDocumentBundle` | Generates the 8-document pack from a specific source snapshot version |
| `projagent_PublishGeneratedOutputs` | Copies generated output files to the configured SharePoint publish folder |
| `projagent_ListProjectVersions` | Returns historical versions for app display |
| `projagent_RestoreVersionContext` | Lets a user inspect or regenerate from an older source snapshot |

## Required UI Changes

The Canvas app should show:

- Project selector
- Source file picker
- `Import selected files` action
- Version history table
- Selected source version details
- `Generate documents` action
- Generated output table
- `Publish to SharePoint` action
- Publish status per output file

## Important Constraint

If "our platform" means a vendor-hosted SaaS outside the customer's Microsoft tenant, the AppSource package becomes a different architecture. It would need a stronger privacy/security review, external storage terms, tenant consent for data export, and likely a SaaS offer integration instead of a pure Power Platform managed solution.
