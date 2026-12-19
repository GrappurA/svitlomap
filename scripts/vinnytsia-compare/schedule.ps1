# Creates (or with -Remove deletes) the Windows task that runs the Vinnytsia comparison every 15 minutes
# while you are logged in, with no window (docs/vinnytsia-compare-plan.md, "PC runner").
#   powershell -ExecutionPolicy Bypass -File scripts\vinnytsia-compare\schedule.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\vinnytsia-compare\schedule.ps1 -Remove
param([switch]$Remove)
$ErrorActionPreference = "Stop"
$name = "SvitloMap Vinnytsia compare"

if ($Remove) {
  Unregister-ScheduledTask -TaskName $name -Confirm:$false
  Write-Output "Removed task '$name'."
  return
}

$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$node = (Get-Command node).Source
$runner = Join-Path $root "scripts\vinnytsia-compare\run.ts"

# conhost --headless gives node a console that is never shown.
$action = New-ScheduledTaskAction -Execute "conhost.exe" `
  -Argument "--headless `"$node`" `"$runner`"" -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes 15)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
# The current user, only while logged in: no password is stored.
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive

Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings `
  -Principal $principal -Description "SvitloMap: compare Svitlobot and svitlo.live hours for Vinnytsia" `
  -Force | Out-Null
Write-Output "Created task '$name': every 15 minutes from $((Get-Date).AddMinutes(1).ToString('HH:mm'))."
Write-Output "Results: data\vinnytsia\compare.log; summary: npm run vinnytsia-report -- --pc"
