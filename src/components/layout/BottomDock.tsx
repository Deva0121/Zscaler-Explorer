import { useEffect, useRef } from 'react'
import { FLOW_NAME, type Flow, type NodeDef, type PlayEvent } from '../../types/explorer'
import type { Player } from '../../lib/usePlayer'
import { sizeLabel } from '../../lib/frames'
import { Icon } from './Icon'

export const SPEEDS = [0.5, 1, 1.5, 2]

export function BottomDock({ events, nodes, player, inspect }: { events: PlayEvent[]; nodes: NodeDef[]; player: Player; inspect: (i: number) => void }) {
  const { idx, playing, speed } = player
  const box = useRef<HTMLDivElement>(null)
  const name = (id: string) => nodes.find((x) => x.id === id)!
  const flows = (['ctl', 'data', 'app', 'tel', 'bad'] as Flow[]).filter((f) => events.some((x) => x.flow === f))

  useEffect(() => {
    const el = box.current
    const row = el?.querySelector<HTMLElement>('tr.on')
    if (!el) return
    if (!row) { el.scrollTop = 0; return }
    const top = row.offsetTop - 30
    if (top < el.scrollTop || row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTo({ top: Math.max(0, top - 20) })
  }, [idx, events])

  return (
    <section className="dock" aria-label="Traffic and log flow">
      <header>
        <h2>TRAFFIC &amp; LOG FLOW</h2>
        <ul className="key">{flows.map((f) => <li key={f} className={'f-' + f}><i />{FLOW_NAME[f]}</li>)}</ul>
        <div className="play">
          <div className="seg2" role="group" aria-label="Speed">{SPEEDS.map((x) => <button key={x} aria-pressed={speed === x} onClick={() => player.setSpeed(x)}>{x}×</button>)}</div>
          <button className="btn ico" aria-label="Previous event" disabled={idx < 0} onClick={player.prev}><Icon name="prev" /></button>
          <button className="btn primary pp" onClick={player.toggle}><Icon name={playing ? 'pause' : 'play'} />{playing ? 'PAUSE' : 'PLAY'}</button>
          <button className="btn" disabled={idx >= events.length - 1} onClick={player.next}>STEP</button>
          <button className="btn" onClick={player.reset}><Icon name="reset" /><span className="wideonly">RESET</span></button>
        </div>
      </header>
      <div className="tbl" ref={box}>
        <table>
          <thead><tr><th>NO.</th><th className="opt">TIME</th><th>SOURCE</th><th>DESTINATION</th><th className="opt">CHANNEL</th><th>EVENT / INFO</th><th className="opt">SIZE / RTT</th></tr></thead>
          <tbody>
            {events.map((ev, i) => (
              <tr key={i} className={`f-${ev.flow}${i === idx ? ' on' : i < idx ? ' past' : ''}`} tabIndex={0} aria-current={i === idx || undefined}
                onClick={() => { player.go(i); inspect(i) }} onKeyDown={(k) => { if (k.key === 'Enter') { player.go(i); inspect(i) } }}>
                <td><i className="num">{ev.n}</i></td><td className="opt">{ev.t.toFixed(3)}s</td><td>{name(ev.from).label}</td><td>{ev.from === ev.to ? 'local' : name(ev.to).label}</td><td className="opt">{ev.ch}</td><td className="info">{ev.drop && <b>DROP </b>}{ev.info}</td><td className="opt">{sizeLabel(ev, name(ev.from), name(ev.to))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
