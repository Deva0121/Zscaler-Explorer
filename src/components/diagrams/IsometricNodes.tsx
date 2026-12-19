import type { ReactNode } from 'react'
import type { Badge, NodeKind } from '../../types/explorer'

/** Isometric wireframe parts. Origin (0,0) is the centre of each device; z points up. */
const P = (x: number, y: number, z = 0): [number, number] => [(x - y) * 0.866, (x + y) * 0.5 - z]
const pts = (...p: [number, number][]) => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')

function Box({ x = 0, y = 0, z = 0, w, d, h, ghost }: { x?: number; y?: number; z?: number; w: number; d: number; h: number; ghost?: boolean }) {
  const [a, b, c, e] = [x - w / 2, x + w / 2, y - d / 2, y + d / 2]
  const g = ghost ? ' ghost' : ''
  return (
    <>
      <polygon className={'ft' + g} points={pts(P(a, c, z + h), P(b, c, z + h), P(b, e, z + h), P(a, e, z + h))} />
      <polygon className={'fl' + g} points={pts(P(a, e, z), P(b, e, z), P(b, e, z + h), P(a, e, z + h))} />
      <polygon className={'fr' + g} points={pts(P(b, c, z), P(b, e, z), P(b, e, z + h), P(b, c, z + h))} />
    </>
  )
}
/** Polyline in iso space. */
const L = ({ p, c = 'ln' }: { p: [number, number, number?][]; c?: string }) => <polyline className={c} points={pts(...p.map(([x, y, z]) => P(x, y, z ?? 0)))} />
/** Text lying on the left (front) face. */
const FaceText = ({ x, y, z, children, size = 11 }: { x: number; y: number; z: number; children: string; size?: number }) => {
  const [a, b] = P(x, y, z)
  return <text className="facetext" fontSize={size} textAnchor="middle" transform={`matrix(.866 .5 0 1 ${a} ${b})`}>{children}</text>
}
const Cyl = ({ y, r = 30, h = 13 }: { y: number; r?: number; h?: number }) => (
  <>
    <path className="fl" d={`M${-r},${y} v${h} a${r},${r * 0.5} 0 0 0 ${2 * r},0 v${-h}`} />
    <ellipse className="ft" cx="0" cy={y} rx={r} ry={r * 0.5} />
  </>
)
const Cloud = ({ y = 0, k = 1 }: { y?: number; k?: number }) => {
  const d = 'M-30,14 a14,14 0 0 1 2,-27 a20,20 0 0 1 37,-7 a15,15 0 0 1 21,12 a11.5,11.5 0 0 1 -2,22 z'
  return (
    <g transform={`translate(0 ${y}) scale(${k})`}>
      <path className="fr" d={d} transform="translate(5 7)" />
      <path className="ft" d={d} />
      <path className="ln" d="M-14,6 h28 M-8,-1 h18" />
    </g>
  )
}
const Rack = ({ x = 0, y = 0, units = 3, w = 34, d = 34 }: { x?: number; y?: number; units?: number; w?: number; d?: number }) => (
  <>
    {Array.from({ length: units }, (_, i) => (
      <g key={i}>
        <Box x={x} y={y} z={i * 15} w={w} d={d} h={13} />
        <L p={[[x - w / 2 + 5, y + d / 2, i * 15 + 7], [x + 2, y + d / 2, i * 15 + 7]]} />
        <L c="ln hot" p={[[x + w / 2 - 8, y + d / 2, i * 15 + 7], [x + w / 2 - 5, y + d / 2, i * 15 + 7]]} />
      </g>
    ))}
  </>
)
const Screen = ({ y = -14 }: { y?: number }) => (
  <>
    <polygon className="fl" points={pts(P(-24, y, 3), P(24, y, 3), P(24, y - 9, 39), P(-24, y - 9, 39))} />
    <polygon className="ft" points={pts(P(-20, y - 1, 7), P(20, y - 1, 7), P(20, y - 8, 35), P(-20, y - 8, 35))} />
    <L p={[[-15, y - 6, 28], [4, y - 6, 28]]} />
    <L p={[[-15, y - 5, 22], [12, y - 5, 22]]} />
    <L p={[[-15, y - 4, 16], [8, y - 4, 16]]} />
  </>
)

