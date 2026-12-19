import { PLANES } from '../../types/explorer'
import type { ModuleDefinition, NodeDef, PlayEvent, Step, Variant } from '../../types/explorer'
import type { Player } from '../../lib/usePlayer'
import { ipOf, sizeLabel } from '../../lib/frames'

interface Props {
  mod: ModuleDefinition
  variant: Variant | null
  steps: Step[]
  nodes: NodeDef[]
  events: PlayEvent[]
  player: Player
  inspect: (i: number) => void
  openHub: () => void
  openDesk: () => void
}

export function RightInspector({ mod, variant, steps, nodes, events, player, inspect, openHub, openDesk }: Props) {
  if (player.idx < 0) return <Overview mod={mod} variant={variant} start={() => player.toggle()} openHub={openHub} openDesk={openDesk} />
  const ev = events[player.idx]
  const st = steps[ev.step]
  const src = nodes.find((x) => x.id === ev.from)!, dst = nodes.find((x) => x.id === ev.to)!
  const inStep = events.filter((x) => x.step === ev.step)
  const local = ev.from === ev.to
  return (
    <aside className="insp" aria-label="Step details">
      <header><h2>STEP DETAILS</h2><button className="link" onClick={player.reset}>‹ OVERVIEW</button></header>
      <div className="body">
        <p className="count">STEP {ev.step + 1} OF {steps.length}{variant && <span className={variant.tone === 'fault' ? 'f-bad' : 'f-data'}>{variant.name}</span>}</p>
        <h3>{st.title}</h3>
        <p className="take">{st.take}</p>
        <p>{st.body}</p>
        <button className={'card f-' + ev.flow} onClick={() => inspect(player.idx)} aria-label={`Inspect event ${ev.n}`}>
          <span className="cardtop"><b>{ev.ch}</b><span>EVENT {inStep.indexOf(ev) + 1} OF {inStep.length}</span></span>
          <span className="cardends"><span><b>{src.label}</b>{ipOf(src) !== '-' && <small>{ipOf(src)}</small>}</span>{local ? <i>local</i> : <><i>{ev.drop ? '✕' : '→'}</i><span><b>{dst.label}</b>{ipOf(dst) !== '-' && <small>{ipOf(dst)}</small>}</span></>}</span>
          <span className="cardinfo">{ev.info}</span>
          <span className="cardfoot"><span>No. {ev.n}</span><span>{sizeLabel(ev, src, dst)}</span><span>INSPECT ›</span></span>
        </button>
        <dl className="kv">{st.kv.map(([k, v]) => <div key={k} className={/TRAP|DO NOT/.test(k) ? 'trap' : ''}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {st.cta === 'hub' && <button className="btn primary wide" onClick={openHub}>OPEN INTERVIEW HUB</button>}
        {st.cta === 'desk' && <button className="btn primary wide" onClick={openDesk}>OPEN LIVE DESK</button>}
      </div>
    </aside>
  )
}

function Overview({ mod, variant, start, openHub, openDesk }: { mod: ModuleDefinition; variant: Variant | null; start: () => void; openHub: () => void; openDesk: () => void }) {
  return (
    <aside className="insp" aria-label="Module overview">
      <header><h2>MODULE OVERVIEW</h2><span className="count">{mod.id}</span></header>
      <div className="body">
        <h3>{mod.title}</h3>
        <p>{variant ? variant.brief : mod.overview}</p>
        <button className="btn primary wide" onClick={start}>PLAY THE WALKTHROUGH</button>
        <dl className="kv spec">
          <div><dt>PLANE</dt><dd>{mod.planes.length === 7 ? 'All seven planes' : mod.planes.map((p) => `${p} ${PLANES[p - 1]}`).join(', ')}</dd></div>
          {mod.spec.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <h4>TOPICS</h4>
        <ul className="topics">{mod.topics.map((t) => <li key={t}>{t}</li>)}</ul>
        {['M14', 'M21'].includes(mod.id) && <button className="btn wide" onClick={openHub}>OPEN INTERVIEW HUB</button>}
        {['M18', 'M19', 'M20'].includes(mod.id) && <button className="btn wide" onClick={openDesk}>OPEN LIVE DESK</button>}
        <p className="note">Independent study tool, not affiliated with Zscaler. Log rows are invented examples.</p>
      </div>
    </aside>
  )
}
