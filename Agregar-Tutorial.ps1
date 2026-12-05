$ErrorActionPreference = 'Stop'

function Read-RequiredHttpsUrl([string]$Prompt) {
    while ($true) {
        $value = (Read-Host $Prompt).Trim()
        $uri = $null
        if ([Uri]::TryCreate($value, [UriKind]::Absolute, [ref]$uri) -and $uri.Scheme -eq 'https') {
            return $uri.AbsoluteUri
        }
        Write-Host 'Pega un enlace HTTPS válido.' -ForegroundColor Yellow
    }
}

function Read-OptionalHttpsUrl([string]$Prompt) {
    while ($true) {
        $value = (Read-Host $Prompt).Trim()
        if ([string]::IsNullOrWhiteSpace($value)) { return '' }
        $uri = $null
        if ([Uri]::TryCreate($value, [UriKind]::Absolute, [ref]$uri) -and $uri.Scheme -eq 'https') {
            return $uri.AbsoluteUri
        }
        Write-Host 'Pega un enlace HTTPS válido o déjalo vacío.' -ForegroundColor Yellow
    }
}

$catalogPath = Join-Path $PSScriptRoot 'tutorials.json'
if (-not (Test-Path -LiteralPath $catalogPath)) {
    throw "No encuentro tutorials.json en $PSScriptRoot"
}

$catalog = Get-Content -LiteralPath $catalogPath -Raw | ConvertFrom-Json
if (-not ($catalog.tutorials -is [array])) {
    $catalog.tutorials = @($catalog.tutorials)
}

Write-Host 'Agregar un tutorial a Infinity Launcher' -ForegroundColor Cyan
$title = (Read-Host 'Texto que aparecerá debajo del video').Trim()
if ([string]::IsNullOrWhiteSpace($title)) { throw 'El título no puede estar vacío.' }

$labels = @((Read-Host 'Etiquetas separadas por comas, por ejemplo PVZ GW, PVZ GW 2, BFN').Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ } | Select-Object -Unique)
if ($labels.Count -eq 0) { throw 'Escribe al menos una etiqueta.' }

$videoUrl = Read-RequiredHttpsUrl 'Enlace directo HTTPS del MP4'
$thumbnailUrl = Read-OptionalHttpsUrl 'Enlace HTTPS de miniatura (opcional)'
$previewUrl = Read-OptionalHttpsUrl 'Enlace HTTPS para vista previa en movimiento (opcional)'

$normalizedTitle = $title.Normalize([Text.NormalizationForm]::FormD)
$normalizedTitle = [regex]::Replace($normalizedTitle, '\p{Mn}', '')
$idBase = [regex]::Replace($normalizedTitle.ToLowerInvariant(), '[^a-z0-9]+', '-').Trim('-')
if ([string]::IsNullOrWhiteSpace($idBase)) { $idBase = 'tutorial' }
$id = $idBase
$suffix = 2
$existingIds = @($catalog.tutorials | ForEach-Object { $_.id })
while ($existingIds -contains $id) {
    $id = "$idBase-$suffix"
    $suffix++
}

$entry = [ordered]@{
    id = $id
    title = $title
    gameLabels = $labels
    videoUrl = $videoUrl
}
if ($thumbnailUrl) { $entry.thumbnailUrl = $thumbnailUrl }
if ($previewUrl) { $entry.previewUrl = $previewUrl }

$catalog.tutorials = @($catalog.tutorials) + @([pscustomobject]$entry)
$json = $catalog | ConvertTo-Json -Depth 10
[IO.File]::WriteAllText($catalogPath, $json + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))
Write-Host "Guardado en tutorials.json: $title" -ForegroundColor Green

$publish = (Read-Host '¿Publicar el catálogo ahora en GitHub? (s/n)').Trim().ToLowerInvariant()
if ($publish -notin @('s', 'si', 'sí')) {
    Write-Host 'Quedó guardado localmente. Puedes volver a ejecutar este archivo y publicar después.' -ForegroundColor Yellow
    exit 0
}

$branch = (& git -C $PSScriptRoot branch --show-current).Trim()
if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') {
    throw 'Cambia a la rama main antes de publicar el catálogo.'
}

& git -C $PSScriptRoot add -- tutorials.json
if ($LASTEXITCODE -ne 0) { throw 'No se pudo preparar tutorials.json para Git.' }
& git -C $PSScriptRoot commit --only -m 'Update tutorial catalog' -- tutorials.json
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear el commit del catálogo.' }
& git -C $PSScriptRoot push origin main
if ($LASTEXITCODE -ne 0) { throw 'No se pudo subir el catálogo. Revisa tu conexión y acceso a GitHub.' }

Write-Host '¡Publicado! Los usuarios lo verán al abrir Tutoriales.' -ForegroundColor Green
