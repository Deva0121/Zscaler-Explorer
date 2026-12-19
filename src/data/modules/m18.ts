import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, fault, n, s } from '../dsl'

const four = (st: [GateState, string][]): Inset => ({ t: 'gates', title: 'INSTALLED ≠ ENROLLED ≠ TUNNELED ≠ POLICY HIT', items: ['Installed', 'Enrolled', 'Tunnel up', 'Policy hit'].map((g, i) => [g, ...(st[i] ?? ['next', 'not yet'])] as [string, GateState, string]) })

const mod: ModuleDefinition = {
  id: 'M18', short: 'ZCC INSTALL & DESK', title: 'ZCC Install + Troubleshooting', cat: 'OPS', planes: [1, 2, 3],
  overview: 'Four separate states hide behind one icon: installed, enrolled, tunneled, policy hit. Most Client Connector tickets are solved by finding out which one is missing. Change control comes before any reinstall.',
  spec: [
    ['KEY COMPONENTS', 'MSI / PKG, app profile, forwarding profile, posture, filter driver'],
    ['TRAFFIC PATH', 'App → filter driver → ZCC → Service Edge'],
    ['ADMIN LOCATION', 'Client Connector portal: App Profiles, Forwarding Profiles, Enrolled Devices'],
    ['KEY PROOF / LOG', 'User visible in admin + one ZIA log or one ZPA diagnose'],
    ['CERT EXAM', 'ZDTA, ZDTE'],
  ],
  topics: ['Install: Windows MSI / Mac PKG, IdP enroll, posture, GPO / Intune / Jamf', 'Z-Tunnel 1.0 vs 2.0, Trusted Network, forwarding profile, anti-tampering', 'First proof: user, tunnel, forwarding, IdP session', 'What to collect before you touch anything'],
  nodes: [
    n('mdm', 'window', 'MDM / GPO', 'Intune, Jamf', 0, 0), n('u', 'laptop', 'Laptop + ZCC', 'a.rao', 0, 2, 'yellow'), n('drv', 'box', 'Filter Driver', 'WFP / LWF', 1, 3), n('idp', 'idp', 'IdP', 'SAML + MFA', 1, 0),
    n('pse', 'pse', 'Service Edge', 'ZIA', 3, 3), n('zpa', 'pse', 'ZPA Broker', 'Private apps', 3, 1), n('ca', 'ca', 'ZCC Portal', 'Profiles', 2, 0), n('saas', 'saas', 'Internet', 'Test URL', 4, 2),
  ],
  steps: [
    s('PUSH THE PACKAGE', 'Silent install with the right switches.', 'Deploy the MSI with GPO or Intune, or the PKG with Jamf. Parameters set the cloud name and user domain, so the user does not have to type them.', [1],
      [['WINDOWS', 'MSI, GPO / Intune'], ['MAC', 'PKG, Jamf + system extension approval'], ['STATE', 'Installed only']], [e('mdm', 'u', 'CFG', 'Package with cloud name and domain', 'ctl', { call: 'MSI / PKG', raw: 'msiexec /i Zscaler-windows-installer.msi /quiet ^\n  CLOUDNAME=<your cloud> ^\n  USERDOMAIN=corp.example\n\nrem illustrative: take the switches from the admin guide of your version' })], { inset: four([['hit', 'yes']]) }),
    s('ENROL WITH THE IDP', 'The device gets an owner.', 'The user signs in, the device is registered and profiles are downloaded. The laptop now appears under Enrolled Devices.', [1, 3],
      [['SIGN-IN', 'SAML + MFA'], ['CHECK', 'Enrolled Devices list'], ['STATE', 'Enrolled, not yet tunneled']], [e('u', 'idp', 'SAML', 'Sign-in from the ZCC window', 'ctl', { call: 'enroll' }), e('u', 'ca', 'CFG', 'Device registered, profiles downloaded', 'ctl')], { inset: four([['pass', 'yes'], ['hit', 'a.rao']]) }),
    s('PROFILES DECIDE BEHAVIOUR', 'App profile, forwarding profile, trusted network.', 'The forwarding profile picks Z-Tunnel 1.0 or 2.0 for each network type. Anti-tampering and the logout password stop users from turning the client off.', [1, 2],
      [['FORWARDING', 'Off-trusted: Z-Tunnel 2.0'], ['ANTI-TAMPER', 'On'], ['TRAP TO AVOID', 'Old profile cached: use Update Policy']], [e('ca', 'u', 'CFG', 'Forwarding profile Road_Warrior', 'ctl', { call: 'profile' }), e('u', 'drv', 'CFG', 'Filter driver intercepts traffic', 'ctl')], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['next', 'starting']]) }),
    s('TUNNEL UP', 'Now packets leave through Zscaler.', 'The client builds one tunnel for ZIA and one for ZPA. They are separate modules and can fail separately.', [2],
      [['ZIA', 'Z-Tunnel 2.0, DTLS'], ['ZPA', 'Connected'], ['ICON', 'Green']], [e('drv', 'pse', 'DTLS', 'ZIA tunnel up', 'data', { call: 'ZIA' }), e('u', 'zpa', 'MTUN', 'ZPA tunnel up', 'app', { call: 'ZPA' })], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['hit', 'ZIA + ZPA']]) }),
    s('FIRST PROOF', 'One log line closes the install.', 'Open a test URL and find it in Web Insights with the right user, or run one ZPA diagnose for a test app. That proves all four states.', [4, 7],
      [['USER', 'a.rao in Admin'], ['LOG', 'Test URL, right rule'], ['STATE', 'Policy hit']], [e('pse', 'saas', 'TLS', 'Test URL, allowed', 'data', { call: 'policy hit' })], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['pass', 'ZIA + ZPA'], ['hit', 'rule Web_Default']]) }),
    s('COLLECT BEFORE YOU TOUCH', 'A reinstall destroys the evidence.', 'Take the logs with the ZCC support tool first. Note device posture, last enrol time and the next hop. Get change approval before a reinstall.', [1],
      [['COLLECT', 'ZCC logs (Export Logs)'], ['NOTE', 'Posture, last enrol, next hop'], ['RULE', 'Change control before reinstall']], [e('u', 'u', 'CHECK', 'Export Logs, then read', 'tel', { call: 'collect' })], { cta: 'desk' }),
  ],
  variants: [
    fault('a', 'A: INSTALLED, TUNNEL NEVER UP', 'The package installs without an error, and the client never connects.', [
      s('SYMPTOM: STUCK ON CONNECTING', 'Installed and enrolled, not tunneled.', 'The user is listed in the portal, but the service status never turns on.', [1, 2], [['INSTALLED', 'Yes'], ['ENROLLED', 'Yes'], ['TUNNEL', 'No']], [e('u', 'drv', 'CFG', 'Client asks the driver to intercept', 'ctl'), e('drv', 'pse', 'DTLS', 'No tunnel is built', 'bad', { drop: true, call: 'no tunnel' })], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['stop', 'no']]) }),
      s('CHECK FIVE THINGS IN ORDER', 'Service, driver, VPN conflict, clock, certificate.', 'The service is running and the clock is right. An old VPN client has its own filter driver and takes the traffic first.', [1], [['SERVICE / DRIVER', 'Running / loaded'], ['VPN CONFLICT', 'Found: root cause'], ['TIME / CERT', 'OK']], [e('drv', 'drv', 'CHECK', 'Legacy VPN filter is bound first', 'bad', { call: 'VPN conflict', raw: '> sc query ZSATunnel\n  STATE : 4 RUNNING\n\n> netcfg -s n | findstr /i "vpn filter"\n  LegacyVPN_LWF   (bound first)\n\nillustrative output' })]),
      s('FIX AND PROOF', 'Remove the conflict on one machine.', 'Uninstall the old VPN client on the pilot, reboot and read the status. Then plan the removal for the group.', [2], [['FIX', 'Remove the old VPN filter'], ['PROOF', 'Tunnel up, one log line'], ['THEN', 'Package the removal']], [e('drv', 'pse', 'DTLS', 'Tunnel up', 'data', { call: 'up' }), e('pse', 'saas', 'TLS', 'Test URL logged', 'data')], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['pass', 'up'], ['hit', 'logged']]) }),
    ]),
    fault('b', 'B: TUNNEL UP, NO ZIA LOGS', 'The icon is green and Web Insights has nothing for this user.', [
      s('SYMPTOM: GREEN AND INVISIBLE', 'Browsing works, no log.', 'The site opens, yet Insights is empty for the user. The traffic is not going through ZIA.', [2, 7], [['ICON', 'Green'], ['INSIGHTS', 'Empty'], ['DO NOT', 'Wait for "log delay" for an hour']], [e('u', 'saas', 'TLS', 'Traffic goes direct', 'bad', { call: 'direct' })], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['hit', 'shows green'], ['stop', 'no log']]) }),
      s('ROOT CAUSE: TRUSTED NETWORK = TRUE', 'The client thinks it is in the office.', 'The home router gives 10.20.0.10 as DNS, which matches a wide trusted rule. The profile says "no tunnel on trusted". Also check the app bypass list and which forwarding profile is assigned.', [1, 2], [['TRUSTED NETWORK', 'True: wrong'], ['APP BYPASS', 'None'], ['PROFILE', 'Correct one']], [e('u', 'u', 'CHECK', 'Trusted Network: True', 'bad', { call: 'trusted = true' })]),
      s('FIX AND PROOF', 'Use stronger criteria.', 'Require the DNS server and a resolvable internal host together. Update the policy on the laptop and look for the test URL.', [2, 7], [['FIX', 'Match all criteria, not any'], ['PROOF', 'Test URL in Insights'], ['PILOT', 'This user first']], [e('ca', 'u', 'CFG', 'New trusted criteria', 'ctl'), e('u', 'drv', 'CFG', 'Trusted Network: False', 'ctl'), e('drv', 'pse', 'DTLS', 'Traffic through ZIA', 'data', { call: 'logged' })], { inset: four([['pass', 'yes'], ['pass', 'a.rao'], ['pass', 'up'], ['hit', 'logged']]) }),
    ]),
    fault('c', 'C: ZPA WORKS, INTERNET FAILS', 'One half of the client works. The reverse case is solved the same way.', [
      s('SYMPTOM: SAP OPENS, WEB DOES NOT', 'Two modules, one icon.', 'The ZPA tile is connected. Every website times out.', [1, 2], [['ZPA', 'Connected'], ['ZIA', 'Failing'], ['DO NOT', 'Reinstall ZCC']], [e('u', 'zpa', 'MTUN', 'SAP works', 'app'), e('drv', 'pse', 'DTLS', 'ZIA tunnel blocked', 'bad', { drop: true, call: 'ZIA down' })]),
      s('OPEN THE RIGHT MODULE', 'Read the Internet Security tab.', 'It shows an error reaching the gateway. The hotel network blocks UDP 443 and the profile has no TLS fallback. ZPA uses TLS, so it kept working.', [2], [['TAB', 'Internet Security'], ['CAUSE', 'UDP 443 blocked'], ['REVERSE CASE', 'Check the Private Access tab']], [e('drv', 'drv', 'CHECK', 'DTLS handshake timeout', 'bad', { call: 'UDP blocked' })]),
      s('FIX AND PROOF', 'Allow the fallback.', 'Turn on TLS fallback in the forwarding profile. The client reconnects over TCP 443.', [2], [['FIX', 'DTLS → TLS fallback'], ['PROOF', 'Both tabs connected'], ['REINSTALL', 'Never needed']], [e('drv', 'pse', 'TLS', 'ZIA tunnel over TLS', 'data', { call: 'TLS fallback' }), e('pse', 'saas', 'TLS', 'Web works', 'data')]),
    ]),
    fault('d', 'D: ONE USER AFTER WINDOWS UPDATE', 'It worked yesterday. One laptop rebooted after patching and now has no network path.', [
      s('SYMPTOM: ONE MACHINE, ONE REBOOT', 'Scope is one device, so think driver.', 'Colleagues with the same profile are fine. The failure began right after the update.', [1], [['SCOPE', 'One laptop'], ['CHANGED', 'Windows update'], ['DO NOT', 'Push an uninstall to the org']], [e('u', 'drv', 'CFG', 'Traffic never reaches ZCC', 'bad', { drop: true, call: 'driver' })]),
      s('COLLECT, THEN COMPARE', 'Logs before repair.', 'Export the ZCC logs. The Windows Filtering Platform callout failed to load after the update. Compare the driver version with a healthy laptop.', [1], [['COLLECT', 'ZCC logs + KB number'], ['CAUSE', 'WFP callout not loaded'], ['COMPARE', 'Driver version']], [e('drv', 'drv', 'CHECK', 'WFP callout registration failed', 'bad', { call: 'WFP' })]),
      s('FIX AND PROOF', 'Repair this one, warn the rest.', 'Use the repair option or update to the client version that supports this build. Hold the update ring until a pilot passes.', [1, 2], [['FIX', 'Repair or update ZCC'], ['PROOF', 'Tunnel up + log line'], ['ORG', 'Pause the ring, pilot first']], [e('u', 'drv', 'CFG', 'Driver loaded', 'ctl'), e('drv', 'pse', 'DTLS', 'Tunnel up', 'data', { call: 'up' })]),
    ]),
  ],
}
export default mod
