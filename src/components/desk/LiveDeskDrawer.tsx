import { useState } from 'react'
import { DESK, EMPTY, PLANE_OPTIONS, summary, type Ticket } from '../../data/troubleshoot'
import { copyText, load, save } from '../../lib/router'
import { Dialog } from '../modals/Dialog'

export function LiveDeskDrawer({ close, openModule }: { close: () => void; openModule: (id: string) => void }) {
  const [t, setT] = useState<Ticket>(() => ({ ...EMPTY, ...load<Partial<Ticket>>('desk', {}) }))
  const [msg, setMsg] = useState('')
  const set = (p: Partial<Ticket>) => { const x = { ...t, ...p }; setT(x); save('desk', x); setMsg('') }
  const field = (k: 'user' | 'device' | 'zcc' | 'app' | 'evidence' | 'pilot' | 'window', label: string, ph: string) => (
    <label className="fld" key={k}><span>{label}</span><input id={'desk-' + k} value={t[k]} placeholder={ph} onChange={(x) => set({ [k]: x.target.value })} autoComplete="off" /></label>
  )
  const bodies = [
    <>
      {field('user', 'User (IdP name)', 'a.rao@corp.example')}
      {field('device', 'Device', 'LT-4471, Windows 11')}
      {field('zcc', 'ZCC version', 'From the ZCC About page')}
      <div className="fld"><span>Trusted Network</span><div className="seg2">{['Yes', 'No'].map((o) => <button key={o} aria-pressed={t.trusted === o} onClick={() => set({ trusted: t.trusted === o ? '' : o })}>{o}</button>)}</div></div>
      {field('app', 'Exact URL or app', 'outlook.office.com')}
    </>,
    <>
      <div className="planes">{PLANE_OPTIONS.map(([id, what]) => <button key={id} aria-pressed={t.plane.startsWith(id)} onClick={() => set({ plane: `${id} (${what})` })}><b>{id}</b>{what}</button>)}</div>
      {t.plane && <p className="note">{PLANE_OPTIONS.find((p) => t.plane.startsWith(p[0]))![2]}</p>}
    </>,
    field('evidence', 'One log line or one hop', 'Web Insights 09:14, Blocked, rule O365_Block'),
    <>{field('pilot', 'Pilot result', 'What changed for this user only')}{field('window', 'Change window', 'Sat 22:00, owner')}</>,
  ]
  const count = t.done.filter(Boolean).length
  return (
    <Dialog className="drawer right" label="Live Desk" close={close}>
      <header><h2>LIVE DESK <small>{count} OF 4</small></h2><button className="btn" onClick={close}>CLOSE</button></header>
      <div className="body">
        <p className="lead">Stay on the phone and work in this order.</p>
        <ol className="desk">
          {DESK.map((d, i) => (
            <li key={d.title} className={t.done[i] ? 'done' : ''}>
              <label className="chk"><input id={'desk-done-' + i} type="checkbox" checked={t.done[i]} onChange={() => set({ done: t.done.map((x, j) => (j === i ? !x : x)) })} /><b>{i + 1}. {d.title}</b></label>
              <p>{d.text}</p>
              {bodies[i]}
            </li>
          ))}
        </ol>
        <h3>TICKET SUMMARY</h3>
        <pre className="ticket">{summary(t)}</pre>
        <div className="row">
          <button className="btn primary" onClick={async () => setMsg((await copyText(summary(t))) ? 'Copied.' : 'Copy was refused here. Select the text above instead.')}>COPY SUMMARY</button>
          <button className="btn" onClick={() => { set({ ...EMPTY }); setMsg('Cleared.') }}>CLEAR</button>
          <span role="status">{msg}</span>
        </div>
        <p className="note">Notes stay in this browser only. Practise on:{' '}
          {['M18', 'M19', 'M20'].map((m) => <button key={m} className="link" onClick={() => openModule(m)}>{m}</button>)}</p>
      </div>
    </Dialog>
  )
}
