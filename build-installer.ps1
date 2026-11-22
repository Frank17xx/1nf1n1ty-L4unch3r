param(
    [ValidateSet('Debug','Release')]
    [string]$Configuration = 'Release'
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$publishDir = Join-Path $root 'obj\InfinityInstallerPublish'
$distributionDir = Join-Path $root 'build-infinity-serverlist-fix'
$installerScript = Join-Path $root 'Infinity-Launcher-Setup.iss'

function Find-InnoCompiler {
    $command = Get-Command 'ISCC.exe' -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }

    $candidates = @(
        (Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 6\ISCC.exe'),
        (Join-Path $env:ProgramFiles 'Inno Setup 6\ISCC.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe')
    )
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) { return $candidate }
    }
    throw 'Inno Setup 6 was not found. Install it from https://jrsoftware.org/isinfo.php and run this script again.'
}

Write-Host "Publishing Infinity Launcher ($Configuration, win-x64)..." -ForegroundColor Cyan
if (Test-Path -LiteralPath $publishDir) {
    $resolvedPublish = (Resolve-Path -LiteralPath $publishDir).Path
    $resolvedObj = (Resolve-Path -LiteralPath (Join-Path $root 'obj')).Path
    if (-not $resolvedPublish.StartsWith($resolvedObj, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Refusing to clear staging directory outside obj: $resolvedPublish"
    }
    Remove-Item -LiteralPath $resolvedPublish -Recurse -Force
}
New-Item -ItemType Directory -Path $publishDir -Force | Out-Null
New-Item -ItemType Directory -Path $distributionDir -Force | Out-Null

& dotnet publish (Join-Path $root 'InfinityLauncher.csproj') `
    -c $Configuration -f net8.0-windows -r win-x64 --self-contained true `
    -o $publishDir /p:LangVersion=latest --nologo -v minimal
if ($LASTEXITCODE -ne 0) { throw "dotnet publish failed with exit code $LASTEXITCODE" }

foreach ($name in @('courgette.exe', 'GW2.patch', 'BFN.Patch')) {
    $source = Join-Path $root $name
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination (Join-Path $publishDir $name) -Force
    }
}

$iconSource = Join-Path $root 'assets\infinityicons\ico\Infinity.ico'
if (Test-Path -LiteralPath $iconSource) {
    Copy-Item -LiteralPath $iconSource -Destination (Join-Path $publishDir 'Infinity.ico') -Force
}

$mainExe = Join-Path $publishDir 'Infinity Launcher.exe'
if (-not (Test-Path -LiteralPath $mainExe)) { throw "Publish output is missing: $mainExe" }
foreach ($name in @('Infinity_GW1.dll', 'Infinity_GW2.dll', 'Infinity_BFN.dll')) {
    if (-not (Test-Path -LiteralPath (Join-Path $publishDir $name))) {
        throw "Publish output is missing required game server component: $name"
    }
}

$version = '1.0.0'
$assemblyInfo = Join-Path $root 'Properties\AssemblyInfo.cs'
if (Test-Path -LiteralPath $assemblyInfo) {
    $match = Select-String -LiteralPath $assemblyInfo -Pattern 'AssemblyVersion\("([0-9.]+)"\)'
    if ($match -and $match.Matches.Count -gt 0) { $version = ([Version]$match.Matches[0].Groups[1].Value).ToString(3) }
}

$compiler = Find-InnoCompiler
Write-Host 'Building the Windows setup installer...' -ForegroundColor Cyan
& $compiler "/DSourceDir=$publishDir" "/DMyAppVersion=$version" $installerScript
if ($LASTEXITCODE -ne 0) { throw "Inno Setup failed with exit code $LASTEXITCODE" }

$installerPath = Join-Path $distributionDir 'Infinity-Launcher-Setup.exe'
if (-not (Test-Path -LiteralPath $installerPath)) { throw "Installer output was not created: $installerPath" }
Write-Host "`nInstaller ready: $installerPath" -ForegroundColor Green
Write-Host ('Size: {0:N1} MB' -f ((Get-Item -LiteralPath $installerPath).Length / 1MB))
