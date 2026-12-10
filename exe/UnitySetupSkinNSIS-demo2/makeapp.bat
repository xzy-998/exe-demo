@del ".\SetupScripts\app.7z"

rem repack app.7z as non-solid (-ms=off) so the bundled 7-Zip 25.01 can extract with multiple threads
".\7z-modern\x64\7z.exe" a ".\SetupScripts\app.7z" ".\FilesToInstall\*.*" -t7z -sccUTF-8 -ms=off -mx=7 -md=16m

@set DestPath=%cd%\FilesToInstall\
@echo off& setlocal EnableDelayedExpansion

for /f "delims=" %%a in ('dir /ad/b %DestPath%') do (
".\7z-modern\x64\7z.exe" a ".\SetupScripts\app.7z" ".\FilesToInstall\%%a" -t7z -sccUTF-8 -ms=off -mx=7 -md=16m
@echo "compressing .\FilesToInstall\%%a"
)
