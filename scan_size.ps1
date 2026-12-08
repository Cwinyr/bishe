param([string]$Root, [string]$OutFile)

$o = & robocopy $Root $Root /L /E /NP /NJH /BYTES /XJ 2>&1
$bytes = 0L
foreach ($line in $o) {
    if ($line -match '^\s*Bytes\s*:\s*([0-9][0-9,]*\.?[0-9]*)\s+') {
        $bytes = [int64](($matches[1]) -replace ',', '')
        break
    }
}
("{0:N2}`t{1}" -f ($bytes / 1GB), $Root) | Set-Content -Path $OutFile
Write-Output ("{0:N2}`t{1}" -f ($bytes / 1GB), $Root)