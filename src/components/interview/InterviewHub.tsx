import { useEffect, useState } from 'react'
import { QA, QA_TOPICS } from '../../data/interviewQa'
import { byId } from '../../data'
import type { QaCard } from '../../types/explorer'
import { load, save } from '../../lib/router'

const LEVELS: [string, string][] = [['ALL', 'ALL'], ['L1', 'L1: WHAT IS IT'], ['L2', 'L2: PATH'], ['L3', 'L3: TICKET']]

export function InterviewHub({ focus, replay, back }: { focus: string | null; replay: (m: string) => void; back: () => void }) {
  const [level, setLevel] = useState('ALL')
  const [topic, setTopic] = useState('ALL')
  const [practice, setPractice] = useState(() => load('practice', false))
  const [shown, setShown] = useState<Record<string, number>>({})
  const list = QA.filter((q) => (level === 'ALL' || q.level === level) && (topic === 'ALL' || q.topics.includes(topic)))
  useEffect(() => { if (focus) document.getElementById('card-' + focus)?.scrollIntoView({ block: 'center' }) }, [focus])

  return (
    <main className="hub">
      <header>
        <div>
          <button className="btn" onClick={back}>‹ EXPLORER</button>
          <h1>INTERVIEW HUB</h1>
          <p>Ten questions, each answered in one sentence first. Say the evidence next, then the trap.</p>
        </div>
        <label className="switch"><input id="practice" type="checkbox" checked={practice} onChange={(x) => { setPractice(x.target.checked); save('practice', x.target.checked); setShown({}) }} /><span>PRACTICE MODE</span></label>
      </header>
      <div className="filters">
        <div role="group" aria-label="Level">{LEVELS.map(([id, l]) => <button key={id} aria-pressed={level === id} onClick={() => setLevel(id)}>{l}</button>)}</div>
        <div role="group" aria-label="Topic">{['ALL', ...QA_TOPICS].map((x) => <button key={x} aria-pressed={topic === x} onClick={() => setTopic(x)}>{x}</button>)}</div>
      </div>
      <div className="cards">
        {list.map((q) => <Card key={q.id} q={q} open={practice ? (shown[q.id] ?? 0) : q.slots.length} focus={focus === q.id}
          reveal={() => setShown({ ...shown, [q.id]: (shown[q.id] ?? 0) + 1 })} hide={() => setShown({ ...shown, [q.id]: 0 })} practice={practice} replay={replay} />)}
      </div>
      {!list.length && <p className="note pad">No question has both tags. Set one filter back to ALL.</p>}
    </main>
  )
}

function Card({ q, open, focus, practice, reveal, hide, replay }: { q: QaCard; open: number; focus: boolean; practice: boolean; reveal: () => void; hide: () => void; replay: (m: string) => void }) {
  return (
    <article id={'card-' + q.id} className={focus ? 'focus' : ''}>
      <header><span>{q.id}</span><span className="tag">{q.level}</span>{q.topics.map((t) => <span key={t} className="tag">{t}</span>)}</header>
      <h2>{q.q}</h2>
      <dl>{q.slots.slice(0, open).map((x) => <div key={x.kind} className={'slot ' + x.kind.toLowerCase()}><dt>{x.kind.toUpperCase()}</dt><dd>{x.text}</dd></div>)}</dl>
      <footer>
        {practice && open < q.slots.length && <button className="btn primary" onClick={reveal}>REVEAL {q.slots[open].kind.toUpperCase()}</button>}
        {practice && open > 0 && <button className="btn" onClick={hide}>HIDE</button>}
        {q.links.map((m) => <button key={m} className="btn" onClick={() => replay(m)} title={byId(m).title}>▶ REPLAY DIAGRAM {m}</button>)}
      </footer>
    </article>
  )
}
