# Firewall Güvenlik Denetimi ve Sertleştirme (Hardening) Final Teknik Raporu

**Ders:** Ağ Güvenliği — Final Projesi  
**Proje Klasörü:** `Firewall-Hardening-Project/`  
**Denetim ve Test Tarihleri:** 26–27 Kasım 2026  
**Hedef Sistemler:** `pfSense CE 2.9.2-RELEASE` (amd64) & `Ubuntu Server 26.04.1 LTS` (DMZ)  
**Test ve Yönetim Altyapısı:** `Kali Linux Rolling 2026.2`, `Linux Mint` (`192.168.10.10`), VMware Workstation `26.0.1`  

---

## Yönetici Özeti

Bu çalışmada, varsayılan (default) yapılandırmayla kurulan bir ağ güvenlik duvarının (**pfSense CE 2.9.2-RELEASE**) ve arkasındaki **DMZ** sunucusunun (**Ubuntu Server 26.04.1 LTS**) saldırı yüzeyi analiz edilmiş; CIS yaklaşımına dayalı 16 maddelik bir sertleştirme ve `1–25` standart risk değerlendirme çerçevesi uygulanarak firewall'un kendisinin doğrudan hedef olmaktan çıkarılması hedeflenmiştir.

Gerçek ve izole laboratuvar ortamında (`VMnet2` LAN, `VMnet3` DMZ, `VMnet4` Simüle WAN) gerçekleştirilen sertleştirme öncesi (**Baseline**, 26 Kasım 2026) ve sertleştirme sonrası (**Post-Hardening**, 27 Kasım 2026) ölçümlerin tamamı ham log, `nmap` çıktısı, `Lynis` raporu, `iperf3`/`hping3` sonuçları ve `.pcap` ağ yakalamalarıyla kanıtlanmıştır:

| Temel Başarı Göstergesi | Baseline (Öncesi) | Post-Hardening (Sonrası) | Değişim / Sonuç |
| :--- | :--- | :--- | :--- |
| **Simüle WAN → Firewall Açık Port (`192.168.30.1`)** | `3` (`53, 80, 443` — WebGUI açık!) | **`0`** (`1000/1000 filtered`) | **`-100%` (Tam İzolasyon)** |
| **Yetkisiz LAN IP → Firewall Açık Port (`192.168.10.1`)** | `2` (`53, 80`; `443` sshguard) | **`0`** (`1000/1000 filtered`) | **`-100%` (Tam İzolasyon)** |
| **Simüle WAN → DMZ Açık Port (`192.168.20.10`)** | `3` (`22, 53, 80` + tam sürüm banner) | **`1`** (`80/tcp nginx`, sürüm gizli) | **`-66.7%` + Banner Gizli** |
| **1–25 Toplam Risk Puanı (16 Kontrol)** | `247` (`5 Kritik, 9 Yüksek, 1 Orta, 1 Düşük`) | **`53`** (`0 Kritik, 0 Yüksek, 1 Orta, 15 Düşük`) | **`-194 Puan (-%78.5 Azalma)`** |
| **Ubuntu DMZ `Lynis 3.1.6` Hardening Index** | `56 / 100` (`2 uyarı`, `49 öneri`) | **`71 / 100`** (`1 uyarı`, `28 öneri`) | **`+15 Puan` (`Firewall [V]`, `Intrusion [V]`)** |
| **Kontrollü SYN Yükü (`hping3`, 200 pkt @ `VMnet4`)** | `200 / 200 SA` (`%0 kayıp`) | **`9 / 200 SA` (`%96 kayıp`)** | **`OPT1` Rate-Limit Devrede** |
| **Ayrı Deney `iperf3` TCP Bant Genişliği (`LAN → DMZ`)** | `718 / 717 Mbps` (`0% UDP kayıp`) | **`728 / 726 Mbps` (`0% UDP kayıp`)** | **Performans Tam Korundu (`+10 Mbps`)** |
| **Meşru Trafik & Yönetim (`192.168.10.10`)** | Tüm servisler açık | **WebGUI `443`, HTTP `80`, DNS `53`, SSH Key `OK`** | **`%100` Kesintisiz Çalışma** |

---

## Bölüm 1 — Laboratuvar Altyapısı ve Ağ Mimarisi

