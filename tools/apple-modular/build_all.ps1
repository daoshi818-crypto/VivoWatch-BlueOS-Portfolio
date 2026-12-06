# One-click build script for both vivo WATCH GT Apple-style watchfaces
# Usage (PowerShell): .\tools\build_all.ps1

$ErrorActionPreference = "Stop"
$suiteRoot = Split-Path -Parent $PSScriptRoot
$cli = "D:\BlueOSStudio\_\resources\app\extensions\blueos-debugger\node_modules\blueos-pack\bin\index.js"
if (-not (Test-Path $cli)) {
    throw "BlueOS Studio blueos-pack CLI not found at: $cli"
}

$releasesDir = Join-Path $suiteRoot "releases"
New-Item -ItemType Directory -Force -Path $releasesDir | Out-Null

$projects = @(
    @{ Dir = "watchface-siri-modular";  Prefix = "Siri_Modular_Diet_712609099"; Pkg = "com.vivo.wf.watch712609099" },
    @{ Dir = "watchface-modular-ultra"; Prefix = "Modular_Ultra_712609100";     Pkg = "com.vivo.wf.watch712609100" },
    @{ Dir = "watchface-ultra-tall";    Prefix = "Ultra_Tall_Orange_712609101";   Pkg = "com.vivo.wf.watch712609101" },
    @{ Dir = "watchface-apple-studio";  Prefix = "Apple_Modular_Studio_712609200"; Pkg = "com.vivo.wf.watch712609200" }
)

foreach ($p in $projects) {
    $projPath = Join-Path $suiteRoot $p.Dir
    $manifest = Get-Content (Join-Path $projPath "src\manifest.json") -Raw | ConvertFrom-Json
    $ver = $manifest.versionName

    Write-Host "`n=== Building $($p.Dir) v$ver ===" -ForegroundColor Cyan
    Push-Location $projPath
    try {
        node $cli build   --device-type watch-square --force --copy-preview-image
        if ($LASTEXITCODE -ne 0) { throw "Debug build failed for $($p.Dir)" }
        node $cli release --device-type watch-square --force --copy-preview-image
        if ($LASTEXITCODE -ne 0) { throw "Release build failed for $($p.Dir)" }
    } finally {
        Pop-Location
    }

    $dbgSrc = Join-Path $projPath "dist\watch-square\debug\$($p.Pkg).debug.$ver.rpk"
    $relSrc = Join-Path $projPath "dist\watch-square\release\$($p.Pkg).release.$ver.rpk"
    Copy-Item $dbgSrc (Join-Path $releasesDir "$($p.Prefix)_v${ver}_RPKDebug.rpk") -Force
    Copy-Item $relSrc (Join-Path $releasesDir "$($p.Prefix)_v${ver}_Release.rpk")  -Force
}

Write-Host "`n=== Latest RPKs in $releasesDir ===" -ForegroundColor Green
Get-ChildItem $releasesDir\*.rpk | Sort-Object LastWriteTime -Descending | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
