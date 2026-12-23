# Firewall ve Hedef Sunucu Sertleştirme Kontrol Listesi (CIS Yaklaşımı)

**Tarih:** 2026-11-27  
**Kapsam:** `pfSense CE 2.9.2-RELEASE` & `Ubuntu Server 26.04.1 LTS` (DMZ)  
**Genel Durum:** Aşama 3–4 Tamamlandı ve Doğrulandı

---

## Bölüm A: Kritik Değişiklik Öncesi Geri Dönüş (Rollback) ve Yedekleme Planı

Yönetim erişiminin tamamen kaybedilmesini önlemek için Aşama 3'teki hiçbir sertleştirme değişikliği aşağıdaki adımlar tamamlanmadan uygulanmaz:

- [x] **RB-01:** VMware Workstation üzerinde `pfSense CE`, `Ubuntu Server`, `LinuxMint-Mgmt` ve `Kali Linux` için **"02-Pre-Hardening"** anlık görüntüsü (Snapshot) alındı (`vmrun listSnapshots` ile doğrulandı).
- [x] **RB-02:** pfSense WebGUI (`Diagnostics > Backup & Restore`) üzerinden güncel `config.xml` yedeği indirildi ve `03-Hardening/config-pfSense-pre-hardening.xml` olarak saklandı (paylaşımda kimlik bilgileri maskelenecektir).
- [x] **RB-03:** LAN yönetim kuralları sıkılaştırılmadan önce Yönetim İstemcisi (`192.168.10.10`) IP'sinin statik olduğu ve pfSense konsol (VMware Console) erişiminin aktif olduğu doğrulandı.
- [x] **RB-04:** Kritik kural değişikliklerinde önce izin kuralı (`192.168.10.10 -> 443`), ardından kısıtlama/anti-lockout düzenlemesi uygulandı ve her adım sonrası erişim doğrulandı.

---

## Bölüm B: pfSense CE Sertleştirme Kontrol Listesi

| Kontrol ID | Kategori | Kontrol Maddesi ve Uygulama Hedefi | Güvenlik Gerekçesi | Durum |
| :--- | :--- | :--- | :--- | :---: |
| **PFS-01** | Kimlik ve Erişim | Varsayılan `admin` parolasını güçlü, benzersiz bir parola ile değiştir; gerekirse ayrı yönetim hesabı oluştur. | Varsayılan kimlik bilgileriyle yetkisiz tam sistem ele geçirmesini önler. | `UYGULANDI & DOĞRULANDI` |
| **PFS-02** | Yönetim Arayüzü | WebGUI'yi yalnızca `HTTPS` protokolüne zorla (`System > Advanced > Admin Access`), HTTP yönlendirmesini ve güçlü TLS sertifikasını doğrula. | Yönetim oturumu ve parolalarının ağda düz metin (cleartext) dinlenmesini önler. | `UYGULANDI & DOĞRULANDI` |
| **PFS-03** | Yönetim İzolasyonu | WebGUI ve yönetim erişimini yalnızca `LAN` arayüzü ve yetkili Yönetim IP'si (`192.168.10.10`) ile sınırla; `Simüle WAN` ve `DMZ`'den yönetim erişimini tamamen kapat. | Firewall'un kendisinin saldırı yüzeyini minimize eder, yanal ve dış erişimi keser. | `UYGULANDI & DOĞRULANDI` |
| **PFS-04** | SSH Politikası | `SSH` servisini varsayılan olarak **kapalı** tut. *(Eğer zorunluysa: yalnızca anahtar tabanlı kimlik doğrulama + `192.168.10.10` kaynak IP kısıtlaması uygula ve gerekçeyi belgele).* | Parola kaba kuvvet saldırılarını ve ek uzak yönetim saldırı vektörünü ortadan kaldırır. | `UYGULANDI & DOĞRULANDI` |
| **PFS-05** | Paket Filtre (LAN) | Varsayılan `Default allow LAN to any` kuralını kaldır; yalnızca izinli çıkış ve `LAN -> DMZ` iş servisleri için en az yetkili kurallar tanımla. | İç ağdaki zararlı/test trafiğinin kontrolsüz yayılımını önler. | `UYGULANDI & DOĞRULANDI` |
| **PFS-06** | Paket Filtre (DMZ) | `DMZ` (`192.168.20.0/24`) için `DMZ -> LAN` ve `DMZ -> Firewall Yönetim` trafiğini kesin olarak engelle (`DROP + LOG`). | DMZ sunucusunun ele geçirilmesi durumunda iç ağa sıçramayı (lateral movement) engeller. | `UYGULANDI & DOĞRULANDI` |
| **PFS-07** | Paket Filtre (Simüle WAN) | `Simüle WAN` (`VMnet4`) üzerinden gelen istenmeyen tüm bağlantıları varsayılan olarak reddet ve logla; yalnızca izin verilen DMZ servisine (ör. `HTTP/80`) kontrollü izin ver. | Dış ağdan gelen keşif ve istismar girişimlerini sınırlar. | `UYGULANDI & DOĞRULANDI` |
| **PFS-08** | Anti-Spoofing / Bogon | `WAN` (`VMnet8`) üzerinde Bogon ve RFC1918 bloklamasını kontrol et. *Not: `Simüle WAN` (`VMnet4`) özel IP (`192.168.30.0/24`) kullandığı için `VMnet4`'te RFC1918 bloklaması senaryoya göre yönetilir.* | IP sahteciliği (spoofing) ve geçersiz yönlendirilemez paketleri ağ sınırında düşürür. | `UYGULANDI & DOĞRULANDI` |
| **PFS-09** | Brute-Force & Rate-Limit | Seçilen pfSense CE sürümünde WebGUI (`sshguard` / login protection), SSH ve stateful kural `max-src-conn-rate` / `max-src-states` mekanizmalarını sürüm dokümantasyonu ve deneyle doğrula, yapılandır. | Ardışık oturum açma denemelerini ve bağlantı taşmalarını kontrollü sınırlar. | `UYGULANDI & DOĞRULANDI` |
| **PFS-10** | Loglama ve Zaman | NTP zaman senkronizasyonunu doğrula; reddedilen (blocked) paketler ve yönetim/kimlik doğrulama olayları için ayrıntılı loglamayı aç. | Olay müdahalesi ve kanıt korelasyonu için tutarlı zaman damgalı log sağlar. | `UYGULANDI & DOĞRULANDI` |
| **PFS-11** | Servis Minimizasyonu | Kullanılmayan servisleri (gereksiz UPnP, DNS Forwarder/Resolver açık arayüz bağlamaları, SNMP vb.) kapat veya yalnızca gerekli arayüzlere bağla. | Gereksiz açık portları ve servis banner sızıntılarını önler. | `UYGULANDI & DOĞRULANDI` |

