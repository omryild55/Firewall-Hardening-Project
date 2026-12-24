/* Firewall Hardening Workbench — Frontend Client (connects to Python REST API) */

const TEXT = {
  tr: {
    title: "pfSense CE 2.9.2 & Ubuntu DMZ — Firewall Sertleştirme Laboratuvarı",
    desc: "İzole VMware ortamında toplanan gerçek kanıtları inceleyin, pfSense ve UFW kurallarını Python API üzerinden canlı test edin.",
    tabs: ["Genel Bakış & Mimari", "Ağ Simülatörü", "Firewall & DMZ Kuralları", "Kanıt Gezgini (Canlı)", "Risk Matrisi (1–25)", "Sanal Lab (VMware 4 VM)"],
    heroBadge: "CANLI SANAL LAB",
    heroTitle: "4 Sanal Makineli Canlı VMware Simülasyonu (pfSense · Linux Mint · Ubuntu DMZ · Kali)",
    heroSub: "Canlı test yapmak, masaüstlerini ve kuralları sanal makinelerde incelemek için buraya tıklayın",
    heroBtn: "Canlı Testi Aç ▶",
    ovCards: [
      ["Firewall Açık Port", "0 / 1000", "Dış 3→0 | Yetkisiz LAN 2→0"],
      ["1–25 Risk Puanı", "247 → 53", "-%78.5 azalma (0 Kritik, 0 Yüksek)"],
      ["Ubuntu Lynis 3.1.6", "56 → 71", "+15 puan (UFW & fail2ban aktif)"],
      ["SYN Engel & TCP Hızı", "%96 / 728 Mbps", "9/200 SA | %0 UDP kayıp"],
    ],
    ovArchH: "İzole Laboratuvar Mimarisi ve IP Planı",
    ovArchP: "Tüm tarama ve paket testleri DHCP ve Windows host adaptörü kapatılmış izole VMnet2, VMnet3 ve VMnet4 ağlarında yürütüldü. VMnet8 (NAT) yalnızca kontrollü paket güncellemeleri için ayrıldı.",
    ovVmTh: ["Makine", "Kaynak", "Ağ / IP", "Rol"],
    ovVmRows: [
      ["pfSense-CE 2.9.2", "2 vCPU / 2 GB", "OPT1 .30.1 | LAN .10.1 | DMZ .20.1", "Çevre güvenlik duvarı ve yönlendirici"],
      ["Ubuntu-DMZ 26.04", "2 vCPU / 2 GB", "VMnet3 — 192.168.20.10/24", "HTTP (80), DNS (53), SSH (22), iperf3, Lynis"],
      ["Kali-Test 2026.2", "2 vCPU / 4 GB", "VMnet4 .30.100 / VMnet2 .10.100", "Dış ve iç saldırgan / ölçüm istemcisi"],
      ["LinuxMint-Mgmt", "2 vCPU / 2 GB", "VMnet2 — 192.168.10.10/24", "Tek yetkili yönetim (WebGUI 443 & Ed25519 SSH)"],
    ],
    ovPerfH: "Performans ve Kontrollü SYN Ölçümleri (Sabit Koşullar)",
    ovPerfTh: ["Deney", "Öncesi (26 Kas)", "Sonrası (27 Kas)", "Yorum"],
    ovPerfRows: [
      ["iperf3 TCP (15s)", "718 / 717 Mbps (38 retr)", "728 / 726 Mbps (72 retr)", "Sıkı kurallar hızı düşürmedi"],
      ["iperf3 UDP (100M)", "%0 kayıp (0.202 ms jitter)", "%0 kayıp (0.025 ms jitter)", "Sıfır kayıp korundu"],
      ["ping RTT (20×56B)", "0.776 ms (0.386–1.319)", "1.607 ms (0.891–3.797)", "<2 ms düşük gecikme"],
      ["hping3 SYN (200 pkt)", "200/200 SA (%0 kayıp)", "9/200 SA (%96 kayıp)", "OPT1 hız sınırı devrede"],
    ],
    ovTopoH: "Ağ Topolojisi", ovChartH: "Öncesi / Sonrası Karşılaştırma Grafiği",
    zoomHint: "Büyütmek için görsele tıklayın",
    openNewTab: "Yeni Sekme",
    exposedWord: "GÜVENLİK AÇIĞI — SALDIRGAN GEÇTİ (RİSK)",
    bannerBase: "<strong>UYARI — Varsayılan (Korumasız) Durum:</strong> pfSense WebGUI dış ağa ve tüm LAN'a açık (<code>53, 80, 443</code>), OPT1 SYN hız sınırı yok, Ubuntu UFW &amp; fail2ban kapalı (<code>Risk: 247 — 5 Kritik, 9 Yüksek</code>).",
    bannerHard: "<strong>KORUMALI — Sertleştirilmiş Durum:</strong> Firewall dış/yetkisiz açık port <code>0/1000</code>, WebGUI yalnız <code>192.168.10.10</code>, OPT1 SYN hız sınırı <code>%96</code> blok, DMZ→LAN engelli (<code>Risk: 53 — 0 Kritik, 0 Yüksek</code>).",
    stBefore: "1. Sertleştirme Öncesi (Varsayılan)", stAfter: "2. Sertleştirme Sonrası (Korumalı)",
    schematic: "Ağ Şeması ve Canlı Paket Yolu", schematicSub: "POST /api/simulate (Python kural motoru)",
    sgWan1: "WAN — VMnet8 (NAT)", sgWan2: "Yalnız paket güncelleme",
    sgOpt1: "SİMÜLE WAN (VMnet4)", sgFw1: "GÜVENLİK DUVARI", sgDmz1: "DMZ SUNUCU (VMnet3)",
    sgMint1: "LAN — YETKİLİ YÖNETİM (VMnet2)", sgMint2: "WebGUI 443 ve Ed25519 SSH tek yetkili",
    sgLank1: "LAN — YETKİSİZ / TEST (VMnet2)", sgLank2: "İç ağ tarama, brute-force & iperf3",
    fwHard: "Durum: Sertleştirilmiş", fwBase: "Durum: Varsayılan (Açık)",
    dmzHard: "UFW Aktif | Lynis 71/100", dmzBase: "UFW Kapalı | Lynis 56/100",
    customSum: "Kendi Paketini Test Et (Özel İstek / SYN Burst)",
    fSrc: "Kaynak", fDst: "Hedef", fProto: "Protokol ve Port", fRate: "Trafik Türü",
    optS: "Tek Paket", optB: "SYN Burst (200 paket @ 20/sn)", btnCustom: "Paketi Gönder",
    lblTests: "Doğrulanmış Test Senaryoları (1–8)", btnCompare: "Tümünü Karşılaştır",
    lblTerm: "Simülasyon ve Gerçek Lab Çıktısı", lblLog: "Canlı Sunucu Denetim Kayıtları (/api/logs)",
    exportJson: "JSON Rapor İndir",
    rPfsH: "pfSense CE 2.9.2 — Öncesi ve Sonrası", rUbuH: "Ubuntu Server 26.04.1 LTS (DMZ) — Yapılan Ayarlar",
    rTh: ["Bölüm / Arayüz", "Sertleştirme Öncesi", "Sertleştirme Sonrası"],
    rImg1H: "OPT1 (Simüle WAN) Kural Ekran Görüntüsü", rImg2H: "OPT2 (DMZ) Kural Ekran Görüntüsü",
    evH: "Canlı Kanıt Klasör Gezgini (evidence/)", evDownload: "Ham Dosyayı Aç / İndir",
    rkH: "1–25 Standart Risk Matrisi (Olasılık × Etki)", rkBtns: ["Tümü (16)", "pfSense (11)", "Ubuntu (5)"],
    rkTh: ["ID", "Sistem", "Kontrol", "Öncesi", "Sonrası", "Fark", "Kanıt"],
    sev: { c: "Kritik", h: "Yüksek", m: "Orta", l: "Düşük" },
    total: (n) => `TOPLAM (${n} kontrol)`,
    vWord: { PASS: "İZİN VERİLDİ (PASS)", BLOCK: "ENGELLENDİ (DROP)", RATE_LIMITED: "HIZ SINIRINA TAKILDI", CLOSED: "PORT KAPALI", AUDIT: "DENETİM" },
    metrics: (h) => h
      ? `<span>FW Açık Port: <strong class="c-ok">0/1000</strong></span><span>DMZ Dış: <strong class="c-ok">1 (80)</strong></span><span>Risk: <strong class="c-ok">53 (-%78.5)</strong></span><span>Lynis: <strong class="c-ok">71/100</strong></span>`
      : `<span>FW Açık Port: <strong class="c-bad">3 (53,80,443)</strong></span><span>DMZ Dış: <strong class="c-bad">3 (22,53,80)</strong></span><span>Risk: <strong class="c-bad">247 (5 Kritik)</strong></span><span>Lynis: <strong class="c-bad">56/100</strong></span>`,
    pfsRows: [
      ["Yönetim & Parola", "Varsayılan parola, HTTP 80 yönlendirmesi açık, Anti-Lockout açık", "Güçlü parola, yalnız HTTPS 443, HTTP 80 kapalı, Anti-Lockout en son kapatıldı"],
      ["SSH & sshguard", "SSH kapalı; sshguard varsayılan", "SSH kapalı (PFS-04); sshguard 30/120s/1800s + Pass list <code>192.168.10.10</code>"],
      ["Unbound DNS (53)", "Tüm arayüzlerde (OPT1, OPT2, LAN) açık", "Yalnız <code>LAN + Localhost</code>; Outgoing = WAN"],
      ["OPT1 (SimWAN)", "Geçici <code>Pass Any -&gt; Any</code>", "1) <code>Pass TCP OPT1 -&gt; 192.168.20.10:80</code> (max-src-states 20, conn-rate 15/10s, log)<br>2) <code>Block Any -&gt; Any</code> (Dis Engel, log)"],
      ["OPT2 (DMZ)", "Geçici <code>Pass OPT2 -&gt; Any</code>", "1) <code>Block DMZ -&gt; LAN</code> (log)<br>2) <code>Block DMZ -&gt; This Firewall</code> (log)<br>3) Kontrollü çıkış (443, 53, 123)<br>4) <code>Block All Other DMZ</code> (log)"],
      ["LAN (VMnet2)", "<code>Default allow LAN to any</code> + Anti-Lockout", "1) <code>Pass 192.168.10.10 -&gt; 10.1:443</code><br>2) <code>Block LAN -&gt; This Firewall</code><br>3) <code>10.10 -&gt; DMZ:22</code>; <code>LAN -&gt; DMZ:80,53,5201,ICMP</code><br>4) <code>Block Any</code> (log)"]
    ],
    ubuRows: [
      ["UFW (Host Firewall)", "Kapalı (997 port RST dönüyor)", "Aktif (<code>default deny incoming</code>): 80/tcp, LAN→53, <code>192.168.10.10→22</code>, LAN→5201"],
      ["SSH & Fail2ban", "Parolalı giriş açık, fail2ban yok", "Ed25519 anahtar zorunlu, <code>PermitRootLogin no</code>, <code>AllowUsers omer</code>, <code>MaxAuthTries 3</code> + fail2ban"],
      ["Banner Gizleme", "<code>nginx/1.28.3</code> ve <code>BIND 9.20.24</code> görünür", "<code>server_tokens off</code> (<code>Server: nginx</code>), <code>version none; recursion no;</code>"],
      ["Paket & Çekirdek", "183 eski paket, varsayılan sysctl", "183 güncellendi (<code>open-vm-tools</code> hold), <code>tcp_syncookies=1</code>, <code>rp_filter=1</code>, <code>dccp/sctp/rds/tipc</code> kapalı"],
      ["Lynis 3.1.6", "56/100 (2 uyarı, 49 öneri)", "71/100 (+15 puan; 1 uyarı, 28 öneri)"]
    ]
  },
  en: {
    title: "pfSense CE 2.9.2 & Ubuntu DMZ — Firewall Hardening Workbench",
    desc: "Browse real VMware lab artifacts on disk and test pfSense + UFW firewall rules live against the Python simulation API.",
    tabs: ["Overview & Architecture", "Network Simulator", "Hardening Rules", "Evidence Explorer (Live)", "Risk Matrix (1–25)", "Virtual Lab (VMware 4 VMs)"],
    heroBadge: "LIVE VIRTUAL LAB",
    heroTitle: "Interactive 4-VM VMware Digital Twin (pfSense · Linux Mint · Ubuntu DMZ · Kali)",
    heroSub: "Click here to launch live virtual machines, inspect desktops, and run real firewall tests",
    heroBtn: "Launch Live Lab ▶",
    ovCards: [
      ["Firewall Open Ports", "0 / 1000", "SimWAN 3→0 | Unauth LAN 2→0"],
      ["1–25 Risk Score", "247 → 53", "-78.5% reduction (0 Crit, 0 High)"],
      ["Ubuntu Lynis 3.1.6", "56 → 71", "+15 pts (UFW & fail2ban active)"],
      ["SYN Block & TCP", "96% / 728 Mbps", "9/200 SA | 0% UDP loss"],
    ],
    ovArchH: "Isolated Lab Architecture & IP Plan",
    ovArchP: "All scans and packet probes ran strictly inside isolated host-only networks (VMnet2, VMnet3, VMnet4) with DHCP and Windows host adapters disabled. VMnet8 (NAT) was reserved for controlled updates only.",
    ovVmTh: ["VM", "Resources", "Network / IP", "Role"],
    ovVmRows: [
      ["pfSense-CE 2.9.2", "2 vCPU / 2 GB", "OPT1 .30.1 | LAN .10.1 | DMZ .20.1", "Perimeter firewall & router"],
      ["Ubuntu-DMZ 26.04", "2 vCPU / 2 GB", "VMnet3 — 192.168.20.10/24", "HTTP (80), DNS (53), SSH (22), iperf3, Lynis"],
      ["Kali-Test 2026.2", "2 vCPU / 4 GB", "VMnet4 .30.100 / VMnet2 .10.100", "External & internal audit / benchmark VM"],
      ["LinuxMint-Mgmt", "2 vCPU / 2 GB", "VMnet2 — 192.168.10.10/24", "Authorized management (WebGUI 443 & Ed25519 SSH)"],
    ],
    ovPerfH: "Performance & Controlled SYN Benchmarks (Constant Conditions)",
    ovPerfTh: ["Test", "Before (26 Nov)", "After (27 Nov)", "Notes"],
    ovPerfRows: [
      ["iperf3 TCP (15s)", "718 / 717 Mbps (38 retr)", "728 / 726 Mbps (72 retr)", "Strict rules preserved throughput"],
      ["iperf3 UDP (100M)", "0% loss (0.202 ms jitter)", "0% loss (0.025 ms jitter)", "Zero packet loss preserved"],
      ["ping RTT (20×56B)", "0.776 ms (0.386–1.319)", "1.607 ms (0.891–3.797)", "Low latency (<2 ms)"],
      ["hping3 SYN (200 pkts)", "200/200 SA (0% loss)", "9/200 SA (96% loss)", "OPT1 rate-limit active"],
    ],
    ovTopoH: "Network Topology", ovChartH: "Before / After Comparison Chart",
    zoomHint: "Click image to enlarge",
    openNewTab: "New Tab",
    exposedWord: "EXPOSED — ATTACKER PASSED (RISK)",
    bannerBase: "<strong>WARNING — Default (Exposed) State:</strong> pfSense WebGUI exposed to external &amp; all LAN (<code>53, 80, 443</code>), no OPT1 SYN rate-limit, Ubuntu UFW &amp; fail2ban inactive (<code>Risk: 247 — 5 Critical, 9 High</code>).",
    bannerHard: "<strong>PROTECTED — Hardened State:</strong> Firewall external/unauth open ports <code>0/1000</code>, WebGUI restricted to <code>192.168.10.10</code>, OPT1 SYN rate-limit <code>96%</code> block, DMZ→LAN blocked (<code>Risk: 53 — 0 Critical, 0 High</code>).",
    stBefore: "1. Before Hardening (Default)", stAfter: "2. After Hardening (Secured)",
    schematic: "Network Schematic & Live Packet Path", schematicSub: "POST /api/simulate (Python rule engine)",
    sgWan1: "WAN — VMnet8 (NAT)", sgWan2: "OS updates only",
    sgOpt1: "SIMULATED WAN (VMnet4)", sgFw1: "FIREWALL", sgDmz1: "DMZ SERVER (VMnet3)",
    sgMint1: "LAN — AUTHORIZED MGMT (VMnet2)", sgMint2: "Only allowed WebGUI 443 & Ed25519 SSH",
    sgLank1: "LAN — INTERNAL TEST (VMnet2)", sgLank2: "Internal scan, brute-force & iperf3",
    fwHard: "State: Hardened", fwBase: "State: Default (Exposed)",
    dmzHard: "UFW Active | Lynis 71/100", dmzBase: "UFW Off | Lynis 56/100",
    customSum: "Test a Custom Packet (Single Probe / SYN Burst)",
    fSrc: "Source", fDst: "Destination", fProto: "Protocol & Port", fRate: "Traffic Pattern",
    optS: "Single Packet", optB: "SYN Burst (200 pkts @ 20/s)", btnCustom: "Send Packet",
    lblTests: "Verified Test Scenarios (1–8)", btnCompare: "Compare All 8",
    lblTerm: "Simulation & Real Lab Output", lblLog: "Live Backend Audit Log (/api/logs)",
    exportJson: "Export JSON Report",
    rPfsH: "pfSense CE 2.9.2 — Before vs. After", rUbuH: "Ubuntu Server 26.04.1 LTS (DMZ) — Hardening",
    rTh: ["Component / Interface", "Before Hardening", "After Hardening"],
    rImg1H: "OPT1 (SimWAN) Rule Screenshot", rImg2H: "OPT2 (DMZ) Rule Screenshot",
    evH: "Live Evidence Directory Explorer (evidence/)", evDownload: "Open / Download Raw File",
    rkH: "1–25 Standard Risk Matrix (Probability × Impact)", rkBtns: ["All (16)", "pfSense (11)", "Ubuntu (5)"],
    rkTh: ["ID", "System", "Control", "Before", "After", "Delta", "Evidence"],
    sev: { c: "Critical", h: "High", m: "Medium", l: "Low" },
    total: (n) => `TOTAL (${n} controls)`,
    vWord: { PASS: "ALLOWED (PASS)", BLOCK: "BLOCKED (DROP)", RATE_LIMITED: "RATE-LIMITED", CLOSED: "CLOSED", AUDIT: "AUDIT" },
    metrics: (h) => h
      ? `<span>FW Open Ports: <strong class="c-ok">0/1000</strong></span><span>DMZ Ext: <strong class="c-ok">1 (80)</strong></span><span>Risk: <strong class="c-ok">53 (-78.5%)</strong></span><span>Lynis: <strong class="c-ok">71/100</strong></span>`
      : `<span>FW Open Ports: <strong class="c-bad">3 (53,80,443)</strong></span><span>DMZ Ext: <strong class="c-bad">3 (22,53,80)</strong></span><span>Risk: <strong class="c-bad">247 (5 Crit)</strong></span><span>Lynis: <strong class="c-bad">56/100</strong></span>`,
    pfsRows: [
      ["Admin & Password", "Default password, HTTP 80 redirect on, Anti-Lockout on", "Strong password, HTTPS 443 only, HTTP 80 off, Anti-Lockout disabled last"],
      ["SSH & sshguard", "SSH disabled; default sshguard", "SSH disabled (PFS-04); sshguard 30/120s/1800s + Pass list <code>192.168.10.10</code>"],
      ["Unbound DNS (53)", "Listening on all interfaces (OPT1, OPT2, LAN)", "Bound strictly to <code>LAN + Localhost</code>; Outgoing = WAN"],
      ["OPT1 (SimWAN)", "Temporary <code>Pass Any -&gt; Any</code>", "1) <code>Pass TCP OPT1 -&gt; 192.168.20.10:80</code> (max-src-states 20, conn-rate 15/10s, log)<br>2) <code>Block Any -&gt; Any</code> (Dis Engel, log)"],
      ["OPT2 (DMZ)", "Temporary <code>Pass OPT2 -&gt; Any</code>", "1) <code>Block DMZ -&gt; LAN</code> (log)<br>2) <code>Block DMZ -&gt; This Firewall</code> (log)<br>3) Controlled updates (443, 53, 123)<br>4) <code>Block All Other DMZ</code> (log)"],
      ["LAN (VMnet2)", "<code>Default allow LAN to any</code> + Anti-Lockout", "1) <code>Pass 192.168.10.10 -&gt; 10.1:443</code><br>2) <code>Block LAN -&gt; This Firewall</code><br>3) <code>10.10 -&gt; DMZ:22</code>; <code>LAN -&gt; DMZ:80,53,5201,ICMP</code><br>4) <code>Block Any</code> (log)"]
    ],
    ubuRows: [
      ["UFW (Host Firewall)", "Inactive (997 closed ports send RST)", "Active (<code>default deny incoming</code>): 80/tcp, LAN→53, <code>192.168.10.10→22</code>, LAN→5201"],
      ["SSH & Fail2ban", "Password auth enabled, no fail2ban", "Ed25519 key-only, <code>PermitRootLogin no</code>, <code>AllowUsers omer</code>, <code>MaxAuthTries 3</code> + fail2ban"],
      ["Banner Hiding", "<code>nginx/1.28.3</code> and <code>BIND 9.20.24</code> exposed", "<code>server_tokens off</code> (<code>Server: nginx</code>), <code>version none; recursion no;</code>"],
      ["Packages & Kernel", "183 upgradable packages, default sysctl", "183 updated (<code>open-vm-tools</code> held), <code>tcp_syncookies=1</code>, <code>rp_filter=1</code>, <code>dccp/sctp/rds/tipc</code> blocked"],
      ["Lynis 3.1.6", "56/100 (2 warnings, 49 suggestions)", "71/100 (+15 pts; 1 warning, 28 suggestions)"]
    ]
  }
};

