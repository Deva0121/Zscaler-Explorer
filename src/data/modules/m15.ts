import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, fault, n, s } from '../dsl'

const proof = (st: [GateState, string][]): Inset => ({ t: 'gates', title: 'PROOF CHECKLIST', items: ['Enrollment', 'Health', 'Session count', 'Next hop'].map((g, i) => [g, ...(st[i] ?? ['next', 'check'])] as [string, GateState, string]) })

const mod: ModuleDefinition = {
  id: 'M15', short: 'ZPX / PRIVATE EDGE', title: 'ZPX, Private Service Edge: Basics + Troubleshooting', cat: 'EDGES', planes: [2, 3, 4, 5],
  overview: 'A customer-hosted Service Edge for ZIA or ZPA, used when the public edge is not allowed or not close enough. It enforces policy locally and still takes its orders from the Zscaler cloud. "ZPX" is this syllabus\'s shorthand; the admin portals say Private Service Edge.',
  spec: [
    ['KEY COMPONENTS', 'ZIA Private Service Edge, ZPA Private Service Edge, HA pair, VIP'],
    ['TRAFFIC PATH', 'User / GRE / ZCC → ZPX → internet or App Connector'],
    ['ADMIN LOCATION', 'ZPA: Private Service Edges. ZIA: Service Edges and location forwarding'],
    ['KEY PROOF / LOG', 'Enrollment, health, session count, next hop'],
    ['CERT EXAM', 'ZDTE'],
  ],
  topics: ['When ZPX/PSE vs public SE: sovereignty, latency, air-gap limits, partner DC', 'ZIA vs ZPA Private Service Edge: different job, same family', 'Sizing, HA pair, management plane, certs, NTP, DNS', 'Traffic path: user / GRE / ZCC → ZPX → internet or App Connector'],
  nodes: [
    n('u', 'laptop', 'Users', 'Plant network', 0, 2, 'green'), n('ntp', 'server', 'NTP + DNS', 'Local services', 1, 3), n('fw', 'box', 'Firewall', 'Outbound rules', 2, 0), n('px', 'zpx', 'ZPX HA Pair', 'VIP 10.9.0.20', 2, 2),
    n('ca', 'ca', 'Zscaler Cloud', 'CA + control', 4, 0), n('pub', 'pse', 'Public SE', 'Cloud VIP', 3, 3), n('ac', 'appconn', 'App Connector', 'Same DC', 4, 2), n('saas', 'saas', 'Internet', 'SaaS', 5, 3),
  ],
  steps: [
    s('WHEN TO HOST YOUR OWN EDGE', 'A rule or a distance problem, not a preference.', 'Good reasons are data sovereignty, high latency to the nearest public edge, or a partner site that permits only local egress. It needs a path to the Zscaler control plane, so a fully air-gapped site is not a fit.', [2],
      [['GOOD REASON', 'Sovereignty, latency'], ['NOT A FIT', 'True air gap'], ['TRAP TO AVOID', 'Building it because "cloud feels risky"']], [e('u', 'u', 'CHECK', 'Nearest public edge: 140 ms. Local: 3 ms', 'ctl', { call: '140 ms vs 3 ms' })]),
    s('TWO PRODUCTS, ONE FAMILY', 'Same idea, different job.', 'The ZIA version inspects internet traffic on site. The ZPA version brokers users to App Connectors on site. Licences, sizing and install differ.', [4, 5],
      [['ZIA PRIVATE SE', 'Inspects internet and SaaS'], ['ZPA PRIVATE SE', 'Brokers private apps'], ['NEITHER IS', 'An App Connector']], [e('u', 'px', 'GRE', 'ZIA: local inspection', 'data', { call: 'ZIA job' }), e('u', 'px', 'MTUN', 'ZPA: local broker', 'app', { call: 'ZPA job' })]),
    s('ENROL AND TRUST', 'Key, clock and name resolution come first.', 'The node uses a provisioning key to request its certificate. If NTP or DNS is wrong, TLS to the cloud fails and the node never becomes healthy.', [3],
      [['NEEDS', 'Provisioning key, NTP, DNS'], ['FIREWALL', 'Outbound to Zscaler ranges'], ['TRAP TO AVOID', 'Cloning an enrolled VM']], [e('px', 'ntp', 'NTP', 'Time sync', 'ctl', { call: 'NTP' }), e('px', 'fw', 'TLS', 'Outbound 443', 'ctl'), e('fw', 'ca', 'ENROLL', 'Certificate request + key', 'ctl', { call: 'enroll' })], { inset: proof([['hit', 'enrolled']]) }),
    s('SIZE IT AND PAIR IT', 'Capacity with one node down.', 'Plan for peak throughput when one node is gone. Zscaler documents up to 500 Mbps for each ZPA Private Service Edge VM at the recommended size. Nodes share load or a virtual IP, depending on the product.', [2],
      [['RULE', 'N+1'], ['ZPA PRIVATE SE', 'Up to 500 Mbps each'], ['TEST', 'Fail over in a window, under load']], [e('px', 'px', 'STATE', 'Both nodes healthy, VIP on node 1', 'ctl', { call: 'VIP on node 1' })], { inset: proof([['pass', 'enrolled'], ['hit', '2 of 2']]) }),
    s('STEER USERS, THEN PROVE IT', 'An idle edge protects nobody.', 'Point the location, PAC or ZCC forwarding profile at the local edge. Check the session count and the next hop. Policy still comes from the cloud and logs still go there.', [2, 4, 5],
      [['ENROLLMENT', 'OK'], ['SESSION COUNT', '312'], ['NEXT HOP', 'Internet or App Connector']], [e('u', 'px', 'GRE', 'Forwarded to the local VIP', 'data', { call: 'local VIP' }), e('px', 'ac', 'MTUN', 'Private app, same DC', 'app'), e('px', 'saas', 'TLS', 'Internet through local egress', 'data')], { inset: proof([['pass', 'enrolled'], ['pass', '2 of 2'], ['pass', '312'], ['pass', 'correct']]) }),
  ],
  variants: [
    fault('a', 'A: ZPX REGISTERED BUT 0 TRAFFIC', 'The node shows up in the portal and nothing flows through it.', [
      s('SYMPTOM: 0 SESSIONS', 'Registered is not the same as healthy.', 'The portal lists the node, but the session count stays at zero. Isolate first. Do not rebuild the pair on a P1.', [2, 3], [['ENROLLMENT', 'Present, not completed'], ['SESSION COUNT', '0'], ['DO NOT', 'Rebuild the pair on a P1']], [e('u', 'px', 'GRE', 'No answer from the VIP', 'bad', { drop: true, call: '0 sessions' })], { inset: proof([['hit', 'listed'], ['stop', 'unhealthy'], ['stop', '0'], ['next', 'unknown']]) }),
      s('ISOLATE IN ORDER', 'Enrollment, firewall, clock, key.', 'The firewall allows 443 to Zscaler. The clock is 11 minutes behind, so the certificate is "not yet valid" and the control connection is refused.', [3], [['1 ENROLLMENT', 'Incomplete'], ['2 FIREWALL', 'Open'], ['3 TIME SKEW', '11 min: root cause']], [e('px', 'fw', 'TLS', 'Outbound 443 permitted', 'ctl'), e('fw', 'ca', 'ENROLL', 'Certificate not yet valid', 'bad', { drop: true, call: 'clock skew' }), e('px', 'px', 'CHECK', 'Clock is 11 min behind', 'bad', { call: '-11 min', raw: '$ timedatectl\n  Local time: 09:03:10\n  NTP service: inactive\n\nreference time: 09:14:12  (skew 11 min 02 s)' })], { inset: proof([['stop', 'cert time'], ['stop', 'unhealthy'], ['stop', '0']]) }),
      s('FIX AND PROOF', 'Repair the clock. Keep the node.', 'Point the node at a reachable NTP server and restart the service. If the key had expired you would issue a new one, not a new VM.', [2, 3], [['FIX', 'NTP reachable, service restart'], ['PROOF', 'Healthy, sessions rising'], ['RULE', 'Isolate first']], [e('px', 'ntp', 'NTP', 'Synchronised', 'ctl'), e('fw', 'ca', 'ENROLL', 'Accepted', 'ctl', { call: 'enrolled' }), e('u', 'px', 'GRE', 'Sessions established', 'data')], { inset: proof([['pass', 'complete'], ['pass', 'healthy'], ['pass', '48 rising'], ['pass', 'internet']]) }),
    ]),
    fault('b', 'B: USERS STILL HIT PUBLIC SE', 'The private edge is healthy, and everyone keeps using the cloud.', [
      s('SYMPTOM: LOGS NAME A PUBLIC DC', '"We built ZPX" is not proof.', 'The pair is green. Web Insights shows a public data center for the plant users.', [2, 7], [['HEALTH', '2 of 2'], ['SESSION COUNT', 'Near 0'], ['LOG SHOWS', 'Public data center']], [e('u', 'pub', 'GRE', 'Still sent to the cloud VIP', 'bad', { call: 'public VIP' }), e('pub', 'saas', 'TLS', 'Works, from the wrong edge', 'data')], { inset: proof([['pass', 'enrolled'], ['pass', '2 of 2'], ['stop', '3'], ['stop', 'public VIP']]) }),
      s('ROOT CAUSE: OLD FORWARDING', 'Three places can still hold the cloud VIP.', 'Check location forwarding on the router, the PAC file and the ZCC forwarding profile. Here the router tunnel destination was never changed.', [2], [['CHECK 1', 'Location / router tunnel'], ['CHECK 2', 'PAC file'], ['CHECK 3', 'ZCC forwarding profile']], [e('u', 'u', 'CHECK', 'Tunnel destination = cloud VIP', 'bad', { call: 'old VIP' })]),
      s('FIX AND PROOF', 'Change one user, then the site.', 'Move a pilot first, confirm the edge name in the log, then change the site in a window.', [2], [['FIX', 'Destination 10.9.0.20'], ['PROOF', 'Log shows the private edge'], ['THEN', 'Change window for the site']], [e('u', 'px', 'GRE', 'Now sent to the local VIP', 'data', { call: '10.9.0.20' }), e('px', 'saas', 'TLS', 'Local egress', 'data')], { inset: proof([['pass', 'enrolled'], ['pass', '2 of 2'], ['pass', '298'], ['pass', 'local VIP']]) }),
    ]),
    fault('c', 'C: HA NODE UP, SESSIONS DROP ON FAILOVER', 'Failover happens, and every open session breaks.', [
      s('SYMPTOM: THE VIP MOVES, SESSIONS DIE', 'Green on both nodes.', 'Node 1 goes into maintenance. Node 2 takes the VIP and is "up", yet users lose sessions and some never recover.', [2], [['HEALTH', 'Node 2 up'], ['SESSIONS', 'Dropped'], ['PATTERN', 'Some hosts never recover']], [e('px', 'px', 'STATE', 'VIP moved to node 2', 'ctl', { call: 'failover' }), e('u', 'px', 'GRE', 'Existing sessions reset', 'bad', { drop: true, call: 'dropped' })], { inset: proof([['pass', 'enrolled'], ['pass', 'node 2 up'], ['stop', '312 → 0'], ['next', 'check']]) }),
      s('ISOLATE: SYNC, VIP, RETURN PATH', 'Follow a reply, not a request.', 'Three checks: is state shared, did the VIP move in the switch tables, and does return traffic come back to the same node? Here the firewall still sends replies to node 1.', [2], [['STATE SYNC', 'Not configured: reconnect expected'], ['VIP / ARP', 'Updated'], ['RETURN PATH', 'Asymmetric: root cause']], [e('px', 'fw', 'TLS', 'New session leaves from node 2', 'data'), e('fw', 'px', 'TLS', 'Reply sent to node 1', 'bad', { drop: true, call: 'asymmetric' })]),
      s('FIX AND PROOF', 'Route replies to the VIP.', 'Point the return route at the VIP, not at a node address. Repeat the failover with a long download running.', [2], [['FIX', 'Return route → VIP'], ['PROOF', 'Sessions recover on node 2'], ['DO NOT', 'Rebuild the pair']], [e('fw', 'px', 'TLS', 'Replies reach the active node', 'data', { call: 'via VIP' }), e('u', 'px', 'GRE', 'Sessions re-established', 'data')], { inset: proof([['pass', 'enrolled'], ['pass', '2 of 2'], ['pass', '305'], ['pass', 'via VIP']]) }),
    ]),
  ],
}
export default mod
