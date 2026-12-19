import type { Inset, ModuleDefinition } from '../../types/explorer'
import { e, fault, hops, n, s } from '../dsl'

type R = ReturnType<typeof hops>
const chart = (...rows: R[]): Inset => ({ t: 'hops', title: 'ZDX HOP CHART', rows })
const OK: [number, number, number, number, number] = [6, 18, 34, 14, 22]

const mod: ModuleDefinition = {
  id: 'M19', short: 'SLOWNESS', title: 'Slowness: How You Actually Close the Ticket', cat: 'OPS', planes: [1, 2, 4, 5, 6],
  overview: 'Never start with "disable Zscaler". Start with who, which app, wired or Wi-Fi, ZCC or GRE, and one user, one site or everyone. Then let ZDX name the hop.',
  spec: [
    ['KEY COMPONENTS', 'ZDX score, web probe, path probe, tunnel MTU, connector CPU'],
    ['TRAFFIC PATH', 'Device → Wi-Fi → ISP → Zscaler → app'],
    ['ADMIN LOCATION', 'ZDX: User Search, Applications. ZIA: Tunnel Insights'],
    ['KEY PROOF / LOG', 'ZDX before and after, plus one log field'],
    ['CERT EXAM', 'ZDXA, ZDTE'],
  ],
  topics: ['ZDX first: device CPU / Wi-Fi, last-mile ISP, Zscaler hop, SaaS hop', 'ZIA: inspect vs bypass, bandwidth control, poor DC choice, GRE MTU', 'ZPA: connector CPU, path to app, DNS in the segment, one connector vs group', 'ZCC: Tunnel 2.0 vs 1.0, split vs full, AV conflict'],
  nodes: [
    n('u', 'laptop', 'Device', 'CPU, Wi-Fi', 0, 2, 'green'), n('br', 'branch', 'Wi-Fi / Branch', 'GRE edge', 1, 1), n('isp', 'router', 'ISP', 'Last mile', 2, 2), n('zdx', 'zdx', 'ZDX', 'Score', 1, 3),
    n('pse', 'pse', 'Zscaler', 'Service Edge', 3, 1), n('ac', 'appconn', 'App Connector', 'CPU, DNS', 4, 0), n('saas', 'saas', 'SaaS', 'Teams', 4, 2),
  ],
  steps: [
    s('SCOPE IN FIVE QUESTIONS', 'Who, which app, which network, which path, how many.', 'Ask: who is affected, which app, wired or Wi-Fi, ZCC or GRE, and is it one user, one site or everyone. The answers remove most causes before you open a tool.', [1],
      [['ONE USER', 'Device or Wi-Fi'], ['ONE SITE', 'Tunnel or ISP'], ['DO NOT', 'Disable Zscaler']], [e('u', 'u', 'CHECK', 'One user, Teams, Wi-Fi, ZCC', 'ctl', { call: 'scope' })]),
    s('OPEN ZDX', 'Read the chart from left to right.', 'Each segment is one hop. Compare with a good time for the same user, not with a number from memory.', [6],
      [['BASELINE', '94 ms total'], ['LOOK FOR', 'The segment that grew'], ['QUOTE', 'Hop + ms']], [e('zdx', 'u', 'PROBE', 'Device + Wi-Fi', 'tel', { rtt: '24 ms' }), e('zdx', 'isp', 'PROBE', 'ISP hop', 'tel', { rtt: '34 ms' })], { inset: chart(hops('Healthy baseline', OK)) }),
    s('IF IT IS ZIA', 'Four usual suspects.', 'Test inspect against bypass on a pilot. Check bandwidth control, the data center in use (far from the user?) and the MTU on GRE.', [2, 4],
      [['1', 'Inspect vs bypass, pilot only'], ['2', 'Bandwidth class or far DC'], ['3', 'GRE MTU / MSS']], [e('u', 'br', 'TLS', 'User traffic', 'data'), e('br', 'isp', 'GRE', 'Tunnel over the last mile', 'data'), e('isp', 'pse', 'GRE', 'Data center in use: Chicago', 'data', { call: 'right DC?' }), e('pse', 'saas', 'TLS', 'Edge to SaaS', 'data', { rtt: '22 ms' })]),
    s('IF IT IS ZPA', 'Look behind the broker.', 'Check the CPU of the App Connector, the path from connector to app, the DNS answer inside the segment, and whether one connector is slow or the whole group.', [5],
      [['CONNECTOR CPU', 'Sustained high = add or resize'], ['DNS', 'Answer from the connector LAN'], ['COMPARE', 'One connector vs the group']], [e('pse', 'ac', 'MTUN', 'Private app path', 'app'), e('ac', 'ac', 'CHECK', 'CPU 38%, DNS 4 ms', 'tel', { call: 'CPU 38%' })]),
    s('IF IT IS THE CLIENT', 'Version, mode, neighbours.', 'Compare Z-Tunnel 2.0 and 1.0, split and full tunnel, and look for an antivirus that scans the same traffic twice.', [1, 2],
      [['TUNNEL', '2.0 over DTLS, or TLS fallback?'], ['MODE', 'Split or full'], ['CONFLICT', 'AV web filter on top of ZCC']], [e('u', 'u', 'CHECK', 'Z-Tunnel 2.0, DTLS, no AV proxy', 'ctl', { call: 'client ok' })]),
    s('CLOSE WITH PROOF', 'Success = ZDX before / after + one log field.', '"User said better" is not proof. Attach the two ZDX readings and one log field, such as the tunnel MSS or the SSL rule name.', [6, 7],
      [['BEFORE', '258 ms'], ['AFTER', '94 ms'], ['PLUS', 'One log field']], [e('zdx', 'zdx', 'CHECK', 'Score 41 → 88', 'tel', { call: '41 → 88' })], { cta: 'desk', inset: chart(hops('Before', [6, 182, 34, 14, 22], 1), hops('After', OK)) }),
  ],
  variants: [
    fault('a', 'A: ONE USER, TEAMS SLOW, SITE FINE', 'Calls break up for one person. The person at the next desk is fine.', [
      s('SCOPE: ONE USER', 'The site proves the tunnel is healthy.', 'If the tunnel or Zscaler were slow, the neighbour would feel it too.', [1], [['SCOPE', 'One user'], ['SITE', 'Fine'], ['DO NOT', 'Build a new GRE tunnel']], [e('u', 'br', 'TLS', 'Teams media over weak Wi-Fi', 'bad', { rtt: '182 ms', call: 'Wi-Fi 182 ms' })], { inset: chart(hops('This user', [9, 182, 34, 14, 22], 1), hops('Next desk', OK)) }),
      s('EVIDENCE: WI-FI HOP', 'ZDX score 41, signal 38%.', 'The Wi-Fi segment carries 182 of 261 ms. Signal is low and the laptop is holding on to a distant access point.', [6], [['SCORE', '41'], ['HOP', 'Wi-Fi, 182 ms'], ['OWNER', 'Wireless team']], [e('zdx', 'u', 'PROBE', 'Wi-Fi signal 38%', 'tel', { rtt: '182 ms', call: 'signal 38%' })], { inset: chart(hops('This user', [9, 182, 34, 14, 22], 1)) }),
      s('FIX AND PROOF', 'Cable first, then the access point.', 'Plug in a cable to confirm in one minute. Then fix roaming or coverage.', [1, 6], [['TEST', 'Wired: 92 ms total'], ['FIX', 'AP roaming or coverage'], ['PROOF', 'Score 41 → 88']], [e('u', 'br', 'TLS', 'Wired, stable', 'data', { rtt: '6 ms' }), e('zdx', 'u', 'PROBE', 'Score 88', 'tel', { rtt: '14 ms' })], { inset: chart(hops('Before', [9, 182, 34, 14, 22], 1), hops('After, wired', [8, 6, 34, 14, 22])) }),
    ]),
    fault('b', 'B: WHOLE BRANCH SLOW AFTER GRE', 'GRE went live last night. Small pages open, uploads and large pages hang.', [
      s('SCOPE: ONE SITE, ONE CHANGE', 'Small works, large hangs. That is an MTU pattern.', 'Ping and sign-in pages work. File uploads stall at the first full-size packet.', [2], [['SCOPE', 'Whole branch'], ['CHANGED', 'GRE live last night'], ['PATTERN', 'Large packets only']], [e('u', 'br', 'TLS', 'Full-size 1500 B packet, DF set', 'data', { wire: 1500 }), e('br', 'isp', 'GRE', '1524 B IP packet does not fit MTU 1500', 'bad', { wire: 1524, drop: true, call: 'MTU blackhole' })], { inset: { t: 'encap', title: 'WHY IT DOES NOT FIT, 1500 B LIMIT', rows: [{ label: '1500 B packet + GRE', segs: [['Outer IP', 20, 'tunnel'], ['GRE', 4, 'tunnel'], ['Original packet', 1476, 'inner'], ['Too big', 24, 'over']] }] } }),
      s('EVIDENCE: PING WITH DF', 'Find the largest size that passes.', 'A ping with DF set passes at 1448 bytes of data and fails at 1449. Add 28 bytes of headers: the path carries 1476.', [2], [['PASSES', '1448 + 28 = 1476'], ['FAILS', '1449'], ['ICMP NEEDED', 'Blocked, so no path MTU discovery']], [e('br', 'br', 'CHECK', 'ping -f -l 1448 ok, 1449 fails', 'tel', { call: '1476 max', raw: 'C:\\> ping -f -l 1448 <tunnel far end>\n  Reply: bytes=1448 time=19ms\n\nC:\\> ping -f -l 1449 <tunnel far end>\n  Packet needs to be fragmented but DF set.' })]),
      s('FIX AND PROOF', 'Set the MTU and clamp the MSS.', 'Tunnel MTU 1476 with MSS 1436. Use MTU 1400 with MSS 1360 when the WAN itself is smaller than 1500. Retest with the same upload.', [2, 6], [['MTU / MSS', '1476 / 1436'], ['THIN WAN', '1400 / 1360'], ['PROOF', 'Upload completes, MSS in capture']], [e('u', 'br', 'TLS', 'MSS clamped to 1436', 'data', { wire: 1476, call: 'MSS 1436' }), e('br', 'isp', 'GRE', '1500 B IP packet, fits the link', 'data', { wire: 1500 }), e('isp', 'pse', 'GRE', 'Upload completes', 'data', { wire: 1500 })], { inset: { t: 'encap', title: 'AFTER THE CLAMP', rows: [{ label: 'GRE packet', segs: [['Outer IP', 20, 'tunnel'], ['GRE', 4, 'tunnel'], ['Inner IP', 20, 'inner'], ['TCP', 20, 'inner'], ['Payload (MSS 1436)', 1436, 'plain']] }] } }),
    ]),
    fault('c', 'C: ONE SAAS SLOW AFTER SSL INSPECT', 'Inspection was extended to a new category. One design tool became slow for everybody.', [
      s('SCOPE: ONE APP, ALL USERS', 'The network is fine, because everything else is.', 'Only the design tool is slow, and only since the SSL rule changed.', [4], [['SCOPE', 'One SaaS'], ['CHANGED', 'SSL rule 5'], ['DO NOT', 'Turn inspection off globally']], [e('u', 'br', 'TLS', 'Hundreds of small requests', 'data'), e('pse', 'saas', 'TLS', 'Edge to app: 240 ms', 'bad', { rtt: '240 ms', call: 'app 240 ms' })], { inset: chart(hops('Design tool', [6, 18, 34, 46, 240], 4), hops('Other SaaS', OK)) }),
      s('EVIDENCE: PILOT EXEMPTION', 'One user, one host, ten minutes.', 'Exempt the app for a pilot user. If the time returns to normal, inspection of this app is the cause. If not, put it back and look at the app itself.', [4, 6], [['PILOT', 'Exempt: 96 ms'], ['CONTROL', 'Inspected: 344 ms'], ['VERDICT', 'Inspection of this app']], [e('pse', 'pse', 'POLICY', 'Pilot rule: do not inspect', 'ctl', { call: 'pilot' }), e('pse', 'saas', 'TLS', 'Passed through', 'data', { rtt: '24 ms' })], { inset: chart(hops('Inspected', [6, 18, 34, 46, 240], 4), hops('Pilot, exempt', [6, 18, 34, 14, 24])) }),
      s('FIX AND PROOF', 'An exception needs an owner.', 'Create an inspect exception for the exact hosts, with a named owner and a review date. Report it to the vendor too.', [4, 7], [['FIX', 'Exact-host exception'], ['OWNER', 'Design team lead'], ['PROOF', 'ZDX before / after + SSL rule name']], [e('zdx', 'zdx', 'CHECK', '344 ms → 96 ms, rule Exempt_Design', 'tel', { call: '344 → 96 ms' })], { inset: chart(hops('Before', [6, 18, 34, 46, 240], 4), hops('After', [6, 18, 34, 14, 24])) }),
    ]),
  ],
}
export default mod
