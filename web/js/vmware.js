/* VMware Workstation 17.6 / 26.0 — 4-VM Interactive Digital Twin
 * Replicates pfSense-CE, LinuxMint-Mgmt, Ubuntu-DMZ, and Kali-Test
 * with live Python /api/simulate rule evaluation and 8-step guided walkthrough.
 */

(function () {
  const VM_CRED = { user: "omer", pass: "Dersdenemesi55." };

  const VM_META = {
    pfsense: {
      id: "pfsense",
      name: "pfSense-CE",
      os: "pfSense CE 2.9.2-RELEASE (FreeBSD/amd64)",
      ram: "2 GB",
      cpu: "2",
      disk: "20 GB",
      iso: "netgate-installer-v1.2-RELEASE-amd64.iso",
      vmx: "D:\\Okul Projeleri\\ag_final\\VMs\\pfSense-CE\\pfSense-CE.vmx",
      nics: [
        "NIC 1: NAT (VMnet8 — 192.168.143.128)",
        "NIC 2: Custom (VMnet4 — OPT1 192.168.30.1)",
        "NIC 3: Custom (VMnet2 — LAN 192.168.10.1)",
        "NIC 4: Custom (VMnet3 — OPT2 192.168.20.1)"
      ],
      descTr: "Çevre güvenlik duvarı ve 4 bacaklı yönlendirici (WAN, SimWAN, LAN, DMZ).",
      descEn: "Perimeter firewall & 4-NIC router (WAN, SimWAN, LAN, DMZ)."
    },
    mint: {
      id: "mint",
      name: "LinuxMint-Mgmt",
      os: "Linux Mint 22.2 Cinnamon 64-bit",
      ram: "2 GB",
      cpu: "2",
      disk: "25 GB",
      iso: "linuxmint.iso",
      vmx: "D:\\Okul Projeleri\\ag_final\\VMs\\LinuxMint-Mgmt\\LinuxMint-Mgmt.vmx",
      nics: ["Network Adapter: Custom (VMnet2 — 192.168.10.10/24)"],
      descTr: "Tek yetkili yönetim istemcisi (WebGUI HTTPS 443 & Ed25519 SSH).",
      descEn: "Sole authorized management workstation (WebGUI 443 & Ed25519 SSH)."
    },
    ubuntu: {
      id: "ubuntu",
      name: "Ubuntu-DMZ",
      os: "Ubuntu Server 26.04.1 LTS (ubuntudmz)",
      ram: "2 GB",
      cpu: "2",
      disk: "25 GB",
      iso: "ubuntu-26.04.1-live-server-amd64.iso",
      vmx: "D:\\Okul Projeleri\\ag_final\\VMs\\Ubuntu-DMZ\\Ubuntu-DMZ.vmx",
      nics: ["Network Adapter: Custom (VMnet3 — 192.168.20.10/24)"],
      descTr: "DMZ hedef sunucusu: nginx (80), BIND9 (53), OpenSSH (22), UFW, fail2ban, Lynis.",
      descEn: "DMZ target server: nginx (80), BIND9 (53), OpenSSH (22), UFW, fail2ban, Lynis."
    },
    kali: {
      id: "kali",
      name: "Kali-Test",
      os: "Kali GNU/Linux Rolling 2026.2 (XFCE)",
      ram: "4 GB",
      cpu: "2",
      disk: "40 GB",
      iso: "kali-linux-2026.2-installer-amd64.iso",
      vmx: "D:\\Okul Projeleri\\ag_final\\VMs\\Kali-Test\\Kali-Test.vmx",
      nics: ["Network Adapter: Custom (VMnet4 — 192.168.30.100/24)"],
      descTr: "Dış (VMnet4) ve iç (VMnet2) test / saldırgan makinesi (nmap, hping3, iperf3).",
      descEn: "External (VMnet4) & internal (VMnet2) audit/attacker VM (nmap, hping3, iperf3)."
    }
  };

  const PFS_BOOT = [
    "External config loader 1.0 is now starting... da0p1 da0p2 da0p3 da0p4 cd0",
    "Launching the init system... Updating CPU Microcode...",
    "CPU: 13th Gen Intel(R) Core(TM) i7-13700H (2918.40-MHz K8-class CPU)",
    "Hypervisor: Origin = \"VMwareVMware\"",
    "vmx0: <VMware VMXNET3 Ethernet Adapter> Ethernet address: 00:0c:29:1e:10:a8",
    "vmx1: <VMware VMXNET3 Ethernet Adapter> Ethernet address: 00:0c:29:1e:10:b2",
    "vmx2: <VMware VMXNET3 Ethernet Adapter> Ethernet address: 00:0c:29:1e:10:bc",
    "vmx3: <VMware VMXNET3 Ethernet Adapter> Ethernet address: 00:0c:29:1e:10:c6",
    "Starting device manager (devd)...done.",
    "Loading configuration...done.",
    "Configuring WAN interface...done.",
    "Configuring LAN interface...done.",
    "Configuring OPT1 interface...done.",
    "Configuring OPT2 interface...done.",
    "Configuring firewall......done.",
    "Starting PFLOG...done.",
    "Starting DNS Resolver...done.",
    "Bootup complete"
  ];

  const PFS_MENU = `pfSense 2.9.2-RELEASE amd64 20261119-2004
Bootup complete

FreeBSD/amd64 (pfSense.home.arpa) (ttyv0)

VMware Virtual Machine - Netgate Device ID: beea8e8b7656ce5f0d1b

*** Welcome to pfSense 2.9.2-RELEASE (amd64) on pfSense ***

 WAN (wan)       -> vmx0 -> v4/DHCP4: 192.168.143.128/24
 LAN (lan)       -> vmx2 -> v4: 192.168.10.1/24
 OPT1 (opt1)     -> vmx1 -> v4: 192.168.30.1/24
 OPT2 (opt2)     -> vmx3 -> v4: 192.168.20.1/24

 0) Logout / Disconnect SSH                  9) pfTop
 1) Assign Interfaces                       10) Filter Logs
 2) Set interface(s) IP address             11) Restart GUI
 3) Reset admin account and password        12) PHP shell + pfSense tools
 4) Reset to factory defaults               13) Update from console
 5) Reboot system                           14) Enable Secure Shell (sshd)
 6) Halt system                             15) Restore recent configuration
 7) Ping host                               16) Restart PHP-FPM
 8) Shell`;

  const UBU_BOOT = [
    "[  OK  ] Started systemd-journald.service - Journal Service.",
    "[  OK  ] Reached target network-online.target - Network is Online (ens160: 192.168.20.10/24).",
    "[  OK  ] Started nginx.service - A high performance web server.",
    "[  OK  ] Started named.service - BIND Domain Name Server.",
    "[  OK  ] Started ssh.service - OpenBSD Secure Shell server.",
    "[  OK  ] Started ufw.service - Uncomplicated firewall.",
    "[  OK  ] Started fail2ban.service - Fail2Ban Service.",
    "[  OK  ] Started iperf3.service - iperf3 bandwidth server (:5201)."
  ];

  const UBU_LOGIN_BANNER = `Ubuntu 26.04.1 LTS ubuntudmz tty1

WARNING: Authorized access only. All activity may be monitored and logged.
Try contacting this VM's SSH server via 'ssh vsock%2114264561' from host.`;

  const GUIDE_STEPS = [
    {
      tr: "Adım 1/8 — VMware Ağ İzolasyonu: VMnet2/3/4 üzerinde DHCP ve Host adaptörünün kapalı, VMnet8'in yalnız güncelleme için korunduğunu inceleyin.",
      en: "Step 1/8 — VMware Network Isolation: Inspect Virtual Network Editor (VMnet2/3/4 isolated, DHCP & Host disabled; VMnet8 NAT update-only).",
      run: () => {
        st.activeTab = "home";
        st.modal = "vmnet";
      }
    },
    {
      tr: "Adım 2/8 — pfSense-CE Konsol: 4 ağ kartı (WAN, LAN .10.1, OPT1 .30.1, OPT2 .20.1) atanmış ve açılış tamamlanmış durumda.",
      en: "Step 2/8 — pfSense-CE Console: 4 NICs (WAN, LAN .10.1, OPT1 .30.1, OPT2 .20.1) assigned and ready.",
      run: () => {
        st.modal = null;
        powerOnInstant("pfsense");
        st.activeTab = "pfsense";
      }
    },
    {
      tr: "Adım 3/8 — Sertleştirme Öncesi (Baseline) Açığı: Snapshot 'Öncesi'ne alınır; Kali dış ağdan (VMnet4) tarama yapınca 53, 80, 443 açık görünür!",
      en: "Step 3/8 — Baseline Exposure: Snapshot switches to Pre-Hardening; Kali (VMnet4) scans pfSense and finds 53, 80, 443 WebGUI open!",
      run: () => {
        st.modal = null;
        setSnapshot("baseline");
        st.kaliNet = "VMnet4";
        powerOnInstant("kali");
        st.kaliLoggedIn = true;
        st.activeTab = "kali";
        st.kaliWin = "terminal";
        runKaliCmd("nmap -sS -sV -Pn 192.168.30.1");
      }
    },
    {
      tr: "Adım 4/8 — LinuxMint-Mgmt (192.168.10.10): Yetkili makineden Firefox ile pfSense WebGUI açılır; OPT1 hız sınırı, OPT2 DMZ→LAN engeli ve Anti-Lockout kapalı görünür.",
      en: "Step 4/8 — LinuxMint-Mgmt (192.168.10.10): Opens Firefox to pfSense WebGUI showing OPT1 rate-limit, OPT2 DMZ→LAN block & Anti-Lockout disabled.",
      run: () => {
        st.modal = null;
        setSnapshot("hardened");
        powerOnInstant("mint");
        st.activeTab = "mint";
        st.mintWin = "firefox";
        st.pfsGuiPage = "rules";
        st.pfsGuiIface = "OPT1";
      }
    },
    {
      tr: "Adım 5/8 — Ubuntu-DMZ (192.168.20.10): omer / Dersdenemesi55. ile giriş yapılıp UFW, Ed25519 SSH, fail2ban ve Lynis 71/100 doğrulanır.",
      en: "Step 5/8 — Ubuntu-DMZ (192.168.20.10): Logged in as omer / Dersdenemesi55. showing UFW active, Ed25519 SSH, fail2ban & Lynis 71/100.",
      run: () => {
        st.modal = null;
        setSnapshot("hardened");
        powerOnInstant("ubuntu");
        st.ubuLoggedIn = true;
        st.activeTab = "ubuntu";
        runUbuntuCmd("sudo ufw status verbose");
      }
    },
    {
      tr: "Adım 6/8 — Sertleştirme Sonrası Dış Test (Kali VMnet4): Firewall 0/1000 açık port; hping3 200 SYN testinde OPT1 sınırı %96'yı engeller (9/200 SA).",
      en: "Step 6/8 — Post-Hardening External Test (Kali VMnet4): Firewall 0/1000 open ports; hping3 200 SYN burst blocked 96% by OPT1 limit.",
      run: () => {
        st.modal = null;
        setSnapshot("hardened");
        st.kaliNet = "VMnet4";
        powerOnInstant("kali");
        st.kaliLoggedIn = true;
        st.activeTab = "kali";
        st.kaliWin = "terminal";
        runKaliCmd("sudo hping3 -S -p 80 -c 200 -i u50000 192.168.20.10");
      }
    },
    {
      tr: "Adım 7/8 — İç Ağ (VMnet2) Testi: Kali ağ kartı VMnet2 (192.168.10.100) olur; yetkisiz WebGUI engelli, iperf3 TCP hızı 728 Mbps korunur.",
      en: "Step 7/8 — Internal LAN (VMnet2) Test: Kali switches to VMnet2 (192.168.10.100); unauthorized WebGUI blocked while iperf3 stays 728 Mbps.",
      run: () => {
        st.modal = null;
        setSnapshot("hardened");
        st.kaliNet = "VMnet2";
        powerOnInstant("kali");
        st.kaliLoggedIn = true;
        st.activeTab = "kali";
        st.kaliWin = "terminal";
        runKaliCmd("iperf3 -c 192.168.20.10 -t 15");
      }
    },
    {
      tr: "Adım 8/8 — K5 Yanal Hareket Engeli: Ubuntu-DMZ'den LAN (192.168.10.10) ping'i %100 paket kaybıyla düşer; DMZ tamamen izoledir.",
      en: "Step 8/8 — K5 Lateral Movement Block: Ping from Ubuntu-DMZ to LAN (192.168.10.10) drops 100%; DMZ isolation verified.",
      run: () => {
        st.modal = null;
        setSnapshot("hardened");
        powerOnInstant("ubuntu");
        st.ubuLoggedIn = true;
        st.activeTab = "ubuntu";
        runUbuntuCmd("ping -c 3 192.168.10.10");
      }
    }
  ];

  const st = {
    lang: "tr",
    activeTab: "kali",
    fullscreen: false,
    snapshot: "hardened",
    guideIdx: -1,
    modal: null,
    settingsVm: "kali",
    kaliNet: "VMnet4",
    vms: {
      pfsense: { power: "off", bootLines: [], log: PFS_MENU, shellMode: false },
      mint: { power: "off", bootLines: [] },
      ubuntu: { power: "off", bootLines: [], log: UBU_LOGIN_BANNER, loginStage: "user", pendingUser: "" },
      kali: { power: "off", bootLines: [] }
    },
    ubuLoggedIn: false,
    kaliLoggedIn: false,
    kaliLoginErr: "",
    kaliUserField: VM_CRED.user,
    kaliPassField: VM_CRED.pass,
    mintWin: null,
    pfsGuiPage: "rules",
    pfsGuiIface: "OPT1",
    mintTerm: "Linux Mint 22.2 Cinnamon — Yetkili Yönetim Terminali (192.168.10.10)\nKomut yazın veya üstteki hızlı butonlara tıklayın (help).\n",
    kaliWin: null,
    kaliTerm: "Kali GNU/Linux Rolling 2026.2 — Denetim Terminali\nKomut yazın veya üstteki hızlı test butonlarına tıklayın (help).\n"
  };

  function L(tr, en) {
    return st.lang === "tr" ? tr : en;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function setSnapshot(val) {
    st.snapshot = val;
    if (typeof window.setMode === "function") {
      // keep Simulator tab in sync without forcing tab change
      window.mode = val;
    }
  }

  function powerOnInstant(id) {
    st.vms[id].power = "on";
    if (id === "pfsense" && !st.vms.pfsense.log) st.vms.pfsense.log = PFS_MENU;
    if (id === "ubuntu" && !st.vms.ubuntu.log) st.vms.ubuntu.log = UBU_LOGIN_BANNER;
  }

  function powerOn(id) {
    if (st.vms[id].power === "on") return;
    st.vms[id].power = "booting";
    st.vms[id].bootLines = [];
    render();
    const lines = id === "pfsense" ? PFS_BOOT : (id === "ubuntu" ? UBU_BOOT : [
      "VMware Virtual BIOS 26.0.1 — Booting SCSI Hard Disk...",
      `Loading ${VM_META[id].os}...`,
      "[  OK  ] Started NetworkManager (Static IP assigned).",
      "[  OK  ] Started Display Manager (Graphical Target)."
    ]);
    let i = 0;
    const iv = setInterval(() => {
      if (st.vms[id].power !== "booting") {
        clearInterval(iv);
        return;
      }
      if (i < lines.length) {
        st.vms[id].bootLines.push(lines[i]);
        i++;
        render();
      } else {
        clearInterval(iv);
        st.vms[id].power = "on";
        render();
      }
    }, id === "pfsense" ? 95 : 180);
  }

  function powerOff(id) {
    st.vms[id].power = "off";
    st.vms[id].bootLines = [];
    if (id === "ubuntu") {
      st.ubuLoggedIn = false;
      st.vms.ubuntu.loginStage = "user";
      st.vms.ubuntu.log = UBU_LOGIN_BANNER;
    }
    if (id === "kali") {
      st.kaliLoggedIn = false;
      st.kaliWin = null;
    }
    if (id === "mint") st.mintWin = null;
    render();
  }

  function powerOnAll() {
    ["pfsense", "mint", "ubuntu", "kali"].forEach(powerOnInstant);
    if (st.activeTab === "home") st.activeTab = "pfsense";
    render();
  }

  async function apiProbe(src, dst, proto, port, pps = 1, count = 1) {
    try {
      const r = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: st.snapshot, src_ip: src, dst_ip: dst, proto, port, pps, count })
      });
      if (typeof window.refreshLogs === "function") window.refreshLogs();
      return await r.json();
    } catch {
      return { verdict: "BLOCK", banner: "API offline", matched_rule: "N/A" };
    }
  }

  // ---------------- pfSense Console Command Handler ----------------
  function runPfsenseOption(raw) {
    const val = raw.trim();
    const vm = st.vms.pfsense;
    if (!val) return;
    if (vm.shellMode) {
      vm.log += `\n[2.9.2-RELEASE][root@pfSense.home.arpa]/root: ${val}\n`;
      if (val === "exit") {
        vm.shellMode = false;
        vm.log += "\n" + PFS_MENU;
      } else if (val.startsWith("pfctl -sr")) {
        vm.log += st.snapshot === "hardened"
          ? `pass in quick on vmx1 inet proto tcp from 192.168.30.0/24 to 192.168.20.10 port = http flags S/SA keep state (max-src-states 20, max-src-conn-rate 15/10, overload <virusprot>)\nblock drop in log quick on vmx1 inet all label "Dis Engel"\nblock drop in log quick on vmx3 inet from 192.168.20.0/24 to 192.168.10.0/24 label "Block DMZ to LAN"\nblock drop in log quick on vmx3 inet from 192.168.20.0/24 to (self) label "Block DMZ to Firewall"\npass in log quick on vmx2 inet proto tcp from 192.168.10.10 to 192.168.10.1 port = https keep state\nblock drop in log quick on vmx2 inet from 192.168.10.0/24 to (self)`
          : `pass in quick on vmx1 inet all label "Temporary open OPT1"\npass in quick on vmx3 inet from 192.168.20.0/24 to any label "Temporary open OPT2"\npass in quick on vmx2 inet from 192.168.10.0/24 to any label "Default allow LAN to any"\npass in quick on vmx2 inet proto tcp to (vmx2) port { 80 443 } label "Anti-Lockout Rule"`;
      } else if (val.startsWith("sockstat")) {
        vm.log += st.snapshot === "hardened"
          ? `root  nginx    412 6 tcp4 192.168.10.1:443   *:*  (HTTPS only; HTTP 80 disabled)\nunbound unbound 518 5 udp4 192.168.10.1:53    *:*  (LAN + Localhost only)\n# sshd: NOT RUNNING (PFS-04)`
          : `root  nginx    412 5 tcp4 *:80               *:*  (WebGUI HTTP redirect)\nroot  nginx    412 6 tcp4 *:443              *:*  (WebGUI HTTPS all interfaces)\nunbound unbound 518 5 udp4 *:53              *:*  (Listening on OPT1, OPT2, LAN)`;
      } else if (val.startsWith("ifconfig")) {
        vm.log += `vmx0 (WAN):  inet 192.168.143.128 netmask 0xffffff00 (VMnet8 NAT)\nvmx1 (OPT1): inet 192.168.30.1    netmask 0xffffff00 (VMnet4 SimWAN)\nvmx2 (LAN):  inet 192.168.10.1    netmask 0xffffff00 (VMnet2 LAN)\nvmx3 (OPT2): inet 192.168.20.1    netmask 0xffffff00 (VMnet3 DMZ)`;
      } else {
        vm.log += `Komutlar: pfctl -sr | sockstat -4 -l | ifconfig | exit`;
      }
      render();
      scrollTty();
      return;
    }

    vm.log += `\nEnter an option: ${val}\n`;
    if (val === "8") {
      vm.shellMode = true;
      vm.log += "pfSense Shell — komutlar: pfctl -sr | sockstat -4 -l | ifconfig | exit";
    } else if (val === "2") {
      vm.log += `Available interfaces:\n1 - WAN  (vmx0 - dhcp: 192.168.143.128/24)\n2 - LAN  (vmx2 - static: 192.168.10.1/24)\n3 - OPT1 (vmx1 - static: 192.168.30.1/24)\n4 - OPT2 (vmx3 - static: 192.168.20.1/24)`;
    } else if (val === "10") {
      vm.log += st.snapshot === "hardened"
        ? `Nov 27 12:24:11 filterlog: block in on vmx1: 192.168.30.100:54102 -> 192.168.30.1:443 [Dis Engel]\nNov 27 12:25:03 filterlog: block in on vmx1: 192.168.30.100 -> 192.168.20.10:80 [SYN rate-limit 15/10s overload]\nNov 27 12:26:18 filterlog: block in on vmx2: 192.168.10.100:49812 -> 192.168.10.1:443 [Block LAN to Firewall]\nNov 27 12:27:05 filterlog: block in on vmx3: 192.168.20.10 -> 192.168.10.10 ICMP [Block DMZ to LAN]`
        : `Nov 26 23:41:02 filterlog: pass in on vmx1: 192.168.30.100 -> 192.168.30.1:443 [Temporary open OPT1 - EXPOSED!]`;
    } else if (val === "7") {
      vm.log += `PING 192.168.20.10 (192.168.20.10): 56 data bytes\n64 bytes from 192.168.20.10: icmp_seq=0 ttl=64 time=0.412 ms\n64 bytes from 192.168.20.10: icmp_seq=1 ttl=64 time=0.388 ms\n2 packets transmitted, 2 packets received, 0.0% packet loss`;
    } else if (val === "0" || val === "menu") {
      vm.log = PFS_MENU;
    } else {
      vm.log += `Seçenek [${val}] — Denemek için 2 (IP), 7 (Ping), 8 (Shell: pfctl -sr) veya 10 (Filter Logs) yazın.`;
    }
    render();
    scrollTty();
  }

  // ---------------- Ubuntu-DMZ Console Handler ----------------
  async function runUbuntuCmd(raw) {
    const cmd = raw.trim();
    const vm = st.vms.ubuntu;
    if (!cmd) return;

    if (!st.ubuLoggedIn) {
      if (vm.loginStage === "user") {
        vm.log += `\nubuntudmz login: ${cmd}`;
        vm.pendingUser = cmd;
        vm.loginStage = "pass";
      } else {
        vm.log += `\nPassword: `;
        if (vm.pendingUser === VM_CRED.user && cmd === VM_CRED.pass) {
          st.ubuLoggedIn = true;
          vm.loginStage = "user";
          vm.log += `\nWelcome to Ubuntu 26.04.1 LTS (GNU/Linux 7.0.0-30-generic x86_64)\nLast login: Fri Nov 27 12:15:42 2026 from 192.168.10.10\n`;
        } else {
          vm.loginStage = "user";
          vm.log += `\nLogin incorrect\n`;
        }
      }
      render();
      scrollTty();
      return;
    }

    vm.log += `\nomer@ubuntudmz:~$ ${cmd}\n`;
    const hard = st.snapshot === "hardened";

    if (cmd.includes("ufw")) {
      vm.log += hard
        ? `Status: active\nLogging: on (low)\nDefault: deny (incoming), allow (outgoing), disabled (routed)\n\nTo                         Action      From\n--                         ------      ----\n80/tcp                     ALLOW IN    Anywhere                   # DMZ HTTP\n53                         ALLOW IN    192.168.10.0/24            # LAN DNS\n22/tcp                     ALLOW IN    192.168.10.10              # Mgmt SSH\n5201/tcp                   ALLOW IN    192.168.10.0/24            # iperf3 TCP\n5201/udp                   ALLOW IN    192.168.10.0/24            # iperf3 UDP`
        : `Status: inactive`;
    } else if (cmd.includes("fail2ban")) {
      vm.log += hard
        ? `Status for the jail: sshd\n|- Filter\n|  |- Currently failed:\t0\n|  |- Total failed:\t0\n\\- Actions\n   |- Currently banned:\t0\n   \\- Banned IP list:\t(maxretry=3, bantime=600, ignoreip=192.168.10.10)`
        : `Command 'fail2ban-client' not found (Baseline: fail2ban kurulu değil).`;
    } else if (cmd.includes("sshd_config")) {
      vm.log += hard
        ? `PermitRootLogin no\nPasswordAuthentication no\nKbdInteractiveAuthentication no\nPubkeyAuthentication yes\nMaxAuthTries 3\nMaxSessions 2\nAllowUsers omer`
        : `# Baseline default: PasswordAuthentication yes, PermitRootLogin prohibit-password`;
    } else if (cmd.includes("lynis")) {
      vm.log += hard
        ? `[-] Lynis 3.1.6 — Security Audit Summary (Post-Hardening)\n  Hardening index : 71 [##############      ]\n  Tests performed : 274\n  Warnings (1)    : PKGS-7392 (open-vm-tools held intentionally)\n  Suggestions (28): -21 azalma\n  Firewall [V] UFW active  |  Intrusion software [V] fail2ban active`
        : `[-] Lynis 3.1.6 — Security Audit Summary (Baseline)\n  Hardening index : 56 [###########         ]\n  Tests performed : 269\n  Warnings (2)    : NAME-4210 (BIND version), PKGS-7392 (183 updates)\n  Suggestions (49)\n  Firewall [X]  |  Intrusion software [X]`;
    } else if (cmd.includes("netplan") || cmd === "ip a") {
      vm.log += `2: ens160: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 192.168.20.10/24 brd 192.168.20.255 scope global ens160\n    default via 192.168.20.1 dev ens160  (VMnet3 DMZ — Statik IP)`;
    } else if (cmd.startsWith("ping")) {
      const res = await apiProbe("192.168.20.10", "192.168.10.10", "icmp", 0);
      vm.log += res.verdict === "PASS"
        ? `PING 192.168.10.10 (192.168.10.10) 56(84) bytes of data.\n64 bytes from 192.168.10.10: icmp_seq=1 ttl=63 time=0.82 ms\n3 packets transmitted, 3 received, 0% packet loss [UYARI: DMZ->LAN AÇIK!]`
        : `PING 192.168.10.10 (192.168.10.10) 56(84) bytes of data.\n\n--- 192.168.10.10 ping statistics ---\n3 packets transmitted, 0 received, 100% packet loss, time 2058ms\n[API Engine: ${res.matched_rule}]`;
    } else if (cmd.startsWith("nc ")) {
      const res = await apiProbe("192.168.20.10", "192.168.10.1", "tcp", 443);
      vm.log += res.verdict === "PASS"
        ? `Connection to 192.168.10.1 443 port [tcp/https] succeeded! [UYARI: DMZ->FW AÇIK]`
        : `nc: connect to 192.168.10.1 port 443 (tcp) timed out: Operation now in progress\n[API Engine: ${res.matched_rule}]`;
    } else if (cmd === "logout" || cmd === "exit") {
      st.ubuLoggedIn = false;
      vm.log = UBU_LOGIN_BANNER;
    } else {
      vm.log += `Kullanılabilir komutlar: sudo ufw status verbose | sudo fail2ban-client status sshd | cat /etc/ssh/sshd_config.d/99-hardening.conf | sudo lynis audit system | ip a | ping -c 3 192.168.10.10 | nc -zv -w 3 192.168.10.1 443`;
    }
    render();
    scrollTty();
  }

  // ---------------- LinuxMint-Mgmt Terminal Handler ----------------
  async function runMintCmd(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    st.mintTerm += `\nomer@mint-mgmt:~$ ${cmd}\n`;
    const hard = st.snapshot === "hardened";

    if (cmd.startsWith("ssh")) {
      const res = await apiProbe("192.168.10.10", "192.168.20.10", "tcp", 22);
      st.mintTerm += `[API: ${res.verdict} | ${res.matched_rule}]\nAuthenticated to 192.168.20.10 using Ed25519 key (~/.ssh/id_ed25519).\nKEY_SSH_OK — hostname: ubuntudmz (Ubuntu 26.04.1 LTS)\n`;
    } else if (cmd.includes("192.168.10.1")) {
      const res = await apiProbe("192.168.10.10", "192.168.10.1", "tcp", 443);
      st.mintTerm += `[API: ${res.verdict} | ${res.matched_rule}]\nHTTP/2 200 OK — pfSense WebGUI (Yetkili IP: 192.168.10.10)\n`;
    } else if (cmd.includes("192.168.20.10") && cmd.startsWith("curl")) {
      const res = await apiProbe("192.168.10.10", "192.168.20.10", "tcp", 80);
      st.mintTerm += `[API: ${res.verdict}]\n${res.banner}\n`;
    } else if (cmd.startsWith("dig")) {
      st.mintTerm += `;; ANSWER SECTION:\nlocalhost.  604800  IN  A  127.0.0.1\n;; Query time: ${hard ? "1" : "2"} msec | SERVER: 192.168.20.10#53(UDP)\n`;
    } else if (cmd === "ip a") {
      st.mintTerm += `2: ens33: <UP,LOWER_UP> inet 192.168.10.10/24 brd 192.168.10.255 (VMnet2 LAN — Yetkili Yönetim)\n`;
    } else {
      st.mintTerm += `Komutlar: ssh -i ~/.ssh/id_ed25519 omer@192.168.20.10 | curl -vkI https://192.168.10.1 | curl -I http://192.168.20.10 | dig @192.168.20.10 localhost | ip a\n`;
    }
    render();
    scrollOsTerm("mint-term-out");
  }

  // ---------------- Kali-Test Terminal Handler ----------------
  async function runKaliCmd(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    const srcIp = st.kaliNet === "VMnet4" ? "192.168.30.100" : "192.168.10.100";
    const fwIp = st.kaliNet === "VMnet4" ? "192.168.30.1" : "192.168.10.1";
    const hard = st.snapshot === "hardened";

    st.kaliTerm += `\n┌──(omer㉿kali)-[${st.kaliNet}:${srcIp}]\n└─$ ${cmd}\n`;

    if (cmd.startsWith("nmap") && (cmd.includes("30.1") || cmd.includes("10.1"))) {
      const p443 = await apiProbe(srcIp, fwIp, "tcp", 443);
      if (p443.verdict === "BLOCK") {
        st.kaliTerm += `Starting Nmap 7.991 — Target: ${fwIp} (from ${srcIp})\nAll 1000 scanned ports on ${fwIp} are in ignored states.\nNot shown: 1000 filtered tcp ports (no-response)\n[API: ${p443.matched_rule}] — Firewall 0/1000 açık port!\n`;
      } else {
        st.kaliTerm += `Starting Nmap 7.991 — Target: ${fwIp} (from ${srcIp})\nPORT    STATE SERVICE  VERSION\n53/tcp  open  domain   Unbound DNS\n80/tcp  open  http     nginx (WebGUI redirect)\n443/tcp open  ssl/http nginx (pfSense WebGUI EXPOSED!)\n[UYARI: Sertleştirme öncesi ${st.kaliNet === "VMnet4" ? "3" : "2-3"} port açık!]\n`;
      }
    } else if (cmd.startsWith("nmap") && cmd.includes("20.10")) {
      const p22 = await apiProbe(srcIp, "192.168.20.10", "tcp", 22);
      const p80 = await apiProbe(srcIp, "192.168.20.10", "tcp", 80);
      if (hard && st.kaliNet === "VMnet4") {
        st.kaliTerm += `Starting Nmap 7.991 — Target: 192.168.20.10 (DMZ)\nNot shown: 999 filtered tcp ports\nPORT   STATE SERVICE VERSION\n80/tcp open  http    nginx  (sürüm gizli | ${p80.banner})\n# 22/tcp SSH & 53/tcp DNS: filtered (${p22.matched_rule})\n`;
      } else if (hard && st.kaliNet === "VMnet2") {
        st.kaliTerm += `Starting Nmap 7.991 — Target: 192.168.20.10 (LAN -> DMZ)\nPORT   STATE    SERVICE VERSION\n22/tcp filtered ssh     (UFW: yalnız 192.168.10.10)\n53/tcp open     domain  ISC BIND (version none)\n80/tcp open     http    nginx (server_tokens off)\n`;
      } else {
        st.kaliTerm += `Starting Nmap 7.991 — Target: 192.168.20.10 (Baseline)\nPORT   STATE SERVICE VERSION\n22/tcp open  ssh     OpenSSH 10.2p1 Ubuntu 2ubuntu3.8\n53/tcp open  domain  ISC BIND 9.20.24-1ubuntu0.5\n80/tcp open  http    nginx 1.28.3 (Ubuntu)\n`;
      }
    } else if (cmd.includes("hping3")) {
      const res = await apiProbe(srcIp, "192.168.20.10", "tcp", 80, 20, 200);
      if (res.verdict === "RATE_LIMITED") {
        st.kaliTerm += `HPING 192.168.20.10 (eth0 192.168.20.10): S set, 40 headers + 0 data bytes\nlen=46 ip=192.168.20.10 ttl=63 flags=SA seq=0..7 rtt=1.6 ms\n--- 192.168.20.10 hping statistic ---\n200 packets transmitted, 9 packets received, 96% packet loss\n[OPT1 Rate-Limit Devrede: ${res.matched_rule}]\n`;
      } else {
        st.kaliTerm += `HPING 192.168.20.10: S set, 40 headers + 0 data bytes\n--- 192.168.20.10 hping statistic ---\n200 packets transmitted, 200 packets received, 0% packet loss\n[UYARI: Hız sınırı yok — tüm 200 SYN geçti!]\n`;
      }
    } else if (cmd.startsWith("curl")) {
      const res = await apiProbe(srcIp, fwIp, "tcp", 443);
      st.kaliTerm += res.verdict === "PASS"
        ? `* Connected to ${fwIp} port 443\n< HTTP/2 200 OK — pfSense WebGUI AÇIK (GÜVENLİK AÇIĞI!)\n`
        : `* Trying ${fwIp}:443...\ncurl: (28) Connection timed out after 5001 milliseconds\n[API: ${res.verdict} | ${res.matched_rule}]\n`;
    } else if (cmd.startsWith("iperf3")) {
      const res = await apiProbe(srcIp, "192.168.20.10", "tcp", 5201);
      if (res.verdict === "PASS") {
        st.kaliTerm += hard
          ? `Connecting to host 192.168.20.10, port 5201\n[ ID] Interval        Transfer    Bitrate       Retr\n[  5] 0.00-15.00 sec  1.27 GBytes  728 Mbits/sec  72  sender\n[  5] 0.00-15.00 sec  1.27 GBytes  726 Mbits/sec      receiver\nUDP 100M: 0/89288 (0% loss), jitter 0.025 ms — Hız korundu!\n`
          : `Connecting to host 192.168.20.10, port 5201\n[  5] 0.00-15.00 sec  1.25 GBytes  718 Mbits/sec  38  sender\nUDP 100M: 0/89287 (0% loss), jitter 0.202 ms\n`;
      } else {
        st.kaliTerm += `iperf3: error - unable to connect to server: Connection timed out\n(Not: iperf3 yalnız LAN VMnet2'den izinli; üst bardan VMnet2'ye geçip deneyin.)\n`;
      }
    } else if (cmd === "ip a") {
      st.kaliTerm += `2: eth0: <UP,LOWER_UP> inet ${srcIp}/24 (Ağ: ${st.kaliNet} | GW: ${fwIp})\n`;
    } else {
      st.kaliTerm += `Komutlar: nmap -sS -sV -Pn ${fwIp} | nmap -sS -sV -Pn 192.168.20.10 | sudo hping3 -S -p 80 -c 200 -i u50000 192.168.20.10 | curl -vkI https://${fwIp} | iperf3 -c 192.168.20.10 -t 15 | ip a\n`;
    }
    render();
    scrollOsTerm("kali-term-out");
  }

  function scrollTty() {
    setTimeout(() => {
      const el = document.getElementById("vmw-tty-out");
      if (el) el.scrollTop = el.scrollHeight;
    }, 10);
  }

  function scrollOsTerm(id) {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollTop = el.scrollHeight;
    }, 10);
  }

  // ---------------- Renderers ----------------
  function renderSummary(id) {
    const m = VM_META[id];
    const nics = id === "kali"
      ? [`Network Adapter: Custom (${st.kaliNet} — ${st.kaliNet === "VMnet4" ? "192.168.30.100" : "192.168.10.100"})`]
      : m.nics;
    return `
      <div class="vmw-summary">
        <div class="vmw-sum-left">
          <div class="vmw-sum-title">${esc(m.name)}</div>
          <div class="vmw-sum-links">
            <button class="vmw-sum-link" onclick="vmwAction('powerOn','${id}')">▶ ${L("Power on this virtual machine (Makineyi Aç)", "Power on this virtual machine")}</button>
            <button class="vmw-sum-link" onclick="vmwAction('settings','${id}')">⚙ ${L("Edit virtual machine settings (Ayarlar)", "Edit virtual machine settings")}</button>
            <button class="vmw-sum-link" onclick="vmwAction('vmnet')">🖧 ${L("Virtual Network Editor (VMnet2/3/4/8)", "Virtual Network Editor (VMnet2/3/4/8)")}</button>
          </div>
          <div class="vmw-sec-hdr">▾ Devices</div>
          <table class="vmw-dev-tbl">
            <tr><td>Memory</td><td>${m.ram}</td></tr>
            <tr><td>Processors</td><td>${m.cpu}</td></tr>
            <tr><td>Hard Disk (SCSI)</td><td>${m.disk}</td></tr>
            <tr><td>CD/DVD (IDE)</td><td>${esc(m.iso)}</td></tr>
            ${nics.map((n, i) => `<tr><td>${nics.length > 1 ? "NIC " + (i + 1) : "Network Adapter"}</td><td>${esc(n.replace(/^NIC \d+: |^Network Adapter: /, ""))}</td></tr>`).join("")}
            <tr><td>USB Controller</td><td>Present</td></tr>
            <tr><td>Display</td><td>Auto detect</td></tr>
          </table>
          <div class="vmw-sec-hdr">▾ Description</div>
          <div style="font-size:12px;color:#9e9e9e;">${esc(L(m.descTr, m.descEn))}</div>
        </div>
        <div class="vmw-sum-right">
          <div class="vmw-preview-box" onclick="vmwAction('powerOn','${id}')">
            <div class="vmw-preview-play">▶</div>
            <div style="font-size:13px;color:#ccc;">${L("Sanal makineyi başlatmak için tıklayın", "Click to power on this virtual machine")}</div>
          </div>
          <div class="vmw-details">
            <div class="vmw-sec-hdr">▾ Virtual Machine Details</div>
            <div class="vmw-details-grid">
              <div class="k">State:</div><div>Powered off</div>
              <div class="k">Snapshot:</div><div>${st.snapshot === "hardened" ? "Bitmiş Proje (27.11.2026 — Sertleştirilmiş)" : "02-Pre-Hardening (26.11.2026 — Varsayılan)"}</div>
              <div class="k">Configuration file:</div><div style="font-family:var(--mono);font-size:11.5px;">${esc(m.vmx)}</div>
              <div class="k">Hardware compatibility:</div><div>Workstation 17.5-17.6.x virtual machine</div>
              <div class="k">Last requested power-on:</div><div>27.11.2026 16:17:25</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderBooting(id) {
    return `
      <div class="tty-wrap">
        <div class="tty-helper">
          <span>${esc(VM_META[id].name)} ${L("başlatılıyor...", "booting...")}</span>
          <button class="tty-chip accent" onclick="vmwAction('skipBoot','${id}')">${L("Hemen Aç (Atla)", "Skip Boot")}</button>
        </div>
        <div class="tty-output">${esc(st.vms[id].bootLines.join("\n"))}\n█</div>
      </div>`;
  }

  function renderPfsenseConsole() {
    const vm = st.vms.pfsense;
    const prompt = vm.shellMode ? "[2.9.2-RELEASE][root@pfSense]/root: " : "Enter an option: ";
    return `
      <div class="tty-wrap">
        <div class="tty-helper">
          <span>${L("pfSense Hızlı Seçenekler:", "pfSense Quick Actions:")}</span>
          <button class="tty-chip" onclick="vmwPfs('2')">[2] IP Adresleri</button>
          <button class="tty-chip" onclick="vmwPfs('8')">[8] Shell</button>
          <button class="tty-chip" onclick="vmwPfsShell('pfctl -sr')">pfctl -sr (Kurallar)</button>
          <button class="tty-chip" onclick="vmwPfsShell('sockstat -4 -l')">sockstat -4 -l (Portlar)</button>
          <button class="tty-chip" onclick="vmwPfs('10')">[10] Filter Logs</button>
          <button class="tty-chip" onclick="vmwPfs('menu')">Menü</button>
        </div>
        <div class="tty-output" id="vmw-tty-out">${esc(vm.log)}</div>
        <div class="tty-input-row">
          <span class="tty-prompt">${esc(prompt)}</span>
          <input class="tty-input" id="pfs-in" autocomplete="off" placeholder="${L("Seçenek (0-16) veya shell komutu yazıp Enter...", "Type option (0-16) or shell command...")}" onkeydown="if(event.key==='Enter'){vmwPfs(this.value);}" />
        </div>
      </div>`;
  }

  function renderUbuntuConsole() {
    const vm = st.vms.ubuntu;
    const prompt = st.ubuLoggedIn
      ? "omer@ubuntudmz:~$ "
      : (vm.loginStage === "user" ? "ubuntudmz login: " : "Password: ");
    return `
      <div class="tty-wrap">
        <div class="tty-helper">
          ${!st.ubuLoggedIn
            ? `<span>${L("Sanal Giriş Bilgisi:", "Virtual Login:")} <code>${VM_CRED.user}</code> / <code>${VM_CRED.pass}</code></span>
               <button class="tty-chip accent" onclick="vmwUbuAutoLogin()">🔑 ${L("Giriş Bilgilerini Otomatik Doldur & Giriş Yap", "Auto-Fill Login & Sign In")}</button>`
            : `<span>${L("Ubuntu DMZ Komutları:", "Ubuntu DMZ Commands:")}</span>
               <button class="tty-chip" onclick="vmwUbu('sudo ufw status verbose')">ufw status</button>
               <button class="tty-chip" onclick="vmwUbu('sudo fail2ban-client status sshd')">fail2ban</button>
               <button class="tty-chip" onclick="vmwUbu('cat /etc/ssh/sshd_config.d/99-hardening.conf')">sshd_config</button>
               <button class="tty-chip" onclick="vmwUbu('sudo lynis audit system')">lynis audit</button>
               <button class="tty-chip" onclick="vmwUbu('ip a')">ip a</button>
               <button class="tty-chip" onclick="vmwUbu('ping -c 3 192.168.10.10')">ping LAN (K5)</button>`}
        </div>
        <div class="tty-output" id="vmw-tty-out">${esc(vm.log)}</div>
        <div class="tty-input-row">
          <span class="tty-prompt">${esc(prompt)}</span>
          <input class="tty-input" id="ubu-in" type="${!st.ubuLoggedIn && vm.loginStage === "pass" ? "password" : "text"}" autocomplete="off" placeholder="${!st.ubuLoggedIn ? L("omer / Dersdenemesi55. yazıp Enter...", "Enter omer / Dersdenemesi55.") : L("Linux komutu yazıp Enter...", "Type command...")}" onkeydown="if(event.key==='Enter'){vmwUbu(this.value);}" />
          ${!st.ubuLoggedIn ? `<button class="tty-chip accent" onclick="vmwUbuAutoLogin()">🔑 ${L("Otomatik Doldur & Giriş Yap", "Auto-Fill & Login")}</button>` : ""}
        </div>
      </div>`;
  }

  function renderPfsGuiContent() {
    const hard = st.snapshot === "hardened";
    if (st.pfsGuiPage === "admin") {
      return `
        <h4 style="margin-bottom:8px;">System / Advanced / Admin Access</h4>
        <table class="pfs-tbl">
          <tr><th>Ayar</th><th>Mevcut Değer (${hard ? "Sertleştirilmiş" : "Varsayılan"})</th></tr>
          <tr><td>Protocol</td><td><strong>HTTPS (SSL/TLS) — Port 443</strong></td></tr>
          <tr><td>Disable webConfigurator redirect rule (HTTP 80)</td><td>${hard ? '<span class="pfs-pass">✓ İşaretli (HTTP 80 Kapalı)</span>' : '<span class="pfs-block">✗ İşaretsiz (HTTP 80 Açık)</span>'}</td></tr>
          <tr><td>Disable anti-lockout rule</td><td>${hard ? '<span class="pfs-pass">✓ İşaretli (En son kapatıldı)</span>' : '<span class="pfs-block">✗ İşaretsiz (Anti-Lockout Açık)</span>'}</td></tr>
          <tr><td>Enable Secure Shell (SSH)</td><td><span class="pfs-pass">✗ Kapalı (PFS-04 — Ek SSH yüzeyi yok)</span></td></tr>
          <tr><td>Login Protection (sshguard)</td><td>Threshold: 30 | Blocktime: 120s | Detection: 1800s | Pass list: <strong>${hard ? "192.168.10.10" : "(boş)"}</strong></td></tr>
        </table>`;
    }
    if (st.pfsGuiPage === "dns") {
      return `
        <h4 style="margin-bottom:8px;">Services / DNS Resolver (Unbound)</h4>
        <table class="pfs-tbl">
          <tr><th>Parametre</th><th>Değer</th></tr>
          <tr><td>Enable DNS Resolver</td><td>✓ Aktif (Port 53)</td></tr>
          <tr><td>Network Interfaces</td><td><strong>${hard ? "LAN, Localhost (OPT1 ve OPT2 kaldırıldı)" : "All (WAN, OPT1, OPT2, LAN — Dışa Açık!)"}</strong></td></tr>
          <tr><td>Outgoing Network Interfaces</td><td>${hard ? "WAN (VMnet8)" : "All"}</td></tr>
        </table>`;
    }
    if (st.pfsGuiPage === "logs") {
      return `
        <h4 style="margin-bottom:8px;">Status / System Logs / Firewall</h4>
        <table class="pfs-tbl">
          <tr><th>Zaman</th><th>Arayüz</th><th>Kaynak</th><th>Hedef</th><th>İşlem / Kural</th></tr>
          <tr><td>Nov 27 12:24:11</td><td>OPT1</td><td>192.168.30.100:54102</td><td>192.168.30.1:443</td><td class="pfs-block">✕ BLOCK (Dis Engel)</td></tr>
          <tr><td>Nov 27 12:25:03</td><td>OPT1</td><td>192.168.30.100</td><td>192.168.20.10:80</td><td class="pfs-block">✕ RATE-LIMIT (15/10s)</td></tr>
          <tr><td>Nov 27 12:26:18</td><td>LAN</td><td>192.168.10.100:49812</td><td>192.168.10.1:443</td><td class="pfs-block">✕ BLOCK (Block LAN→FW)</td></tr>
          <tr><td>Nov 27 12:27:05</td><td>OPT2</td><td>192.168.20.10</td><td>192.168.10.10</td><td class="pfs-block">✕ BLOCK (Block DMZ→LAN)</td></tr>
          <tr><td>Nov 27 12:28:40</td><td>LAN</td><td>192.168.10.10</td><td>192.168.10.1:443</td><td class="pfs-pass">✓ PASS (Yetkili Mint)</td></tr>
        </table>`;
    }
    // Default: Firewall > Rules
    const iface = st.pfsGuiIface;
    const rulesMap = {
      OPT1: hard
        ? [
            ["✓ ⚙ 📋", "IPv4 TCP", "OPT1 subnets", "192.168.20.10", "80 (HTTP)", "Allow SimWAN HTTP to DMZ (max-src-states: 20, conn-rate: 15/10s)"],
            ["✕ 📋", "IPv4 *", "*", "*", "*", "Dis Engel (Log aktif)"]
          ]
        : [["✓", "IPv4 *", "*", "*", "*", "Temporary open OPT1 (Baseline ölçüm — WebGUI dışa açık!)"]],
      OPT2: hard
        ? [
            ["✕ 📋", "IPv4 *", "OPT2 subnets", "LAN subnets", "*", "Block DMZ to LAN"],
            ["✕ 📋", "IPv4 *", "OPT2 subnets", "This Firewall (self)", "*", "Block DMZ to Firewall"],
            ["✓ 📋", "IPv4 TCP", "OPT2 subnets", "*", "443 (HTTPS)", "Allow DMZ HTTPS (Güncelleme)"],
            ["✓ 📋", "IPv4 TCP/UDP", "OPT2 subnets", "*", "53 (DNS)", "Allow DMZ DNS"],
            ["✓ 📋", "IPv4 UDP", "OPT2 subnets", "*", "123 (NTP)", "Allow DMZ NTP"],
            ["✕ 📋", "IPv4 *", "*", "*", "*", "Block All Other DMZ"]
          ]
        : [["✓", "IPv4 *", "OPT2 subnets", "*", "*", "Temporary open OPT2 (Baseline — DMZ→LAN açık!)"]],
      LAN: hard
        ? [
            ["✓ 📋", "IPv4 TCP", "192.168.10.10", "LAN address", "443 (HTTPS)", "Allow Authorized Mint WebGUI"],
            ["✕ 📋", "IPv4 *", "LAN subnets", "This Firewall (self)", "*", "Block Unauthorized LAN to Firewall"],
            ["✓ 📋", "IPv4 TCP", "192.168.10.10", "192.168.20.10", "22 (SSH)", "Allow Mint Ed25519 SSH to DMZ"],
            ["✓ 📋", "IPv4 TCP/UDP", "LAN subnets", "192.168.20.10", "80, 53, 5201", "Allow LAN to DMZ Services & iperf3"],
            ["✕ 📋", "IPv4 *", "*", "*", "*", "Block All Other LAN (Anti-Lockout Kapalı)"]
          ]
        : [
            ["✓", "IPv4 TCP", "*", "LAN address", "80, 443", "Anti-Lockout Rule (Varsayılan)"],
            ["✓", "IPv4 *", "LAN subnets", "*", "*", "Default allow LAN to any rule"]
          ]
    };
    const rows = rulesMap[iface] || rulesMap.OPT1;
    return `
      <div class="pfs-subtabs">
        ${["OPT1", "OPT2", "LAN"].map(t => `<button class="pfs-subtab${iface === t ? " active" : ""}" onclick="vmwPfsGui('rules','${t}')">${t}${t === "OPT1" ? " (SimWAN)" : (t === "OPT2" ? " (DMZ)" : "")}</button>`).join("")}
      </div>
      <table class="pfs-tbl">
        <tr><th>Durum</th><th>Protokol</th><th>Kaynak</th><th>Hedef</th><th>Port</th><th>Açıklama</th></tr>
        ${rows.map(r => `<tr><td class="${r[0].startsWith("✓") ? "pfs-pass" : "pfs-block"}">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td></tr>`).join("")}
      </table>
      <div class="${hard ? "pfs-note" : "pfs-warn"}">
        ${hard
          ? "Sertleştirilmiş kural sırası aktif (Bitmiş Proje snapshot). Tüm engelleme ve kritik geçiş kurallarında loglama açık."
          : "UYARI: Şu an Sertleştirme Öncesi (Baseline) snapshot seçili — geçici geniş kurallar nedeniyle saldırı yüzeyi açık!"}
      </div>`;
  }

  function renderMintDesktop() {
    let winHtml = "";
    if (st.mintWin === "firefox") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>Mozilla Firefox — pfSense WebGUI (https://192.168.10.1:443)</span>
            <button class="os-win-close" onclick="vmwMintWin(null)">✕</button>
          </div>
          <div class="os-win-body">
            <div class="ff-bar">
              <span style="color:#57ab5a;font-weight:700;">🔒</span>
              <div class="ff-url">https://192.168.10.1/firewall_rules.php?if=${st.pfsGuiIface.toLowerCase()}</div>
              <button class="tty-chip" onclick="vmwMintWin('dmzweb')">DMZ HTTP (20.10)</button>
            </div>
            <div class="pfs-gui">
              <div class="pfs-nav">
                <span class="pfs-logo">pfSense CE 2.9.2</span>
                <button class="pfs-nav-btn${st.pfsGuiPage === "rules" ? " active" : ""}" onclick="vmwPfsGui('rules','${st.pfsGuiIface}')">Firewall › Rules</button>
                <button class="pfs-nav-btn${st.pfsGuiPage === "admin" ? " active" : ""}" onclick="vmwPfsGui('admin')">System › Admin Access</button>
                <button class="pfs-nav-btn${st.pfsGuiPage === "dns" ? " active" : ""}" onclick="vmwPfsGui('dns')">Services › DNS Resolver</button>
                <button class="pfs-nav-btn${st.pfsGuiPage === "logs" ? " active" : ""}" onclick="vmwPfsGui('logs')">Status › Firewall Logs</button>
              </div>
              <div class="pfs-content">${renderPfsGuiContent()}</div>
            </div>
          </div>
        </div>`;
    } else if (st.mintWin === "dmzweb") {
      const hard = st.snapshot === "hardened";
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>Mozilla Firefox — Ubuntu DMZ Web (http://192.168.20.10)</span>
            <button class="os-win-close" onclick="vmwMintWin(null)">✕</button>
          </div>
          <div class="os-win-body">
            <div class="ff-bar">
              <div class="ff-url" style="color:#93c5fd;">http://192.168.20.10/</div>
              <button class="tty-chip" onclick="vmwMintWin('firefox')">pfSense WebGUI (10.1)</button>
            </div>
            <div style="padding:20px;background:#fff;color:#111;flex:1;">
              <h3 style="margin-bottom:8px;">Welcome to nginx! (Ubuntu-DMZ 192.168.20.10)</h3>
              <p style="font-size:13px;color:#444;margin-bottom:14px;">HTTP/1.1 200 OK — Meşru LAN → DMZ erişimi doğrulandı.</p>
              <pre style="background:#f3f4f6;padding:10px;border-radius:4px;font-size:12px;">HTTP/1.1 200 OK\nServer: ${hard ? "nginx  (server_tokens off — sürüm gizli!)" : "nginx/1.28.3 (Ubuntu)  [Sürüm ifşası!]"}</pre>
            </div>
          </div>
        </div>`;
    } else if (st.mintWin === "net") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>Ağ Bağlantıları — Wired connection 1 (VMnet2 LAN)</span>
            <button class="os-win-close" onclick="vmwMintWin(null)">✕</button>
          </div>
          <div class="os-win-body">
            <div class="net-panel">
              <h4 style="margin-bottom:6px;">IPv4 Ayarları — Manuel (Statik IP)</h4>
              <p style="color:#94a3b8;font-size:12px;">VMware DHCP kapalı olduğu için yetkili yönetim makinesine sabit IP atanmıştır.</p>
              <div class="net-grid">
                <div class="lbl">Arayüz / VMnet:</div><div class="val">ens33 — Custom (VMnet2 Host-Only)</div>
                <div class="lbl">IPv4 Yöntemi:</div><div class="val">Manual (Statik)</div>
                <div class="lbl">IP Adresi:</div><div class="val">192.168.10.10</div>
                <div class="lbl">Alt Ağ Maskesi:</div><div class="val">255.255.255.0 (/24)</div>
                <div class="lbl">Ağ Geçidi (Gateway):</div><div class="val">192.168.10.1 (pfSense LAN)</div>
                <div class="lbl">DNS Sunucusu:</div><div class="val">192.168.20.10 (Ubuntu DMZ BIND9)</div>
              </div>
              <div style="font-size:12px;color:#57ab5a;">✓ Bu IP adresi pfSense WebGUI (443) ve DMZ SSH (22) için tek yetkili yönetim adresidir.</div>
            </div>
          </div>
        </div>`;
    } else if (st.mintWin === "terminal") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>omer@mint-mgmt: ~</span>
            <button class="os-win-close" onclick="vmwMintWin(null)">✕</button>
          </div>
          <div class="os-win-body" style="background:#000;">
            <div class="tty-helper">
              <span>${L("Hızlı Testler:", "Quick Commands:")}</span>
              <button class="tty-chip" onclick="vmwMintCmd('ssh -i ~/.ssh/id_ed25519 omer@192.168.20.10')">Ed25519 SSH → DMZ</button>
              <button class="tty-chip" onclick="vmwMintCmd('curl -vkI https://192.168.10.1')">WebGUI 443</button>
              <button class="tty-chip" onclick="vmwMintCmd('curl -I http://192.168.20.10')">DMZ HTTP 80</button>
              <button class="tty-chip" onclick="vmwMintCmd('dig @192.168.20.10 localhost')">DNS Test</button>
            </div>
            <div class="tty-output" id="mint-term-out">${esc(st.mintTerm)}</div>
            <div class="tty-input-row">
              <span class="tty-prompt" style="color:#57ab5a;">omer@mint-mgmt:~$</span>
              <input class="tty-input" autocomplete="off" placeholder="Komut yazıp Enter..." onkeydown="if(event.key==='Enter'){vmwMintCmd(this.value);this.value='';}" />
            </div>
          </div>
        </div>`;
    }

    return `
      <div class="mint-desktop">
        <div class="mint-logo-bg">lm</div>
        <div class="desk-area">
          <div class="desk-icons">
            <button class="desk-ico" onclick="vmwMintWin('firefox')">
              <span class="desk-glyph" style="color:#fb923c;">🌐</span>
              <span>pfSense WebGUI<br>(10.1:443)</span>
            </button>
            <button class="desk-ico" onclick="vmwMintWin('net')">
              <span class="desk-glyph" style="color:#58a6ff;">🖧</span>
              <span>Ağ / IP Ayarları<br>(192.168.10.10)</span>
            </button>
            <button class="desk-ico" onclick="vmwMintWin('terminal')">
              <span class="desk-glyph" style="color:#57ab5a;">&gt;_</span>
              <span>Yönetim Terminali<br>(Ed25519 SSH)</span>
            </button>
            <button class="desk-ico" onclick="vmwMintWin('dmzweb')">
              <span class="desk-glyph" style="color:#93c5fd;">📄</span>
              <span>DMZ Web Testi<br>(192.168.20.10)</span>
            </button>
          </div>
          ${winHtml}
        </div>
        <div class="mint-taskbar">
          <div class="mint-tb-left">
            <button class="mint-tb-btn" style="font-weight:700;" onclick="vmwMintWin('firefox')">lm Menü</button>
            <button class="mint-tb-btn" onclick="vmwMintWin('firefox')">Firefox (WebGUI)</button>
            <button class="mint-tb-btn" onclick="vmwMintWin('terminal')">Terminal</button>
            <button class="mint-tb-btn" onclick="vmwMintWin('net')">Ağ Ayarları</button>
          </div>
          <div class="mint-tb-right">
            <span style="font-family:var(--mono);color:#57ab5a;">VMnet2: 192.168.10.10</span>
            <span>tr</span>
          </div>
        </div>
      </div>`;
  }

  function renderKaliView() {
    if (!st.kaliLoggedIn) {
      return `
        <div class="kali-login">
          <div class="kali-login-top">
            <span>omer</span>
            <span>tr  |  25 Ara</span>
          </div>
          <div class="kali-login-card">
            <div class="kali-login-grid">
              <div class="kali-avatar">🐉</div>
              <div class="kali-login-inputs">
                <input id="kali-u" value="${esc(st.kaliUserField)}" placeholder="Kullanıcı adı (omer)" oninput="vmwKaliField('u',this.value)" />
                <input id="kali-p" type="password" value="${esc(st.kaliPassField)}" placeholder="Parola (Dersdenemesi55.)" oninput="vmwKaliField('p',this.value)" onkeydown="if(event.key==='Enter'){vmwKaliLogin();}" />
              </div>
            </div>
            ${st.kaliLoginErr ? `<div class="kali-login-err">${esc(st.kaliLoginErr)}</div>` : ""}
            <div style="margin-top:8px;font-size:11px;color:#64748b;">Sanal giriş: <code>omer</code> / <code>Dersdenemesi55.</code> (root denenirse hata verir)</div>
            <div class="kali-login-btns">
              <button class="kali-btn-cancel" onclick="vmwKaliReset()">Vazgeç</button>
              <button class="kali-btn-ok" onclick="vmwKaliLogin()">Oturum aç</button>
            </div>
          </div>
          <div class="kali-brand-bottom"><span class="kali-brand-box">KALI</span></div>
        </div>`;
    }

    const srcIp = st.kaliNet === "VMnet4" ? "192.168.30.100" : "192.168.10.100";
    const fwIp = st.kaliNet === "VMnet4" ? "192.168.30.1" : "192.168.10.1";
    const hard = st.snapshot === "hardened";

    let winHtml = "";
    if (st.kaliWin === "terminal") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>omer@kali: ~ (${st.kaliNet} — ${srcIp})</span>
            <button class="os-win-close" onclick="vmwKaliWin(null)">✕</button>
          </div>
          <div class="os-win-body" style="background:#05080f;">
            <div class="tty-helper">
              <span>${L("Gerçek Test Komutları:", "Live Audit Commands:")}</span>
              <button class="tty-chip" onclick="vmwKaliCmd('nmap -sS -sV -Pn ${fwIp}')">nmap FW (${fwIp})</button>
              <button class="tty-chip" onclick="vmwKaliCmd('nmap -sS -sV -Pn 192.168.20.10')">nmap DMZ</button>
              <button class="tty-chip" onclick="vmwKaliCmd('sudo hping3 -S -p 80 -c 200 -i u50000 192.168.20.10')">hping3 SYN (200)</button>
              <button class="tty-chip" onclick="vmwKaliCmd('curl -vkI https://${fwIp}')">curl WebGUI</button>
              <button class="tty-chip" onclick="vmwKaliCmd('iperf3 -c 192.168.20.10 -t 15')">iperf3 TCP</button>
            </div>
            <div class="tty-output" id="kali-term-out">${esc(st.kaliTerm)}</div>
            <div class="tty-input-row">
              <span class="tty-prompt" style="color:#60a5fa;">┌──(omer㉿kali)-[~] $</span>
              <input class="tty-input" autocomplete="off" placeholder="nmap, hping3, curl, iperf3..." onkeydown="if(event.key==='Enter'){vmwKaliCmd(this.value);this.value='';}" />
            </div>
          </div>
        </div>`;
    } else if (st.kaliWin === "net") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>Kali Ağ &amp; IP Ayarları (VMnet4 ⇄ VMnet2 Faz Değişimi)</span>
            <button class="os-win-close" onclick="vmwKaliWin(null)">✕</button>
          </div>
          <div class="os-win-body">
            <div class="net-panel">
              <h4 style="margin-bottom:6px;">Aktif Test Fazı ve Statik IP</h4>
              <div class="net-grid">
                <div class="lbl">Bağlı VMware Ağı:</div><div class="val">${st.kaliNet} (${st.kaliNet === "VMnet4" ? "Simüle WAN — Dış Test" : "LAN — Yetkisiz İç Test"})</div>
                <div class="lbl">Statik IP Adresi:</div><div class="val">${srcIp} / 24</div>
                <div class="lbl">Ağ Geçidi:</div><div class="val">${fwIp}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                <button class="btn ${st.kaliNet === "VMnet4" ? "btn-blue" : ""}" onclick="vmwSetKaliNet('VMnet4')">Dış Faz: VMnet4 (192.168.30.100)</button>
                <button class="btn ${st.kaliNet === "VMnet2" ? "btn-blue" : ""}" onclick="vmwSetKaliNet('VMnet2')">İç Faz: VMnet2 (192.168.10.100)</button>
              </div>
            </div>
          </div>
        </div>`;
    } else if (st.kaliWin === "browser") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>Chromium — Yetkisiz WebGUI Erişim Testi (https://${fwIp})</span>
            <button class="os-win-close" onclick="vmwKaliWin(null)">✕</button>
          </div>
          <div class="os-win-body">
            <div class="ff-bar">
              <div class="ff-url" style="color:${hard ? "#f0655d" : "#57ab5a"};">https://${fwIp}/</div>
              <span style="font-size:11.5px;color:#aebac8;">Kaynak: ${srcIp} (${st.kaliNet})</span>
            </div>
            <div style="padding:24px;flex:1;background:${hard ? "#181c22" : "#fff"};color:${hard ? "#e2e8f0" : "#111"};">
              ${hard
                ? `<h3 style="color:#f0655d;margin-bottom:8px;">ERR_CONNECTION_TIMED_OUT</h3>
                   <p style="font-size:13px;color:#aebac8;"><strong>${fwIp}</strong> yanıt vermedi. pfSense <strong>${st.kaliNet === "VMnet4" ? "OPT1 (Dis Engel)" : "LAN (Block LAN to Firewall)"}</strong> kuralı yetkisiz istemciyi (${srcIp}) sessizce düşürdü ve logladı.</p>`
                : `<h3 style="color:#b91c1c;margin-bottom:8px;">⚠ pfSense WebGUI Giriş Ekranı Açıldı! (Baseline Açığı)</h3>
                   <p style="font-size:13px;color:#333;">Sertleştirme öncesi varsayılan kurallar nedeniyle yetkisiz Kali makinesi (${srcIp}) doğrudan pfSense yönetimine ulaşabiliyor (HTTP/2 200).</p>`}
            </div>
          </div>
        </div>`;
    } else if (st.kaliWin === "pcap") {
      winHtml = `
        <div class="os-win">
          <div class="os-win-hdr">
            <span>Wireshark / tcpdump — post-simwan-syn.pcap &amp; post-simwan-mgmt.pcap</span>
            <button class="os-win-close" onclick="vmwKaliWin(null)">✕</button>
          </div>
          <div class="os-win-body" style="padding:10px;background:#0f141c;">
            <table class="pfs-tbl" style="background:#1c232d;color:#e2e8f0;">
              <tr><th>No</th><th>Time</th><th>Source</th><th>Destination</th><th>Proto</th><th>Info</th></tr>
              <tr><td style="color:#e2e8f0;">1</td><td style="color:#e2e8f0;">0.000</td><td style="color:#e2e8f0;">192.168.30.100</td><td style="color:#e2e8f0;">192.168.30.1</td><td style="color:#e2e8f0;">TCP</td><td style="color:#f0655d;">54102 → 443 [SYN] (No response — DROP)</td></tr>
              <tr><td style="color:#e2e8f0;">2</td><td style="color:#e2e8f0;">0.050</td><td style="color:#e2e8f0;">192.168.30.100</td><td style="color:#e2e8f0;">192.168.20.10</td><td style="color:#e2e8f0;">TCP</td><td style="color:#57ab5a;">seq=0..7 → 80 [SYN] / [SYN, ACK] (9/200)</td></tr>
              <tr><td style="color:#e2e8f0;">3</td><td style="color:#e2e8f0;">0.450</td><td style="color:#e2e8f0;">192.168.30.100</td><td style="color:#e2e8f0;">192.168.20.10</td><td style="color:#e2e8f0;">TCP</td><td style="color:#f0655d;">seq=8..199 → 80 [SYN] (191/200 Dropped — OPT1 Rate-Limit %96)</td></tr>
            </table>
          </div>
        </div>`;
    }

    return `
      <div class="kali-desktop">
        <div class="kali-topbar">
          <div class="kali-tb-left">
            <span style="font-weight:700;color:#60a5fa;">🐉 Kali 2026.2</span>
            <button class="mint-tb-btn" onclick="vmwKaliWin('terminal')">Terminal</button>
            <button class="mint-tb-btn" onclick="vmwKaliWin('browser')">WebGUI Test</button>
            <button class="mint-tb-btn" onclick="vmwKaliWin('pcap')">PCAP</button>
          </div>
          <div class="kali-tb-right">
            <button class="kali-nic-pill" onclick="vmwSetKaliNet('${st.kaliNet === "VMnet4" ? "VMnet2" : "VMnet4"}')" title="Ağ fazını değiştir">
              ${st.kaliNet}: ${srcIp} ⇄
            </button>
            <span>tr</span>
          </div>
        </div>
        <div class="desk-area">
          <div class="desk-icons">
            <button class="desk-ico" onclick="vmwKaliWin('terminal')">
              <span class="desk-glyph" style="color:#60a5fa;">&gt;_</span>
              <span>Kali Terminal<br>(nmap / hping3)</span>
            </button>
            <button class="desk-ico" onclick="vmwKaliWin('net')">
              <span class="desk-glyph" style="color:#f59e0b;">🖧</span>
              <span>Ağ / IP Ayarları<br>(${st.kaliNet})</span>
            </button>
            <button class="desk-ico" onclick="vmwKaliWin('browser')">
              <span class="desk-glyph" style="color:#f0655d;">🌐</span>
              <span>WebGUI Testi<br>(${fwIp})</span>
            </button>
            <button class="desk-ico" onclick="vmwKaliWin('pcap')">
              <span class="desk-glyph" style="color:#38bdf8;">🦈</span>
              <span>Wireshark PCAP<br>Kayıtları</span>
            </button>
          </div>
          ${winHtml}
        </div>
      </div>`;
  }

  function renderHome() {
    return `
      <div class="vmw-home">
        <h3>VMware Workstation 26.0.1 — ${L("İzole 4-VM Dijital İkiz Laboratuvarı", "Isolated 4-VM Digital Twin Lab")}</h3>
        <p>${L(
          "Sol menüden veya üst sekmelerden herhangi bir sanal makineyi seçip 'Power on' ile açabilir, ya da yukarıdaki 'Adım Adım Tur (İleri ▶)' ile tüm projeyi sırayla gezebilirsiniz.",
          "Pick any VM from the Library or top tabs and click Power On, or use the Step-by-Step Guide above to walk through the entire lab."
        )}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
          <button class="btn btn-blue" onclick="vmwAction('powerOnAll')">⚡ ${L("Tüm 4 Makineyi Aç (Power On All)", "Power On All 4 VMs")}</button>
          <button class="btn" onclick="vmwAction('vmnet')">🖧 ${L("Virtual Network Editor (VMnet2/3/4/8)", "Virtual Network Editor")}</button>
          <button class="btn" onclick="vmwGuideStep(0)">▶ ${L("Adım Adım Turu Başlat (1/8)", "Start Guided Tour (1/8)")}</button>
        </div>
        <div class="vmw-home-grid">
          ${["pfsense", "mint", "ubuntu", "kali"].map(id => {
            const m = VM_META[id];
            const on = st.vms[id].power === "on";
            return `
              <div class="vmw-home-card">
                <div class="vmw-home-card-top">
                  <h4>${esc(m.name)}</h4>
                  <span class="tag ${on ? "tag-pass" : "tag-neutral"}">${on ? "Powered On" : "Powered Off"}</span>
                </div>
                <div class="meta">${esc(m.os)} · ${m.cpu} vCPU / ${m.ram}</div>
                <div class="desc">${esc(L(m.descTr, m.descEn))}</div>
                <div style="display:flex;gap:6px;margin-top:6px;">
                  <button class="btn" onclick="vmwSelect('${id}')">${L("Sekmeye Git", "Open Tab")}</button>
                  ${!on ? `<button class="btn btn-blue" onclick="vmwSelect('${id}');vmwAction('powerOn','${id}')">▶ ${L("Başlat", "Power On")}</button>` : ""}
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  function renderModal() {
    if (!st.modal) return "";
    if (st.modal === "vmnet") {
      return `
        <div class="vmw-modal-backdrop" onclick="if(event.target===this)vmwAction('closeModal')">
          <div class="vmw-modal">
            <div class="vmw-modal-hdr">
              <span>Virtual Network Editor — VMware Workstation 26.0.1</span>
              <button class="os-win-close" onclick="vmwAction('closeModal')">✕</button>
            </div>
            <div class="vmw-modal-body">
              <p style="margin-bottom:10px;color:#aebac8;">${L("Gerçek laboratuvarda uygulanan izole sanal anahtar ayarları (configure-vmnets.ps1):", "Isolated virtual switch configuration applied in the real lab:")}</p>
              <table class="pfs-tbl" style="background:#1e1e1e;color:#e0e0e0;">
                <tr><th>Name</th><th>Type</th><th>Host Connection</th><th>DHCP</th><th>Subnet IP</th></tr>
                <tr><td style="color:#fff;">VMnet2 (LAN)</td><td style="color:#93c5fd;">Host-only</td><td style="color:#f0655d;">Disconnected (0)</td><td style="color:#f0655d;">Disabled (0)</td><td style="color:#e0e0e0;">192.168.10.0/24</td></tr>
                <tr><td style="color:#fff;">VMnet3 (DMZ)</td><td style="color:#57ab5a;">Host-only</td><td style="color:#f0655d;">Disconnected (0)</td><td style="color:#f0655d;">Disabled (0)</td><td style="color:#e0e0e0;">192.168.20.0/24</td></tr>
                <tr><td style="color:#fff;">VMnet4 (SimWAN)</td><td style="color:#f0655d;">Host-only</td><td style="color:#f0655d;">Disconnected (0)</td><td style="color:#f0655d;">Disabled (0)</td><td style="color:#e0e0e0;">192.168.30.0/24</td></tr>
                <tr><td style="color:#fff;">VMnet8 (WAN)</td><td style="color:#d4a036;">NAT (Update only)</td><td style="color:#57ab5a;">Connected</td><td style="color:#57ab5a;">Enabled</td><td style="color:#e0e0e0;">192.168.143.0/24</td></tr>
              </table>
            </div>
            <div class="vmw-modal-ftr"><button class="btn btn-blue" onclick="vmwAction('closeModal')">OK</button></div>
          </div>
        </div>`;
    }
    const m = VM_META[st.settingsVm || "kali"];
    return `
      <div class="vmw-modal-backdrop" onclick="if(event.target===this)vmwAction('closeModal')">
        <div class="vmw-modal">
          <div class="vmw-modal-hdr">
            <span>Virtual Machine Settings — ${esc(m.name)}</span>
            <button class="os-win-close" onclick="vmwAction('closeModal')">✕</button>
          </div>
          <div class="vmw-modal-body">
            <table class="pfs-tbl" style="background:#1e1e1e;color:#e0e0e0;margin-bottom:12px;">
              <tr><th>Donanım</th><th>Yapılandırma</th></tr>
              <tr><td style="color:#ccc;">Memory</td><td style="color:#fff;">${m.ram}</td></tr>
              <tr><td style="color:#ccc;">Processors</td><td style="color:#fff;">${m.cpu} vCPU</td></tr>
              <tr><td style="color:#ccc;">Hard Disk (SCSI)</td><td style="color:#fff;">${m.disk}</td></tr>
              <tr><td style="color:#ccc;">ISO Image</td><td style="color:#fff;">D:\\Okul Projeleri\\ag_final\\${esc(m.iso)}</td></tr>
              <tr><td style="color:#ccc;">Network</td><td style="color:#93c5fd;">${esc((m.id === "kali" ? [`Custom (${st.kaliNet})`] : m.nics).join(" | "))}</td></tr>
            </table>
            ${m.id === "kali"
              ? `<div style="padding:10px;background:#1e2631;border:1px solid #3c4d63;border-radius:5px;">
                   <div style="font-weight:600;margin-bottom:8px;">Kali-Test Ağ Adaptörü Değiştir (Dış Faz ⇄ İç Faz):</div>
                   <div style="display:flex;gap:8px;flex-wrap:wrap;">
                     <button class="btn ${st.kaliNet === "VMnet4" ? "btn-blue" : ""}" onclick="vmwSetKaliNet('VMnet4')">Custom (VMnet4 — 192.168.30.100)</button>
                     <button class="btn ${st.kaliNet === "VMnet2" ? "btn-blue" : ""}" onclick="vmwSetKaliNet('VMnet2')">Custom (VMnet2 — 192.168.10.100)</button>
                   </div>
                 </div>`
              : ""}
          </div>
          <div class="vmw-modal-ftr"><button class="btn btn-blue" onclick="vmwAction('closeModal')">OK</button></div>
        </div>
      </div>`;
  }

  function render() {
    const mount = document.getElementById("vmware-mount");
    if (!mount) return;
    const active = st.activeTab;
    const isVm = active !== "home";
    const vmState = isVm ? st.vms[active] : null;

    let stageHtml = "";
    if (!isVm) {
      stageHtml = renderHome();
    } else if (vmState.power === "off") {
      stageHtml = renderSummary(active);
    } else if (vmState.power === "booting") {
      stageHtml = renderBooting(active);
    } else if (active === "pfsense") {
      stageHtml = renderPfsenseConsole();
    } else if (active === "ubuntu") {
      stageHtml = renderUbuntuConsole();
    } else if (active === "mint") {
      stageHtml = renderMintDesktop();
    } else {
      stageHtml = renderKaliView();
    }

    const stepObj = st.guideIdx >= 0 ? GUIDE_STEPS[st.guideIdx] : null;
    const guideText = stepObj
      ? L(stepObj.tr, stepObj.en)
      : L("VMware 4-VM Dijital İkizi — Herhangi bir makineyi açın veya 'İleri ▶' ile 8 adımlı canlı turu başlatın.", "VMware 4-VM Digital Twin — Power on any VM or click Next ▶ for the 8-step guided lab tour.");

    mount.innerHTML = `
      <div class="vmw-guide-bar">
        <div class="vmw-guide-left">
          <span class="vmw-step-badge">${st.guideIdx >= 0 ? `${st.guideIdx + 1} / ${GUIDE_STEPS.length}` : L("REHBER", "TOUR")}</span>
          <span class="vmw-step-text">${esc(guideText)}</span>
        </div>
        <div class="vmw-guide-actions">
          <button class="btn" onclick="vmwGuidePrev()" ${st.guideIdx <= 0 ? "disabled" : ""}>◀ ${L("Geri", "Prev")}</button>
          <button class="btn btn-blue" onclick="vmwGuideNext()">${st.guideIdx < 0 ? L("Turu Başlat ▶", "Start Tour ▶") : (st.guideIdx < GUIDE_STEPS.length - 1 ? L("İleri ▶", "Next ▶") : L("Başa Dön ↻", "Restart ↻"))}</button>
          <div class="vmw-hard-group" role="group">
            <button class="btn vmw-hard-btn ${st.snapshot === "hardened" ? "active-hard" : ""}" onclick="vmwSetSnap('hardened')">✓ ${L("Sertleştirmeyi Uygula", "Apply Hardening")}</button>
            <button class="btn vmw-hard-btn ${st.snapshot === "baseline" ? "active-base" : ""}" onclick="vmwSetSnap('baseline')">✕ ${L("Sertleştirmeyi İptal Et", "Disable Hardening")}</button>
          </div>
          <button class="btn" onclick="vmwAction('powerOnAll')">⚡ ${L("Tümünü Aç", "Power On All")}</button>
          <button class="btn" onclick="vmwToggleFullscreen()">${st.fullscreen ? "✕ " + L("Tam Ekrandan Çık", "Exit Fullscreen") : "⛶ " + L("Tam Ekran", "Fullscreen")}</button>
        </div>
      </div>

      <div class="vmw-shell${st.fullscreen ? " is-fullscreen" : ""}">
        <div class="vmw-titlebar">
          <div class="vmw-title-left">
            <span class="vmw-app-ico"></span>
            <span>${isVm ? esc(VM_META[active].name) : "Home"} - VMware Workstation</span>
          </div>
          <div class="vmw-win-btns">
            <button class="vmw-win-btn${st.fullscreen ? " is-exit" : ""}" onclick="vmwToggleFullscreen()">${st.fullscreen ? "✕ " + L("Ekranı Küçült", "Exit Fullscreen") : "⛶ " + L("Ekranı Büyüt (Tam Ekran)", "Expand Screen")}</button>
          </div>
        </div>

        <div class="vmw-menubar">
          <span>File</span><span>Edit</span><span>View</span><span>VM</span><span>Tabs</span><span>Help</span>
        </div>

        <div class="vmw-toolbar">
          <button class="vmw-tbtn" onclick="vmwAction('powerOn','${isVm ? active : "pfsense"}')" ${isVm && vmState.power !== "off" ? "disabled" : ""}><span class="ico-play">▶</span> Power On</button>
          <button class="vmw-tbtn" onclick="vmwAction('powerOff','${isVm ? active : "pfsense"}')" ${!isVm || vmState.power === "off" ? "disabled" : ""}><span class="ico-stop">■</span> Power Off</button>
          <span class="vmw-tsep"></span>
          <button class="vmw-tbtn ${st.snapshot === "hardened" ? "is-t-hard" : ""}" onclick="vmwSetSnap('hardened')">✓ ${L("Sertleştirmeyi Uygula", "Apply Hardening")}</button>
          <button class="vmw-tbtn ${st.snapshot === "baseline" ? "is-t-base" : ""}" onclick="vmwSetSnap('baseline')">✕ ${L("Sertleştirmeyi İptal Et", "Disable Hardening")}</button>
          <button class="vmw-tbtn" onclick="vmwAction('settings','${isVm ? active : "kali"}')">⚙ VM Settings</button>
          <button class="vmw-tbtn" onclick="vmwAction('vmnet')">🖧 Virtual Network Editor</button>
        </div>

        <div class="vmw-body">
          <aside class="vmw-sidebar">
            <div class="vmw-side-hdr">Library</div>
            <input class="vmw-search" placeholder="Type here to search" readonly />
            <div class="vmw-tree">
              <div class="vmw-tree-root">▾ My Computer</div>
              ${["pfsense", "mint", "ubuntu", "kali"].map(id => {
                const pw = st.vms[id].power;
                return `<button class="vmw-tree-item${active === id ? " active" : ""}" onclick="vmwSelect('${id}')">
                  <span class="vmw-vm-dot ${pw}"></span>
                  <span>${esc(VM_META[id].name)}</span>
                </button>`;
              }).join("")}
            </div>
          </aside>

          <div class="vmw-workspace">
            <div class="vmw-tabs">
              <button class="vmw-tab${active === "home" ? " active" : ""}" onclick="vmwSelect('home')">🏠 Home</button>
              ${["pfsense", "mint", "ubuntu", "kali"].map(id => {
                const on = st.vms[id].power === "on";
                return `<button class="vmw-tab${active === id ? " active" : ""}" onclick="vmwSelect('${id}')">
                  ${on ? '<span class="vmw-tab-play">▶</span>' : ""}
                  <span>${esc(VM_META[id].name)}</span>
                </button>`;
              }).join("")}
            </div>
            <div class="vmw-stage">${stageHtml}</div>
          </div>
        </div>

        <div class="vmw-statusbar">
          <span>${isVm && vmState.power === "on" ? "To direct input to this VM, click inside or press Ctrl+G." : "VMware Workstation 26.0.1 — Isolated Lab Twin"}</span>
          <div class="vmw-hw-tray">
            <span class="vmw-nic-led ${st.vms.pfsense.power === "on" ? "" : "off"}"><i></i>VMnet2</span>
            <span class="vmw-nic-led ${st.vms.ubuntu.power === "on" ? "" : "off"}"><i></i>VMnet3</span>
            <span class="vmw-nic-led ${st.vms.kali.power === "on" ? "" : "off"}"><i></i>VMnet4</span>
            <span class="vmw-nic-led ${st.vms.pfsense.power === "on" ? "" : "off"}"><i></i>VMnet8</span>
          </div>
        </div>
      </div>
      ${renderModal()}`;
  }

  // ---------------- Global Handlers ----------------
  window.vmwSelect = (tab) => { st.activeTab = tab; render(); };
  window.vmwAction = (act, id) => {
    if (act === "powerOn") powerOn(id);
    else if (act === "skipBoot") { powerOnInstant(id); render(); }
    else if (act === "powerOff") powerOff(id);
    else if (act === "powerOnAll") powerOnAll();
    else if (act === "settings") { st.settingsVm = id || "kali"; st.modal = "settings"; render(); }
    else if (act === "vmnet") { st.modal = "vmnet"; render(); }
    else if (act === "closeModal") { st.modal = null; render(); }
  };
  window.vmwToggleFullscreen = () => { st.fullscreen = !st.fullscreen; render(); };
  window.vmwSetSnap = (val) => {
    setSnapshot(val);
    render();
  };
  window.vmwToggleSnap = () => {
    setSnapshot(st.snapshot === "hardened" ? "baseline" : "hardened");
    render();
  };
  window.vmwGuideStep = (idx) => {
    st.guideIdx = idx;
    GUIDE_STEPS[idx].run();
    render();
  };
  window.vmwGuideNext = () => {
    const next = st.guideIdx < GUIDE_STEPS.length - 1 ? st.guideIdx + 1 : 0;
    window.vmwGuideStep(next);
  };
  window.vmwGuidePrev = () => {
    if (st.guideIdx > 0) window.vmwGuideStep(st.guideIdx - 1);
  };

  window.vmwPfs = (v) => runPfsenseOption(v);
  window.vmwPfsShell = (cmd) => {
    st.vms.pfsense.shellMode = true;
    runPfsenseOption(cmd);
  };
  window.vmwUbu = (v) => runUbuntuCmd(v);
  window.vmwUbuAutoLogin = () => {
    st.ubuLoggedIn = true;
    st.vms.ubuntu.log += `\nubuntudmz login: ${VM_CRED.user}\nPassword: \nWelcome to Ubuntu 26.04.1 LTS (GNU/Linux 7.0.0-30-generic x86_64)\n`;
    render();
    scrollTty();
  };

  window.vmwMintWin = (w) => { st.mintWin = w; render(); };
  window.vmwPfsGui = (page, iface) => {
    st.pfsGuiPage = page;
    if (iface) st.pfsGuiIface = iface;
    render();
  };
  window.vmwMintCmd = (c) => runMintCmd(c);

  window.vmwKaliField = (f, v) => {
    if (f === "u") st.kaliUserField = v;
    else st.kaliPassField = v;
  };
  window.vmwKaliReset = () => {
    st.kaliUserField = VM_CRED.user;
    st.kaliPassField = VM_CRED.pass;
    st.kaliLoginErr = "";
    render();
  };
  window.vmwKaliLogin = () => {
    if (st.kaliUserField.trim() === VM_CRED.user && st.kaliPassField === VM_CRED.pass) {
      st.kaliLoggedIn = true;
      st.kaliLoginErr = "";
      st.kaliWin = "terminal";
    } else {
      st.kaliLoginErr = "Parolanız hatalı. Lütfen tekrar deneyin.";
    }
    render();
  };
  window.vmwKaliWin = (w) => { st.kaliWin = w; render(); };
  window.vmwKaliCmd = (c) => runKaliCmd(c);
  window.vmwSetKaliNet = (net) => { st.kaliNet = net; render(); };

  window.renderVmwareLang = (l) => {
    st.lang = l;
    render();
  };

  document.addEventListener("DOMContentLoaded", () => {
    st.lang = (typeof window.lang === "string" ? window.lang : "tr");
    render();
    if (window.location.pathname === "/vmware" || window.location.hash === "#vmware") {
      const btn = document.getElementById("nt-6");
      if (btn && typeof window.openTab === "function") window.openTab("v-vmware", btn);
    }
  });
})();
