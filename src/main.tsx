import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { daftarkanServiceWorker } from './lib/pwa'

daftarkanServiceWorker()

function supabaseEnvOk(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL &&
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  )
}

const root = createRoot(document.getElementById('root')!)

async function start() {
  if (!supabaseEnvOk()) {
    const { ConfigMissingPage } = await import('./pages/ConfigMissingPage')
    root.render(<ConfigMissingPage />)
    return
  }

  const [{ AuthProvider }, { default: App }] = await Promise.all([
    import('./auth/AuthProvider'),
    import('./App.tsx'),
  ])

  root.render(
    <StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StrictMode>,
  )
}

void start()
