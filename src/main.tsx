import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces'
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
