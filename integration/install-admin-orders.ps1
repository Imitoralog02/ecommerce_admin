$ErrorActionPreference = 'Stop'
$backend = 'D:\app\srcvscode\ecommerce_be'
$source = Join-Path $PSScriptRoot 'backend\AdminOrderController.java'
$target = Join-Path $backend 'order-service\src\main\java\com\neora\order\controller\AdminOrderController.java'
$gateway = Join-Path $backend 'gateway-service\src\main\java\com\neora\gateway\filter\AuthHeaderFilter.java'

if (-not (Test-Path -LiteralPath $source)) { throw 'Missing staged controller' }
$content = Get-Content -LiteralPath $gateway -Raw
$old = 'if (matches(path, "/api/v1/orders") || matches(path, "/api/v1/promotions")) return order;'
$new = 'if (matches(path, "/api/v1/admin/orders") || matches(path, "/api/v1/orders") || matches(path, "/api/v1/promotions")) return order;'
if (-not $content.Contains($old)) { throw 'Gateway route has changed; inspect before installing' }
if (Test-Path -LiteralPath $target) { throw 'AdminOrderController already exists; inspect before installing' }

Copy-Item -LiteralPath $source -Destination $target
try {
    [System.IO.File]::WriteAllText($gateway, $content.Replace($old, $new), [System.Text.UTF8Encoding]::new($false))
} catch {
    Remove-Item -LiteralPath $target
    throw
}
Write-Output 'Installed admin order endpoint and gateway route.'
