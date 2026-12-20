import { ChevronRight, Download, HeartPulse, Smartphone, Trophy, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cabecera, Pagina } from '../../ui/comunes'

const OPCIONES = [
  { to: '/eventos', Icono: Trophy, color: 'var(--color-run)', titulo: 'Eventos', desc: 'Carreras y objetivos con cuenta atrás' },
  { to: '/importar', Icono: Upload, color: 'var(--color-swim)', titulo: 'Importar plan', desc: 'Carga sesiones, eventos y notas desde un JSON' },
  { to: '/metricas/atajo', Icono: Smartphone, color: 'var(--color-gym)', titulo: 'Atajo de Salud (iPhone)', desc: 'Lee sueño, FC en reposo, VFC, peso y pasos' },
  { to: '/ajustes', Icono: HeartPulse, color: 'var(--color-bad)', titulo: 'Zonas y ajustes', desc: 'FC, zonas por deporte, ritmos y cumplimiento' },
  { to: '/copia', Icono: Download, color: 'var(--color-bike)', titulo: 'Copia de seguridad', desc: 'Exportar, restaurar y copias automáticas' },
]

export default function MasPage() {
  return (
    <>
      <Cabecera titulo="Más" />
      <Pagina>
        <ul className="card divide-y divide-line overflow-hidden">
          {OPCIONES.map(({ to, Icono, color, titulo, desc }) => (
            <li key={to}>
              <Link to={to} className="flex items-center gap-3 p-4 active:bg-surface-2">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}>
                  <Icono size={21} strokeWidth={2.3} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold tracking-tight">{titulo}</p>
                  <p className="truncate text-sm text-muted">{desc}</p>
                </div>
                <ChevronRight size={18} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
        <section className="hero space-y-2 p-5 text-sm text-white/70">
          <p className="text-base font-extrabold text-lime">Próximamente</p>
          <p>Fase 2: actividades de Strava, carga por sesión y gráfica de forma.</p>
          <p>Fase 3: constructor de entrenos, exportar a .fit (Garmin) y .ics, biblioteca y registro de fuerza.</p>
        </section>
        <p className="text-center text-xs text-muted">
          Tus datos se guardan solo en este dispositivo.
          <br />
          Versión {__APP_VERSION__}
        </p>
      </Pagina>
    </>
  )
}
