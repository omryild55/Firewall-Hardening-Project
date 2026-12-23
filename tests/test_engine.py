"""Unit tests for the pfSense + Ubuntu UFW firewall rule engine and evidence loader."""

import unittest

from app.engine import FirewallEngine
from app.evidence_loader import list_evidence, read_evidence_text


class TestFirewallEngine(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.engine = FirewallEngine()

    def test_01_simwan_fw_webgui_exposed_in_baseline(self) -> None:
        res = self.engine.evaluate_packet("baseline", "192.168.30.100", "192.168.30.1", "tcp", 443)
        self.assertEqual(res["verdict"], "PASS")

    def test_02_simwan_fw_webgui_blocked_when_hardened(self) -> None:
        res = self.engine.evaluate_packet("hardened", "192.168.30.100", "192.168.30.1", "tcp", 443)
        self.assertEqual(res["verdict"], "BLOCK")

    def test_03_simwan_fw_dns_and_http_blocked_when_hardened(self) -> None:
        for port in (53, 80, 22):
            res = self.engine.evaluate_packet("hardened", "192.168.30.100", "192.168.30.1", "tcp", port)
            self.assertEqual(res["verdict"], "BLOCK")

    def test_04_simwan_dmz_http_allowed_with_hidden_banner(self) -> None:
        res = self.engine.evaluate_packet("hardened", "192.168.30.100", "192.168.20.10", "tcp", 80)
        self.assertEqual(res["verdict"], "PASS")
        self.assertIn("Server: nginx", res["banner"])
        self.assertNotIn("1.28.3", res["banner"])

    def test_05_simwan_syn_burst_rate_limited_when_hardened(self) -> None:
        base = self.engine.evaluate_packet("baseline", "192.168.30.100", "192.168.20.10", "tcp", 80, rate_pps=20, packet_count=200)
        hard = self.engine.evaluate_packet("hardened", "192.168.30.100", "192.168.20.10", "tcp", 80, rate_pps=20, packet_count=200)
        self.assertEqual(base["verdict"], "PASS")
        self.assertEqual(base["packets_passed"], 200)
        self.assertEqual(hard["verdict"], "RATE_LIMITED")
        self.assertEqual(hard["packets_passed"], 9)

    def test_06_simwan_dmz_ssh_blocked_when_hardened(self) -> None:
        res = self.engine.evaluate_packet("hardened", "192.168.30.100", "192.168.20.10", "tcp", 22)
        self.assertEqual(res["verdict"], "BLOCK")

    def test_07_dmz_to_lan_lateral_movement_blocked(self) -> None:
        res_ping = self.engine.evaluate_packet("hardened", "192.168.20.10", "192.168.10.10", "icmp", 0)
        res_fw = self.engine.evaluate_packet("hardened", "192.168.20.10", "192.168.10.1", "tcp", 443)
        self.assertEqual(res_ping["verdict"], "BLOCK")
        self.assertEqual(res_fw["verdict"], "BLOCK")

    def test_08_authorized_mint_webgui_and_ssh_allowed(self) -> None:
        res_gui = self.engine.evaluate_packet("hardened", "192.168.10.10", "192.168.10.1", "tcp", 443)
        res_ssh = self.engine.evaluate_packet("hardened", "192.168.10.10", "192.168.20.10", "tcp", 22)
        self.assertEqual(res_gui["verdict"], "PASS")
        self.assertEqual(res_ssh["verdict"], "PASS")

    def test_09_unauthorized_lan_webgui_and_ssh_blocked(self) -> None:
        res_gui = self.engine.evaluate_packet("hardened", "192.168.10.100", "192.168.10.1", "tcp", 443)
        res_ssh = self.engine.evaluate_packet("hardened", "192.168.10.100", "192.168.20.10", "tcp", 22)
        self.assertEqual(res_gui["verdict"], "BLOCK")
        self.assertEqual(res_ssh["verdict"], "BLOCK")

    def test_10_risk_matrix_totals(self) -> None:
        rk = self.engine.get_risk_summary()
        self.assertEqual(rk["count"], 16)
        self.assertEqual(rk["baseline_total"], 247)
        self.assertEqual(rk["hardened_total"], 53)
        self.assertEqual(rk["reduction_pct"], 78.5)

    def test_11_evidence_loader_lists_all_6_folders(self) -> None:
        ev = list_evidence()
        names = [f["name"] for f in ev["folders"]]
        self.assertEqual(
            names,
            [
                "01-Architecture",
                "02-Baseline",
                "03-Hardening",
                "04-Post-Hardening",
                "05-Comparison",
                "06-Report",
            ],
        )
        self.assertGreaterEqual(ev["total_files"], 70)

    def test_12_evidence_loader_blocks_path_traversal(self) -> None:
        with self.assertRaises(PermissionError):
            read_evidence_text("../../config/topology.json")


if __name__ == "__main__":
    unittest.main()
