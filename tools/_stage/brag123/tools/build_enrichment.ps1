$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$out = 'live/polyitch/enrichment'
New-Item -ItemType Directory -Force $out | Out-Null
function RunNative($exe,$nativeArgs) { & $exe @nativeArgs; if($LASTEXITCODE -ne 0){throw "FAILED $exe : $LASTEXITCODE"} }
RunNative "$env:USERPROFILE/.cargo/bin/rustc.exe" @('rust/admission.rs','--crate-type=cdylib','--target=wasm32-unknown-unknown','-C','opt-level=z','-C','panic=abort','-o',"$out/rust.wasm")
RunNative 'C:/Program Files/LLVM/bin/clang++.exe' @('--target=wasm32','-Oz','-nostdlib','-Wl,--no-entry','cpp/spans.cpp','-o',"$out/cpp.wasm")
$env:TINYGOROOT='D:/toolchains/tinygo';$env:GOROOT='D:/toolchains/go'
RunNative 'D:/toolchains/tinygo/bin/tinygo.exe' @('build','-target=wasm-unknown','-no-debug','-o',"$out/go.wasm",'go/main.go')
RunNative 'D:/toolchains/ldc2-1.42.0-windows-x64/bin/ldc2.exe' @('-mtriple=wasm32-unknown-unknown-wasm','-betterC','-link-internally','-L--no-entry','-L--export-dynamic','-Oz','-od=tools/_stage',"-of=$out/d.wasm",'d/missions.d')
RunNative 'D:/toolchains/odin/dist/odin.exe' @('build','odin','-target:js_wasm32',"-out:$out/odin.wasm",'-no-entry-point','-o:size')
RunNative 'cmd.exe' @('/c','asc','assembly/index.ts','--runtime','stub','--exportRuntime','-O3','--outFile',"$out/assembly.wasm")
RunNative 'D:/toolchains/grain/bin/grain.exe' @('compile','grain/reward.gr','-o',"$out/grain.wasm",'--elide-type-info')
RunNative 'C:/Program Files/LLVM/bin/clang.exe' @('--target=wasm32','-Oz','-nostdlib','-Wl,--no-entry','malbolge/vm.c','-o',"$out/malbolge.wasm")
Copy-Item -LiteralPath 'malbolge/inscription.mb' -Destination "$out/inscription.mb"
Write-Output 'ENRICHMENT-BUILD-OK'
