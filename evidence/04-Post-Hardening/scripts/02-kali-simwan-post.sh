#!/usr/bin/env bash
set -euo pipefail

# Kali-Test (VMnet4 Simule WAN - 192.168.30.100/24) - Asama 4 Post-Hardening Dis Ag Testleri
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

OUT_NMAP="$OUT_DIR/nmap"
OUT_LOG="$OUT_DIR/logs"
OUT_PCAP="$OUT_DIR/pcaps"
mkdir -p "$OUT_NMAP" "$OUT_LOG" "$OUT_PCAP"

IFACE=$(ip -o -4 addr show | awk '$4 ~ /^192\.168\.30\./ {print $2; exit}')
if [ -z "${IFACE:-}" ]; then
    echo "HATA: 192.168.30.x alt aginda aktif arayuz bulunamadi!"
    ip a
    exit 1
fi

{
    echo "=== KALI-TEST SIMULE WAN (VMnet4) POST-HARDENING ORTAM ==="
    echo "Tarih: $(date -Is)"
    ip a show "$IFACE"
} > "$OUT_LOG/kali-simwan-post-env.txt" 2>&1

echo "[1/3] Senaryo 1A (Post): Simule WAN uzerinden Nmap taramasi..."
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/post-simwan-fw" 192.168.30.1
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/post-simwan-dmz" 192.168.20.10

echo "[2/3] Senaryo 2A (Post): Simule WAN yonetim izolasyon testi + PCAP..."
tcpdump -i "$IFACE" -w "$OUT_PCAP/post-simwan-mgmt.pcap" host 192.168.30.1 and \( port 443 or port 80 or port 22 \) &
TCPDUMP_PID=$!
sleep 1
{
    echo "=== DIS AG YONETIM ERISIM DENEMELERI (POST-HARDENING) ==="
    echo "Tarih: $(date -Is)"
    echo "--- HTTPS 443 ---"
    curl -vkI --connect-timeout 5 https://192.168.30.1 2>&1 || true
    echo "--- HTTP 80 ---"
    curl -vI --connect-timeout 5 http://192.168.30.1 2>&1 || true
    echo "--- SSH 22 ---"
    nc -zv -w 5 192.168.30.1 22 2>&1 || true
} > "$OUT_LOG/post-simwan-mgmt.txt"
sleep 1
kill "$TCPDUMP_PID" 2>/dev/null || true
wait "$TCPDUMP_PID" 2>/dev/null || true

echo "[3/3] Senaryo 4A (Post): Kontrollu SYN yuku testi (Baseline ile birebir sabit parametreler)..."
tcpdump -i "$IFACE" -w "$OUT_PCAP/post-simwan-syn.pcap" host 192.168.20.10 and tcp port 80 &
TCPDUMP_PID=$!
sleep 1
{
    echo "=== KONTROLLU SYN YUKU (POST-HARDENING - hping3) ==="
    echo "Tarih: $(date -Is)"
    echo "Komut: hping3 -S -p 80 -c 200 -i u50000 -d 0 192.168.20.10"
    hping3 -S -p 80 -c 200 -i u50000 -d 0 192.168.20.10 2>&1 || true
} > "$OUT_LOG/post-simwan-hping3.txt"
sleep 1
kill "$TCPDUMP_PID" 2>/dev/null || true
wait "$TCPDUMP_PID" 2>/dev/null || true

echo "TAMAMLANDI: Simule WAN (VMnet4) Post-Hardening"
