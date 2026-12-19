import { PLANES } from '../../types/explorer'
import { useInstall } from '../../lib/pwa'
import { Icon } from './Icon'

interface Props {
  planes: number[]
  hub: boolean
  dark: boolean
  listOpen: boolean
  solo: boolean
  act: (a: 'search' | 'list' | 'solo' | 'full' | 'keys' | 'desk' | 'hub' | 'home' | 'install') => void
  setDark: (d: boolean) => void
}

export function Topbar({ planes, hub, dark, listOpen, solo, act, setDark }: Props) {
  const { kind, install } = useInstall()
  const tool = (a: 'list' | 'solo' | 'full' | 'keys', icon: 'list' | 'diagram' | 'full' | 'keys', label: string, on?: boolean) => (
    <button className="btn ico" aria-label={label} title={label} aria-pressed={on} onClick={() => act(a)}><Icon name={icon} /></button>
  )
  return (
    <header className="topbar">
      <button className="brand" onClick={() => act('home')} aria-label="Zscaler Explorer, go to the explorer">
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path className="vf" d="M2 10V2h8 M38 2h8v8 M46 38v8h-8 M10 46H2v-8" />
          <path className="b1" d="M24 8l14 7-14 7-14-7z" /><path className="b2" d="M10 20l14 7 14-7v5l-14 7-14-7z" /><path className="b2" d="M10 29l14 7 14-7v5l-14 7-14-7z" />
        </svg>
        <span><b>ZSCALER <em>EXPLORER</em></b><small>ZERO TRUST ARCHITECTURE &amp; LIVE TROUBLESHOOTING</small></span>
      </button>
      {!hub && (
        <div className="planestrip">
          <div><span>ZTE LAYER</span><b>{!planes.length ? 'OUTSIDE ZTE' : planes.length === 7 ? 'ALL PLANES' : planes.length > 2 ? `${planes.length} PLANES` : planes.map((p) => PLANES[p - 1]).join(' + ')}</b></div>
          <ol>{PLANES.map((p, i) => <li key={p} className={planes.includes(i + 1) ? 'on' : ''} title={p}>{i + 1}</li>)}</ol>
        </div>
      )}
      <div className="tools">
        <button className="btn searchbtn" onClick={() => act('search')}><Icon name="search" /><span>Search syllabus, logs &amp; Q&amp;A</span><kbd>Ctrl K</kbd></button>
        {!hub && <div className="group">{tool('list', 'list', 'Module list', listOpen)}{tool('solo', 'diagram', 'Diagram only', solo)}{tool('full', 'full', 'Fullscreen')}{tool('keys', 'keys', 'Keyboard shortcuts')}</div>}
        {kind && <button className="btn inst" onClick={() => (kind === 'ios' ? act('install') : void install())}><Icon name="get" />INSTALL</button>}
        <button className="btn" onClick={() => act('desk')}>LIVE DESK</button>
        <button className="btn" aria-pressed={hub} onClick={() => act('hub')}>INTERVIEW HUB</button>
        <div className="group seg2" role="group" aria-label="Theme">
          <button aria-pressed={!dark} aria-label="Light mode" title="Light mode" onClick={() => setDark(false)}><Icon name="sun" /></button>
          <button aria-pressed={dark} aria-label="Dark mode" title="Dark mode" onClick={() => setDark(true)}><Icon name="moon" /></button>
        </div>
      </div>
    </header>
  )
}
