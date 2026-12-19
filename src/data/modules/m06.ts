import type { ModuleDefinition } from '../../types/explorer'
import { e, fault, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M6', short: 'SSL INSPECTION', title: 'SSL / TLS Inspection', cat: 'POLICY', planes: [1, 4],
  overview: 'Most threats and most data travel inside TLS. To read them, the Service Edge holds two separate TLS sessions: one with the client and one with the real server. The client must trust the CA that signs the first one.',
  spec: [
    ['KEY COMPONENTS', 'SSL Inspection policy, Zscaler or custom root CA, exemptions'],
    ['TRAFFIC PATH', 'Client ↔ PSE (leg 1), PSE ↔ server (leg 2)'],
    ['ADMIN LOCATION', 'Policy > SSL Inspection. ZCC app profile installs the root CA'],
    ['KEY PROOF / LOG', 'Web Insights: SSL Inspected = Yes, plus the certificate issuer in the browser'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['Why inspection is needed', 'SSL Inspection policy walkthrough', 'Certificate chain and Zscaler root CA distribution', 'Pinned apps, exemptions, MITM concept', 'Common SSL break / inspect issues'],
  nodes: [
    n('u', 'laptop', 'Client', 'Trusts the root CA', 0, 2, 'green'), n('pse', 'pse', 'Service Edge', 'Two TLS sessions', 2, 2), n('ca', 'ca', 'Signing CA', 'Zscaler root', 2, 0),
    n('nano', 'nanolog', 'Nanolog', 'SSL fields', 3, 3), n('saas', 'saas', 'SaaS Server', 'files.example', 4, 2),
  ],
  steps: [
    s('CLIENT HELLO', 'The host name is visible before anything is decrypted.', 'The client names the site in SNI. The SSL policy uses it, with user, group, location and category, to choose inspect, do not inspect or block.', [1, 4],
      [['VERDICT', 'Inspect'], ['RULE', 'Inspect_Default'], ['READS', 'SNI, category, user, location']], [e('u', 'pse', 'TLS', 'ClientHello, SNI files.example', 'data', { call: 'SNI' }), e('pse', 'pse', 'POLICY', 'SSL rule: Inspect', 'data', { call: 'inspect' })]),
    s('LEG 2: THE REAL SERVER', 'The edge checks the public certificate for you.', 'The edge opens its own TLS session to the server and validates the original certificate. Expired or untrusted certificates can be blocked here.', [4],
      [['ISSUER', 'Public CA'], ['VERDICT', 'Valid chain'], ['SERVER SEES', 'The edge as its client']], [e('pse', 'saas', 'TLS', 'Leg 2 handshake, validates the server', 'data', { call: 'leg 2' }), e('saas', 'pse', 'TLS', 'Original certificate, public CA', 'data', { f: [['subject', 'files.example', 'Name on the real certificate.'], ['issuer', 'Example Public CA', 'Public authority.'], ['validity', 'OK', 'Checked by the edge, not by the laptop.']] })]),
    s('LEG 1: A NEW LEAF', 'Same name, different issuer.', 'The edge creates a certificate for files.example signed by the Zscaler CA, or by your own intermediate. The client accepts it because the root was installed.', [1, 4],
      [['ISSUER', 'Zscaler Intermediate CA'], ['NEEDS', 'Root CA in the trust store'], ['TRAP TO AVOID', 'Firefox and Java may use their own store']], [e('ca', 'pse', 'CFG', 'Signs a leaf for files.example', 'ctl', { call: 'sign leaf' }), e('pse', 'u', 'TLS', 'Leg 1 handshake, re-signed certificate', 'data', { call: 'leg 1', f: [['subject', 'files.example', 'Same name the client asked for.'], ['issuer', 'Zscaler Intermediate Root CA', 'This is the quickest proof of inspection.'], ['trusted', 'Yes', 'Only because the root CA is installed.']] })]),
    s('CLEARTEXT INSIDE THE EDGE', 'This is the only place the content is readable.', 'On both links the payload is ciphertext. In edge memory the request is readable, so malware, DLP and app controls can work.', [4],
      [['ON THE WIRE', 'Opaque'], ['IN THE EDGE', 'POST /upload, invoice.xlsx'], ['ENGINES', 'Threat, sandbox, DLP']], [e('u', 'pse', 'TLS', 'Encrypted upload', 'data', { call: 'ciphertext' }), e('pse', 'pse', 'POLICY', 'POST /upload invoice.xlsx, scanned', 'data', { call: 'readable here', raw: 'POST /upload HTTP/1.1\nHost: files.example\nContent-Type: multipart/form-data\n\nfilename="invoice.xlsx"  (2.1 MB)\n\n-- readable only in edge memory --' }), e('pse', 'saas', 'TLS', 'Encrypted again to the server', 'data', { call: 'ciphertext' })],
      { inset: { t: 'encap', title: 'WHAT EACH OBSERVER CAN READ', rows: [{ label: 'On the wire', segs: [['IP', 20, 'head'], ['TCP', 20, 'head'], ['TLS', 5, 'tunnel'], ['Opaque payload', 620, 'cipher']] }, { label: 'In edge memory', segs: [['IP', 20, 'head'], ['TCP', 20, 'head'], ['TLS', 5, 'tunnel'], ['POST /upload invoice.xlsx', 620, 'plain']] }] } }),
    s('PROVE IT', 'Issuer in the browser, field in the log.', 'Look at the certificate issuer and at the SSL Inspected field. Use both: the issuer shows this session, the log shows the rule.', [7],
      [['FIELD', 'SSL Inspected: Yes'], ['ISSUER', 'Zscaler'], ['SAFE ROLLOUT', 'Pilot group, then categories']], [e('pse', 'nano', 'LOG', 'ssl_inspected=Yes rule=Inspect_Default', 'tel', { f: [['ssl_inspected', 'Yes', 'Whether the payload was opened.'], ['ssl_rule', 'Inspect_Default', 'Rule that made the choice.'], ['server_cert', 'Valid', 'Result of the leg 2 check.']] })]),
  ],
  variants: [
    fault('a', 'CERTIFICATE-PINNED APP BREAK', 'A desktop app refuses to connect, while the same service works in a browser.', [
      s('SYMPTOM: APP FAILS, BROWSER WORKS', 'Only the app is strict about the certificate.', 'The app ships with a fixed list of keys for its server. It receives the Zscaler-signed certificate and closes the session.', [1], [['VERDICT', 'Handshake failure'], ['SCOPE', 'One app, all users'], ['DO NOT', 'Reinstall the root CA']], [e('pse', 'u', 'TLS', 'Re-signed certificate offered', 'data'), e('u', 'pse', 'RST', 'App closes: pin mismatch', 'bad', { call: 'pin mismatch', drop: true })]),
      s('ROOT CAUSE: PINNING', 'The root CA is trusted and it still fails.', 'Pinning ignores the system trust store. No certificate that Zscaler signs can satisfy it.', [4], [['EVIDENCE', 'Client handshake failure in the log'], ['CHECK', 'Vendor documents pinning'], ['TRAP TO AVOID', 'Turning inspection off for everyone']], [e('pse', 'nano', 'LOG', 'Client handshake failed for app.example', 'tel')]),
      s('FIX: NARROW EXEMPTION', 'This host, not the whole category.', 'Add a "do not inspect" rule for the app hosts. The app now sees the original certificate. URL and app control by host name still apply.', [4], [['FIX', 'Do Not Inspect, exact hosts'], ['STILL WORKS', 'Host-based policy'], ['LOST', 'Content scanning for that app']], [e('u', 'pse', 'TLS', 'ClientHello, exempt rule', 'data', { call: 'exempt' }), e('pse', 'saas', 'TLS', 'Passed through, original certificate', 'data', { call: 'end to end' })]),
    ]),
    fault('b', 'MISSING ROOT CA TRUST', 'Every HTTPS site shows a certificate warning on some machines.', [
      s('SYMPTOM: WARNINGS EVERYWHERE', 'All sites, one device group.', 'The browser shows an untrusted issuer error for every inspected site.', [1], [['VERDICT', 'Untrusted issuer'], ['SCOPE', 'New build of laptops'], ['CLUE', 'Exempt sites load normally']], [e('pse', 'u', 'TLS', 'Leaf signed by the Zscaler CA', 'data'), e('u', 'pse', 'RST', 'Issuer not trusted', 'bad', { call: 'untrusted', drop: true })]),
      s('ROOT CAUSE: ROOT NOT INSTALLED', 'The chain ends at a CA the device has never seen.', 'The root was not pushed, or the application keeps its own trust store, as Firefox, Java, Python and Git often do.', [1], [['CHECK', 'Machine trust store'], ['ALSO CHECK', 'App-specific stores'], ['TRAP TO AVOID', 'Telling users to click through']], [e('u', 'u', 'CHECK', 'Zscaler root not in the machine store', 'bad', { call: 'no root CA' })]),
      s('FIX: DISTRIBUTE THE ROOT', 'ZCC, GPO or MDM.', 'Enable certificate install in the ZCC app profile, or push the root with GPO, Intune or Jamf. Then read the issuer on one test machine.', [1, 3], [['FIX', 'Push the root CA'], ['PROOF', 'Padlock, issuer Zscaler'], ['THEN', 'Roll to the group']], [e('ca', 'u', 'CFG', 'Root CA installed by policy', 'ctl'), e('pse', 'u', 'TLS', 'Same leaf, now trusted', 'data', { call: 'trusted' })]),
    ]),
    fault('c', 'EXEMPTION APPLIED', 'Not an error: this is what a deliberate exemption looks like, so you can recognise one in a ticket.', [
      s('BANKING IS EXEMPT', 'Privacy rules win over visibility.', 'The category is set to "do not inspect". The edge passes the handshake through without opening it.', [4], [['RULE', 'Exempt_Finance_Health'], ['ISSUER', 'Original public CA'], ['VERDICT', 'Not inspected']], [e('u', 'pse', 'TLS', 'ClientHello, SNI bank.example', 'data'), e('pse', 'saas', 'TLS', 'Passed through untouched', 'data', { call: 'not inspected' })]),
      s('WHAT YOU GIVE UP', 'A file from here is not scanned.', 'No sandbox, DLP or file control applies inside this session. Keep the list short and give every entry an owner.', [4], [['BLIND', 'File, DLP, URL path'], ['STILL SEEN', 'Host, category, bytes'], ['TRAP TO AVOID', 'Broad exemptions that never expire']], [e('pse', 'pse', 'POLICY', 'Content engines skipped', 'bad', { call: 'opaque' })]),
      s('PROOF IN THE LOG', 'The log says why.', 'SSL Inspected is No, with the rule that decided it. This separates "exempt by design" from "broken".', [7], [['FIELD', 'SSL Inspected: No'], ['RULE', 'Exempt_Finance_Health'], ['REVIEW', 'Owner + expiry date']], [e('pse', 'nano', 'LOG', 'ssl_inspected=No rule=Exempt_Finance_Health', 'tel')]),
    ]),
  ],
}
export default mod
