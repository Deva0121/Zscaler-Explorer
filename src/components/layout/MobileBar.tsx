import type { PlayEvent, Step } from '../../types/explorer'
import type { Player } from '../../lib/usePlayer'
import { Icon } from './Icon'

type Tab = 'home' | 'list' | 'search' | 'desk' | 'hub'
const TABS: [Tab, 'diagram' | 'list' | 'search' | 'check' | 'chat', string][] = [
  ['home', 'diagram', 'Explore'], ['list', 'list', 'Modules'], ['search', 'search', 'Search'], ['desk', 'check', 'Live Desk'], ['hub', 'chat', 'Interview'],
]

interface Props { hub: boolean; overlay: string | null; act: (t: Tab) => void; player: Player; events: PlayEvent[]; steps: Step[] }

/** Phone only: playback and the five main places stay within thumb reach. */
export function MobileBar({ hub, overlay, act, player, events, steps }: Props) {
  const { idx, playing } = player
  const ev = idx >= 0 ? events[idx] : null
  const on: Tab = overlay === 'list' || overlay === 'search' || overlay === 'desk' ? overlay : hub ? 'hub' : 'home'
  return (
    <div className="mobile">
      {!hub && (
        <div className="mini" role="group" aria-label="Playback">
          <i className="miniprog" style={{ width: `${((idx + 1) / events.length) * 100}%` }} />
          <button aria-label="Previous event" disabled={idx < 0} onClick={player.prev}><Icon name="prev" /></button>
          <button className="go" aria-label={playing ? 'Pause' : 'Play'} onClick={player.toggle}><Icon name={playing ? 'pause' : 'play'} /></button>
          <button aria-label="Next event" disabled={idx >= events.length - 1} onClick={player.next}><Icon name="next" /></button>
          <p aria-live="polite">{ev ? <><b>{idx + 1}/{events.length} {steps[ev.step].title}</b><span>{ev.info}</span></> : <><b>{steps.length} STEPS, {events.length} EVENTS</b><span>Press play to start</span></>}</p>
        </div>
      )}
      <nav aria-label="Main">
        {TABS.map(([id, icon, label]) => <button key={id} aria-current={on === id ? 'page' : undefined} onClick={() => act(id)}><Icon name={icon} />{label}</button>)}
      </nav>
    </div>
  )
}
