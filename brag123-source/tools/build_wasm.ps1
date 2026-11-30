# Compile every extra language that is installed.
# A missing compiler skips that module. The JS twin still plays.
#   powershell -ExecutionPolicy Bypass -File tools/build_wasm.ps1
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root 'live\polyitch'
$tc   = 'D:\toolchains'
$env:ZIG_GLOBAL_CACHE_DIR = Join-Path $root 'tools\_stage\zig-cache'
New-Item -ItemType Directory -Force $env:ZIG_GLOBAL_CACHE_DIR | Out-Null
function Ensure($d) { if (-not (Test-Path $d)) { New-Item -ItemType Directory -Force -Path $d | Out-Null } }
function Size($p) { if (Test-Path $p) { '{0:N1} KB' -f ((Get-Item $p).Length / 1KB) } else { 'missing' } }
function Note($lang, $ok, $detail) { $m = if ($ok) { 'BUILT ' } else { 'skip  ' }; Write-Host ("  {0} {1,-12} {2}" -f $m, $lang, $detail) }

Write-Host 'POLYITCH BUILD -- Wording Well'
Write-Host ('=' * 64)

$detailClang = 'C:\Program Files\LLVM\bin\clang.exe'
if (Test-Path $detailClang) {
  $detailOut = Join-Path $out 'pkg-clang\detail_kernel.wasm'
  Ensure (Split-Path $detailOut)
  & $detailClang '--target=wasm32' '-Oz' '-nostdlib' '-ffreestanding' '-Wl,--no-entry' '-Wl,--export=ww_meter' '-Wl,--export=ww_pulse' '-o' $detailOut (Join-Path $root 'c\detail_kernel.c')
  if ($LASTEXITCODE -ne 0) { throw 'detail kernel failed' }
  Note 'C detail' $true (Size $detailOut)
}

$clang = 'C:\Program Files\LLVM\bin\clang.exe'
if (Test-Path $clang) {
  $d = Join-Path $out 'pkg-clang'; Ensure $d
  $o = Join-Path $d 'ww_kernel.wasm'
  & $clang '--target=wasm32' '-O2' '-nostdlib' '-ffreestanding' '-Wl,--no-entry' '-Wl,--export-all' '-Wl,--allow-undefined' '-o' $o (Join-Path $root 'c\ww_kernel.c')
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Note 'C (clang)' (Test-Path $o) ("ww_kernel.wasm  " + (Size $o))
} else { Note 'C (clang)' $false 'clang not found' }

$wat2wasm = Get-ChildItem -Path (Join-Path $tc 'wabt') -Recurse -Filter 'wat2wasm.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
if ($wat2wasm) {
  $d = Join-Path $out 'pkg-wat'; Ensure $d
  $o = Join-Path $d 'floor_cell.wasm'
  & $wat2wasm.FullName (Join-Path $root 'kernels\floor_cell.wat') '-o' $o
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Note 'WAT' (Test-Path $o) ("floor_cell.wasm  " + (Size $o))
} else { Note 'WAT' $false 'wat2wasm not found' }

$zig = Join-Path $tc 'zig\zig.exe'
if (Test-Path $zig) {
  $d = Join-Path $out 'pkg-zig'; Ensure $d
  Push-Location (Join-Path $root 'zig')
  & $zig 'build-exe' 'letterbag.zig' '-target' 'wasm32-freestanding' '-O' 'ReleaseSmall' '-fno-entry' '--export=ww_draw_letter'
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Pop-Location
  $src = Join-Path $root 'zig\letterbag.wasm'
  if (Test-Path $src) { Copy-Item $src (Join-Path $d 'letterbag.wasm') -Force }
  Note 'Zig' (Test-Path (Join-Path $d 'letterbag.wasm')) ("letterbag.wasm  " + (Size (Join-Path $d 'letterbag.wasm')))
} else { Note 'Zig' $false 'zig not found' }

if (Test-Path $clang) {
  $d = Join-Path $out 'pkg-clang'; Ensure $d
  $o = Join-Path $d 'stair.wasm'
  & $clang '--target=wasm32' '-O2' '-nostdlib' '-ffreestanding' '-Wl,--no-entry' '-Wl,--export-all' '-Wl,--allow-undefined' '-o' $o (Join-Path $root 'c\stair.c')
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Note 'C stair' (Test-Path $o) ("stair.wasm  " + (Size $o))
} else { Note 'C stair' $false 'clang not found' }

if ($wat2wasm) {
  $d = Join-Path $out 'pkg-wat'; Ensure $d
  $o = Join-Path $d 'bell.wasm'
  & $wat2wasm.FullName (Join-Path $root 'kernels\bell.wat') '-o' $o
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Note 'WAT bell' (Test-Path $o) ("bell.wasm  " + (Size $o))
} else { Note 'WAT bell' $false 'wat2wasm not found' }

if (Test-Path $zig) {
  $d = Join-Path $out 'pkg-zig'; Ensure $d
  Push-Location (Join-Path $root 'zig')
  & $zig 'build-exe' 'threat.zig' '-target' 'wasm32-freestanding' '-O' 'ReleaseSmall' '-fno-entry' '--export=ww_threat'
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Pop-Location
  $src = Join-Path $root 'zig\threat.wasm'
  if (Test-Path $src) { Copy-Item $src (Join-Path $d 'threat.wasm') -Force }
  Note 'Zig threat' (Test-Path (Join-Path $d 'threat.wasm')) ("threat.wasm  " + (Size (Join-Path $d 'threat.wasm')))
} else { Note 'Zig threat' $false 'zig not found' }

if ($wat2wasm) {
  $d = Join-Path $out 'pkg-wat'; Ensure $d
  $o = Join-Path $d 'hum.wasm'
  & $wat2wasm.FullName (Join-Path $root 'kernels\hum.wat') '-o' $o
  if ($LASTEXITCODE -ne 0) { throw 'Wasm compiler failed; prior output is not a successful build' }
  Note 'WAT hum' (Test-Path $o) ("hum.wasm  " + (Size $o))
} else { Note 'WAT hum' $false 'wat2wasm not found' }
Write-Host ('=' * 64)