const ART: Record<NodeKind, () => ReactNode> = {
  laptop: () => (
    <g transform="translate(0 6)">
      <Box w={52} d={36} h={3} y={4} />
      {[-4, 2, 8].map((y) => <L key={y} p={[[-20, y, 3], [20, y, 3]]} />)}
      <L p={[[-7, 14, 3], [7, 14, 3], [7, 20, 3], [-7, 20, 3], [-7, 14, 3]]} />
      <Screen />
    </g>
  ),
  branch: () => (
    <g transform="translate(0 14)">
      <Box x={-6} y={-6} w={38} d={38} h={44} />
      {[12, 24, 36].map((z) => <g key={z}><L p={[[-20, 13, z], [8, 13, z]]} /><L p={[[13, 8, z], [13, -20, z]]} /></g>)}
      <Box x={24} y={24} w={26} d={18} h={8} />
      <L p={[[30, 20, 8], [30, 20, 22]]} />
      <circle className="dot" cx={P(30, 20, 23)[0]} cy={P(30, 20, 23)[1]} r="2" />
    </g>
  ),
  router: () => (
    <g transform="translate(0 4)">
      <Box w={56} d={44} h={14} />
      {[-14, -5, 4, 13].map((x) => <L key={x} p={[[x, 22, 4], [x + 5, 22, 4], [x + 5, 22, 9], [x, 22, 9], [x, 22, 4]]} />)}
      <L p={[[14, -10, 14], [14, -10, 38]]} /><L p={[[-12, -10, 14], [-12, -10, 34]]} />
      <circle className="dot" cx={P(14, -10, 39)[0]} cy={P(14, -10, 39)[1]} r="2.4" />
      <circle className="dot" cx={P(-12, -10, 35)[0]} cy={P(-12, -10, 35)[1]} r="2.4" />
    </g>
  ),
  branchconn: () => (
    <g transform="translate(0 6)">
      <Box w={52} d={52} h={22} />
      <FaceText x={0} y={26} z={7} size={12}>BC</FaceText>
      <L c="ln hot" p={[[-14, 0, 22], [14, 0, 22], [8, -6, 22]]} /><L c="ln hot" p={[[14, 0, 22], [8, 6, 22]]} />
      <L p={[[26, 18, 6], [26, 18, 12], [26, 8, 12], [26, 8, 6], [26, 18, 6]]} />
    </g>
  ),
  vpc: () => (
    <g transform="translate(0 8)">
      <polygon className="ft dash" points={pts(P(-38, -38), P(38, -38), P(38, 38), P(-38, 38))} />
      <Box x={-14} y={-14} w={20} d={20} h={20} /><Box x={15} y={-12} w={20} d={20} h={14} /><Box x={-13} y={16} w={20} d={20} h={14} />
      <g transform="translate(22 12)"><rect className="ft" x="-11" y="-11" width="30" height="20" /><path className="ln" d="M-7,-5 h22 M-7,-0.5 h22 M-7,4 h22 M0,-8 v15" /></g>
    </g>
  ),
  cloudconn: () => (
    <g transform="translate(0 4)">
      <Cloud y={-18} k={0.8} />
      <Box y={4} x={4} w={44} d={40} h={16} /><FaceText x={4} y={24} z={4}>CC</FaceText>
    </g>
  ),
  zpx: () => (
    <g transform="translate(0 12)">
      <Box w={84} d={46} h={4} z={-4} />
      <Rack x={-20} units={3} w={28} d={30} /><Rack x={20} units={3} w={28} d={30} />
      <L c="ln hot" p={[[-6, 15, 22], [6, 15, 22]]} />
    </g>
  ),
  pse: () => (
    <g transform="translate(0 12)">
      <ellipse className="ln dash" cx="0" cy="4" rx="52" ry="28" />
      <Box w={52} d={52} h={5} z={-5} /><Rack units={3} w={38} d={38} />
    </g>
  ),
  ca: () => (
    <g transform="translate(0 14)">
      <Box w={48} d={48} h={8} /><Box z={8} w={30} d={30} h={30} /><Box z={38} w={38} d={38} h={7} />
      <path className="fl" d="M0,-9 l9,-4 v10 q0,8 -9,12 q-9,-4 -9,-12 v-10 z" transform="translate(-13 0) scale(.9)" />
      <L p={[[0, 0, 45], [0, 0, 56]]} /><circle className="dot" cx="0" cy="-57" r="2.6" />
    </g>
  ),
  nanolog: () => <g transform="translate(0 4)"><Cyl y={14} /><Cyl y={-3} /><Cyl y={-20} /><path className="ln hot" d="M-10,-20 h20" /></g>,
  siem: () => <g transform="translate(0 4)"><Cyl y={6} r={26} h={18} /><Cyl y={-16} r={26} h={18} /><path className="ln" d="M-12,-16 l7,-4 6,5 9,-7" /></g>,
  appconn: () => (
    <g transform="translate(0 6)">
      <Box w={46} d={46} h={26} /><FaceText x={0} y={23} z={9} size={12}>AC</FaceText>
      <path className="ln hot" d="M0,-24 v-20 m-5,6 l5,-6 5,6" />
    </g>
  ),
  server: () => <g transform="translate(0 14)"><Rack units={4} w={34} d={34} /></g>,
  saas: () => <Cloud k={1.25} />,
  idp: () => (
    <g transform="translate(0 14)">
      <Box w={44} d={44} h={6} /><Box z={6} w={32} d={32} h={40} />
      <g transform={`matrix(.866 .5 0 1 ${P(0, 16, 26)[0]} ${P(0, 16, 26)[1]})`}><circle className="ln hot" cx="0" cy="-5" r="5" /><path className="ln hot" d="M0,0 v13 M0,8 h5 M0,12 h4" /></g>
    </g>
  ),
  zdx: () => (
    <g transform="translate(0 6)">
      <Box w={50} d={50} h={8} />
      <path className="ft" d="M-25,-6 a25,25 0 0 1 50,0 z" />
      <path className="ln" d="M-18,-6 a18,18 0 0 1 36,0" /><path className="ln hot" d="M0,-6 l11,-12" /><circle className="dot" cx="0" cy="-6" r="2.6" />
    </g>
  ),
  vpn: () => (
    <g transform="translate(0 8)">
      <Box w={58} d={40} h={26} /><FaceText x={0} y={20} z={8}>VPN</FaceText>
      {[-12, -4, 4].map((y) => <L key={y} p={[[29, y, 6], [29, y, 20]]} />)}
    </g>
  ),
  sandbox: () => <g transform="translate(0 12)"><Box w={22} d={22} h={20} z={6} /><Box w={50} d={50} h={46} ghost /></g>,
  object: () => <g transform="translate(0 4)"><Box w={62} d={46} h={9} /><L p={[[-22, -8, 9], [14, -8, 9]]} /><L p={[[-22, 1, 9], [22, 1, 9]]} /><L c="ln hot" p={[[-22, 10, 9], [4, 10, 9]]} /></g>,
  cert: () => (
    <g transform="translate(0 6)">
      <Box w={58} d={58} h={8} /><path className="fl" d="M-8,-12 l-5,20 8,-4 5,8 5,-8 8,4 -5,-20 z" transform="translate(0 -14)" />
      <circle className="ft" cx="0" cy="-30" r="15" /><path className="ln hot" d="M-6,-30 l5,5 8,-10" />
    </g>
  ),
  window: () => <g transform="translate(0 10)"><Box w={54} d={26} h={4} y={-4} /><Screen y={-4} /></g>,
  box: () => <g transform="translate(0 6)"><Box w={54} d={40} h={22} /><L p={[[-20, 20, 11], [8, 20, 11]]} /><L c="ln hot" p={[[16, 20, 11], [20, 20, 11]]} /></g>,
}

const BADGE: Record<Badge, string> = { green: 'ok', yellow: 'warn', red: 'bad', bypassed: 'mute' }

export function IsoNode({ kind, badge }: { kind: NodeKind; badge?: Badge }) {
  return (
    <g className="iso">
      {ART[kind]()}
      {badge && (
        <g transform="translate(30 -30)" className={'zcc ' + BADGE[badge]}>
          <circle r="8" /><path d={badge === 'green' ? 'M-3.5,0 l2.5,3 4.5,-5.5' : badge === 'bypassed' ? 'M-3.5,0 h7' : badge === 'red' ? 'M-3,-3 l6,6 M3,-3 l-6,6' : 'M0,-4 v5 M0,3.4 v.6'} />
        </g>
      )}
    </g>
  )
}