const SCENARIO_LABELS = {
  "S1-A": { tr: "Dış ağdan Firewall ve DMZ port taraması (nmap)", en: "External port scan from SimWAN (nmap)" },
  "S1-B": { tr: "İç ağdan yetkisiz port taraması (nmap)", en: "Unauthorized internal LAN port scan (nmap)" },
  "S2": { tr: "Yetkisiz bilgisayardan WebGUI erişim denemesi (443/80/22)", en: "Unauthorized WebGUI & SSH access attempt (443/80/22)" },
  "S3": { tr: "10 kez arka arkaya şifre denemesi (Brute-Force)", en: "10x consecutive login brute-force test" },
  "S4-A": { tr: "200 paketlik kontrollü SYN yükü (hping3 hız sınırı)", en: "Controlled 200-packet SYN burst (hping3 rate-limit)" },
  "S4-B": { tr: "Ağ hızı ve gecikme testi (iperf3 & ping)", en: "Bandwidth & latency benchmark (iperf3 & ping)" },
  "S5": { tr: "Ubuntu sistem denetimi (Lynis) ve 1–25 Risk Puanı", en: "Ubuntu Lynis audit & 1–25 Risk Score" },
  "S6": { tr: "Yetkili yönetici erişimi & DMZ'den LAN'a sıçrama engeli", en: "Authorized admin access & DMZ→LAN block" }
};

