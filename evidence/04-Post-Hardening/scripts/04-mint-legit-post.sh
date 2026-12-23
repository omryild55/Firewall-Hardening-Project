#!/usr/bin/env bash
set -euo pipefail

# LinuxMint-Mgmt (VMnet2 LAN - 192.168.10.10/24) - Asama 4 Post-Hardening Mesru Trafik ve Key SSH
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

OUT_LOG="$OUT_DIR/logs"
mkdir -p "$OUT_LOG"

{
    echo "=== LINUXMINT-MGMT MESRU TRAFIK DOGRULAMASI (POST-HARDENING) ==="
    echo "Tarih: $(date -Is)"
    echo "--- 1. Yetkili WebGUI HTTPS Erisimi (https://192.168.10.1) ---"
    curl -skI --connect-timeout 5 https://192.168.10.1 2>&1 || true
    echo "--- 2. HTTP Port 80 Kapatilma Kontrolu (http://192.168.10.1) ---"
    curl -vI --connect-timeout 4 http://192.168.10.1 2>&1 || true
    echo "--- 3. Mesru LAN -> DMZ HTTP Erisimi (http://192.168.20.10 - Banner Gizli) ---"
    curl -sI --connect-timeout 5 http://192.168.20.10 2>&1 || true
    echo "--- 4. Mesru LAN -> DMZ DNS Sorgusu (192.168.20.10:53) ---"
    dig @192.168.20.10 localhost +time=3 +tries=1 2>&1 || true
    echo "--- 5. Mesru LAN -> DMZ SSH Anahtar Tabanli Erisim (192.168.20.10:22) ---"
    nc -zv -w 5 192.168.20.10 22 2>&1 || true
    if [ -f /home/omer/.ssh/id_ed25519 ]; then
        sudo -u omer ssh -i /home/omer/.ssh/id_ed25519 -o BatchMode=yes -o StrictHostKeyChecking=no -o ConnectTimeout=5 omer@192.168.20.10 "echo KEY_SSH_OK && hostname" 2>&1 || true
    fi
} > "$OUT_LOG/post-legit-traffic.txt" 2>&1

echo "TAMAMLANDI: LinuxMint Post-Hardening"
