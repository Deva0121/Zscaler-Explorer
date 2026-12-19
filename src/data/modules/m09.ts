import type { ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M9', short: 'ZPA ARCHITECTURE', title: 'ZPA Architecture Deep Dive', cat: 'CORE', planes: [1, 3, 5],
  overview: 'ZPA joins two outbound connections. The client dials the cloud and the App Connector dials the cloud. The broker stitches them together for one application, so the data center needs zero inbound ports.',
  spec: [
    ['KEY COMPONENTS', 'Client Connector, ZPA Service Edge, App Connector, ZPA CA'],
    ['TRAFFIC PATH', 'Client → ZPA Service Edge ← App Connector → app'],
    ['ADMIN LOCATION', 'ZPA portal: App Connectors, Applications, Policy'],
    ['KEY PROOF / LOG', 'ZPA Diagnostics: user, segment, connector, error code'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['App Connector, Service Edge, Client Connector, ZPA Cloud', 'Tunnel flow: Z-App → ZPA Cloud → Connector → app', 'Why ZPA replaces VPN', 'Microtunnels and double encryption'],
  nodes: [
    n('u', 'laptop', 'Client', 'ZCC enrolled', 0, 2, 'green'), n('ca', 'ca', 'ZPA CA', 'Policy', 2, 0), n('se', 'pse', 'ZPA Service Edge', 'Broker', 2, 2),
    n('ac', 'appconn', 'App Connector', 'Outbound 443 only', 4, 2), n('srv', 'server', 'SAP', 'sap.corp.example', 5, 1), n('dns', 'server', 'Internal DNS', 'Connector LAN', 5, 3),
  ],
  steps: [
    s('THE CONNECTOR DIALS OUT', 'The firewall sees only outbound 443.', 'After enrolment the App Connector opens TLS connections to ZPA and keeps them up. There is no listener for an attacker to scan.', [5],
      [['INBOUND PORTS', '0'], ['OUTBOUND', 'TCP 443'], ['TRAP TO AVOID', 'Opening an inbound rule "for ZPA"']], [e('ac', 'ca', 'ENROLL', 'Registers with its certificate', 'ctl', { call: 'enrolled' }), e('ac', 'se', 'MTUN', 'Outbound control and data channels', 'app', { call: 'outbound only' })]),
    s('THE CLIENT DIALS OUT TOO', 'A Z-Tunnel to the nearest broker.', 'Client Connector signs in, presents posture and opens its own outbound tunnel. It receives the list of application names it may ask for.', [1, 5],
      [['VERDICT', 'Tunnel up'], ['KNOWS', 'App names, not subnets'], ['TRAP TO AVOID', 'Green icon is not proof of an app path']], [e('u', 'se', 'MTUN', 'Outbound tunnel to the broker', 'app', { call: 'outbound only' }), e('se', 'u', 'CFG', 'Application names for this user', 'ctl')]),
    s('A SYNTHETIC ADDRESS', 'The real server IP never reaches the laptop.', 'The user opens sap.corp.example. The client answers the lookup itself with an address from 100.64.0.0/16 and captures the traffic.', [1],
      [['RETURNED', '100.64.1.5'], ['REAL IP', 'Known only to the connector side'], ['QUICK TEST', 'nslookup returns 100.64.x.x']], [e('u', 'u', 'CHECK', 'sap.corp.example → 100.64.1.5', 'app', { call: '100.64.1.5', f: [['query', 'sap.corp.example', 'Name the user typed.'], ['answer', '100.64.1.5', 'Synthetic. Proves ZCC took the request.'], ['segment', 'SAP-Prod', 'Application segment that matched.']] })]),
    s('POLICY, THEN DISPATCH', 'Default is deny. The best connector is chosen.', 'The broker checks the access policy and picks a healthy connector that can reach the app. That connector resolves the name on its own LAN.', [3, 5],
      [['RULE', 'Allow SAP-Users to SAP-Prod'], ['CHOSEN', 'Nearest healthy connector'], ['DNS', 'Resolved from the connector LAN']], [e('se', 'ca', 'CFG', 'Access policy: allow', 'ctl'), e('se', 'ac', 'MTUN', 'Microtunnel request for SAP-Prod:443', 'app', { call: 'microtunnel' }), e('ac', 'dns', 'DNS', 'Resolves sap.corp.example', 'app', { plain: 'sap.corp.example' })]),
    s('STITCHED END TO END', 'One microtunnel for one app session.', 'The connector opens the session to SAP and the broker joins both legs. With double encryption on, an inner TLS session runs from client to connector, so the broker carries data it cannot read.', [5],
      [['OUTER TLS', 'Each leg to the Service Edge'], ['INNER TLS', 'Client ↔ App Connector'], ['SETTING', 'Optional, per app segment']], [e('ac', 'srv', 'TLS', 'Connector opens SAP', 'app'), e('u', 'se', 'MTUN', 'Inner TLS inside outer TLS', 'app', { call: 'double encryption' }), e('se', 'ac', 'MTUN', 'Inner payload stays opaque to the broker', 'app', { call: 'opaque' })],
      { inset: { t: 'encap', title: 'DOUBLE ENCRYPTION', rows: [{ label: 'What the Service Edge carries', segs: [['IP', 20, 'head'], ['TCP', 20, 'head'], ['Outer TLS (leg)', 5, 'tunnel'], ['Inner TLS (end to end)', 5, 'inner'], ['SAP session, opaque to the broker', 900, 'cipher']] }] } }),
  ],
  variantTab: 'COMPARE', baseName: 'ZPA',
  variants: [
    mode('a', 'LEGACY VPN', 'The same user and the same app, the old way.', [
      s('A DOOR FACING THE INTERNET', 'The concentrator must listen.', 'Anyone can find and probe the VPN address. Every unpatched flaw in it is reachable.', [2], [['INBOUND PORTS', 'Open to the world'], ['EXPOSURE', 'Scannable'], ['ZPA', 'No listener']], [e('atk', 'vpn', 'TCP', 'Scan of the public VPN address', 'bad', { call: 'exposed' }), e('u', 'vpn', 'IPSEC', 'User tunnel', 'data')]),
      s('THEN THE WHOLE SUBNET', 'A route, not an app.', 'The laptop is now on the network. Malware on it can reach neighbours of the app.', [2], [['ACCESS', 'Subnet'], ['RISK', 'Lateral movement'], ['ZPA', 'One segment, one port']], [e('vpn', 'srv', 'TCP', 'SAP reachable', 'data'), e('vpn', 'db', 'TCP', 'HR database reachable too', 'bad', { call: 'lateral' })]),
    ], [n('u', 'laptop', 'Client', 'VPN client', 0, 2), n('atk', 'laptop', 'Scanner', 'Anyone', 1, 1, 'red'), n('vpn', 'vpn', 'VPN Gateway', 'Public listener', 2, 2), n('srv', 'server', 'SAP', 'sap.corp.example', 3, 1), n('db', 'server', 'HR Database', 'Same network', 3, 3)]),
  ],
}
export default mod
