import { ChartColumn, ChevronRight, Download, HeartPulse, Smartphone, SlidersHorizontal, Trophy, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cabecera, Pagina } from '../../ui/comunes'

const GRUPOS = [
  {
    titulo: 'Tu día a día',
    opciones: [
      { to: '/metricas', Icono: HeartPulse, color: 'var(--color-bad)', titulo: 'Métricas y recuperación', desc: 'Sueño, FC en reposo, VFC y sensaciones' },
      { to: '/eventos', Icono: Trophy, color: 'var(--color-run)', titulo: 'Eventos', desc: 'Carreras y objetivos con cuenta atrás' },
      { to: '/resumen', Icono: ChartColumn, color: 'var(--color-swim)', titulo: 'Resumen semanal', desc: 'Volumen por deporte y cumplimiento' },
    ],
  },
  {
    titulo: 'Configuración',
    opciones: [
      { to: '/ajustes', Icono: SlidersHorizontal, color: 'var(--color-gym)', titulo: 'Zonas y ajustes', desc: 'FC, zonas por deporte, ritmos, umbrales de carga' },
      { to: '/metricas/atajo', Icono: Smartphone, color: 'var(--color-libre)', titulo: 'Conexión con Salud (iPhone)', desc: 'Atajo para leer sueño, FC, VFC, peso y pasos' },
    ],
  },
  {
    titulo: 'Datos',
    opciones: [
      { to: '/importar', Icono: Upload, color: 'var(--color-bike)', titulo: 'Importar plan', desc: 'Sesiones, eventos y notas desde un JSON' },
      { to: '/copia', Icono: Download, color: 'var(--color-ok)', titulo: 'Copia de seguridad', desc: 'Exportar, restaurar y copias automáticas' },
    ],
  },
]

export default function MasPage() {
  return (
    <>
      <Cabecera titulo="Más" />
      <Pagina>
        <section className="hero flex items-center gap-4 p-5">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime text-2xl">🏃</span>
          <div>
            <p className="text-lg font-extrabold tracking-tight">Entreno</p>
            <p className="text-sm text-white/65">Tus datos se guardan solo en este dispositivo · v{__APP_VERSION__}</p>
          </div>
        </section>
        {GRUPOS.map((g) => (
          <section key={g.titulo} className="space-y-2">
            <h2 className="titulo-seccion px-1">{g.titulo}</h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {g.opciones.map(({ to, Icono, color, titulo, desc }) => (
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
          </section>
        ))}
        <section className="card space-y-1.5 p-4 text-sm text-muted">
          <p className="font-extrabold text-ink">Próximamente</p>
          <p>Importar actividades de Strava, exportar sesiones a .fit (Garmin) y .ics, constructor arrastrando bloques y registro de fuerza.</p>
        </section>
      </Pagina>
    </>
  )
}
