<#
.SYNOPSIS
Pulls the latest commits from Varun's original repo (upstream/main) into your beta-proctor repo.
Does NOT touch Varun's repo (upstream push is disabled).
#>
$ErrorActionPreference = "Stop"

Write-Host "Fetching latest updates from Varun's repo (upstream/main)..." -ForegroundColor Cyan
git fetch upstream main

Write-Host "Merging upstream/main into beta..." -ForegroundColor Cyan
git merge upstream/main

Write-Host "`nDone! Run 'git push' to deploy the merged updates to your beta website." -ForegroundColor Green
