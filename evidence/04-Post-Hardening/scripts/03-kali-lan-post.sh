#!/usr/bin/env bash
set -euo pipefail

# Kali-Test (VMnet2 LAN - 192.168.10.100/24) - Asama 4 Post-Hardening Ic Ag Testleri
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/04-Post-Hardening" ] && [ ! -d "$OUT_DIR" ]; then
    mkdir -p /mnt/hgfs
    vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other || true
fi

OUT_NMAP="$OUT_DIR/nmap"
OUT_LOG="$OUT_DIR/logs"
OUT_PCAP="$OUT_DIR/pcaps"
mkdir -p "$OUT_NMAP" "$OUT_LOG" "$OUT_PCAP"

IFACE=$(ip -o -4 addr show | awk '$4 ~ /^192\.168\.10\./ {print $2; exit}')
if [ -z "${IFACE:-}" ]; then
    echo "HATA: 192.168.10.x alt aginda aktif arayuz bulunamadi!"
    ip a
    exit 1
fi

{
    echo "=== KALI-TEST LAN (VMnet2) POST-HARDENING ORTAM ==="
    echo "Tarih: $(date -Is)"
    ip a show "$IFACE"
} > "$OUT_LOG/kali-lan-post-env.txt" 2>&1

echo "[1/4] Senaryo 1B (Post): LAN ic agindan Nmap taramasi..."
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/post-lan-fw" 192.168.10.1
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/post-lan-dmz" 192.168.20.10

echo "[2/4] Senaryo 2B (Post): Yetkisiz LAN IP (192.168.10.100) ile WebGUI/SSH erisim testi + PCAP..."
tcpdump -i "$IFACE" -w "$OUT_PCAP/post-lan-mgmt.pcap" host 192.168.10.1 and \( port 443 or port 80 or port 22 \) &
TCPDUMP_PID=$!
sleep 1
{
    echo "=== IC AG YETKISIZ YONETIM ERISIM DENEMESI (POST-HARDENING) ==="
    echo "Tarih: $(date -Is)"
    echo "--- HTTPS 443 ---"
    curl -vkI --connect-timeout 5 https://192.168.10.1 2>&1 || true
    echo "--- HTTP 80 ---"
    curl -vI --connect-timeout 5 http://192.168.10.1 2>&1 || true
    echo "--- SSH 22 ---"
    nc -zv -w 5 192.168.10.1 22 2>&1 || true
} > "$OUT_LOG/post-lan-mgmt.txt"
sleep 1
kill "$TCPDUMP_PID" 2>/dev/null || true
wait "$TCPDUMP_PID" 2>/dev/null || true

echo "[3/4] Senaryo 3 (Post): Ardisik 10 oturum/erisim denemesi (WebGUI & DMZ SSH)..."
{
    echo "=== SENARYO 3: ARDISIK OTURUM DENEMELERI (POST-HARDENING) ==="
    echo "Tarih: $(date -Is)"
    echo "--- 3A: Yetkisiz IP'den pfSense WebGUI 10 ardisik deneme ---"
    for i in $(seq 1 10); do
        code=$(curl -sk --connect-timeout 3 --max-time 4 -o /dev/null -w "%{http_code}" https://192.168.10.1/ || echo "TIMEOUT_DROP")
        echo "WebGUI Deneme $i | $(date +%H:%M:%S) | Sonuc: $code"
    done
    echo "--- 3B: Yetkisiz IP'den Ubuntu-DMZ SSH (192.168.20.10:22) 10 ardisik deneme ---"
    for i in $(seq 1 10); do
        out=$(timeout 4 sshpass -p "WrongPass$i" ssh -o StrictHostKeyChecking=no -o ConnectTimeout=3 invaliduser@192.168.20.10 exit 2>&1 || true)
        echo "SSH Deneme $i | $(date +%H:%M:%S) | $(echo "$out" | tr '\n' ' ')"
    done
} > "$OUT_LOG/post-bruteforce.txt" 2>&1

echo "[4/4] Senaryo 4B (Post): Ayri sabit kosullu ping ve iperf3 olcumu..."
{
    echo "=== SENARYO 4B: SABIT KOSULLU PING & IPERF3 (POST-HARDENING) ==="
    echo "Tarih: $(date -Is)"
    echo "--- PING (20 paket, 56 byte) ---"
    ping -c 20 -s 56 192.168.20.10 2>&1 || true
    echo "--- IPERF3 TCP (15 sn, -P 1) ---"
    iperf3 -c 192.168.20.10 -t 15 -P 1 2>&1 || true
    echo "--- IPERF3 UDP (10 sn, -b 100M, -l 1400) ---"
    iperf3 -c 192.168.20.10 -u -b 100M -l 1400 -t 10 2>&1 || true
} > "$OUT_LOG/post-iperf3.txt" 2>&1
iperf3 -c 192.168.20.10 -t 15 -P 1 -J > "$OUT_LOG/post-iperf3-tcp.json" 2>&1 || true
iperf3 -c 192.168.20.10 -u -b 100M -l 1400 -t 10 -J > "$OUT_LOG/post-iperf3-udp.json" 2>&1 || true

echo "TAMAMLANDI: LAN (VMnet2) Post-Hardening"
