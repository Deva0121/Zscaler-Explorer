import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, fault, n, s } from '../dsl'

const chain = (st: [GateState, string?][], title = 'OBJECT CHAIN, ALL LINKS MUST BE PRESENT'): Inset => ({ t: 'gates', title, items: ['IdP group', 'Segment Group', 'App Segment', 'Server Group', 'Connector Group', 'App Connector'].map((g, i) => [g, ...(st[i] ?? ['next', 'missing'])] as [string, GateState, string?]) })
const H: [GateState, string] = ['pass', 'linked']

const mod: ModuleDefinition = {
  id: 'M10', short: 'ZPA CONFIGURATION', title: 'ZPA Configuration Walkthrough', cat: 'POLICY', planes: [3, 5],
  overview: 'ZPA configuration is a chain of objects. An access rule points at a segment group, which holds application segments, which point at a server group, which points at a connector group. One missing link means "app unreachable".',
  spec: [
    ['KEY COMPONENTS', 'Segment Group, App Segment, Server Group, Connector Group'],
    ['TRAFFIC PATH', 'IdP group → segment → server group → connector'],
    ['ADMIN LOCATION', 'ZPA: Configuration & Control > Applications, App Connectors, IdP'],
    ['KEY PROOF / LOG', 'App segment health, connector status, Diagnostics'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['App Connector deployment', 'App Connector Groups', 'Server Groups', 'Application Segments: TCP / UDP, wildcard, AppProtection', 'Segment Groups', 'IdP integration for ZPA'],
  nodes: [
    n('idp', 'idp', 'IdP Group', 'SAP-Users', 0, 2), n('sg', 'object', 'Segment Group', 'Finance Apps', 1, 1), n('seg', 'object', 'App Segment', 'SAP-Prod :443', 2, 2),
    n('srvg', 'object', 'Server Group', 'DC1-Servers', 3, 1), n('cg', 'object', 'Connector Group', 'DC1-Connectors', 4, 2), n('ac', 'appconn', 'App Connector', 'DC1-AC-01', 5, 1), n('srv', 'server', 'SAP', 'sap.corp.example', 5, 3),
  ],
  steps: [
    s('DEPLOY THE CONNECTOR', 'Start at the far end, next to the app.', 'Create a provisioning key, deploy the VM image or package, and let it enrol. Deploy at least two, so upgrades do not cause an outage.', [5],
      [['KEY', 'Provisioning key, tied to a group'], ['MINIMUM', 'Two per group'], ['TRAP TO AVOID', 'Cloning an enrolled connector']], [e('ac', 'cg', 'ENROLL', 'Enrols with the provisioning key', 'ctl', { call: 'provisioning key' })], { inset: chain([['next'], ['next'], ['next'], ['next'], ['next'], ['hit', 'enrolled']]) }),
    s('GROUP CONNECTORS BY SITE', 'A group means "can reach the same things".', 'A connector group describes one location, with its coordinates and upgrade window. All members must reach the same apps and DNS.', [5],
      [['GROUP BY', 'Location'], ['SETS', 'Coordinates, upgrade window'], ['TRAP TO AVOID', 'One member without a route to the app']], [e('cg', 'cg', 'CONFIG', 'DC1-Connectors: 2 of 2 healthy', 'ctl', { call: '2 / 2' })], { inset: chain([['next'], ['next'], ['next'], ['next'], ['hit', '2 of 2'], H]) }),
    s('LINK THE SERVER GROUP', 'Says which connectors serve which servers.', 'The server group joins segments to connector groups. With dynamic discovery on, connectors find the servers by DNS and you do not list each one.', [5],
      [['LINKS', 'Segment ↔ connector group'], ['DISCOVERY', 'Dynamic, by DNS'], ['TRAP TO AVOID', 'Server group pointing at the wrong site']], [e('srvg', 'cg', 'CONFIG', 'DC1-Servers uses DC1-Connectors', 'ctl')], { inset: chain([['next'], ['next'], ['next'], ['hit', 'DC1'], H, H]) }),
    s('DEFINE THE APP SEGMENT', 'Name plus port. Both must match.', 'A segment lists FQDNs or a wildcard and the TCP and UDP ports. Wildcards such as *.corp.example are good for discovery, then replaced with exact names. AppProtection adds inline checks for web apps.', [5],
      [['FQDN', 'sap.corp.example'], ['PORTS', 'TCP 443, TCP 3200'], ['MOST SPECIFIC', 'Wins over the wildcard']], [e('seg', 'srvg', 'CONFIG', 'sap.corp.example TCP 443, 3200', 'ctl', { call: 'FQDN + port', f: [['domain', 'sap.corp.example', 'Exact names win over wildcards.'], ['tcp_ports', '443, 3200', 'A port not listed here is not served.'], ['udp_ports', 'none', 'Needed for apps such as SIP or Kerberos.'], ['app_protection', 'On', 'Inline checks for web attacks.']] })], { inset: chain([['next'], ['next'], ['hit', ':443, :3200'], H, H, H]) }),
    s('SEGMENT GROUP AND ACCESS RULE', 'Now somebody is allowed to use it.', 'Put the segment in a group and allow an IdP group to reach it. Without a rule the default is to deny.', [3, 5],
      [['RULE', 'Allow SAP-Users → Finance Apps'], ['DEFAULT', 'Deny'], ['GROUPS COME FROM', 'SAML or SCIM']], [e('sg', 'seg', 'CONFIG', 'Finance Apps contains SAP-Prod', 'ctl'), e('idp', 'sg', 'POLICY', 'Allow SAP-Users', 'ctl', { call: 'allow' })], { inset: chain([['hit', 'SAP-Users'], ['hit', 'Finance'], H, H, H, H]) }),
    s('TEST THE WHOLE CHAIN', 'One user, one app, one log line.', 'Open the app as a member of the group. Diagnostics should name the user, the segment and the connector that served it.', [5, 7],
      [['VERDICT', 'Connected'], ['PROOF', 'Connector name in Diagnostics'], ['IF IT FAILS', 'Walk the chain left to right']], [e('cg', 'ac', 'CONFIG', 'Dispatch to DC1-AC-01', 'app'), e('ac', 'srv', 'TLS', 'SAP session opened', 'app', { call: 'connected' })], { inset: chain([H, H, H, H, H, H], 'OBJECT CHAIN, COMPLETE') }),
  ],
  variantTab: 'BREAK A LINK', baseName: 'COMPLETE CHAIN',
  variants: [
    fault('a', 'PORT MISSING', 'The web page of SAP opens, but the SAP desktop client cannot connect.', [
      s('SYMPTOM: ONE CLIENT FAILS', 'Same host, different port.', 'The browser uses 443. The desktop client uses 3200, and the segment lists only 443.', [5], [['WORKS', 'TCP 443'], ['FAILS', 'TCP 3200'], ['DO NOT', 'Reinstall ZCC']], [e('idp', 'sg', 'POLICY', 'User is allowed', 'ctl'), e('sg', 'seg', 'CONFIG', 'TCP 3200 is not in the segment', 'bad', { drop: true, call: 'no port 3200' })], { inset: chain([H, H, ['stop', 'port 3200'], ['next', 'not reached'], ['next', 'not reached'], ['next', 'not reached']]) }),
      s('FIX: ADD THE PORT', 'Change the segment, not the policy.', 'Add TCP 3200 to SAP-Prod and test with the same user.', [5], [['FIX', 'TCP 443, 3200'], ['PROOF', 'Diagnostics shows port 3200 open'], ['SCOPE', 'One segment']], [e('sg', 'seg', 'CONFIG', 'TCP 3200 added', 'ctl'), e('ac', 'srv', 'TCP', 'SAP client connected', 'app')], { inset: chain([H, H, ['hit', ':3200 added'], H, H, H]) }),
    ]),
    fault('b', 'WRONG CONNECTOR GROUP', 'The rule is right and the segment is right, but the server group points at a site with no route to SAP.', [
      s('SYMPTOM: TIMEOUT FOR EVERYONE', 'All users, one app.', 'Policy allows the session and a connector is chosen, but it cannot reach the server.', [5], [['SCOPE', 'All users'], ['POLICY', 'Allowed'], ['CLUE', 'Connector name is from DC2']], [e('seg', 'srvg', 'CONFIG', 'Segment uses DC1-Servers', 'ctl'), e('srvg', 'cg', 'CONFIG', 'Server group linked to DC2', 'bad', { drop: true, call: 'wrong site' })], { inset: chain([H, H, H, ['stop', 'DC2'], ['next', 'no route'], ['next', 'no route']]) }),
      s('FIX: RELINK THE SERVER GROUP', 'Point it at connectors that can reach the app.', 'Select DC1-Connectors in the server group. Confirm from the connector that the name resolves and the port opens.', [5], [['FIX', 'DC1-Connectors'], ['PROOF', 'DC1-AC-01 in Diagnostics'], ['ALSO TEST', 'DNS from the connector']], [e('srvg', 'cg', 'CONFIG', 'Linked to DC1-Connectors', 'ctl'), e('cg', 'ac', 'CONFIG', 'Dispatch to DC1-AC-01', 'app'), e('ac', 'srv', 'TLS', 'SAP reached', 'app')], { inset: chain([H, H, H, ['hit', 'DC1'], H, H]) }),
    ]),
  ],
}
export default mod
