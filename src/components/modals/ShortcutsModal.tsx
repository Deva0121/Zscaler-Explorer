import { Dialog } from './Dialog'

const KEYS: [string[], string][] = [
  [['Space'], 'Play or pause'],
  [['S', '→'], 'Next event'],
  [['←'], 'Previous event'],
  [['[', ']'], 'Slower or faster'],
  [['R'], 'Reset the simulation'],
  [['V'], 'Cycle the stage view'],
  [['T'], 'Switch dark and light'],
  [['Ctrl K', '/'], 'Search'],
  [['D'], 'Live Desk checklist'],
  [['I'], 'Interview Hub'],
  [['?'], 'This list'],
  [['Esc'], 'Close an overlay'],
]

export function ShortcutsModal({ close }: { close: () => void }) {
  return (
    <Dialog className="keys" label="Keyboard shortcuts" close={close}>
      <header><h2>KEYBOARD SHORTCUTS</h2><button className="btn" onClick={close}>CLOSE</button></header>
      <dl className="body">{KEYS.map(([k, t]) => <div key={t}><dt>{k.map((x) => <kbd key={x}>{x}</kbd>)}</dt><dd>{t}</dd></div>)}</dl>
      <p className="note pad">Independent study tool, not affiliated with or endorsed by Zscaler, CyberArk or Palo Alto Networks. All users, addresses and log rows are invented.</p>
    </Dialog>
  )
}