const SCENARIO_BADGES = {
  "S1-A": { baseline: { cls: "tag-block", tr: "3+3 AÇIK", en: "3+3 OPEN" }, hardened: { cls: "tag-pass", tr: "FW 0 / DMZ 1", en: "FW 0 / DMZ 1" } },
  "S1-B": { baseline: { cls: "tag-block", tr: "2+3 AÇIK", en: "2+3 OPEN" }, hardened: { cls: "tag-pass", tr: "FW 0 / DMZ 2", en: "FW 0 / DMZ 2" } },
  "S2":   { baseline: { cls: "tag-block", tr: "WebGUI AÇIK", en: "EXPOSED" }, hardened: { cls: "tag-pass", tr: "ENGELLENDİ", en: "BLOCKED" } },
  "S3":   { baseline: { cls: "tag-rate",  tr: "30 DENEME", en: "30 TRIES" }, hardened: { cls: "tag-pass", tr: "3 DENEME + BAN", en: "3 TRIES + BAN" } },
  "S4-A": { baseline: { cls: "tag-block", tr: "%0 ENGEL", en: "0% BLOCK" }, hardened: { cls: "tag-rate", tr: "%96 LİMİT", en: "96% LIMIT" } },
  "S4-B": { baseline: { cls: "tag-neutral", tr: "718 Mbps", en: "718 Mbps" }, hardened: { cls: "tag-pass", tr: "728 Mbps OK", en: "728 Mbps OK" } },
  "S5":   { baseline: { cls: "tag-block", tr: "56/100 · RİSK 247", en: "56/100 · RISK 247" }, hardened: { cls: "tag-pass", tr: "71/100 · RİSK 53", en: "71/100 · RISK 53" } },
  "S6":   { baseline: { cls: "tag-block", tr: "DMZ→LAN AÇIK", en: "UNISOLATED" }, hardened: { cls: "tag-pass", tr: "İZİNLİ + İZOLE", en: "OK + ISOLATED" } }
};

