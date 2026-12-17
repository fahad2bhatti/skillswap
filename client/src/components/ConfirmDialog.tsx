import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  open: boolean
  title: string
  text: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** Native <dialog>: focus trap, Esc to close and a backdrop for free. */
export function ConfirmDialog({ open, title, text, confirmLabel, busy, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-border bg-card p-5 text-foreground backdrop:bg-[#172033]/40"
    >
      <h2 id="confirm-title" className="text-base font-bold">
        {title}
      </h2>
      <p className="mt-1 text-muted-foreground">{text}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={onClose} autoFocus>
          Keep it
        </Button>
        <Button variant="destructive" onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
