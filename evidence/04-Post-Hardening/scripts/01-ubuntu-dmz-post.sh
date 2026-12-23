#!/usr/bin/env bash
set -euo pipefail

# Ubuntu-DMZ (192.168.20.10/24) - Asama 4 Post-Hardening Lynis ve DMZ->LAN Engel Testi
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

OUT_LOG="$OUT_DIR/logs"
OUT_LYNIS="$OUT_DIR/lynis"
mkdir -p "$OUT_LOG" "$OUT_LYNIS"

pgrep -x iperf3 >/dev/null || iperf3 -s -D

{
    echo "=== UBUNTU-DMZ POST-HARDENING ORTAM KAYDI ==="
    echo "Tarih: $(date -Is)"
    ip a
    echo "--- DINLEYEN PORTLAR ---"
    ss -tulnp
    echo "--- UFW DURUMU ---"
    ufw status verbose || true
    echo "--- FAIL2BAN DURUMU ---"
    fail2ban-client status sshd || true
    echo "--- K5: DMZ -> LAN YANAL HAREKET TESTI (192.168.20.10 -> 192.168.10.10 & 192.168.10.1) ---"
    ping -c 3 -W 2 192.168.10.10 2>&1 || true
    nc -zv -w 3 192.168.10.1 443 2>&1 || true
} > "$OUT_LOG/ubuntu-post-env.txt" 2>&1

lynis audit system --no-colors > "$OUT_LYNIS/post-lynis.txt" 2>&1 || true
cp -f /var/log/lynis-report.dat "$OUT_LYNIS/post-lynis-report.dat" 2>/dev/null || true
cp -f /var/log/lynis.log "$OUT_LYNIS/post-lynis.log" 2>/dev/null || true

echo "TAMAMLANDI: Ubuntu-DMZ Post-Hardening"
