import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { Provider } from 'react-redux'
import { Toaster } from 'sonner'
import { store } from '@/app/store'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <MotionConfig reducedMotion="user">
        <App />
        <Toaster position="bottom-right" mobileOffset={{ bottom: 84 }} richColors closeButton />
      </MotionConfig>
    </Provider>
  </StrictMode>,
)
