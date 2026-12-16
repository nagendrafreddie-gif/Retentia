# OBS-0001: Super Admin recovery for non-technical use. Asks what went wrong, then runs
# recover-superadmin.mjs on this machine. Double-click Recover-Super-Admin.cmd to start it.
$ErrorActionPreference = "Stop"
$app = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

$node = $null
foreach ($c in @("C:\nodejs\node-v26.15.0-win-x64\node.exe", (Get-Command node -ErrorAction SilentlyContinue).Source)) {
  if ($c -and (Test-Path -LiteralPath $c)) { $node = $c; break }
}
if (-not $node) { Write-Host "Node.js was not found on this computer. Ask your IT contact to run this on the Retentia server."; Read-Host "Press Enter to close"; exit 1 }

Write-Host ""
Write-Host "  Retentia - get the Super Admin back in" -ForegroundColor Cyan
Write-Host "  ---------------------------------------"
Write-Host "  1  I typed the wrong password too many times and I'm locked out"
Write-Host "  2  I forgot my password"
Write-Host "  3  I lost my phone or the authenticator app (Google Authenticator)"
Write-Host "  4  Both: I forgot my password AND lost the authenticator"
Write-Host ""
$pick = Read-Host "  Type 1, 2, 3 or 4 and press Enter"
$mode = @{ "1" = "unlock"; "2" = "password"; "3" = "authenticator"; "4" = "all" }[$pick.Trim()]
if (-not $mode) { Write-Host "  Nothing changed: please run it again and type 1, 2, 3 or 4."; Read-Host "Press Enter to close"; exit 1 }

Set-Location -LiteralPath $app
& $node "scripts\recover-superadmin.mjs" $mode
Read-Host "Press Enter to close"
