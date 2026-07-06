# Marketplace Submission Runbook

This runbook follows the current Microsoft flow for Power Platform apps: create a managed solution, create a marketplace package, store the package where required, then create a Partner Center offer in the Dynamics 365 apps on Dataverse and Power Apps category.

## 1. Partner Prerequisites

- Microsoft AI Cloud Partner Program account
- Microsoft Marketplace enrollment in Partner Center
- Verified publisher profile
- Support URL
- Privacy policy URL
- Terms of use URL
- AppSource listing assets

## 2. Build Prerequisites

- Power Platform development environment with Dataverse
- Publisher prefix `projagent_`
- Unmanaged solution `AI_PM_Suite`
- Canvas app
- Copilot Studio agent
- Power Automate flows
- Dataverse tables
- Environment variables
- Connection references
- Security roles
- PCF control imported into the solution

## 3. Validation

Run Solution Checker and resolve all critical issues before export.

```powershell
.\scripts\run-solution-checker.ps1 -SolutionName "AI_PM_Suite"
```

## 4. Export Packages

```powershell
.\scripts\export-managed-solution.ps1 -SolutionName "AI_PM_Suite"
```

Expected outputs:

- `dist/AI_PM_Suite_Unmanaged.zip`
- `dist/AI_PM_Suite_Managed.zip`

## 5. Test Install

Import `AI_PM_Suite_Managed.zip` into a clean test environment with Dataverse enabled.

Validate:

- Environment variable prompts
- Connection reference binding
- Entra group mapping
- 8-document PMO pack generation
- Audit rows
- Output file links
- Restricted document behavior

## 6. Partner Center Offer

Create a **Dynamics 365 apps on Dataverse and Power Apps** offer.

Suggested plan setup:

| Field | Value |
| --- | --- |
| Offer category | Dynamics 365 apps on Dataverse and Power Apps |
| Storefront | Microsoft Marketplace / AppSource |
| Package type | Managed Power Platform solution |
| License model | Per user or tenant plan, depending on commercial strategy |
| Trial | Optional, use a demo tenant if offered |

## 7. Certification Package

Prepare:

- Managed solution package
- Marketplace package metadata
- Test credentials
- User guide
- Admin install guide
- Privacy policy
- Terms of use
- Support contact
- Screenshots
- Demo video if requested

## 8. Submission Risks To Resolve Before Upload

| Risk | Required Action |
| --- | --- |
| `pac` not installed locally | Install Power Platform CLI |
| No authenticated dev environment | Run `pac auth create` |
| Canvas app not yet built in tenant | Build in Power Apps Studio |
| Copilot topics not yet configured in tenant | Build in Copilot Studio |
| Flow connector references not yet bound | Create connections and add references |
| Managed zip not yet exported | Export from Power Platform environment |
