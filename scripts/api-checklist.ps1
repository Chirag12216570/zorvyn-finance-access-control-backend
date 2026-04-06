$ErrorActionPreference = 'Stop'
$results = @()

function Add-Result($name, $ok, $detail) {
  $script:results += [pscustomobject]@{ Check = $name; Pass = $ok; Detail = $detail }
}

try {
  $health = Invoke-RestMethod -Method Get -Uri 'http://localhost:4000/api/health'
  Add-Result 'Health endpoint' ($health.status -eq 'ok') ("status=" + $health.status)
} catch {
  Add-Result 'Health endpoint' $false $_.Exception.Message
}

$adminToken = ''
try {
  $adminLogin = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/auth/login' -ContentType 'application/json' -Body '{"email":"admin@zorvyn.local","password":"Admin@12345"}'
  $adminToken = $adminLogin.token
  Add-Result 'Admin login' (-not [string]::IsNullOrWhiteSpace($adminToken)) 'token issued'
} catch {
  Add-Result 'Admin login' $false $_.Exception.Message
}

$adminHeaders = @{ Authorization = "Bearer $adminToken" }

try {
  $me = Invoke-RestMethod -Method Get -Uri 'http://localhost:4000/api/auth/me' -Headers $adminHeaders
  Add-Result 'Auth me endpoint' ($me.email -eq 'admin@zorvyn.local') ("email=" + $me.email)
} catch {
  Add-Result 'Auth me endpoint' $false $_.Exception.Message
}

$viewerEmail = "viewer_check_" + [guid]::NewGuid().ToString('N').Substring(0, 8) + "@test.local"
$analystEmail = "analyst_check_" + [guid]::NewGuid().ToString('N').Substring(0, 8) + "@test.local"

try {
  $viewer = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/users' -Headers $adminHeaders -ContentType 'application/json' -Body (@{ name = 'Checklist Viewer'; email = $viewerEmail; password = 'Password@123'; role = 'VIEWER'; status = 'ACTIVE' } | ConvertTo-Json)
  Add-Result 'Admin creates viewer user' ($viewer.email -eq $viewerEmail) ("id=" + $viewer.id)
} catch {
  Add-Result 'Admin creates viewer user' $false $_.Exception.Message
}

try {
  $analyst = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/users' -Headers $adminHeaders -ContentType 'application/json' -Body (@{ name = 'Checklist Analyst'; email = $analystEmail; password = 'Password@123'; role = 'ANALYST'; status = 'ACTIVE' } | ConvertTo-Json)
  Add-Result 'Admin creates analyst user' ($analyst.email -eq $analystEmail) ("id=" + $analyst.id)
} catch {
  Add-Result 'Admin creates analyst user' $false $_.Exception.Message
}

try {
  $userList = Invoke-RestMethod -Method Get -Uri ('http://localhost:4000/api/users?page=1&pageSize=10&search=' + $viewerEmail) -Headers $adminHeaders
  Add-Result 'User list with search and pagination' ($userList.items.Count -ge 1) ("count=" + $userList.items.Count)
} catch {
  Add-Result 'User list with search and pagination' $false $_.Exception.Message
}

$viewerToken = ''
$analystToken = ''

try {
  $viewerLogin = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/auth/login' -ContentType 'application/json' -Body (@{ email = $viewerEmail; password = 'Password@123' } | ConvertTo-Json)
  $viewerToken = $viewerLogin.token
  Add-Result 'Viewer login' (-not [string]::IsNullOrWhiteSpace($viewerToken)) 'token issued'
} catch {
  Add-Result 'Viewer login' $false $_.Exception.Message
}

try {
  $analystLogin = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/auth/login' -ContentType 'application/json' -Body (@{ email = $analystEmail; password = 'Password@123' } | ConvertTo-Json)
  $analystToken = $analystLogin.token
  Add-Result 'Analyst login' (-not [string]::IsNullOrWhiteSpace($analystToken)) 'token issued'
} catch {
  Add-Result 'Analyst login' $false $_.Exception.Message
}

$viewerHeaders = @{ Authorization = "Bearer $viewerToken" }
$analystHeaders = @{ Authorization = "Bearer $analystToken" }

$recordId = ''
$hardDeleteId = ''

try {
  $created = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/records' -Headers $adminHeaders -ContentType 'application/json' -Body '{"amount":2450.75,"type":"INCOME","category":"Consulting","date":"2026-04-02T00:00:00.000Z","notes":"checklist-soft-delete"}'
  $recordId = $created.id
  Add-Result 'Admin creates financial record' (-not [string]::IsNullOrWhiteSpace($recordId)) ("id=" + $recordId)
} catch {
  Add-Result 'Admin creates financial record' $false $_.Exception.Message
}

