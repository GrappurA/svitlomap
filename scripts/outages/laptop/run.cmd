@echo off
rem Run by the laptop's task "Svitlo fetcher". Keeps one old log.
cd /d "%~dp0"
if exist fetch.log for %%F in (fetch.log) do if %%~zF GTR 1000000 move /y fetch.log fetch.old.log >nul
echo --- started %date% %time% >> fetch.log
"%ProgramFiles%\nodejs\node.exe" fetch.mjs --loop >> fetch.log 2>&1
