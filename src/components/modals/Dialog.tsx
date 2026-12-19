import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

/** Native dialog: focus trap, Esc and backdrop come from the browser. */
export function Dialog({ className, label, close, onKeyDown, children }: { className: string; label: string; close: () => void; onKeyDown?: (k: KeyboardEvent) => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className={className} aria-label={label}
      onCancel={(x) => { x.preventDefault(); close() }}
      onKeyDown={onKeyDown}
      onMouseDown={(x) => { if (x.target === ref.current) close() }}>
      {children}
    </dialog>
  )
}
