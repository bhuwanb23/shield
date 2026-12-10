# SHIELD — export every assets/src/*.svg to assets/images/*.png.
# Uses an installed Edge/Chrome binary in headless mode; no npm dependencies.
#
#   pwsh ./assets/generate.ps1          # 2x PNGs (recommended)
#   pwsh ./assets/generate.ps1 -Scale 1 # 1x PNGs
param([ValidateSet('1', '2')][string]$Scale = '2')

$ErrorActionPreference = 'Stop'
$srcDir = Join-Path $PSScriptRoot 'src'
$outDir = Join-Path $PSScriptRoot 'images'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$candidates = @(
  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
  'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'
)
$browser = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) {
  $browser = (Get-Command msedge, chrome, chromium -ErrorAction SilentlyContinue | Select-Object -First 1).Source
}
if (-not $browser) {
  throw 'No Edge/Chrome/Chromium binary found. Install a Chromium browser or use assets/generate.sh on a system that has one.'
}

$svgs = Get-ChildItem -Path $srcDir -Filter '*.svg' | Sort-Object Name
if ($svgs.Count -eq 0) { throw "No SVG sources found in $srcDir" }

foreach ($svg in $svgs) {
  $content = Get-Content -Raw -LiteralPath $svg.FullName
  $match = [regex]::Match($content, '<svg[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"')
  if (-not $match.Success) { throw "Cannot read width/height from $($svg.Name)" }
  $width = $match.Groups[1].Value
  $height = $match.Groups[2].Value

  $out = Join-Path $outDir ($svg.BaseName + '.png')
  $url = ([System.Uri]::new($svg.FullName)).AbsoluteUri
  # Chromium writes "N bytes written" to stderr, which PowerShell 5.1 turns
  # into a terminating error under $ErrorActionPreference = 'Stop'.
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'SilentlyContinue'
  & $browser --headless --disable-gpu --hide-scrollbars --no-first-run `
    --no-default-browser-check "--force-device-scale-factor=$Scale" `
    "--screenshot=$out" "--window-size=$width,$height" $url 2>$null | Out-Null
  $ErrorActionPreference = $previous
  Write-Host ("  {0,-26} {1}x{2} -> {3}" -f $svg.Name, $width, $height, (Split-Path $out -Leaf))
}
Write-Host "Exported $($svgs.Count) PNGs to $outDir"
