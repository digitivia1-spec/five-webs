import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { registerEases } from './lib/eases'
import Directory from './Directory'

registerEases()

const Commerce = lazy(() => import('./sites/commerce/Commerce'))
const Clinic = lazy(() => import('./sites/clinic/Clinic'))
const Estate = lazy(() => import('./sites/estate/Estate'))
const Restaurant = lazy(() => import('./sites/restaurant/Restaurant'))
const Auto = lazy(() => import('./sites/auto/Auto'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Suspense fallback={<Booting />}>
        <Routes>
          <Route path="/" element={<Directory />} />
          <Route path="/commerce" element={<Commerce />} />
          <Route path="/clinic" element={<Clinic />} />
          <Route path="/estate" element={<Estate />} />
          <Route path="/restaurant" element={<Restaurant />} />
          <Route path="/automotive" element={<Auto />} />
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
