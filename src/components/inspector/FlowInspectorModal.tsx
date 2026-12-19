import { useMemo, useState } from 'react'
import { buildFrame, ipOf, isLocal, sizeLabel } from '../../lib/frames'
import type { Field, Inset, NodeDef, PlayEvent, Step } from '../../types/explorer'
import { Dialog } from '../modals/Dialog'
import { EncapBar, HopBar } from './EncapBar'
import { RawDumpView } from './RawDumpView'

interface Props {
  events: PlayEvent[]
  steps: Step[]
  nodes: NodeDef[]
  index: number
  setIndex: (i: number) => void
  close: () => void
}

export function FlowInspectorModal({ events, steps, nodes, index, setIndex, close }: Props) {
  const [tab, setTab] = useState<'json' | 'hex'>('json')
  const ev = events[index]
  const src = nodes.find((x) => x.id === ev.from)!
  const dst = nodes.find((x) => x.id === ev.to)!
  const segs = useMemo(() => buildFrame(ev, src, dst), [ev, src, dst])
  const inset: Inset | undefined = steps[ev.step].inset
  const local = isLocal(ev)

  const base: Field[] = [
    ['Event', ev.info, 'What happened at this point in the flow.'],
    ['Result', ev.drop ? 'Dropped' : ev.flow === 'bad' ? 'Blocked or failed' : 'Passed', 'Outcome on this hop only.'],
    ...(local ? ([['Evaluated at', dst.label, 'The device that made this decision.']] as Field[]) : []),
    ...(ev.rtt ? ([['Timing', ev.rtt, 'Measured time for this event.']] as Field[]) : []),
  ]
  const record = { no: ev.n, time: +ev.t.toFixed(3), channel: ev.ch, source: src.label, destination: dst.label, ...Object.fromEntries([...base, ...(ev.f ?? [])].map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]+/g, '_'), v])) }

  return (
    <Dialog className="flowmodal" label={`Event ${ev.n} detail`} close={close}
      onKeyDown={(k) => {
        if (k.key === 'ArrowRight' && index < events.length - 1) setIndex(index + 1)
        if (k.key === 'ArrowLeft' && index > 0) setIndex(index - 1)
      }}>
      <header>
        <div>
          <h2>EVENT {ev.n} <small>OF {events.length}</small></h2>
          <span className={'chip f-' + ev.flow}>{ev.ch}</span>
          <time>{ev.t.toFixed(3)}s</time>
        </div>
        <nav>
          <button className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)} aria-label="Previous event">‹</button>
          <button className="btn" disabled={index === events.length - 1} onClick={() => setIndex(index + 1)} aria-label="Next event">›</button>
          <button className="btn" onClick={close}>CLOSE</button>
        </nav>
      </header>
      <div className="body">
        <p className="ends"><b>{src.label}</b> {ipOf(src) !== '-' && ipOf(src)}{ev.from === ev.to ? null : <> → <b>{dst.label}</b> {ipOf(dst) !== '-' && ipOf(dst)}</>}</p>
        <p className="lead">{ev.info}</p>

        {segs.length > 0 && <EncapBar label={`Encapsulation, ${sizeLabel({ ...ev, rtt: undefined }, src, dst)} on the wire`} segs={segs.map((x) => [x.name, x.bytes.length, x.kind])} />}
        {inset?.t === 'hops' && inset.rows.map((r) => <HopBar key={r.label} label={`Hop latency, ${r.label}`} hops={r.hops} max={Math.max(...inset.rows.map((q) => q.hops.reduce((a, h) => a + h[1], 0)))} />)}

        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'json'} onClick={() => setTab('json')}>STRUCTURED JSON / LOG</button>
          <button role="tab" aria-selected={tab === 'hex'} onClick={() => setTab('hex')}>HEADER / HEX</button>
        </div>
        {tab === 'hex' ? <RawDumpView segs={segs} /> : (
          <>
            {ev.raw && <pre>{ev.raw}</pre>}
            <FieldTable title={ev.f ? 'DECODED RECORD' : 'EVENT RECORD'} rows={[...(ev.f ?? []), ...base]} />
            <details open={!ev.raw && !ev.f}><summary>JSON</summary><pre>{JSON.stringify(record, null, 2)}</pre></details>
          </>
        )}
        {segs.map((x, i) => x.fields.length > 0 && <FieldTable key={i} title={x.name.toUpperCase() + (x.opaque ? ', OPAQUE' : '')} rows={x.fields} />)}
        <p className="note">E.G. marks invented example values. Addresses come from documentation and private ranges.</p>
      </div>
    </Dialog>
  )
}

function FieldTable({ title, rows }: { title: string; rows: Field[] }) {
  return (
    <section className="fields">
      <h3>{title}</h3>
      <dl>{rows.map(([k, v, why], i) => <div key={i}><dt>{k}</dt><dd><code>{v}</code> <i className="eg">E.G.</i><p>{why}</p></dd></div>)}</dl>
    </section>
  )
}
