# RNDM desktop build — web bundle, single-file exe, bundled WebView2 runtime,
# Inno Setup installer.
#
#   powershell -ExecutionPolicy Bypass -File desktop\scripts\build.ps1
#
# Options:
#   -SkipWeb         reuse the existing web bundle (RNDM.Desktop\web.zip)
#   -SkipInstaller   stop after producing release\publish\RNDM.exe (no runtime/installer work)
#   -WebRepo <path>  point at the web app if it is not in .\web (or ..\RNDM_Hermes_Pack)
param(
    [string]$WebRepo,
    [switch]$SkipWeb,
    [switch]$SkipInstaller
)

$ErrorActionPreference = "Stop"
# $root is this desktop\ folder (scripts\ lives inside it); the repository root
# is one level up, where web\ (the interface) and website\ live.
$root = Split-Path $PSScriptRoot -Parent
$repoRoot = Split-Path $root -Parent
$project = Join-Path $root "RNDM.Desktop"
$zip = Join-Path $project "web.zip"
$publishDir = Join-Path $root "release\publish"
$iss = Join-Path $root "installer\RNDM.iss"

# --- bundled WebView2 Fixed Version runtime ----------------------------------
# Shipped in the installer so a target PC needs no separate WebView2 install.
# Pin a newer version by updating these four values (cab URL comes from the
# "Fixed Version" links on https://developer.microsoft.com/microsoft-edge/webview2/).
$wv2Version = "159.0.4402.72"
$wv2Cache   = Join-Path $root "vendor\webview2"
$wv2Cab     = Join-Path $wv2Cache "Microsoft.WebView2.FixedVersionRuntime.$wv2Version.x64.cab"
$wv2Shadow  = Join-Path $wv2Cache "Microsoft.WebView2.FixedVersionRuntime.$wv2Version.x64"
$wv2Runtime = Join-Path $wv2Cache "runtime"
$wv2Url     = "https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/79919857-ef64-47b5-8809-78bb08e2e537/Microsoft.WebView2.FixedVersionRuntime.$wv2Version.x64.cab"
$wv2Sha256  = "6B8A580170CDF6E49D984178564AB298D95069D57165627F623DA4B5A2D80192"

function Ensure-WebView2Runtime {
    if (Test-Path (Join-Path $wv2Runtime "msedgewebview2.exe")) { return }
    New-Item -ItemType Directory -Force -Path $wv2Cache | Out-Null
    if (-not (Test-Path $wv2Cab)) {
        Write-Host "==> Downloading WebView2 Fixed Version $wv2Version (~420 MB, cached in vendor\webview2)" -ForegroundColor Cyan
        & curl.exe -L --fail --retry 3 -o $wv2Cab $wv2Url
        if ($LASTEXITCODE -ne 0) { throw "WebView2 runtime download failed ($LASTEXITCODE)" }
    }
    $hash = (Get-FileHash -Algorithm SHA256 -Path $wv2Cab).Hash
    if ($hash -ne $wv2Sha256) { throw "WebView2 runtime cab hash mismatch: $hash" }

    Write-Host "==> Extracting WebView2 Fixed Version $wv2Version" -ForegroundColor Cyan
    if (Test-Path $wv2Shadow) { Remove-Item $wv2Shadow -Recurse -Force }
    $expand = Join-Path $env:WINDIR "System32\expand.exe"
    & $expand -R $wv2Cab -F:* $wv2Cache | Out-Null
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path (Join-Path $wv2Shadow "msedgewebview2.exe"))) {
        throw "WebView2 runtime extraction failed"
    }
    if (Test-Path $wv2Runtime) { Remove-Item $wv2Runtime -Recurse -Force }
    Move-Item $wv2Shadow $wv2Runtime
    $runtimeMb = [math]::Round((Get-ChildItem $wv2Runtime -Recurse -File | Measure-Object -Property Length -Sum).Sum / 1MB)
    Write-Host "    runtime ready: $runtimeMb MB"
}

function Find-Iscc {
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA "Programs\Inno Setup 6\ISCC.exe"),
        (Join-Path ${env:ProgramFiles(x86)} "Inno Setup 6\ISCC.exe"),
        (Join-Path $env:ProgramFiles "Inno Setup 6\ISCC.exe")
    )
    foreach ($c in $candidates) { if (Test-Path $c) { return $c } }
    $cmd = Get-Command ISCC.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    return $null
}

if (-not $WebRepo) {
    $inRepo = Join-Path $repoRoot "web"
    $sibling = Join-Path (Split-Path $repoRoot -Parent) "RNDM_Hermes_Pack"
    if (Test-Path (Join-Path $inRepo "package.json")) { $WebRepo = $inRepo }
    elseif (Test-Path (Join-Path $sibling "package.json")) { $WebRepo = $sibling }
    else { throw "Web app not found: expected web\ in the repo root or ..\RNDM_Hermes_Pack next to it." }
}

# 1. Build the web app and bundle it as web.zip -------------------------------
if (-not $SkipWeb) {
    $WebRepo = (Resolve-Path $WebRepo).Path
    Write-Host "==> Building web app in $WebRepo" -ForegroundColor Cyan
    Push-Location $WebRepo
    try {
        & npm run build
        if ($LASTEXITCODE -ne 0) { throw "npm run build failed ($LASTEXITCODE)" }
    } finally { Pop-Location }

    $dist = Join-Path $WebRepo "apps\web\dist"
    if (-not (Test-Path (Join-Path $dist "index.html"))) { throw "Web build output missing: $dist" }

    Write-Host "==> Bundling $dist -> web.zip" -ForegroundColor Cyan
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    if (Test-Path $zip) { Remove-Item $zip -Force }
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $dist, $zip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
    Write-Host ("    web.zip: {0:N0} bytes" -f (Get-Item $zip).Length)
}

# 2. Publish the native host as one self-contained exe -------------------------
Write-Host "==> Publishing RNDM.Desktop" -ForegroundColor Cyan
if (Test-Path $publishDir) { Remove-Item $publishDir -Recurse -Force }
& dotnet publish $project -c Release -r win-x64 --self-contained true -o $publishDir
if ($LASTEXITCODE -ne 0) { throw "dotnet publish failed ($LASTEXITCODE)" }

$exe = Join-Path $publishDir "RNDM.exe"
if (-not (Test-Path $exe)) { throw "Publish did not produce RNDM.exe" }
Write-Host ("    RNDM.exe: {0:N0} bytes" -f (Get-Item $exe).Length)

# 3. Bundle the runtime and compile the Inno Setup installer ------------------
if (-not $SkipInstaller) {
    Ensure-WebView2Runtime
    $iscc = Find-Iscc
    if (-not $iscc) { throw "ISCC.exe (Inno Setup 6) not found. Install Inno Setup 6 or pass -SkipInstaller." }
    Write-Host "==> Compiling installer with $iscc (compressing the runtime takes a while)" -ForegroundColor Cyan
    & $iscc $iss
    if ($LASTEXITCODE -ne 0) { throw "ISCC failed ($LASTEXITCODE)" }
    Get-ChildItem (Join-Path $root "release\RNDM-Setup-*.exe") |
        ForEach-Object { Write-Host ("    Installer: {0} ({1:N0} bytes)" -f $_.FullName, $_.Length) }
}

Write-Host "Done." -ForegroundColor Green
