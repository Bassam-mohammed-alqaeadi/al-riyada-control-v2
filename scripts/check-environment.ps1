# Windows PowerShell 5.1+ / PowerShell 7. Read-only, no secrets.
$ErrorActionPreference = 'Stop'
$required = @('php','composer','node','npm','psql','pg_isready','git')
$missing = @()
foreach ($name in $required) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { $missing += $name }
}
if ($missing.Count -gt 0) { throw "Missing tools: $($missing -join ', ')" }
function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed (exit $LASTEXITCODE)" }
}
Invoke-Checked php @('-v')
Invoke-Checked php @('--ini')
Invoke-Checked composer @('--version')
Invoke-Checked node @('--version')
Invoke-Checked npm @('--version')
Invoke-Checked psql @('--version')
Invoke-Checked git @('--version')
$extensions = @(& php -r 'echo implode(PHP_EOL, get_loaded_extensions());')
if ($LASTEXITCODE -ne 0) { throw 'PHP extension check failed.' }
$needed = @('ctype','curl','dom','fileinfo','filter','hash','mbstring','openssl','pcre','PDO','pdo_pgsql','session','tokenizer','xml')
$missingExt = @($needed | Where-Object { $extensions -notcontains $_ })
if ($missingExt.Count -gt 0) { throw "Missing PHP extensions: $($missingExt -join ', ')" }
Invoke-Checked pg_isready @('-h','127.0.0.1','-p','5432')
Write-Host 'Environment commands and PHP extensions checked. Database credentials and package compatibility still require verification.'
