#!/usr/bin/env bash
set -euo pipefail

# Kali-Test (VMnet4 Simule WAN - 192.168.30.100/24) - Asama 2 Dis Ag Baseline Testleri
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/02-Baseline}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/02-Baseline" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

OUT_NMAP="$OUT_DIR/nmap"
OUT_LOG="$OUT_DIR/logs"
OUT_PCAP="$OUT_DIR/pcaps"
mkdir -p "$OUT_NMAP" "$OUT_LOG" "$OUT_PCAP"

echo "[0/4] Eksik test araclari kontrol ediliyor..."
MISSING=""
for cmd in nmap hping3 iperf3 tcpdump sshpass curl dig nc; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
        MISSING="$MISSING $cmd"
    fi
done
if [ -n "$MISSING" ]; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y nmap hping3 iperf3 tcpdump sshpass curl dnsutils netcat-openbsd
fi

IFACE=$(ip -o -4 addr show | awk '$4 ~ /^192\.168\.30\./ {print $2; exit}')
if [ -z "${IFACE:-}" ]; then
    echo "HATA: 192.168.30.x alt aginda aktif arayuz bulunamadi!"
    ip a
    exit 1
fi

echo "[1/4] Ortam ve arac surumleri kaydediliyor (Arayuz: $IFACE)..."
{
    echo "=== KALI-TEST SIMULE WAN (VMnet4) BASELINE ORTAM ==="
    echo "Tarih: $(date -Is)"
    echo "Arayuz: $IFACE"
    ip a show "$IFACE"
    ip r
    cat /etc/os-release | head -n 5
    nmap --version | head -n 2
    hping3 --version 2>&1 | head -n 2 || true
    iperf3 --version | head -n 2 || true
    tcpdump --version | head -n 2
} > "$OUT_LOG/kali-simwan-env.txt" 2>&1

echo "[2/4] Senaryo 1A: Simule WAN uzerinden Nmap port/servis taramasi..."
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/baseline-simwan-fw" 192.168.30.1
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/baseline-simwan-dmz" 192.168.20.10

echo "[3/4] Senaryo 2A: Simule WAN uzerinden yonetim arayuzu izolasyon testi + PCAP..."
tcpdump -i "$IFACE" -w "$OUT_PCAP/baseline-simwan-mgmt.pcap" host 192.168.30.1 and \( port 443 or port 80 or port 22 \) &
TCPDUMP_PID=$!
sleep 1
{
    echo "=== DIS AG YONETIM ERISIM DENEMELERI (192.168.30.100 -> 192.168.30.1) ==="
    echo "Tarih: $(date -Is)"
    echo "--- HTTPS 443 ---"
    curl -vkI --connect-timeout 5 https://192.168.30.1 2>&1 || true
    echo "--- HTTP 80 ---"
    curl -vI --connect-timeout 5 http://192.168.30.1 2>&1 || true
    echo "--- SSH 22 ---"
    nc -zv -w 5 192.168.30.1 22 2>&1 || true
} > "$OUT_LOG/baseline-simwan-mgmt.txt"
sleep 1
kill "$TCPDUMP_PID" 2>/dev/null || true
wait "$TCPDUMP_PID" 2>/dev/null || true

echo "[4/4] Senaryo 4A: Kontrollu SYN yuku testi (hping3, 20 pkt/sn, 200 paket = 10 sn)..."
tcpdump -i "$IFACE" -w "$OUT_PCAP/baseline-simwan-syn.pcap" host 192.168.20.10 and tcp port 80 &
TCPDUMP_PID=$!
sleep 1
{
    echo "=== KONTROLLU SYN YUKU (BASELINE - hping3) ==="
    echo "Tarih: $(date -Is)"
    echo "Komut: hping3 -S -p 80 -c 200 -i u50000 -d 0 192.168.20.10"
    hping3 -S -p 80 -c 200 -i u50000 -d 0 192.168.20.10 2>&1 || true
} > "$OUT_LOG/baseline-simwan-hping3.txt"
sleep 1
kill "$TCPDUMP_PID" 2>/dev/null || true
wait "$TCPDUMP_PID" 2>/dev/null || true

echo "TAMAMLANDI: Simule WAN (VMnet4) Baseline"
