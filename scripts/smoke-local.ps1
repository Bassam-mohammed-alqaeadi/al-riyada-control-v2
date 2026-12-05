# Requires running API and frontend. Read-only.
$ErrorActionPreference = 'Stop'
$up = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/up' -UseBasicParsing -TimeoutSec 10
if ($up.StatusCode -ne 200) { throw 'Laravel /up failed.' }
$api = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/health' -TimeoutSec 10
if ($api.data.status -ne 'ok') { throw 'API liveness failed.' }
$db = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/ready' -TimeoutSec 10
if ($db.data.status -ne 'ready') { throw 'Database readiness failed.' }
$web = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 30
if ($web.StatusCode -ne 200 -or $web.Content -notmatch 'data-connected="true"') { throw 'Frontend/API integration failed.' }
Write-Host 'Laravel /up, API liveness, PostgreSQL readiness and frontend integration passed.'
