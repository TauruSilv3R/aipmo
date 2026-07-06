# DocumentGenerationPanel PCF Control

React PCF control for the Power Apps document generation workspace.

## Inputs

| Name | Purpose |
| --- | --- |
| `projectName` | Selected project display name |
| `generationStatus` | Current generation status |
| `lastArtifactUrl` | Latest generated file link |
| `canGenerate` | Enables/disables generation buttons |

## Events

| Event | Purpose |
| --- | --- |
| `onGenerateSelected` | Canvas app calls the selected-document bundle flow |

## Build

```powershell
npm install
npm run build
```

Import the built PCF control into the Power Platform solution and bind events in the Canvas app.
