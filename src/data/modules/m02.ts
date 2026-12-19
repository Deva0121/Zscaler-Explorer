import type { ModuleDefinition } from '../../types/explorer'
import { e, n, s } from '../dsl'

const mod: ModuleDefinition = {
  id: 'M2', short: 'ZIA ARCHITECTURE', title: 'ZIA Architecture Deep Dive', cat: 'CORE', planes: [3, 4, 7],
  overview: 'ZIA splits its work into three planes. The Central Authority holds policy, the Service Edge enforces it, and Nanolog stores the result. Follow one request from a branch user through all three.',
  spec: [
    ['KEY COMPONENTS', 'CA, Public Service Edge (PSE), Nanolog cluster'],
    ['TRAFFIC PATH', 'Branch → PSE → internet. Policy and logs use separate paths'],
    ['ADMIN LOCATION', 'Administration > Location Management, Company Profile'],
    ['KEY PROOF / LOG', 'Web Insights: Location, Data Center, Rule Name'],
    ['CERT EXAM', 'ZDTA'],
  ],
  topics: ['CA, PSE and Nanolog clusters', 'How a request flows through ZIA: packet walkthrough', 'Sub-clouds, Service Edges, trust pools', 'ZIA Admin Portal tour', 'Company profile, locations, sub-locations'],
  nodes: [
    n('u', 'laptop', 'Branch User', '10.20.4.31', 0, 2), n('br', 'branch', 'Branch Edge', 'GRE source IP', 1, 3), n('pse', 'pse', 'PSE', 'Chicago DC', 2, 2),
    n('ca', 'ca', 'Central Authority', 'Control plane', 2, 0), n('nano', 'nanolog', 'Nanolog', 'Logging plane', 3, 3), n('saas', 'saas', 'Internet', 'www.example.com', 4, 2), n('adm', 'window', 'Admin Portal', 'Reports + policy', 4, 0),
  ],
  steps: [
    s('ADMIN SAVES AND ACTIVATES', 'A saved change does nothing until it is activated.', 'Policy is written in the admin portal and held by the Central Authority. Activation publishes it to the edges.', [3],
      [['VERDICT', 'Policy version published'], ['NEXT HOP', 'Central Authority'], ['TRAP TO AVOID', 'Saved but never activated']],
      [e('adm', 'ca', 'API', 'Save rule, then Activate', 'ctl', { call: 'activate', f: [['admin', 'netops@corp.example', 'Who made the change, for the audit log.'], ['change', 'URL rule 12 added', 'The object that was edited.'], ['state', 'Activated', 'Until this shows, edges keep the old policy.']] })]),
    s('BRANCH SENDS THE REQUEST', 'The tunnel carries the private source address.', 'The branch edge wraps user traffic in GRE. The private address survives inside the tunnel, which is what makes sub-locations possible.', [2],
      [['VERDICT', 'Forwarded'], ['NEXT HOP', 'PSE virtual IP'], ['KEEP', 'Inner source 10.20.4.31, no NAT']],
      [e('u', 'br', 'TLS', 'www.example.com via default gateway', 'data'), e('br', 'pse', 'GRE', 'Inner IP packet inside GRE', 'data', { call: 'GRE' })]),
    s('MATCH THE LOCATION', 'Public IP picks the location, private IP picks the sub-location.', 'The PSE recognises the tunnel source as the Chicago branch. The inner address falls in 10.20.4.0/24, so the Guest or Staff sub-location rules can apply.', [4],
      [['LOCATION', 'CHI-Branch by 203.0.113.10'], ['SUB-LOCATION', 'CHI-Staff by 10.20.4.0/24'], ['TRAP TO AVOID', 'NAT before the tunnel hides sub-locations']],
      [e('pse', 'pse', 'CHECK', 'Location CHI-Branch, sub-location CHI-Staff', 'data', { call: 'CHI-Staff', f: [['tunnel_source', '203.0.113.10', 'Registered to one location.'], ['inner_source', '10.20.4.31', 'Compared with sub-location ranges.'], ['auth', 'Enforced', 'Locations decide if sign-in is required.'], ['xff', 'Disabled', 'Only needed behind an on-prem proxy.']] })],
      { inset: { t: 'gates', title: 'LOCATION MATCH', items: [['Tunnel source', 'hit', '203.0.113.10'], ['Location', 'hit', 'CHI-Branch'], ['Guest 10.20.9.0/24', 'skip', 'no match'], ['Staff 10.20.4.0/24', 'hit', 'match'], ['Other', 'skip', 'catch-all']] } }),
    s('FETCH USER POLICY', 'The edge asks once, then remembers.', 'If this edge has not seen the user lately it asks the Central Authority for the user and policy, then caches the answer. Customer web content does not go to the CA.', [3, 4],
      [['VERDICT', 'Policy cached'], ['NEXT HOP', 'Policy engine on the PSE'], ['TRAP TO AVOID', 'Thinking user traffic flows through the CA']],
      [e('pse', 'ca', 'CFG', 'Policy lookup for a.rao', 'ctl'), e('ca', 'pse', 'CFG', 'User, group, department, rules', 'ctl')]),
    s('INSPECT, THEN FORWARD', 'One scan feeds every engine.', 'The PSE scans the content once and all engines read the same result. If allowed, it opens a fresh session to the site from a Zscaler address.', [4],
      [['VERDICT', 'Allowed'], ['NEXT HOP', 'Origin server'], ['SITE SEES', 'A Zscaler egress IP']],
      [e('pse', 'saas', 'TLS', 'GET www.example.com from a Zscaler IP', 'data', { call: 'new session' }), e('saas', 'pse', 'TLS', '200 OK, scanned on the way back', 'data')]),
    s('LOG AND REPORT', 'Logs leave the edge compressed and are read from Nanolog.', 'Nanolog keeps the transaction and answers portal queries. Sub-clouds are custom subsets of edges for a tenant, useful when traffic must use certain data centers.', [7],
      [['VERDICT', 'Searchable in Insights'], ['FIELDS', 'User, location, rule, action'], ['SUB-CLOUD', 'A chosen subset of data centers']],
      [e('pse', 'nano', 'LOG', 'Compressed transaction record', 'tel'), e('nano', 'adm', 'API', 'Web Insights query result', 'tel', { f: [['user', 'a.rao@corp.example', 'Authenticated user.'], ['location', 'CHI-Staff', 'Sub-location matched earlier.'], ['data_center', 'Chicago', 'Edge that handled the request.'], ['action', 'Allowed', 'Final decision.'], ['rule', 'Web_Default', 'First rule that matched.']] })]),
  ],
}
export default mod
