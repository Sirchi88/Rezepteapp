import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/archivo-black/400.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/inter'
import './index.css'
import { App } from './App'

async function boot() {
  if (import.meta.env.VITE_DEMO) {
    const { seedDemo } = await import('./demo/seed')
    await seedDemo().catch((e) => console.error(e))
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
boot()