const ATTACK_SCENARIOS = new Set(["S1-A", "S1-B", "S2", "S3", "S4-A"]);

let lang = (navigator.language || "").toLowerCase().startsWith("tr") ? "tr" : "en";
let mode = "hardened";
let curScenario = "S1-A";
let riskFilter = "ALL";
let topoData = null;
let riskData = null;
let evidenceData = null;
let activeFolder = null;

function xy(ip) {
  if (ip === "192.168.30.100") return [93, 192];
  if (ip === "192.168.20.10") return [646, 192];
  if (ip === "192.168.10.10") return [207, 342];
  if (ip === "192.168.10.100") return [532, 342];
  return [370, 192];
}

function animateFlow(src, dst, verdict, isRiskPass = false) {
  document.querySelectorAll(".wire").forEach(w => w.classList.remove("wire-pass", "wire-block", "wire-rate"));
  const cls = isRiskPass ? "wire-block" : (verdict === "PASS" ? "wire-pass" : (verdict === "RATE_LIMITED" ? "wire-rate" : "wire-block"));
  const ids = [];
  if (src === "192.168.30.100" || dst === "192.168.30.100") ids.push("w-opt1");
  if (src === "192.168.20.10" || dst === "192.168.20.10") ids.push("w-opt2");
  if (src === "192.168.10.10" || dst === "192.168.10.10") ids.push("w-mint");
  if (src === "192.168.10.100" || dst === "192.168.10.100") ids.push("w-lankali");
  ids.forEach(i => { const el = document.getElementById(i); if (el) el.classList.add(cls); });

  const dot = document.getElementById("pkt-dot");
  const drop = document.getElementById("drop-mark");
  drop.setAttribute("x", "-60");
  const [sx, sy] = xy(src);
  const [fx, fy] = [370, 192];
  const [dx, dy] = (verdict === "BLOCK" || verdict === "CLOSED") ? [fx, fy] : xy(dst);
  dot.setAttribute("fill", isRiskPass ? "#e5534b" : (verdict === "PASS" ? "#57ab5a" : (verdict === "RATE_LIMITED" ? "#c69026" : "#e5534b")));

  let step = 0, total = 22;
  const iv = setInterval(() => {
    step++;
    const t = step / total;
    const x = t <= 0.5 ? sx + (fx - sx) * (t * 2) : fx + (dx - fx) * ((t - 0.5) * 2);
    const y = t <= 0.5 ? sy + (fy - sy) * (t * 2) : fy + (dy - fy) * ((t - 0.5) * 2);
    dot.setAttribute("cx", x);
    dot.setAttribute("cy", y);
    if (step >= total) {
      clearInterval(iv);
      if (verdict === "BLOCK" || verdict === "CLOSED") {
        drop.setAttribute("x", "370");
        drop.setAttribute("y", "134");
      }
    }
  }, 16);
}

