import type { Inset, ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const bar = (label: string, segs: [string, number, 'head' | 'tunnel' | 'inner' | 'cipher' | 'plain' | 'over'][]): Inset => ({ t: 'encap', title: 'EDGE ENCAPSULATION', rows: [{ label, segs }] })

const mod: ModuleDefinition = {
  id: 'M4', short: 'TRAFFIC FORWARDING', title: 'ZIA Traffic Forwarding Methods', cat: 'CORE', planes: [1, 2, 4],
  overview: 'Nothing is protected until traffic reaches a Service Edge. Sites use tunnels, laptops use Client Connector, browsers can use a PAC file. Pick a method in the METHODS tab and watch the packet change.',
  spec: [
    ['KEY COMPONENTS', 'GRE, IPSec, PAC, Client Connector, forwarding profile'],
    ['TRAFFIC PATH', 'Site router or laptop → nearest Service Edge'],
    ['ADMIN LOCATION', 'Administration > Static IPs & GRE, VPN Credentials, Hosted PAC Files'],
    ['KEY PROOF / LOG', 'Tunnel Insights, and Location in Web Insights'],
    ['CERT EXAM', 'ZDTA'],
  ],
  topics: ['GRE tunnels: when, why, MTU', 'IPSec tunnels: IKEv1 / IKEv2, PSK', 'PAC files: standard, forwarding, default', 'ZCC: Z-Tunnel 1.0 and 2.0', 'DNS-based forwarding', 'Trusted Network detection logic'],
  nodes: [
    n('u', 'laptop', 'Laptop', 'ZCC installed', 0, 2, 'green'), n('br', 'branch', 'Branch Router', 'Static public IP', 1, 3), n('pac', 'window', 'PAC Host', 'Hosted PAC file', 1, 0),
    n('pse', 'pse', 'Service Edge', 'Tunnel VIP', 2, 2), n('saas', 'saas', 'Internet', 'www.example.com', 4, 2), n('ca', 'ca', 'ZCC Portal', 'Forwarding profile', 2, 0),
  ],
  steps: [
    s('WHERE AM I?', 'Trusted Network detection decides before any packet is forwarded.', 'Client Connector compares DNS servers, search domains or a resolvable host with the trusted network criteria. The result selects one line of the forwarding profile.', [1, 2],
      [['RESULT', 'Off trusted network'], ['NEXT', 'Use the "off-trusted" action'], ['TRAP TO AVOID', 'Criteria so wide that home Wi-Fi matches']], [e('ca', 'u', 'CFG', 'Forwarding profile and app profile', 'ctl'), e('u', 'u', 'CHECK', 'DNS suffix and server: no match', 'ctl', { call: 'trusted = no', f: [['dns_server', '192.168.1.1', 'Compared with the trusted list.'], ['dns_suffix', 'home.arpa', 'Compared with corp.example.'], ['result', 'Off trusted network', 'Selects the tunnel action.']] })],
      { inset: { t: 'gates', title: 'FORWARDING PROFILE', items: [['On trusted network', 'skip', 'None: GRE covers it'], ['VPN trusted', 'skip', 'None'], ['Off trusted', 'hit', 'Z-Tunnel 2.0']] } }),
    s('ROAMING: Z-TUNNEL 2.0', 'Whole packets, every port.', 'On the road the client carries complete IP packets to the edge over DTLS, with TLS as the fallback when UDP is blocked.', [1, 2],
      [['CARRIES', 'All ports and protocols'], ['FALLBACK', 'TLS on 443'], ['PROOF', 'Tunnel version in ZCC']], [e('u', 'pse', 'DTLS', 'Any port, any protocol, to the nearest edge', 'data', { call: 'Z-Tunnel 2.0' })], { inset: bar('Z-Tunnel 2.0 over DTLS', [['Outer IP', 20, 'head'], ['UDP', 8, 'tunnel'], ['DTLS', 13, 'tunnel'], ['Inner IP packet (encrypted)', 1400, 'cipher']]) }),
    s('AT THE OFFICE: GRE', 'One tunnel for everyone behind the router.', 'On the trusted network the client steps aside and the router sends traffic through GRE. Two tunnels to two data centers give failover.', [2],
      [['NEEDS', 'Static public IP, router support'], ['TUNNEL MTU', '1476 on a 1500 link'], ['MSS CLAMP', '1436']], [e('u', 'br', 'TLS', 'Trusted network: client does not tunnel', 'data'), e('br', 'pse', 'GRE', 'Branch traffic inside GRE', 'data', { call: 'GRE' })], { inset: bar('GRE', [['Outer IP', 20, 'tunnel'], ['GRE', 4, 'tunnel'], ['Inner IP', 20, 'inner'], ['TCP', 20, 'inner'], ['Payload (MSS 1436)', 1436, 'plain']]) }),
    s('SAME POLICY AFTER THAT', 'The method changes the road, not the rules.', 'Once traffic is on the edge, the same firewall, web and threat policies apply. Only the location and the way the user is identified may differ.', [4],
      [['VERDICT', 'Inspected'], ['NEXT HOP', 'Internet'], ['CHECK', 'Location name in the log']], [e('pse', 'saas', 'TLS', 'Allowed, same policy for every method', 'data')]),
  ],
  variantTab: 'METHODS', baseName: 'PROFILE LOGIC',
  variants: [
    mode('a', 'GRE', 'For a site with a static public IP and a router that supports GRE. Low overhead, no encryption.', [
      s('BUILD TWO TUNNELS', 'Primary and secondary data centers.', 'Register the static IP, get the VIPs, and build tunnels to two data centers. Zscaler supports up to 1 Gbps per GRE tunnel when inner addresses are not behind NAT.', [2], [['OVERHEAD', '24 bytes'], ['LIMIT', '1 Gbps per tunnel without NAT'], ['HEALTH', 'GRE keepalive + L7 check']], [e('br', 'pse', 'GRE', 'Keepalive to the primary VIP', 'ctl')], { inset: bar('GRE', [['Outer IP', 20, 'tunnel'], ['GRE', 4, 'tunnel'], ['Inner IP', 20, 'inner'], ['TCP', 20, 'inner'], ['Payload (MSS 1436)', 1436, 'plain']]) }),
      s('SIZE THE PACKETS', '1500 minus 24 leaves 1476.', 'Set tunnel MTU 1476 and clamp MSS to 1436. If the WAN path itself is smaller, such as PPPoE or a GRE + IPSec stack, 1400 is the usual safe value.', [2], [['MTU', '1476, or 1400 on thin paths'], ['MSS', 'MTU minus 40'], ['TRAP TO AVOID', 'Small pages load, uploads hang']], [e('u', 'br', 'TCP', 'SYN offers MSS 1460', 'data'), e('br', 'pse', 'GRE', 'Router clamps to 1436, full packet fits', 'data', { wire: 1500, call: 'MSS 1436' }), e('pse', 'saas', 'TLS', 'Full-size transfer without fragments', 'data', { wire: 1500 })], { inset: bar('GRE', [['Outer IP', 20, 'tunnel'], ['GRE', 4, 'tunnel'], ['Inner IP', 20, 'inner'], ['TCP', 20, 'inner'], ['Payload (MSS 1436)', 1436, 'plain']]) }),
    ]),
    mode('b', 'IPSEC IKEV2', 'For sites with a dynamic IP, or where the carrier path must be encrypted.', [
      s('IKE: PROVE BOTH ENDS', 'A pre-shared key and an identity.', 'IKEv2 finishes in fewer messages than IKEv1 and handles address changes better. The identity can be an FQDN, so the site does not need a static IP.', [2], [['VERSION', 'IKEv2 preferred'], ['AUTH', 'PSK + FQDN or IP'], ['TRAP TO AVOID', 'PSK or proposal mismatch']], [e('br', 'pse', 'IKE', 'IKE_SA_INIT and IKE_AUTH', 'ctl', { call: 'PSK' })]),
      s('ESP CARRIES THE TRAFFIC', 'More overhead than GRE.', 'The entire inner packet is wrapped in ESP, usually inside UDP 4500 for NAT traversal. A tunnel MTU near 1400 leaves room for the headers and padding.', [2], [['MTU', 'About 1400'], ['MSS', 'About 1360'], ['PROOF', 'Tunnel Insights: Phase 2 up']], [e('br', 'pse', 'IPSEC', 'Encrypted inner packet in ESP', 'data', { call: 'ESP' }), e('pse', 'saas', 'TLS', 'Same policy as GRE', 'data')], { inset: bar('IPSec ESP in UDP 4500', [['Outer IP', 20, 'tunnel'], ['UDP', 8, 'tunnel'], ['ESP + IV', 24, 'tunnel'], ['Inner IP packet (encrypted)', 1400, 'cipher'], ['Pad + ICV', 18, 'tunnel']]) }),
    ]),
    mode('c', 'PAC FILE', 'A script that tells the browser which proxy to use. It covers proxy-aware apps only.', [
      s('FETCH THE PAC', 'The browser downloads a small function.', 'Zscaler hosts default PAC files and lets you write custom ones. A forwarding-profile PAC steers Client Connector; a standard PAC steers the browser itself.', [1, 2], [['TYPES', 'Default, custom, forwarding'], ['COVERS', 'Proxy-aware apps'], ['TRAP TO AVOID', 'Old PAC still in browser cache']], [e('u', 'pac', 'PAC', 'GET /corp.example/proxy.pac', 'ctl', { plain: 'GET /corp.example/proxy.pac HTTP/1.1\r\nHost: pac.example\r\n\r\n', raw: 'function FindProxyForURL(url, host) {\n  if (isPlainHostName(host)) return "DIRECT";\n  if (dnsDomainIs(host, ".corp.example")) return "DIRECT";\n  if (dnsDomainIs(host, "idp.corp.example")) return "DIRECT";\n  return "PROXY ${GATEWAY}:80; PROXY ${SECONDARY_GATEWAY}:80; DIRECT";\n}' })]),
      s('CONNECT THROUGH THE PROXY', 'The browser asks the edge to open the site.', 'The variable ${GATEWAY} becomes the closest edge. The browser sends CONNECT, and TLS starts inside that session.', [2, 4], [['NEXT HOP', '${GATEWAY}:80'], ['FAILOVER', '${SECONDARY_GATEWAY}'], ['LAST ENTRY', 'DIRECT means fail open']], [e('u', 'pse', 'HTTP', 'CONNECT www.example.com:443', 'data', { call: 'CONNECT', plain: 'CONNECT www.example.com:443 HTTP/1.1\r\nHost: www.example.com:443\r\n\r\n' }), e('pse', 'saas', 'TLS', 'Edge opens the site', 'data')], { inset: bar('Explicit proxy', [['IP', 20, 'head'], ['TCP', 20, 'head'], ['HTTP CONNECT, then TLS', 1460, 'plain']]) }),
    ]),
    mode('d', 'Z-TUNNEL 1.0', 'The older client tunnel. It forwards proxied web traffic, not whole packets.', [
      s('WEB ONLY', 'Think of it as a managed CONNECT proxy.', 'Z-Tunnel 1.0 forwards ports 80 and 443 traffic with CONNECT requests. SSH, RDP to the internet or DNS are outside it.', [1, 2], [['CARRIES', 'HTTP and HTTPS'], ['MISSES', 'Other ports and protocols'], ['TRAP TO AVOID', 'Expecting cloud firewall logs for all ports']], [e('u', 'pse', 'TLS', 'CONNECT-style tunnel, web traffic', 'data', { call: 'Z-Tunnel 1.0' })], { inset: bar('Z-Tunnel 1.0', [['IP', 20, 'head'], ['TCP', 20, 'head'], ['TLS', 5, 'tunnel'], ['Web request (encrypted)', 1400, 'cipher']]) }),
      s('WHAT LEAKS', 'Port 22 goes direct.', 'A non-web session leaves the laptop outside the tunnel. That is the main reason to move to 2.0.', [1], [['VERDICT', 'Not inspected'], ['FIX', 'Move the profile to Z-Tunnel 2.0'], ['PROOF', 'No Firewall Insights entry']], [e('u', 'saas', 'SSH', 'SSH on port 22 leaves direct', 'bad', { call: 'outside tunnel' })]),
    ], [n('u', 'laptop', 'Laptop', 'Z-Tunnel 1.0', 0, 2, 'yellow'), n('pse', 'pse', 'Service Edge', 'Web only', 2, 1), n('saas', 'saas', 'Internet', 'www.example.com', 4, 2)]),
    mode('e', 'Z-TUNNEL 2.0', 'The current client tunnel. It moves complete IP packets over DTLS or TLS.', [
      s('DTLS FIRST', 'UDP avoids stacking TCP on TCP.', 'The client prefers DTLS. If a hotel network blocks UDP 443 it falls back to TLS, which works but can be slower on lossy Wi-Fi.', [1, 2], [['PREFERRED', 'DTLS, UDP 443'], ['FALLBACK', 'TLS, TCP 443'], ['CHECK', 'Protocol shown in ZCC']], [e('u', 'pse', 'DTLS', 'Tunnel up over DTLS', 'ctl', { call: 'DTLS' })], { inset: bar('Z-Tunnel 2.0 over DTLS', [['Outer IP', 20, 'head'], ['UDP', 8, 'tunnel'], ['DTLS', 13, 'tunnel'], ['Inner IP packet (encrypted)', 1400, 'cipher']]) }),
      s('ALL PORTS SEE POLICY', 'SSH now reaches the cloud firewall.', 'Because whole packets are forwarded, the cloud firewall and DNS Control apply to every protocol.', [4], [['VERDICT', 'Firewall policy applies'], ['NEXT HOP', 'Cloud firewall'], ['PROOF', 'Firewall Insights entry']], [e('u', 'pse', 'DTLS', 'SSH packet inside the tunnel', 'data'), e('pse', 'saas', 'SSH', 'Port 22 allowed by firewall rule', 'data')]),
    ]),
    mode('f', 'DNS-BASED', 'Only the name lookups go to Zscaler. Useful for guest Wi-Fi and devices that cannot run a client.', [
      s('RESOLVE THROUGH ZSCALER', 'The query is the control point.', 'The site points its resolver at Zscaler. DNS Control can allow, block or redirect the answer.', [2, 4], [['CONTROLS', 'Names only'], ['GOOD FOR', 'Guest Wi-Fi, IoT'], ['PROOF', 'DNS Insights']], [e('br', 'pse', 'DNS', 'Query for www.example.com', 'ctl', { plain: 'www.example.com', call: 'DNS' })]),
      s('CONTENT GOES DIRECT', 'No payload inspection.', 'After an allowed answer the device connects straight to the site. DNS forwarding adds a layer; it does not replace a tunnel.', [2], [['VERDICT', 'Not inspected'], ['MISSING', 'SSL, DLP, sandbox'], ['TRAP TO AVOID', 'Reporting this site as "protected by ZIA"']], [e('br', 'saas', 'TLS', 'Session bypasses the edge', 'bad', { call: 'direct' })]),
    ]),
  ],
}
export default mod
