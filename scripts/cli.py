#!/usr/bin/env python3
"""Command-line interface for the Firewall Hardening Audit Workbench."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from app.engine import FirewallEngine
from app.evidence_loader import list_evidence


def print_topology(engine: FirewallEngine, lang: str) -> None:
    hdr = "AĞ TOPOLOJİSİ VE KURAL MODELİ" if lang == "tr" else "NETWORK TOPOLOGY & POLICY MODEL"
    print("=" * 84)
    print(f" {hdr}")
    print("=" * 84)
    for z in engine.topology["zones"]:
        iso = "DHCP=OFF, HostAdapter=OFF" if not z["dhcp_enabled"] else "NAT (Update-Only)"
        print(f"  {z['id']:<5} | {z['vmnet']:<6} | {z['subnet']:<16} | GW: {z['firewall_ip']:<16} | {iso}")
    print("\nHardened pfSense Rules:")
    for iface, rules in engine.topology["firewall_policies"]["hardened"]["rules"].items():
        print(f"  [{iface}]")
        for i, r in enumerate(rules, 1):
            print(f"    {i}. {r['action']:<5} {r['proto']:<7} {r['src']} -> {r['dst']}:{r['port']} | {r['descr']}")


def print_evidence_summary(lang: str) -> None:
    ev = list_evidence()
    hdr = "GERÇEK LABORATUVAR KANIT ENVANTERİ" if lang == "tr" else "REAL LAB EVIDENCE INVENTORY"
    print("=" * 84)
    print(f" {hdr} ({ev['total_files']} files, {round(ev['total_bytes'] / 1024, 1)} KB)")
    print("=" * 84)
    for f in ev["folders"]:
        print(f"  evidence/{f['name']:<20} -> {f['file_count']:>2} files ({round(f['size_bytes'] / 1024, 1):>6} KB)")


def print_compare(engine: FirewallEngine, lang: str) -> None:
    hdr = "ÖNCESİ / SONRASI SİMÜLASYON KARŞILAŞTIRMASI" if lang == "tr" else "BASELINE vs. HARDENED COMPARISON"
    print("=" * 84)
    print(f" {hdr}")
    print("=" * 84)
    for item in engine.compare_all():
        print(f"\n[{item['id']}] {item['name']}")
        for m in ("baseline", "hardened"):
            probes = item[m]["probe_results"]
            if probes:
                summary = " | ".join(f"{p['dst_ip']}:{p['port']}={p['verdict']}" for p in probes)
                print(f"  Sim ({m.upper():<8}): {summary}")
            print(f"  Lab ({m.upper():<8}): {item[m]['real_lab_output']}")
    rk = engine.get_risk_summary()
    lbl = "Toplam Risk Azalması" if lang == "tr" else "Total Risk Reduction"
    print("\n" + "-" * 84)
    print(f" {lbl}: {rk['baseline_total']} -> {rk['hardened_total']} (-{rk['reduction']} pts / -{rk['reduction_pct']}%)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Firewall Hardening Audit CLI")
    parser.add_argument("--mode", choices=["compare", "baseline", "hardened"], default="compare")
    parser.add_argument("--lang", choices=["en", "tr"], default="en")
    parser.add_argument("--topology", action="store_true", help="Print topology and rules")
    parser.add_argument("--evidence", action="store_true", help="Print live evidence/ folder inventory")
    parser.add_argument("--packet", nargs=4, metavar=("SRC", "DST", "PROTO", "PORT"))
    parser.add_argument("--pps", type=int, default=1)
    parser.add_argument("--count", type=int, default=1)
    args = parser.parse_args()

    engine = FirewallEngine()
    if args.topology:
        print_topology(engine, args.lang)
        return 0
    if args.evidence:
        print_evidence_summary(args.lang)
        return 0
    if args.packet:
        src, dst, proto, port = args.packet
        m = "hardened" if args.mode == "compare" else args.mode
        res = engine.evaluate_packet(m, src, dst, proto, int(port), rate_pps=args.pps, packet_count=args.count)
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return 0

    print_compare(engine, args.lang)
    return 0


if __name__ == "__main__":
    sys.exit(main())
