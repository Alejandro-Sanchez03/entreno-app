import { ChevronRight, ClipboardPaste, Gauge, PenLine } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { addDays } from '../domain/dates'
import { estadoDia, formatMetrica, INFO_METRICA, type Evaluacion, type MetricaDia, type Nivel } from '../domain/metricas'

export const COLOR_NIVEL: Record<Nivel, string> = { ok: 'var(--color-ok)', aviso: 'var(--color-warn)', mal: 'var(--color-bad)' }
const COLOR_DIA = { verde: 'var(--color-ok)', ambar: 'var(--color-warn)', rojo: 'var(--color-bad)' }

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
      <ClipboardPaste size={16} strokeWidth={2.5} /> Pegar de Salud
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
    <div className="relative rounded-2xl bg-surface-2 px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        <span className="text-sm">{info.icono}</span>
        <p className="truncate text-[10px] font-extrabold tracking-wider text-muted uppercase">{info.corto}</p>
      </div>
      <div className="min-w-0">
        <p className="num truncate text-base font-extrabold">
          {formatMetrica(e.campo, e.valor)} <Flecha e={e} />
        </p>
        {e.ref != null && !info.escala && <p className="truncate text-[10px] text-muted">media 7 d: {formatMetrica(e.campo, e.campo === 'peso' ? e.ref : Math.round(e.ref))}</p>}
      </div>
      {e.nivel && <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full" style={{ background: COLOR_NIVEL[e.nivel] }} />}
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
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary dark:text-lime">
            <Gauge size={22} strokeWidth={2.3} />
          </span>
          <div className="flex-1">
            <h2 className="font-extrabold tracking-tight">¿Cómo llegas hoy?</h2>
            <p className="text-xs text-muted">Sueño, FC en reposo, VFC y sensaciones</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <BotonPegarSalud />
          <Link to={`/metricas/registro/${hoy}`} className="btn btn-primary">
            <PenLine size={16} strokeWidth={2.5} /> Registrar
          </Link>
        </div>
      </section>
    )
  }
  const ayer = addDays(hoy, -1)
  return (
    <section className="card overflow-hidden">
      <Link to="/metricas" className="flex items-center gap-3 p-4" style={{ background: `linear-gradient(120deg, color-mix(in srgb, ${COLOR_DIA[estado.color]} 22%, transparent), transparent 85%)` }}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: COLOR_DIA[estado.color] }}>
          <Gauge size={22} strokeWidth={2.4} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold tracking-wider text-muted uppercase">Cómo llegas hoy</p>
          <p className="leading-snug font-extrabold tracking-tight">{estado.titulo}</p>
          {estado.motivos.length > 0 && <p className="truncate text-xs text-muted">{estado.motivos.join(' · ')}</p>}
        </div>
        <ChevronRight size={18} className="text-muted" />
      </Link>
      <div className="grid grid-cols-3 gap-2 p-3">
        {estado.evaluaciones.map((e) => (
          <ChipMetrica key={e.campo} e={e} />
        ))}
      </div>
      <div className="flex gap-2 border-t border-line px-3 py-2">
        <BotonPegarSalud clase="btn btn-ghost flex-1 px-2 text-xs" />
        <Link to={`/metricas/registro/${hoy}`} className="btn btn-ghost flex-1 px-2 text-xs">
          <PenLine size={14} strokeWidth={2.5} /> Editar
        </Link>
      </div>
      <p className="px-4 pb-3 text-[10px] text-muted">Sueño de la noche del {ayer.slice(8)} · indicación orientativa, no sustituye a tu criterio.</p>
    </section>
  )
}
