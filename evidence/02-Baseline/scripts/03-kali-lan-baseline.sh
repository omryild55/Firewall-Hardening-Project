#!/usr/bin/env bash
set -euo pipefail

# Kali-Test (VMnet2 LAN - 192.168.10.100/24) - Asama 2 Ic Ag, Brute-Force ve iperf3 Baseline Testleri
OUT_DIR="${1:-/mnt/hgfs/Firewall-Hardening-Project/02-Baseline}"
if [ "$OUT_DIR" = "/mnt/hgfs/Firewall-Hardening-Project/02-Baseline" ] && [ ! -d "$OUT_DIR" ]; then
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

echo "[1/5] Ortam kaydi aliniyor (Arayuz: $IFACE)..."
{
    echo "=== KALI-TEST LAN (VMnet2) BASELINE ORTAM ==="
    echo "Tarih: $(date -Is)"
    ip a show "$IFACE"
    ip r
} > "$OUT_LOG/kali-lan-env.txt" 2>&1

echo "[2/5] Senaryo 1B: LAN ic agindan Nmap port/servis taramasi..."
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/baseline-lan-fw" 192.168.10.1
nmap -sS -sV -Pn -T4 --stats-every 5s -oA "$OUT_NMAP/baseline-lan-dmz" 192.168.20.10

echo "[3/5] Senaryo 2B: Yetkisiz LAN IP (192.168.10.100) ile WebGUI/SSH erisim testi + PCAP..."
tcpdump -i "$IFACE" -w "$OUT_PCAP/baseline-lan-mgmt.pcap" host 192.168.10.1 and \( port 443 or port 80 or port 22 \) &
TCPDUMP_PID=$!
sleep 1
{
    echo "=== IC AG YETKISIZ YONETIM ERISIM DENEMESI (192.168.10.100 -> 192.168.10.1) ==="
    echo "Tarih: $(date -Is)"
    echo "--- HTTPS 443 ---"
    curl -vkI --connect-timeout 5 https://192.168.10.1 2>&1 || true
    echo "--- HTTP 80 ---"
    curl -vI --connect-timeout 5 http://192.168.10.1 2>&1 || true
    echo "--- SSH 22 ---"
    nc -zv -w 5 192.168.10.1 22 2>&1 || true
} > "$OUT_LOG/baseline-lan-mgmt.txt"
sleep 1
kill "$TCPDUMP_PID" 2>/dev/null || true
wait "$TCPDUMP_PID" 2>/dev/null || true

echo "[4/5] Senaryo 3: Ardisik 10 kimlik dogrulama denemesi (WebGUI & DMZ SSH)..."
{
    echo "=== SENARYO 3: ARDISIK OTURUM DENEMELERI (BASELINE) ==="
    echo "Tarih: $(date -Is)"
    echo "--- 3A: pfSense WebGUI 10 ardisik POST denemesi (gercek CSRF token ile) ---"
    rm -f /tmp/pf.cj
    for i in $(seq 1 10); do
        csrf=$(curl -sk --connect-timeout 5 --max-time 8 -c /tmp/pf.cj -b /tmp/pf.cj https://192.168.10.1/ | grep -oE 'sid:[a-f0-9,:;]+' | head -n 1 || true)
        if [ -z "$csrf" ]; then
            echo "WebGUI Deneme $i | $(date +%H:%M:%S) | BLOCKED_OR_TIMEOUT (csrf alinamadi - login protection/sshguard)"
            continue
        fi
        resp=$(curl -sk --connect-timeout 5 --max-time 8 -c /tmp/pf.cj -b /tmp/pf.cj -w "\n__META__HTTP=%{http_code} TIME=%{time_total}" \
            -d "__csrf_magic=${csrf}&usernamefld=admin&passwordfld=WrongPass${i}&login=Sign+In" \
            https://192.168.10.1/index.php || true)
        meta=$(echo "$resp" | grep '__META__' || echo "__META__ERR")
        note=$(echo "$resp" | grep -iE 'Username or Password incorrect|locked|Too many|blocked' | sed 's/<[^>]*>//g' | xargs || true)
        echo "WebGUI Deneme $i | $(date +%H:%M:%S) | $meta | Yanit: ${note:-Yok}"
    done
    rm -f /tmp/pf.cj
    echo "--- 3B: Ubuntu-DMZ SSH (192.168.20.10:22) 10 ardisik hatali giris kontrolu ---"
    for i in $(seq 1 10); do
        out=$(timeout 5 sshpass -p "WrongPass$i" ssh -o StrictHostKeyChecking=no -o ConnectTimeout=3 -o NumberOfPasswordPrompts=1 invaliduser@192.168.20.10 exit 2>&1 || true)
        echo "SSH Deneme $i | $(date +%H:%M:%S) | $(echo "$out" | tr '\n' ' ')"
    done
} > "$OUT_LOG/baseline-bruteforce.txt" 2>&1

echo "[5/5] Senaryo 4B: Ayri sabit kosullu iperf3 ve ping performans olcumu..."
{
    echo "=== SENARYO 4B: SABIT KOSULLU PING & IPERF3 (BASELINE) ==="
    echo "Tarih: $(date -Is)"
    echo "--- PING (20 paket, 56 byte) ---"
    ping -c 20 -s 56 192.168.20.10 2>&1 || true
    echo "--- IPERF3 TCP (15 sn, -P 1) ---"
    iperf3 -c 192.168.20.10 -t 15 -P 1 2>&1 || true
    echo "--- IPERF3 UDP (10 sn, -b 100M, -l 1400) ---"
    iperf3 -c 192.168.20.10 -u -b 100M -l 1400 -t 10 2>&1 || true
} > "$OUT_LOG/baseline-iperf3.txt" 2>&1
iperf3 -c 192.168.20.10 -t 15 -P 1 -J > "$OUT_LOG/baseline-iperf3-tcp.json" 2>&1 || true
iperf3 -c 192.168.20.10 -u -b 100M -l 1400 -t 10 -J > "$OUT_LOG/baseline-iperf3-udp.json" 2>&1 || true

echo "TAMAMLANDI: LAN (VMnet2) Baseline"