### 1.1. Ana Bilgisayar Ön Kontrolü ve Sanallaştırma Ortamı
Herhangi bir ağ değişikliği yapılmadan önce Windows 11 ana bilgisayar ve sanallaştırma altyapısı incelenmiştir (`01-Architecture/ip-plan.md`):

- **Ana Bilgisayar (Host):** Microsoft Windows 11 Pro (`10.0.26200`), 13th Gen Intel Core i7-13700H (14 Çekirdek / 20 Mantıksal İşlemci), 31.75 GB RAM (`17.86 GB` kullanılabilir başlangıç), `D:` diskinde `144.18 GB` boş alan.
- **Sanallaştırma Platformu:** VMware Workstation `26.0.1 build-25688693` (`HypervisorPresent: True`).
- **Mevcut Ağların Korunması:** `VMnet1` (`192.168.86.0/24`) ve `VMnet8` NAT (`192.168.143.0/24`) yapılandırmaları korunmuş; değişiklik öncesi `vmnet-backup-before.dat`, `vmnet-reg-backup-before.reg` ve `vmnetdhcp.conf.bak` yedekleri `01-Architecture/` altına alınmıştır.

### 1.2. Sanal Makine (VM) Envanteri ve IP Planı

| Sanal Makine / Rol | vCPU | RAM | Disk | Arayüz ve VMnet Bağlantısı | Statik IP / Alt Ağ | Ağ Geçidi | İşletim Sistemi / Kurulu Araçlar |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- |
| **`pfSense-CE`** (Firewall VM) | 2 | 2 GB | 20 GB | `NIC0` (`WAN` - `VMnet8` NAT)<br>`NIC1` (`OPT1` SimWAN - `VMnet4`)<br>`NIC2` (`LAN` - `VMnet2`)<br>`NIC3` (`OPT2` DMZ - `VMnet3`) | DHCP (`192.168.143.x/24`)<br>`192.168.30.1/24`<br>`192.168.10.1/24`<br>`192.168.20.1/24` | `192.168.143.2` (`VMnet8` GW) | `pfSense CE 2.9.2-RELEASE` (`amd64`), Unbound, `sshguard` |
| **`Ubuntu-DMZ`** (Hedef Sunucu) | 2 | 2 GB | 25 GB | `NIC0` (`DMZ` - `VMnet3`) | `192.168.20.10/24` | `192.168.20.1` | `Ubuntu 26.04.1 LTS` (Kernel `7.0.0-30-generic`), `nginx 1.28.3`, `BIND 9.20.24`, `OpenSSH 10.2p1`, `iperf3 3.20`, `Lynis 3.1.6` |
| **`Kali-Test`** (Test / Saldırgan) | 2 | 4 GB | 40 GB | Test fazına göre izole:<br>• Dış test: `VMnet4`<br>• İç test: `VMnet2` | `192.168.30.100/24` (`VMnet4`)<br>`192.168.10.100/24` (`VMnet2`) | `192.168.30.1` / `192.168.10.1` | `Kali GNU/Linux Rolling 2026.2` (Kernel `6.19.14+kali-amd64`), `nmap 7.991`, `hping3 3.0.0-alpha-2`, `iperf3 3.22`, `tcpdump 4.99.6` |
| **`LinuxMint-Mgmt`** (Yönetim / Meşru İstemci) | 2 | 2 GB | 25 GB | `NIC0` (`LAN` - `VMnet2`) | `192.168.10.10/24` | `192.168.10.1` | `Linux Mint` (`linuxmint.iso`), WebGUI HTTPS yönetimi, Ed25519 SSH istemcisi |

### 1.3. İzolasyon ve Mimari Tasarım Gerekçesi

![Ağ Topolojisi](../01-Architecture/network-topology.png)