async function refreshLogs() {
  const res = await fetch("/api/logs?limit=12");
  const data = await res.json();
  const lines = data.events.map(e => `${e.timestamp} [${e.type}] ${e.summary}`);
  document.getElementById("log-box").textContent = lines.join("\n") || "(no events yet)";
}

function renderTestList() {
  if (!topoData) return;
  const box = document.getElementById("test-list");
  box.innerHTML = topoData.scenarios.map((sc, idx) => {
    const lbl = SCENARIO_LABELS[sc.id] ? SCENARIO_LABELS[sc.id][lang] : sc.name;
    const act = sc.id === curScenario ? " active" : "";
    const bInfo = SCENARIO_BADGES[sc.id] ? SCENARIO_BADGES[sc.id][mode] : null;
    const bCls = bInfo ? bInfo.cls : "tag-neutral";
    const bTxt = bInfo ? bInfo[lang] : sc.id;
    return `<button class="test-item${act}" onclick="runScenario('${sc.id}')">
      <span><span class="t-name">${idx + 1}. ${lbl}</span><span class="t-sub">${sc.command}</span></span>
      <span class="tag ${bCls}">${bTxt}</span>
    </button>`;
  }).join("");
}

async function runScenario(id) {
  curScenario = id;
  renderTestList();
  const resp = await fetch("/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode, scenario_id: id })
  });
  const data = await resp.json();
  const probes = data.probe_results || [];
  const first = probes[0];
  const verdict = first ? first.verdict : "AUDIT";
  const src = first ? first.src_ip : data.scenario.src_ip;
  const dst = first ? first.dst_ip : data.scenario.src_ip;

  const isRiskPass = mode === "baseline" && ATTACK_SCENARIOS.has(id) && verdict === "PASS";
  animateFlow(src, dst, verdict, isRiskPass);
  const expBox = document.getElementById("explain-box");
  const stCls = isRiskPass
    ? "st-block"
    : (verdict === "PASS" ? "st-pass" : (verdict === "RATE_LIMITED" ? "st-rate" : (verdict === "AUDIT" ? (mode === "baseline" ? "st-block" : "st-pass") : "st-block")));
  expBox.className = "explain-box " + stCls;
  document.getElementById("explain-title").textContent = isRiskPass
    ? `${id} — ${TEXT[lang].exposedWord}`
    : `${id} — ${TEXT[lang].vWord[verdict] || verdict}`;
  document.getElementById("explain-body").textContent = data.real_lab_output;
  document.getElementById("explain-meta").textContent = first ? `${lang === "tr" ? "Eşleşen Kural" : "Matched Rule"}: ${first.matched_rule}` : `Command: ${data.scenario.command}`;

  document.getElementById("lbl-ev-file").textContent = (data.scenario.evidence || [])[0] || "";
  const lines = [
    `$ ${data.scenario.command}`,
    `Mode: ${mode.toUpperCase()}`,
    "",
    ...probes.map(p => `[${p.verdict}] ${p.src_ip} -> ${p.dst_ip}:${p.port}/${p.proto} | ${p.banner}`),
    "",
    `Real Lab Evidence: ${data.real_lab_output}`
  ];
  document.getElementById("term-box").textContent = lines.join("\n");
  refreshLogs();
}

