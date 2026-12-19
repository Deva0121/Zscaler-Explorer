import type { Segment } from '../../lib/frames'

const LIMIT = 320

export function RawDumpView({ segs }: { segs: Segment[] }) {
  if (!segs.length) return <p className="note">This decision is made in memory on the device, so no packet crosses the wire. Use the structured view to read the record it leaves behind.</p>
  const all = segs.flatMap((sg) => sg.bytes.map((b) => ({ b, kind: sg.kind, opaque: sg.opaque })))
  const shown = all.slice(0, LIMIT)
  const rows = Array.from({ length: Math.ceil(shown.length / 16) }, (_, i) => shown.slice(i * 16, i * 16 + 16))
  return (
    <>
      <div className="hexkey">
        {segs.map((x, i) => <span key={i} className={'k-' + x.kind}><i />{x.name}{x.opaque ? ' (opaque)' : ''}</span>)}
      </div>
      <div className="hex">
        {rows.map((r, i) => (
          <div key={i}>
            <span className="off">{(i * 16).toString(16).padStart(4, '0')}</span>
            <span className="bytes">{r.map((c, j) => <i key={j} className={`k-${c.kind}${c.opaque ? ' opq' : ''}`}>{c.b.toString(16).padStart(2, '0')}</i>)}</span>
            <span className="asc">{r.map((c, j) => <i key={j} className={`k-${c.kind}${c.opaque ? ' opq' : ''}`}>{c.b >= 32 && c.b < 127 ? String.fromCharCode(c.b) : '.'}</i>)}</span>
          </div>
        ))}
      </div>
      {all.length > LIMIT && <p className="note">{all.length - LIMIT} more bytes of the same payload are not shown.</p>}
    </>
  )
}