1. **Gerçek WAN (`VMnet8`) ve Simüle WAN (`VMnet4`) Ayrımı:** `VMnet8` NAT arayüzü yalnızca pfSense ve kontrollü güncellemeler için dış ağ bağlantısı sağlar; okul veya gerçek ağa tarama/saldırı trafiği çıkarılmaz. Tüm dış keşif (`nmap`), yönetim erişim denemeleri (`curl`/`nc`) ve kontrollü SYN (`hping3`) testleri tamamen izole `VMnet4` (`192.168.30.0/24`) üzerinden yürütülmüştür.
2. **Tam Host İzolasyonu ve Deterministik IP:** `VMnet2`, `VMnet3` ve `VMnet4` ağlarında VMware DHCP servisi (`UseDHCP=0`) ve Windows 11 sanal host adaptörleri (`UseAdapter=0`) kapatılmıştır (`01-Architecture/configure-vmnets.ps1`). Böylece Windows 11 host işletim sistemi test ağlarına doğrudan erişmez ve tüm testler sabit statik IP'ler üzerinden tekrarlanabilir kalır.
3. **DMZ Segmentasyonu (`VMnet3`):** Dış ağa HTTP (`80/tcp`) sunan `Ubuntu-DMZ`, `LAN` istemci ağından tamamen ayrılmıştır. DMZ sunucusu ele geçirilse dahi `OPT2` arayüzündeki `Block DMZ to LAN` ve `Block DMZ to Firewall` kuralları iç ağa yanal hareketi (lateral movement) engeller.
4. **Yönetim Düzlemi İzolasyonu:** Firewall cihazının kendisinin doğrudan hedef olmasını önlemek için yönetim düzlemi yalnızca yetkili yönetim istemcisi `192.168.10.10` (`LinuxMint-Mgmt`) ve `HTTPS (443)` ile sınırlandırılmıştır.

### 1.4. Trafik Akış Matrisi (`K1–K6`)

| Kontrol | Kaynak Bölge | Hedef Bölge | Protokol / Port | Baseline Davranışı | Hardened Politikası |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **K1** | `VMnet8` / `Simüle WAN` | Firewall (`WAN` / `OPT1`) | WebGUI (`80/443`), `SSH (22)`, `DNS (53)` | `OPT1` geçici geniş kural nedeniyle `53, 80, 443` açık | **%100 ENGELLİ (DROP + LOG)** |
| **K2** | `LAN` (`192.168.10.0/24`) | Firewall (`192.168.10.1`) | WebGUI (`443` HTTPS), `80`, `22` | Varsayılan Anti-Lockout + `Default allow LAN to any` | Yalnız `192.168.10.10 -> 443`; `80` ve `22` kapalı; diğer LAN IP'leri **DROP + LOG** |
| **K3** | `LAN` (`192.168.10.0/24`) | `DMZ` (`192.168.20.10`) | `80`, `53`, `22`, `5201`, ICMP | Tüm portlar tüm LAN'a açık | `80`, `53`, ICMP, `5201` (iperf3) LAN'a; `22` (SSH) yalnızca `192.168.10.10`'a |
| **K4** | `Simüle WAN` (`VMnet4`) | `DMZ` (`192.168.20.10`) | `HTTP (80)` / Diğerleri | `22`, `53`, `80` dışa açık | Yalnız `HTTP (80)` (`max-src-states 20 / conn-rate 15/10s`); diğerleri **DROP + LOG** |
| **K5** | `DMZ` (`192.168.20.0/24`) | `LAN` & `This Firewall` | Tümü (`Any`) | `OPT2` geçici açık kural nedeniyle geçiş mümkün | **KESİN ENGELLİ (DROP + LOG)** |
| **K6** | `DMZ` (`OPT2`) | `WAN` (`VMnet8` NAT) | `HTTPS (443)`, `DNS (53)`, `NTP (123)` | Geçici açık | Yalnızca kontrollü paket güncelleme ve zaman senkronizasyonu |

---

## Bölüm 2 — Denetim Metodolojisi, Risk Modeli ve Geri Dönüş Planı

### 2.1. Aşamalı İlerleme ve Etik Kurallar
Proje, zorunlu kısıtlama gereği dört sıralı aşamada yürütülmüştür:
1. **Aşama 1 (Mimari ve İzolasyon):** Ön kontrol, VMnet izolasyonu, 4 VM kurulumu, `01-Clean-Install-Baseline` snapshot'ları.
2. **Aşama 2 (Baseline Ölçümü):** Varsayılan firewall ve sunucu yapılandırması altında tüm S1–S6 testlerinin ham çıktılarla kaydedilmesi ve `02-Pre-Hardening` snapshot'larının alınması.
3. **Aşama 3 (Sertleştirme):** Geri dönüş yedeklerinin alınması (`config-pfSense-pre-hardening.xml`), Ubuntu DMZ ve pfSense CE sertleştirme adımlarının uygulanması.
4. **Aşama 4 (Post-Hardening & Karşılaştırma):** Aynı test parametreleriyle tüm ölçümlerin yinelenmesi, öncesi/sonrası karşılaştırma ve raporlama.

