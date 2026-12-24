$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot 'backend\AdminBootstrap.java'
$target = 'D:\app\srcvscode\ecommerce_be\auth-service\src\main\java\com\neora\auth\config\AdminBootstrap.java'
if (-not (Test-Path -LiteralPath $source)) { throw 'Missing staged bootstrap' }
if (Test-Path -LiteralPath $target) { throw 'AdminBootstrap already exists; inspect before installing' }
Copy-Item -LiteralPath $source -Destination $target
Write-Output 'Installed opt-in ADMIN bootstrap.'
