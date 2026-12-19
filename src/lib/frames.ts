import type { Field, FlowEvent, NodeDef, NodeKind, SegKind } from '../types/explorer'

/** Builds a byte-accurate synthetic frame for an event, so the size column, the bar, the decoder and the hex dump agree. */

export interface Segment {
  name: string
  kind: SegKind
  bytes: number[]
  opaque: boolean
  fields: Field[]
}

const IPS: Record<NodeKind, string> = {
  laptop: '10.20.4.31', branch: '203.0.113.10', router: '192.0.2.1', branchconn: '10.20.4.2', vpc: '10.60.1.25',
  cloudconn: '10.60.0.10', zpx: '10.9.0.20', pse: '198.51.100.40', ca: '198.51.100.5', nanolog: '198.51.100.90',
  appconn: '10.50.8.11', server: '10.50.20.14', saas: '192.0.2.80', idp: '192.0.2.25', zdx: '198.51.100.66',
  vpn: '203.0.113.1', sandbox: '198.51.100.77', object: '-', cert: '-', siem: '10.50.30.9', window: '198.51.100.71', box: '10.9.0.40',
}
export const ipOf = (node: NodeDef) => IPS[node.kind]

const IN_MEMORY = ['POLICY', 'CONFIG', 'STATE', 'ROUTE', 'STUDY', 'CHECK']
export const isLocal = (ev: FlowEvent) => ev.from === ev.to || IN_MEMORY.includes(ev.ch)

const hash = (str: string) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}
const noise = (seed: number, len: number) => {
  const out: number[] = []
  let x = seed || 1
  for (let i = 0; i < len; i++) {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0
    out.push(x & 255)
  }
  return out
}
const u16 = (v: number) => [(v >> 8) & 255, v & 255]
const u32 = (v: number) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]
const ascii = (str: string) => Array.from(str, (ch) => (ch.charCodeAt(0) < 128 ? ch.charCodeAt(0) : 63))
const ipb = (ip: string) => ip.split('.').map(Number)
const hex2 = (b: number) => b.toString(16).padStart(2, '0')

function ipv4(src: string, dst: string, proto: number, inner: number, id: number, name: string, kind: SegKind): Segment {
  const total = 20 + inner
  const b = [0x45, 0, ...u16(total), ...u16(id), 0x40, 0, 64, proto, 0, 0, ...ipb(src), ...ipb(dst)]
  let sum = 0
  for (let i = 0; i < 20; i += 2) sum += (b[i] << 8) | b[i + 1]
  while (sum >> 16) sum = (sum & 0xffff) + (sum >> 16)
  const ck = ~sum & 0xffff
  b[10] = ck >> 8
  b[11] = ck & 255
  const pn: Record<number, string> = { 1: 'ICMP', 6: 'TCP', 17: 'UDP', 47: 'GRE' }
  return {
    name, kind, bytes: b, opaque: false, fields: [
      ['Total length', `${total} B`, 'Header plus everything inside it. This is the number the MTU is compared with.'],
      ['Flags', "DF (don't fragment)", 'A packet with DF set is dropped, not split, when it is bigger than the next link.'],
      ['Protocol', `${proto} (${pn[proto]})`, 'Says which header comes next.'],
      ['Source', src, 'Address the reply goes back to.'],
      ['Destination', dst, 'Next endpoint for this layer.'],
    ],
  }
}

const tcp = (sp: number, dp: number, seed: number, flags = 0x18, kind: SegKind = 'head'): Segment => ({
  name: 'TCP', kind, opaque: false,
  // A SYN has no acknowledgement number yet and carries the MSS option (1460).
  bytes: [...u16(sp), ...u16(dp), ...u32(seed), ...u32(flags === 2 ? 0 : hash('ack' + seed)), flags === 2 ? 0x60 : 0x50, flags, 0xff, 0xff, ...u16(seed & 0xffff), 0, 0, ...(flags === 2 ? [2, 4, ...u16(1460)] : [])],
  fields: [
    ['Ports', `${sp} → ${dp}`, 'The destination port identifies the service being contacted.'],
    ['Flags', flags === 2 ? 'SYN' : flags === 4 ? 'RST' : 'PSH, ACK', 'State of the TCP session at this point.'],
    ...(flags === 2 ? ([['MSS option', '1460', 'Largest segment the sender offers to receive. Routers can clamp it to fit a tunnel.']] as Field[]) : []),
  ],
})
const udp = (sp: number, dp: number, inner: number): Segment => ({
  name: 'UDP', kind: 'head', opaque: false,
  bytes: [...u16(sp), ...u16(dp), ...u16(8 + inner), 0, 0],
  fields: [['Ports', `${sp} → ${dp}`, 'No handshake and no retransmission at this layer.']],
})
const cipher = (name: string, seed: number, len: number, why: string): Segment => ({
  name, kind: 'cipher', opaque: true, bytes: noise(seed, len),
  fields: [[name, `${len} B of ciphertext`, why]],
})
const tlsRec = (len: number, kind: SegKind = 'tunnel', name = 'TLS'): Segment => ({
  name, kind, opaque: false, bytes: [0x17, 3, 3, ...u16(len)],
  fields: [['Record', `Application Data, ${len} B`, 'Only the 5-byte record header is readable on the wire.']],
})
const text = (name: string, body: string): Segment => ({
  name, kind: 'plain', opaque: false, bytes: ascii(body),
  fields: [[name, `${body.length} B, readable`, 'Not encrypted at this layer, so it can be read in the dump below.']],
})

