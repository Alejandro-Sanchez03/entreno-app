import { Link, useNavigate } from 'react-router-dom'
import { addDays } from '../domain/dates'
import { estadoDia, formatMetrica, INFO_METRICA, type Evaluacion, type MetricaDia, type Nivel } from '../domain/metricas'

export const COLOR_NIVEL: Record<Nivel, string> = { ok: 'var(--color-ok)', aviso: 'var(--color-warn)', mal: 'var(--color-bad)' }
const COLOR_DIA = { verde: 'var(--color-ok)', ambar: 'var(--color-warn)', rojo: 'var(--color-bad)' }
const ICONO_DIA = { verde: '🟢', ambar: '🟡', rojo: '🔴' }

/** Botón que lee el portapapeles (lo que copió el Atajo) y abre la vista previa. */
export function BotonPegarSalud({ clase = 'btn btn-secondary' }: { clase?: string }) {
  const nav = useNavigate()
  return (
    <button
      className={clase}
      onClick={async () => {
        let texto = ''
        try {
          texto = await navigator.clipboard.readText()
        } catch {
          /* sin permiso: se podrá pegar a mano */
        }
        nav('/metricas/recibir', { state: { texto } })
      }}
    >
      📋 Pegar desde Salud
    </button>
  )
}

function Flecha({ e }: { e: Evaluacion }) {
  if (e.ref == null || e.campo === 'calidadSueno') return null
  const diff = e.valor - e.ref
  if (Math.abs(diff) < Math.max(1, Math.abs(e.ref) * 0.02)) return <span className="text-muted">=</span>
  return <span className="text-muted">{diff > 0 ? '↑' : '↓'}</span>
}

export function ChipMetrica({ e }: { e: Evaluacion }) {
  const info = INFO_METRICA[e.campo]
  return (
    <div className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2">
      <span className="text-lg">{info.icono}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-muted uppercase">{info.corto}</p>
        <p className="truncate text-sm font-bold">
          {formatMetrica(e.campo, e.valor)} <Flecha e={e} />
        </p>
        {e.ref != null && !info.escala && <p className="truncate text-[10px] text-muted">media 7 d: {formatMetrica(e.campo, e.campo === 'peso' ? e.ref : Math.round(e.ref))}</p>}
      </div>
      {e.nivel && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLOR_NIVEL[e.nivel] }} />}
    </div>
  )
}

/** Tarjeta "Cómo llegas hoy" para la pantalla Hoy. */
export function TarjetaComoLlegas({ hoy, metricas }: { hoy: string; metricas: MetricaDia[] | undefined }) {
  if (metricas === undefined) return null
  const estado = estadoDia(metricas, hoy)
  if (!estado) {
    return (
      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-muted uppercase">Cómo llegas hoy</h2>
          <Link to="/metricas" className="text-sm text-primary">
            Métricas ›
          </Link>
        </div>
        <p className="text-sm text-muted">Aún no hay datos de esta mañana.</p>
        <div className="grid grid-cols-2 gap-2">
          <BotonPegarSalud />
          <Link to={`/metricas/registro/${hoy}`} className="btn btn-primary">
            ✍️ Registrar
          </Link>
        </div>
      </section>
    )
  }
  const ayer = addDays(hoy, -1)
  return (
    <section className="card overflow-hidden">
      <Link to="/metricas" className="flex items-center gap-3 p-4" style={{ background: `color-mix(in srgb, ${COLOR_DIA[estado.color]} 14%, transparent)` }}>
        <span className="text-2xl">{ICONO_DIA[estado.color]}</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-muted uppercase">Cómo llegas hoy</p>
          <p className="font-bold">{estado.titulo}</p>
          {estado.motivos.length > 0 && <p className="truncate text-xs text-muted">{estado.motivos.join(' · ')}</p>}
        </div>
        <span className="text-muted">›</span>
      </Link>
      <div className="grid grid-cols-2 gap-2 p-3">
        {estado.evaluaciones.map((e) => (
          <ChipMetrica key={e.campo} e={e} />
        ))}
      </div>
      <div className="flex gap-2 border-t border-line px-3 py-2">
        <BotonPegarSalud clase="btn btn-ghost flex-1 px-2 text-xs" />
        <Link to={`/metricas/registro/${hoy}`} className="btn btn-ghost flex-1 px-2 text-xs">
          ✍️ Editar
        </Link>
      </div>
      <p className="px-4 pb-3 text-[10px] text-muted">Sueño de la noche del {ayer.slice(8)} · indicación orientativa, no sustituye a tu criterio.</p>
    </section>
  )
}
