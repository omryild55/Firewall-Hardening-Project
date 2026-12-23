$ErrorActionPreference = "Stop"

$archDir = "d:\Okul Projeleri\ag_final\Firewall-Hardening-Project\01-Architecture"
$logPath = Join-Path $archDir "vmnet-change.log"
$backupBefore = Join-Path $archDir "vmnet-backup-before.dat"
$backupAfter = Join-Path $archDir "vmnet-after.dat"
$regBackup = Join-Path $archDir "vmnet-reg-backup-before.reg"
$dhcpBackup = Join-Path $archDir "vmnetdhcp.conf.bak"
$tmpBefore = "C:\Windows\Temp\vmnet-backup-before.dat"
$tmpAfter = "C:\Windows\Temp\vmnet-after.dat"
$vnetlib = "C:\Program Files\VMware\VMware Workstation\vnetlib.exe"

function Log($msg) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | $msg"
    Add-Content -Path $logPath -Value $line -Encoding UTF8
    Write-Output $line
}

Set-Content -Path $logPath -Value "=== VMnet Yapilandirma Gunlugu ===" -Encoding UTF8

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Log "HATA: Script Yonetici (Administrator) yetkisi olmadan calistirildi."
    exit 1
}

if (-not (Test-Path $vnetlib)) {
    Log "HATA: vnetlib.exe bulunamadi: $vnetlib"
    exit 1
}

function Run-Vnet([string[]]$vnetArgs) {
    Log "CALISTIRILIYOR: vnetlib.exe $($vnetArgs -join ' ')"
    $p = Start-Process -FilePath $vnetlib -ArgumentList $vnetArgs -Wait -PassThru -NoNewWindow
    Log "CIKIS KODU (bilgi): $($p.ExitCode)"
}

try {
    Remove-Item $tmpBefore, $tmpAfter, "C:\Windows\Temp\vmnet-test.txt" -Force -ErrorAction SilentlyContinue

    # 1. Yedekler
    Run-Vnet @("--", "export", $tmpBefore)
    if (-not (Test-Path $tmpBefore) -or ((Get-Item $tmpBefore).Length -le 0)) {
        throw "vmnet export yedek dosyasi olusmadi: $tmpBefore"
    }
    Copy-Item $tmpBefore $backupBefore -Force
    Log "Yedek alindi: $backupBefore"

    & reg.exe export "HKLM\SOFTWARE\VMware, Inc.\VMnetLib\VMnetConfig" $regBackup /y | Out-Null
    Copy-Item "C:\ProgramData\VMware\vmnetdhcp.conf" $dhcpBackup -Force
    Log "Registry ve DHCP yedekleri alindi."

    # 2. Yalnizca DHCP durdurulur; VMnet8 NAT ve VMnet1 ayarlarina dokunulmaz.
    Run-Vnet @("--", "stop", "dhcp")

    $targets = @(
        @{ Name = "vmnet2"; Addr = "192.168.10.0"; Mask = "255.255.255.0" },
        @{ Name = "vmnet3"; Addr = "192.168.20.0"; Mask = "255.255.255.0" },
        @{ Name = "vmnet4"; Addr = "192.168.30.0"; Mask = "255.255.255.0" }
    )

    foreach ($t in $targets) {
        $n = $t.Name
        Run-Vnet @("--", "remove", "dhcp", $n)
        Run-Vnet @("--", "remove", "adapter", $n)
        Run-Vnet @("--", "set", "vnet", $n, "addr", $t.Addr)
        Run-Vnet @("--", "set", "vnet", $n, "mask", $t.Mask)
    }

    Run-Vnet @("--", "start", "dhcp")

    # 3. Sonrasi kayit ve temizlik
    Run-Vnet @("--", "export", $tmpAfter)
    if (Test-Path $tmpAfter) {
        Copy-Item $tmpAfter $backupAfter -Force
    }
    Remove-Item $tmpBefore, $tmpAfter -Force -ErrorAction SilentlyContinue

    # 4. Registry ozeti
    foreach ($v in @("vmnet1", "vmnet2", "vmnet3", "vmnet4", "vmnet8")) {
        $p = "HKLM:\SOFTWARE\VMware, Inc.\VMnetLib\VMnetConfig\$v"
        $main = Get-ItemProperty $p -ErrorAction SilentlyContinue
        $ad = Get-ItemProperty "$p\Adapter" -ErrorAction SilentlyContinue
        $dh = Get-ItemProperty "$p\DHCP" -ErrorAction SilentlyContinue
        Log "REG $v | Subnet=$($main.IPSubnetAddress) | Mask=$($main.IPSubnetMask) | UseAdapter=$($ad.UseAdapter) | UseDHCP=$($dh.UseDHCP)"
    }

    Log "TAMAMLANDI: VMnet2, VMnet3, VMnet4 yapilandirildi; VMnet1 ve VMnet8 korundu."
}
catch {
    Log "KRITIK HATA: $_"
    try { Start-Process -FilePath $vnetlib -ArgumentList @("--", "start", "dhcp") -Wait -NoNewWindow | Out-Null } catch {}
    exit 1
}
