@echo off
echo NovaTune: baue die Windows-App. Das dauert beim ersten Mal einige Minuten.
where node >nul 2>nul || (echo Node.js fehlt. Installiere es von https://nodejs.org & pause & exit /b 1)
where cargo >nul 2>nul || (echo Rust fehlt. Installiere es von https://rustup.rs & pause & exit /b 1)
call npm install || (pause & exit /b 1)
call npm run tauri build || (pause & exit /b 1)
echo.
echo Fertig. Die Setup-Datei liegt hier:
echo src-tauri\target\release\bundle\nsis
start "" "src-tauri\target\release\bundle\nsis"
pause
