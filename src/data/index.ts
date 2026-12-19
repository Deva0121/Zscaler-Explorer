import type { Category, ModuleDefinition, PlayEvent, Step } from '../types/explorer'

/** Every file in ./modules is picked up here. Adding a module means adding one file. */
const files = import.meta.glob<{ default: ModuleDefinition }>('./modules/m*.ts', { eager: true })

export const MODULES: ModuleDefinition[] = Object.values(files)
  .map((f) => f.default)
  .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))

export const byId = (id: string) => MODULES.find((m) => m.id === id) ?? MODULES[0]

export const CATS: { id: 'ALL' | Category; label: string }[] = [
  { id: 'ALL', label: 'ALL' },
  { id: 'CORE', label: 'CORE' },
  { id: 'POLICY', label: 'POLICY' },
  { id: 'EDGES', label: 'EDGES' },
  { id: 'OPS', label: 'OPS & DESK' },
  { id: 'CAREER', label: 'CAREER' },
]

/** Flatten steps into one timeline with running timestamps. */
export function flatten(steps: Step[]): PlayEvent[] {
  const out: PlayEvent[] = []
  let t = 0
  steps.forEach((st, step) =>
    st.ev.forEach((ev) => {
      if (out.length) t += ev.dt ?? 0.011 + ((ev.info.length * 7) % 23) / 1000
      out.push({ ...ev, n: out.length + 1, step, t })
    }),
  )
  return out
}
