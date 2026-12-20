import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import AjustesPage from './features/ajustes/AjustesPage'
import CalendarioPage from './features/calendario/CalendarioPage'
import CopiaPage from './features/copia/CopiaPage'
import DiaPage from './features/dia/DiaPage'
import EventosPage from './features/eventos/EventosPage'
import HoyPage from './features/hoy/HoyPage'
import ImportarPage from './features/importar/ImportarPage'
import MasPage from './features/mas/MasPage'
import ResumenPage from './features/resumen/ResumenPage'
import SesionFormPage from './features/sesion/SesionFormPage'
import SesionPage from './features/sesion/SesionPage'

const TABS = [
  { to: '/', icono: '☀️', nombre: 'Hoy', end: true },
  { to: '/calendario', icono: '📅', nombre: 'Calendario' },
  { to: '/resumen', icono: '📊', nombre: 'Resumen' },
  { to: '/mas', icono: '☰', nombre: 'Más' },
]

function BarraInferior() {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
      <ul className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.end}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? 'text-primary' : 'text-muted'}`}
            >
              <span className="text-xl leading-none">{t.icono}</span>
              {t.nombre}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HoyPage />} />
        <Route path="/calendario" element={<CalendarioPage />} />
        <Route path="/dia/:fecha" element={<DiaPage />} />
        <Route path="/sesion/nueva" element={<SesionFormPage />} />
        <Route path="/sesion/:id" element={<SesionPage />} />
        <Route path="/sesion/:id/editar" element={<SesionFormPage />} />
        <Route path="/resumen" element={<ResumenPage />} />
        <Route path="/mas" element={<MasPage />} />
        <Route path="/eventos" element={<EventosPage />} />
        <Route path="/importar" element={<ImportarPage />} />
        <Route path="/ajustes" element={<AjustesPage />} />
        <Route path="/copia" element={<CopiaPage />} />
        <Route path="*" element={<HoyPage />} />
      </Routes>
      <BarraInferior />
    </HashRouter>
  )
}
