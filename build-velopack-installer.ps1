param(
    [ValidateSet('Debug','Release')]
    [string]$Configuration = 'Release'
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$stageDir = Join-Path $root 'obj\InfinityVelopackPublish'
$distributionDir = Join-Path $root 'build-infinity-serverlist-fix'
$releaseDir = Join-Path $distributionDir 'Velopack'
$vpkDir = Join-Path $root 'tools\velopack-cli'
$vpk = Join-Path $vpkDir 'vpk.exe'

if (Test-Path -LiteralPath $stageDir) {
    $objRoot = (Resolve-Path -LiteralPath (Join-Path $root 'obj')).Path.TrimEnd('\') + '\'
    $resolvedStage = (Resolve-Path -LiteralPath $stageDir).Path
    if (-not $resolvedStage.StartsWith($objRoot, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to clear staging directory outside obj: $resolvedStage"
    }
    Remove-Item -LiteralPath $resolvedStage -Recurse -Force
}
New-Item -ItemType Directory -Path $stageDir -Force | Out-Null
New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null

if (Test-Path -LiteralPath $releaseDir) {
    $distributionRoot = (Resolve-Path -LiteralPath $distributionDir).Path.TrimEnd('\') + '\'
    $resolvedRelease = (Resolve-Path -LiteralPath $releaseDir).Path
    if (-not $resolvedRelease.StartsWith($distributionRoot, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to clear release directory outside the distribution folder: $resolvedRelease"
    }
    Remove-Item -LiteralPath $resolvedRelease -Recurse -Force
    New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null
}

Write-Host 'Publishing Infinity Launcher for Velopack...' -ForegroundColor Cyan
& dotnet publish (Join-Path $root 'InfinityLauncher.csproj') `
    -c $Configuration -f net8.0-windows -r win-x64 --self-contained true `
    -o $stageDir /p:LangVersion=latest --nologo -v minimal
if ($LASTEXITCODE -ne 0) { throw "dotnet publish failed with exit code $LASTEXITCODE" }

foreach ($name in @('courgette.exe', 'GW2.patch', 'BFN.Patch')) {
    $source = Join-Path $root $name
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination (Join-Path $stageDir $name) -Force
    }
}

# Keep the already-prepared game server DLLs, including the launcher's log-string patch.
$existingBuild = Join-Path $root 'build-infinity-serverlist-fix'
foreach ($name in @('Infinity_GW1.dll', 'Infinity_GW2.dll', 'Infinity_BFN.dll')) {
    $prepared = Join-Path $existingBuild $name
    if (Test-Path -LiteralPath $prepared) {
        Copy-Item -LiteralPath $prepared -Destination (Join-Path $stageDir $name) -Force
    }
    if (-not (Test-Path -LiteralPath (Join-Path $stageDir $name))) {
        throw "Publish output is missing required server component: $name"
    }
}

$serverData = Join-Path $existingBuild 'ServerData'
if (Test-Path -LiteralPath $serverData) {
    Copy-Item -LiteralPath $serverData -Destination (Join-Path $stageDir 'ServerData') -Recurse -Force
}

$mainExe = Join-Path $stageDir 'Infinity Launcher.exe'
if (-not (Test-Path -LiteralPath $mainExe)) { throw "Publish output is missing: $mainExe" }

if (-not (Test-Path -LiteralPath $vpk)) {
    Write-Host 'Installing the pinned Velopack CLI locally...' -ForegroundColor Cyan
    & dotnet tool install vpk --tool-path $vpkDir --version 1.2.0
    if ($LASTEXITCODE -ne 0) { throw "Unable to install Velopack CLI (exit code $LASTEXITCODE)" }
}

$version = '1.0.0'
$assemblyInfo = Join-Path $root 'Properties\AssemblyInfo.cs'
if (Test-Path -LiteralPath $assemblyInfo) {
    $match = Select-String -LiteralPath $assemblyInfo -Pattern 'AssemblyVersion\("([0-9.]+)"\)'
    if ($match -and $match.Matches.Count -gt 0) {
        $version = ([Version]$match.Matches[0].Groups[1].Value).ToString(3)
    }
}

Write-Host "Packaging Infinity Launcher $version..." -ForegroundColor Cyan
& $vpk pack `
    --packId InfinityLauncher `
    --packVersion $version `
    --packDir $stageDir `
    --mainExe 'Infinity Launcher.exe' `
    --packAuthors Infinity `
    --packTitle 'Infinity Launcher' `
    --icon (Join-Path $root 'assets\infinityicons\ico\Infinity.ico') `
    --outputDir $releaseDir `
    --noInst true `
    --noPortable true
if ($LASTEXITCODE -ne 0) { throw "Velopack packaging failed with exit code $LASTEXITCODE" }

# Keep the runnable copy in the distribution folder in sync with the staged build.
Copy-Item -Path (Join-Path $stageDir '*') -Destination $distributionDir -Recurse -Force

$updatePackage = Join-Path $releaseDir "InfinityLauncher-$version-full.nupkg"
$releaseFeed = Join-Path $releaseDir 'releases.win.json'
if (-not (Test-Path -LiteralPath $updatePackage)) { throw "Velopack did not create the update package: $updatePackage" }
if (-not (Test-Path -LiteralPath $releaseFeed)) { throw "Velopack did not create the update feed: $releaseFeed" }
Write-Host "`nInfinity Launcher update package ready: $updatePackage" -ForegroundColor Green
Write-Host "Update feed ready: $releaseFeed" -ForegroundColor Green
