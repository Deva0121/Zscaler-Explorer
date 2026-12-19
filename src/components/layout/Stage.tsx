import type { ModuleDefinition, NodeDef, PlayEvent, Step, Variant } from '../../types/explorer'
import type { Player } from '../../lib/usePlayer'
import { InsetStrip } from '../diagrams/InsetStrip'
import { SequenceStage } from '../diagrams/SequenceStage'
import { TopologyStage } from '../diagrams/TopologyStage'

export type View = 'topology' | 'sequence' | 'scenario'

interface Props {
  mod: ModuleDefinition
  variant: Variant | null
  nodes: NodeDef[]
  steps: Step[]
  events: PlayEvent[]
  player: Player
  view: View
  setView: (v: View) => void
  pick: (id: string | null) => void
  narrow: boolean
  openModule: (id: string) => void
}

export function Stage({ mod, variant, nodes, steps, events, player, view, setView, pick, narrow, openModule }: Props) {
  const tab = mod.variantTab ?? 'SCENARIO'
  const views: [View, string][] = [['topology', 'TOPOLOGY'], ['sequence', 'SEQUENCE'], ...(mod.variants ? ([['scenario', tab]] as [View, string][]) : [])]
  const step = player.idx >= 0 ? steps[events[player.idx].step] : null
  // Before playback starts, show the first instrument of the path so the stage is never empty.
  const inset = step ? step.inset : steps.find((x) => x.inset)?.inset

  return (
    <section className={'stage' + (variant?.tone === 'fault' ? ' faulty' : '')} aria-label="Diagram">
      <div className="stagebar">
        <div className="tabs" role="tablist">{views.map(([v, l]) => <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}>{l}</button>)}</div>
        {variant && view !== 'scenario' && <button className={'chip pill ' + (variant.tone === 'fault' ? 'f-bad' : 'f-data')} onClick={() => pick(null)} title="Return to the default path">{variant.name} ✕</button>}
      </div>
      {view === 'scenario' && mod.variants && (
        <div className="presets">
          <div className="scroll">
            <button aria-pressed={!variant} onClick={() => pick(null)}>{mod.baseName ?? 'HEALTHY PATH'}</button>
            {mod.variants.map((v) => <button key={v.id} className={v.tone} aria-pressed={variant?.id === v.id} onClick={() => pick(v.id)}>{v.name}</button>)}
          </div>
          <p>{variant ? variant.brief : mod.variants[0].tone === 'fault' ? 'Pick a fault to see where the packet stops, then step through isolate, root cause and proof.' : 'Pick an option to replay the diagram that way.'}</p>
        </div>
      )}
      {view === 'sequence'
        ? <SequenceStage nodes={nodes} steps={steps} events={events} player={player} />
        : <div className="canvas"><TopologyStage nodes={nodes} events={events} player={player} narrow={narrow} /></div>}
      {inset && view !== 'sequence' && <InsetStrip inset={inset} openModule={openModule} />}
    </section>
  )
}