Tüm tarama ve paket üretimi testleri yalnızca izole `VMnet2`, `VMnet3` ve `VMnet4` ağlarında standart araçlarla (`nmap`, `hping3`, `iperf3`, `tcpdump`, `Lynis`) gerçekleştirilmiştir.

### 2.2. Standart Risk Puanlama Modeli (`1–25`)
`03-Hardening/risk-assessment.xlsx` içinde 16 kontrol maddesinin (`PFS-01..11`, `UBU-01..05`) her biri için aşağıdaki ölçek kullanılmıştır:

$$\text{Risk Puanı} = \text{Olasılık } (1\text{–}5) \times \text{Etki } (1\text{–}5)$$

- **1–4:** Düşük | **5–9:** Orta | **10–16:** Yüksek | **17–25:** Kritik

### 2.3. Kritik Değişiklik Öncesi Yedek ve Geri Dönüş (Rollback) Planı
Yönetici erişiminin tamamen kaybedilmesini önlemek için (`RB-01` – `RB-04`):
- Tüm 4 VM için **`01-Clean-Install-Baseline`** ve **`02-Pre-Hardening`** VMware snapshot'ları alınmıştır (`vmrun listSnapshots` ile doğrulanmıştır).
- pfSense WebGUI üzerinden sertleştirme öncesi XML yedeği **`03-Hardening/config-pfSense-pre-hardening.xml`** (`14.573` bayt) olarak saklanmıştır *(bu raporda ve sunumda hiçbir kullanıcı parolası, SSH özel anahtarı veya XML parola hash'i paylaşılmamıştır)*.
- `LAN` yönetim kısıtlaması uygulanırken önce `192.168.10.10 -> LAN address : 443` izin kuralı eklenip tarayıcıdan doğrulanmış, **`Disable anti-lockout rule`** ise **en son adımda** aktif edilmiştir.

---

## Bölüm 3 — Baseline (Sertleştirme Öncesi) Bulguları

Baseline fazında `pfSense-CE` üzerinde başlangıç testleri için `OPT1` ve `OPT2` geçici açık kurallarla, `LAN` ise varsayılan `Default allow LAN to any` ve `Anti-Lockout` kurallarıyla ölçülmüştür. Tespit edilen kritik zafiyetler:

1. **Simüle WAN Üzerinden Firewall WebGUI İfşası (`Kritik — 25/25`):** `192.168.30.100` adresinden yapılan `nmap` taramasında pfSense üzerinde `53/tcp` (Unbound), `80/tcp` (nginx) ve `443/tcp` (ssl/http nginx) açık tespit edilmiş (`baseline-simwan-fw.nmap`, `17.60s`); `curl https://192.168.30.1` doğrudan **`HTTP/2 200`** döndürmüştür (`baseline-simwan-mgmt.txt`).
2. **DMZ Sunucusuna Dışarıdan Tam Erişim ve Sürüm Banner İfşası (`Kritik — 25/25`):** Simüle WAN taramasında `192.168.20.10` üzerinde `22/tcp` (`OpenSSH 10.2p1 Ubuntu 2ubuntu3.8`), `53/tcp` (`ISC BIND 9.20.24-1ubuntu0.5`) ve `80/tcp` (`nginx 1.28.3 (Ubuntu)`) tam sürüm bilgileriyle açık bulunmuştur (`baseline-simwan-dmz.nmap`, `6.79s`).
3. **Kontrollü SYN Yükünde Hız Sınırı Eksikliği (`Yüksek — 12/25`):** `hping3 -S -p 80 -c 200 -i u50000 -d 0 192.168.20.10` testinde **200 paketin 200'ü de `%0` kayıpla `SA` yanıtı** almıştır (`baseline-simwan-hping3.txt`, `baseline-simwan-syn.pcap`: `43.224` bayt).
4. **pfSense `sshguard` Davranışının Sürümle Doğrulanması:** LAN (`192.168.10.100`) üzerinden yapılan ardışık WebGUI denemelerinde pfSense `sshguard` mekanizması ilk 3 hatalı giriş sonrası istemci IP'sini geçici olarak engellemiş (`BLOCKED_OR_TIMEOUT`), dolayısıyla ardından gelen `baseline-lan-fw.nmap` taramasında `443/tcp` `filtered` görünürken `53/tcp` ve `80/tcp` açık kalmıştır.
5. **Ubuntu DMZ Güvenlik Eksiklikleri:** `Lynis 3.1.6` denetiminde Hardening Index **`56/100`**, `269` test, **`2` uyarı** (`[NAME-4210]` BIND sürüm banner'ı, `[PKGS-7392]` `183` güncellenebilir paket) ve **`49` öneri** tespit edilmiş; Host Firewall `[X]` ve Intrusion software `[X]` olarak raporlanmıştır (`baseline-lynis.txt`). Parolalı SSH denemelerinde `fail2ban` olmadığı için ilk 7 deneme `Permission denied` dönmüş, 8–10. denemelerde `sshd` `MaxStartups`/bağlantı sıfırlaması gözlenmiştir (`baseline-bruteforce.txt`).

---

## Bölüm 4 — Sertleştirme (Hardening) Yapılandırması ve Gerekçeleri

### 4.1. `pfSense CE 2.9.2-RELEASE` Yapılandırması (`PFS-01..11`)
Tüm adımlar `03-Hardening/PFSENSE-HARDENING-REHBERI.md` ve `03-Hardening/checklist.md` doğrultusunda uygulanmıştır:

- **`PFS-01` Kimlik Güvenliği:** Varsayılan `admin` parolası güçlü ve benzersiz bir parolayla değiştirilmiştir (`<MASKED>`).
- **`PFS-02` & `PFS-04` Admin Access & SSH Politikası:** **System > Advanced > Admin Access** altında protokol **`HTTPS (SSL/TLS)`** seçilmiş, **`Disable webConfigurator redirect rule`** işaretlenerek `80/tcp` tamamen kapatılmış, **`Enable Secure Shell (SSH)`** ise **kapalı** tutulmuştur (Proje kuralı 4.2 gereği pfSense üzerinde ek SSH yüzeyi açılmamıştır).
- **`PFS-09` Doğrulanmış Login Protection (`sshguard`):** `Threshold: 30`, `Blocktime: 120s`, `Detection time: 1800s` yapılandırılmış ve **`Pass list: 192.168.10.10`** tanımlanarak yetkili yönetim istemcisinin yanlışlıkla kilitlenmesi önlenmiştir.
- **`PFS-11` DNS Resolver Minimizasyonu:** **Services > DNS Resolver** üzerinde **Network Interfaces** yalnızca **`LAN`** ve **`Localhost`** olarak kısıtlanmış, `OPT1` ve `OPT2` arayüzlerindeki gereksiz `53/tcp` dinlemesi kaldırılmıştır.
- **`PFS-07` & `PFS-09` `OPT1` (Simüle WAN — `VMnet4`) Kuralları:**
  - `Allow SimWAN HTTP to DMZ`: `IPv4 TCP`, `OPT1 subnets -> 192.168.20.10 : 80 (HTTP)`, **Log aktif**, Gelişmiş Seçenekler: **`Max. src. states: 20`**, **`Max. src. conn. Rate: 15 / 10 seconds`**.
  - `Dis Engel`: `Block IPv4 * * -> *`, **Log aktif** (diğer tüm dış bağlantıları sessizce düşürür ve loglar).
- **`PFS-06` `OPT2` (DMZ — `VMnet3`) Kuralları:**
  - `Block DMZ to LAN`: `Block IPv4 * OPT2 subnets -> LAN subnets` (**Log aktif**).
  - `Block DMZ to Firewall`: `Block IPv4 * OPT2 subnets -> This Firewall (self)` (**Log aktif**).
  - Yalnızca kontrollü paket güncelleme ve zaman için `443 (HTTPS)`, `53 (DNS)`, `123 (NTP)` izinli ve en altta `Block All Other DMZ` (**Log aktif**).
- **`PFS-03` & `PFS-05` `LAN` (`VMnet2`) Kuralları ve Anti-Lockout Kapatılması:**
  - En üstte `Pass TCP 192.168.10.10 -> LAN address : 443` (Yetkili WebGUI).
  - Altında `Block Any LAN net -> This Firewall (self)` (Yetkisiz LAN istemcilerinin, ör. `192.168.10.100`, WebGUI/DNS/Firewall'a erişimini engeller).
  - DMZ iş servisleri için en az yetkili izinler (`192.168.10.10 -> DMZ:22`, `LAN -> DMZ:80, 53, 5201, ICMP`) ve en altta `Block Any` (**Log aktif**); eski `Default allow LAN to any` silinmiştir.
  - Doğrulama sonrası en son adımda **`Disable anti-lockout rule`** işaretlenmiştir.

| `OPT1` (Simüle WAN) Kural Tablosu | `OPT2` (DMZ) Kural Tablosu |
| :---: | :---: |
| ![OPT1 Kuralları](../03-Hardening/screenshots/rules-opt1.png) | ![OPT2 Kuralları](../03-Hardening/screenshots/rules-opt2.jpg) |

### 4.2. `Ubuntu Server 26.04.1 LTS` (DMZ) Yapılandırması (`UBU-01..05`)
Sertleştirme `03-Hardening/scripts/01-ubuntu-dmz-hardening.sh` betiğiyle tekrarlanabilir biçimde uygulanmış ve çıktısı `03-Hardening/ubuntu-hardening-applied.log` dosyasına kaydedilmiştir:

- **Paket Güncellemeleri (`UBU-05`):** `183` güncellenebilir paket yükseltilmiş (`PKGS-7392` kapsamı); `fail2ban`, `auditd`, `libpam-tmpdir`, `debsums`, `apt-show-versions` kurulmuştur. *(Not: VMware Guest yönetiminin kesilmemesi için `open-vm-tools` bilinçli olarak `apt-mark hold` ile sabitlenmiştir; bu nedenle Post-Hardening Lynis raporunda yalnızca bu tek paket uyarısı kalmıştır.)*
- **SSH Sertleştirme & `fail2ban` (`UBU-02`):** `/etc/ssh/sshd_config.d/99-hardening.conf` ile `PermitRootLogin no`, `PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PubkeyAuthentication yes`, `MaxAuthTries 3`, `MaxSessions 2`, `AllowUsers omer`, forwarding kapalı yapılandırması ve Ed25519 anahtar doğrulaması zorunlu kılınmıştır. `fail2ban` `[sshd]` jail (`maxretry = 3`, `bantime = 600`) aktifleştirilmiştir.
- **Host Firewall `UFW` (`UBU-03`):** `default deny incoming`, izinler yalnızca `80/tcp`, `192.168.10.0/24 -> 53`, `192.168.10.10 -> 22/tcp`, `192.168.10.0/24 -> 5201/tcp,udp` (`ubuntu-post-env.txt`).
- **Servis & Banner Gizleme (`UBU-04`):** `nginx` için `server_tokens off`, `BIND9` için `version none; recursion no; allow-query { 192.168.10.0/24; 127.0.0.1; };` uygulanmıştır.
- **Çekirdek & Sistem Sıkılaştırma (`UBU-05`):** `/etc/sysctl.d/99-hardening.conf` (`tcp_syncookies = 1`, `rp_filter = 1`, `accept_redirects = 0`, `send_redirects = 0`, `log_martians = 1`, `kptr_restrict = 2`, `dmesg_restrict = 1`), `/etc/modprobe.d/hardening-net.conf` (`dccp`, `sctp`, `rds`, `tipc` engelli), `/etc/issue` + `/etc/issue.net` yasal uyarıları ve `UMASK 027` uygulanmıştır.

---

## Bölüm 5 — Post-Hardening Doğrulama ve Öncesi/Sonrası Karşılaştırma

### 5.1. Altı Test Senaryosu (Beklenen vs Gerçekleşen)

| Senaryo | Kaynak → Hedef | Baseline (Gerçekleşen) | Post-Hardening (Gerçekleşen) | Değişim & Kanıt Dosyası |
| :--- | :--- | :--- | :--- | :--- |
| **S1-A: Port & Servis (Dış)** | `192.168.30.100` → `192.168.30.1` & `20.10` | **FW:** `3` açık (`53, 80, 443`; `17.60s`)<br>**DMZ:** `3` açık (`22, 53, 80` tam banner; `6.79s`) | **FW:** **`0` açık** (`1000/1000 filtered`; `25.81s`)<br>**DMZ:** **`1` açık** (`80/tcp nginx` sürüm gizli; `999 filtered`; `16.22s`) | FW açık portu `%100` kapatıldı (`3→0`); DMZ dışa yalnız `80/tcp` kaldı (`post-simwan-fw.nmap`, `post-simwan-dmz.nmap`) |
| **S1-B: Port & Servis (İç)** | `192.168.10.100` → `192.168.10.1` & `20.10` | **FW:** `2` açık (`53, 80`; `443` sshguard; `11.66s`)<br>**DMZ:** `3` açık (`22, 53, 80`; `6.77s`) | **FW:** **`0` açık** (`1000/1000 filtered`; `25.95s`)<br>**DMZ:** **`2` açık** (`53 ISC BIND, 80 nginx` sürüm gizli; `22 filtered`; `14.93s`) | Yetkisiz LAN istemcisi için FW görünmez (`0` port); DMZ SSH engelli (`post-lan-fw.nmap`, `post-lan-dmz.nmap`) |
| **S2: Yönetim İzolasyonu** | `30.100` / `10.100` → `443, 80, 22` | **SimWAN:** `443 HTTP/2 200`, `80 301`, `22 Timeout`<br>**LAN:** `80 301`, `22 Timeout` | **SimWAN:** `443, 80, 22` tümü **Timed out** (`15 pkt`)<br>**LAN:** `443, 80, 22` tümü **Timed out** (`1374 B pcap`) | Yetkisiz ağ ve yetkisiz LAN IP'den yönetim erişimi **`%100` engellendi** (`post-simwan-mgmt.pcap`, `post-lan-mgmt.pcap`) |
| **S3: Brute-Force & Rate-Limit** | `192.168.10.100` → `443` & `20.10:22` | WebGUI: `sshguard` 3 hatalı denemede blokladı<br>DMZ SSH: 7 `denied`, 8–10 `reset` | WebGUI: **10/10 `000TIMEOUT_DROP`**<br>DMZ SSH: **10/10 `Connection timed out`** | Parola brute-force yüzeyi hem FW hem host UFW/SSH katmanında ortadan kaldırıldı (`post-bruteforce.txt`) |
| **S4-A: Kontrollü SYN Yükü** | `192.168.30.100` → `192.168.20.10:80` | `200 / 200` `SA` yanıtı (`%0` kayıp)<br>RTT: `0.7 / 2.0 / 7.2 ms` | **`9 / 200` `SA` yanıtı (`%96` kayıp)**<br>RTT: `0.8 / 1.6 / 3.2 ms` | `OPT1` `max-src-states 20 / conn-rate 15/10s` ilk patlama (`seq 0..7`) sonrası blokladı (`post-simwan-hping3.txt`, `post-simwan-syn.pcap`) |
| **S4-B: Bant Genişliği (Ayrı Deney)** | `192.168.10.100` → `192.168.20.10:5201` | Ping avg: `0.776 ms`<br>TCP: `718/717 Mbps` (`38` retr)<br>UDP: `%0` kayıp (`0.202 ms` jitter) | Ping avg: `1.607 ms` (`min 0.891/max 3.797`)<br>TCP: **`728/726 Mbps`** (`72` retr)<br>UDP: **`%0` kayıp** (`0.025 ms` jitter) | Sıkı kurallar ve loglamaya rağmen throughput korundu (`+10 Mbps`), UDP kaybı `%0` (`post-iperf3.txt`) |
| **S5: CIS / Lynis & Risk** | `Ubuntu-DMZ` & `16` Kontrol | Lynis: **`56/100`** (`269` test, `2` warning, `49` suggestion)<br>Toplam Risk: **`247`** | Lynis: **`71/100`** (`274` test, `1` warning, `28` suggestion)<br>Toplam Risk: **`53`** | Lynis **`+15`** puan (`NAME-4210` çözüldü, Firewall `[V]`, Intrusion `[V]`); Risk **`-%78.5`** (`post-lynis.txt`, `risk-assessment.xlsx`) |
| **S6: Meşru Trafik & İzolasyon** | `192.168.10.10` → FW & DMZ (`Mint`) | WebGUI `443`: `200`<br>DMZ HTTP: `200`, DNS `2 ms`, SSH `open` | WebGUI `443`: **`HTTP/2 200`** (`80`: timeout)<br>DMZ HTTP: **`200 OK` (`Server: nginx`)**, DNS: **`1 ms`**, SSH: **`KEY_SSH_OK`** (`ubuntudmz`); DMZ→LAN **`%100` bloklu** | Yetkili erişim `%100` sorunsuz; DMZ→LAN yanal hareketi ve FW erişimi `%100` engellendi (`post-legit-traffic.txt`, `ubuntu-post-env.txt`) |

### 5.2. Karşılaştırma Dashboard Grafiği ve Teknik Yorum

![Öncesi Sonrası Karşılaştırma](../05-Comparison/comparison-charts.png)

- **Kontrollü SYN Yükü ve Performans Ayrımı:** `hping3` SYN testi (`VMnet4`) ile `iperf3` bant genişliği testi (`LAN -> DMZ`) tamamen ayrı deneyler olarak ve sabit VM kaynaklarıyla (`pfSense 2vCPU/2GB`, `Ubuntu 2vCPU/2GB`) koşulmuştur. `OPT1` kuralındaki `max-src-states 20 / max-src-conn-rate 15/10s` sınırı `20 pkt/sn` hızındaki kontrollü SYN akışının ilk `8` paketinden (`seq 0..7`) hemen sonra tetiklenerek bağlantıların **`%96`**'sını düşürmüştür; buna karşın ayrı `iperf3` deneyinde TCP throughput `718 → 728 Mbps` ve `100 Mbps` UDP testinde `0/89288` (`%0`) paket kaybı ölçülerek meşru veri düzlemi performansının korunması kanıtlanmıştır.
- **Standart Risk Puanı Azalması (`247 → 53`):** Başlangıçta `5` Kritik, `9` Yüksek, `1` Orta ve `1` Düşük seviyede dağılan toplam `247` risk puanı, sertleştirme sonrasında `0` Kritik, `0` Yüksek, `1` Orta (`UBU-01` kalan 28 Lynis önerisi nedeniyle `2 × 3 = 6`) ve `15` Düşük seviyeye çekilerek **`53`** puana (**`-194` puan / `%78.5` azalma**) düşürülmüştür.

---

## Bölüm 6 — Kanıt İndeksi

| Klasör | İçerik ve Kanıt Dosyaları |
| :--- | :--- |
| [`01-Architecture/`](../01-Architecture/) | `ip-plan.md`, `network-topology.png`, `configure-vmnets.ps1`, `vmnet-change.log`, `vmnet-backup-before.*`, `vmnet-after.dat` |
| [`02-Baseline/`](../02-Baseline/) | `KURULUM-VE-BASELINE-REHBERI.md`, `lynis/baseline-lynis.txt`, `nmap/baseline-{simwan,lan}-{fw,dmz}.{nmap,gnmap,xml}`, `logs/baseline-*.txt`, `pcaps/baseline-{simwan-mgmt,lan-mgmt,simwan-syn}.pcap`, `scripts/01..04-*.sh` |
| [`03-Hardening/`](../03-Hardening/) | `checklist.md`, `PFSENSE-HARDENING-REHBERI.md`, `risk-assessment.xlsx`, `config-pfSense-pre-hardening.xml`, `ubuntu-hardening-applied.log`, `scripts/01-ubuntu-dmz-hardening.sh`, `screenshots/rules-opt1.png`, `screenshots/rules-opt2.jpg` |
| [`04-Post-Hardening/`](../04-Post-Hardening/) | `lynis/post-lynis.txt`, `nmap/post-{simwan,lan}-{fw,dmz}.{nmap,gnmap,xml}`, `logs/post-*.txt`, `logs/ubuntu-post-env.txt`, `pcaps/post-{simwan-mgmt,lan-mgmt,simwan-syn}.pcap`, `scripts/01..04-*.sh` |
| [`05-Comparison/`](../05-Comparison/) | `before-after.xlsx` (3 sekme: `Test_Senaryolari`, `Performans_Olcumleri`, `Tekrarlanabilirlik_Kaydi`), `comparison-charts.png` |
| [`06-Report/`](../06-Report/) | `Firewall-Hardening-Final-Report.md` (bu rapor) |
| [`07-Presentation/`](../07-Presentation/) | `Sunum-Slaytlari.md`, `Canli-Demo-Rehberi.md`, `sunum.html` |