async function runCustom() {
  const src = document.getElementById("in-src").value;
  const dst = document.getElementById("in-dst").value;
  const proto = document.getElementById("in-proto").value;
  const port = Number(document.getElementById("in-port").value || 0);
  const isBurst = document.getElementById("in-rate").value === "burst";
  const resp = await fetch("/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode, src_ip: src, dst_ip: dst, proto, port, pps: isBurst ? 20 : 1, count: isBurst ? 200 : 1 })
  });
  const res = await resp.json();
  animateFlow(src, dst, res.verdict);
  const expBox = document.getElementById("explain-box");
  expBox.className = "explain-box " + (res.verdict === "PASS" ? "st-pass" : (res.verdict === "RATE_LIMITED" ? "st-rate" : "st-block"));
  document.getElementById("explain-title").textContent = `${src} → ${dst}:${port}/${proto.toUpperCase()} — ${TEXT[lang].vWord[res.verdict] || res.verdict}`;
  document.getElementById("explain-body").textContent = `${res.stage} — ${res.banner}`;
  document.getElementById("explain-meta").textContent = `${lang === "tr" ? "Eşleşen Kural" : "Matched Rule"}: ${res.matched_rule}`;
  document.getElementById("lbl-ev-file").textContent = "POST /api/simulate";
  document.getElementById("term-box").textContent = JSON.stringify(res, null, 2);
  refreshLogs();
}

async function runCompareAll() {
  const resp = await fetch("/api/scenarios/compare");
  const data = await resp.json();
  const lines = [lang === "tr" ? "=== TÜM 8 SENARYO: ÖNCESİ vs SONRASI ===\n" : "=== ALL 8 SCENARIOS: BEFORE vs AFTER ===\n"];
  data.scenarios.forEach((sc, i) => {
    lines.push(`${i + 1}. [${sc.id}] ${sc.name}\n   Before : ${sc.baseline.real_lab_output}\n   After  : ${sc.hardened.real_lab_output}\n`);
  });
  document.getElementById("lbl-ev-file").textContent = "GET /api/scenarios/compare";
  document.getElementById("term-box").textContent = lines.join("\n");
  refreshLogs();
}

function renderEvidence() {
  if (!evidenceData) return;
  const kb = (evidenceData.total_bytes / 1024).toFixed(1);
  document.getElementById("ev-meta").textContent = `${evidenceData.total_files} files (${kb} KB) — ${evidenceData.folders.length} folders`;
  if (!activeFolder && evidenceData.folders.length) activeFolder = evidenceData.folders[0].name;

  document.getElementById("ev-folders").innerHTML = evidenceData.folders.map(f => {
    const act = f.name === activeFolder ? " active" : "";
    return `<button class="folder-pill${act}" onclick="selectFolder('${f.name}')">${f.name} (${f.file_count})</button>`;
  }).join("");

  const cur = evidenceData.folders.find(f => f.name === activeFolder);
  if (!cur) return;
  document.getElementById("ev-file-list").innerHTML = cur.files.map(file => {
    const sz = file.size >= 1024 ? `${(file.size / 1024).toFixed(1)} KB` : `${file.size} B`;
    return `<button class="ev-file-btn" onclick="openEvidenceFile('${file.path}', '${file.kind}', this)">
      <span>${file.path.replace(cur.name + "/", "")}</span>
      <span class="ev-file-size">${sz}</span>
    </button>`;
  }).join("");
}

function selectFolder(name) {
  activeFolder = name;
  renderEvidence();
}

