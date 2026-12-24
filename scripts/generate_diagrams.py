"""Generate crisp, high-contrast dimmed-slate diagrams for the Firewall Hardening Workbench.

Produces:
  - web/assets/network-topology.png & evidence/01-Architecture/network-topology.png (1600x900)
  - web/assets/comparison-charts.png & evidence/05-Comparison/comparison-charts.png (1600x960)

All data reflects verified VMware Workstation lab measurements (26-27 Nov 2026).
Requires Pillow (PIL) and standard Windows Segoe UI / Consolas TrueType fonts.
"""

from __future__ import annotations

import math
import os
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = Path(r"C:\Windows\Fonts")

# GitHub Dimmed Charcoal Slate palette (matches web/css/style.css)
C_BG = "#1c2128"
C_HEADER = "#161b22"
C_CARD = "#22272e"
C_SUBTLE = "#2d333b"
C_BORDER = "#373e47"
C_BORDER_STRONG = "#545d68"
C_INK = "#cdd9e5"
C_MUTED = "#8b949e"

C_BLUE = "#539bf5"
C_BLUE_BG = "#213247"
C_GREEN = "#57ab5a"
C_GREEN_BG = "#24382c"
C_RED = "#e5534b"
C_RED_BG = "#3b2529"
C_AMBER = "#c69026"
C_AMBER_BG = "#383021"

SCALE = 2  # 2x supersampling -> LANCZOS downsample


def s(val: float) -> int:
    return int(round(val * SCALE))


def load_font(name: str, size_1x: int) -> ImageFont.FreeTypeFont:
    path = FONT_DIR / name
    if not path.exists():
        raise FileNotFoundError(f"Required font not found: {path}")
    return ImageFont.truetype(str(path), s(size_1x))


class Fonts:
    def __init__(self) -> None:
        self.h1 = load_font("segoeuib.ttf", 26)
        self.sub = load_font("segoeui.ttf", 14)
        self.card_h = load_font("segoeuib.ttf", 19)
        self.card_h2 = load_font("segoeuib.ttf", 17)
        self.panel_h = load_font("segoeuib.ttf", 18)
        self.bold16 = load_font("segoeuib.ttf", 16)
        self.bold15 = load_font("segoeuib.ttf", 15)
        self.bold14 = load_font("segoeuib.ttf", 14)
        self.bold13 = load_font("segoeuib.ttf", 13)
        self.semi15 = load_font("seguisb.ttf", 15)
        self.semi14 = load_font("seguisb.ttf", 14)
        self.semi13 = load_font("seguisb.ttf", 13)
        self.reg15 = load_font("segoeui.ttf", 15)
        self.reg14 = load_font("segoeui.ttf", 14)
        self.reg13 = load_font("segoeui.ttf", 13)
        self.reg12 = load_font("segoeui.ttf", 12)
        self.mono15b = load_font("consolab.ttf", 15)
        self.mono14b = load_font("consolab.ttf", 14)
        self.mono14 = load_font("consola.ttf", 14)
        self.mono13 = load_font("consola.ttf", 13)
        self.bar_val = load_font("segoeuib.ttf", 16)


def rrect(draw: ImageDraw.ImageDraw, xy: tuple[float, float, float, float], r: float, fill: str, outline: str | None = None, width: float = 1.5) -> None:
    x1, y1, x2, y2 = (s(v) for v in xy)
    draw.rounded_rectangle(
        [x1, y1, x2, y2],
        radius=s(r),
        fill=fill,
        outline=outline,
        width=max(1, s(width)) if outline else 0,
    )


def text_wh(draw: ImageDraw.ImageDraw, txt: str, font: ImageFont.FreeTypeFont) -> tuple[float, float]:
    bbox = draw.textbbox((0, 0), txt, font=font)
    return (bbox[2] - bbox[0]) / SCALE, (bbox[3] - bbox[1]) / SCALE


def draw_text(draw: ImageDraw.ImageDraw, x: float, y: float, txt: str, font: ImageFont.FreeTypeFont, fill: str, anchor: str = "la") -> None:
    draw.text((s(x), s(y)), txt, font=font, fill=fill, anchor=anchor)


