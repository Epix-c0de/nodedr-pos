$content = Get-Content "app\(app)\pos\page.tsx" -Raw
$lines = $content -split "`r`n"
$braceCount = 0
for ($i = 1200; $i -lt $lines.Count; $i++) {
    $line = $lines[$i]
    $open = [regex]::Matches($line, '\{').Count
    $close = [regex]::Matches($line, '\}').Count
    $braceCount += $open - $close
    if ($braceCount -lt 0) { Write-Host "NEGATIVE at line $($i+1): $line" }
    Write-Host "Line $($i+1): braceCount=$braceCount"
}