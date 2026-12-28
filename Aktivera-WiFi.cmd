@echo off
echo Kneoppardy! - Tillat endast Node TCP 3000 pa privat Wi-Fi fran lokalt subnat.
echo Windows kommer att be om administratorstillstand.
powershell.exe -NoProfile -Command "try { $p=Start-Process -Verb RunAs -FilePath powershell.exe -ArgumentList '-NoProfile -Command if(-not (Get-NetFirewallRule -Name KneoppardyLocal3000 -ErrorAction SilentlyContinue)){New-NetFirewallRule -Name KneoppardyLocal3000 -DisplayName KneoppardyLocal3000 -Profile Private -InterfaceAlias Wi-Fi -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3000 -RemoteAddress LocalSubnet -Program (Get-Command node.exe).Source -ErrorAction Stop}' -Wait -PassThru -ErrorAction Stop; if($p.ExitCode -ne 0){exit 1} } catch {exit 1}"
if errorlevel 1 (
echo Regeln kunde inte skapas. Kontrollera Windows-behorigheten.
) else (
echo Klart. Oppna TV-vyn och skanna QR-koden med mobilen pa samma Wi-Fi.
)
pause
