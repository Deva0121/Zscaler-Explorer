import type { Inset } from '../../types/explorer'
import { EncapBar, HopBar } from '../inspector/EncapBar'

const STATE: Record<string, string> = { pass: 'PASS', hit: 'HIT', stop: 'STOP', skip: 'SKIPPED', next: 'WAITING' }

/** The module-specific instrument under the diagram: policy conveyor, encapsulation bar, hop chart, gauge or module map. */
export function InsetStrip({ inset, openModule }: { inset: Inset; openModule: (id: string) => void }) {
  return (
    <section className="inset" aria-label={inset.title}>
      <h3>{inset.title}</h3>
      {inset.t === 'gates' && (
        <ol className="gates">
          {inset.items.map(([name, state, note], i) => (
            <li key={i} className={state}><b>{name}</b><span>{note ?? STATE[state]}</span></li>
          ))}
        </ol>
      )}
      {inset.t === 'encap' && inset.rows.map((r) => <EncapBar key={r.label} label={r.label} segs={r.segs} />)}
      {inset.t === 'hops' && inset.rows.map((r) => <HopBar key={r.label} label={r.label} hops={r.hops} max={Math.max(...inset.rows.map((q) => q.hops.reduce((a, h) => a + h[1], 0)))} />)}
      {inset.t === 'gauge' && (
        <div className="gauge">
          <b>{inset.value}</b>
          <div><i style={{ left: `${inset.value}%` }} /></div>
          <span>{inset.note}</span>
        </div>
      )}
      {inset.t === 'mods' && (
        <div className="modmap">
          {inset.groups.map(([label, ids]) => (
            <div key={label}><span>{label}</span>{ids.map((id) => <button key={id} onClick={() => openModule(id)}>{id}</button>)}</div>
          ))}
        </div>
      )}
    </section>
  )
}
