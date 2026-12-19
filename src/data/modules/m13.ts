import type { ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M13', short: 'DEPLOYMENT SCENARIOS', title: 'Real-World Deployment Scenarios', cat: 'OPS', planes: [1, 2, 3, 4, 5, 6, 7],
  overview: 'Five blueprints that come up in real projects. The default path shows how a migration is sequenced. Open BLUEPRINTS to see before and after for each case.',
  spec: [
    ['KEY COMPONENTS', 'Pilot group, forwarding method, policy baseline, rollback'],
    ['TRAFFIC PATH', 'Old path drains while the new path fills'],
    ['ADMIN LOCATION', 'Locations, forwarding profiles, ZPA segments'],
    ['KEY PROOF / LOG', 'Session counts on old and new path'],
    ['CERT EXAM', 'ZDTE'],
  ],
  topics: ['Branch office deployment: GRE / IPSec', 'Roaming user: ZCC + Z-Tunnel 2.0', 'Replacing legacy VPN with ZPA', 'M&A: onboarding a new organisation', 'Hybrid: ZIA + ZPA + on-prem proxy coexistence'],
  nodes: [
    n('u', 'laptop', 'Roaming User', 'ZCC', 0, 2, 'green'), n('br', 'branch', 'Branch', 'GRE / IPSec', 1, 3), n('vpn', 'vpn', 'Legacy VPN', 'To be retired', 1, 1, 'yellow'),
    n('pse', 'pse', 'Zero Trust Exchange', 'ZIA + ZPA', 2, 2), n('ac', 'appconn', 'App Connector', 'Data center', 3, 1), n('nano', 'nanolog', 'Logs', 'Before / after', 3, 3), n('saas', 'saas', 'SaaS', 'Internet', 4, 2), n('srv', 'server', 'Private Apps', 'SAP, web, RDP', 4, 0),
  ],
  steps: [
    s('MEASURE FIRST', 'Without a baseline nobody can prove it got better.', 'Record which apps are used, by whom and how fast they are, before you move anything.', [6, 7],
      [['COLLECT', 'Apps, users, latency'], ['TOOL', 'ZDX + VPN logs'], ['TRAP TO AVOID', 'Starting with a forklift change']], [e('u', 'vpn', 'IPSEC', 'Today: VPN for everything', 'data'), e('vpn', 'srv', 'TLS', 'Private apps', 'data')]),
    s('PILOT WITH FRIENDLY USERS', 'Twenty people who will call you.', 'Enrol a pilot group with Client Connector. Keep the old path available so a rollback is one policy change.', [1, 2],
      [['SIZE', '20 to 50 users'], ['ROLLBACK', 'Forwarding profile change'], ['PROOF', 'Pilot users in Insights']], [e('u', 'pse', 'DTLS', 'Pilot internet traffic', 'data', { call: 'pilot' }), e('pse', 'saas', 'TLS', 'SaaS direct', 'data')]),
    s('SITES NEXT', 'One branch, two tunnels, one change window.', 'Build primary and backup tunnels, then move one subnet at a time.', [2],
      [['ORDER', 'Guest, staff, servers'], ['MTU', '1476 GRE, about 1400 IPSec'], ['ROLLBACK', 'Route back to the old firewall']], [e('br', 'pse', 'GRE', 'First subnet steered', 'data', { call: 'subnet by subnet' })]),
    s('PRIVATE APPS AND VPN RETIREMENT', 'Discover, define, restrict, remove.', 'Use a wildcard segment to learn what people use. Replace it with exact segments, then turn the VPN off when its session count is zero.', [5],
      [['START', 'Wildcard discovery'], ['END', 'Exact segments'], ['GATE', 'VPN sessions = 0']], [e('u', 'pse', 'MTUN', 'Private apps through ZPA', 'app'), e('ac', 'pse', 'MTUN', 'Outbound from the data center', 'app'), e('ac', 'srv', 'TLS', 'Per-app access', 'app'), e('pse', 'nano', 'LOG', 'VPN sessions: 0', 'tel', { call: 'VPN = 0' })]),
  ],
  variantTab: 'BLUEPRINTS', baseName: 'MIGRATION ORDER',
  variants: [
    mode('a', 'BRANCH: GRE / IPSEC', 'A 200-person office with a capable router moves off backhaul.', [
      s('BEFORE: BACKHAUL TO HQ', 'Internet traffic rides the MPLS.', 'All branch traffic goes to headquarters and leaves through one proxy stack.', [2], [['PATH', 'Branch → HQ → internet'], ['COST', 'MPLS bandwidth'], ['LATENCY', 'Added by the detour']], [e('br', 'hq', 'TLS', 'Backhaul over MPLS', 'bad', { call: 'detour' }), e('hq', 'saas', 'TLS', 'Out through the HQ proxy', 'bad')]),
      s('AFTER: LOCAL BREAKOUT', 'Two tunnels to two data centers.', 'The router sends internet traffic to the nearest edge. A second tunnel to another data center stays ready.', [2, 4], [['PRIMARY', 'Nearest DC'], ['BACKUP', 'Second DC'], ['CHOOSE IPSEC', 'Dynamic IP or encryption needed']], [e('br', 'pse', 'GRE', 'Primary tunnel', 'data', { call: 'GRE' }), e('br', 'pse2', 'GRE', 'Backup tunnel, keepalive only', 'ctl', { call: 'backup' }), e('pse', 'saas', 'TLS', 'Direct to SaaS', 'data')]),
    ], [n('br', 'branch', 'Branch', '200 users', 0, 2), n('hq', 'vpn', 'HQ Stack', 'MPLS + proxy', 2, 0), n('pse', 'pse', 'Primary Edge', 'Nearest DC', 2, 2), n('pse2', 'pse', 'Backup Edge', 'Second DC', 2, 4), n('saas', 'saas', 'SaaS', 'Internet', 4, 2)]),
    mode('b', 'ROAMING: ZCC + Z-TUNNEL 2.0', 'A sales person moves between office, home and hotel.', [
      s('SAME LAPTOP, NEW NETWORK', 'The client notices and adapts.', 'In the office the branch tunnel covers the laptop. At the hotel the trusted network test fails, so the client builds its own tunnel.', [1, 2], [['OFFICE', 'No client tunnel'], ['HOTEL', 'Z-Tunnel 2.0'], ['CHECK', 'Trusted network criteria']], [e('u', 'u', 'CHECK', 'Trusted network: no', 'ctl', { call: 'hotel Wi-Fi' }), e('u', 'pse', 'DTLS', 'Z-Tunnel 2.0 to the nearest edge', 'data')]),
      s('ONE POLICY EVERYWHERE', 'User policy travels with the user.', 'Internet goes through ZIA and private apps through ZPA, from the same client.', [4, 5], [['INTERNET', 'ZIA'], ['PRIVATE', 'ZPA'], ['TRAP TO AVOID', 'Captive portal blocks the tunnel until login']], [e('pse', 'saas', 'TLS', 'SaaS', 'data'), e('u', 'pse', 'MTUN', 'SAP over ZPA', 'app'), e('pse', 'ac', 'MTUN', 'To the data center connector', 'app'), e('ac', 'srv', 'TLS', 'SAP', 'app')]),
    ]),
    mode('c', 'VPN REPLACEMENT', 'The concentrator drains to zero, group by group.', [
      s('WEEK 1: 100% ON VPN', 'Learn before you cut.', 'ZPA runs beside the VPN with a wildcard segment for the pilot. The logs show which apps are really used.', [2, 5], [['VPN SESSIONS', '1,200'], ['ZPA SESSIONS', '40'], ['OUTPUT', 'App list by group']], [e('u', 'vpn', 'IPSEC', '1,200 sessions', 'data', { call: '1,200' }), e('vpn', 'srv', 'TLS', 'All private apps', 'data')], { inset: { t: 'encap', title: 'SESSIONS BY PATH (COUNT, NOT BYTES)', rows: [{ label: 'Week 1', segs: [['VPN', 1200, 'over'], ['ZPA', 40, 'inner']] }] } }),
      s('WEEK 4: HALF MOVED', 'One department at a time.', 'Exact segments replace the wildcard. Each group moves in its own window and keeps the VPN as a fallback for a week.', [5], [['VPN SESSIONS', '560'], ['ZPA SESSIONS', '680'], ['FALLBACK', 'VPN stays for 7 days']], [e('u', 'pse', 'MTUN', '680 sessions', 'app', { call: '680' }), e('pse', 'ac', 'MTUN', 'Per-app access', 'app'), e('u', 'vpn', 'IPSEC', '560 sessions left', 'data')], { inset: { t: 'encap', title: 'SESSIONS BY PATH (COUNT, NOT BYTES)', rows: [{ label: 'Week 4', segs: [['VPN', 560, 'over'], ['ZPA', 680, 'inner']] }] } }),
      s('WEEK 8: SWITCH IT OFF', 'Zero sessions for two weeks, then remove.', 'Close the public listener and the inbound firewall rule. That is the security gain of the project.', [5], [['VPN SESSIONS', '0'], ['ZPA SESSIONS', '1,240'], ['REMOVE', 'Listener + inbound rule']], [e('vpn', 'vpn', 'STATE', '0 sessions, listener closed', 'ctl', { call: '0 sessions' }), e('ac', 'srv', 'TLS', 'All private apps through ZPA', 'app')], { inset: { t: 'encap', title: 'SESSIONS BY PATH (COUNT, NOT BYTES)', rows: [{ label: 'Week 8', segs: [['ZPA', 1240, 'inner']] }] } }),
    ]),
    mode('d', 'M&A: NEW ORGANISATION', 'Two companies, overlapping address ranges and two identity providers, and day-one access is needed.', [
      s('ADD THE SECOND IDP', 'Trust their directory, not their network.', 'ZPA can use more than one IdP. Users of the new company sign in with their own accounts. No network merge and no NAT plan is needed.', [3], [['IDP 1', 'Parent company'], ['IDP 2', 'Acquired company'], ['OVERLAPPING IPS', 'Not a problem: apps go by name']], [e('u2', 'idp2', 'SAML', 'Sign-in with their own account', 'ctl', { call: 'second IdP' }), e('idp2', 'se', 'SAML', 'Assertion accepted for the tenant', 'ctl')]),
      s('CONNECT APPS, NOT NETWORKS', 'A connector in each estate.', 'Place App Connectors in the acquired data center. Give each side exactly the apps it needs on day one.', [5], [['DAY 1', 'Email, HR, timesheets'], ['LATER', 'Merge directories'], ['TRAP TO AVOID', 'Any-any rules "for now"']], [e('u2', 'se', 'MTUN', 'New users request the HR app', 'app'), e('se', 'ac1', 'MTUN', 'To the parent connector', 'app'), e('u1', 'se', 'MTUN', 'Parent users request the ERP', 'app'), e('se', 'ac2', 'MTUN', 'To the acquired connector', 'app')]),
    ], [n('u1', 'laptop', 'Parent User', 'IdP 1', 0, 1), n('u2', 'laptop', 'New User', 'IdP 2', 0, 3), n('idp2', 'idp', 'Second IdP', 'Acquired org', 1, 4), n('se', 'pse', 'ZPA', 'One tenant', 2, 2), n('ac1', 'appconn', 'Parent Connector', '10.0.0.0/8', 4, 1), n('ac2', 'appconn', 'New Connector', '10.0.0.0/8 too', 4, 3)]),
    mode('e', 'HYBRID WITH ON-PREM PROXY', 'ZIA and ZPA run beside a proxy that cannot retire yet.', [
      s('SPLIT BY DESTINATION', 'The PAC decides who goes where.', 'A few partner sites accept only the old egress address, so they stay on the on-prem proxy. Everything else goes to ZIA.', [2], [['OLD PROXY', 'Partner sites only'], ['ZIA', 'All other internet'], ['CONTROL', 'PAC or forwarding rules']], [e('u', 'px', 'HTTP', 'partner.example only', 'bad', { call: 'exception', plain: 'CONNECT partner.example:443 HTTP/1.1\r\n\r\n' }), e('u', 'pse', 'DTLS', 'Everything else', 'data')]),
      s('OR CHAIN THE PROXY', 'The old proxy hands traffic to ZIA.', 'Proxy chaining keeps existing rules while ZIA takes over inspection. Send the client address in XFF so logs still show who it was.', [2, 4], [['METHOD', 'Proxy chaining'], ['NEEDS', 'XFF enabled on the location'], ['END DATE', 'Set one now']], [e('px', 'pse', 'HTTP', 'CONNECT with X-Forwarded-For', 'data', { call: 'XFF', plain: 'CONNECT www.example.com:443 HTTP/1.1\r\nX-Forwarded-For: 10.20.4.31\r\n\r\n' }), e('pse', 'saas', 'TLS', 'Inspected by ZIA', 'data')]),
      s('PRIVATE APPS UNCHANGED', 'ZPA does not care about the proxy.', 'Private names go to ZPA and must be DIRECT in the PAC, otherwise they are sent to the proxy and fail.', [5], [['PAC ENTRY', '.corp.example DIRECT'], ['PATH', 'ZPA microtunnel'], ['TRAP TO AVOID', 'Private names sent to the proxy']], [e('u', 'pse', 'MTUN', 'sap.corp.example', 'app'), e('pse', 'ac', 'MTUN', 'To the data center', 'app')]),
    ], [n('u', 'laptop', 'User', 'ZCC + PAC', 0, 2, 'green'), n('px', 'box', 'On-Prem Proxy', 'Fixed egress IP', 1, 3), n('pse', 'pse', 'Exchange', 'ZIA + ZPA', 2, 2), n('ac', 'appconn', 'App Connector', 'Data center', 3, 1), n('saas', 'saas', 'Internet', 'www.example.com', 4, 2)]),
  ],
}
export default mod