def draw_pill(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    txt: str,
    font: ImageFont.FreeTypeFont,
    fg: str,
    bg: str,
    border: str,
    pad_x: float = 12,
    pad_y: float = 5,
    right_align: bool = False,
    left_align: bool = False,
) -> tuple[float, float, float, float]:
    tw, th = text_wh(draw, txt, font)
    w = tw + pad_x * 2
    h = th + pad_y * 2 + 2
    if right_align:
        x2 = cx
        x1 = x2 - w
        y1 = cy - h / 2
        y2 = cy + h / 2
    elif left_align:
        x1 = cx
        x2 = x1 + w
        y1 = cy - h / 2
        y2 = cy + h / 2
    else:
        x1 = cx - w / 2
        x2 = cx + w / 2
        y1 = cy - h / 2
        y2 = cy + h / 2
    rrect(draw, (x1, y1, x2, y2), r=h / 2, fill=bg, outline=border, width=1.2)
    draw_text(draw, (x1 + x2) / 2, (y1 + y2) / 2, txt, font, fg, anchor="mm")
    return (x1, y1, x2, y2)


def draw_arrow(
    draw: ImageDraw.ImageDraw,
    p1: tuple[float, float],
    p2: tuple[float, float],
    color: str,
    width: float = 2.6,
    dashed: bool = False,
    both_ends: bool = False,
) -> None:
    x1, y1 = p1
    x2, y2 = p2
    dx, dy = x2 - x1, y2 - y1
    dist = math.hypot(dx, dy)
    if dist < 1:
        return
    ux, uy = dx / dist, dy / dist

    if dashed:
        dash_len = 10.0
        gap_len = 7.0
        pos = 10.0 if both_ends else 0.0
        end = dist - 10.0
        while pos < end:
            seg_end = min(pos + dash_len, end)
            sx1, sy1 = x1 + ux * pos, y1 + uy * pos
            sx2, sy2 = x1 + ux * seg_end, y1 + uy * seg_end
            draw.line([s(sx1), s(sy1), s(sx2), s(sy2)], fill=color, width=max(1, s(width)))
            pos += dash_len + gap_len
    else:
        sx1, sy1 = (x1 + ux * 8, y1 + uy * 8) if both_ends else (x1, y1)
        sx2, sy2 = x2 - ux * 8, y2 - uy * 8
        draw.line([s(sx1), s(sy1), s(sx2), s(sy2)], fill=color, width=max(1, s(width)))

    def arrowhead(tip_x: float, tip_y: float, dir_x: float, dir_y: float) -> None:
        head_l = 12.0
        head_w = 6.5
        bx, by = tip_x - dir_x * head_l, tip_y - dir_y * head_l
        px, py = -dir_y * head_w, dir_x * head_w
        pts = [
            (s(tip_x), s(tip_y)),
            (s(bx + px), s(by + py)),
            (s(bx - px), s(by - py)),
        ]
        draw.polygon(pts, fill=color)

    arrowhead(x2, y2, ux, uy)
    if both_ends:
        arrowhead(x1, y1, -ux, -uy)


