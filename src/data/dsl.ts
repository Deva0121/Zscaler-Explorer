import type { Badge, Flow, FlowEvent, Inset, NodeDef, NodeKind, Step, Variant } from '../types/explorer'

/** Small constructors that keep the module files short and readable. */

export const n = (id: string, kind: NodeKind, label: string, sub: string, c: number, h: number, badge?: Badge): NodeDef =>
  ({ id, kind, label, sub, c, h, badge })

export const e = (
  from: string, to: string, ch: string, info: string, flow: Flow,
  opts: Partial<Omit<FlowEvent, 'from' | 'to' | 'ch' | 'info' | 'flow'>> = {},
): FlowEvent => ({ from, to, ch, info, flow, ...opts })

export const s = (
  title: string, take: string, body: string, planes: number[], kv: [string, string][], ev: FlowEvent[],
  extra: { inset?: Inset; cta?: 'hub' | 'desk' } = {},
): Step => ({ title, take, body, planes, kv, ev, ...extra })

export const fault = (id: string, name: string, brief: string, steps: Step[], nodes?: NodeDef[]): Variant =>
  ({ id, name, tone: 'fault', brief, steps, nodes })

export const mode = (id: string, name: string, brief: string, steps: Step[], nodes?: NodeDef[]): Variant =>
  ({ id, name, tone: 'mode', brief, steps, nodes })

/** ZDX-style hop row: Device, Wi-Fi, ISP, Zscaler, App in ms. Pass the index of the hop at fault. */
export const hops = (label: string, ms: [number, number, number, number, number], bad = -1) => ({
  label,
  hops: ['Device', 'Wi-Fi', 'ISP', 'Zscaler', 'App'].map((x, i) => [x, ms[i], i === bad] as [string, number, boolean]),
})
