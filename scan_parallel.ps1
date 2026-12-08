$resBase = 'c:\Users\Administrator\Desktop\bishe\result_'
$targets = Get-Content 'c:\Users\Administrator\Desktop\bishe\dirs_to_scan.txt'

$procs = @()
foreach ($p in $targets) {
    $p = $p.Trim()
    if (-not (Test-Path $p)) { continue }
    $tag = $p.Replace('C:\','').Replace('\','_').Replace('(','').Replace(')','').Replace(' ','_')
    $resFile = "$resBase$tag.txt"
    Remove-Item $resFile -ErrorAction SilentlyContinue
    $proc = Start-Process -FilePath 'powershell.exe' -ArgumentList @('-ExecutionPolicy','Bypass','-File','c:\Users\Administrator\Desktop\bishe\scan_size.ps1','-Root',('"'+$p+'"'),'-OutFile',('"'+$resFile+'"')) -WindowStyle Hidden -PassThru -RedirectStandardError "$resBase$tag.err"
    $procs += $proc
}
foreach ($proc in $procs) { $proc.WaitForExit() }
Write-Output 'ALL_DONE'