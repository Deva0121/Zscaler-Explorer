import type { ModuleDefinition } from '../../types/explorer'
import { e, hops, mode, n, s } from '../dsl'

const nodes = [
  n('u', 'laptop', 'User', 'Laptop + ZCC', 0, 2, 'green'),
  n('ca', 'ca', 'Central Authority', 'Policy + identity', 1, 1),
  n('zdx', 'zdx', 'ZDX', 'Hop probes', 1, 3),
  n('pse', 'pse', 'Service Edge', 'Nearest DC', 2, 2),
  n('nano', 'nanolog', 'Nanolog', 'Log cluster', 3, 3),
  n('ac', 'appconn', 'App Connector', 'Dials out', 3, 1),
  n('saas', 'saas', 'SaaS / Internet', 'outlook.office.com', 4, 2),
  n('srv', 'server', 'Private App', 'sap.corp.example', 4, 0),
]

const mod: ModuleDefinition = {
  id: 'M1', short: 'FOUNDATION', title: 'Zscaler Foundation & Zero Trust Concepts', cat: 'CORE', planes: [1, 2, 3, 4, 5, 6, 7],
  overview: 'Zero Trust connects a user to one application after checking identity, device and policy. It never puts the user on a network. Zscaler runs this as a cloud exchange: ZIA for internet and SaaS, ZPA for private apps, ZDX for measuring the experience.',
  spec: [
    ['KEY COMPONENTS', 'Central Authority, Public Service Edge, Nanolog'],
    ['TRAFFIC PATH', 'User → nearest Service Edge → SaaS, or → App Connector → private app'],
    ['ADMIN LOCATION', 'ZIA, ZPA and ZDX admin portals, or the unified Experience Center'],
    ['KEY PROOF / LOG', 'Web Insights (ZIA), Diagnostics (ZPA), hop chart (ZDX)'],
    ['CERT EXAM', 'ZDTA'],
  ],
  topics: ['What Zero Trust Architecture (ZTA) is', 'SASE vs SSE, and where Zscaler fits', 'Zero Trust Exchange (ZTE) overview', 'ZIA vs ZPA vs ZDX with use cases', 'Public Service Edge, Central Authority, Nanolog', 'Tenant types, data centers, latency basics'],
  nodes,
  steps: [
    s('VERIFY FIRST, CONNECT SECOND', 'Identity and context come before any path.',
      'The client signs in and the Central Authority learns who the user is, which groups they belong to and the state of the device. Location on a network earns no trust by itself.', [1, 3],
      [['VERDICT', 'Identity known, policy fetched'], ['NEXT HOP', 'Nearest Service Edge'], ['TRAP TO AVOID', 'Calling Zero Trust "a better VPN"']],
      [e('u', 'ca', 'SAML', 'Sign-in: user, groups, device posture', 'ctl', { call: 'who + device', f: [['user', 'a.rao@corp.example', 'Login name every later log is keyed on.'], ['groups', 'Finance, All-Staff', 'Groups drive policy in all three products.'], ['posture', 'Disk encrypted, EDR running', 'Device facts checked together with identity.']] }),
        e('ca', 'pse', 'CFG', 'User and tenant policy made available to the edge', 'ctl', { call: 'policy' })]),
    s('ZIA: INTERNET AND SAAS', 'An inline proxy inspects traffic to things you do not own.',
      'Traffic for public destinations goes to the nearest Public Service Edge, where firewall, web, threat and data policies are applied. The edge then opens its own connection to the destination.', [2, 4],
      [['VERDICT', 'Inspected and allowed'], ['NEXT HOP', 'SaaS over a second TCP session'], ['USE CASE', 'Web, Microsoft 365, unsanctioned apps']],
      [e('u', 'pse', 'DTLS', 'outlook.office.com to the nearest edge', 'data', { call: 'Z-Tunnel 2.0' }), e('pse', 'saas', 'TLS', 'New session opened by the edge', 'data', { call: 'inspected' })]),
    s('ZPA: PRIVATE APPS', 'The app dials out, so nothing listens for inbound traffic.',
      'For a private app, the App Connector next to the app keeps an outbound connection to the exchange. The broker joins the user side to the connector side for that one app only.', [5],
      [['VERDICT', 'One user to one app segment'], ['NEXT HOP', 'App Connector'], ['USE CASE', 'SAP, internal web, RDP, SSH']],
      [e('u', 'pse', 'MTUN', 'Request for sap.corp.example:443', 'app', { call: 'one app' }), e('ac', 'pse', 'MTUN', 'Connector side was dialled outbound', 'app', { call: 'outbound only' }), e('ac', 'srv', 'TLS', 'Connector opens the session to the app', 'app')]),
    s('ZDX: WHERE IT IS SLOW', 'Probes split one complaint into named hops.',
      'ZDX runs web probes and path probes from the client. They show whether the delay is on the device, the Wi-Fi, the ISP, the Zscaler hop or the application.', [6],
      [['VERDICT', 'Score and hop timings'], ['READ', 'The hop with the largest share'], ['USE CASE', '"Teams is slow"']],
      [e('zdx', 'u', 'PROBE', 'Path trace by hop', 'tel', { rtt: '94 ms', call: 'hop ms' })],
      { inset: { t: 'hops', title: 'ZDX HOP LATENCY', rows: [hops('outlook.office.com', [6, 18, 34, 14, 22])] } }),
    s('LOGS STAY SEPARATE', 'Data plane, control plane and logging plane scale apart.',
      'Edges send compressed logs to Nanolog and do not keep them locally. SSE is the security half (SWG, CASB, ZTNA, firewall). SASE adds SD-WAN on top. Zscaler is best known for the SSE half and also sells branch connectivity.', [7],
      [['VERDICT', 'Transaction recorded'], ['SASE VS SSE', 'SASE = SSE + WAN edge'], ['LATENCY', 'Choose the edge near the user, not near HQ']],
      [e('pse', 'nano', 'LOG', 'Compressed transaction logs', 'tel', { call: 'logs' })]),
  ],
  variantTab: 'LANES', baseName: 'ALL LANES',
  variants: [
    mode('a', 'LEGACY VPN HAIRPIN', 'The castle-and-moat design for contrast. Every session, SaaS included, travels through headquarters first.', [
      s('JOIN THE NETWORK', 'The VPN gives an IP address, not an app.', 'The user connects to a concentrator that must listen on a public address. After login the laptop is routed onto the internal network.', [1, 2],
        [['VERDICT', 'On the network'], ['EXPOSED', 'Public VPN listener'], ['TRAP TO AVOID', 'Network access is not app access']], [e('u', 'vpn', 'IPSEC', 'Tunnel to the public VPN address', 'bad', { call: 'inbound listener' })]),
      s('LATERAL REACH', 'One stolen laptop can see many servers.', 'With a routed address the user can probe anything the firewall rules permit. This is the risk that app-level access removes.', [2],
        [['VERDICT', 'Wide reach'], ['RISK', 'Lateral movement'], ['FIX', 'Per-app access in ZPA']], [e('vpn', 'srv', 'TCP', 'SAP reachable', 'data'), e('vpn', 'db', 'TCP', 'Database also reachable', 'bad', { call: 'not intended' })]),
      s('SAAS TAKES THE LONG WAY', 'Cloud traffic makes a detour through HQ.', 'Microsoft 365 traffic goes to headquarters, through the proxy stack and back out to the internet. Distance is added twice.', [2],
        [['VERDICT', 'Hairpin'], ['COST', 'Extra latency and HQ bandwidth'], ['FIX', 'Direct to the nearest edge']], [e('vpn', 'saas', 'TLS', 'Back out to the internet from HQ', 'bad', { rtt: '186 ms', call: 'hairpin' })]),
    ], [n('u', 'laptop', 'User', 'VPN client', 0, 2, 'yellow'), n('vpn', 'vpn', 'VPN + Firewall', 'HQ data center', 2, 2), n('srv', 'server', 'SAP', 'Internal', 3, 1), n('db', 'server', 'Database', 'Internal', 3, 3), n('saas', 'saas', 'SaaS', 'outlook.office.com', 4, 2)]),
    mode('b', 'ZIA LANE', 'Internet and SaaS only.', [
      s('LOCAL BREAKOUT', 'The shortest way in is the nearest edge.', 'The client picks a nearby data center. Traffic no longer visits headquarters.', [1, 2], [['PRODUCT', 'ZIA'], ['NEXT HOP', 'Public Service Edge'], ['PROOF', 'Data center name in the log']], [e('u', 'pse', 'DTLS', 'All internet traffic to the nearest edge', 'data')]),
      s('INSPECT AND FORWARD', 'Two sessions, one policy decision.', 'The edge ends the client session, applies policy and opens a new session to the SaaS.', [4], [['PRODUCT', 'ZIA'], ['VERDICT', 'Allowed'], ['PROOF', 'Web Insights']], [e('pse', 'saas', 'TLS', 'Allowed by rule O365_Allow', 'data')]),
      s('RECORD IT', 'One transaction, one log.', 'The decision lands in Nanolog with user, rule, location and action.', [7], [['PRODUCT', 'ZIA'], ['WHERE', 'Nanolog'], ['FIELD', 'Rule name']], [e('pse', 'nano', 'LOG', 'action=Allowed rule=O365_Allow', 'tel')]),
    ]),
    mode('c', 'ZPA LANE', 'Private apps only.', [
      s('ASK FOR ONE APP', 'A name and a port, not a subnet.', 'The client intercepts a private name and asks the broker for that app segment.', [1, 5], [['PRODUCT', 'ZPA'], ['NEXT HOP', 'ZPA Service Edge'], ['PROOF', 'Diagnostics']], [e('u', 'pse', 'MTUN', 'sap.corp.example:443', 'app')]),
      s('STITCH TWO OUTBOUND LEGS', 'Both sides called in.', 'The broker joins the user leg and the connector leg. No inbound firewall rule is needed at the data center.', [5], [['PRODUCT', 'ZPA'], ['INBOUND PORTS', 'None'], ['PROOF', 'Connector name in the log']], [e('ac', 'pse', 'MTUN', 'Outbound leg from the connector', 'app'), e('ac', 'srv', 'TLS', 'Last leg to SAP', 'app')]),
    ]),
    mode('d', 'ZDX LANE', 'Measurement only. ZDX never blocks traffic.', [
      s('PROBE THE SAME PATH', 'Measure what the user feels.', 'Probes run from the client on a schedule, so there is a history to compare with before anyone opens a ticket.', [1, 6], [['PRODUCT', 'ZDX'], ['BLOCKS TRAFFIC', 'Never'], ['PROOF', 'Score over time']], [e('u', 'zdx', 'PROBE', 'Scheduled web and path probes', 'tel', { rtt: '94 ms' })], { inset: { t: 'hops', title: 'ZDX HOP LATENCY', rows: [hops('Today', [6, 18, 34, 14, 22])] } }),
      s('NAME THE HOP', 'Say the hop, not the feeling.', 'A result such as "ISP adds 180 ms" sends the ticket to the right team in one message.', [6], [['PRODUCT', 'ZDX'], ['VERDICT', 'ISP'], ['OWNER', 'Last-mile provider']], [e('zdx', 'zdx', 'CHECK', 'Largest share: ISP, 180 ms', 'tel')], { inset: { t: 'hops', title: 'ZDX HOP LATENCY', rows: [hops('Slow morning', [6, 18, 180, 14, 22], 2)] } }),
    ]),
  ],
}
export default mod
