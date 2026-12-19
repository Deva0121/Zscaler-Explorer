export interface Ticket {
  done: boolean[]
  user: string
  device: string
  zcc: string
  trusted: string
  app: string
  plane: string
  evidence: string
  pilot: string
  window: string
}

export const EMPTY: Ticket = { done: [false, false, false, false], user: '', device: '', zcc: '', trusted: '', app: '', plane: '', evidence: '', pilot: '', window: '' }

export const DESK = [
  { title: 'IDENTIFY', text: 'Who is the user (IdP name), which device, ZCC version, Trusted Network yes/no.' },
  { title: 'CLASSIFY', text: 'Do not mix planes in one guess. Pick one.' },
  { title: 'QUOTE EVIDENCE FIRST', text: 'Quote one log or one ZDX hop before you change policy.' },
  { title: 'PILOT, THEN CHANGE WINDOW', text: 'Pilot the fix on this user. Then schedule a change window for the site.' },
]

export const PLANE_OPTIONS: [string, string, string][] = [
  ['ZIA', 'Internet / SaaS', 'Open Web Insights: user + URL, last 15 minutes.'],
  ['ZPA', 'Private app', 'Open ZPA Diagnostics: user, segment, connector health, last error.'],
  ['ZDX', 'Slow / hop', 'Open the user score, then name the hop that carries the delay.'],
]

const v = (x: string) => x.trim() || 'not recorded'

export function summary(t: Ticket): string {
  const tick = (i: number) => (t.done[i] ? '[x]' : '[ ]')
  return [
    'TICKET SUMMARY',
    `${tick(0)} 1. Identify`,
    `    User (IdP name): ${v(t.user)}`,
    `    Device: ${v(t.device)}`,
    `    ZCC version: ${v(t.zcc)}`,
    `    Trusted Network: ${v(t.trusted)}`,
    `    URL / app: ${v(t.app)}`,
    `${tick(1)} 2. Classify: ${v(t.plane)}`,
    `${tick(2)} 3. Evidence: ${v(t.evidence)}`,
    `${tick(3)} 4. Pilot on this user: ${v(t.pilot)}`,
    `    Change window for the site: ${v(t.window)}`,
  ].join('\n')
}
