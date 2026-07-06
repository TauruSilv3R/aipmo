param(
    [Parameter(Mandatory = $true)]
    [string]$SolutionName,

    [string]$OutputDirectory = "dist"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command pac -ErrorAction SilentlyContinue)) {
    throw "Power Platform CLI 'pac' is not installed. Run .\scripts\install-power-platform-cli.ps1 first."
}

New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null

$unmanagedPath = Join-Path $OutputDirectory "$($SolutionName)_Unmanaged.zip"
$managedPath = Join-Path $OutputDirectory "$($SolutionName)_Managed.zip"

pac solution export --name $SolutionName --path $unmanagedPath --managed false --overwrite
pac solution export --name $SolutionName --path $managedPath --managed true --overwrite

Write-Host "Exported:"
Write-Host "  $unmanagedPath"
Write-Host "  $managedPath"
