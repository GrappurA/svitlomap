# Run on the laptop as administrator, from C:\svitlo-fetcher (docs/spare-laptop-plan.md). Safe to run again.
$ErrorActionPreference = 'Stop'
$dir = $PSScriptRoot
foreach ($name in 'fetch.mjs', 'run.cmd', '.env') { if (-not (Test-Path (Join-Path $dir $name))) { throw "$name is missing in $dir" } }

# Only administrators, SYSTEM and the task's own low-rights account (LOCAL SERVICE, S-1-5-19) can open the folder: it holds the key.
icacls $dir /inheritance:r /grant '*S-1-5-32-544:(OI)(CI)F' '*S-1-5-18:(OI)(CI)F' '*S-1-5-19:(OI)(CI)M' | Out-Null
if ($LASTEXITCODE) { throw 'Could not set the folder rights.' }

$action = New-ScheduledTaskAction -Execute "$env:WINDIR\System32\cmd.exe" -Argument "/c `"$dir\run.cmd`"" -WorkingDirectory $dir
# At start, without sign-in. The second trigger starts it again within 30 minutes if it ever stopped; a running one is left alone.
$triggers = (New-ScheduledTaskTrigger -AtStartup),
    (New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 30))
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -DontStopOnIdleEnd -StartWhenAvailable `
    -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
$account = New-ScheduledTaskPrincipal -UserId 'S-1-5-19' -LogonType ServiceAccount
Register-ScheduledTask -TaskName 'Svitlo fetcher' -Action $action -Trigger $triggers -Settings $settings -Principal $account -Force | Out-Null

# No sleep, no hibernation by timer, nothing when the lid closes: on mains and on battery.
foreach ($name in 'standby-timeout-ac', 'standby-timeout-dc', 'hibernate-timeout-ac', 'hibernate-timeout-dc') { powercfg /change $name 0 }
powercfg /setacvalueindex SCHEME_CURRENT SUB_BUTTONS LIDACTION 0
powercfg /setdcvalueindex SCHEME_CURRENT SUB_BUTTONS LIDACTION 0
powercfg /setactive SCHEME_CURRENT

Start-ScheduledTask -TaskName 'Svitlo fetcher'
Start-Sleep -Seconds 3
Get-ScheduledTask -TaskName 'Svitlo fetcher' | Select-Object TaskName, State
