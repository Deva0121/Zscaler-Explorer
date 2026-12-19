import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, fault, n, s } from '../dsl'

const three: Inset = { t: 'gates', title: 'THREE CONNECTORS, THREE JOBS', items: [['Cloud Connector', 'hit', 'Cloud workloads → ZIA / ZPA'], ['App Connector', 'next', 'Publishes private apps for ZPA'], ['Branch Connector', 'next', 'Steers a small site → ZIA / ZPA']] }
const rt = (a: [GateState, string], b: [GateState, string]): Inset => ({ t: 'gates', title: 'ROUTE TABLES', items: [['10.60.0.0/16', 'pass', 'local'], ['Subnet A 0.0.0.0/0', ...a], ['Subnet B 0.0.0.0/0', ...b]] })

const mod: ModuleDefinition = {
  id: 'M17', short: 'CLOUD CONNECTOR', title: 'Cloud Connector: AWS / Azure / GCP', cat: 'EDGES', planes: [2, 3, 4, 5],
  overview: 'Servers in a VPC or VNet need safe egress too. Cloud Connector sits in the cloud network and forwards workload traffic to ZIA or ZPA, so it does not hairpin through a data center or a user path.',
  spec: [
    ['KEY COMPONENTS', 'Cloud Connector pair, group, load balancer, route tables'],
    ['TRAFFIC PATH', 'Workload → route table → Cloud Connector → ZIA / ZPA'],
    ['ADMIN LOCATION', 'Cloud & Branch Connector portal. Route tables live in AWS / Azure / GCP'],
    ['KEY PROOF / LOG', 'Workload source and location in Insights, route table association'],
    ['CERT EXAM', 'ZDTE'],
  ],
  topics: ['VPC / VNet traffic into ZIA or ZPA without hairpinning users', 'Cloud Connector vs App Connector vs Branch Connector', 'Deploy: Marketplace / Terraform / CloudFormation / ARM', 'Install: pair, group, provisioning URL, health, routes', 'Workload identity vs user identity'],
  nodes: [
    n('a', 'vpc', 'Subnet A', 'App servers', 0, 1), n('b', 'vpc', 'Subnet B', 'Batch jobs', 0, 3), n('cc', 'cloudconn', 'Cloud Connector', 'HA pair + LB', 2, 2), n('igw', 'router', 'IGW / NAT', 'Cloud default exit', 2, 4),
    n('adm', 'ca', 'Admin Portal', 'Provisioning URL', 2, 0), n('pse', 'pse', 'ZIA / ZPA Edge', 'Nearest DC', 4, 2), n('ac', 'appconn', 'App Connector', 'Other cloud / DC', 5, 1), n('saas', 'saas', 'SaaS / Internet', 'api.example.com', 5, 3),
  ],
  steps: [
    s('ONE SENTENCE EACH', 'Name the connector before you open the ticket.', 'Cloud Connector steers cloud workloads into ZIA or ZPA. App Connector publishes private apps for ZPA. Branch Connector steers a small site into ZIA or ZPA.', [2],
      [['THIS MODULE', 'Cloud Connector'], ['DIRECTION', 'Workload going out'], ['TRAP TO AVOID', 'App Connector does not forward internet traffic']], [e('a', 'cc', 'TLS', 'Workload egress', 'data', { call: 'outbound' })], { inset: three }),
    s('DEPLOY AS CODE', 'Marketplace image, template from your pipeline.', 'Use Terraform, CloudFormation or ARM. The template creates the subnets, the instances, the load balancer and the IAM role that reads the API key from a secret store.', [3],
      [['TOOLS', 'Terraform, CloudFormation, ARM'], ['NEEDS', 'VPC, subnets, IAM, secret'], ['BOOTSTRAP', 'Provisioning URL + API key']], [e('adm', 'cc', 'CFG', 'Provisioning URL and key', 'ctl', { call: 'bootstrap', raw: '# illustrative, names are invented\nmodule "cloud_connector" {\n  source            = "./modules/cc"\n  instance_count    = 2\n  vpc_id            = var.vpc_id\n  cc_prov_url       = var.provisioning_url\n  api_key_secret    = "zscaler/cc-api-key"\n}' })]),
    s('A PAIR IN A GROUP', 'Two zones, one load balancer.', 'Deploy at least two connectors in different zones. Wait for healthy status in the portal and in the cloud load balancer.', [2, 3],
      [['MINIMUM', 'Two, in two zones'], ['HEALTH', 'Portal + load balancer'], ['GREEN PROVES', 'Enrolment, not routing']], [e('cc', 'adm', 'ENROLL', 'Both connectors registered', 'ctl', { call: '2 of 2' })]),
    s('CHANGE THE ROUTES', 'The cloud routes decide everything.', 'Point 0.0.0.0/0, or selected prefixes, at the connector endpoint in each workload route table. Check that every subnet is associated with a changed table.', [2],
      [['ROUTE', '0.0.0.0/0 → Cloud Connector'], ['PER SUBNET', 'Association must exist'], ['TRAP TO AVOID', 'Cutting off the connector\'s own exit']], [e('a', 'a', 'ROUTE', '0.0.0.0/0 → connector endpoint', 'ctl', { call: 'route 0/0' }), e('b', 'b', 'ROUTE', '0.0.0.0/0 → connector endpoint', 'ctl', { call: 'route 0/0' })], { inset: rt(['hit', 'Cloud Connector'], ['hit', 'Cloud Connector']) }),
    s('WORKLOAD IDENTITY, NOT USER IDENTITY', 'No person is signed in on a server.', 'Policy uses location, subnet, tag or workload group. Do not look for a user name in these logs, and do not put a workload problem into a user ticket.', [3, 4],
      [['MATCH ON', 'VPC, subnet, tag, group'], ['USER FIELD', 'Location, not a person'], ['TRAP TO AVOID', 'Mixing both in one ticket']], [e('cc', 'pse', 'DTLS', 'Workload group App-Prod', 'data', { call: 'workload ID', f: [['source', '10.60.1.25', 'Private address of the workload.'], ['location', 'AWS-use1-prod', 'Built from the cloud account and region.'], ['workload_group', 'App-Prod', 'Matched by tag.'], ['user', 'AWS-use1-prod', 'No human user, so the location is shown.']] }), e('pse', 'saas', 'TLS', 'Allowed for App-Prod', 'data'), e('pse', 'ac', 'MTUN', 'Private app in another cloud', 'app')]),
  ],
  variants: [
    fault('a', 'A: EC2 CANNOT REACH SAAS', 'Cloud Connector was deployed yesterday. An EC2 instance cannot reach a SaaS API, or reaches it without policy.', [
      s('SYMPTOM: NO PATH AND NO LOG', 'ZIA has never seen this source.', 'The API call times out because the security team removed the public address. Insights shows nothing from 10.60.1.25.', [2, 7], [['INSIGHTS', 'No entries'], ['CONNECTOR', 'Healthy'], ['FIRST CHECK', 'Route table']], [e('a', 'igw', 'TLS', 'Traffic sent to the internet gateway', 'bad', { drop: true, call: 'still IGW' })], { inset: rt(['stop', 'IGW'], ['next', 'not checked']) }),
      s('ROOT CAUSE: ROUTE STILL AT IGW / NAT', 'The connector is fine. Nobody sends it traffic.', 'The default route of Subnet A still targets the internet gateway. Deploying the connector does not change routes unless the template does it.', [2], [['ROUTE 0/0', 'igw-e.g.-01'], ['SHOULD BE', 'Connector endpoint'], ['TRAP TO AVOID', 'Adding a ZIA allow rule']], [e('a', 'a', 'ROUTE', '0.0.0.0/0 → igw-e.g.-01', 'bad', { call: 'wrong target' })], { inset: rt(['stop', 'IGW'], ['next', 'not checked']) }),
      s('FIX AND PROOF', 'Change the route, then find the source IP.', 'Set the default route to the connector endpoint and repeat the call. The source now appears in Insights.', [2, 4], [['FIX', '0/0 → connector'], ['PROOF', '10.60.1.25 in Insights'], ['KEEP', 'Route change in code']], [e('a', 'cc', 'TLS', 'Routed to the connector', 'data', { call: 'fixed' }), e('cc', 'pse', 'DTLS', 'To ZIA', 'data'), e('pse', 'saas', 'TLS', '200 OK', 'data')], { inset: rt(['hit', 'Cloud Connector'], ['next', 'not checked']) }),
    ]),
    fault('b', 'B: ONE SUBNET BYPASSED', 'Cloud Connector is healthy and Subnet A is inspected. Subnet B is not.', [
      s('SYMPTOM: A IS LOGGED, B IS NOT', 'Compare two subnets.', 'Subnet A shows in Insights. Subnet B reaches the internet and shows nothing.', [2, 7], [['SUBNET A', 'Logged'], ['SUBNET B', 'Missing'], ['NOT', 'A ZIA policy miss']], [e('a', 'cc', 'TLS', 'Subnet A steered', 'data'), e('b', 'igw', 'TLS', 'Subnet B bypasses', 'bad', { call: 'bypass' }), e('igw', 'saas', 'TLS', 'Out with no inspection', 'bad')], { inset: rt(['pass', 'Cloud Connector'], ['stop', 'IGW']) }),
      s('ROOT CAUSE: NO ASSOCIATION', 'The right table exists and is not attached.', 'Subnet B was created later. It uses the main route table, because nobody associated it with the workload table.', [2], [['TABLE', 'rt-workload is correct'], ['ASSOCIATION', 'Missing for Subnet B'], ['FALLS BACK TO', 'Main table']], [e('b', 'b', 'ROUTE', 'Uses the main table, 0/0 → IGW', 'bad', { call: 'main table' })], { inset: rt(['pass', 'Cloud Connector'], ['stop', 'main table']) }),
      s('FIX AND PROOF', 'Associate, then guard it.', 'Attach Subnet B to the workload table. Add a check in the pipeline that fails when a new subnet has no association.', [2, 4], [['FIX', 'Associate Subnet B'], ['PROOF', 'Both subnets in Insights'], ['PREVENT', 'Pipeline check']], [e('b', 'cc', 'TLS', 'Subnet B steered', 'data', { call: 'fixed' }), e('cc', 'pse', 'DTLS', 'Inspected', 'data')], { inset: rt(['pass', 'Cloud Connector'], ['hit', 'Cloud Connector']) }),
    ]),
    fault('c', 'C: ASYMMETRIC RETURN', 'Traffic goes out through inspection, and replies come back another way.', [
      s('SYMPTOM: SYN GOES, SESSION HANGS', 'Half a conversation.', 'The request passes the connector and a cloud firewall. The reply arrives at a firewall that never saw the request and drops it.', [2], [['OUTBOUND', 'Seen'], ['REPLY', 'Dropped as invalid state'], ['PATTERN', 'Works in one zone only']], [e('a', 'fw1', 'TCP', 'SYN out through zone 1', 'data'), e('fw1', 'cc', 'TCP', 'To the connector', 'data'), e('cc', 'fw2', 'TCP', 'Reply returns through zone 2', 'bad', { call: 'other zone' }), e('fw2', 'a', 'TCP', 'No matching session', 'bad', { drop: true, call: 'dropped' })]),
      s('ROOT CAUSE: SNAT OR RETURN ROUTE', 'A stateful firewall must see both directions.', 'The firewall does not translate the source, and the return route from the connector subnet prefers the other zone.', [2], [['SNAT', 'Missing'], ['RETURN ROUTE', 'Points to zone 2'], ['EVIDENCE', 'Flow logs: one direction per firewall']], [e('fw2', 'fw2', 'CHECK', 'Flow log: reply without a request', 'bad', { call: 'one-way flow' })]),
      s('FIX AND PROOF', 'Same firewall both ways.', 'Enable SNAT on the cloud firewall, or use zone-symmetric routes or appliance mode. Then check that one flow log shows both directions.', [2], [['FIX', 'SNAT or symmetric route'], ['PROOF', 'Both directions in one flow log'], ['ZIA CHANGE', 'None']], [e('cc', 'fw1', 'TCP', 'Reply returns through zone 1', 'data', { call: 'symmetric' }), e('fw1', 'a', 'TCP', 'Session established', 'data')]),
    ], [n('a', 'vpc', 'Workload', '10.60.1.25', 0, 2), n('fw1', 'box', 'Firewall Z1', 'Saw the SYN', 1, 1), n('fw2', 'box', 'Firewall Z2', 'Never saw it', 1, 3), n('cc', 'cloudconn', 'Cloud Connector', 'Inspect path', 2, 2), n('pse', 'pse', 'ZIA Edge', 'Nearest DC', 4, 2)]),
  ],
}
export default mod
