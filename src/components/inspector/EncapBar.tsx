import type { SegKind } from '../../types/explorer'

/** Proportional bar. Small headers keep a readable minimum width, so the byte count is printed on every part. */
export function EncapBar({ label, segs }: { label: string; segs: [string, number, SegKind][] }) {
  const total = segs.reduce((a, x) => a + x[1], 0)
  return (
    <div className="encap">
      <div className="barhead"><span>{label}</span><b>{total} B</b></div>
      <div className="bar">
        {segs.map(([name, b, kind], i) => (
          <div key={i} className={'seg k-' + kind} style={{ flexGrow: Math.max(b, total * 0.035) }} title={`${name}: ${b} B`}>
            <b>{name}</b><span>{b}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function HopBar({ label, hops, max }: { label: string; hops: [string, number, boolean?][]; max: number }) {
  const total = hops.reduce((a, x) => a + x[1], 0)
  return (
    <div className="encap">
      <div className="barhead"><span>{label}</span><b>{total} ms</b></div>
      <div className="bar" style={{ width: `${Math.max(46, (total / max) * 100)}%` }}>
        {hops.map(([name, ms, bad]) => (
          <div key={name} className={'seg hop' + (bad ? ' badhop' : '')} style={{ flexGrow: Math.max(ms, total * 0.09) }} title={`${name}: ${ms} ms`}>
            <b>{name}</b><span>{ms}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
