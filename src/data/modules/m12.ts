import type { ModuleDefinition } from '../../types/explorer'
import { e, fault, hops, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M12', short: 'LOGS & TROUBLESHOOTING', title: 'Logs, Reports & Troubleshooting', cat: 'OPS', planes: [6, 7],
  overview: 'Every ticket ends with a log line. Learn which console answers which question: Insights for ZIA, Diagnostics for ZPA, hop charts for ZDX, and NSS when the SIEM needs a copy.',
  spec: [
    ['KEY COMPONENTS', 'Nanolog, Insights, ZPA Diagnostics, ZDX, NSS / Cloud NSS'],
    ['TRAFFIC PATH', 'PSE → Nanolog → NSS → SIEM'],
    ['ADMIN LOCATION', 'Analytics > Insights. ZPA: Analytics > Diagnostics. ZDX: User Search'],
    ['KEY PROOF / LOG', 'User, URL or app, action, rule, time'],
    ['CERT EXAM', 'ZDTA, ZDTE, ZDXA'],
  ],
  topics: ['ZIA Insights: Web, Firewall, DNS, Tunnel', 'Web Insights log interpretation', 'Policy hits and blocks investigation', 'ZPA Diagnostics & Health', 'ZDX overview', 'NSS / Cloud NSS log streaming concept', 'Real scenarios: SaaS broken, SSL issue, ZPA unreachable, PAC, tunnel down'],
  nodes: [
    n('u', 'laptop', 'User', 'a.rao', 0, 2, 'green'), n('br', 'branch', 'Branch', 'GRE / PAC', 1, 3), n('zdx', 'zdx', 'ZDX', 'User score', 1, 1), n('pse', 'pse', 'Service Edge', 'ZIA / ZPA', 2, 2),
    n('nano', 'nanolog', 'Nanolog', 'Insights', 3, 3), n('ac', 'appconn', 'App Connector', 'DC1-AC-01', 3, 1), n('srv', 'server', 'SAP', ':443', 4, 0), n('saas', 'saas', 'SaaS', 'outlook.office.com', 4, 2), n('siem', 'siem', 'SIEM', 'Via NSS', 5, 3),
  ],
  steps: [
    s('A TRANSACTION BECOMES A LOG', 'One request, one line, many fields.', 'The edge writes the result of every request. The fields you need first are user, URL, action, rule and location.', [4, 7],
      [['FIRST FIELDS', 'User, URL, action, rule'], ['NEXT HOP', 'Nanolog'], ['TRAP TO AVOID', 'Reading the block page but not the rule']], [e('u', 'pse', 'DTLS', 'outlook.office.com', 'data'), e('pse', 'saas', 'TLS', 'Allowed', 'data'), e('pse', 'nano', 'LOG', 'user, url, action, rule, location', 'tel', { call: 'log line' })]),
    s('READ WEB INSIGHTS', 'Filter by user and URL, last 15 minutes.', 'Start narrow. Read the action, then the rule that caused it, then the SSL and location fields. Only then open the policy page.', [7],
      [['FILTER', 'User + URL + 15 min'], ['READ', 'Action → rule → SSL → location'], ['VERDICT', 'Allowed by O365_Allow']],
      [e('nano', 'nano', 'CHECK', 'Web Insights: a.rao + outlook.office.com', 'tel', { call: 'Insights', f: [['time', '09:14:22', 'Ask the user for the time of the failure.'], ['user', 'a.rao@corp.example', 'Empty means not authenticated.'], ['url', 'outlook.office.com/mail', 'Path appears only when inspected.'], ['policy_action', 'Allowed', 'Final decision.'], ['rule', 'O365_Allow', 'The rule to discuss, not the whole policy.'], ['ssl_inspected', 'No', 'Microsoft 365 one-click exempts it.'], ['location', 'Road Warrior', 'Shows how the traffic arrived.']] })]),
    s('PICK THE RIGHT INSIGHTS', 'Four log types, four questions.', 'Web for 80 and 443, Firewall for every port, DNS for names, Tunnel for GRE and IPSec state. A web request blocked by a web rule still shows as allowed in the firewall log.', [7],
      [['WEB', 'Sites and SaaS'], ['FIREWALL / DNS', 'Other ports, names'], ['TUNNEL', 'Up, down, bytes']], [e('br', 'pse', 'GRE', 'Tunnel keepalive', 'ctl'), e('pse', 'nano', 'LOG', 'Tunnel status: up, 412 Mbps', 'tel')]),
    s('ZPA DIAGNOSTICS', 'User, segment, connector, reason.', 'For a private app, look at the session in Diagnostics. It shows which segment matched, which connector was chosen and the exact error.', [5, 7],
      [['FIELDS', 'Segment, connector, status'], ['VERDICT', 'Open via DC1-AC-01'], ['NEXT', 'Connector health page']], [e('u', 'pse', 'MTUN', 'sap.corp.example:443', 'app'), e('pse', 'ac', 'MTUN', 'Dispatched to DC1-AC-01', 'app'), e('ac', 'srv', 'TLS', 'Session open', 'app'), e('ac', 'pse', 'LOG', 'Connection status: open', 'tel')]),
    s('ZDX FOR "IT IS SLOW"', 'Insights says allowed, ZDX says how fast.', 'When nothing is blocked, move to ZDX. Compare the hop chart now with the same time yesterday.', [6],
      [['SCORE', '86, good'], ['LARGEST HOP', 'ISP 34 ms'], ['VERDICT', 'Healthy']], [e('zdx', 'u', 'PROBE', 'Path probe', 'tel', { rtt: '94 ms' })], { inset: { t: 'hops', title: 'ZDX HOP LATENCY', rows: [hops('Today 09:15', [6, 18, 34, 14, 22])] } }),
    s('STREAM TO THE SIEM', 'NSS is a VM, Cloud NSS is an API push.', 'Nanolog Streaming Service sends a copy of the logs to a SIEM. The NSS VM streams over TCP on your network. Cloud NSS posts straight to an HTTPS collector. ZPA has its own Log Streaming Service.', [7],
      [['NSS VM', 'TCP syslog feed'], ['CLOUD NSS', 'HTTPS to the SIEM'], ['TRAP TO AVOID', 'Feed filter drops the field you need']], [e('nano', 'siem', 'NSS', 'Web log feed', 'tel', { call: 'NSS feed' })]),
  ],
  variants: [
    fault('a', 'SAAS BROKEN', 'One SaaS application stops working for a group of users.', [
      s('SYMPTOM: PAGE WILL NOT LOAD', 'Ask for the URL and the time.', 'The user reports that a project tool is "down". Other people outside the company can use it.', [1], [['SCOPE', 'Finance group'], ['FIRST CHECK', 'Web Insights, user + URL'], ['DO NOT', 'Add an allow rule yet']], [e('u', 'pse', 'DTLS', 'projects.example', 'data'), e('pse', 'saas', 'TLS', 'Blocked at the edge', 'bad', { drop: true, call: 'BLOCK' })]),
      s('EVIDENCE: RULE NAME', 'The log points at one rule.', 'Web Insights shows a block by Cloud App rule 9, activated last night. The app was recategorised as file sharing.', [7], [['ACTION', 'Blocked'], ['RULE', '9 Block_FileShare'], ['CHANGED', 'Last night']], [e('pse', 'nano', 'LOG', 'action=Blocked rule=Block_FileShare', 'tel', { call: 'rule 9' })]),
      s('FIX AND PROOF', 'Scoped exception, then the same filter again.', 'Allow the app for Finance above rule 9. Retest with the same user and read the new rule name.', [3, 4], [['FIX', 'Scoped allow above rule 9'], ['PROOF', 'Rule name changed'], ['OWNER', 'Security approves the exception']], [e('u', 'pse', 'DTLS', 'Retry', 'data'), e('pse', 'saas', 'TLS', 'Allowed for Finance', 'data', { call: 'ALLOW' })]),
    ]),
    fault('b', 'SSL INSPECTION ISSUE', 'An app shows a TLS or certificate error. Nothing is listed as blocked by URL policy.', [
      s('SYMPTOM: CERTIFICATE ERROR', 'The error is in the handshake.', 'The app fails before any page loads. The browser may still open the same host.', [1], [['ERROR', 'Handshake failed'], ['SCOPE', 'One desktop app'], ['FIRST CHECK', 'SSL fields in the log']], [e('u', 'pse', 'RST', 'Client closes the handshake', 'bad', { drop: true, call: 'TLS alert' })]),
      s('EVIDENCE: INSPECTED AND REFUSED', 'Inspect = Yes and client handshake failed.', 'That pair means the client did not accept the re-signed certificate: either pinning or a missing root CA.', [4, 7], [['IF ONE APP', 'Pinning'], ['IF ALL SITES', 'Root CA missing'], ['LEARN MORE', 'Module M6']], [e('pse', 'nano', 'LOG', 'ssl_inspected=Yes client_handshake=failed', 'tel')]),
      s('FIX AND PROOF', 'Exempt the host, not the category.', 'Add the app hosts to a "do not inspect" rule for a pilot user and test.', [4], [['FIX', 'Exact-host exemption'], ['PROOF', 'Handshake completes'], ['THEN', 'Record owner + review date']], [e('u', 'pse', 'TLS', 'Handshake, exempt', 'data'), e('pse', 'saas', 'TLS', 'Passed through', 'data', { call: 'works' })]),
    ]),
    fault('c', 'ZPA APP UNREACHABLE', 'ZCC is green, and the private app times out.', [
      s('SYMPTOM: GREEN ICON, DEAD APP', 'The tunnel is fine. The path behind it is not.', 'The client reaches the broker. The app still times out for all users.', [1, 5], [['ZCC', 'Green'], ['SCOPE', 'All users, one app'], ['DO NOT', 'Reinstall ZCC']], [e('u', 'pse', 'MTUN', 'sap.corp.example:443', 'app'), e('pse', 'ac', 'MTUN', 'Dispatched', 'app'), e('ac', 'srv', 'TCP', 'No answer from the server', 'bad', { drop: true, call: 'timeout', dt: 5 })]),
      s('EVIDENCE: CONNECTOR CANNOT OPEN THE PORT', 'Diagnostics names the failing side.', 'The status shows that the connector could not reach the server. Policy and segment are fine.', [5, 7], [['SEGMENT', 'Matched'], ['CONNECTOR', 'DC1-AC-01'], ['REASON', 'App not reachable']], [e('ac', 'pse', 'LOG', 'App not reachable on 443', 'tel', { call: 'reason code' })]),
      s('FIX AND PROOF', 'Test from the connector LAN.', 'A new internal firewall rule blocked the connector address. Once corrected, the session opens.', [5], [['FIX', 'Permit connector IP to SAP:443'], ['PROOF', 'Status: open'], ['PREVENT', 'Document connector IPs']], [e('ac', 'srv', 'TLS', 'Port 443 answers', 'app', { call: 'open' })]),
    ]),
    fault('d', 'PAC ISSUE', 'Browsers at one site go direct or fail, while ZCC users are fine.', [
      s('SYMPTOM: SOME BROWSERS GO DIRECT', 'No log at all is also evidence.', 'Nothing appears in Web Insights for these users. The traffic never reached Zscaler.', [2], [['INSIGHTS', 'No entries'], ['SCOPE', 'PAC users at one branch'], ['FIRST CHECK', 'Which PAC URL is loaded']], [e('br', 'saas', 'TLS', 'Browser uses DIRECT', 'bad', { call: 'DIRECT' })]),
      s('EVIDENCE: OLD PAC FILE', 'A typo early in the file, or an old URL.', 'The GPO still points at a retired PAC address. The browser cannot load it and quietly uses DIRECT.', [2], [['EXPECTED', 'Hosted PAC on Zscaler'], ['FOUND', 'Retired internal URL'], ['TRAP TO AVOID', 'Editing the right PAC that nobody loads']], [e('br', 'br', 'CHECK', 'PAC URL returns 404', 'bad', { call: '404', raw: 'GET http://pac.old.corp.example/proxy.pac\nHTTP/1.1 404 Not Found\n\nBrowser behaviour: PAC load failed, use DIRECT' })]),
      s('FIX AND PROOF', 'Correct the URL, then look for the user in the log.', 'Update the GPO, refresh one machine and confirm the request shows up with the right location.', [2, 7], [['FIX', 'New PAC URL in GPO'], ['PROOF', 'User appears in Insights'], ['ALSO', 'Clear the browser PAC cache']], [e('br', 'pse', 'HTTP', 'CONNECT outlook.office.com:443', 'data', { plain: 'CONNECT outlook.office.com:443 HTTP/1.1\r\n\r\n' }), e('pse', 'nano', 'LOG', 'location=CHI-Branch action=Allowed', 'tel')]),
    ]),
    fault('e', 'TUNNEL DOWN', 'A whole branch loses internet, or fails over to the backup data center.', [
      s('SYMPTOM: SITE-WIDE LOSS', 'Everyone at once means the tunnel, not a policy.', 'All users at one branch are affected. Roaming users are fine.', [2], [['SCOPE', 'One site'], ['FIRST CHECK', 'Tunnel Insights'], ['DO NOT', 'Change URL policy']], [e('br', 'pse', 'GRE', 'Keepalives unanswered', 'bad', { drop: true, call: 'tunnel down', dt: 3 })]),
      s('EVIDENCE: SOURCE IP CHANGED', 'The ISP swapped the public address.', 'Tunnel Insights shows the tunnel down since 08:52. The router now has a new public IP that is not registered.', [2, 7], [['DOWN SINCE', '08:52'], ['REGISTERED IP', '203.0.113.10'], ['CURRENT IP', '203.0.113.77']], [e('br', 'br', 'CHECK', 'WAN IP is not the registered one', 'bad', { call: 'IP changed' }), e('pse', 'nano', 'LOG', 'Tunnel down, last seen 08:52', 'tel')]),
      s('FIX AND PROOF', 'Fail over now, repair after.', 'Move traffic to the backup path, register the new static IP, then bring the primary back.', [2], [['NOW', 'Backup path'], ['FIX', 'Register IP, rebuild GRE'], ['PROOF', 'Tunnel up, bytes both ways']], [e('br', 'pse', 'GRE', 'Tunnel re-established', 'data', { call: 'up' }), e('pse', 'nano', 'LOG', 'Tunnel up', 'tel')]),
    ]),
  ],
}
export default mod
