/**
 * Two URL styles, chosen at build time.
 *  - Normal build: /zscaler-interview-hub and /?m=M15&scenario=A&step=2
 *  - Artifact build (single HTML file in a frame): #zscaler-interview-hub and #m15-a-2
 * Both styles are understood on load by both builds.
 */
export interface Route { hub: boolean; m: string; scenario: string | null; step: number | null }

const HASH = import.meta.env.MODE === 'artifact'
const HUB = 'zscaler-interview-hub'

export function readRoute(): Route {
  const r: Route = { hub: false, m: 'M1', scenario: null, step: null }
  const h = location.hash.slice(1).toLowerCase()
  if (h === HUB || (!HASH && location.pathname.endsWith('/' + HUB))) return { ...r, hub: true }
  const x = /^m(\d{1,2})(?:-([a-z]))?(?:-(\d+))?$/.exec(h)
  if (x) return { hub: false, m: 'M' + x[1], scenario: x[2] && x[2] !== 'h' ? x[2] : null, step: x[3] ? Number(x[3]) : null }
  const q = new URLSearchParams(location.search)
  const m = q.get('m')
  if (m) {
    r.m = m.toUpperCase()
    const sc = q.get('scenario')?.toLowerCase()
    r.scenario = sc && sc !== 'h' ? sc : null
    r.step = q.get('step') ? Number(q.get('step')) : null
  }
  return r
}

export function writeRoute(r: Route, push = false) {
  let url: string
  if (HASH) {
    url = r.hub ? `#${HUB}` : `#${r.m.toLowerCase()}${r.scenario || r.step ? `-${r.scenario ?? 'h'}` : ''}${r.step ? `-${r.step}` : ''}`
  } else if (r.hub) url = `/${HUB}`
  else {
    const q = new URLSearchParams({ m: r.m })
    if (r.scenario) q.set('scenario', r.scenario.toUpperCase())
    if (r.step) q.set('step', String(r.step))
    url = `/?${q}`
  }
  try {
    if (push) history.pushState(null, '', url)
    else history.replaceState(null, '', url)
  } catch { /* some embedded frames refuse history writes */ }
}

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem('zx:' + key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch { return fallback }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem('zx:' + key, JSON.stringify(value)) } catch { /* private mode */ }
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}
