/*
 * "Basket fly": a small copy of what you just added flies in an arc to where it now lives
 * (a skill into your list, a request into Swap Requests), and the target gives a little bump.
 * Purely decorative: skipped for reduced motion, and nothing waits for it.
 */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The first visible element for a fly target name (set with data-fly="name"). */
function visibleTarget(name: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-fly="${name}"]`)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return el
  }
  return null
}

export function flyTo(from: Element | null | undefined, target: string | Element | null, ghost?: Element | null) {
  if (!from || reduced()) return
  const to = typeof target === 'string' ? visibleTarget(target) : (target as HTMLElement | null)
  if (!to) return
  const a = (ghost ?? from).getBoundingClientRect()
  const b = to.getBoundingClientRect()
  if (a.width === 0 || b.width === 0) return

  const clone = (ghost ?? from).cloneNode(true) as HTMLElement
  clone.removeAttribute('id')
  clone.setAttribute('aria-hidden', 'true')
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: '0',
    zIndex: '1000',
    pointerEvents: 'none',
    boxShadow: '0 12px 30px -10px rgb(23 32 51 / 0.45)',
    borderRadius: '999px',
  })
  document.body.appendChild(clone)

  const dx = b.left + b.width / 2 - (a.left + a.width / 2)
  const dy = b.top + b.height / 2 - (a.top + a.height / 2)
  const lift = Math.min(160, Math.abs(dx) * 0.35 + 60) // arc height
  const anim = clone.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(0.85)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0.2 },
    ],
    { duration: 650, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
  )
  anim.onfinish = () => {
    clone.remove()
    to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' })
  }
}
