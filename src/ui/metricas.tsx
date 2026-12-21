import { AlertTriangle, Check, ChevronRight, ClipboardPaste, Gauge, PenLine } from 'lucide-react'
import { BarraRango } from './graficos'
import { Link, useNavigate } from 'react-router-dom'
import { CAMPOS_SUBJETIVOS, estadoDia, formatMetrica, INFO_METRICA, type CampoMetrica, type Evaluacion, type MetricaDia, type Nivel } from '../domain/metricas'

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

const FILAS_RECUPERACION: CampoMetrica[] = ['vfc', 'fcReposo', 'suenoMin']

/** Rango normal alrededor de tu media de 7 días (coincide con los avisos). */
function bandaNormal(campo: CampoMetrica, ref: number): [number, number] {
  if (campo === 'vfc') return [ref * 0.9, ref * 1.15]
  if (campo === 'fcReposo') return [ref - 4, ref + 4]
  return [Math.max(360, ref - 60), ref + 90]
}

/** Tarjeta "Recuperación" de Inicio: VFC, FC en reposo y sueño frente a tu rango normal. */
export function TarjetaRecuperacion({ hoy, metricas }: { hoy: string; metricas: MetricaDia[] | undefined }) {
  if (metricas === undefined) return null
  const estado = estadoDia(metricas, hoy)
  const deHoy = metricas.find((m) => m.fecha === hoy)
  const filas = estado?.evaluaciones.filter((e) => FILAS_RECUPERACION.includes(e.campo)).sort((a, b) => FILAS_RECUPERACION.indexOf(a.campo) - FILAS_RECUPERACION.indexOf(b.campo)) ?? []
  const subjetivas = estado?.evaluaciones.filter((e) => CAMPOS_SUBJETIVOS.includes(e.campo)) ?? []

  return (
    <section className="card overflow-hidden">
      <Link
        to="/metricas"
        className="flex items-center gap-3 p-4"
        style={estado ? { background: `linear-gradient(120deg, color-mix(in srgb, ${COLOR_DIA[estado.color]} 20%, transparent), transparent 85%)` } : undefined}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: estado ? COLOR_DIA[estado.color] : 'var(--color-pending)' }}>
          <Gauge size={22} strokeWidth={2.4} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold tracking-wider text-muted uppercase">Recuperación</p>
          <p className="leading-snug font-extrabold tracking-tight">{estado ? estado.titulo : 'Sin datos de esta mañana'}</p>
          {estado?.motivos.length ? <p className="truncate text-xs text-muted">{estado.motivos.join(' · ')}</p> : !estado && <p className="text-xs text-muted">Sueño, VFC, FC en reposo y sensaciones</p>}
        </div>
        <ChevronRight size={18} className="text-muted" />
      </Link>

      {filas.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {filas.map((e) => (
            <FilaRecuperacion key={e.campo} e={e} historico={metricas} />
          ))}
        </ul>
      )}
      {subjetivas.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t border-line px-4 py-2.5">
          {subjetivas.map((e) => (
            <span key={e.campo} className="chip bg-surface-2 py-1">
              {INFO_METRICA[e.campo].icono} {INFO_METRICA[e.campo].corto}: <b>{formatMetrica(e.campo, e.valor)}</b>
              {e.nivel && e.nivel !== 'ok' && <span className="ml-0.5 h-1.5 w-1.5 rounded-full" style={{ background: COLOR_NIVEL[e.nivel] }} />}
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2 border-t border-line px-3 py-2">
        <BotonPegarSalud clase={`btn flex-1 px-2 text-xs ${deHoy ? 'btn-ghost' : 'btn-primary'}`} />
        <Link to={`/metricas/registro/${hoy}`} className={`btn flex-1 px-2 text-xs ${deHoy ? 'btn-ghost' : 'btn-secondary'}`}>
          <PenLine size={14} strokeWidth={2.5} /> {deHoy ? 'Editar' : 'Registrar'}
        </Link>
      </div>
    </section>
  )
}

function FilaRecuperacion({ e, historico }: { e: Evaluacion; historico: MetricaDia[] }) {
  const info = INFO_METRICA[e.campo]
  const banda = e.ref != null ? bandaNormal(e.campo, e.ref) : undefined
  const valores = historico.map((m) => m[e.campo]).filter((v): v is number => v != null)
  let lo = Math.min(e.valor, ...valores, ...(banda ?? []))
  let hi = Math.max(e.valor, ...valores, ...(banda ?? []))
  const pad = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.15
  lo -= pad
  hi += pad
  const color = e.nivel ? COLOR_NIVEL[e.nivel] : 'var(--color-ink)'
  return (
    <li>
      <Link to="/metricas" className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold tracking-tight">{info.nombre}</p>
          {e.ref != null && <p className="truncate text-[11px] text-muted">media 7 d: {formatMetrica(e.campo, Math.round(e.ref))}</p>}
        </div>
        <div className="flex items-center gap-2">
          <p className="num text-lg font-black">
            {formatMetrica(e.campo, e.valor)} <Flecha e={e} />
          </p>
          {e.nivel === 'ok' ? (
            <Check size={16} strokeWidth={3} className="text-ok" />
          ) : e.nivel ? (
            <AlertTriangle size={16} strokeWidth={2.6} style={{ color }} />
          ) : null}
        </div>
        <div className="col-span-2">
          <BarraRango min={lo} max={hi} banda={banda} valor={e.valor} color={color} />
        </div>
      </Link>
    </li>
  )
}
