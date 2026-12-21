import { Link } from 'react-router-dom'
import { Check, Route, Timer, X, Zap } from 'lucide-react'
import { cargaPlanificada, cargaRealizada } from '../domain/carga'
import { ESTADO_INFO, estadoCumplimiento, ratioCumplimiento, type Estado } from '../domain/compliance'
import { describirDuracion, describirObjetivo } from '../domain/describe'
import { formatDistancia, formatDuracion } from '../domain/format'
import { aplanarPasos, distanciaPlan, duracionPlan, estimarPasos, intensidadPaso } from '../domain/plan'
import { DEPORTE_INFO, SENSACIONES, TIPO_PASO_INFO } from '../domain/sports'
import type { Ajustes, Deporte, Paso, Sesion } from '../domain/types'
import { zonasDeporte } from '../domain/zones'
import { IconoDeporte } from './comunes'

export function resumenPlan(s: Sesion): string {
  const partes = [duracionPlan(s), distanciaPlan(s)]
  const d = partes[0] ? formatDuracion(partes[0]) : null
  const m = partes[1] ? formatDistancia(partes[1], s.deporte) : null
  return [d, m].filter(Boolean).join(' · ') || 'Sin duración'
}

export function TarjetaSesion({ s, hoy, ajustes, compacta }: { s: Sesion; hoy: string; ajustes?: Ajustes; compacta?: boolean }) {
  const estado = estadoCumplimiento(s, hoy, ajustes)
  const ratio = s.realizado?.hecho ? ratioCumplimiento(s) : null
  const r = s.realizado
  const hecha = !!r?.hecho
  const dur = hecha ? (r!.duracionSeg ?? duracionPlan(s)) : duracionPlan(s)
  const dist = hecha ? (r!.distanciaM ?? distanciaPlan(s)) : distanciaPlan(s)
  const carga = hecha ? cargaRealizada(s, ajustes)?.valor : cargaPlanificada(s, ajustes)
  const sens = r?.sensaciones ? SENSACIONES[r.sensaciones - 1] : null
  return (
    <Link
      to={`/sesion/${s.id}`}
      className={`card relative flex items-center gap-3 overflow-hidden transition active:scale-[0.99] ${compacta ? 'px-3 py-2.5' : 'p-3.5'}`}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: DEPORTE_INFO[s.deporte].color }} />
      <IconoDeporte deporte={s.deporte} tam={compacta ? 'sm' : 'md'} />
      <div className="min-w-0 flex-1">
        <p className={`truncate font-bold tracking-tight ${compacta ? 'text-sm' : 'text-[15px]'}`}>
          {s.titulo}
          {sens && <span className="ml-1.5" title={sens.nombre}>{sens.icono}</span>}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs font-medium text-muted">
          {dur != null && (
            <span className={`num inline-flex items-center gap-1 ${hecha ? 'font-bold text-ink' : ''}`}>
              <Timer size={12} strokeWidth={2.5} />
              {formatDuracion(dur)}
            </span>
          )}
          {dist != null && (
            <span className={`num inline-flex items-center gap-1 ${hecha ? 'font-bold text-ink' : ''}`}>
              <Route size={12} strokeWidth={2.5} />
              {formatDistancia(dist, s.deporte)}
            </span>
          )}
          {carga != null && carga > 0 && (
            <span className={`num inline-flex items-center gap-1 ${hecha ? 'font-bold text-ink' : ''}`} title={hecha ? 'Carga' : 'Carga prevista'}>
              <Zap size={12} strokeWidth={2.5} />
              {hecha ? '' : '≈'}
              {carga}
            </span>
          )}
          {dur == null && dist == null && <span>Sin duración</span>}
        </div>
        {!compacta && s.pasos.length > 0 && (
          <div className="mt-2">
            <PerfilIntensidad pasos={s.pasos} deporte={s.deporte} ajustes={ajustes} alto={16} mini />
          </div>
        )}
      </div>
      <InsigniaEstado estado={estado} ratio={ratio} />
    </Link>
  )
}

