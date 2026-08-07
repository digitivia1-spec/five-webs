import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { registerEases } from './lib/eases'
import Directory from './Directory'

registerEases()

const Commerce = lazy(() => import('./sites/commerce/Commerce'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Suspense fallback={<Booting />}>
        <Routes>
          <Route path="/" element={<Directory />} />
          <Route path="/commerce" element={<Commerce />} />
        </Routes>
      </Suspense>
    </HashRouter>
  </StrictMode>,
)

function Booting() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#0a0908]">
      <span className="font-mono text-[11px] tracking-[0.3em] text-white/40">
        LOADING
      </span>
    </div>
  )
}
