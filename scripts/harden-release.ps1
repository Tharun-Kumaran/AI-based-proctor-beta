param(
  [switch]$Restore,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $RepoRoot

try {
  $BlaBin = Join-Path $RepoRoot "frontend\node_modules\.bin\bla.cmd"
  if (-not (Test-Path $BlaBin)) {
    $BlaCmd = "npx.cmd"
    $BlaPrefix = @("--yes", "bla-agents@latest")
  } else {
    $BlaCmd = $BlaBin
    $BlaPrefix = @()
  }

  if ($Restore) {
    Write-Host "Restoring original frontend/dist and ai-service/app..." -ForegroundColor Yellow
    & $BlaCmd @BlaPrefix harden frontend/dist --restore
    & $BlaCmd @BlaPrefix harden ai-service/app --restore
    exit 0
  }

  Write-Host "1/3 Running BLA packaging-gate lint..." -ForegroundColor Cyan
  & $BlaCmd @BlaPrefix lint frontend/dist
  & $BlaCmd @BlaPrefix lint ai-service/app

  if ($DryRun) {
    Write-Host "2/3 Dry-run hardening frontend/dist and ai-service/app..." -ForegroundColor Cyan
    & $BlaCmd @BlaPrefix harden frontend/dist --dry-run
    & $BlaCmd @BlaPrefix harden ai-service/app --dry-run
    exit 0
  }

  Write-Host "2/3 Building and hardening frontend/dist..." -ForegroundColor Cyan
  Push-Location (Join-Path $RepoRoot "frontend")
  try {
    npm.cmd run build:hardened
  } finally {
    Pop-Location
  }

  Write-Host "3/3 Hardening ai-service/app..." -ForegroundColor Cyan
  & $BlaCmd @BlaPrefix harden ai-service/app --apply

  Write-Host "BLA release hardening complete." -ForegroundColor Green
} finally {
  Pop-Location
}
