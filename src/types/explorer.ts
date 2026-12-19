/** Colour families for links, tokens and table rows. */
export type Flow = 'ctl' | 'data' | 'app' | 'tel' | 'bad'

export type NodeKind =
  | 'laptop' | 'branch' | 'router' | 'branchconn' | 'vpc' | 'cloudconn' | 'zpx' | 'pse' | 'ca'
  | 'nanolog' | 'appconn' | 'server' | 'saas' | 'idp' | 'zdx' | 'vpn' | 'sandbox' | 'object'
  | 'cert' | 'siem' | 'window' | 'box'

export type Badge = 'green' | 'yellow' | 'red' | 'bypassed'

export interface NodeDef {
  id: string
  kind: NodeKind
  label: string
  sub: string
  /** Lattice column (0 = left). One column is 170 units. */
  c: number
  /** Half-row (0 = top). Neighbouring columns that differ by one half-row sit on a true 30° isometric axis. */
  h: number
  badge?: Badge
}

/** [field, example value, one-line explanation] */
export type Field = [string, string, string]

export interface FlowEvent {
  from: string
  to: string
  /** Channel shown in the table. It also selects the packet stack in lib/frames.ts. */
  ch: string
  info: string
  flow: Flow
  /** Packet dies on this hop. */
  drop?: boolean
  /** Shown in place of the frame size, for probes and timeouts. */
  rtt?: string
  /** Seconds since the previous event. */
  dt?: number
  /** Decoded record, shown first in the inspector. */
  f?: Field[]
  /** Raw text (assertion XML, PAC, CLI) that replaces the generated JSON. */
  raw?: string
  /** Floating callout on the stage. */
  call?: string
  /** Exact IP packet length on the wire, for MTU stories. Ethernet adds 14 bytes. */
  wire?: number
  /** Cleartext payload for readable protocols. */
  plain?: string
}

export type GateState = 'pass' | 'hit' | 'stop' | 'skip' | 'next'
export type SegKind = 'head' | 'tunnel' | 'inner' | 'cipher' | 'plain' | 'over'

export type Inset =
  | { t: 'gates'; title: string; items: [string, GateState, string?][] }
  | { t: 'encap'; title: string; rows: { label: string; segs: [string, number, SegKind][] }[] }
  | { t: 'hops'; title: string; rows: { label: string; hops: [string, number, boolean?][] }[] }
  | { t: 'gauge'; title: string; value: number; note: string }
  | { t: 'mods'; title: string; groups: [string, string[]][] }

export interface Step {
  title: string
  take: string
  body: string
  planes: number[]
  kv: [string, string][]
  ev: FlowEvent[]
  inset?: Inset
  /** Adds a button to the Interview Hub or the Live Desk. */
  cta?: 'hub' | 'desk'
}

export interface Variant {
  id: string
  name: string
  tone: 'fault' | 'mode'
  brief: string
  steps: Step[]
  nodes?: NodeDef[]
}

export type Category = 'CORE' | 'POLICY' | 'EDGES' | 'OPS' | 'CAREER'

export interface ModuleDefinition {
  id: string
  title: string
  short: string
  cat: Category
  planes: number[]
  overview: string
  spec: [string, string][]
  topics: string[]
  nodes: NodeDef[]
  steps: Step[]
  /** Name of the third stage tab. Defaults to SCENARIO. */
  variantTab?: string
  /** Name of the default path inside that tab. */
  baseName?: string
  variants?: Variant[]
}

export interface QaCard {
  id: string
  q: string
  level: 'L1' | 'L2' | 'L3'
  topics: string[]
  slots: { kind: 'Direct' | 'Evidence' | 'Trap' | 'Weak' | 'Strong'; text: string }[]
  links: string[]
}

/** Event flattened for playback. */
export interface PlayEvent extends FlowEvent {
  n: number
  step: number
  t: number
}

export const PLANES = ['CLIENT', 'FORWARD', 'CONTROL', 'ZIA EDGE', 'ZPA BROKER', 'ZDX', 'LOGS/NSS']

export const FLOW_NAME: Record<Flow, string> = {
  ctl: 'Control / Auth',
  data: 'Data / Inspect',
  app: 'Private App',
  tel: 'Telemetry',
  bad: 'Fault / Block',
}
