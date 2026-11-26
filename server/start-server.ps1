[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$Port = 8080
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
Set-Location -LiteralPath $root

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    throw 'Node.js tidak ditemukan. Install Node.js atau tambahkan node.exe ke PATH.'
}

try {
    $ruleName = "SENTRIN LAN Server $Port"
    $existingRule = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
    if (-not $existingRule) {
        New-NetFirewallRule `
            -DisplayName $ruleName `
            -Direction Inbound `
            -Protocol TCP `
            -LocalPort $Port `
            -Action Allow `
            -Profile Private,Domain | Out-Null
    }
} catch {
    Write-Warning "Firewall tidak dapat diperbarui: $($_.Exception.Message)"
}

$lanAddresses = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
        $_.IPAddress -notlike '127.*' -and
        $_.IPAddress -notlike '169.254.*'
    } |
    Sort-Object InterfaceMetric |
    Select-Object -ExpandProperty IPAddress

Write-Host ''
Write-Host 'SENTRIN - Live Server' -ForegroundColor Cyan
Write-Host "Direktori : $root"
Write-Host "Local    : http://localhost:$Port/sistem_monitor.html"
foreach ($address in $lanAddresses) {
    Write-Host "LAN      : http://${address}:${Port}/sistem_monitor.html" -ForegroundColor Green
}
Write-Host ''
Write-Host 'Tekan Ctrl+C untuk menghentikan server.' -ForegroundColor Yellow
Write-Host ''

& $node.Source $root\server.js $Port
