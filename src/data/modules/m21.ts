import type { GateState, Inset, ModuleDefinition } from '../../types/explorer'
import { e, n, s } from '../dsl'

const ans = (st: [GateState, string][]): Inset => ({ t: 'gates', title: 'ANSWER STRUCTURE', items: ['One sentence', 'Evidence', 'Trap'].map((g, i) => [g, ...(st[i] ?? ['next', 'wait'])] as [string, GateState, string]) })

const mod: ModuleDefinition = {
  id: 'M21', short: 'INTERVIEW PREP', title: 'Interview Preparation: How You Use the Q&A Bank', cat: 'CAREER', planes: [1, 2, 3, 4, 5, 6, 7],
  overview: 'Good answers share one shape: one sentence, then evidence, then the trap. The same question can be asked at three depths, so prepare a ladder and not a script.',
  spec: [
    ['KEY COMPONENTS', 'One sentence, evidence, trap'],
    ['TRAFFIC PATH', 'L1 what is it → L2 path → L3 last ticket you closed'],
    ['ADMIN LOCATION', 'Interview Hub, ten questions'],
    ['KEY PROOF / LOG', 'Name a log field or a hop in every answer'],
    ['CERT EXAM', 'Useful beside ZDTA and ZDTE'],
  ],
  topics: ['Answer structure: ONE SENTENCE → EVIDENCE → TRAP', 'Depth ladder: L1, L2, L3', 'Weak vs strong answers', 'Practice mode in the Interview Hub'],
  nodes: [
    n('q', 'window', 'Interviewer', 'Asks a question', 0, 2), n('one', 'object', 'One Sentence', 'The direct answer', 1, 1), n('ev', 'object', 'Evidence', 'Log field or hop', 2, 2), n('tr', 'object', 'Trap', 'The common mistake', 3, 1),
    n('l1', 'cert', 'L1', 'What is it', 1, 3), n('l2', 'cert', 'L2', 'The path', 3, 3), n('l3', 'cert', 'L3', 'Last ticket', 4, 2),
  ],
  steps: [
    s('ONE SENTENCE', 'Answer the question before you explain it.', 'Example, Q1: "ZIA inspects internet and SaaS. ZPA connects a user to a private app without a VPN. ZDX tells you where the session is slow." Then stop for a second.', [1],
      [['DO', 'Answer, then pause'], ['DO NOT', 'Start with company history'], ['LENGTH', 'One breath']], [e('q', 'one', 'STUDY', 'ZIA vs ZPA vs ZDX?', 'ctl', { call: 'Q1' })], { inset: ans([['hit', 'ZIA, ZPA, ZDX']]) }),
    s('EVIDENCE', 'Show that you have opened the console.', 'Add where you would look: Web Insights for ZIA, Diagnostics for ZPA, the hop chart for ZDX. Naming one field is worth more than five adjectives.', [7],
      [['ZIA', 'Web Insights: action + rule'], ['ZPA', 'Diagnostics: connector + error'], ['ZDX', 'Hop chart: hop + ms']], [e('one', 'ev', 'STUDY', 'Web Insights, Diagnostics, hop chart', 'tel', { call: 'proof' })], { inset: ans([['pass', 'said'], ['hit', 'three consoles']]) }),
    s('TRAP', 'Say the mistake other people make.', 'For "ZCC is green, the app is dead", the trap is reinstalling ZCC. Mentioning it shows you have seen the ticket before.', [1, 5],
      [['Q3 TRAP', 'Reinstalling ZCC'], ['Q6 TRAP', 'Installed ≠ enrolled ≠ tunneled'], ['Q4 TRAP', '"We built ZPX" is not proof']], [e('ev', 'tr', 'STUDY', 'What would go wrong', 'bad', { call: 'trap' })], { inset: ans([['pass', 'said'], ['pass', 'said'], ['stop', 'named']]) }),
    s('THE DEPTH LADDER', 'The same topic, three levels.', 'L1 asks what it is. L2 asks for the path, hop by hop. L3 asks for the last ticket you closed. Prepare all three for every product on your CV.', [1, 2, 3, 4, 5, 6, 7],
      [['L1', 'What is it'], ['L2', 'Path'], ['L3', 'Last ticket you closed']], [e('q', 'l1', 'STUDY', 'What is a Private Service Edge?', 'ctl', { call: 'L1' }), e('l1', 'l2', 'STUDY', 'Walk me through the path', 'data', { call: 'L2' }), e('l2', 'l3', 'STUDY', 'Tell me about one you fixed', 'app', { call: 'L3' })]),
    s('PRACTISE ALOUD', 'Ten questions, answers hidden.', 'Open the hub, turn on practice mode and speak before you reveal each part. Use the replay button when you cannot draw the path from memory.', [1, 2, 3, 4, 5, 6, 7],
      [['MODE', 'Practice: reveal part by part'], ['STUCK?', 'Replay the diagram'], ['HONESTY', 'Use real tickets only for L3']], [e('l3', 'l3', 'STUDY', 'Open the Interview Hub', 'app', { call: 'practise' })], { cta: 'hub' }),
  ],
}
export default mod