def build_topology(f: Fonts) -> Image.Image:
    W, H = 1600, 900
    img = Image.new("RGB", (s(W), s(H)), C_BG)
    d = ImageDraw.Draw(img)

    # Header bar
    d.rectangle([0, 0, s(W), s(88)], fill=C_HEADER)
    d.line([0, s(88), s(W), s(88)], fill=C_BORDER, width=s(1.5))
    draw_text(d, 36, 20, "Firewall Güvenlik Denetimi — İzole Laboratuvar Topolojisi", f.h1, C_INK)
    draw_text(
        d,
        36,
        56,
        "VMware Workstation 26.0.1 (Windows 11 Host)  |  pfSense CE 2.9.2-RELEASE  +  Ubuntu Server 26.04.1 LTS (DMZ)",
        f.sub,
        C_MUTED,
    )
    draw_pill(
        d,
        W - 36,
        44,
        "TAM İZOLASYON  •  VMnet2 / VMnet3 / VMnet4",
        f.bold13,
        C_GREEN,
        C_GREEN_BG,
        C_GREEN,
        pad_x=16,
        pad_y=7,
        right_align=True,
    )

    # Column geometry (generous gaps for clean arrow labels)
    # Left col: 36..496 (w=460)
    # Gap left->center: 496..610 (114px)
    # Center col: 610..990 (w=380)
    # Gap center->right: 990..1104 (114px)
    # Right col: 1104..1564 (w=460)

    # --- LEFT TOP: WAN (VMnet8 NAT) ---
    rrect(d, (36, 114, 496, 362), 10, C_CARD, C_AMBER, 2)
    draw_text(d, 56, 134, "WAN — Güncelleme Ağı", f.card_h, C_AMBER)
    draw_pill(d, 476, 146, "VMnet8 · NAT", f.bold13, C_AMBER, C_AMBER_BG, C_AMBER, pad_x=11, pad_y=4, right_align=True)
    draw_text(d, 56, 170, "192.168.143.0/24  |  GW: 192.168.143.2", f.mono14b, C_INK)

    rrect(d, (54, 204, 478, 342), 8, C_SUBTLE, C_BORDER, 1.2)
    draw_text(d, 70, 218, "ETİK VE İZOLASYON SINIRI", f.bold13, C_AMBER)
    draw_text(d, 70, 246, "• Yalnızca kontrollü paket güncellemeleri", f.reg14, C_INK)
    draw_text(d, 70, 276, "• Okul / gerçek ağa tarama KESİNLİKLE YASAK", f.bold14, C_RED)
    draw_text(d, 70, 306, "• Kali Linux bu ağa bağlanmaz (VMnet8 kapalı)", f.reg14, C_MUTED)

    # --- LEFT BOTTOM: Simüle WAN (VMnet4) ---
    rrect(d, (36, 404, 496, 782), 10, C_CARD, C_RED, 2)
    draw_text(d, 56, 424, "Simüle WAN — Dış Test Ağı", f.card_h, C_RED)
    draw_pill(d, 476, 436, "VMnet4 · İzole", f.bold13, C_RED, C_RED_BG, C_RED, pad_x=11, pad_y=4, right_align=True)
    draw_text(d, 56, 460, "192.168.30.0/24  |  DHCP: KAPALI  |  Host: KAPALI", f.mono14, C_INK)

    rrect(d, (54, 496, 478, 762), 8, C_SUBTLE, C_BORDER, 1.2)
    draw_text(d, 70, 514, "Kali Linux — Dış Test / Saldırgan VM", f.bold16, C_INK)
    draw_pill(d, 462, 524, "2 vCPU · 4 GB", f.bold13, C_MUTED, C_CARD, C_BORDER_STRONG, pad_x=10, pad_y=3, right_align=True)
    draw_text(d, 70, 552, "IP: 192.168.30.100/24  (GW: 192.168.30.1)", f.mono14b, C_RED)
    draw_text(d, 70, 588, "• Araçlar: nmap, hping3 (20 pkt/sn), tcpdump", f.reg14, C_INK)
    draw_text(d, 70, 620, "• Testler: Dış port/servis taraması, WebGUI", f.reg14, C_INK)
    draw_text(d, 82, 646, "izolasyonu, OPT1 kontrollü SYN hız sınırı", f.reg14, C_INK)
    draw_text(d, 70, 682, "• Sonuç: FW 3→0 port | DMZ 3→1 port (HTTP 80)", f.semi14, C_GREEN)
    draw_text(d, 70, 718, "Yalnızca izole sanal ağlarda çalışır.", f.reg13, C_MUTED)

    # --- CENTER: pfSense CE 2.9.2 Firewall VM ---
    rrect(d, (610, 174, 990, 722), 12, C_CARD, C_BLUE, 2.2)
    # Top accent header inside pfSense card
    rrect(d, (610, 174, 990, 260), 12, C_BLUE_BG, C_BLUE, 2.2)
    d.rectangle([s(612), s(244), s(988), s(262)], fill=C_BLUE_BG)
    d.line([s(610), s(260), s(990), s(260)], fill=C_BLUE, width=s(1.5))

    draw_text(d, 800, 204, "pfSense CE 2.9.2-RELEASE", f.card_h, C_INK, anchor="mm")
    draw_text(d, 800, 234, "Çevre Güvenlik Duvarı  |  2 vCPU · 2 GB RAM", f.reg14, C_BLUE, anchor="mm")

    nics = [
        ("NIC 1  —  WAN (VMnet8)", "DHCP  (192.168.143.x / 24)", C_AMBER),
        ("NIC 2  —  OPT1 / SimWAN (VMnet4)", "192.168.30.1 / 24  (Statik)", C_RED),
        ("NIC 3  —  LAN (VMnet2)", "192.168.10.1 / 24  (Statik)", C_BLUE),
        ("NIC 4  —  DMZ / OPT2 (VMnet3)", "192.168.20.1 / 24  (Statik)", C_GREEN),
    ]
    nic_y_centers: list[float] = []
    y_cur = 282
    for title, ip_line, col in nics:
        rrect(d, (630, y_cur, 970, y_cur + 84), 8, C_SUBTLE, C_BORDER_STRONG, 1.3)
        # Left accent bar
        rrect(d, (630, y_cur, 638, y_cur + 84), 4, col, None, 0)
        draw_text(d, 654, y_cur + 16, title, f.bold15, C_INK)
        draw_text(d, 654, y_cur + 46, ip_line, f.mono14b, col)
        nic_y_centers.append(y_cur + 42)
        y_cur += 98

    # Bottom status inside pfSense card
    rrect(d, (630, 676, 970, 708), 6, C_GREEN_BG, C_GREEN, 1.2)
    draw_text(d, 800, 692, "Açık Port: 0/1000 • Anti-Lockout: Kapalı • SSH: Kapalı", f.bold13, C_GREEN, anchor="mm")

    # --- RIGHT TOP: LAN (VMnet2) ---
    rrect(d, (1104, 114, 1564, 412), 10, C_CARD, C_BLUE, 2)
    draw_text(d, 1124, 134, "LAN — İç Ağ ve Yönetim", f.card_h, C_BLUE)
    draw_pill(d, 1544, 146, "VMnet2 · Host-only", f.bold13, C_BLUE, C_BLUE_BG, C_BLUE, pad_x=11, pad_y=4, right_align=True)
    draw_text(d, 1124, 170, "192.168.10.0/24  |  DHCP: KAPALI  |  Host: KAPALI", f.mono14, C_INK)

    # LAN Host 1: Mint
    rrect(d, (1122, 206, 1546, 296), 8, C_SUBTLE, C_GREEN, 1.3)
    draw_text(d, 1138, 220, "Linux Mint — Yetkili Yönetim VM", f.bold15, C_INK)
    draw_pill(d, 1532, 230, "192.168.10.10", f.mono14b, C_GREEN, C_GREEN_BG, C_GREEN, pad_x=10, pad_y=3, right_align=True)
    draw_text(d, 1138, 254, "Tek yetkili WebGUI (HTTPS 443) + DMZ Ed25519 SSH", f.reg13, C_MUTED)

    # LAN Host 2: Kali internal
    rrect(d, (1122, 310, 1546, 396), 8, C_SUBTLE, C_AMBER, 1.3)
    draw_text(d, 1138, 324, "Kali Linux — İç Test Fazı (Yetkisiz)", f.bold15, C_INK)
    draw_pill(d, 1532, 334, "192.168.10.100", f.mono14b, C_AMBER, C_AMBER_BG, C_AMBER, pad_x=10, pad_y=3, right_align=True)
    draw_text(d, 1138, 358, "Yetkisiz LAN tarama (2→0 port), brute-force & iperf3", f.reg13, C_MUTED)

    # --- RIGHT BOTTOM: DMZ (VMnet3) ---
    rrect(d, (1104, 474, 1564, 782), 10, C_CARD, C_GREEN, 2)
    draw_text(d, 1124, 494, "DMZ — Sunucu Ağı", f.card_h, C_GREEN)
    draw_pill(d, 1544, 506, "VMnet3 · Host-only", f.bold13, C_GREEN, C_GREEN_BG, C_GREEN, pad_x=11, pad_y=4, right_align=True)
    draw_text(d, 1124, 530, "192.168.20.0/24  |  DHCP: KAPALI  |  Host: KAPALI", f.mono14, C_INK)

    rrect(d, (1122, 564, 1546, 762), 8, C_SUBTLE, C_BORDER, 1.2)
    draw_text(d, 1138, 580, "Ubuntu Server 26.04.1 LTS", f.bold16, C_INK)
    draw_pill(d, 1532, 590, "2 vCPU · 2 GB", f.bold13, C_MUTED, C_CARD, C_BORDER_STRONG, pad_x=10, pad_y=3, right_align=True)
    draw_text(d, 1138, 616, "IP: 192.168.20.10/24  (GW: 192.168.20.1)", f.mono14b, C_GREEN)
    draw_text(d, 1138, 650, "• Servisler: nginx (80) · BIND9 (53) · SSH (22) · iperf3", f.reg14, C_INK)
    draw_text(d, 1138, 680, "• Sertleştirme: UFW Aktif · fail2ban · Banner gizli", f.reg14, C_INK)
    draw_text(d, 1138, 714, "• Lynis 3.1.6 Skoru: 56 → 71 / 100 (+15 puan)", f.semi14, C_GREEN)

    # --- CONNECTOR ARROWS & CLEAN PILL LABELS ---
    # 1) WAN <-> pfSense NIC 1 (amber)
    draw_arrow(d, (498, 260), (608, nic_y_centers[0]), C_AMBER, width=2.8, both_ends=True)
    draw_pill(d, 553, 290, "Güncelleme", f.bold13, C_AMBER, C_BG, C_AMBER, pad_x=9, pad_y=3)

    # 2) SimWAN -> pfSense NIC 2 (red dashed)
    draw_arrow(d, (498, 540), (608, nic_y_centers[1]), C_RED, width=2.8, dashed=True)
    draw_pill(d, 553, 476, "Dış Test", f.bold13, C_RED, C_BG, C_RED, pad_x=9, pad_y=3)
    draw_pill(d, 553, 506, "Yalnız DMZ:80", f.bold13, C_RED, C_RED_BG, C_RED, pad_x=8, pad_y=3)

    # 3) pfSense NIC 3 <-> LAN (blue)
    draw_arrow(d, (992, nic_y_centers[2]), (1102, 270), C_BLUE, width=2.8, both_ends=True)
    draw_pill(d, 1047, 368, "Yönetim 443", f.bold13, C_BLUE, C_BG, C_BLUE, pad_x=8, pad_y=3)
    draw_pill(d, 1047, 398, "(.10.10)", f.mono13, C_BLUE, C_BLUE_BG, C_BLUE, pad_x=8, pad_y=3)

    # 4) pfSense NIC 4 <-> DMZ (green)
    draw_arrow(d, (992, nic_y_centers[3]), (1102, 636), C_GREEN, width=2.8, both_ends=True)
    draw_pill(d, 1047, 650, "İzinli Servis", f.bold13, C_GREEN, C_BG, C_GREEN, pad_x=9, pad_y=3)

    # 5) Blocked vertical indicator between DMZ and LAN (red)
    d.line([s(1334), s(414), s(1334), s(472)], fill=C_RED, width=s(3))
    draw_pill(d, 1334, 443, "×  DMZ → LAN TRAFİĞİ ENGELLİ (DROP + LOG)", f.bold13, C_RED, C_RED_BG, C_RED, pad_x=14, pad_y=5)

    # --- BOTTOM LEGEND BAR ---
    rrect(d, (36, 808, 1564, 872), 8, C_CARD, C_BORDER, 1.5)
    lx = 60
    ly = 840
    legend_items = [
        (C_GREEN, False, "İzinli Servis Trafiği"),
        (C_BLUE, False, "Yetkili Yönetim Trafiği (.10.10)"),
        (C_RED, True, "Engellenen / Dış Test Trafiği"),
        (C_AMBER, False, "Yalnızca Güncelleme Çıkışı (VMnet8)"),
    ]
    for col, dashed, lbl in legend_items:
        if dashed:
            d.line([s(lx), s(ly), s(lx + 14), s(ly)], fill=col, width=s(3.5))
            d.line([s(lx + 20), s(ly), s(lx + 34), s(ly)], fill=col, width=s(3.5))
        else:
            d.line([s(lx), s(ly), s(lx + 34), s(ly)], fill=col, width=s(3.5))
        draw_text(d, lx + 44, ly, lbl, f.semi14, C_INK, anchor="lm")
        tw, _ = text_wh(d, lbl, f.semi14)
        lx += 44 + tw + 34

    draw_text(d, 1542, ly, "26–27 Kasım 2026  |  İzole VMware Lab", f.mono13, C_MUTED, anchor="rm")

    return img.resize((W, H), Image.Resampling.LANCZOS)


