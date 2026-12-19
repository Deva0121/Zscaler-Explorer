import { useEffect, useMemo, useRef } from 'react'
import type { Flow, NodeDef, PlayEvent } from '../../types/explorer'
import type { Player } from '../../lib/usePlayer'
import { IsoNode } from './IsometricNodes'

const TRIM = 50

export function TopologyStage({ nodes, events, player, narrow }: { nodes: NodeDef[]; events: PlayEvent[]; player: Player; narrow: boolean }) {
  const { idx, subscribe } = player
  const cur = idx >= 0 ? events[idx] : null
  const token = useRef<SVGGElement>(null)
  const cross = useRef<SVGGElement>(null)
  const root = useRef<SVGSVGElement>(null)
  const trail = useRef<SVGLineElement>(null)

  const pos = useMemo(() => {
    const m = new Map<string, [number, number]>()
    // On a phone the lattice is turned so the path runs top to bottom.
    nodes.forEach((x) => m.set(x.id, narrow ? [x.h * 100, x.c * 148] : [x.c * 170, x.h * 98]))
    return m
  }, [nodes, narrow])

  const view = useMemo(() => {
    const xs = [...pos.values()].map((p) => p[0]), ys = [...pos.values()].map((p) => p[1])
    const padX = narrow ? 84 : 92
    const x0 = Math.min(...xs) - padX, y0 = Math.min(...ys) - 78
    const w = Math.max(...xs) + padX - x0, h = Math.max(...ys) + 84 - y0
    return { x0, y0, w, h }
  }, [pos, narrow])

  const line = (a: string, b: string): [number, number, number, number] => {
    const [x1, y1] = pos.get(a)!, [x2, y2] = pos.get(b)!
    const d = Math.hypot(x2 - x1, y2 - y1) || 1
    const ux = (x2 - x1) / d, uy = (y2 - y1) / d
    return [x1 + ux * TRIM, y1 + uy * TRIM, x2 - ux * TRIM, y2 - uy * TRIM]
  }

  const edges = useMemo(() => {
    const m = new Map<string, { a: string; b: string; flow: Flow; seen: boolean; active: boolean }>()
    events.forEach((ev, i) => {
      if (ev.from === ev.to) return
      const k = [ev.from, ev.to].sort().join('|')
      const old = m.get(k)
      const seen = i <= idx
      if (!old) m.set(k, { a: ev.from, b: ev.to, flow: ev.flow, seen, active: i === idx })
      else if (seen) Object.assign(old, { flow: ev.flow, seen, active: i === idx })
    })
    return [...m.entries()]
  }, [events, idx])

  const stepNodes = useMemo(() => {
    if (!cur) return null
    const set = new Set<string>()
    events.filter((e) => e.step === cur.step).forEach((e) => { set.add(e.from); set.add(e.to) })
    return set
  }, [cur, events])
  const used = useMemo(() => new Set(events.flatMap((e) => [e.from, e.to])), [events])

  const self = cur && cur.from === cur.to
  const seg = cur && !self ? line(cur.from, cur.to) : null

  useEffect(() => {
    if (!cur) return
    return subscribe((p) => {
      const end = cur.drop ? 0.52 : 1
      const q = Math.min(p / end, 1) * end
      const eased = cur.drop ? q : q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2
      if (seg && token.current) {
        const x = seg[0] + (seg[2] - seg[0]) * eased, y = seg[1] + (seg[3] - seg[1]) * eased
        token.current.setAttribute('transform', `translate(${x} ${y})`)
        token.current.style.opacity = cur.drop && p >= end ? '0' : '1'
        trail.current?.setAttribute('x2', String(x))
        trail.current?.setAttribute('y2', String(y))
      }
      if (cross.current) cross.current.style.opacity = p >= end ? '1' : '0'
    })
  })

  const call = cur ? (cur.call ?? cur.ch) : ''
  const callW = call.length * 7.9 + 20
  // On a phone the drawing is taller than the screen: follow the active hop while the diagram is in view.
  const focusY = cur ? (pos.get(cur.from)![1] + pos.get(cur.to)![1]) / 2 : 0
  useEffect(() => {
    if (!narrow || idx < 0 || !root.current) return
    const box = root.current.getBoundingClientRect()
    if (box.bottom < 120 || box.top > innerHeight - 160) return
    const y = box.top + ((focusY - view.y0) / view.h) * box.height
    const middle = (innerHeight - 130) / 2
    if (Math.abs(y - middle) > innerHeight * 0.14) scrollBy({ top: y - middle, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [idx, focusY, narrow, view])

  const callPos = (): [number, number] => {
    if (self) { const [x, y] = pos.get(cur!.from)!; return [x, y - 66] }
    const [x1, y1, x2, y2] = seg!
    const dy = Math.abs(y2 - y1)
    if (!narrow || dy < 20) return [(x1 + x2) / 2, (y1 + y2) / 2 - 26]
    // On a phone, sit just below the upper device's label.
    const [ax, ay] = pos.get(cur!.from)!, [bx, by] = pos.get(cur!.to)!
    const y = Math.min(ay, by) + 89
    const x = ax + ((bx - ax) * (y - ay)) / (by - ay)
    return [Math.max(view.x0 + callW / 2 + 2, Math.min(view.x0 + view.w - callW / 2 - 2, x)), y]
  }
  const label = cur ? `Event ${cur.n}: ${cur.info}` : 'Network diagram. Press play to start.'

  return (
    <svg ref={root} className="topo" viewBox={`${view.x0} ${view.y0} ${view.w} ${view.h}`} role="img" aria-label={label}
      style={narrow ? { aspectRatio: `${view.w} / ${view.h}` } : undefined}>
      <g>
        {edges.map(([k, ed]) => {
          const [x1, y1, x2, y2] = line(ed.a, ed.b)
          return <line key={k} className={`edge f-${ed.flow}${ed.seen ? ' seen' : ''}${ed.active ? ' active' : ''}`} x1={x1} y1={y1} x2={x2} y2={y2} />
        })}
        {seg && <line key={'t' + idx} ref={trail} className={`trail f-${cur!.flow}`} x1={seg[0]} y1={seg[1]} x2={seg[0]} y2={seg[1]} />}
        {nodes.map((x) => {
          const [px, py] = pos.get(x.id)!
          const cls = cur
            ? x.id === cur.from || x.id === cur.to ? ` lit f-${cur.flow}` : stepNodes!.has(x.id) ? ' near' : ' dim'
            : used.has(x.id) ? ' near' : ' dim'
          return (
            <g key={x.id} className={'node' + cls} transform={`translate(${px} ${py})`}>
              {self && x.id === cur!.from && <ellipse className={`ring f-${cur!.flow}`} cx="0" cy="12" rx="60" ry="33" />}
              <g className="zoom"><IsoNode kind={x.kind} badge={x.badge} /></g>
              <text className="nlabel" y="57" textAnchor="middle">{x.label}</text>
              <text className="nsub" y="73" textAnchor="middle">{x.sub}</text>
            </g>
          )
        })}
        {seg && (
          <g ref={token} className={`token f-${cur!.flow}`}>
            <polygon points="0,-9 9,-4 0,1 -9,-4" /><polygon points="-9,-4 0,1 0,11 -9,6" /><polygon points="9,-4 0,1 0,11 9,6" />
          </g>
        )}
        {cur?.drop && (
          <g ref={cross} className="cross" style={{ opacity: 0 }} transform={seg ? `translate(${seg[0] + (seg[2] - seg[0]) * 0.52} ${seg[1] + (seg[3] - seg[1]) * 0.52})` : `translate(${pos.get(cur.from)![0]} ${pos.get(cur.from)![1]})`}>
            <circle r="13" /><path d="M-5,-5 L5,5 M5,-5 L-5,5" />
          </g>
        )}
        {cur && (
          <g key={'c' + idx} className={`call f-${cur.flow}`} transform={`translate(${callPos().join(' ')})`}>
            <rect x={-callW / 2} y="-12" width={callW} height="24" /><text y="4.5" textAnchor="middle">{call}</text>
          </g>
        )}
      </g>
    </svg>
  )
}
