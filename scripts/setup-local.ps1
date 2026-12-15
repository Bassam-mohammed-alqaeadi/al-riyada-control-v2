# Installs dependencies only. Does not modify databases or overwrite existing .env files.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed (exit $LASTEXITCODE)" }
}
& (Join-Path $PSScriptRoot 'check-environment.ps1')
Push-Location (Join-Path $root 'apps/api')
try {
    if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
    Invoke-Checked composer @('install','--no-interaction')
    Invoke-Checked composer @('check-platform-reqs')
    if (Select-String -Path '.env' -Pattern '^APP_KEY=\s*$' -Quiet) {
        Invoke-Checked php @('artisan','key:generate')
    }
} finally { Pop-Location }
Push-Location (Join-Path $root 'apps/web')
try {
    if (-not (Test-Path '.env.local')) { Copy-Item '.env.example' '.env.local' }
    if (Test-Path 'package-lock.json') {
        Invoke-Checked npm @('ci')
    } else {
        Invoke-Checked npm @('install')
    }
} finally { Pop-Location }
Write-Host 'Dependencies installed. Configure PostgreSQL credentials privately in apps/api/.env. Review generated lockfiles before committing.'
