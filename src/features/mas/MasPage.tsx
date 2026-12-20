import { Link } from 'react-router-dom'
import { Cabecera, Pagina } from '../../ui/comunes'

const OPCIONES = [
  { to: '/eventos', icono: '🏁', titulo: 'Eventos', desc: 'Carreras y objetivos con cuenta atrás' },
  { to: '/importar', icono: '📥', titulo: 'Importar plan', desc: 'Carga sesiones, eventos y notas desde un JSON' },
  { to: '/metricas/atajo', icono: '📲', titulo: 'Atajo de Salud (iPhone)', desc: 'Lee sueño, FC en reposo, VFC, peso y pasos de Salud' },
  { to: '/ajustes', icono: '⚙️', titulo: 'Zonas y ajustes', desc: 'FC, zonas por deporte, ritmos y cumplimiento' },
  { to: '/copia', icono: '💾', titulo: 'Copia de seguridad', desc: 'Exportar, restaurar y copias automáticas' },
]

export default function MasPage() {
  return (
    <>
      <Cabecera titulo="Más" />
      <Pagina>
        <ul className="card divide-y divide-line overflow-hidden">
          {OPCIONES.map((o) => (
            <li key={o.to}>
              <Link to={o.to} className="flex items-center gap-3 p-4 active:bg-surface-2">
                <span className="text-2xl">{o.icono}</span>
                <div className="flex-1">
                  <p className="font-semibold">{o.titulo}</p>
                  <p className="text-sm text-muted">{o.desc}</p>
                </div>
                <span className="text-muted">›</span>
              </Link>
            </li>
          ))}
        </ul>
        <section className="card space-y-2 p-4 text-sm text-muted">
          <p className="font-semibold text-ink">Próximamente</p>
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
