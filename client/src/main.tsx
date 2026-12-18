import { StrictMode, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { Provider } from 'react-redux'
import { Toaster } from 'sonner'
import { store } from '@/app/store'
import App from './App'
import './index.css'

// Cards with .spot get a soft glow that follows the mouse (see index.css).
document.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse') return
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('.spot')
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  },
  { passive: true },
)

const desktop = window.matchMedia('(min-width: 1024px)') // same breakpoint as the sidebar (lg)
const subscribe = (cb: () => void) => (desktop.addEventListener('change', cb), () => desktop.removeEventListener('change', cb))
// Below lg the 68px tab bar sits at the bottom, so toasts float 12px above it.
const ABOVE_TAB_BAR = { bottom: 80, left: 16, right: 16 }
// Desktop page headings (below the 65px top bar) end by 157px on every page, so toasts start under them.
const BELOW_HEADING = { top: 170, right: 24 }

/** Top-right on desktop, bottom-centre above the tab bar on mobile: never over page headings. */
function Toasts() {
  const isDesktop = useSyncExternalStore(subscribe, () => desktop.matches)
  return isDesktop ? (
    <Toaster position="top-right" offset={BELOW_HEADING} richColors closeButton />
  ) : (
    <Toaster position="bottom-center" offset={ABOVE_TAB_BAR} mobileOffset={ABOVE_TAB_BAR} richColors closeButton />
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <App />
        <Toasts />
      </MotionConfig>
    </Provider>
  </StrictMode>,
)
