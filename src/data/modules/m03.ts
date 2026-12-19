import type { ModuleDefinition } from '../../types/explorer'
import { e, fault, mode, n, s } from '../dsl'

const assertion = `<saml:Assertion ID="_e.g.-7f31" IssueInstant="2026-01-12T09:14:05Z">
  <saml:Issuer>https://idp.corp.example/app/zscaler</saml:Issuer>
  <saml:Subject>
    <saml:NameID>a.rao@corp.example</saml:NameID>
  </saml:Subject>
  <saml:Conditions NotBefore="09:13:05Z" NotOnOrAfter="09:19:05Z"/>
  <saml:AttributeStatement>
    <saml:Attribute Name="displayName">Asha Rao</saml:Attribute>
    <saml:Attribute Name="department">Finance</saml:Attribute>
    <saml:Attribute Name="memberOf">Finance;SAP-Users</saml:Attribute>
  </saml:AttributeStatement>
  <ds:Signature>e.g. signature value</ds:Signature>
</saml:Assertion>`

const mod: ModuleDefinition = {
  id: 'M3', short: 'IDENTITY & SAML', title: 'Identity & Authentication (ZIA + ZPA)', cat: 'CORE', planes: [1, 3],
  overview: 'Policy needs a user. Zscaler learns the user from your identity provider through SAML, keeps groups fresh through SCIM, and reuses the session so people are not asked on every request.',
  spec: [
    ['KEY COMPONENTS', 'IdP, SAML SP and ACS at Zscaler, SCIM, ZIdentity'],
    ['TRAFFIC PATH', 'User ↔ Zscaler ↔ IdP, always through the browser'],
    ['ADMIN LOCATION', 'Administration > Authentication Settings / IdP Configuration'],
    ['KEY PROOF / LOG', 'One successful assertion with NameID and groups'],
    ['CERT EXAM', 'ZDTA'],
  ],
  topics: ['User auth methods: Hosted DB, SAML, Kerberos', 'IdP integration: Azure AD (Entra ID), Okta, Ping', 'SAML SSO flow: assertion walkthrough', 'SCIM provisioning concept', 'ZIdentity overview'],
  nodes: [
    n('u', 'laptop', 'User Browser', 'a.rao', 0, 2), n('idp', 'idp', 'IdP', 'Entra / Okta / Ping', 1, 1), n('sp', 'pse', 'Zscaler SP', 'ZIA or ZPA', 2, 2),
    n('ca', 'ca', 'User Store', 'Groups + dept', 3, 1), n('saas', 'saas', 'Application', 'www.example.com', 4, 2),
  ],
  steps: [
    s('REQUEST WITHOUT A SESSION', 'No cookie means no user, so sign-in starts.', 'The user opens a site. Zscaler sees no valid session and cannot pick a user policy yet. Hosted DB and Kerberos are other ways to answer the same question.', [1],
      [['VERDICT', 'Authentication required'], ['NEXT HOP', 'IdP through a redirect'], ['METHODS', 'Hosted DB, SAML, Kerberos']], [e('u', 'sp', 'TLS', 'GET www.example.com, no session cookie', 'ctl', { call: 'who are you?' })]),
    s('302 TO THE IDP', 'The browser carries the message between both sides.', 'Zscaler, as service provider, replies with a redirect that contains a SAML request. Zscaler and the IdP do not talk directly in this flow.', [3],
      [['VERDICT', 'Redirect'], ['NEXT HOP', 'IdP sign-in page'], ['MUST BE TRUE', 'IdP reachable without Zscaler auth']], [e('sp', 'u', 'SAML', '302 redirect with SAMLRequest', 'ctl', { call: '302' }), e('u', 'idp', 'SAML', 'AuthnRequest, then password and MFA', 'ctl', { call: 'sign in + MFA' })]),
    s('THE ASSERTION', 'A signed statement: this is the user, these are the groups.', 'The IdP returns signed XML. Zscaler reads the login name and mapped attributes. A missing group attribute is the usual cause of "right user, wrong policy".', [3],
      [['NAMEID', 'a.rao@corp.example'], ['GROUPS', 'Finance, SAP-Users'], ['TRAP TO AVOID', 'Clock skew: assertion not yet valid or expired']],
      [e('idp', 'u', 'SAML', 'SAML assertion issued and signed', 'ctl', { call: 'assertion XML', raw: assertion, f: [['NameID', 'a.rao@corp.example', 'Becomes the login name. Must match the Zscaler user.'], ['memberOf', 'Finance;SAP-Users', 'Mapped to groups used in rules.'], ['department', 'Finance', 'Mapped to department.'], ['NotOnOrAfter', '09:19:05Z', 'After this time the assertion is refused.']] })]),
    s('POST TO THE ACS', 'The signature is checked before the name is trusted.', 'The browser posts the assertion to the Assertion Consumer Service at Zscaler. The signature is checked with the IdP certificate that was uploaded during setup.', [3],
      [['VERDICT', 'Signature valid'], ['NEXT HOP', 'User store'], ['TRAP TO AVOID', 'IdP certificate rotated but not uploaded']], [e('u', 'sp', 'SAML', 'POST SAMLResponse to the ACS URL', 'ctl', { call: 'ACS' }), e('sp', 'ca', 'CFG', 'Match user, update groups and department', 'ctl')]),
    s('SESSION AND POLICY', 'From here every log line has a name.', 'Zscaler sets a session and sends the browser back to the page it wanted. The user and groups now select the policy.', [3, 4],
      [['VERDICT', 'Signed in'], ['NEXT HOP', 'Application'], ['PROOF', 'User column filled in Web Insights']], [e('sp', 'u', 'TLS', 'Session cookie set, back to the site', 'ctl'), e('sp', 'saas', 'TLS', 'Request continues as a.rao', 'data')]),
  ],
  variants: [
    fault('a', 'SAML LOOP', 'After ZCC is installed, the browser bounces between Zscaler and the IdP and never finishes. The sign-in traffic itself is stuck in the broken path.', [
      s('SYMPTOM: ENDLESS REDIRECTS', 'The address bar flips and the page never loads.', 'Zscaler sends the browser to the IdP. The browser tries to reach it through the same unauthenticated Zscaler path and is sent to the IdP again.', [1, 3],
        [['VERDICT', 'Loop'], ['SCOPE', 'All users on the new forwarding profile'], ['DO NOT', 'Reset the password']], [e('u', 'sp', 'DTLS', 'IdP sign-in page forced into the tunnel', 'bad', { call: 'IdP via tunnel' }), e('sp', 'u', 'SAML', '302 to the IdP again', 'bad', { call: '302, again' })]),
      s('ROOT CAUSE: IDP IS NOT EXEMPT', 'You cannot sign in through a door that needs a sign-in.', 'The IdP and ACS names are not in the authentication bypass, SSL exemption and forwarding bypass. The request never reaches the IdP, so no assertion is issued.', [2, 3],
        [['CHECK', 'IdP host in bypass lists'], ['EVIDENCE', 'No sign-in event at the IdP'], ['TRAP TO AVOID', 'Adding a URL allow rule']], [e('sp', 'idp', 'TLS', 'No valid session for this request', 'bad', { drop: true, call: 'never arrives' })]),
      s('FIX: EXEMPT THE IDP', 'Let identity go direct, then close everything else again.', 'Add the IdP names to the authentication exemption and forwarding bypass. Confirm one clean assertion, then return the rest of SaaS to inspection.', [2, 3],
        [['FIX', 'IdP + ACS exempt'], ['PROOF', 'One successful SAML in logs'], ['THEN', 'SaaS back on inspect']], [e('u', 'idp', 'SAML', 'Direct to the IdP, MFA completes', 'ctl', { call: 'exempt, direct' }), e('u', 'sp', 'SAML', 'Assertion accepted at the ACS', 'ctl', { call: 'signed in', raw: assertion }), e('sp', 'saas', 'TLS', 'SaaS inspected again', 'data')]),
    ]),
    mode('b', 'SCIM BACKGROUND SYNC', 'SCIM is a separate lane. It keeps users and groups current even when nobody signs in.', [
      s('HR REMOVES A USER', 'The change starts at the source.', 'An account is disabled in the directory. With SAML alone, Zscaler would learn this only at the next sign-in.', [3], [['TRIGGER', 'Account disabled'], ['SAML ONLY', 'Stale until next login'], ['SCIM', 'Pushed on the sync cycle']], [e('idp', 'idp', 'STATE', 'a.rao disabled, removed from SAP-Users', 'ctl')]),
      s('PUSH TO ZSCALER', 'The IdP calls the SCIM API.', 'The IdP sends the change over HTTPS with a bearer token. No browser is involved.', [3], [['METHOD', 'SCIM 2.0 PATCH'], ['AUTH', 'Bearer token'], ['TRAP TO AVOID', 'Expired token, silent sync stop']], [e('idp', 'ca', 'SCIM', 'PATCH /Users/e.g.-1182 active=false', 'ctl', { call: 'SCIM', raw: 'PATCH /scim/Users/e.g.-1182\n{\n  "Operations": [\n    { "op": "replace", "path": "active", "value": false }\n  ]\n}' })]),
      s('POLICY FOLLOWS', 'Group rules stop matching.', 'Rules based on SAP-Users no longer match this user. ZIdentity centralises this identity service across Zscaler products for admins and users.', [3], [['VERDICT', 'Access removed'], ['ZIDENTITY', 'One identity service for all products'], ['PROOF', 'User shown as disabled']], [e('ca', 'sp', 'CFG', 'User and group change reaches the edge', 'ctl')]),
    ]),
  ],
}
export default mod
