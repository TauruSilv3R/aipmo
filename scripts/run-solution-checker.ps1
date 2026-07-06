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

$solutionPath = Join-Path $OutputDirectory "$($SolutionName)_CheckerInput.zip"

pac solution export --name $SolutionName --path $solutionPath --managed false --overwrite
pac solution check --path $solutionPath --outputDirectory $OutputDirectory

Write-Host "Solution checker output written to $OutputDirectory"