try {
  $created2 = Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/records' -Headers $adminHeaders -ContentType 'application/json' -Body '{"amount":300.25,"type":"EXPENSE","category":"Tools","date":"2026-04-01T00:00:00.000Z","notes":"checklist-hard-delete"}'
  $hardDeleteId = $created2.id
  Add-Result 'Admin creates second record' (-not [string]::IsNullOrWhiteSpace($hardDeleteId)) ("id=" + $hardDeleteId)
} catch {
  Add-Result 'Admin creates second record' $false $_.Exception.Message
}

try {
  $viewerCreateStatus = 0
  try {
    Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/records' -Headers $viewerHeaders -ContentType 'application/json' -Body '{"amount":1,"type":"EXPENSE","category":"Denied","date":"2026-04-02T00:00:00.000Z"}' | Out-Null
    $viewerCreateStatus = 201
  } catch {
    if ($_.Exception.Response) {
      $viewerCreateStatus = [int]$_.Exception.Response.StatusCode
    }
  }
  Add-Result 'Viewer blocked from record create' ($viewerCreateStatus -eq 403) ("status=" + $viewerCreateStatus)
} catch {
  Add-Result 'Viewer blocked from record create' $false $_.Exception.Message
}

try {
  $analystList = Invoke-RestMethod -Method Get -Uri 'http://localhost:4000/api/records?page=1&pageSize=20&category=Consulting' -Headers $analystHeaders
  Add-Result 'Analyst can read records' ($analystList.items.Count -ge 1) ("count=" + $analystList.items.Count)
} catch {
  Add-Result 'Analyst can read records' $false $_.Exception.Message
}

try {
  $updated = Invoke-RestMethod -Method Patch -Uri ("http://localhost:4000/api/records/" + $recordId) -Headers $adminHeaders -ContentType 'application/json' -Body '{"notes":"checklist-soft-delete-updated","amount":2550.75}'
  Add-Result 'Admin updates record' ($updated.notes -eq 'checklist-soft-delete-updated') ("amount=" + $updated.amount)
} catch {
  Add-Result 'Admin updates record' $false $_.Exception.Message
}

try {
  $softDelete = Invoke-RestMethod -Method Delete -Uri ("http://localhost:4000/api/records/" + $recordId) -Headers $adminHeaders
  Add-Result 'Admin soft deletes record' ($softDelete.message -match 'soft-deleted') $softDelete.message
} catch {
  Add-Result 'Admin soft deletes record' $false $_.Exception.Message
}

try {
  $hardDelete = Invoke-RestMethod -Method Delete -Uri ("http://localhost:4000/api/records/" + $hardDeleteId + "?hardDelete=true") -Headers $adminHeaders
  Add-Result 'Admin hard deletes record' ($hardDelete.message -match 'permanently') $hardDelete.message
} catch {
  Add-Result 'Admin hard deletes record' $false $_.Exception.Message
}

try {
  $summary = Invoke-RestMethod -Method Get -Uri 'http://localhost:4000/api/dashboard/summary?groupBy=monthly&recentLimit=10' -Headers $analystHeaders
  $ok = ($null -ne $summary.totals) -and ($null -ne $summary.categoryTotals) -and ($null -ne $summary.trends) -and ($null -ne $summary.recentActivity)
  Add-Result 'Dashboard summary endpoint' $ok ("net=" + $summary.totals.netBalance)
} catch {
  Add-Result 'Dashboard summary endpoint' $false $_.Exception.Message
}

try {
  $badReqStatus = 0
  try {
    Invoke-RestMethod -Method Post -Uri 'http://localhost:4000/api/records' -Headers $adminHeaders -ContentType 'application/json' -Body '{"amount":"invalid","type":"INCOME","category":"Bad","date":"2026-04-02T00:00:00.000Z"}' | Out-Null
    $badReqStatus = 201
  } catch {
    if ($_.Exception.Response) {
      $badReqStatus = [int]$_.Exception.Response.StatusCode
    }
  }
  Add-Result 'Validation rejects bad payload' ($badReqStatus -eq 400) ("status=" + $badReqStatus)
} catch {
  Add-Result 'Validation rejects bad payload' $false $_.Exception.Message
}

foreach ($r in $results) {
  $prefix = if ($r.Pass) { 'PASS' } else { 'FAIL' }
  Write-Output ("$prefix | " + $r.Check + " | " + $r.Detail)
}

$failed = ($results | Where-Object { -not $_.Pass }).Count
Write-Output ("TOTAL_CHECKS=" + $results.Count)
Write-Output ("TOTAL_FAILED=" + $failed)

if ($failed -gt 0) {
  exit 1
}

exit 0
