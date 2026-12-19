// Content and layout checks. Run with: npm run check
import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const { MODULES } = await server.ssrLoadModule('/src/data/index.ts')
const { QA } = await server.ssrLoadModule('/src/data/interviewQa.ts')
const { buildFrame, isLocal } = await server.ssrLoadModule('/src/lib/frames.ts')
const bad = []
let steps = 0, events = 0, variants = 0
const POS = { wide: (n) => [n.c * 170, n.h * 98], tall: (n) => [n.h * 100, n.c * 148] }

for (const m of MODULES) {
  if (m.steps.length < 4 || m.steps.length > 8) bad.push(`${m.id}: ${m.steps.length} steps`)
  for (const key of ['KEY COMPONENTS', 'TRAFFIC PATH', 'ADMIN LOCATION', 'KEY PROOF / LOG', 'CERT EXAM']) if (!m.spec.some((x) => x[0] === key)) bad.push(`${m.id}: spec lacks ${key}`)
  const paths = [{ id: 'h', steps: m.steps, nodes: m.nodes }, ...(m.variants ?? []).map((v) => ({ id: v.id, steps: v.steps, nodes: v.nodes ?? m.nodes }))]
  variants += paths.length - 1
  for (const p of paths) {
    const at = `${m.id}/${p.id}`
    const by = new Map(p.nodes.map((n) => [n.id, n]))
    if (by.size !== p.nodes.length) bad.push(`${at}: duplicate node id`)
    const pairs = new Set()
    p.steps.forEach((s, i) => {
      steps++
      if (!s.ev.length) bad.push(`${at} step ${i + 1}: no events`)
      if (s.kv.length !== 3) bad.push(`${at} step ${i + 1}: ${s.kv.length} callouts`)
      s.ev.forEach((e) => {
        events++
        const a = by.get(e.from), b = by.get(e.to)
        if (!a || !b) { bad.push(`${at} step ${i + 1}: unknown node ${e.from} or ${e.to}`); return }
        if (!isLocal(e) && buildFrame(e, a, b).length < 2) bad.push(`${at}: empty frame for ${e.info}`)
        if (e.from !== e.to) pairs.add([e.from, e.to].sort().join('|'))
      })
    })
    // A link must not run through a device that it does not touch, and devices must not sit on top of each other.
    for (const [name, pos] of Object.entries(POS)) {
      for (const k of pairs) {
        const [a, b] = k.split('|').map((x) => by.get(x))
        const [x1, y1] = pos(a), [x2, y2] = pos(b)
        for (const n of p.nodes) {
          if (n === a || n === b) continue
          const [x, y] = pos(n)
          const L = (x2 - x1) ** 2 + (y2 - y1) ** 2
          const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L))
          const d = Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1))
          if (d < 42) bad.push(`${at} ${name}: link ${k} crosses ${n.id} (${d.toFixed(0)})`)
        }
      }
      for (const a of p.nodes) for (const b of p.nodes) {
        if (a.id >= b.id) continue
        const [x1, y1] = pos(a), [x2, y2] = pos(b)
        const label = Math.max(a.label.length * 9, a.sub.length * 7.5, 90) / 2 + Math.max(b.label.length * 9, b.sub.length * 7.5, 90) / 2
        if (Math.abs(x1 - x2) < label && Math.abs(y1 - y2) < 60) bad.push(`${at} ${name}: ${a.id} and ${b.id} too close`)
      }
    }
  }
}
for (const q of QA) for (const l of q.links) if (!MODULES.some((m) => m.id === l)) bad.push(`${q.id}: link ${l}`)
console.log(`${MODULES.length} modules, ${variants} variants, ${steps} steps, ${events} events, ${QA.length} questions`)
console.log(bad.length ? bad.join('\n') : 'All checks passed')
await server.close()
process.exit(bad.length ? 1 : 0)
