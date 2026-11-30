<#
  ubt_build.ps1 -- UnrealBuildTool compile of ue5/WordingWell (the module that includes c/ww_kernel.c).
  Memory-safe on this 32 GB host: UBA off, one action at a time (TOOLCHAIN_REGISTRY, UBT/UBA livelock).
  Success is the DLL actually rewritten after the run started AND "Result: Succeeded", not exit 0 alone.
  Writes ue5/BUILD_RECEIPT_L3.txt and docs/UBT_RECEIPT_<ver>.json only on that evidence.
#>
param([int]$Parallel = 1)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$project = Join-Path $root 'ue5\WordingWell.uproject'
$engine = 'C:\Program Files\Epic Games\UE_5.8'
$build = Join-Path $engine 'Engine\Build\BatchFiles\Build.bat'
if (-not (Test-Path $build)) { Write-Output 'UBT-FAIL engine not found'; exit 1 }
$log = Join-Path $root 'tools\_perf\ubt_build.log'
$dll = Join-Path $root 'ue5\Binaries\Win64\UnrealEditor-WordingWell.dll'
$started = Get-Date
$sw = [Diagnostics.Stopwatch]::StartNew()
& $build WordingWellEditor Win64 Development "-Project=$project" -WaitMutex -NoUBA "-MaxParallelActions=$Parallel" -NoHotReloadFromIDE 2>&1 | Tee-Object -FilePath $log | Out-Null
$exit = $LASTEXITCODE
$sw.Stop()
$text = Get-Content $log -Raw
$fresh = (Test-Path $dll) -and ((Get-Item $dll).LastWriteTime -gt $started)
if ($exit -ne 0 -or $text -notmatch 'Result: Succeeded' -or -not $fresh) {
  Write-Output ("UBT-FAIL exit={0} succeeded={1} fresh={2} log={3}" -f $exit, ($text -match 'Result: Succeeded'), $fresh, $log)
  exit 1
}
$version = (Select-String -Path (Join-Path $root 'live\version.js') -Pattern "VERSION = '([^']+)'").Matches[0].Groups[1].Value
$item = Get-Item $dll
$hash = (Get-FileHash $dll -Algorithm SHA256).Hash.ToLower()
@("L3", "module=WordingWell", "dll=$dll", "built=$($item.LastWriteTime.ToString('u'))", "engine=$engine", "config=Development", "platform=Win64", "kernel=c/ww_kernel.c (included in place)") | Set-Content (Join-Path $root 'ue5\BUILD_RECEIPT_L3.txt') -Encoding utf8
$receipt = [ordered]@{ version = $version; target = 'WordingWellEditor Win64 Development'; flags = "-NoUBA -MaxParallelActions=$Parallel"; seconds = [math]::Round($sw.Elapsed.TotalSeconds, 1); dll = 'ue5/Binaries/Win64/UnrealEditor-WordingWell.dll'; bytes = $item.Length; sha256 = $hash; built = $item.LastWriteTime.ToString('u'); kernel = 'c/ww_kernel.c included unchanged by ue5/Source/WordingWell/Private/WwKernel.cpp' }
$receipt | ConvertTo-Json | Set-Content (Join-Path $root ('docs\UBT_RECEIPT_' + $version.Replace('.', '_') + '.json')) -Encoding utf8
Write-Output ("UBT-OK {0}s {1} bytes" -f $receipt.seconds, $item.Length)
