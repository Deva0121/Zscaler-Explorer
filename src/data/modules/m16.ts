import type { ModuleDefinition } from '../../types/explorer'
import { e, fault, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M16', short: 'BRANCH CONNECTOR', title: 'Branch Connector: Basics, Deploy Methods, Install', cat: 'EDGES', planes: [2, 3, 4, 5],
  overview: 'A small VM or appliance that steers a whole site into ZIA and ZPA. Use it when the site has devices without a client and no router you want to turn into a GRE project.',
  spec: [
    ['KEY COMPONENTS', 'Branch Connector, provisioning template, location, HA pair'],
    ['TRAFFIC PATH', 'LAN devices → Branch Connector → ZIA or ZPA'],
    ['ADMIN LOCATION', 'Cloud & Branch Connector portal: provisioning, traffic forwarding'],
    ['KEY PROOF / LOG', 'Location name in Web Insights, forwarding rule hit'],
    ['CERT EXAM', 'ZDTE'],
  ],
  topics: ['Small-site forwarding without a full GRE router project', 'Branch Connector vs GRE/IPSec vs ZCC-only roaming', 'Form factors: VMware / Hyper-V / KVM, hardware appliance, cloud image where licensed', 'Deploy: provision → image → bootstrap key → WAN + LAN + management', 'Install: IP, default route, DNS, NTP, enroll, location, health', 'HA / dual WAN, and what "green" does not prove'],
  nodes: [
    n('u', 'laptop', 'LAN Devices', 'PCs, printers, IoT', 0, 2), n('dhcp', 'server', 'DHCP + DNS', 'Site services', 1, 3), n('bc', 'branchconn', 'Branch Connector', 'LAN 10.20.4.2', 2, 2), n('rt', 'router', 'ISP Router', '10.20.4.1', 1, 1),
    n('adm', 'ca', 'Admin Portal', 'Provisioning', 3, 1), n('pse', 'pse', 'ZIA / ZPA Edge', 'Nearest DC', 4, 2), n('ac', 'appconn', 'App Connector', 'In the data center', 5, 1), n('saas', 'saas', 'Internet', 'SaaS', 5, 3),
  ],
  steps: [
    s('PICK THE RIGHT TOOL', 'One question: what does the site already have?', 'A site with a good router can use GRE or IPSec. Only roaming laptops need ZCC. A small site with mixed devices and a basic ISP box suits a Branch Connector.', [2],
      [['GRE / IPSEC', 'Capable router, many users'], ['ZCC', 'Roaming laptops'], ['BRANCH CONNECTOR', 'Mixed devices, no good GRE path']], [e('u', 'rt', 'TLS', 'Today: straight to the ISP router', 'data', { call: 'before' })]),
    s('PROVISION IN ADMIN', 'The cloud side is built first.', 'Create a provisioning template with location, group and forwarding. The portal gives a provisioning URL, and an API key is used for the bootstrap.', [3],
      [['OUTPUT', 'Provisioning URL + API key'], ['SETS', 'Location, group, interfaces'], ['TRAP TO AVOID', 'Reusing one template for two sites']], [e('adm', 'adm', 'CONFIG', 'Template CHI-Small created', 'ctl', { call: 'template' })]),
    s('DEPLOY THE IMAGE', 'VM, appliance or cloud image.', 'Download the image for VMware, Hyper-V or KVM, or use the hardware appliance. Attach WAN, LAN and management interfaces and pass the bootstrap data.', [2],
      [['FORM FACTORS', 'VMware, Hyper-V, KVM, appliance'], ['INTERFACES', 'WAN + LAN + management'], ['CHECK', 'Image and release on the support page']], [e('adm', 'bc', 'CFG', 'Image + bootstrap data', 'ctl', { call: 'bootstrap' })]),
    s('INSTALL CHECKLIST', 'IP, default route, DNS, NTP. Then enrol.', 'Give it an address and a default route to the ISP router. Confirm DNS and NTP before enrolment, because both break TLS when they are wrong.', [2, 3],
      [['IP / ROUTE', '10.20.4.2, via 10.20.4.1'], ['DNS + NTP', 'Both answer'], ['THEN', 'Enrol, location, health']], [e('bc', 'dhcp', 'DNS', 'Resolve the provisioning host', 'ctl', { plain: 'connector.example' }), e('bc', 'dhcp', 'NTP', 'Time sync', 'ctl'), e('bc', 'adm', 'ENROLL', 'Registered in location CHI-Small', 'ctl', { call: 'enrolled' })]),
    s('MOVE THE DEFAULT GATEWAY', 'This is the step that makes it real.', 'LAN devices must use the Branch Connector as their gateway. Change DHCP option 3, renew one lease and test that device first.', [2],
      [['DHCP OPTION 3', '10.20.4.2'], ['TEST', 'One device, then the subnet'], ['TRAP TO AVOID', 'Static gateways on printers']], [e('dhcp', 'u', 'CFG', 'Gateway 10.20.4.2', 'ctl', { call: 'option 3' }), e('u', 'bc', 'TLS', 'All traffic to the connector', 'data')]),
    s('FORWARD AND PROVE', 'Green means enrolled. Logs mean working.', 'Rules send internet traffic to ZIA and private names to ZPA. A green status does not prove that users are steered. Add a second connector and a second WAN where downtime matters.', [4, 5],
      [['PROOF', 'Location CHI-Small in Insights'], ['GREEN PROVES', 'Control connection only'], ['HA', 'Two connectors, dual WAN']], [e('bc', 'pse', 'DTLS', 'Internet and private traffic', 'data', { call: 'steered' }), e('pse', 'saas', 'TLS', 'ZIA policy applied', 'data'), e('pse', 'ac', 'MTUN', 'Private app', 'app')]),
  ],
  variants: [
    fault('a', 'A: INTERNET WORKS, NO ZIA POLICY', 'Branch Connector is enrolled and green. Users browse freely and blocked sites open.', [
      s('SYMPTOM: NOTHING IS BLOCKED', 'No entries for this location.', 'Internet works, so nobody complains. Web Insights has no traffic for CHI-Small.', [2, 7], [['STATUS', 'Green'], ['INSIGHTS', 'No entries'], ['DO NOT', 'Edit URL rules']], [e('u', 'rt', 'TLS', 'Straight to the ISP router', 'bad', { call: 'not steered' }), e('rt', 'saas', 'TLS', 'Out to the internet, no policy', 'bad')]),
      s('ROOT CAUSE: WRONG GATEWAY', 'Check the gateway, the DHCP option, the bypass list.', 'A client shows 10.20.4.1 as its gateway. DHCP option 3 was never changed.', [2], [['DEFAULT GATEWAY', '10.20.4.1: wrong'], ['DHCP OPTION 3', 'Still the ISP router'], ['BYPASS LIST', 'Empty, fine']], [e('u', 'u', 'CHECK', 'Gateway is 10.20.4.1', 'bad', { call: 'wrong gateway', raw: 'C:\\> ipconfig\n  IPv4 Address. . . : 10.20.4.31\n  Default Gateway . : 10.20.4.1   <- ISP router\n  DHCP Server . . . : 10.20.4.5' })]),
      s('FIX AND PROOF', 'One lease, one log line.', 'Set option 3 to the connector, renew one client and find that client in Insights.', [2, 4], [['FIX', 'Option 3 = 10.20.4.2'], ['PROOF', 'CHI-Small in Web Insights'], ['ALSO', 'Static devices']], [e('dhcp', 'u', 'CFG', 'Gateway 10.20.4.2', 'ctl'), e('u', 'bc', 'TLS', 'Steered to the connector', 'data'), e('bc', 'pse', 'DTLS', 'ZIA policy applies', 'data', { call: 'policy' })]),
    ]),
    fault('b', 'B: CONNECTOR UP, ZPA APPS DEAD', 'Internet through the Branch Connector is fine. Private apps fail.', [
      s('SYMPTOM: PRIVATE APPS FAIL', 'Two connectors, two jobs.', 'The Branch Connector carries users in. The App Connector carries ZPA out to the app. The first is healthy, so look at the second.', [5], [['BRANCH CONNECTOR', 'Up'], ['INTERNET', 'Works'], ['DO NOT', 'Say "ZPA is down"']], [e('bc', 'pse', 'DTLS', 'Request for sap.corp.example', 'app'), e('pse', 'ac', 'MTUN', 'No healthy App Connector', 'bad', { drop: true, call: 'wrong connector?' })]),
      s('SEPARATE THE TWO PATHS', 'Test the same app from a laptop with ZCC.', 'If ZCC users also fail, the App Connector side is at fault. If only the branch fails, check the ZPA forwarding rule and DNS on the Branch Connector.', [2, 5], [['ZCC USER', 'Also fails'], ['SO', 'App Connector path'], ['IF ONLY BRANCH', 'Forwarding rule or DNS']], [e('pse', 'pse', 'CHECK', 'App Connector group: 0 of 2 connected', 'bad', { call: '0 of 2' })]),
      s('FIX AND PROOF', 'Restore the App Connectors.', 'The data center blocked outbound 443 for the App Connectors. Once it is open they reconnect and both kinds of users work.', [5], [['FIX', 'Outbound 443 for App Connectors'], ['PROOF', '2 of 2, session open'], ['BRANCH CHANGE', 'None needed']], [e('ac', 'pse', 'MTUN', 'Outbound connection restored', 'app', { call: '2 of 2' }), e('bc', 'pse', 'DTLS', 'Branch user opens SAP', 'app')]),
    ]),
  ],
}
export default mod