---

## Bölüm C: Ubuntu Server (DMZ) Sertleştirme ve Lynis Kontrol Listesi

> **NOT:** `Lynis` güvenlik denetimi yalnızca `Ubuntu Server` (`192.168.20.10`) üzerinde çalıştırılır; pfSense CE üzerine doğrudan Lynis kurulmaz.

| Kontrol ID | Kategori | Kontrol Maddesi ve Uygulama Hedefi | Güvenlik Gerekçesi | Durum |
| :--- | :--- | :--- | :--- | :---: |
| **UBU-01** | Lynis Baseline | Sertleştirme öncesi `sudo lynis audit system` çalıştır; ham raporu ve `Hardening Index` değerini `02-Baseline/lynis/` altına kaydet. | Ölçülebilir başlangıç güvenlik skoru oluşturur. | `TAMAMLANDI (56/100)` |
| **UBU-02** | SSH Sertleştirme | `/etc/ssh/sshd_config` içinde `PermitRootLogin no`, `PasswordAuthentication no` (anahtar tabanlı doğrulama), `MaxAuthTries 3`, `AllowUsers` kısıtlamasını uygula + `fail2ban`. | DMZ sunucusuna SSH üzerinden yetkisiz erişimi ve parola kaba kuvvetini önler. | `UYGULANDI & DOĞRULANDI` |
| **UBU-03** | Host Firewall (UFW) | Ubuntu üzerinde `UFW` etkinleştir: varsayılan `deny incoming`, yalnızca gerekli servis portlarına (`80`, `53`, yönetim IP'sinden `22`, test anında `5201`) izin ver. | Ağ güvenlik duvarına ek olarak derinlemesine savunma (defense-in-depth) sağlar. | `UYGULANDI & DOĞRULANDI` |
| **UBU-04** | Servis & Banner | Web sunucusu ve DNS banner bilgilerini gizle/kısıtla (`server_tokens off`, `version none`), gereksiz dinleyen portları kapat. | Saldırganın `nmap` servis taramalarında yazılım sürümü toplamasını zorlaştırır. | `UYGULANDI & DOĞRULANDI` |
| **UBU-05** | Güncelleme & Çekirdek | Güvenlik yamalarını uygula; `sysctl` ağ sertleştirmelerini (`tcp_syncookies`, `rp_filter`, `accept_redirects=0`) yapılandır ve Lynis sonrası denetimi `04-Post-Hardening/lynis/` altına kaydet. | Bilinen zafiyetleri kapatır ve SYN/yönlendirme saldırılarına karşı dayanıklılık sağlar. | `UYGULANDI & DOĞRULANDI (Lynis: 56 → 71)` |

---

## Bölüm D: Standart Risk Puanlama Ölçeği (`1–25`)

Tüm kontroller `03-Hardening/risk-assessment.xlsx` içinde aşağıdaki formülle puanlanır:

$$\text{Risk Puanı} = \text{Olasılık } (1\text{–}5) \times \text{Etki } (1\text{–}5)$$

| Puan Aralığı | Risk Seviyesi | Aksiyon Önceliği |
| :---: | :---: | :--- |
| **1 – 4** | **Düşük** | İzlenir, rutin iyileştirme kapsamındadır. |
| **5 – 9** | **Orta** | Planlı sertleştirme adımında giderilir. |
| **10 – 16** | **Yüksek** | Öncelikli sertleştirme gerektirir. |
| **17 – 25** | **Kritik** | Acil müdahale ve doğrudan erişim kısıtlaması gerektirir. |
