#!/usr/bin/env bash
set -euo pipefail

# Ubuntu-DMZ (192.168.20.10/24) - Asama 2 Baseline Kurulum ve Lynis Scripti
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/02-Baseline}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/02-Baseline" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

OUT_LOG="$OUT_DIR/logs"
OUT_LYNIS="$OUT_DIR/lynis"
mkdir -p "$OUT_LOG" "$OUT_LYNIS"

echo "[1/4] Gerekli servis ve denetim paketleri kuruluyor..."
export DEBIAN_FRONTEND=noninteractive
dpkg --configure -a || true
apt-get update -y
apt-get install -y nginx openssh-server bind9 iperf3 lynis tcpdump net-tools dnsutils curl
command -v vmhgfs-fuse >/dev/null 2>&1 || apt-get install -y open-vm-tools

echo "[2/4] Servisler baslatiliyor (nginx, ssh, bind9, iperf3)..."
systemctl enable --now nginx
systemctl enable --now ssh
systemctl enable --now named || systemctl enable --now bind9 || true
pkill -x iperf3 || true
iperf3 -s -D

echo "[3/4] Ortam ve acik port bilgileri kaydediliyor..."
{
    echo "=== UBUNTU-DMZ BASELINE ORTAM KAYDI ==="
    echo "Tarih: $(date -Is)"
    echo "--- OS ---"
    cat /etc/os-release
    echo "--- KERNEL ---"
    uname -a
    echo "--- IP & ROTA ---"
    ip a
    ip r
    echo "--- DINLEYEN PORTLAR (ss -tulnp) ---"
    ss -tulnp
    echo "--- ARAC SURUMLERI ---"
    nginx -v 2>&1 || true
    ssh -V 2>&1 || true
    named -v 2>&1 || true
    iperf3 --version | head -n 2
    lynis --version
} > "$OUT_LOG/ubuntu-baseline-env.txt" 2>&1

echo "[4/4] Lynis Baseline denetimi calistiriliyor..."
lynis audit system --no-colors > "$OUT_LYNIS/baseline-lynis.txt" 2>&1 || true
cp -f /var/log/lynis-report.dat "$OUT_LYNIS/baseline-lynis-report.dat" 2>/dev/null || true
cp -f /var/log/lynis.log "$OUT_LYNIS/baseline-lynis.log" 2>/dev/null || true

echo "TAMAMLANDI: Ubuntu-DMZ Baseline"
