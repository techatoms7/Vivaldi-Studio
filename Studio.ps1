# Vivaldi Studio Windhawk Edition. Run from an extracted copy, with Vivaldi closed.
[CmdletBinding()]
param([string]$Application,[switch]$Uninstall,[switch]$Launch,[switch]$Check)
if ($Uninstall -and $Launch) { throw 'Choose either -Launch or -Uninstall.' }
$ErrorActionPreference = 'Stop'
$running = Get-Process -Name vivaldi -ErrorAction SilentlyContinue
if ($Check -and ($Launch -or $Uninstall)) {throw 'Run -Check separately.'}
if ($Check -and !$Application -and $running) {
    $paths = @($running | ForEach-Object { if ($_.Path) {Split-Path -Parent $_.Path} } | Sort-Object -Unique)
    if ($paths.Count -eq 1) { $Application = $paths[0] }
}
if (!$Check -and $running) {
    throw 'Exit Vivaldi completely, including background windows, then try again.'
}
if (!$Application) {
    $found = @(@("$env:LOCALAPPDATA\Vivaldi\Application","$env:ProgramFiles\Vivaldi\Application") |
        Where-Object {Test-Path -LiteralPath (Join-Path $_ 'vivaldi.exe')})
    if ($found.Count -ne 1) { throw 'Supply -Application with the full path to the Vivaldi Application folder.' }
    $Application = $found[0]
}
$exe = Get-Item -LiteralPath (Join-Path $Application 'vivaldi.exe')
$version = [regex]::Match($exe.VersionInfo.ProductVersion,'\d+\.\d+\.\d+\.\d+').Value
if (!$version) { throw 'Cannot identify the installed version. No files changed.' }
$dir = Join-Path $Application "$version\resources\vivaldi"
$html = Join-Path $dir 'window.html'
$file = Join-Path $dir 'vivaldi-studio.js'
$tag = '<script src="vivaldi-studio.js"></script>'
$utf = [Text.UTF8Encoding]::new($false,$true)
$page = [IO.File]::ReadAllText($html,$utf)
if ($Check) {
    $source = Join-Path $PSScriptRoot 'vivaldi-studio.js'
    $present = Test-Path -LiteralPath $file
    $matchesZip = $present -and (Test-Path -LiteralPath $source) -and ((Get-FileHash -LiteralPath $file).Hash -eq (Get-FileHash -LiteralPath $source).Hash)
    $tags = [regex]::Matches($page,[regex]::Escape($tag)).Count
    Write-Host "Vivaldi $version at $Application"
    Write-Host "Studio script present: $present | Matches download: $matchesZip | Script tags: $tags"
    if ($tags -ne 1 -or !$matchesZip) { Write-Warning 'Close Vivaldi and rerun Studio.ps1 -Launch for this installation.' }
    else { Write-Host 'Files match. This check cannot confirm browser execution.' }
    return
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$marker = '// Vivaldi Studio '
if (!$Uninstall) {
    $prefs = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Vivaldi Studio'
    $null = [IO.Directory]::CreateDirectory($prefs)
    $prefFile = Join-Path $prefs 'backdrop.txt'
    if (!(Test-Path -LiteralPath $prefFile)) {
        $stream = [IO.File]::Open($prefFile,[IO.FileMode]::CreateNew)
        try {
            $bytes = $utf.GetBytes('VS1:1:0')
            $stream.Write($bytes,0,$bytes.Length)
        } finally { $stream.Dispose() }
    }
    Write-Host "Studio backdrop preferences: $prefFile"
}
if ((Test-Path -LiteralPath $file) -and !([IO.File]::ReadAllText($file,$utf).StartsWith($marker))) {
    throw 'A different file already uses this name. No changes made.'
}
if ($Uninstall) {
    $new = $page.Replace($tag,'')
} else {
    $source = Join-Path $PSScriptRoot 'vivaldi-studio.js'
    if (![IO.File]::ReadAllText($source,$utf).StartsWith($marker)) {throw 'Unexpected script.'}
    $new = $page
    if (!$page.Contains($tag)) {
        if ($page.Contains('vivaldi-studio.js') -or ([regex]::Matches($page,'</body>')).Count -ne 1) {
            throw 'Unrecognized window.html. No changes made.'
        }
        $new = $page.Replace('</body>',"$tag</body>")
    }
}
$existing = Test-Path -LiteralPath $file
$copy = !$Uninstall -and (!$existing -or (Get-FileHash -LiteralPath $file).Hash -ne (Get-FileHash -LiteralPath $source).Hash)
if ($existing -and ($copy -or $Uninstall)) { Copy-Item -LiteralPath $file -Destination "$file.$stamp.bak" }
if ($copy) { Copy-Item -LiteralPath $source -Destination $file -Force }
if ($page -cne $new) {
    $temp = "$html.studio-$stamp.tmp"
    [IO.File]::WriteAllText($temp,$new,$utf)
    [IO.File]::Replace($temp,$html,"$html.studio-$stamp.original")
}
if ($Uninstall -and (Test-Path -LiteralPath $file)) { Remove-Item -LiteralPath $file }
Write-Host "Completed for Vivaldi $version."
if ($Launch) { Start-Process -FilePath $exe.FullName }
