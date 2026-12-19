import { useEffect, useMemo, useRef, useState } from 'react'
import type { NodeDef, PlayEvent, Step } from '../../types/explorer'
import type { Player } from '../../lib/usePlayer'

const ROW = 50
const STEP_H = 34

/** UML-style lifelines. The head row stays put while the body scrolls. */
export function SequenceStage({ nodes, steps, events, player }: { nodes: NodeDef[]; steps: Step[]; events: PlayEvent[]; player: Player }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(800)
  useEffect(() => {
    const ro = new ResizeObserver(() => box.current && setW(box.current.clientWidth))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])

  const lanes = useMemo(() => {
    const used = new Set(events.flatMap((e) => [e.from, e.to]))
    return nodes.filter((x) => used.has(x.id)).sort((a, b) => a.c - b.c || a.h - b.h)
  }, [nodes, events])
  const width = Math.max(w, 70 + lanes.length * 112)
  const gutter = 66
  const gap = (width - gutter) / lanes.length
  const X = (id: string) => gutter + gap * (lanes.findIndex((l) => l.id === id) + 0.5)

  const rows = useMemo(() => {
    let y = 4
    let last = -1
    const heads: { y: number; step: number }[] = []
    const r = events.map((ev) => {
      if (ev.step !== last) { heads.push({ y, step: ev.step }); y += STEP_H; last = ev.step }
      const at = y
      y += ROW
      return at
    })
    return { r, heads, h: y + 10 }
  }, [events])

  const { idx } = player
  useEffect(() => {
    const el = box.current
    if (!el || idx < 0) return
    const y = rows.r[idx]
    if (y < el.scrollTop + 10 || y + ROW + 60 > el.scrollTop + el.clientHeight) el.scrollTo({ top: Math.max(0, y - el.clientHeight / 2), behavior: 'smooth' })
  }, [idx, rows])

  return (
    <div className="seq" ref={box}>
      <div className="seqhead" style={{ width }}>
        {lanes.map((l) => (
          <div key={l.id} className={idx >= 0 && (events[idx].from === l.id || events[idx].to === l.id) ? 'on' : ''} style={{ left: X(l.id), width: gap - 6 }}>
            <b>{l.label}</b>
          </div>
        ))}
      </div>
      <svg width={width} height={rows.h} role="img" aria-label="Sequence diagram">
        <defs>
          {['ctl', 'data', 'app', 'tel', 'bad'].map((f) => (
            <marker key={f} id={'ar-' + f} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path className={'arrow f-' + f} d="M0,0 L8,4 L0,8 z" /></marker>
          ))}
        </defs>
        {lanes.map((l) => <line key={l.id} className="life" x1={X(l.id)} x2={X(l.id)} y1="0" y2={rows.h} />)}
        {rows.heads.map((h) => (
          <g key={h.step}>
            <line className="stepline" x1="0" x2={width} y1={h.y + 12} y2={h.y + 12} />
            <text className="steplabel" x="8" y={h.y + 16}>{`STEP ${h.step + 1}  ${steps[h.step].title}`}</text>
          </g>
        ))}
        {events.map((ev, i) => {
          const y = rows.r[i]
          const x1 = X(ev.from), x2 = X(ev.to)
          const st = i === idx ? ' on' : i < idx ? ' past' : ''
          const same = ev.from === ev.to
          const dir = x2 > x1 ? 1 : -1
          const xe = ev.drop && !same ? x1 + (x2 - x1) * 0.55 : x2 - dir * 4
          // Centre the label on the arrow when it fits, otherwise let it run to the right edge.
          const fits = !same && ev.info.length * 6.95 < Math.abs(x2 - x1)
          const left = Math.min(x1, x2) + 8
          const room = same ? Math.max(width - x1 - 36, x1 - 80) : width - left - 8
          const max = fits ? 200 : Math.floor(room / 6.95)
          const text = ev.info.length > max ? ev.info.slice(0, max - 1) + '…' : ev.info
          const right = same && x1 + 34 + text.length * 6.95 > width
          return (
            <g key={i} className={'msg f-' + ev.flow + st} onClick={() => player.go(i)} role="button" tabIndex={0} aria-label={`Event ${ev.n}: ${ev.info}`}
              onKeyDown={(k) => { if (k.key === 'Enter') player.go(i) }}>
              <rect className="hit" x="0" y={y} width={width} height={ROW} />
              <text className="ts" x="8" y={y + 30}>{ev.t.toFixed(3)}s</text>
              {same ? (
                <>
                  <path className="mline" d={`M${x1},${y + 14} h22 v18 h-18`} markerEnd={`url(#ar-${ev.flow})`} />
                  <text className="mtext" x={right ? x1 - 10 : x1 + 30} y={y + 27} textAnchor={right ? 'end' : 'start'}>{text}</text>
                </>
              ) : (
                <>
                  <line className="mline" x1={x1} y1={y + 24} x2={xe} y2={y + 24 + (ev.drop ? 8 : 14)} markerEnd={ev.drop ? undefined : `url(#ar-${ev.flow})`} />
                  {ev.drop && <path className="mline" d={`M${xe - 5},${y + 27} l10,10 m0,-10 l-10,10`} />}
                  <text className="mtext" x={fits ? (x1 + x2) / 2 : left} y={y + 16} textAnchor={fits ? 'middle' : 'start'}>{text}</text>
                </>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