async function openEvidenceFile(relPath, kind, btn) {
  document.querySelectorAll(".ev-file-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  document.getElementById("ev-viewer-name").textContent = `evidence/${relPath}`;
  const dl = document.getElementById("ev-download-link");
  dl.href = `/api/evidence/file?path=${encodeURIComponent(relPath)}&raw=1`;
  dl.style.display = "inline";
  const body = document.getElementById("ev-viewer-body");

  if (kind === "image") {
    body.innerHTML = `<img src="/api/evidence/file?path=${encodeURIComponent(relPath)}&raw=1" alt="evidence/${relPath}" /><div class="ev-img-hint">${TEXT[lang].zoomHint}</div>`;
    refreshLogs();
    return;
  }
  if (kind === "binary") {
    body.textContent = lang === "tr"
      ? `İkili dosya (${relPath}). Sağ üstteki bağlantıdan indirebilir veya açabilirsiniz (.pcap / .xlsx / .docx).`
      : `Binary artifact (${relPath}). Use the link above to open or download (.pcap / .xlsx / .docx).`;
    return;
  }
  const resp = await fetch(`/api/evidence/file?path=${encodeURIComponent(relPath)}`);
  const info = await resp.json();
  body.textContent = info.content || "(empty)";
  refreshLogs();
}

function renderRisk(filter) {
  riskFilter = filter;
  if (!riskData) return;
  const L = TEXT[lang];
  const rows = riskData.controls.filter(c => filter === "ALL" || c.target === filter);
  let sPre = 0, sPost = 0;
  const badge = (v) => {
    if (v >= 17) return `<span class="tag tag-block">${v} ${L.sev.c}</span>`;
    if (v >= 10) return `<span class="tag tag-rate">${v} ${L.sev.h}</span>`;
    if (v >= 5) return `<span class="tag tag-neutral">${v} ${L.sev.m}</span>`;
    return `<span class="tag tag-pass">${v} ${L.sev.l}</span>`;
  };
  let html = rows.map(c => {
    sPre += c.pre_score; sPost += c.post_score;
    return `<tr><td><b>${c.id}</b></td><td>${c.target}</td><td>${c.title}</td><td>${c.pre_p}×${c.pre_i} = ${badge(c.pre_score)}</td><td>${c.post_p}×${c.post_i} = ${badge(c.post_score)}</td><td style="color:var(--green);font-weight:700;">${c.delta}</td><td><code>${c.evidence}</code></td></tr>`;
  }).join("");
  const pct = ((sPre - sPost) / sPre * 100).toFixed(1);
  html += `<tr style="background:var(--bg);font-weight:700;"><td colspan="3">${L.total(rows.length)}</td><td style="color:var(--red);">${sPre}</td><td style="color:var(--green);">${sPost}</td><td style="color:var(--green);">-${sPre - sPost} (-${pct}%)</td><td><code>evidence/03-Hardening/risk-assessment.xlsx</code></td></tr>`;
  document.getElementById("rk-tb").innerHTML = html;
}

function renderStaticContent() {
  const L = TEXT[lang];
  document.getElementById("overview-strip").innerHTML = L.ovCards.map(c =>
    `<div class="stat-card"><div class="s-lbl">${c[0]}</div><div class="s-val">${c[1]}</div><div class="s-sub">${c[2]}</div></div>`
  ).join("");
  document.getElementById("ov-vm-th").innerHTML = L.ovVmTh.map(h => `<th>${h}</th>`).join("");
  document.getElementById("ov-vm-tb").innerHTML = L.ovVmRows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td><code>${r[2]}</code></td><td>${r[3]}</td></tr>`).join("");
  document.getElementById("ov-perf-th").innerHTML = L.ovPerfTh.map(h => `<th>${h}</th>`).join("");
  document.getElementById("ov-perf-tb").innerHTML = L.ovPerfRows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td style="color:var(--green);font-weight:600;">${r[2]}</td><td>${r[3]}</td></tr>`).join("");
  document.getElementById("r-pfs-th").innerHTML = L.rTh.map(h => `<th>${h}</th>`).join("");
  document.getElementById("r-pfs-tb").innerHTML = L.pfsRows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("");
  document.getElementById("r-ubu-th").innerHTML = L.rTh.map(h => `<th>${h}</th>`).join("");
  document.getElementById("r-ubu-tb").innerHTML = L.ubuRows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("");
  document.getElementById("rk-th").innerHTML = L.rkTh.map(h => `<th>${h}</th>`).join("");
}

function setLang(l) {
  lang = l;
  const L = TEXT[lang];
  document.documentElement.lang = lang;
  document.getElementById("lang-tr").className = "lang-btn" + (lang === "tr" ? " active" : "");
  document.getElementById("lang-en").className = "lang-btn" + (lang === "en" ? " active" : "");
  document.getElementById("ui-title").textContent = L.title;
  document.getElementById("ui-desc").textContent = L.desc;
  const hb = document.getElementById("hero-lab-badge");
  const ht = document.getElementById("hero-lab-title");
  const hs = document.getElementById("hero-lab-sub");
  const hbtn = document.getElementById("hero-lab-btn");
  if (hb) hb.textContent = L.heroBadge;
  if (ht) ht.textContent = L.heroTitle;
  if (hs) hs.textContent = L.heroSub;
  if (hbtn) hbtn.textContent = L.heroBtn;
  L.tabs.forEach((t, i) => { document.getElementById(`nt-${i + 1}`).textContent = t; });
  document.getElementById("ov-arch-h").textContent = L.ovArchH;
  document.getElementById("ov-arch-p").textContent = L.ovArchP;
  document.getElementById("ov-perf-h").textContent = L.ovPerfH;
  document.getElementById("ov-topo-h").textContent = L.ovTopoH;
  document.getElementById("ov-chart-h").textContent = L.ovChartH;
  const z1 = document.getElementById("ov-zoom-1");
  const z2 = document.getElementById("ov-zoom-2");
  const rz1 = document.getElementById("r-zoom-1");
  const rz2 = document.getElementById("r-zoom-2");
  const lbOpen = document.getElementById("lightbox-open");
  if (z1) z1.textContent = L.zoomHint;
  if (z2) z2.textContent = L.zoomHint;
  if (rz1) rz1.textContent = L.zoomHint;
  if (rz2) rz2.textContent = L.zoomHint;
  if (lbOpen) lbOpen.textContent = L.openNewTab;
  document.getElementById("st-before").textContent = L.stBefore;
  document.getElementById("st-after").textContent = L.stAfter;
  document.getElementById("lbl-schematic").textContent = L.schematic;
  document.getElementById("lbl-schematic-sub").textContent = L.schematicSub;
  document.getElementById("sg-wan1").textContent = L.sgWan1;
  document.getElementById("sg-wan2").textContent = L.sgWan2;
  document.getElementById("sg-opt1").textContent = L.sgOpt1;
  document.getElementById("sg-fw1").textContent = L.sgFw1;
  document.getElementById("sg-dmz1").textContent = L.sgDmz1;
  document.getElementById("sg-mint1").textContent = L.sgMint1;
  document.getElementById("sg-mint2").textContent = L.sgMint2;
  document.getElementById("sg-lank1").textContent = L.sgLank1;
  document.getElementById("sg-lank2").textContent = L.sgLank2;
  document.getElementById("lbl-custom-sum").textContent = L.customSum;
  document.getElementById("f-src").textContent = L.fSrc;
  document.getElementById("f-dst").textContent = L.fDst;
  document.getElementById("f-proto").textContent = L.fProto;
  document.getElementById("f-rate").textContent = L.fRate;
  document.getElementById("opt-s").textContent = L.optS;
  document.getElementById("opt-b").textContent = L.optB;
  document.getElementById("btn-custom-run").textContent = L.btnCustom;
  document.getElementById("lbl-tests").textContent = L.lblTests;
  document.getElementById("btn-compare").textContent = L.btnCompare;
  document.getElementById("lbl-term").textContent = L.lblTerm;
  document.getElementById("lbl-log").textContent = L.lblLog;
  document.getElementById("btn-export-json").textContent = L.exportJson;
  document.getElementById("r-pfs-h").textContent = L.rPfsH;
  document.getElementById("r-ubu-h").textContent = L.rUbuH;
  document.getElementById("r-img1-h").textContent = L.rImg1H;
  document.getElementById("r-img2-h").textContent = L.rImg2H;
  document.getElementById("ev-h").textContent = L.evH;
  document.getElementById("ev-download-link").textContent = L.evDownload;
  document.getElementById("rk-h").textContent = L.rkH;
  document.getElementById("rk-all").textContent = L.rkBtns[0];
  document.getElementById("rk-pfs").textContent = L.rkBtns[1];
  document.getElementById("rk-ubu").textContent = L.rkBtns[2];
  renderStaticContent();
  renderRisk(riskFilter);
  setMode(mode);
  if (window.renderVmwareLang) window.renderVmwareLang(lang);
}

