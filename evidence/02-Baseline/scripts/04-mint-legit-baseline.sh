#!/usr/bin/env bash
set -euo pipefail

# LinuxMint-Mgmt (VMnet2 LAN - 192.168.10.10/24) - Asama 2 Mesru Trafik Dogrulamasi
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/02-Baseline}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/02-Baseline" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

MISSING=""
for cmd in curl dig nc; do
    command -v "$cmd" >/dev/null 2>&1 || MISSING="$MISSING $cmd"
done
if [ -n "$MISSING" ]; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y curl dnsutils netcat-openbsd
fi

OUT_LOG="$OUT_DIR/logs"
mkdir -p "$OUT_LOG"

{
    echo "=== LINUXMINT-MGMT MESRU TRAFIK DOGRULAMASI (BASELINE) ==="
    echo "Tarih: $(date -Is)"
    echo "--- Arayuz ve IP ---"
    ip a
    ip r
    echo "--- 1. Yetkili WebGUI Erisimi (https://192.168.10.1) ---"
    curl -skI --connect-timeout 5 https://192.168.10.1 2>&1 || true
    echo "--- 2. Mesru LAN -> DMZ HTTP Erisimi (http://192.168.20.10) ---"
    curl -sI --connect-timeout 5 http://192.168.20.10 2>&1 || true
    echo "--- 3. Mesru LAN -> DMZ DNS Sorgusu (192.168.20.10:53) ---"
    dig @192.168.20.10 localhost +time=3 +tries=1 2>&1 || true
    echo "--- 4. Mesru LAN -> DMZ SSH Port Kontrolu (192.168.20.10:22) ---"
    nc -zv -w 5 192.168.20.10 22 2>&1 || true
} > "$OUT_LOG/baseline-legit-traffic.txt" 2>&1

echo "TAMAMLANDI: LinuxMint Mesru Trafik"
