# Ağ Topolojisi, IP Planı ve Sistem Ön Kontrol Raporu

**Proje:** Firewall Güvenlik Denetimi ve Sertleştirme (Hardening)  
**Tarih:** 2026-11-26  
**Durum:** Aşama 1 (Mimari Onaylandı — Sanal Ağ ve VM Altyapısı Hazırlanıyor)

---

## 1. Sistem Ön Kontrol Raporu (Başlangıç Tespiti)

Proje kuralı gereği herhangi bir ağ yapılandırması değiştirilmeden ana bilgisayar ve sanallaştırma altyapısı incelenmiştir:

| Bileşen | Tespit Edilen Mevcut Durum | Değerlendirme |
| :--- | :--- | :--- |
| **İşletim Sistemi** | Microsoft Windows 11 Pro (`10.0.26200`) | Uygun |
| **İşlemci (CPU)** | 13th Gen Intel(R) Core(TM) i7-13700H (14 Çekirdek / 20 Mantıksal İşlemci) | Yeterli |
| **Sanallaştırma Desteği** | `HypervisorPresent: True` *(Not: VBS/WHP aktifliği nedeniyle WMI `VirtualizationFirmwareEnabled` alanı `False` dönmektedir; VMware 26.x uyumludur)* | Aktif |
| **Bellek (RAM)** | 31.75 GB Toplam / 17.86 GB Kullanılabilir | 4 VM (toplam 10 GB) için yeterli |
| **Disk Alanı (`C:`)** | 374.98 GB Dolu / **67.19 GB Boş** | Sistem diski |
| **Disk Alanı (`D:`)** | 344.10 GB Dolu / **144.18 GB Boş** | VM diskleri için ideal |
| **VMware Workstation** | **26.0.1 build-25688693** (`C:\Program Files\VMware\VMware Workstation\`) | *Şartnamede VMware 17 geçmektedir; kurulu sürüm 26.0.1'dir* |
| **Çalışan / Kayıtlı VM** | Çalışan VM: `0` \| Kayıtlı Envanter: Boş | Temiz başlangıç |
| **ISO Envanteri** | • `d:\Okul Projeleri\ag_final\linuxmint.iso` (2913.70 MB — Bağlı)<br>• `D:\Programlar\Win İçin\kali-linux-2026.2-installer-amd64.iso` (4.47 GB — Bağlı)<br>• `d:\Okul Projeleri\ag_final\netgate-installer-v1.2-RELEASE-amd64.iso` (1010.17 MB — Bağlı)<br>• `d:\Okul Projeleri\ag_final\ubuntu-26.04.1-live-server-amd64.iso` (2792.23 MB — Bağlı) | Tüm 4 VM kurulum için hazır |

---

## 2. Mevcut ve Onaylanan VMware Sanal Ağ (VMnet) Yapılandırması

Kullanıcı onayı doğrultusunda `VMnet8` (NAT) ve `VMnet1` **aynen korunmuş**; `VMnet2`, `VMnet3` ve `VMnet4` ağlarında ise **VMware DHCP kapatılmış** ve **Windows 11 Host Sanal Adaptörleri kaldırılmıştır** (tam host izolasyonu).

| VMnet Ağı | Başlangıç Tür & Alt Ağ | Başlangıç DHCP | Hedef Bölge | Onaylanan Tür & Alt Ağ | Hedef DHCP & Host Adaptör | İşlem Durumu |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`VMnet1`** | Host-only `192.168.86.0/24` (Host `.1`) | Açık (`.128-.254`) | Proje Dışı | Değiştirilmeyecek | Değiştirilmeyecek | **Korundu** |
| **`VMnet8`** | NAT `192.168.143.0/24` (Host `.1`, GW `.2`) | Açık (`.128-.254`) | **WAN (Güncelleme)** | **NAT `192.168.143.0/24` (Aynen Korunur)** | Açık (Korunur) | **Korundu** |
| **`VMnet4`** | Host-only `192.168.146.0/24` (Host `.1`) | Açık (`.128-.254`) | **Simüle WAN (Dış Test)** | İzole Host-only: **`192.168.30.0/24`** | **DHCP Kapalı \| Host Adaptör Kapalı** | **Onaylandı — Uygulama** |
| **`VMnet2`** | Host-only `192.168.144.0/24` (Host `.1`) | Açık (`.128-.254`) | **LAN (İç Ağ)** | İzole Host-only: **`192.168.10.0/24`** | **DHCP Kapalı \| Host Adaptör Kapalı** | **Onaylandı — Uygulama** |
| **`VMnet3`** | Host-only `192.168.145.0/24` (Host `.1`) | Açık (`.128-.254`) | **DMZ (Sunucu Ağı)** | İzole Host-only: **`192.168.20.0/24`** | **DHCP Kapalı \| Host Adaptör Kapalı** | **Onaylandı — Uygulama** |

---

## 3. Sanal Makine Envanteri ve IP Planı

| Sanal Makine / Rol | vCPU | RAM | Disk | Arayüz / VMnet Bağlantısı | Statik IP / Alt Ağ | Ağ Geçidi (GW) | Görev ve Kurulu Servisler / ISO |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- |
| **`pfSense-CE`** (Firewall VM) | 2 | 2 GB | 20 GB | NIC0 (`WAN` - `VMnet8` NAT)<br>NIC1 (`SIMWAN` - `VMnet4`)<br>NIC2 (`LAN` - `VMnet2`)<br>NIC3 (`DMZ` - `VMnet3`) | DHCP (`192.168.143.x/24`)<br>`192.168.30.1/24`<br>`192.168.10.1/24`<br>`192.168.20.1/24` | `192.168.143.2` (`VMnet8` GW) | `netgate-installer-v1.2-RELEASE-amd64.iso` (`pfSense CE`) — yönlendirme, paket filtre, NAT yalnızca güncelleme, loglama |
| **`Ubuntu-DMZ`** (Hedef Sunucu) | 2 | 2 GB | 25 GB | NIC0 (`DMZ` - `VMnet3`) | `192.168.20.10/24` | `192.168.20.1` | `ubuntu-26.04.1-live-server-amd64.iso` — HTTP, SSH, DNS, `iperf3`, `Lynis` |
| **`Kali-Test`** (Saldırgan / Test VM) | 2 | 4 GB | 40 GB | Test fazına göre izole:<br>• Dış test: `VMnet4`<br>• İç test: `VMnet2` | `192.168.30.100/24` (`VMnet4`)<br>`192.168.10.100/24` (`VMnet2`) | `192.168.30.1` / `192.168.10.1` | `kali-linux-2026.2-installer-amd64.iso` — `nmap`, `hping3`, `iperf3`, `tcpdump`, `Wireshark` |
| **`LinuxMint-Mgmt`** (Yönetim / Meşru İstemci) | 2 | 2 GB | 25 GB | NIC0 (`LAN` - `VMnet2`) | `192.168.10.10/24` | `192.168.10.1` | `d:\Okul Projeleri\ag_final\linuxmint.iso` — pfSense WebGUI yönetimi ve izinli `LAN -> DMZ` doğrulaması |

> **Tam Host İzolasyonu Notu:** Windows 11 ana bilgisayarı `VMnet2`, `VMnet3` ve `VMnet4` ağlarına bağlanmaz. Yönetim ve meşru istemci trafiği tamamen izole `LinuxMint-Mgmt` VM'i üzerinden yürütülür.

---

## 4. Trafik Akış Matrisi ve Güvenlik Kontrol Noktaları

| Kontrol ID | Kaynak Bölge | Hedef Bölge | Protokol / Port | Varsayılan (Baseline) Beklentisi | Sertleştirme Sonrası (Hardened) Politikası |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **K1** | `VMnet8` / `Simüle WAN` | Firewall (`WAN`/`SIMWAN`) | WebGUI (`80/443`), `SSH (22)`, `ICMP` | Varsayılan WAN blokajı doğrulamaya tabi; ancak LAN/yönetim tarafı geniş | **TAMAMEN ENGELLİ** (Dışarıdan yönetim erişimi sıfır) |
| **K2** | `LAN` (`192.168.10.0/24`) | Firewall (`192.168.10.1`) | WebGUI (`443` HTTPS), `SSH` | Tüm LAN alt ağı WebGUI'ye erişebilir (varsayılan Anti-Lockout) | Yalnızca yetkili Yönetim IP'sinden (`192.168.10.10`) HTTPS (`443`); SSH kapalı *(veya key-based + tek IP)* |
| **K3** | `LAN` (Yetkili/İç) | `DMZ` (`192.168.20.10`) | `HTTP/HTTPS`, `DNS`, `SSH`, `iperf3` | Varsayılan `LAN -> any` izni nedeniyle tüm portlar açık | Yalnızca tanımlı iş servisleri (`HTTP/HTTPS`, `DNS`, yönetimden `SSH`, ölçüm anında `iperf3`) |
| **K4** | `Simüle WAN` (`VMnet4`) | `DMZ` (`192.168.20.10`) | `HTTP (80)` / Test portları | Kurallara göre izole / kapalı | Yalnızca yayınlanan servis (ör. `HTTP/80`) izinli; diğer tüm portlar **DROP + LOG** |
| **K5** | `DMZ` (`192.168.20.0/24`) | `LAN` (`192.168.10.0/24`) | Tümü (`Any`) | Varsayılan DMZ kuralı yoksa bloklu; yanlış kural varsa açık | **KESİN ENGELLİ (DROP + LOG)** — DMZ ele geçirilse bile LAN'a yanal hareket önlenir |
| **K6** | `WAN` (`VMnet8` NAT) | İnternet | `HTTP/HTTPS`, `DNS`, `NTP` | Yalnızca paket/sistem güncelleme | Yalnızca kontrollü güncelleme ve zaman senkronizasyonu; tarama/saldırı trafiği yasak |

---

## 5. Mimari Tasarım Gerekçesi

1. **Gerçek WAN (`VMnet8`) ile Simüle WAN (`VMnet4`) Ayrımı:** `VMnet8` NAT arayüzü doğrudan Windows ana bilgisayarın dış ağ bağlantısını paylaşır. Güvenlik taramalarının (`nmap`, `hping3`) yanlışlıkla okul veya yerel ağa taşmasını önlemek için tüm dış saldırı/tarama senaryoları tamamen izole `VMnet4` üzerinden yürütülür; `VMnet8` yalnızca kontrollü paket/sistem güncellemeleri içindir.
2. **DMZ Segmentasyonu (`VMnet3`):** Dışarıya veya iç ağa servis sunan `Ubuntu Server`, LAN istemcilerinden fiziksel/mantıksal olarak ayrılmıştır. DMZ sunucusunda bir zafiyet istismar edilse dahi `DMZ -> LAN` engeli sayesinde iç ağ korunur.
3. **DHCP'nin Kapatılması:** `VMnet2`, `VMnet3` ve `VMnet4` üzerinde VMware'in yerleşik DHCP servisinin kapatılması, ağda kontrolsüz IP atamasını engeller ve tüm testlerin deterministik statik IP'ler üzerinden tekrarlanabilir olmasını sağlar.
4. **Yönetim Düzlemi İzolasyonu:** Firewall cihazının kendisinin doğrudan hedef olmasını engellemek için yönetim arayüzü yalnızca belirli bir LAN IP adresine (`192.168.10.10`) ve HTTPS protokolüne kısıtlanır.
