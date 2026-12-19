import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const GATES = ['Firewall + DNS', 'SSL Inspection', 'Cloud App', 'URL Filter', 'Threat / IPS', 'File Type', 'DLP', 'Bandwidth']
const line = (title: string, st: [GateState, string?][]): Inset => ({ t: 'gates', title, items: GATES.map((g, i) => [g, ...(st[i] ?? ['next'])] as [string, GateState, string?]) })
const P: [GateState] = ['pass']

const mod: ModuleDefinition = {
  id: 'M5', short: 'ZIA POLICIES', title: 'ZIA Policies', cat: 'POLICY', planes: [3, 4],
  overview: 'Outbound web traffic meets the firewall module first and the web module second. Inside each policy, rules are read from the top and the first match wins. Pick a test request to watch which gate stops it.',
  spec: [
    ['KEY COMPONENTS', 'Firewall module, web module, rule order'],
    ['TRAFFIC PATH', 'Firewall → SSL → Cloud App → URL → threat → file → DLP → bandwidth'],
    ['ADMIN LOCATION', 'Policy > URL & Cloud App Control, Firewall, Bandwidth, File Type'],
    ['KEY PROOF / LOG', 'Web Insights: Policy Action + Rule Name. Firewall Insights for other ports'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['URL Filtering: categories, custom URLs, time quotas', 'Cloud App Control: sanctioned / unsanctioned', 'Firewall Control, IPS Control, DNS Control', 'Bandwidth Control', 'File Type Control', 'Policy evaluation order'],
  nodes: [
    n('u', 'laptop', 'User', 'Finance group', 0, 2, 'green'), n('fw', 'box', 'Firewall Module', 'FW, DNS, IPS', 1, 1), n('web', 'pse', 'Web Module', 'On the same PSE', 2, 2),
    n('ca', 'ca', 'Central Authority', 'Rule sets', 2, 0), n('nano', 'nanolog', 'Nanolog', 'Rule hit', 3, 3), n('saas', 'saas', 'Destination', 'Site or SaaS', 4, 2),
  ],
  steps: [
    s('FIREWALL MODULE FIRST', 'Every port passes here, web included.', 'Firewall Control, DNS Control and IPS Control look at address, port, protocol and name. Non-web traffic is finished after this module.', [4],
      [['VERDICT', 'Pass'], ['NEXT HOP', 'Web module (80/443)'], ['TRAP TO AVOID', 'Web allow rule cannot undo a firewall block']], [e('u', 'fw', 'DTLS', 'New session to 443', 'data'), e('fw', 'fw', 'POLICY', 'Firewall rule 4 Allow_Web', 'data', { call: 'rule 4' })], { inset: line('POLICY CONVEYOR, OUTBOUND WEB', [['hit', 'Allow_Web']]) }),
    s('DECRYPT OR NOT', 'What you cannot read, you cannot filter by content.', 'The SSL policy decides if the session is opened. Without decryption, later gates work only with the host name and address.', [4],
      [['VERDICT', 'Inspect'], ['NEXT HOP', 'Cloud App Control'], ['IF SKIPPED', 'No file, DLP or path matching']], [e('fw', 'web', 'POLICY', 'Session handed to the web module', 'data'), e('web', 'web', 'POLICY', 'SSL rule Inspect_Default', 'data', { call: 'inspect' })], { inset: line('POLICY CONVEYOR, OUTBOUND WEB', [P, ['hit', 'Inspect']]) }),
    s('CLOUD APP BEFORE URL', 'An explicit app allow skips URL Filtering by default.', 'Cloud App Control knows actions such as view, upload and share. If it allows the app, the URL Filtering rules are not read unless cascading is turned on.', [4],
      [['VERDICT', 'Allow: view only'], ['NEXT HOP', 'Threat engines'], ['TRAP TO AVOID', 'URL block ignored because the app rule allowed it']], [e('web', 'web', 'POLICY', 'Cloud App rule 2: allow, upload blocked', 'data', { call: 'first match' })], { inset: line('POLICY CONVEYOR, OUTBOUND WEB', [P, P, ['hit', 'Allow view'], ['skip', 'not read']]) }),
    s('CONTENT GATES', 'Threat, file type, then data.', 'The remaining engines read the content. File Type Control blocks by true type, not by extension. DLP looks for sensitive data on the way out.', [4],
      [['VERDICT', 'Clean'], ['NEXT HOP', 'Bandwidth Control'], ['RULE ORDER', 'Lowest number that matches wins']], [e('web', 'web', 'POLICY', 'IPS, file type and DLP: no match', 'data')], { inset: line('POLICY CONVEYOR, OUTBOUND WEB', [P, P, P, ['skip'], P, P, P]) }),
    s('SHAPE AND SEND', 'Bandwidth Control limits a class instead of blocking it.', 'Classes such as streaming get a ceiling, and business apps get a guaranteed share. It works per location with a known bandwidth.', [4, 7],
      [['VERDICT', 'Allowed'], ['PROOF', 'Rule name in Web Insights'], ['SCOPE', 'Location bandwidth class']], [e('web', 'saas', 'TLS', 'Sent in class Business', 'data', { call: 'ALLOW' }), e('web', 'nano', 'LOG', 'action=Allowed rule=CloudApp_2', 'tel')], { inset: line('POLICY CONVEYOR, OUTBOUND WEB', [P, P, P, ['skip'], P, P, P, ['hit', 'Business']]) }),
  ],
  variantTab: 'TEST A REQUEST', baseName: 'NORMAL WEB',
  variants: [
    mode('a', 'GAMBLING SITE', 'A site in a blocked URL category. No cloud app rule matches it.', [
      s('NO APP RULE', 'Cloud App Control has nothing to say.', 'The site is not a known cloud app, so evaluation continues to URL Filtering.', [4], [['INPUT', 'bets.example'], ['GATE', 'Cloud App'], ['RESULT', 'No match']], [e('u', 'fw', 'DTLS', 'bets.example', 'data'), e('fw', 'web', 'POLICY', 'Firewall passes 443', 'data')], { inset: line('bets.example', [P, P, ['pass', 'no match']]) }),
      s('CATEGORY BLOCK', 'Rule 3 matches and reading stops.', 'The category Gambling is blocked for everyone. The user gets the block page with the rule reason.', [4], [['VERDICT', 'BLOCK'], ['RULE', '3 Block_Gambling'], ['PROOF', 'Policy Action: Not allowed']], [e('web', 'u', 'TLS', 'Block page, category Gambling', 'bad', { call: 'BLOCK' }), e('web', 'nano', 'LOG', 'action=Blocked rule=Block_Gambling', 'tel', { f: [['url', 'bets.example', 'Requested host.'], ['url_category', 'Gambling', 'Category at request time.'], ['action', 'Blocked', 'Final decision.'], ['rule', 'Block_Gambling', 'First rule that matched.']] })], { inset: line('bets.example', [P, P, ['pass', 'no match'], ['stop', 'BLOCK']]) }),
    ]),
    mode('b', 'STREAMING QUOTA', 'Streaming is allowed, but only for a set time per day.', [
      s('ALLOWED WITH A LIMIT', 'The rule matches and the clock runs.', 'URL Filtering can attach a daily time or volume quota to an allowed category.', [4], [['INPUT', 'video.example'], ['RULE', '7 Streaming_60min'], ['USED', '60 of 60 min']], [e('u', 'fw', 'DTLS', 'video.example', 'data'), e('fw', 'web', 'POLICY', 'Firewall passes 443', 'data')], { inset: line('video.example', [P, P, ['pass', 'no match'], ['hit', '60 / 60 min']]) }),
      s('QUOTA REACHED', 'Same rule, new result.', 'Once the quota is used up, the next request is refused until the reset. It looks like a random block unless you read the rule.', [4], [['VERDICT', 'QUOTA'], ['RESETS', 'Daily'], ['TRAP TO AVOID', 'Calling it an outage']], [e('web', 'u', 'TLS', 'Daily time quota exceeded', 'bad', { call: 'QUOTA' }), e('web', 'nano', 'LOG', 'action=Blocked reason=quota', 'tel')], { inset: line('video.example', [P, P, ['pass', 'no match'], ['stop', 'QUOTA']]) }),
    ]),
    mode('c', 'EXE DOWNLOAD', 'An executable hidden behind a .pdf name.', [
      s('SITE IS FINE', 'The host passes every name-based gate.', 'The URL category is allowed, so the request goes out.', [4], [['INPUT', 'files.example/invoice.pdf'], ['GATES', 'App, URL'], ['RESULT', 'Pass']], [e('u', 'fw', 'DTLS', 'GET files.example/invoice.pdf', 'data'), e('fw', 'web', 'POLICY', 'Pass', 'data'), e('web', 'saas', 'TLS', 'Request forwarded', 'data')], { inset: line('files.example', [P, P, ['pass', 'no match'], P]) }),
      s('TRUE TYPE SAYS EXE', 'The bytes decide, not the name.', 'File Type Control reads the file header. Executables from uncategorised sites are blocked for this group.', [4], [['VERDICT', 'BLOCK'], ['TRUE TYPE', 'Windows executable'], ['NEEDS', 'SSL inspection']], [e('saas', 'web', 'TLS', 'Body starts with an EXE header', 'bad'), e('web', 'u', 'TLS', 'Blocked: file type', 'bad', { call: 'BLOCK' })], { inset: line('files.example', [P, P, ['pass', 'no match'], P, P, ['stop', 'EXE']]) }),
    ]),
    mode('d', 'SSH TO THE INTERNET', 'Not web traffic, so the web module never sees it.', [
      s('FIREWALL DECIDES ALONE', 'Port 22 ends in the first module.', 'Non-web traffic is judged by the firewall module only. Looking in Web Insights for it wastes time.', [4], [['VERDICT', 'BLOCK'], ['RULE', 'Default firewall rule'], ['PROOF', 'Firewall Insights']], [e('u', 'fw', 'DTLS', 'TCP 22 to 192.0.2.80', 'data'), e('fw', 'u', 'RST', 'Dropped by the default rule', 'bad', { call: 'BLOCK' })], { inset: line('TCP 22', [['stop', 'port 22'], ['skip'], ['skip'], ['skip'], ['skip'], ['skip'], ['skip'], ['skip']]) }),
      s('ALLOW NARROWLY', 'One group, one address, one port.', 'Add a rule above the default for the admin group and the exact destination. Then test again and read the rule name.', [3, 4], [['FIX', 'Scoped allow above default'], ['VERDICT', 'ALLOW'], ['PROOF', 'New rule name in the log']], [e('ca', 'fw', 'CFG', 'Rule 6 Admin_SSH activated', 'ctl'), e('u', 'fw', 'DTLS', 'TCP 22, retry', 'data'), e('fw', 'saas', 'SSH', 'Allowed by Admin_SSH', 'data', { call: 'ALLOW' })], { inset: line('TCP 22', [['hit', 'Admin_SSH'], ['skip'], ['skip'], ['skip'], ['skip'], ['skip'], ['skip'], ['skip']]) }),
    ]),
    mode('e', 'SOFTWARE UPDATE STORM', 'Nobody is blocked, but the branch link is full.', [
      s('A BIG DOWNLOAD STARTS', 'Allowed by policy, harmful to the link.', 'Two hundred laptops pull the same update at nine in the morning.', [4], [['INPUT', 'updates.example'], ['GATES', 'All pass'], ['RISK', 'Voice and SaaS starve']], [e('u', 'fw', 'DTLS', 'Large download', 'data'), e('fw', 'web', 'POLICY', 'Pass', 'data')], { inset: line('updates.example', [P, P, P, P, P, P, P]) }),
      s('CAPPED, NOT BLOCKED', 'The class gets a ceiling.', 'Bandwidth Control limits the Large Files class to a share of the location bandwidth while Business Apps keep their minimum.', [4], [['VERDICT', 'BANDWIDTH CAP'], ['CLASS', 'Large Files, max 20%'], ['NEEDS', 'Location bandwidth set']], [e('web', 'saas', 'TLS', 'Class Large Files, capped', 'data', { call: 'CAP 20%' })], { inset: line('updates.example', [P, P, P, P, P, P, P, ['hit', 'CAP 20%']]) }),
    ]),
  ],
}
export default mod
