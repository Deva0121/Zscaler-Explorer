const D = {
  list: 'M3 4h18v16H3z M9 4v16 M5.5 8h1 M5.5 11h1 M5.5 14h1',
  diagram: 'M3 4h18v16H3z M3 15h18',
  full: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  keys: 'M2 6h20v12H2z M6 10h.01 M10 10h.01 M14 10h.01 M18 10h.01 M7 14h10',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.5 15.5L21 21',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2',
  moon: 'M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M8 4v16 M16 4v16',
  reset: 'M4 12a8 8 0 1 0 3-6.2 M4 3v5h5',
  check: 'M4 4h16v16H4z M8 12l3 3 5-6',
  chat: 'M3 4h18v13H11l-5 4v-4H3z M8 9h8 M8 12.5h5',
  get: 'M12 3v12 M7 10l5 5 5-5 M4 20h16',
  down: 'M6 9l6 6 6-6',
  next: 'M9 6l6 6-6 6',
  prev: 'M15 6l-6 6 6 6',
} as const

export const Icon = ({ name }: { name: keyof typeof D }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={D[name]} fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="square" /></svg>
)