/** Insignia redonda: check si está cumplida, % si es parcial, X si se omitió, círculo discontinuo si está pendiente. */
export function InsigniaEstado({ estado, ratio, tam = 30 }: { estado: Estado; ratio: number | null; tam?: number }) {
  const color = ESTADO_INFO[estado].color
  if (estado === 'pendiente') return <span className="shrink-0 rounded-full border-2 border-dashed border-line" style={{ width: tam, height: tam }} title="Pendiente" />
  const contenido =
    estado === 'verde' || estado === 'libre' ? (
      <Check size={tam * 0.55} strokeWidth={3.2} />
    ) : estado === 'omitida' ? (
      <X size={tam * 0.5} strokeWidth={3.2} />
    ) : ratio != null ? (
      `${Math.round(ratio * 100)}`
    ) : (
      '·'
    )
  return (
    <span className="num flex shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white" style={{ width: tam, height: tam, background: color }} title={ESTADO_INFO[estado].nombre}>
      {contenido}
    </span>
  )
}

const COLOR_ZONA = ['var(--color-z1)', 'var(--color-z2)', 'var(--color-z3)', 'var(--color-z4)', 'var(--color-z5)']

/** Perfil gráfico de intensidad (ancho = duración, alto = intensidad). */
export function PerfilIntensidad({ pasos, deporte, ajustes, alto = 64, mini }: { pasos: Paso[]; deporte: Deporte; ajustes?: Ajustes; alto?: number; mini?: boolean }) {
  const planos = aplanarPasos(pasos)
  if (!planos.length) return null
  const ref = { ritmoUmbral: deporte === 'natacion' ? ajustes?.cssNatacion : ajustes?.ritmoUmbralCarrera, ftp: ajustes?.ftp }
  const items = planos.map((p) => {
    const e = estimarPasos([p], deporte)
    const peso = e.seg || (e.m ? e.m / (deporte === 'natacion' ? 0.8 : deporte === 'bici' ? 7 : 3) : 300)
    return { peso, nivel: intensidadPaso(p, ref) }
  })
  const total = items.reduce((a, b) => a + b.peso, 0)
  const inicios = items.map((_, i) => items.slice(0, i).reduce((a, b) => a + b.peso, 0))
  return (
    <svg viewBox={`0 0 1000 ${alto}`} preserveAspectRatio="none" className={`w-full ${mini ? '' : 'rounded-xl bg-surface-2'}`} style={{ height: alto }} aria-label="Perfil de intensidad">
      {items.map((it, i) => {
        const x = (inicios[i] / total) * 1000
        const w = (it.peso / total) * 1000
        const h = (it.nivel / 5) * (alto - 4)
        return <rect key={i} x={x + 0.5} y={alto - h} width={Math.max(1, w - 1)} height={h} rx={mini ? 1.5 : 3} fill={COLOR_ZONA[Math.min(4, Math.max(0, Math.round(it.nivel) - 1))]} />
      })}
    </svg>
  )
}

export function ListaPasos({ pasos, deporte, ajustes, nivel = 0 }: { pasos: Paso[]; deporte: Deporte; ajustes?: Ajustes; nivel?: number }) {
  const zonas = zonasDeporte(ajustes, deporte)
  return (
    <ol className={nivel ? 'space-y-1.5' : 'space-y-2'}>
      {pasos.map((p) => {
        if (p.tipo === 'repeticion') {
          return (
            <li key={p.id} className="rounded-2xl border-2 border-dashed border-line p-2.5">
              <p className="mb-2 text-sm font-extrabold">
                <span className="mr-1 rounded-full bg-lime px-2 py-0.5 text-lime-ink">{p.veces}×</span> {p.nota && <span className="font-normal text-muted">· {p.nota}</span>}
              </p>
              <ListaPasos pasos={p.pasos ?? []} deporte={deporte} ajustes={ajustes} nivel={nivel + 1} />
            </li>
          )
        }
        const obj = describirObjetivo(p.objetivo, deporte, zonas)
        const nivelI = p.objetivo?.tipo === 'zonaFC' ? Math.round((p.objetivo.desde + p.objetivo.hasta) / 2) : null
        return (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2.5">
            <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: nivelI ? COLOR_ZONA[nivelI - 1] : 'var(--color-line)' }} />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold tracking-wider text-muted uppercase">{TIPO_PASO_INFO[p.tipo]}</p>
              <p className="num font-bold">{describirDuracion(p.duracion, deporte)}</p>
              {p.nota && <p className="text-sm text-muted">{p.nota}</p>}
            </div>
            {obj && (
              <div className="text-right">
                <p className="num font-extrabold">{obj.principal}</p>
                {obj.secundario && <p className="text-xs text-muted">{obj.secundario}</p>}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
