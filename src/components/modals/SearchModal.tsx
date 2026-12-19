import { useEffect, useMemo, useRef, useState } from 'react'
import { MODULES } from '../../data'
import { QA } from '../../data/interviewQa'
import { Dialog } from './Dialog'

export interface Target { m?: string; scenario?: string | null; step?: number; qa?: string }
interface Hit { kind: string; title: string; sub: string; hay: string; go: Target }

const INDEX: Hit[] = [
  ...MODULES.flatMap((m): Hit[] => [
    { kind: 'MODULE', title: `${m.id} ${m.title}`, sub: m.overview, hay: `${m.topics.join(' ')} ${m.overview}`, go: { m: m.id } },
    ...(m.variants ?? []).map((v): Hit => ({ kind: v.tone === 'fault' ? 'FAULT' : 'MODE', title: v.name, sub: `${m.id} ${m.short}`, hay: v.brief + v.steps.map((x) => x.body).join(' '), go: { m: m.id, scenario: v.id, step: 1 } })),
    ...m.steps.map((x, i): Hit => ({ kind: 'STEP', title: x.title, sub: `${m.id} ${m.short}, step ${i + 1}`, hay: `${x.take} ${x.body} ${x.ev.map((q) => q.info).join(' ')}`, go: { m: m.id, step: i + 1 } })),
  ]),
  ...QA.map((q): Hit => ({ kind: 'Q&A', title: `${q.id} ${q.q}`, sub: q.slots[0].text, hay: q.slots.map((x) => x.text).join(' '), go: { qa: q.id } })),
]

export function SearchModal({ close, open }: { close: () => void; open: (t: Target) => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const hits = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return INDEX.filter((h) => h.kind === 'MODULE')
    return INDEX.map((h) => {
      const t = h.title.toLowerCase(), all = `${t} ${h.sub} ${h.hay}`.toLowerCase()
      let score = 0
      for (const w of words) {
        if (!all.includes(w)) return { h, score: 0 }
        score += t.split(/[^a-z0-9]+/).includes(w) ? 6 : t.includes(w) ? 4 : 1
      }
      return { h, score: score + (h.kind === 'MODULE' ? 0.5 : 0) }
    }).filter((x) => x.score).sort((a, b) => b.score - a.score).slice(0, 40).map((x) => x.h)
  }, [q])
  useEffect(() => { list.current?.children[sel]?.scrollIntoView({ block: 'nearest' }) }, [sel])

  return (
    <Dialog className="search" label="Search" close={close}
      onKeyDown={(k) => {
        if (k.key === 'ArrowDown') { k.preventDefault(); setSel(Math.min(sel + 1, hits.length - 1)) }
        if (k.key === 'ArrowUp') { k.preventDefault(); setSel(Math.max(sel - 1, 0)) }
        if (k.key === 'Enter' && hits[sel]) { k.preventDefault(); open(hits[sel].go) }
      }}>
      <input id="search" autoFocus value={q} onChange={(x) => { setQ(x.target.value); setSel(0) }} placeholder="Search modules, steps, faults and Q&A" aria-label="Search" />
      <ul ref={list}>
        {hits.map((h, i) => (
          <li key={h.kind + h.title + h.sub}><button className={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={() => open(h.go)}><span className="tag">{h.kind}</span><b>{h.title}</b><small>{h.sub}</small></button></li>
        ))}
        {!hits.length && <li className="note pad">No match. Try a symptom such as "MTU", "loop" or "cannot connect".</li>}
      </ul>
    </Dialog>
  )
}
