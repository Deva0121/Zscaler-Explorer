import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { byId, flatten } from './data'
import { load, readRoute, save, writeRoute } from './lib/router'
import { usePlayer } from './lib/usePlayer'
import { BottomDock, SPEEDS } from './components/layout/BottomDock'
import { MobileBar } from './components/layout/MobileBar'
import { RightInspector } from './components/layout/RightInspector'
import { Sidebar } from './components/layout/Sidebar'
import { Stage, type View } from './components/layout/Stage'
import { Topbar } from './components/layout/Topbar'
import { LiveDeskDrawer } from './components/desk/LiveDeskDrawer'
import { FlowInspectorModal } from './components/inspector/FlowInspectorModal'
import { InterviewHub } from './components/interview/InterviewHub'
import { Dialog } from './components/modals/Dialog'
import { InstallModal } from './components/modals/InstallModal'
import { SearchModal, type Target } from './components/modals/SearchModal'
import { ShortcutsModal } from './components/modals/ShortcutsModal'

type Overlay = 'search' | 'keys' | 'desk' | 'list' | 'flow' | 'install' | null

const useMedia = (q: string) => {
  const [m, setM] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const mm = matchMedia(q)
    const f = () => setM(mm.matches)
    f()
    mm.addEventListener('change', f)
    return () => mm.removeEventListener('change', f)
  }, [q])
  return m
}

const startDark = () => {
  const saved = load<boolean | null>('dark', null)
  if (saved !== null) return saved
  return document.documentElement.dataset.theme !== 'light'
}