def draw_bar_chart(
    d: ImageDraw.ImageDraw,
    f: Fonts,
    box: tuple[float, float, float, float],
    categories: list[tuple[str, str]],
    before_vals: list[int],
    after_vals: list[int],
    y_max: int,
    y_ticks: list[int],
) -> None:
    x1, y1, x2, y2 = box
    plot_l = x1 + 48
    plot_r = x2 - 16
    plot_t = y1 + 22
    plot_b = y2 - 58
    plot_h = plot_b - plot_t

    # Grid lines & Y axis labels
    for tv in y_ticks:
        ty = plot_b - (tv / y_max) * plot_h
        col = C_BORDER_STRONG if tv == 0 else C_SUBTLE
        d.line([s(plot_l), s(ty), s(plot_r), s(ty)], fill=col, width=s(1.2))
        draw_text(d, plot_l - 10, ty, str(tv), f.mono13, C_MUTED, anchor="rm")

    n = len(categories)
    group_w = (plot_r - plot_l) / n
    bar_w = min(46.0, group_w * 0.28)
    gap = 10.0

    for i, ((label, sub), bv, av) in enumerate(zip(categories, before_vals, after_vals)):
        cx = plot_l + group_w * (i + 0.5)
        bx1 = cx - gap / 2 - bar_w
        bx2 = cx - gap / 2
        ax1 = cx + gap / 2
        ax2 = cx + gap / 2 + bar_w

        # Before bar (red)
        bh = (bv / y_max) * plot_h
        if bv > 0:
            rrect(d, (bx1, plot_b - bh, bx2, plot_b), 5, C_RED, None, 0)
            d.rectangle([s(bx1), s(plot_b - 6), s(bx2), s(plot_b)], fill=C_RED)
        else:
            d.rectangle([s(bx1), s(plot_b - 3), s(bx2), s(plot_b)], fill=C_RED)
        draw_text(d, (bx1 + bx2) / 2, plot_b - bh - 12, str(bv), f.bar_val, C_RED, anchor="mm")

        # After bar (green)
        ah = (av / y_max) * plot_h
        if av > 0:
            rrect(d, (ax1, plot_b - ah, ax2, plot_b), 5, C_GREEN, None, 0)
            d.rectangle([s(ax1), s(plot_b - 6), s(ax2), s(plot_b)], fill=C_GREEN)
        else:
            d.rectangle([s(ax1), s(plot_b - 3), s(ax2), s(plot_b)], fill=C_GREEN)
        draw_text(d, (ax1 + ax2) / 2, plot_b - ah - 12, str(av), f.bar_val, C_GREEN, anchor="mm")

        # X labels
        draw_text(d, cx, plot_b + 18, label, f.bold14, C_INK, anchor="mm")
        if sub:
            draw_text(d, cx, plot_b + 40, sub, f.reg12, C_MUTED, anchor="mm")


