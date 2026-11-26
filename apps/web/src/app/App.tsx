import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { CasinoPage } from '../pages/casino/CasinoPage'
import { LivePage } from '../pages/live/LivePage'
import { ROUTES, type RoutePath } from './config/routes'
import { createQueryClient } from './providers/query-client'

const queryClient = createQueryClient()

function currentRoute(): RoutePath {
  return window.location.pathname === ROUTES.live ? ROUTES.live : ROUTES.casino
}

export function App() {
  const [route, setRoute] = useState<RoutePath>(currentRoute)
  useEffect(() => {
    const onPopState = () => setRoute(currentRoute())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])
  function navigate(next: RoutePath): void {
    if (next === route) return
    window.history.pushState({}, '', next)
    setRoute(next)
  }

  return (
    <QueryClientProvider client={queryClient}>
      <main className="mx-auto min-h-screen max-w-6xl px-6 py-12">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-slate-500">
              Game Aggregator
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950">Game Gallery</h1>
          </div>
          <nav className="flex gap-2" aria-label="Разделы">
            <button
              className="rounded-lg border border-slate-300 bg-white px-4 py-2"
              aria-current={route === ROUTES.casino ? 'page' : undefined}
              onClick={() => navigate(ROUTES.casino)}
            >
              Casino
            </button>
            <button
              className="rounded-lg border border-slate-300 bg-white px-4 py-2"
              aria-current={route === ROUTES.live ? 'page' : undefined}
              onClick={() => navigate(ROUTES.live)}
            >
              Live
            </button>
          </nav>
        </header>
        {route === ROUTES.live ? <LivePage /> : <CasinoPage />}
      </main>
    </QueryClientProvider>
  )
}
