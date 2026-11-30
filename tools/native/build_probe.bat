@echo off
rem Builds the native parity probe with MSVC, the compiler UBT drives.
call "C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat" >nul || exit /b 1
if not exist tools\_stage\native mkdir tools\_stage\native
cl /nologo /O2 /W4 /WX /TC tools\native\ww_native_probe.c /Fotools\_stage\native\ /Fetools\_stage\native\ww_native_probe.exe || exit /b 1
