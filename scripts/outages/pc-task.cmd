@echo off
rem Temporary: run by the Windows task "Vinnytsia outages" until the phone takes over (docs/vinnytsia-outages-plan.md).
cd /d "%~dp0..\.."
"C:\Program Files\nodejs\node.exe" scripts/outages/fetch.ts --loop > scripts\outages\fetch.log 2>&1
