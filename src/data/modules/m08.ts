import type { ModuleDefinition } from '../../types/explorer'
import { e, mode, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M8', short: 'DLP & CASB', title: 'Data Protection: DLP & CASB', cat: 'POLICY', planes: [4, 7],
  overview: 'Inline DLP stops sensitive data while it is leaving. Out-of-band CASB finds sensitive data that is already sitting in SaaS. They share dictionaries and engines but answer different questions.',
  spec: [
    ['KEY COMPONENTS', 'Dictionaries, engines, EDM, IDM, SaaS connectors, ICAP'],
    ['TRAFFIC PATH', 'Inline: user → PSE → SaaS. Out of band: API → SaaS at rest'],
    ['ADMIN LOCATION', 'Policy > Data Loss Prevention, SaaS Security API'],
    ['KEY PROOF / LOG', 'DLP fields in Web Insights, SaaS Security logs'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['DLP engines, dictionaries, EDM, IDM', 'Inline DLP vs out-of-band CASB', 'DLP policy structure', 'File fingerprinting basics', 'ICAP / DLP integrations'],
  nodes: [
    n('u', 'laptop', 'User', 'Uploads a file', 0, 2, 'green'), n('idx', 'server', 'Index Tool', 'EDM / IDM hashes', 1, 1), n('pse', 'pse', 'Service Edge', 'DLP engines', 2, 2),
    n('icap', 'box', 'DLP Server', 'External, ICAP', 1, 3), n('casb', 'window', 'SaaS API Scan', 'Out of band', 3, 1), n('aud', 'siem', 'Auditor', 'Incident + evidence', 3, 3), n('saas', 'saas', 'SharePoint / Box', 'Files at rest', 4, 2),
  ],
  steps: [
    s('DICTIONARY, THEN ENGINE', 'A dictionary finds patterns, an engine decides what counts.', 'A dictionary looks for things like card numbers or key phrases. An engine combines dictionaries with logic, for example "more than 10 cards AND the word confidential".', [3, 4],
      [['DICTIONARY', 'Card numbers, Luhn checked'], ['ENGINE', 'Cards > 10 AND phrase'], ['RULE', 'Engine + user + destination + action']], [e('pse', 'pse', 'CONFIG', 'Engine PCI_Export loaded', 'ctl', { call: 'engine' })]),
    s('FINGERPRINTS: EDM AND IDM', 'Your own data, stored only as hashes.', 'Exact Data Match indexes rows from a table, such as customer records. Indexed Document Match fingerprints whole forms. The index tool sends hashes, not the data.', [3],
      [['EDM', 'Rows and columns'], ['IDM', 'Document templates'], ['LEAVES THE SITE', 'Hashes only']], [e('idx', 'pse', 'API', 'Hashes of customer table, no raw data', 'ctl', { call: 'hashes', f: [['template', 'Customers_EDM', 'Indexed table.'], ['primary_field', 'account_no', 'The field that must match first.'], ['rows', '48,210', 'Rows indexed.']] })]),
    s('INLINE: CATCH THE UPLOAD', 'Stopped before it leaves.', 'A user uploads a spreadsheet to a personal drive. The edge opens the file, finds 48 customer rows and matches the EDM template.', [4],
      [['MATCH', 'Customers_EDM, 48 rows'], ['NEEDS', 'SSL inspection'], ['ACTION', 'Block']], [e('u', 'pse', 'DTLS', 'Upload customers.xlsx', 'data'), e('pse', 'pse', 'POLICY', 'EDM match: 48 rows', 'bad', { call: '48 rows' }), e('pse', 'saas', 'TLS', 'Upload blocked', 'bad', { drop: true, call: 'BLOCK' })]),
    s('TELL THE RIGHT PERSON', 'An incident needs an owner and evidence.', 'The auditor receives a notification. If an external DLP server is used, the edge passes the content over ICAP so existing workflows keep working.', [7],
      [['ICAP', 'Copy to the external DLP server'], ['AUDITOR', 'Gets rule, user, file'], ['TRAP TO AVOID', 'Sending evidence over open email']], [e('pse', 'icap', 'ICAP', 'Transaction passed to the external DLP', 'tel', { call: 'ICAP' }), e('pse', 'aud', 'LOG', 'Incident: user, rule, file name', 'tel')]),
    s('OUT OF BAND: LOOK AT REST', 'Finds what was there before you arrived.', 'The SaaS API scan reads files already stored and checks how they are shared. It can remove a public link, but it acts after the fact.', [4],
      [['SEES', 'Existing files, sharing'], ['ACTS', 'Minutes later, not in line'], ['USE BOTH', 'Inline for exit, API for history']], [e('casb', 'saas', 'API', 'Scan stored files', 'data', { call: 'API scan' }), e('saas', 'casb', 'API', 'Public link on payroll.xlsx', 'bad', { call: 'public link' }), e('casb', 'saas', 'API', 'Public link removed', 'data')]),
  ],
  variantTab: 'MODES', baseName: 'FULL PICTURE',
  variants: [
    mode('a', 'INLINE DLP', 'Real time, in the path of the upload.', [
      s('UPLOAD STARTS', 'The edge is in the path.', 'The file passes through the edge, so it can be read and stopped.', [4], [['TIMING', 'Real time'], ['SEES', 'Data in motion'], ['MISSES', 'Files already stored']], [e('u', 'pse', 'DTLS', 'Upload customers.xlsx', 'data', { call: 'in motion' })]),
      s('MATCH AND BLOCK', 'The file never arrives.', 'The engine matches and the session ends with a notice to the user.', [4], [['VERDICT', 'BLOCK'], ['MATCH', 'PCI dictionary + EDM'], ['PROOF', 'DLP engine name in the log']], [e('pse', 'saas', 'TLS', 'Stopped at the edge', 'bad', { drop: true, call: 'BLOCK' }), e('pse', 'u', 'TLS', 'Notice: sensitive data', 'bad')]),
    ]),
    mode('b', 'OUT-OF-BAND CASB', 'Works through the SaaS vendor API, with no change to user traffic.', [
      s('CONNECT THE TENANT', 'An API grant, not a tunnel.', 'An admin authorises the connector in SharePoint, Google Drive or Box.', [3], [['TIMING', 'After the fact'], ['SEES', 'Files at rest, sharing'], ['MISSES', 'Unsanctioned apps']], [e('casb', 'saas', 'API', 'Authorised read of the tenant', 'ctl', { call: 'OAuth' })]),
      s('FIND AND REPAIR', 'Change sharing, quarantine or report.', 'The scan finds a payroll file with a public link and removes the link. The incident goes to the auditor.', [4, 7], [['FOUND', 'payroll.xlsx, public link'], ['ACTION', 'Remove sharing'], ['PROOF', 'SaaS Security log']], [e('saas', 'casb', 'API', 'payroll.xlsx is public', 'bad'), e('casb', 'saas', 'API', 'Sharing removed', 'data'), e('casb', 'aud', 'LOG', 'Incident recorded', 'tel')]),
    ]),
  ],
}
export default mod
