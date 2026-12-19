import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const gate = (st: [GateState, string][]): Inset => ({ t: 'gates', title: 'DECISION MATRIX', items: ['User group', 'Device posture', 'Session age', 'Access type', 'Result'].map((g, i) => [g, ...(st[i] ?? ['next', 'waiting'])] as [string, GateState, string]) })

const mod: ModuleDefinition = {
  id: 'M11', short: 'ZPA POLICIES', title: 'ZPA Policies', cat: 'POLICY', planes: [1, 3, 5],
  overview: 'ZPA policies ask four questions in turn: who is the user, how healthy is the device, how old is the sign-in, and which kind of access fits. Rules run top down, first match wins, and no match means no access.',
  spec: [
    ['KEY COMPONENTS', 'Access, Client Forwarding, Timeout, Posture, PRA, Browser Access'],
    ['TRAFFIC PATH', 'ZCC microtunnel, PRA portal, or plain browser'],
    ['ADMIN LOCATION', 'ZPA: Policy > Access / Timeout / Client Forwarding. Posture in the ZCC portal'],
    ['KEY PROOF / LOG', 'Diagnostics: policy name that matched, posture result'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['Access Policy: user, group, posture', 'Application bypass / Client Forwarding', 'Timeout Policy: re-auth, force-auth', 'Posture profiles: device trust', 'Privileged Remote Access (PRA) concept, in depth in M22', 'Browser Access: clientless concept'],
  nodes: [
    n('u', 'laptop', 'User', 'Managed laptop', 0, 2, 'green'), n('idp', 'idp', 'IdP', 'Re-auth + groups', 1, 1), n('ext', 'window', 'Contractor', 'Browser only', 1, 3),
    n('se', 'pse', 'Policy Engine', 'ZPA Service Edge', 2, 2), n('pra', 'window', 'PRA Portal', 'RDP, SSH, VNC', 3, 1), n('ac', 'appconn', 'App Connector', 'DC1', 4, 2), n('srv', 'server', 'App Servers', 'Web, SSH, RDP', 5, 1),
  ],
  steps: [
    s('WHO IS ASKING', 'Groups come from SAML or SCIM.', 'The Access Policy is read from the top. The first rule whose conditions all match decides. If nothing matches, access is denied.', [3, 5],
      [['GROUP', 'Finance'], ['RULE', '2 Allow_Finance_SAP'], ['NO MATCH', 'Deny']], [e('u', 'se', 'MTUN', 'Request for SAP-Prod', 'app'), e('se', 'se', 'POLICY', 'Rule 2 candidate: group matches', 'ctl', { call: 'group ok' })], { inset: gate([['pass', 'Finance']]) }),
    s('HOW HEALTHY IS THE DEVICE', 'The client reports facts, the policy judges them.', 'Posture profiles check things such as disk encryption, a domain join, a certificate or a running EDR agent. The result becomes a condition in the rule.', [1, 5],
      [['DISK ENCRYPTION', 'On'], ['EDR', 'Running'], ['TRAP TO AVOID', 'Posture from another OS does not apply']], [e('u', 'se', 'CFG', 'Posture: encrypted, EDR running', 'ctl', { call: 'posture ok', f: [['disk_encryption', 'true', 'Checked by Client Connector.'], ['edr_running', 'true', 'Process and service check.'], ['client_cert', 'valid', 'Issued by the company CA.']] })], { inset: gate([['pass', 'Finance'], ['pass', 'healthy']]) }),
    s('HOW OLD IS THE SIGN-IN', 'Timeout Policy sets how long trust lasts.', 'Sensitive apps can require a fresh sign-in after some hours or after idle time. This is separate from the access rule and has its own order.', [3],
      [['SESSION AGE', '2 h of 8 h'], ['IDLE', '5 min of 30 min'], ['IF EXPIRED', 'Re-authenticate at the IdP']], [e('se', 'se', 'POLICY', 'Timeout: 2 h of 8 h used', 'ctl', { call: '2 h / 8 h' })], { inset: gate([['pass', 'Finance'], ['pass', 'healthy'], ['pass', '2 h / 8 h']]) }),
    s('WHICH KIND OF ACCESS', 'Same app estate, three ways in.', 'A managed laptop gets a microtunnel. An admin session goes through Privileged Remote Access. A contractor with only a browser gets Browser Access for web apps.', [5],
      [['MANAGED', 'ZCC microtunnel'], ['ADMIN', 'PRA: RDP, SSH, VNC'], ['CONTRACTOR', 'Browser Access']], [e('se', 'ac', 'MTUN', 'Allowed: microtunnel', 'app', { call: 'ALLOW' }), e('ac', 'srv', 'TLS', 'SAP session', 'app')], { inset: gate([['pass', 'Finance'], ['pass', 'healthy'], ['pass', '2 h / 8 h'], ['hit', 'ZCC'], ['hit', 'ALLOW']]) }),
  ],
  variantTab: 'OUTCOMES', baseName: 'ZCC MICROTUNNEL',
  variants: [
    mode('a', 'PRA: BASTIONLESS SSH / RDP', 'For administrators and vendors who need a server console. Clientless: module M22 shows the full build and session.', [
      s('OPEN THE PORTAL', 'A console listed as a tile.', 'The admin signs in to the PRA portal and sees only the consoles assigned to them.', [3, 5], [['GROUP', 'Server-Admins'], ['ACCESS TYPE', 'PRA, clientless'], ['JUMP HOST', 'Not needed, but can be a target']], [e('u', 'se', 'TLS', 'Sign in to the PRA portal', 'ctl'), e('se', 'pra', 'POLICY', 'Console DB-01 (SSH) allowed', 'ctl')], { inset: gate([['pass', 'Admins'], ['skip', 'no client'], ['pass', 'fresh'], ['hit', 'PRA']]) }),
      s('SESSION IN THE BROWSER', 'The server sees the connector, not the laptop.', 'The RDP, SSH or VNC session is drawn in the browser. A consoles policy allows clipboard, file transfer and recording. Each item is off until you enable it.', [5], [['VERDICT', 'ALLOW, recorded'], ['CREDENTIALS', 'Prompted, or supplied by policy'], ['PROOF', 'Privileged Sessions page']], [e('pra', 'ac', 'MTUN', 'SSH console to DB-01', 'app', { call: 'SSH' }), e('ac', 'srv', 'SSH', 'TCP 22 from the connector', 'app')], { inset: gate([['pass', 'Admins'], ['skip', 'no client'], ['pass', 'fresh'], ['hit', 'PRA'], ['hit', 'ALLOW']]) }),
    ]),
    mode('b', 'CLIENTLESS BROWSER ACCESS', 'For people who cannot install Client Connector. Web apps only.', [
      s('A PUBLIC NAME, NO OPEN SERVER', 'DNS points at ZPA, not at your data center.', 'The app has a CNAME to ZPA and a web certificate. The contractor opens a normal URL and is sent to the IdP.', [3, 5], [['NEEDS', 'CNAME + certificate'], ['WORKS FOR', 'HTTP and HTTPS'], ['DEVICE POSTURE', 'Not available']], [e('ext', 'se', 'TLS', 'https://timesheet.corp.example', 'app', { call: 'no client' }), e('se', 'idp', 'SAML', 'Sign-in through the browser', 'ctl')], { inset: gate([['pass', 'Contractors'], ['skip', 'no client'], ['pass', 'fresh'], ['hit', 'Browser']]) }),
      s('ONE WEB APP', 'Nothing else is visible.', 'The connector opens the web app. SSH, RDP and thick clients are not possible on this path.', [5], [['VERDICT', 'ALLOW'], ['SCOPE', 'One web app'], ['FOR CONSOLES', 'Use PRA']], [e('se', 'ac', 'MTUN', 'timesheet:443', 'app'), e('ac', 'srv', 'TLS', 'Web app opened', 'app')], { inset: gate([['pass', 'Contractors'], ['skip', 'no client'], ['pass', 'fresh'], ['hit', 'Browser'], ['hit', 'ALLOW']]) }),
    ]),
    mode('c', 'CLIENT FORWARDING BYPASS', 'The client is told not to send an app to ZPA at all.', [
      s('AT THE OFFICE, GO DIRECT', 'Forwarding is decided before access.', 'A Client Forwarding rule bypasses the segment when the user is on the trusted network. The laptop uses the LAN.', [1, 2], [['POLICY', 'Client Forwarding: bypass'], ['CONDITION', 'Trusted network'], ['ACCESS POLICY', 'Never evaluated']], [e('u', 'u', 'POLICY', 'Trusted network: bypass SAP-Prod', 'ctl', { call: 'bypass' })], { inset: gate([['skip', 'not asked'], ['skip', 'not asked'], ['skip', 'not asked'], ['hit', 'bypass']]) }),
      s('DIRECT OVER THE LAN', 'No ZPA log, by design.', 'If the LAN has no route to the app, the user sees a timeout while ZPA looks healthy. Check forwarding before access rules.', [2], [['RESULT', 'Direct'], ['LOG', 'None in ZPA'], ['TRAP TO AVOID', 'Wrong trusted network = dead app at home']], [e('u', 'srv', 'TLS', 'Direct LAN session', 'data', { call: 'direct' })], { inset: gate([['skip', 'not asked'], ['skip', 'not asked'], ['skip', 'not asked'], ['hit', 'bypass'], ['hit', 'DIRECT']]) }),
    ], [n('u', 'laptop', 'User', 'Managed laptop', 0, 2, 'bypassed'), n('se', 'pse', 'Policy Engine', 'Not used', 2, 0), n('srv', 'server', 'App Servers', 'Same LAN', 3, 2)]),
    mode('d', 'DENY: POSTURE FAILED', 'Right user, wrong device.', [
      s('EDR IS STOPPED', 'The group matches and the device does not.', 'The rule needs a running EDR agent. The condition is false, so the rule does not match and the next rules are read.', [1, 5], [['GROUP', 'Finance'], ['POSTURE', 'EDR not running'], ['RULE', 'Not matched']], [e('u', 'se', 'CFG', 'Posture: EDR stopped', 'bad', { call: 'EDR off' }), e('se', 'se', 'POLICY', 'No rule matches: default deny', 'bad')], { inset: gate([['pass', 'Finance'], ['stop', 'EDR off']]) }),
      s('DENY', 'Fix the device, not the rule.', 'Diagnostics names the failed posture. Start the agent, wait for the next posture check and try again.', [5], [['VERDICT', 'DENY'], ['PROOF', 'Posture failed in Diagnostics'], ['TRAP TO AVOID', 'Adding an "any device" rule above it']], [e('se', 'ac', 'MTUN', 'Not set up', 'bad', { drop: true, call: 'DENY' })], { inset: gate([['pass', 'Finance'], ['stop', 'EDR off'], ['skip', 'not read'], ['skip', 'not read'], ['stop', 'DENY']]) }),
    ]),
    mode('e', 'RE-AUTH REQUIRED', 'Everything is right except the age of the sign-in.', [
      s('THE SESSION IS TOO OLD', 'Nine hours, limit eight.', 'The Timeout Policy for this segment has expired. Users report that "only SAP stopped working".', [3], [['AGE', '9 h of 8 h'], ['ZCC SHOWS', 'Authentication required'], ['OTHER APPS', 'May still work']], [e('u', 'se', 'MTUN', 'Request for SAP-Prod', 'app'), e('se', 'u', 'CFG', 'Re-authentication required', 'bad', { call: 're-auth' })], { inset: gate([['pass', 'Finance'], ['pass', 'healthy'], ['stop', '9 h / 8 h']]) }),
      s('SIGN IN AGAIN', 'Fresh assertion, same rule.', 'The user signs in from the ZCC prompt. The session age returns to zero and the app opens.', [3, 5], [['FIX', 'Sign in from ZCC'], ['VERDICT', 'ALLOW'], ['REVIEW', 'Is the timer right for this app?']], [e('u', 'idp', 'SAML', 'Sign-in with MFA', 'ctl'), e('u', 'se', 'SAML', 'New assertion accepted', 'ctl'), e('se', 'ac', 'MTUN', 'Allowed', 'app', { call: 'ALLOW' })], { inset: gate([['pass', 'Finance'], ['pass', 'healthy'], ['pass', '0 h / 8 h'], ['hit', 'ZCC'], ['hit', 'ALLOW']]) }),
    ]),
  ],
}
export default mod