function setMode(m) {
  mode = m;
  const h = mode === "hardened";
  const L = TEXT[lang];
  document.getElementById("st-before").className = "state-btn" + (!h ? " active-before" : "");
  document.getElementById("st-after").className = "state-btn" + (h ? " active-after" : "");
  document.getElementById("metrics-strip").innerHTML = L.metrics(h);
  const banner = document.getElementById("mode-banner");
  if (banner) {
    banner.className = "mode-banner " + (h ? "is-hardened" : "is-baseline");
    banner.innerHTML = h ? L.bannerHard : L.bannerBase;
  }
  const fws = document.getElementById("sg-fw-status");
  fws.textContent = h ? L.fwHard : L.fwBase;
  fws.setAttribute("fill", h ? "#15803d" : "#c62828");
  const dmzs = document.getElementById("sg-dmz-status");
  dmzs.textContent = h ? L.dmzHard : L.dmzBase;
  dmzs.setAttribute("fill", h ? "#15803d" : "#c62828");
  document.getElementById("sg-fw-box").setAttribute("stroke", h ? "#15803d" : "#c62828");
  renderTestList();
  if (topoData) runScenario(curScenario);
}

function openTab(id, btn) {
  document.querySelectorAll(".tab-view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-tab").forEach(b => b.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  if (btn) btn.classList.add("active");
  const cta = document.getElementById("vmware-hero-cta");
  if (cta) cta.classList.toggle("is-active", id === "v-vmware");
}

function openVmwareLab() {
  openTab("v-vmware", document.getElementById("nt-6"));
}

async function boot() {
  try {
    const [hResp, tResp, rResp, eResp] = await Promise.all([
      fetch("/api/health"),
      fetch("/api/topology"),
      fetch("/api/risk"),
      fetch("/api/evidence")
    ]);
    const health = await hResp.json();
    topoData = await tResp.json();
    riskData = await rResp.json();
    evidenceData = await eResp.json();

    const pill = document.getElementById("api-status");
    pill.textContent = `API v${health.version} (${health.evidence_files} files)`;
    pill.classList.add("ok");

    setLang(lang);
    renderEvidence();
    refreshLogs();
  } catch (err) {
    document.getElementById("api-status").textContent = "API offline";
  }
}

let lbZoom = 1;

function applyLightboxZoom() {
  const stage = document.getElementById("lightbox-stage");
  const img = document.getElementById("lightbox-img");
  const pct = document.getElementById("lightbox-pct");
  if (!stage || !img) return;
  if (lbZoom <= 1) {
    stage.classList.remove("is-zoomed");
    img.style.width = "";
  } else {
    stage.classList.add("is-zoomed");
    img.style.width = `${Math.round(lbZoom * 100)}%`;
  }
  if (pct) pct.textContent = `${Math.round(lbZoom * 100)}%`;
}

function zoomLightbox(delta) {
  lbZoom = Math.min(2.5, Math.max(0.5, Number((lbZoom + delta).toFixed(2))));
  applyLightboxZoom();
}

function resetLightboxZoom() {
  lbZoom = 1;
  applyLightboxZoom();
}

function openLightbox(src, caption) {
  const lb = document.getElementById("img-lightbox");
  const img = document.getElementById("lightbox-img");
  const cap = document.getElementById("lightbox-cap");
  const openLink = document.getElementById("lightbox-open");
  if (!lb || !img) return;
  lbZoom = 1;
  img.src = src;
  img.alt = caption || "";
  if (cap) cap.textContent = caption || "";
  if (openLink) openLink.href = src;
  applyLightboxZoom();
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
}

function closeLightbox(e) {
  if (e && e.target && e.target.id !== "img-lightbox" && !e.target.classList.contains("lightbox-close-btn")) return;
  const lb = document.getElementById("img-lightbox");
  if (!lb) return;
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
}

document.addEventListener("click", (e) => {
  if (e.target && e.target.id === "lightbox-img") {
    lbZoom = lbZoom > 1 ? 1 : 1.6;
    applyLightboxZoom();
    return;
  }
  const img = e.target.closest("img:not(#lightbox-img)");
  if (!img) return;
  const fig = img.closest("figure");
  const cap = fig ? (fig.querySelector("figcaption")?.textContent || img.alt) : (img.alt || img.src);
  openLightbox(img.src, cap);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeLightbox();
});

boot();
