import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const TRAVEL = 1300
const DWELL = 1200

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Event-by-event playback. Progress (0 to 1) goes to subscribers so React does not re-render on every frame. */
export function usePlayer(count: number) {
  const [idx, setIdx] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const elapsed = useRef(0)
  const prog = useRef(1)
  const subs = useRef(new Set<(p: number) => void>())

  const go = useCallback((i: number, play = false) => {
    elapsed.current = 0
    prog.current = reducedMotion() ? 1 : 0
    setIdx(i)
    setPlaying(play)
  }, [])

  useEffect(() => {
    if (idx < 0) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      elapsed.current += (now - last) * speed
      last = now
      const p = reducedMotion() ? 1 : Math.min(1, elapsed.current / TRAVEL)
      prog.current = p
      subs.current.forEach((fn) => fn(p))
      if (elapsed.current >= TRAVEL + DWELL || (!playing && p >= 1)) {
        if (playing) {
          if (idx + 1 < count) go(idx + 1, true)
          else setPlaying(false)
        }
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [idx, playing, speed, count, go])

  const toggle = useCallback(() => {
    if (playing) setPlaying(false)
    else if (idx < 0 || idx >= count - 1) go(0, true)
    else {
      if (elapsed.current >= TRAVEL) elapsed.current = TRAVEL + DWELL * 0.7
      setPlaying(true)
    }
  }, [playing, idx, count, go])
  const next = useCallback(() => { if (idx + 1 < count) go(idx + 1) }, [idx, count, go])
  const prev = useCallback(() => { if (idx >= 0) go(idx - 1) }, [idx, go])
  const reset = useCallback(() => go(-1), [go])
  const subscribe = useCallback((fn: (p: number) => void) => {
    subs.current.add(fn)
    fn(prog.current)
    return () => { subs.current.delete(fn) }
  }, [])

  return useMemo(
    () => ({ idx, playing, speed, setSpeed, go, toggle, next, prev, reset, subscribe }),
    [idx, playing, speed, go, toggle, next, prev, reset, subscribe],
  )
}
export type Player = ReturnType<typeof usePlayer>
