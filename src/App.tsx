import { CalendarDays, ChartColumn, HeartPulse, LayoutGrid, Sun } from 'lucide-react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import AjustesPage from './features/ajustes/AjustesPage'
import CalendarioPage from './features/calendario/CalendarioPage'
import CopiaPage from './features/copia/CopiaPage'
import DiaPage from './features/dia/DiaPage'
import EventosPage from './features/eventos/EventosPage'
import HoyPage from './features/hoy/HoyPage'
import ImportarPage from './features/importar/ImportarPage'
import MasPage from './features/mas/MasPage'
import AtajoPage from './features/metricas/AtajoPage'
import MetricasPage from './features/metricas/MetricasPage'
import RecibirPage from './features/metricas/RecibirPage'
import RegistroMetricaPage from './features/metricas/RegistroMetricaPage'
import ResumenPage from './features/resumen/ResumenPage'
import SesionFormPage from './features/sesion/SesionFormPage'
import SesionPage from './features/sesion/SesionPage'

const TABS = [
  { to: '/', Icono: Sun, nombre: 'Hoy', end: true },
  { to: '/calendario', Icono: CalendarDays, nombre: 'Calendario' },
  { to: '/resumen', Icono: ChartColumn, nombre: 'Resumen' },
  { to: '/metricas', Icono: HeartPulse, nombre: 'Métricas' },
  { to: '/mas', Icono: LayoutGrid, nombre: 'Más' },
]

function BarraInferior() {
  return (
    <nav className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3">
      <ul className="pointer-events-auto mx-auto mb-3 grid max-w-md grid-cols-5 rounded-full border border-white/10 bg-hero/90 p-1.5 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.55)] backdrop-blur-xl">
        {TABS.map(({ to, Icono, nombre, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-bold transition-colors ${isActive ? 'bg-lime text-lime-ink' : 'text-white/60 active:text-white'}`
              }
            >
              <Icono size={20} strokeWidth={2.3} />
              {nombre}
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
        <Route path="/metricas" element={<MetricasPage />} />
        <Route path="/metricas/registro/:fecha" element={<RegistroMetricaPage />} />
        <Route path="/metricas/recibir" element={<RecibirPage />} />
        <Route path="/metricas/atajo" element={<AtajoPage />} />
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
