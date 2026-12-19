import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const pipe = (st: [GateState, string?][]): Inset => ({ t: 'gates', title: 'INSPECTION PIPELINE', items: ['IPS / ATP', 'AV known hash', 'Page Risk', 'Sandbox', 'Isolation'].map((g, i) => [g, ...(st[i] ?? ['next'])] as [string, GateState, string?]) })

const mod: ModuleDefinition = {
  id: 'M7', short: 'THREAT PROTECTION', title: 'Threat Protection: ZIA Security Stack', cat: 'POLICY', planes: [4, 7],
  overview: 'Threat engines work in layers. Known bad content is stopped in line. Unknown files go to a sandbox. Risky pages are scored and can be opened in an isolated browser. One verdict then protects every customer.',
  spec: [
    ['KEY COMPONENTS', 'ATP, AV and antispyware, IPS, Cloud Sandbox, Browser Isolation'],
    ['TRAFFIC PATH', 'Response from the site → PSE engines → user'],
    ['ADMIN LOCATION', 'Policy > Malware Protection, Advanced Threat Protection, Sandbox'],
    ['KEY PROOF / LOG', 'Web Insights: Threat Name, Threat Category. Sandbox report by MD5'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['Advanced Threat Protection (ATP)', 'Malware Protection (AV + antispyware)', 'Cloud Sandbox: file detonation flow', 'IPS signatures', 'Browser Isolation concept', 'Page Risk score logic'],
  nodes: [
    n('u', 'laptop', 'User', 'Download or click', 0, 2, 'green'), n('iso', 'window', 'Isolation', 'Remote browser', 1, 3), n('pse', 'pse', 'Service Edge', 'Threat engines', 2, 2),
    n('sb', 'sandbox', 'Cloud Sandbox', 'Detonation VM', 3, 1), n('intel', 'ca', 'Threat Intel', 'Shared verdicts', 2, 0), n('site', 'saas', 'Website', 'files.example', 4, 2), n('c2', 'server', 'C2 Server', 'Attacker', 4, 0),
  ],
  steps: [
    s('SIGNATURES FIRST', 'Known exploit and botnet patterns stop here.', 'IPS and Advanced Threat Protection compare the request and response with signatures for exploits, phishing, command-and-control and tunnels.', [4],
      [['VERDICT', 'No signature hit'], ['NEXT HOP', 'Malware engines'], ['ATP COVERS', 'C2, phishing, exploits, P2P']], [e('u', 'pse', 'DTLS', 'GET files.example/tool.exe', 'data'), e('site', 'pse', 'TLS', 'Response with executable', 'data')], { inset: pipe([['pass', 'no hit']]) }),
    s('KNOWN HASH? BLOCK INLINE', 'A hash match costs milliseconds.', 'The AV engines check the file hash and content against known malware. A match ends the download at once.', [4],
      [['KNOWN BAD', 'Blocked inline'], ['THIS FILE', 'Unknown'], ['NEEDS', 'SSL inspection to see the file']], [e('pse', 'intel', 'CFG', 'Hash lookup: never seen', 'ctl', { call: 'unknown', f: [['md5', 'e.g. 9f2c…b1', 'Fingerprint of the file.'], ['verdict', 'Unknown', 'Not known good, not known bad.'], ['true_type', 'exe', 'Read from the file header.']] })], { inset: pipe([['pass'], ['pass', 'unknown']]) }),
    s('HOLD AND DETONATE', 'The first user waits so nobody else is hurt.', 'Sandbox policy decides what happens the first time a file is seen: quarantine until a verdict, or allow and scan. Here it is held and copied to a detonation VM.', [4],
      [['FIRST-TIME ACTION', 'Quarantine'], ['USER SEES', 'Please-wait page'], ['TRAP TO AVOID', 'Allow-and-scan lets patient zero through']], [e('pse', 'u', 'TLS', 'File held, analysis page shown', 'data', { call: 'held' }), e('pse', 'sb', 'TLS', 'File sent for detonation', 'data', { call: 'detonate' })], { inset: pipe([['pass'], ['pass', 'unknown'], ['pass'], ['hit', 'analysing']]) }),
    s('WATCH IT RUN', 'Behaviour gives it away.', 'Inside the VM the file calls process injection APIs, adds a registry run key and tries to contact a command server. The attempt is recorded, not completed.', [4],
      [['API CALLS', 'Process injection'], ['REGISTRY', 'Run key added'], ['NETWORK', 'C2 beacon attempt']], [e('sb', 'sb', 'STATE', 'CreateRemoteThread, WriteProcessMemory', 'bad', { call: 'API calls' }), e('sb', 'sb', 'STATE', 'New Run key in the registry', 'bad', { call: 'registry' }), e('sb', 'c2', 'TCP', 'Beacon to the command server', 'bad', { drop: true, call: 'C2 check' })], { inset: { t: 'gauge', title: 'SANDBOX SCORE', value: 92, note: 'Malicious. Injection, persistence and C2 seen together.' } }),
    s('ONE VERDICT FOR ALL', 'The next person is blocked inline.', 'The verdict is shared across the cloud. The same file is now a known hash for every user and every tenant.', [4, 7],
      [['VERDICT', 'Malicious, 92'], ['NEXT TIME', 'Blocked by hash'], ['PROOF', 'Sandbox report']], [e('sb', 'intel', 'CFG', 'Malicious verdict published', 'ctl', { call: 'share' }), e('intel', 'pse', 'CFG', 'Hash blocked on every edge', 'ctl'), e('pse', 'u', 'TLS', 'Download refused', 'bad', { call: 'BLOCK' })], { inset: pipe([['pass'], ['stop', 'now known'], ['pass'], ['stop', 'malicious']]) }),
  ],
  variantTab: 'PATHS', baseName: 'UNKNOWN FILE',
  variants: [
    mode('a', 'KNOWN BAD HASH', 'The short path. No sandbox is needed.', [
      s('HASH MATCH', 'Already in the list.', 'The file was seen before and judged malicious.', [4], [['ENGINE', 'Malware Protection'], ['VERDICT', 'Match'], ['SANDBOX', 'Not used']], [e('site', 'pse', 'TLS', 'Response with a known file', 'data'), e('pse', 'pse', 'POLICY', 'Hash match: Trojan', 'bad', { call: 'known bad' })], { inset: pipe([['pass'], ['stop', 'Trojan'], ['skip'], ['skip'], ['skip']]) }),
      s('BLOCKED INLINE', 'The bytes never reach the laptop.', 'The user sees a block page. The log carries the threat name and category.', [4, 7], [['VERDICT', 'BLOCK'], ['FIELD', 'Threat Name'], ['NEXT', 'Check if the user got it elsewhere']], [e('pse', 'u', 'TLS', 'Block page: malware', 'bad', { call: 'BLOCK', f: [['threat_category', 'Trojan', 'Class of malware.'], ['threat_name', 'Win32.Example.Trojan', 'Invented name for this example.'], ['action', 'Blocked', 'Stopped at the edge.']] })], { inset: pipe([['pass'], ['stop', 'Trojan'], ['skip'], ['skip'], ['skip']]) }),
    ]),
    mode('b', 'RISKY PAGE TO ISOLATION', 'The page is not proven bad, so it is opened somewhere else.', [
      s('SCORE THE PAGE', 'Many weak signals make one number.', 'Page Risk looks at things like hidden frames, obfuscated script, new domains and the server location. The admin sets the threshold that blocks.', [4], [['SCORE', '64 of 100'], ['THRESHOLD', 'Set by admin'], ['SIGNALS', 'New domain, obfuscated script']], [e('u', 'pse', 'DTLS', 'GET new-site.example', 'data'), e('site', 'pse', 'TLS', 'Page with obfuscated script', 'data')], { inset: { t: 'gauge', title: 'PAGE RISK SCORE', value: 64, note: 'Suspicious but not proven malicious. Lower is safer.' } }),
      s('OPEN IT REMOTELY', 'Pixels go to the user, code stays away.', 'Policy sends the session to Browser Isolation. The page runs in a cloud browser and only an image stream reaches the laptop.', [4], [['ACTION', 'Isolate'], ['USER GETS', 'Pixel stream'], ['CAN LIMIT', 'Copy, paste, upload, download']], [e('pse', 'iso', 'CFG', 'Redirect the session to isolation', 'ctl', { call: 'isolate' }), e('iso', 'u', 'TLS', 'Pixel stream, no page code', 'data', { call: 'pixels only' })], { inset: pipe([['pass'], ['pass'], ['hit', '64'], ['skip'], ['hit', 'isolated']]) }),
    ]),
  ],
}
export default mod
