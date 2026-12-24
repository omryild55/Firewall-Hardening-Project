# Firewall Güvenlik Denetimi ve Sertleştirme Platformu (pfSense CE + Ubuntu DMZ)

**Dil / Language:** **Türkçe** | [English (README.md)](README.md)

**Rapor ve Sunum (`rapor/`):** [Final Proje Raporu (.docx)](rapor/Final-Proje-Raporu.docx) | [Proje Sunumu (.pptx)](rapor/Firewall-Hardening-Sunum.pptx) | [Teknik Rapor (.md)](rapor/Firewall-Hardening-Final-Report.md)

İzole VMware Workstation ağları (`VMnet2`, `VMnet3`, `VMnet4`) üzerinde **pfSense CE 2.9.2-RELEASE** ve **Ubuntu Server 26.04.1 LTS** kullanılarak yürütülen Ağ Güvenliği final projesinin **Docker destekli Python web arayüzünü, kural motoru simülatörünü, birim testlerini ve tüm gerçek laboratuvar kanıtlarını** içerir.

VMware disk imajları (`*.vmdk`, `*.iso`) birkaç gigabayt boyutunda olduğu için GitHub'a yüklenemez. Bunun yerine bu depo şunları bir arada sunar:
1. **`evidence/` altındaki tüm gerçek laboratuvar kanıtları** (`nmap`, `hping3`, `iperf3`, `Lynis`, `tcpdump` `.pcap`, Excel tabloları ve pfSense kural ekran görüntüleri — 26–27 Kasım 2026).
2. **Canlı Python + Docker çalışma ortamı** (`app/`, `web/`, `config/topology.json`): REST API üzerinden paketleri gerçek `Baseline` ve `Hardened` pfSense + UFW kural tablolarından geçirir, `evidence/` klasöründeki tüm ham dosyaları canlı listeler/görüntüler ve indirilebilir JSON denetim logu tutar.

---

## Hızlı Başlangıç

### Seçenek 1: Docker Compose (Önerilen)
```bash
docker compose up --build
# Tarayıcıda açın: http://localhost:8765/
```

### Seçenek 2: Python 3 (Ek Paket Gerektirmez)
Windows'ta **`baslat.bat`** dosyasına çift tıklayarak sunucuyu ve tarayıcıyı (`http://127.0.0.1:8765/`) tek tıkla açabilir veya elle çalıştırabilirsiniz:
```bash
# Web arayüzünü ve REST API sunucusunu başlat
python -m app.server --host 127.0.0.1 --port 8765
# Tarayıcıda açın: http://127.0.0.1:8765/

# Terminal simülatörünü ve kanıt envanterini çalıştır
python scripts/cli.py --mode compare --lang tr
python scripts/cli.py --evidence --lang tr

# Otomatik güvenlik birim testlerini çalıştır (12 test)
python -m unittest discover -s tests -v
```

---

## Gerçek Laboratuvar Sonuçları Özeti

