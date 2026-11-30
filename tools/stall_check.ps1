# stall_check.ps1: is that long job working, or stalled? Answer with evidence, not silence (2026-09-26).
#
#   powershell -ExecutionPolicy Bypass -File tools\stall_check.ps1 -Match "polyasset|electron" [-Dir <folder the job writes to>]
#
# For every process whose command line matches -Match (and all its children), it measures
# CPU seconds burned over 5 s. With -Dir, it also reports the newest file written there and
# how long ago. The verdict is:
#   WORKING   the tree burned >= 0.5 CPU-s in 5 s, or wrote a file in the last 120 s
#   IDLE      the processes exist but burn nothing and write nothing (a stall, or a wait on I/O or the network)
#   GONE      no matching process (the job ended: go read its log; do NOT keep waiting on it)
# A quiet log is NOT a stall. A piped `| tail` shows nothing until the end. Measure instead.
param([Parameter(Mandatory=$true)][string]$Match, [string]$Dir = '')
$all = Get-CimInstance Win32_Process
$roots = $all | Where-Object { $_.CommandLine -and $_.CommandLine -match $Match -and $_.CommandLine -notmatch 'stall_check|shell-snapshots|__claudeCodeScript|until |await_marker' -and $_.Name -notmatch '^(bash|sh|conhost)\.exe$' }   # the job, not the agent shells that mention it
if (-not $roots) { 'STALL-CHECK GONE match="' + $Match + '"'; exit 0 }
$ids = New-Object System.Collections.Generic.HashSet[int]
$queue = New-Object System.Collections.Queue; foreach ($r in $roots) { $queue.Enqueue([int]$r.ProcessId) }
while ($queue.Count) { $p = $queue.Dequeue(); if ($ids.Add($p)) { foreach ($c in ($all | Where-Object { $_.ParentProcessId -eq $p })) { $queue.Enqueue([int]$c.ProcessId) } } }
function CpuSum { $s = 0.0; foreach ($i in $ids) { $pr = Get-Process -Id $i -ErrorAction SilentlyContinue; if ($pr) { $s += $pr.CPU } }; $s }
$a = CpuSum; Start-Sleep -Seconds 5; $b = CpuSum; $burn = [math]::Round($b - $a, 2)
$age = $null; $newest = ''
if ($Dir -and (Test-Path $Dir)) { $f = Get-ChildItem $Dir -Recurse -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1; if ($f) { $newest = $f.Name; $age = [math]::Round(((Get-Date) - $f.LastWriteTime).TotalSeconds) } }
$verdict = if ($burn -ge 0.5 -or ($age -ne $null -and $age -lt 120)) { 'WORKING' } else { 'IDLE' }
"STALL-CHECK $verdict procs=$($ids.Count) cpu5s=$burn newest=`"$newest`" age=${age}s"
foreach ($i in $ids) { $w = $all | Where-Object { $_.ProcessId -eq $i }; "  pid=$i $($w.Name) " + ($w.CommandLine.Substring(0, [Math]::Min(110, $w.CommandLine.Length))) }
