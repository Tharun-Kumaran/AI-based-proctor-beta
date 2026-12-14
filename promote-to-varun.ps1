<#
.SYNOPSIS
Transfers your tested code changes from Desktop\beta-proctor into Desktop\AI-based-proctor (Varun's repo),
automatically excluding beta-only hosting/config files.
Never auto-pushes to Varun's repo — lets you review `git diff` first.

.EXAMPLE
.\promote-to-varun.ps1                  # Lists recent beta commits you can promote
.\promote-to-varun.ps1 -Commit <hash>   # Cherry-picks a specific commit into Desktop\AI-based-proctor
#>
param(
    [string]$Commit = ""
)

$ErrorActionPreference = "Stop"
$prodDir = "$env:USERPROFILE\Desktop\AI-based-proctor"

if (-not (Test-Path $prodDir)) {
    Write-Error "Could not find $prodDir"
    exit 1
}

# Fetch latest beta commits into prod repo
git -C $prodDir fetch beta beta | Out-Null

if (-not $Commit) {
    Write-Host "Commits on beta not yet in Varun's main:" -ForegroundColor Cyan
    git -C $prodDir log origin/main..beta/beta --oneline --no-merges
    Write-Host "`nTo promote a commit into Desktop\AI-based-proctor, run:" -ForegroundColor Yellow
    Write-Host "  .\promote-to-varun.ps1 -Commit <commit-hash>" -ForegroundColor White
    exit 0
}

Write-Host "Cherry-picking $Commit into $prodDir (without auto-pushing)..." -ForegroundColor Cyan
Push-Location $prodDir
try {
    git cherry-pick --no-commit $Commit

    # Automatically unstage & remove any beta-only deployment files if touched
    $betaOnlyFiles = @(
        "render.yaml",
        "BETA_DEPLOY_GUIDE.md",
        ".github/workflows/keep-alive.yml",
        "frontend/vercel.json",
        "sync-from-varun.ps1",
        "promote-to-varun.ps1"
    )
    foreach ($f in $betaOnlyFiles) {
        if (Test-Path $f) {
            git reset HEAD -- $f 2>$null | Out-Null
            git checkout -- $f 2>$null | Out-Null
            if (-not (git ls-files --error-unmatch $f 2>$null)) {
                Remove-Item -Force -ErrorAction SilentlyContinue $f
            }
        }
    }

    Write-Host "`nChanges staged in Desktop\AI-based-proctor:" -ForegroundColor Green
    git status -s
    Write-Host "`nNext steps inside Desktop\AI-based-proctor:" -ForegroundColor Yellow
    Write-Host "  1. Review:  git diff --cached"
    Write-Host "  2. Commit:  git commit -m `"your message`""
    Write-Host "  3. Deploy:  git push origin main"
} finally {
    Pop-Location
}
