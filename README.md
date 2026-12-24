# Firewall Security Audit & Hardening Workbench (pfSense CE + Ubuntu DMZ)

**Language / Dil:** **English** | [Türkçe (README.tr.md)](README.tr.md)

**Report & Presentation (`rapor/`):** [Final Project Report (.docx)](rapor/Final-Proje-Raporu.docx) | [Presentation Deck (.pptx)](rapor/Firewall-Hardening-Sunum.pptx) | [Markdown Report (.md)](rapor/Firewall-Hardening-Final-Report.md)

A Dockerized Python web workbench, rule-engine simulator, and real VMware lab evidence archive for a Network Security final project built on **pfSense CE 2.9.2-RELEASE** and **Ubuntu Server 26.04.1 LTS** inside isolated virtual networks (`VMnet2`, `VMnet3`, `VMnet4`).

Because VMware disk images (`*.vmdk`, `*.iso`) are multi-gigabyte binaries and cannot be pushed to GitHub, this repository packages:
1. **All real lab evidence** under `evidence/` (`nmap`, `hping3`, `iperf3`, `Lynis`, `tcpdump` `.pcap`, Excel matrices, and pfSense rule screenshots) captured on **26–27 November 2026**.
2. **A live Python + Docker workbench** (`app/`, `web/`, `config/topology.json`) that serves a REST API, evaluates packets against the exact Before/After firewall and UFW rule sets, indexes and renders every raw file inside `evidence/`, and records exportable JSON audit logs.

---

## Quick Start

### Option 1: Docker Compose (Recommended)
```bash
docker compose up --build
# Open http://localhost:8765/
```

### Option 2: Python 3 (No External Dependencies)
On Windows, double-click **`baslat.bat`** to start the server and open `http://127.0.0.1:8765/` automatically, or run manually:
```bash
# Start the web workbench & REST API
python -m app.server --host 127.0.0.1 --port 8765
# Open http://127.0.0.1:8765/

# Run the CLI simulator
python scripts/cli.py --mode compare --lang en
python scripts/cli.py --evidence

# Run automated unit tests (12 security assertions)
python -m unittest discover -s tests -v
```

---

## Key Real Lab Results

| Test / Metric | Before Hardening (26 Nov) | After Hardening (27 Nov) | Change |
| :--- | :--- | :--- | :--- |
| **SimWAN → Firewall Open Ports (`192.168.30.1`)** | `3` (`53`, `80`, `443` — WebGUI exposed) | **`0`** (`1000/1000 filtered`) | `-100%` |
| **Unauthorized LAN → Firewall (`192.168.10.1`)** | `2` (`53`, `80`; `443` sshguard) | **`0`** (`1000/1000 filtered`) | `-100%` |
| **SimWAN → DMZ Open Ports (`192.168.20.10`)** | `3` (`22`, `53`, `80` with full banners) | **`1`** (`80/tcp nginx`, version hidden) | `-66.7%` |
| **1–25 Risk Score (16 Controls)** | `247` (`5` Critical, `9` High, `1` Med, `1` Low) | **`53`** (`0` Critical, `0` High, `1` Med, `15` Low) | `-194 (-78.5%)` |
| **Ubuntu DMZ `Lynis 3.1.6` Index** | `56 / 100` (`2` warnings, `49` suggestions) | **`71 / 100`** (`1` warning, `28` suggestions) | `+15 pts` |
| **Controlled SYN Load (`hping3`, 200 pkts @ 20/s)** | `200 / 200 SA` (`0%` loss) | **`9 / 200 SA`** (`96%` blocked via `OPT1` rate-limit) | Rate-limit active |
| **Separate `iperf3` TCP (`LAN → DMZ`)** | `718 / 717 Mbps` (`0%` UDP loss) | **`728 / 726 Mbps`** (`0%` UDP loss, `0.025 ms` jitter) | Preserved |
| **Authorized Mgmt (`192.168.10.10`)** | Open | **WebGUI `443`, HTTP `80`, DNS `1 ms`, Ed25519 SSH OK** | `100%` working |

---

## Network Architecture & Comparison

![Isolated Network Topology](evidence/01-Architecture/network-topology.png)

![Before and After Comparison](evidence/05-Comparison/comparison-charts.png)

---

## Repository Structure

```text
Firewall-Hardening-Project/
├── rapor/                     # Final academic report (.docx, .md) & 10-slide presentation (.pptx)
├── app/                       # Python backend (rule engine, evidence loader, audit logger, HTTP/REST server)
├── web/                       # Modular dimmed-slate frontend (index.html, css/style.css, js/app.js, assets/)
├── config/
│   └── topology.json          # Machine-readable network zones, hosts, pfSense & UFW rules, 1-25 risk controls
├── evidence/                  # All real VMware lab artifacts neatly grouped
│   ├── 01-Architecture/       # Topology PNG, IP plan, VMnet isolation scripts & backups
│   ├── 02-Baseline/           # Pre-hardening nmap, Lynis, iperf3, hping3, logs & pcaps
│   ├── 03-Hardening/          # Checklist, 1-25 risk-assessment.xlsx, Ubuntu script, sanitized XML, screenshots
│   ├── 04-Post-Hardening/     # Post-hardening nmap, Lynis, iperf3, hping3, logs & pcaps
│   └── 05-Comparison/         # before-after.xlsx & comparison-charts.png
├── scripts/
│   └── cli.py                 # Command-line simulation & evidence inventory tool
├── tests/
│   └── test_engine.py         # 12 automated unittest security assertions
├── Dockerfile                 # python:3.12-slim non-root container
├── docker-compose.yml         # One-command launch on http://localhost:8765
├── Makefile                   # make run | test | cli | docker-up | docker-down
├── requirements.txt           # Pure Python stdlib
├── README.md                  # English documentation
└── README.tr.md               # Turkish documentation
```

---

## Ethics & Limitations

- All scanning and controlled SYN probes (`20 pkt/s`, `200` packets) ran exclusively inside isolated host-only virtual networks (`VMnet2/3/4`) with DHCP and host adapters disabled.
- All passwords, bcrypt hashes, and TLS private keys are masked (`<MASKED_*>`), including inside `evidence/03-Hardening/config-pfSense-pre-hardening.xml`.
- Measurements reflect a single-host VMware environment (`vmxnet3`), self-signed WebGUI TLS, and 1 remaining Lynis warning (`PKGS-7392` due to held `open-vm-tools`).
