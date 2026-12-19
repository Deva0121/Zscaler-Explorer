import type { Inset, ModuleDefinition } from '../../types/explorer'
import { e, fault, hops, n, s } from '../dsl'

const chart = (...rows: ReturnType<typeof hops>[]): Inset => ({ t: 'hops', title: 'ZDX HOP CHART', rows })

const mod: ModuleDefinition = {
  id: 'M20', short: 'LIVE TROUBLESHOOTING', title: 'Live Troubleshooting With the User: ZIA, ZPA, ZDX', cat: 'OPS', planes: [1, 2, 3, 4, 5, 6, 7],
  overview: 'The user is on the phone. Stay on the call and do not guess. Open with three facts, pick one product track, quote the evidence, and close by saying what you proved and what you did not change.',
  spec: [
    ['KEY COMPONENTS', 'Opening script, three tracks, closing sentence'],
    ['TRAFFIC PATH', 'ZIA track, ZPA track or ZDX track, never all at once'],
    ['ADMIN LOCATION', 'Web Insights, ZPA Diagnostics, ZDX User Search'],
    ['KEY PROOF / LOG', 'One log line or one hop, read aloud'],
    ['CERT EXAM', 'ZDTE, ZDXA'],
  ],
  topics: ['Live call pattern: stay on the phone, do not guess', 'ZIA live: Insights for user + URL, then SSL, then PAC', 'ZPA live: Diagnostics, then DNS on the connector LAN', 'ZDX live: user score and the hop', 'Closing sentence template'],
  nodes: [
    n('u', 'laptop', 'Caller', 'On the phone', 0, 2, 'green'), n('desk', 'window', 'You', 'Three consoles', 1, 1), n('zdx', 'zdx', 'ZDX', 'User score', 1, 3), n('pse', 'pse', 'Service Edge', 'ZIA / ZPA', 2, 2),
    n('nano', 'nanolog', 'Insights', 'Logs', 2, 4), n('ac', 'appconn', 'App Connector', 'DC1 group', 3, 1), n('srv', 'server', 'SAP', 'sap.corp.example', 4, 0), n('saas', 'saas', 'Outlook Web', 'outlook.office.com', 4, 2),
  ],
  steps: [
    s('OPEN THE CALL', '"Share your ZCC icon colour, logged-in user, and the exact URL / app name."', 'Three facts in one sentence. They tell you if the client is up, whose policy applies and which product to open.', [1],
      [['FACT 1', 'Icon colour'], ['FACT 2', 'Logged-in user'], ['FACT 3', 'Exact URL or app name']], [e('u', 'desk', 'CHECK', 'Green, a.rao, outlook.office.com', 'ctl', { call: 'three facts' })]),
    s('CLASSIFY', 'Internet, private app, or slow?', 'Choose one track. Mixing them is how a ten-minute call becomes an hour.', [1, 3],
      [['ZIA', 'Internet or SaaS fails'], ['ZPA', 'Private app fails'], ['ZDX', 'Works, but slow']], [e('desk', 'desk', 'CHECK', 'SaaS → ZIA track', 'ctl', { call: 'one track' })]),
    s('ZIA LIVE', 'Insights, then SSL, then PAC.', 'Filter by user, URL and the last 15 minutes. Read action, rule and location aloud. Only if that is clean, look at SSL and then at the PAC or forwarding.', [4, 7],
      [['1', 'Action, rule, location'], ['2', 'SSL inspected or exempt'], ['3', 'PAC / forwarding']], [e('u', 'pse', 'DTLS', 'User repeats the click', 'data'), e('pse', 'nano', 'LOG', 'Allowed, O365_Allow, Road Warrior', 'tel'), e('nano', 'desk', 'API', 'You read the line aloud', 'tel', { call: 'quote it', f: [['user', 'a.rao@corp.example', 'Confirms whose policy applies.'], ['action', 'Allowed', 'Not a block.'], ['rule', 'O365_Allow', 'Say this name on the call.'], ['location', 'Road Warrior', 'Came through ZCC, not a branch tunnel.']] })]),
    s('ZPA LIVE', 'User, segment, connector, last error.', 'Open Diagnostics for the user and read those four fields. If the connector cannot resolve the name, test DNS on the connector LAN.', [5, 7],
      [['1', 'Segment matched?'], ['2', 'Connector healthy?'], ['3', 'DNS on the connector LAN']], [e('u', 'pse', 'MTUN', 'sap.corp.example:443', 'app'), e('pse', 'ac', 'MTUN', 'Connector DC1-AC-01', 'app'), e('ac', 'srv', 'TLS', 'Open', 'app')]),
    s('ZDX LIVE', 'Quote the hop, not a feeling.', 'Open the user score and find the hop that carries the delay. Say the number: "18 of 94 ms is your Wi-Fi, which is normal."', [6],
      [['SCORE', '88'], ['HOP', 'ISP 34 ms, largest'], ['SAY', 'Hop + number']], [e('zdx', 'u', 'PROBE', 'Score 88', 'tel', { rtt: '94 ms' }), e('zdx', 'desk', 'API', 'Hop chart on your screen', 'tel')], { inset: chart(hops('a.rao now', [6, 18, 34, 14, 22])) }),
    s('CLOSE THE CALL', 'Proved, not changed, next window.', 'Use one sentence: "I proved ___ from the log at ___. I did not change ___. If a change is needed, it goes in the window on ___."', [1, 7],
      [['PROVED', 'One log line or one hop'], ['NOT CHANGED', 'Policy, client, tunnel'], ['NEXT', 'Change window, if needed']], [e('desk', 'u', 'CHECK', 'Closing sentence read to the user', 'ctl', { call: 'close', raw: 'CLOSING SENTENCE\n\nI proved [what] from [log or hop] at [time].\nI did not change [policy / client / tunnel].\nIf a change is needed, the next window is [date, owner].' })], { cta: 'desk' }),
  ],
  variantTab: 'DUMMY TICKETS', baseName: 'CALL PATTERN',
  variants: [
    fault('a', 'TICKET 1: "OUTLOOK WEB SPINS."', 'SaaS, so start in ZIA: allow, then SSL, then the ZDX hop.', [
      s('ZIA: IS IT ALLOWED?', 'Yes. So it is not a block.', 'Web Insights shows Allowed by O365_Allow in the last minute. Tell the user: "Zscaler is letting it through."', [4, 7], [['ACTION', 'Allowed'], ['RULE', 'O365_Allow'], ['SAY', '"Not blocked. Checking the next layer."']], [e('u', 'pse', 'DTLS', 'outlook.office.com', 'data'), e('pse', 'nano', 'LOG', 'action=Allowed rule=O365_Allow', 'tel', { call: 'allowed' })]),
      s('SSL: INSPECTED OR EXEMPT?', 'Exempt, as planned.', 'SSL Inspected is No because of the Microsoft 365 exemption. The certificate is not the problem.', [4], [['SSL INSPECTED', 'No'], ['RULE', 'O365 one-click'], ['RULED OUT', 'Certificate errors']], [e('pse', 'saas', 'TLS', 'Passed through, original certificate', 'data', { call: 'SSL ok' })]),
      s('ZDX: FOUND IT', 'The ISP hop is 180 ms.', 'The path shows 180 ms on the last mile and 14 ms on Zscaler. A phone hotspot test confirms it.', [6], [['HOP', 'ISP, 180 ms'], ['ZSCALER', '14 ms'], ['CLOSE', 'ISP ticket. Nothing changed in ZIA']], [e('zdx', 'u', 'PROBE', 'Last mile 180 ms', 'bad', { rtt: '240 ms', call: 'ISP 180 ms' }), e('desk', 'u', 'CHECK', 'Closing sentence + ISP ticket', 'ctl')], { inset: chart(hops('Home ISP', [6, 18, 180, 14, 22], 2), hops('Phone hotspot', [6, 12, 41, 14, 22])), cta: 'desk' }),
    ]),
    fault('b', 'TICKET 2: "SAP ON ZPA SAYS CANNOT CONNECT."', 'Private app, so ZPA: segment, port, connector. Not a ZCC reinstall.', [
      s('SEGMENT AND PORT', 'The name matches and the port is listed.', 'Diagnostics shows the request, segment SAP-Prod and port 443. The client and the policy did their part.', [5, 7], [['SEGMENT', 'SAP-Prod, matched'], ['PORT', '443, listed'], ['DO NOT', 'Reinstall ZCC']], [e('u', 'pse', 'MTUN', 'sap.corp.example:443', 'app', { call: 'segment ok' })]),
      s('CONNECTOR', '0 of 2 healthy.', 'Both App Connectors in DC1 went offline at 08:40. That is why every SAP user is affected, not only this caller.', [5], [['GROUP', 'DC1-Connectors, 0 of 2'], ['SINCE', '08:40'], ['SCOPE', 'All SAP users']], [e('pse', 'ac', 'MTUN', 'No healthy connector', 'bad', { drop: true, call: '0 of 2' })]),
      s('CLOSE', 'Restart the VMs, prove one session.', 'The virtualisation team finds the host in maintenance and brings the VMs back. Diagnostics shows an open session.', [5, 7], [['PROVED', 'Connector group was down'], ['NOT CHANGED', 'ZCC, policy, segment'], ['NEXT', 'Spread connectors over two hosts']], [e('ac', 'pse', 'MTUN', 'Connectors back, outbound 443', 'app', { call: '2 of 2' }), e('ac', 'srv', 'TLS', 'SAP opens', 'app'), e('desk', 'u', 'CHECK', 'Closing sentence', 'ctl')], { cta: 'desk' }),
    ]),
    fault('c', 'TICKET 3: "EVERYTHING IS SLOW SINCE MORNING."', 'Scope first: one user, one site or the cloud. Then ZDX and tunnel statistics.', [
      s('SCOPE', 'One site. Not the cloud.', 'Three callers, all from the Chicago branch. Roaming users are fine, so it is neither a user problem nor a cloud problem.', [1, 6], [['ONE USER', 'No'], ['ONE SITE', 'Yes: Chicago'], ['CLOUD', 'No: others are fine']], [e('u', 'desk', 'CHECK', 'Three callers, same branch', 'ctl', { call: 'one site' })]),
      s('ZDX AND TUNNEL STATISTICS', 'The tunnel moved to a far data center.', 'ZDX shows the Zscaler hop at 160 ms. Tunnel Insights shows a failover to the backup data center at 07:55.', [2, 6, 7], [['HOP', 'Zscaler, 160 ms'], ['TUNNEL', 'On backup since 07:55'], ['CAUSE', 'Primary GRE path down']], [e('zdx', 'pse', 'PROBE', 'Edge is 160 ms away', 'bad', { rtt: '240 ms', call: 'far DC' }), e('pse', 'nano', 'LOG', 'Tunnel failover 07:55', 'tel')], { inset: chart(hops('Chicago now', [6, 18, 34, 160, 22], 3), hops('Chicago yesterday', [6, 18, 34, 14, 22])) }),
      s('CLOSE', 'Primary back, before and after attached.', 'The ISP restores the route to the primary data center. The hop returns to 14 ms.', [2, 6], [['PROVED', 'Failover at 07:55'], ['NOT CHANGED', 'Policy and clients'], ['NEXT', 'Choose a closer backup DC']], [e('u', 'pse', 'GRE', 'Back on the primary edge', 'data', { call: 'primary' }), e('zdx', 'desk', 'API', '240 ms → 94 ms', 'tel')], { inset: chart(hops('Before', [6, 18, 34, 160, 22], 3), hops('After', [6, 18, 34, 14, 22])), cta: 'desk' }),
    ]),
  ],
}
export default mod
