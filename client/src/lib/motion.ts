import type { Variants } from 'motion/react'

/** Cards that stagger in, 40ms apart (Discover). */
export const staggerList: Variants = { show: { transition: { staggerChildren: 0.04 } } }
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' } },
}