def build_comparison(f: Fonts) -> Image.Image:
    W, H = 1600, 960
    img = Image.new("RGB", (s(W), s(H)), C_BG)
    d = ImageDraw.Draw(img)

    # Header bar
    d.rectangle([0, 0, s(W), s(88)], fill=C_HEADER)
    d.line([0, s(88), s(W), s(88)], fill=C_BORDER, width=s(1.5))
    draw_text(d, 36, 20, "Sertleştirme Öncesi ve Sonrası — Ölçümlü Karşılaştırma", f.h1, C_INK)
    draw_text(
        d,
        36,
        56,
        "pfSense CE 2.9.2-RELEASE & Ubuntu Server 26.04.1 LTS (DMZ)  |  Gerçek VMware Lab Verileri (26–27 Kasım 2026)",
        f.sub,
        C_MUTED,
    )

    # Header legend pills
    draw_pill(d, W - 36, 44, "■  Sonrası (27 Kas)", f.bold14, C_GREEN, C_GREEN_BG, C_GREEN, pad_x=14, pad_y=6, right_align=True)
    draw_pill(d, W - 224, 44, "■  Öncesi (26 Kas)", f.bold14, C_RED, C_RED_BG, C_RED, pad_x=14, pad_y=6, right_align=True)

    # 2x2 Panel Grid
    # Left col: 36..784 (w=748), Right col: 816..1564 (w=748)
    # Row 1: 112..516 (h=404), Row 2: 540..932 (h=392)

    # --- PANEL 1: Open Ports ---
    rrect(d, (36, 112, 784, 516), 10, C_CARD, C_BORDER, 1.5)
    draw_text(d, 60, 134, "1. Açık Port Sayısı (nmap -sS -sV, Top 1000 TCP)", f.panel_h, C_INK)
    draw_bar_chart(
        d,
        f,
        (56, 174, 764, 500),
        [
            ("SimWAN → FW", "53, 80, 443 → 0"),
            ("SimWAN → DMZ", "22, 53, 80 → yalnız 80"),
            ("LAN → FW", "53, 80 → 0"),
            ("LAN → DMZ", "22 kapandı · banner gizli"),
        ],
        [3, 3, 2, 3],
        [0, 1, 0, 2],
        y_max=4,
        y_ticks=[0, 1, 2, 3, 4],
    )

    # --- PANEL 2: 1-25 Risk Score ---
    rrect(d, (816, 112, 1564, 516), 10, C_CARD, C_BORDER, 1.5)
    draw_text(d, 840, 134, "2. Risk Matrisi Dağılımı (1–25 Ölçeği, 16 Kontrol)", f.panel_h, C_INK)
    rrect(d, (840, 170, 1540, 208), 7, C_GREEN_BG, C_GREEN, 1.3)
    draw_text(
        d,
        1190,
        189,
        "Toplam Risk Puanı:  247  →  53   (-194 Puan  |  -%78.5 Azalma)",
        f.bold15,
        C_GREEN,
        anchor="mm",
    )
    draw_bar_chart(
        d,
        f,
        (836, 218, 1544, 500),
        [
            ("Kritik (17–25)", "5 → 0"),
            ("Yüksek (10–16)", "9 → 0"),
            ("Orta (5–9)", "Yalnız Lynis"),
            ("Düşük (1–4)", "1 → 15 kontrol"),
        ],
        [5, 9, 1, 1],
        [0, 0, 1, 15],
        y_max=16,
        y_ticks=[0, 4, 8, 12, 16],
    )

    # --- PANEL 3: Ubuntu Lynis ---
    rrect(d, (36, 540, 784, 932), 10, C_CARD, C_BORDER, 1.5)
    draw_text(d, 60, 562, "3. Ubuntu Server 26.04 — Lynis 3.1.6 Sistem Denetimi", f.panel_h, C_INK)
    draw_bar_chart(
        d,
        f,
        (56, 594, 764, 868),
        [
            ("Hardening Index", "+15 puan (0–100)"),
            ("Öneriler (Suggestions)", "-21 adet azalma"),
            ("Uyarılar (Warnings)", "NAME-4210 giderildi"),
        ],
        [56, 49, 2],
        [71, 28, 1],
        y_max=80,
        y_ticks=[0, 20, 40, 60, 80],
    )
    rrect(d, (60, 878, 760, 914), 7, C_SUBTLE, C_BORDER, 1.2)
    draw_text(
        d,
        410,
        896,
        "Host Firewall (UFW):  Kapalı → Aktif     |     Intrusion Prevention (fail2ban):  Kapalı → Aktif",
        f.bold14,
        C_GREEN,
        anchor="mm",
    )

    # --- PANEL 4: Performance & Controlled SYN ---
    rrect(d, (816, 540, 1564, 932), 10, C_CARD, C_BORDER, 1.5)
    draw_text(d, 840, 562, "4. Performans ve Kontrollü SYN Dayanıklılığı", f.panel_h, C_INK)

    perf_cards = [
        (
            C_BLUE,
            C_BLUE_BG,
            "iperf3 TCP Throughput (LAN → DMZ, 15s)",
            "+10 Mbps · Kararlı",
            "Öncesi: 718 / 717 Mbps (38 retr)   →   Sonrası: 728 / 726 Mbps (72 retr)",
        ),
        (
            C_GREEN,
            C_GREEN_BG,
            "iperf3 UDP 100M & Ping RTT (Sabit Koşul)",
            "%0 Kayıp Korundu",
            "UDP: %0 kayıp (0.202 → 0.025 ms jitter)   |   Ping: 0.776 → 1.607 ms",
        ),
        (
            C_RED,
            C_RED_BG,
            "hping3 Kontrollü SYN (VMnet4, 200 pkt @ 20/s)",
            "%96 Blok · OPT1 Limit",
            "Öncesi: 200 / 200 SA (%0 kayıp)   →   Sonrası: 9 / 200 SA (%96 engellendi)",
        ),
        (
            C_GREEN,
            C_GREEN_BG,
            "Meşru Trafik & Segmentasyon (192.168.10.10 Mint)",
            "%100 İzinli / İzole",
            "WebGUI 443: HTTP/2 200 · DMZ HTTP: 200 · DNS: 1 ms · SSH: Key OK · DMZ→LAN: Bloklu",
        ),
    ]

    cy = 602
    for col, col_bg, title, badge, detail in perf_cards:
        rrect(d, (840, cy, 1540, cy + 72), 8, C_SUBTLE, C_BORDER, 1.2)
        rrect(d, (840, cy, 847, cy + 72), 4, col, None, 0)
        draw_text(d, 862, cy + 13, title, f.bold15, C_INK)
        draw_pill(d, 1524, cy + 23, badge, f.bold13, col, col_bg, col, pad_x=10, pad_y=3, right_align=True)
        draw_text(d, 862, cy + 44, detail, f.reg13, C_MUTED)
        cy += 82

    return img.resize((W, H), Image.Resampling.LANCZOS)


def main() -> None:
    fonts = Fonts()

    topo = build_topology(fonts)
    topo_targets = [
        ROOT / "web" / "assets" / "network-topology.png",
        ROOT / "evidence" / "01-Architecture" / "network-topology.png",
    ]
    for p in topo_targets:
        p.parent.mkdir(parents=True, exist_ok=True)
        topo.save(p, format="PNG", optimize=True)
        print(f"Saved {p} ({topo.size[0]}x{topo.size[1]})")

    comp = build_comparison(fonts)
    comp_targets = [
        ROOT / "web" / "assets" / "comparison-charts.png",
        ROOT / "evidence" / "05-Comparison" / "comparison-charts.png",
    ]
    for p in comp_targets:
        p.parent.mkdir(parents=True, exist_ok=True)
        comp.save(p, format="PNG", optimize=True)
        print(f"Saved {p} ({comp.size[0]}x{comp.size[1]})")


if __name__ == "__main__":
    main()
