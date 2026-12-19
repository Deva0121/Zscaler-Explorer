import { useEffect, useState } from 'react'

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

let waiting: InstallEvent | null = null
const subs = new Set<() => void>()
const tell = () => subs.forEach((f) => f())

/** The single-file build runs inside a frame, where none of this applies. */
const ON = import.meta.env.PROD && import.meta.env.MODE !== 'artifact'

if (ON) {
  // Chrome fires this early, so listen before React starts.
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as InstallEvent; tell() })
  addEventListener('appinstalled', () => { waiting = null; tell() })
  if ('serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** 'prompt': the browser can install now. 'ios': the person must use the Share menu. null: hide the button. */
export function useInstall(): { kind: 'prompt' | 'ios' | null; install: () => Promise<void> } {
  const [, draw] = useState(0)
  useEffect(() => { const f = () => draw((n) => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  const kind = !ON || installed() ? null : waiting ? 'prompt' : isIos() ? 'ios' : null
  return {
    kind,
    install: async () => {
      const ev = waiting
      if (!ev) return
      waiting = null
      await ev.prompt()
      tell()
    },
  }
}
