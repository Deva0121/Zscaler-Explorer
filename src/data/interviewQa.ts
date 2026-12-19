import type { QaCard } from '../types/explorer'

export const QA: QaCard[] = [
  {
    id: 'Q1', q: 'ZIA vs ZPA vs ZDX in one breath', level: 'L1', topics: ['ZIA', 'ZPA', 'ZDX'], links: ['M1'],
    slots: [
      { kind: 'Direct', text: 'ZIA inspects internet and SaaS. ZPA connects a user to a private app without a VPN. ZDX tells you where the session is slow.' },
      { kind: 'Evidence', text: 'ZIA Web Insights vs ZPA Diagnostics vs ZDX hop chart.' },
      { kind: 'Weak', text: '"All Zscaler products."' },
      { kind: 'Strong', text: 'Name the ticket type first.' },
    ],
  },
  {
    id: 'Q2', q: 'User says Zscaler is blocking Outlook. First check?', level: 'L3', topics: ['ZIA', 'SAML'], links: ['M20'],
    slots: [
      { kind: 'Direct', text: 'Web Insights for that user + URL. Read action, rule, SSL, location. Do not add an allow first.' },
      { kind: 'Trap', text: 'If IdP / ACS is forced through a broken tunnel, you get a login loop. Exempt IdP first.' },
    ],
  },
  {
    id: 'Q3', q: 'ZPA app unreachable, ZCC is green', level: 'L3', topics: ['ZPA', 'ZCC', 'CONNECTORS'], links: ['M9', 'M10'],
    slots: [
      { kind: 'Direct', text: 'Green ZCC is not an app path. Check application segment (FQDN + port), connector group health, DNS from the connector LAN, access policy.' },
      { kind: 'Trap', text: 'Reinstalling ZCC does not fix a dead App Connector.' },
    ],
  },
  {
    id: 'Q4', q: 'What is ZPX / Private Service Edge?', level: 'L1', topics: ['ZPX', 'ZIA', 'ZPA'], links: ['M15'],
    slots: [
      { kind: 'Direct', text: 'A customer-hosted Service Edge when public Zscaler edges are not allowed or not close. It still talks to Zscaler control plane. It is not an App Connector and not a Branch Connector.' },
      { kind: 'Trap', text: '"We built ZPX" is not proof users use it. Check forwarding / location.' },
    ],
  },
  {
    id: 'Q5', q: 'Branch Connector vs Cloud Connector vs App Connector', level: 'L1', topics: ['CONNECTORS', 'ZPA'], links: ['M16', 'M17'],
    slots: [{ kind: 'Direct', text: 'App Connector publishes private apps for ZPA. Branch Connector steers a small site into ZIA/ZPA. Cloud Connector steers cloud VPC/VNet workloads. Three jobs. One ticket must name one.' }],
  },
  {
    id: 'Q6', q: 'How do you install ZCC and prove it?', level: 'L2', topics: ['ZCC', 'SAML'], links: ['M18'],
    slots: [
      { kind: 'Direct', text: 'MSI/PKG → enroll to IdP → tunnel up → user visible in Admin → one ZIA log or one ZPA diagnose for a test URL/app.' },
      { kind: 'Trap', text: 'Installed ≠ enrolled ≠ tunneled ≠ policy hit.' },
    ],
  },
  {
    id: 'Q7', q: 'Everything is slow. Disable Zscaler?', level: 'L3', topics: ['ZDX', 'ZCC'], links: ['M19'],
    slots: [
      { kind: 'Direct', text: 'No. Scope: one user, one site, or whole org. Open ZDX. Name the hop (Wi-Fi, ISP, Zscaler, app). Then GRE MTU, inspect, or connector CPU.' },
      { kind: 'Weak', text: '"Turn off ZCC."' },
      { kind: 'Strong', text: '"ZDX shows 180 ms on last-mile, not on Zscaler."' },
    ],
  },
  {
    id: 'Q8', q: 'Walk a live user through a ZIA block', level: 'L3', topics: ['ZIA'], links: ['M12', 'M20'],
    slots: [{ kind: 'Direct', text: 'Ask for the exact URL. In Insights filter user + URL + last 15 minutes. Read the rule. If SSL error, check inspect vs exemption. Tell the user what you saw before you change anything.' }],
  },
  {
    id: 'Q9', q: 'GRE vs ZCC vs Branch Connector: when?', level: 'L2', topics: ['ZCC', 'CONNECTORS', 'ZIA'], links: ['M4', 'M16'],
    slots: [{ kind: 'Direct', text: 'GRE/IPSec for a site with a router and many users. ZCC for roaming laptops. Branch Connector when the site has no good GRE path and you still need a location.' }],
  },
  {
    id: 'Q10', q: 'SAML loop after ZCC', level: 'L2', topics: ['SAML', 'ZCC', 'ZIA'], links: ['M3'],
    slots: [{ kind: 'Direct', text: 'IdP and ACS must not hairpin through a broken ZIA path. Exempt IdP. Prove one successful SAML in logs. Then put the rest of SaaS back on inspect.' }],
  },
]

export const QA_TOPICS = ['ZIA', 'ZPA', 'ZDX', 'ZPX', 'CONNECTORS', 'ZCC', 'SAML']
