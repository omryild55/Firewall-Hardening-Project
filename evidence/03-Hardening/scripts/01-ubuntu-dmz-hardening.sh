#!/usr/bin/env bash
set -euo pipefail

# Ubuntu-DMZ (192.168.20.10/24) - Asama 3 CIS Yaklasimli Otomatik Sertlestirme Betigi
OUT_LOG="${1:-/tmp/ubuntu-hardening-applied.log}"
mkdir -p "$(dirname "$OUT_LOG")"

{
echo "=== UBUNTU-DMZ SERTLESTIRME BASLANGICI: $(date -Is) ==="
export DEBIAN_FRONTEND=noninteractive

echo "[1/6] Paket listesi ve guvenlik guncellemeleri uygulanıyor (PKGS-7392)..."
dpkg --configure -a || true
apt-mark hold open-vm-tools || true
apt-get update -y
apt-get upgrade -y
apt-get install -y fail2ban auditd libpam-tmpdir debsums apt-show-versions
systemctl enable --now auditd

echo "[2/6] SSH sertlestirmesi ve Fail2ban yapilandiriliyor (UBU-02)..."
cat <<'EOF' > /etc/ssh/sshd_config.d/99-hardening.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
MaxSessions 2
AllowTcpForwarding no
X11Forwarding no
AllowAgentForwarding no
TCPKeepAlive no
ClientAliveInterval 300
ClientAliveCountMax 2
LogLevel VERBOSE
AllowUsers omer
EOF
sshd -t
systemctl reload ssh || systemctl restart ssh

cat <<'EOF' > /etc/fail2ban/jail.local
[DEFAULT]
ignoreip = 127.0.0.1/8 192.168.10.10
bantime = 600
findtime = 600
maxretry = 3

[sshd]
enabled = true
port = ssh
backend = systemd
EOF
systemctl enable --now fail2ban

echo "[3/6] Host Firewall (UFW) yapilandiriliyor (UBU-03)..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 80/tcp comment 'DMZ HTTP'
ufw allow from 192.168.10.0/24 to any port 53 comment 'LAN DNS'
ufw allow from 192.168.10.10 to any port 22 proto tcp comment 'Mgmt SSH'
ufw allow from 192.168.10.0/24 to any port 5201 proto tcp comment 'iperf3 TCP'
ufw allow from 192.168.10.0/24 to any port 5201 proto udp comment 'iperf3 UDP'
ufw logging on
ufw --force enable
ufw status verbose

echo "[4/6] Servis bannerlari gizleniyor (nginx & BIND9 - UBU-04)..."
if grep -qE '^\s*#?\s*server_tokens' /etc/nginx/nginx.conf; then
    sed -i 's/^\s*#\?\s*server_tokens.*/\tserver_tokens off;/' /etc/nginx/nginx.conf
else
    sed -i '/http {/a \tserver_tokens off;' /etc/nginx/nginx.conf
fi
nginx -t
systemctl reload nginx

cat <<'EOF' > /etc/bind/named.conf.options
options {
    directory "/var/cache/bind";
    version none;
    recursion no;
    allow-query { 192.168.10.0/24; 127.0.0.1; };
    dnssec-validation auto;
    listen-on-v6 { any; };
};
EOF
named-checkconf
systemctl reload named || systemctl reload bind9 || true

echo "[5/6] Kernel sysctl, modprobe ve login/banner sertlestirmesi (UBU-05)..."
cat <<'EOF' > /etc/sysctl.d/99-hardening.conf
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.conf.all.log_martians = 1
net.ipv4.conf.default.log_martians = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.tcp_syncookies = 1
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
fs.protected_hardlinks = 1
fs.protected_symlinks = 1
kernel.sysrq = 0
EOF
sysctl --system

cat <<'EOF' > /etc/modprobe.d/hardening-net.conf
install dccp /bin/true
install sctp /bin/true
install rds /bin/true
install tipc /bin/true
EOF

cat <<'EOF' > /etc/issue
WARNING: Authorized access only. All activity may be monitored and logged.
EOF
cp -f /etc/issue /etc/issue.net

sed -i 's/^UMASK.*/UMASK\t\t027/' /etc/login.defs || true
sed -i 's/^PASS_MIN_DAYS.*/PASS_MIN_DAYS\t1/' /etc/login.defs || true
sed -i 's/^PASS_MAX_DAYS.*/PASS_MAX_DAYS\t90/' /etc/login.defs || true
chmod 600 /etc/ssh/sshd_config /etc/ssh/sshd_config.d/99-hardening.conf || true

echo "[6/6] iperf3 sunucusu ve dinleyen portlar dogrulaniyor..."
pgrep -x iperf3 >/dev/null || iperf3 -s -D
ss -tulnp
fail2ban-client status sshd || true
echo "=== UBUNTU-DMZ SERTLESTIRME TAMAMLANDI: $(date -Is) ==="
} > "$OUT_LOG" 2>&1