export default function App() {
  const first = useRef(readRoute())
  const [hub, setHub] = useState(first.current.hub)
  const [qa, setQa] = useState<string | null>(null)
  const [modId, setModId] = useState(byId(first.current.m).id)
  const [varId, setVarId] = useState<string | null>(first.current.scenario)
  const [view, setView] = useState<View>(first.current.scenario ? 'scenario' : 'topology')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [flowIdx, setFlowIdx] = useState(0)
  const [dark, setDarkState] = useState(startDark)
  const [list, setList] = useState(true)
  const [solo, setSolo] = useState(false)
  const [seen, setSeen] = useState<Record<string, 1>>(() => load('seen', {}))
  const wide = useMedia('(min-width: 1280px)')
  const narrow = useMedia('(max-width: 767px)')

  const mod = byId(modId)
  const variant = mod.variants?.find((v) => v.id === varId) ?? null
  const steps = variant?.steps ?? mod.steps
  const nodes = variant?.nodes ?? mod.nodes
  const events = useMemo(() => flatten(steps), [steps])
  const player = usePlayer(events.length)
  const { go, idx } = player
  const active = idx >= 0 && idx < events.length ? events[idx].step : -1

  const setDark = useCallback((d: boolean) => { setDarkState(d); save('dark', d) }, [])
  useEffect(() => { 
    document.documentElement.dataset.mode = dark ? 'dark' : 'light'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0b1020' : '#fdfdfe')
  }, [dark])

  const open = useCallback((m: string, sc: string | null = null, step = 0, play = false) => {
    const md = byId(m)
    const v = md.variants?.find((x) => x.id === sc) ?? null
    setModId(md.id)
    setVarId(v?.id ?? null)
    setView((cur) => (v ? 'scenario' : cur === 'scenario' && !md.variants ? 'topology' : cur))
    const at = step ? flatten((v ?? md).steps).findIndex((x) => x.step === step - 1) : -1
    go(at, play)
    setHub(false)
    setOverlay(null)
  }, [go])

  // Deep link with a step.
  useEffect(() => { const r = first.current; if (r.step) open(r.m, r.scenario, r.step) }, [open])
  useEffect(() => {
    const f = () => { const r = readRoute(); if (r.hub) setHub(true); else open(r.m, r.scenario, r.step ?? 0) }
    addEventListener('popstate', f)
    addEventListener('hashchange', f)
    return () => { removeEventListener('popstate', f); removeEventListener('hashchange', f) }
  }, [open])

  const lastHub = useRef(hub)
  useEffect(() => {
    writeRoute({ hub, m: modId, scenario: variant?.id ?? null, step: active >= 0 ? active + 1 : null }, lastHub.current !== hub)
    lastHub.current = hub
  }, [hub, modId, variant, active])

  const keyOf = (i: number) => `${modId}/${variant?.id ?? 'h'}/${i}`
  useEffect(() => {
    if (active < 0) return
    const k = `${modId}/${variant?.id ?? 'h'}/${active}`
    setSeen((s) => { if (s[k]) return s; const x = { ...s, [k]: 1 as const }; save('seen', x); return x })
  }, [active, modId, variant])

  const cycle = useCallback(() => setView((v) => (v === 'topology' ? 'sequence' : v === 'sequence' && mod.variants ? 'scenario' : 'topology')), [mod])
  const openHub = (id: string | null = null) => { setOverlay(null); setQa(id); setHub(true) }
  const fullscreen = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) }

  useEffect(() => {
    const f = (k: KeyboardEvent) => {
      const el = k.target as HTMLElement
      if ((k.ctrlKey || k.metaKey) && k.key.toLowerCase() === 'k') { k.preventDefault(); setOverlay('search'); return }
      if (overlay || k.ctrlKey || k.metaKey || k.altKey || el.closest('input:not([type=checkbox]),textarea,select,dialog')) return
      const key = k.key.toLowerCase()
      if (key === '/') { k.preventDefault(); setOverlay('search') }
      else if (key === '?') setOverlay('keys')
      else if (key === 't') setDark(!dark)
      else if (key === 'd') setOverlay('desk')
      else if (key === 'i') { setQa(null); setHub(true) }
      else if (hub) { if (key === 'escape') setHub(false) }
      else if (key === ' ') { if (el.matches('button:focus-visible')) return; k.preventDefault(); player.toggle() }
      else if (key === 's' || key === 'arrowright') { k.preventDefault(); player.next() }
      else if (key === 'arrowleft') { k.preventDefault(); player.prev() }
      else if (key === 'r') player.reset()
      else if (key === 'v') cycle()
      else if (key === '[' || key === ']') player.setSpeed((s) => SPEEDS[Math.max(0, Math.min(3, SPEEDS.indexOf(s) + (key === ']' ? 1 : -1)))])
      else if (key === 'escape') setSolo(false)
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [overlay, dark, hub, player, cycle, setDark])

  const side = (
    <Sidebar current={modId} steps={steps} active={active} visited={(i) => !!seen[keyOf(i)]} variant={variant}
      openModule={(id) => { open(id); if (!wide) setOverlay('list') }}
      openStep={(i) => { go(events.findIndex((x) => x.step === i)); setOverlay(null) }} />
  )
  const target = (t: Target) => (t.qa ? openHub(t.qa) : open(t.m!, t.scenario ?? null, t.step ?? 0))
  const showSide = wide && list && !solo

  return (
    <>
      <Topbar planes={active >= 0 ? steps[active].planes : mod.planes} hub={hub} dark={dark} setDark={setDark} listOpen={wide ? list && !solo : overlay === 'list'} solo={solo}
        act={(a) => {
          if (a === 'home') setHub(false)
          else if (a === 'hub') { setQa(null); setHub(!hub) }
          else if (a === 'solo') setSolo(!solo)
          else if (a === 'full') fullscreen()
          else if (a === 'list') { if (!wide) setOverlay('list'); else if (solo) { setSolo(false); setList(true) } else setList(!list) }
          else setOverlay(a)
        }} />
      {hub ? <InterviewHub focus={qa} replay={(m) => open(m, null, 1, true)} back={() => setHub(false)} /> : (
        <main className={'workspace' + (showSide ? '' : ' noside') + (solo ? ' solo' : '')}>
          {showSide && side}
          {!wide && !solo && <button className="btn modbtn" onClick={() => setOverlay('list')}><b>{mod.id}</b><em>{mod.title}</em><span>ALL MODULES</span></button>}
          <Stage mod={mod} variant={variant} nodes={nodes} steps={steps} events={events} player={player} view={view} setView={setView} narrow={narrow}
            pick={(id) => { setVarId(id); go(id ? 0 : -1, !!id) }} openModule={(id) => open(id)} />
          {!solo && <RightInspector mod={mod} variant={variant} steps={steps} nodes={nodes} events={events} player={player}
            inspect={(i) => { setFlowIdx(i); setOverlay('flow') }} openHub={() => openHub()} openDesk={() => setOverlay('desk')} />}
          {!solo && <BottomDock events={events} nodes={nodes} player={player} inspect={(i) => { setFlowIdx(i); setOverlay('flow') }} />}
        </main>
      )}
      {overlay === 'list' && <Dialog className="drawer left" label="Modules" close={() => setOverlay(null)}><button className="btn closer" onClick={() => setOverlay(null)}>CLOSE</button>{side}</Dialog>}
      {narrow && <MobileBar hub={hub} overlay={overlay} player={player} events={events} steps={steps}
        act={(t) => { if (t === 'home') { setHub(false); setOverlay(null) } else if (t === 'hub') openHub(); else { if (t === 'list') setHub(false); setOverlay(t) } }} />}
      {overlay === 'install' && <InstallModal close={() => setOverlay(null)} />}
      {overlay === 'search' && <SearchModal close={() => setOverlay(null)} open={target} />}
      {overlay === 'keys' && <ShortcutsModal close={() => setOverlay(null)} />}
      {overlay === 'desk' && <LiveDeskDrawer close={() => setOverlay(null)} openModule={(m) => open(m)} />}
      {overlay === 'flow' && <FlowInspectorModal events={events} steps={steps} nodes={nodes} index={Math.min(flowIdx, events.length - 1)} setIndex={(i) => { setFlowIdx(i); go(i) }} close={() => setOverlay(null)} />}
    </>
  )
}
