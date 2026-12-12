<#
.SYNOPSIS
    Deploys one published HMS site to IIS with zero manual steps: app_offline, mirror copy, environment, health check.
.DESCRIPTION
    Called by the Azure DevOps deploy jobs on the target server, after FileTransform has written the
    environment values into appsettings.<Environment>.json. Keeps logs\ and any file named *.local.json on the server.
    If the health check fails, the previous version is restored from the backup folder and the script fails.
.EXAMPLE
    .\Deploy-HmsSite.ps1 -SiteName HMS-Patient -Source C:\agent\_work\1\patient -Environment Staging
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)] [string] $SiteName,
    [Parameter(Mandatory)] [string] $Source,
    [Parameter(Mandatory)] [ValidateSet('Staging', 'Production')] [string] $Environment,
    [string] $HealthUrl,
    [int] $HealthTimeoutSeconds = 90
)

$ErrorActionPreference = 'Stop'
Import-Module WebAdministration
$target = (Get-Item "IIS:\Sites\$SiteName").PhysicalPath
$backup = "$target.previous"

function Copy-Site([string] $from, [string] $to) {
    robocopy $from $to /MIR /XD logs /XF app_offline.htm *.local.json /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE) copying $from to $to" }
}

function Set-AspNetEnvironment([string] $webConfig) {
    if (-not (Test-Path $webConfig)) { return }   # the SPA has no ASP.NET Core module
    [xml] $xml = Get-Content $webConfig
    $node = $xml.SelectSingleNode("//aspNetCore/environmentVariables/environmentVariable[@name='ASPNETCORE_ENVIRONMENT']")
    if ($node) { $node.SetAttribute('value', $Environment); $xml.Save($webConfig) }
}

function Test-Health {
    if (-not $HealthUrl) { return $true }
    $deadline = (Get-Date).AddSeconds($HealthTimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $r = Invoke-WebRequest -Uri $HealthUrl -UseBasicParsing -TimeoutSec 10
            if ($r.StatusCode -eq 200) { return $true }
        } catch { Start-Sleep -Seconds 5 }
    }
    return $false
}

Set-AspNetEnvironment (Join-Path $Source 'web.config')

Write-Host "Backing up $target"
Copy-Site $target $backup

Write-Host "Taking $SiteName offline"
Set-Content -Path (Join-Path $target 'app_offline.htm') -Value '<h1>Updating. Back in a moment.</h1>'
Start-Sleep -Seconds 3
Copy-Site $Source $target
Remove-Item (Join-Path $target 'app_offline.htm') -Force

if (Test-Health) {
    Write-Host "$SiteName is healthy on $Environment"
    exit 0
}

Write-Warning "$SiteName failed its health check; restoring the previous version"
Set-Content -Path (Join-Path $target 'app_offline.htm') -Value 'Rolling back'
Copy-Site $backup $target
Remove-Item (Join-Path $target 'app_offline.htm') -Force
throw "$SiteName deployment rolled back: $HealthUrl did not return 200 within $HealthTimeoutSeconds s"
