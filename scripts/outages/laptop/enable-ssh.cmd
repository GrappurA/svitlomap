@echo off
rem Double-click on the laptop. Asks for administrator rights, then runs enable-ssh.ps1.
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile -NoExit -ExecutionPolicy Bypass -File \"%~dp0enable-ssh.ps1\"'"
