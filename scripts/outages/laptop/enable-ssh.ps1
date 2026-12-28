# Run once on the laptop as administrator (docs/spare-laptop-plan.md).
# Turns on the Windows SSH server for one key, from the home network only. Needs laptop.pub next to it. Holds no secret.
$ErrorActionPreference = 'Stop'

$me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Run this as administrator (use enable-ssh.cmd).' }

$os = Get-CimInstance Win32_OperatingSystem
Write-Host "Windows: $($os.Caption), build $($os.BuildNumber), $($os.OSArchitecture)"
if ([int]$os.BuildNumber -lt 17763) {
    Write-Host 'This Windows is older than 10 version 1809: nothing was changed. Send the line above to Claude.' -ForegroundColor Yellow
    return
}
$key = (Get-Content (Join-Path $PSScriptRoot 'laptop.pub') -Raw).Trim()
if ($key -notmatch '^ssh-ed25519 \S+') { throw 'laptop.pub is missing or damaged.' }

Write-Host 'Installing the SSH server (needs internet, can take several minutes)...'
if (-not (Get-Service sshd -ErrorAction SilentlyContinue)) {
    $feature = Get-WindowsCapability -Online -Name 'OpenSSH.Server*' | Select-Object -First 1
    if (-not $feature) { throw 'Windows does not offer the OpenSSH server.' }
    Add-WindowsCapability -Online -Name $feature.Name | Out-Null
    if (-not (Get-Service sshd -ErrorAction SilentlyContinue)) { throw 'Restart the laptop and run this again.' }
}
# Windows' own rule may allow every network: off before the server starts, replaced by a home-network rule.
Get-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -ErrorAction SilentlyContinue | Disable-NetFirewallRule
Get-NetFirewallRule -Name 'Svitlo-SSH' -ErrorAction SilentlyContinue | Remove-NetFirewallRule

$ssh = Join-Path $env:ProgramData 'ssh'
$sshd = Join-Path $env:WINDIR 'System32\OpenSSH\sshd.exe'
$config = Join-Path $ssh 'sshd_config'
Start-Service sshd    # the first start writes the host keys and the config
Stop-Service sshd

# The first value in the file wins, so these lines go on top.
$lines = @(Get-Content $config)
if ($lines[0] -ne '# svitlo') {
    Copy-Item $config "$config.before-svitlo"
    $top = '# svitlo', 'PubkeyAuthentication yes', 'PasswordAuthentication no', 'KbdInteractiveAuthentication no'
    [IO.File]::WriteAllLines($config, [string[]]($top + $lines))
}
$allowed = Join-Path $ssh 'administrators_authorized_keys'
$old = @(if (Test-Path $allowed) { Get-Content $allowed })
if ($old -notcontains $key) { [IO.File]::WriteAllLines($allowed, [string[]]($old + $key)) }
# Only Administrators and SYSTEM may touch the file, or sshd ignores it. SIDs work in every Windows language.
icacls $allowed /inheritance:r /grant '*S-1-5-32-544:F' '*S-1-5-18:F' | Out-Null
if ($LASTEXITCODE) { throw 'Could not protect the key file.' }

& $sshd -t
if ($LASTEXITCODE) { throw 'The SSH config is not valid. The server is left stopped.' }
New-NetFirewallRule -Name 'Svitlo-SSH' -DisplayName 'SSH from the home network' -Direction Inbound -Protocol TCP -LocalPort 22 `
    -RemoteAddress LocalSubnet -Action Allow -Program $sshd | Out-Null
Set-Service sshd -StartupType Automatic
Start-Service sshd

$print = & (Join-Path $env:WINDIR 'System32\OpenSSH\ssh-keygen.exe') -lf (Join-Path $ssh 'ssh_host_ed25519_key.pub')
$ips = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notmatch '^(127|169\.254)\.' }).IPAddress -join ', '
$report = "Windows:     $($os.Caption), build $($os.BuildNumber), $($os.OSArchitecture)",
    "Computer:    $env:COMPUTERNAME", "User:        $env:USERNAME", "Address:     $ips", "Fingerprint: $print"
Write-Host "`nDone. Send these lines to Claude:`n" -ForegroundColor Green
$report | Write-Host
$report | Set-Content (Join-Path $PSScriptRoot 'result.txt') -Encoding UTF8
