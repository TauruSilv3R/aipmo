# Security Model

The application must honor the user's Microsoft 365 permissions. It should not copy source documents into Dataverse or vendor-hosted storage.

## Roles

| Role | Permissions |
| --- | --- |
| Project Manager | Launch app, select project, generate Project Charter, generate SOW, view own and team generation history |
| Team Contributor | Launch app, view generated artifact history, open files where M365 permissions allow |
| Environment Administrator | Configure environment variables, map Entra groups, manage solution connections |

## Access Rules

1. Source retrieval must use delegated authentication wherever possible.
2. The agent must not summarize or infer content from files the signed-in user cannot access.
3. Generated files are stored only in the configured customer OneDrive/SharePoint output folder.
4. Dataverse stores metadata, status, and audit data only. It must not store full source file content.
5. Audit logs must avoid prompt text, source document body text, and sensitive generated content.

## Certification Notes

Marketplace validation should be given a clean demo tenant with sample SharePoint files, sample templates, and test users for both roles.