| Test / Metrik | Sertleştirme Öncesi (26 Kas) | Sertleştirme Sonrası (27 Kas) | Fark |
| :--- | :--- | :--- | :--- |
| **SimWAN → Firewall Açık Port (`192.168.30.1`)** | `3` (`53`, `80`, `443` — WebGUI açık) | **`0`** (`1000/1000 filtered`) | `-%100` |
| **Yetkisiz LAN → Firewall (`192.168.10.1`)** | `2` (`53`, `80`; `443` sshguard) | **`0`** (`1000/1000 filtered`) | `-%100` |
| **SimWAN → DMZ Açık Port (`192.168.20.10`)** | `3` (`22`, `53`, `80` tam banner) | **`1`** (`80/tcp nginx`, sürüm gizli) | `-%66.7` |
| **1–25 Risk Puanı (16 Kontrol)** | `247` (`5` Kritik, `9` Yüksek, `1` Orta, `1` Düşük) | **`53`** (`0` Kritik, `0` Yüksek, `1` Orta, `15` Düşük) | `-194 (-%78.5)` |
| **Ubuntu DMZ `Lynis 3.1.6` Puanı** | `56 / 100` (`2` uyarı, `49` öneri) | **`71 / 100`** (`1` uyarı, `28` öneri) | `+15 puan` |
| **Kontrollü SYN Yükü (`hping3`, 200 pkt @ 20/sn)** | `200 / 200 SA` (`%0` kayıp) | **`9 / 200 SA`** (`%96` engellendi — `OPT1` rate-limit) | Rate-limit aktif |
| **Ayrı Deney `iperf3` TCP (`LAN → DMZ`)** | `718 / 717 Mbps` (`%0` UDP kayıp) | **`728 / 726 Mbps`** (`%0` UDP kayıp, `0.025 ms` jitter) | Hız korundu |
| **Yetkili Yönetim (`192.168.10.10`)** | Açık | **WebGUI `443`, HTTP `80`, DNS `1 ms`, Ed25519 SSH OK** | `%100` çalışıyor |

---

## Ağ Mimarisi ve Öncesi / Sonrası Karşılaştırma

![İzole Ağ Topolojisi](evidence/01-Architecture/network-topology.png)

![Öncesi ve Sonrası Karşılaştırma](evidence/05-Comparison/comparison-charts.png)

---

## Depo Yapısı

```text
Firewall-Hardening-Project/
├── rapor/                     # Final akademik raporu (.docx, .md) ve 10 slaytlık sunum (.pptx)
├── app/                       # Python arka ucu (kural motoru, kanıt gezgini, denetim loglayıcı, REST API)
├── web/                       # Modüler koyu arduvaz web arayüzü (index.html, css/style.css, js/app.js, assets/)
├── config/
│   └── topology.json          # Ağ bölgeleri, makineler, pfSense & UFW kuralları, 1–25 risk kontrolleri
├── evidence/                  # Tüm gerçek VMware kanıt klasörleri tek çatı altında
│   ├── 01-Architecture/       # Topoloji PNG, IP planı, VMnet izolasyon yedekleri
│   ├── 02-Baseline/           # Öncesi nmap, Lynis, iperf3, hping3, log & pcap'ler
│   ├── 03-Hardening/          # Kontrol listesi, risk-assessment.xlsx, Ubuntu betiği, maskeli XML, görseller
│   ├── 04-Post-Hardening/     # Sonrası nmap, Lynis, iperf3, hping3, log & pcap'ler
│   └── 05-Comparison/         # before-after.xlsx & comparison-charts.png
├── scripts/
│   └── cli.py                 # Terminal simülatörü ve kanıt envanter aracı
├── tests/
│   └── test_engine.py         # 12 otomatik güvenlik birim testi
├── Dockerfile                 # python:3.12-slim (non-root) konteyner
├── docker-compose.yml         # Tek komutla http://localhost:8765 yayını
├── Makefile                   # make run | test | cli | docker-up | docker-down
├── requirements.txt           # Saf Python standart kütüphanesi
├── README.md                  # İngilizce dokümantasyon
└── README.tr.md               # Türkçe dokümantasyon
```

---

## Etik İlkeler ve Sınırlılıklar

- Tüm tarama ve kontrollü SYN testleri (`20 pkt/sn`, `200` paket) DHCP ve host adaptörü kapatılmış izole sanal ağlarda (`VMnet2/3/4`) yapılmıştır.
- Parolalar, bcrypt hash'leri ve TLS özel anahtarları `evidence/03-Hardening/config-pfSense-pre-hardening.xml` dahil tüm dosyalarda `<MASKED_*>` olarak maskelenmiştir.
- Ölçümler tek host VMware ortamında (`vmxnet3`) yapılmış, çevrimdışı ortamda self-signed WebGUI TLS kullanılmış ve hold edilen `open-vm-tools` nedeniyle Lynis raporunda 1 paket uyarısı (`PKGS-7392`) kalmıştır.