const size = (segs: Segment[]) => segs.reduce((a, x) => a + x.bytes.length, 0)

export function buildFrame(ev: FlowEvent, src: NodeDef, dst: NodeDef): Segment[] {
  if (isLocal(ev)) return []
  if (!ev.wire) return frameWith(ev, src, dst)
  const base = frameWith(ev, src, dst, 100)
  return frameWith(ev, src, dst, 100 + ev.wire + 14 - size(base))
}

function frameWith(ev: FlowEvent, src: NodeDef, dst: NodeDef, fixed?: number): Segment[] {
  const seed = hash(ev.from + ev.to + ev.ch + ev.info)
  const a = IPS[src.kind] === '-' ? '10.0.0.1' : IPS[src.kind]
  const b = IPS[dst.kind] === '-' ? '10.0.0.2' : IPS[dst.kind]
  const sp = 49152 + (seed % 14000)
  const len = fixed ?? 96 + (seed % 900)
  const id = seed & 0xffff
  const ip = (proto: number, body: Segment[], name = 'IPv4', kind: SegKind = 'head') => [ipv4(a, b, proto, size(body), id, name, kind), ...body]
  const opaqueWhy = 'TLS ciphertext. A tap on this link sees length and timing, not content.'
  let L3: Segment[]

  switch (ev.ch) {
    case 'DNS': {
      const q = ev.plain ?? 'outlook.office.com'
      const labels = q.split('.').flatMap((l) => [l.length, ...ascii(l)])
      const dns: Segment = {
        name: 'DNS', kind: 'plain', opaque: false,
        bytes: [...u16(id), 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...labels, 0, 0, 1, 0, 1],
        fields: [['Query', `${q}  A  IN`, 'The name being resolved. Readable because classic DNS is cleartext.']],
      }
      L3 = ip(17, [udp(sp, 53, dns.bytes.length), dns]); break
    }
    case 'NTP': {
      const p: Segment = { name: 'NTP', kind: 'plain', opaque: false, bytes: [0x23, 0, 6, 0xec, ...noise(seed, 44)], fields: [['Mode', 'client, v4', 'Asks for the time. Certificates and enrolment fail when the clock is wrong.']] }
      L3 = ip(17, [udp(123, 123, 48), p]); break
    }
    case 'PROBE': {
      const p: Segment = { name: 'ICMP', kind: 'plain', opaque: false, bytes: [8, 0, ...u16(id), ...u16(1), ...u16(1), ...ascii('zdx-cloudpath-probe-example-0001')], fields: [['Type', 'Echo request', 'One probe of the path trace. Each hop that answers adds a timing.']] }
      L3 = ip(1, [p]); break
    }
    case 'SSH': L3 = ip(6, [tcp(sp, 22, seed), cipher('SSH packet', seed, len, 'SSH encrypts everything after the version exchange and key negotiation.')]); break
    case 'RDP': L3 = ip(6, [tcp(sp, 3389, seed), tlsRec(len), cipher('RDP', seed, len, opaqueWhy)]); break
    case 'SMB': L3 = ip(6, [tcp(sp, 445, seed), cipher('SMB3', seed, len, 'Windows management traffic, shown with SMB encryption on.')]); break
    case 'TCP': L3 = ip(6, [tcp(sp, 443, seed, 2)]); break
    case 'RST': L3 = ip(6, [tcp(443, sp, seed, 4)]); break
    case 'HTTP': case 'PAC': {
      const body = ev.plain ?? `GET / HTTP/1.1\r\nHost: ${dst.sub || 'example.com'}\r\nUser-Agent: example\r\n\r\n`
      L3 = ip(6, [tcp(sp, 80, seed), text('HTTP', body)]); break
    }
    case 'ICAP': L3 = ip(6, [tcp(sp, 1344, seed), text('ICAP', ev.plain ?? 'REQMOD icap://dlp.corp.example/reqmod ICAP/1.0\r\nHost: dlp.corp.example\r\nX-Authenticated-User: example\r\n\r\n')]); break
    case 'NSS': L3 = ip(6, [tcp(sp, 514, seed), text('SYSLOG', ev.plain ?? '<14>Dec 19 09:14:22 nss zscalernss: user=a.rao@corp.example action=Allowed url=outlook.office.com rule=O365_Allow')]); break
    case 'GRE': {
      const body = [tcp(sp, 443, seed, 0x18, 'inner'), tlsRec(len, 'inner'), cipher('Payload', seed, len, opaqueWhy)]
      const inner = [ipv4('10.20.4.31', '192.0.2.80', 6, size(body), id ^ 1, 'Inner IPv4', 'inner'), ...body]
      const gre: Segment = { name: 'GRE', kind: 'tunnel', opaque: false, bytes: [0, 0, 8, 0], fields: [['Protocol type', '0x0800 (IPv4)', 'GRE adds 4 bytes and no encryption. With the outer IP header the cost is 24 bytes.']] }
      L3 = ip(47, [gre, ...inner], 'Outer IPv4', 'tunnel'); break
    }
    case 'IKE': L3 = ip(17, [udp(500, 500, 28 + len), { name: 'IKEv2', kind: 'tunnel', opaque: false, bytes: [...noise(seed, 16), 0x2e, 0x20, 0x23, 8, 0, 0, 0, 1, ...u32(28 + len)], fields: [['Exchange', 'IKE_AUTH', 'Authenticates both ends with the pre-shared key before any traffic moves.']] }, cipher('Encrypted', seed, len, 'Identity and authentication payloads are encrypted after IKE_SA_INIT.')]); break
    case 'IPSEC': L3 = ip(17, [udp(4500, 4500, 8 + len + 12), { name: 'ESP', kind: 'tunnel', opaque: false, bytes: [...u32(seed), ...u32(1042)], fields: [['SPI', `0x${seed.toString(16)}`, 'Identifies the security association.'], ['Sequence', '1042', 'Replay protection.']] }, cipher('Encrypted', seed, len, 'The whole inner packet, inner IP header included, is encrypted.'), { name: 'ICV', kind: 'tunnel', opaque: false, bytes: noise(seed ^ 9, 12), fields: [['ICV', '12 B', 'Integrity check value.']] }]); break
    case 'DTLS': L3 = ip(17, [udp(sp, 443, 13 + len), { name: 'DTLS', kind: 'tunnel', opaque: false, bytes: [0x17, 0xfe, 0xfd, 0, 1, 0, 0, 0, 0, 4, 18, ...u16(len)], fields: [['Record', `DTLS 1.2, ${len} B`, 'Z-Tunnel 2.0 carries whole IP packets inside DTLS, so every port and protocol can be forwarded.']] }, cipher('Tunnelled IP', seed, len, 'The original packet, with its own IP and TCP headers.')]); break
    case 'MTUN': {
      const inner = [tlsRec(len, 'inner', 'Inner TLS'), cipher('App data', seed, len, 'Encrypted end to end between Client Connector and App Connector when double encryption is on.')]
      const n2 = size(inner)
      L3 = ip(6, [tcp(sp, 443, seed), tlsRec(n2, 'tunnel', 'Outer TLS'), ...inner.map((x) => ({ ...x, opaque: true }))]); break
    }
    default: // TLS and everything that rides on HTTPS: SAML, SCIM, API, ENROLL, LOG, CFG
      L3 = ip(6, [tcp(sp, 443, seed), tlsRec(len), cipher('Payload', seed, len, opaqueWhy)])
  }
  const mac = (s: string) => [2, 0, 0x5e, ...noise(hash(s), 3)]
  const eth: Segment = {
    name: 'Ethernet', kind: 'head', opaque: false, bytes: [...mac(b), ...mac(a), 8, 0],
    fields: [
      ['MAC', `${mac(a).map(hex2).join(':')} → ${mac(b).map(hex2).join(':')}`, 'Rewritten at every router. Shown end to end here for simplicity.'],
      ['EtherType', '0x0800 (IPv4)', 'Says which header comes next.'],
    ],
  }
  return [eth, ...L3]
}

export const frameSize = (segs: Segment[]) => size(segs)

export function sizeLabel(ev: FlowEvent, src: NodeDef, dst: NodeDef): string {
  if (ev.rtt) return ev.rtt
  const segs = buildFrame(ev, src, dst)
  return segs.length ? `${size(segs)} B` : 'local'
}
