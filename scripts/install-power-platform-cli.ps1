param(
    [switch]$UseWinget
)

$ErrorActionPreference = "Stop"

if (Get-Command pac -ErrorAction SilentlyContinue) {
    pac --version
    exit 0
}

if ($UseWinget -and (Get-Command winget -ErrorAction SilentlyContinue)) {
    winget install --id Microsoft.PowerPlatformCLI --source winget
    pac --version
    exit 0
}

Write-Host "Power Platform CLI was not found."
Write-Host "Install it from Microsoft Power Platform CLI documentation, then reopen the terminal."
Write-Host "If winget is available, run:"
Write-Host "  .\scripts\install-power-platform-cli.ps1 -UseWinget"
exit 1
