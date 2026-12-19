import { useEffect, useRef, useState } from 'react'
import { CATS, MODULES } from '../../data'
import type { Step, Variant } from '../../types/explorer'
import { Icon } from './Icon'

interface Props {
  current: string
  steps: Step[]
  active: number
  visited: (step: number) => boolean
  variant: Variant | null
  openModule: (id: string) => void
  openStep: (i: number) => void
}

export function Sidebar({ current, steps, active, visited, variant, openModule, openStep }: Props) {
  const [cat, setCat] = useState('ALL')
  const [shut, setShut] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const mods = MODULES.filter((m) => cat === 'ALL' || m.cat === cat)
  useEffect(() => {
    setShut(false)
    const el = list.current?.querySelector<HTMLElement>('.cur')
    if (el && list.current) list.current.scrollTo({ top: el.offsetTop - 8 })
  }, [current])

  return (
    <nav className="side" aria-label="Modules">
      <h2>MODULES</h2>
      <div className="cats" role="group" aria-label="Category">
        {CATS.map((c) => <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label} <i>{c.id === 'ALL' ? MODULES.length : MODULES.filter((m) => m.cat === c.id).length}</i></button>)}
      </div>
      <ul className="mods" ref={list}>
        {mods.map((m) => {
          const on = m.id === current
          return (
            <li key={m.id} className={on ? 'cur' : ''}>
              <button className="mod" aria-expanded={on && !shut} onClick={() => (on ? setShut(!shut) : openModule(m.id))}>
                <span className="mid">{m.id}</span><span><b>{m.short}</b><small>{m.title}</small></span><Icon name={on && !shut ? 'down' : 'next'} />
              </button>
              {on && !shut && (
                <ol className="steps">
                  {variant && <li className={'vname ' + (variant.tone === 'fault' ? 'f-bad' : 'f-data')}>{variant.name}</li>}
                  {steps.map((x, i) => {
                    const st = i === active ? 'active' : visited(i) ? 'done' : ''
                    return (
                      <li key={i} className={st}>
                        <button onClick={() => openStep(i)} aria-current={i === active ? 'step' : undefined}><i>{st === 'done' ? '✓' : i + 1}</i><span><b>{x.title}</b><small>{x.take}</small></span></button>
                      </li>
                    )
                  })}
                </ol>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
