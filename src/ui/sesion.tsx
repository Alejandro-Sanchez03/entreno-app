import { Link } from 'react-router-dom'
import { estadoCumplimiento, ratioCumplimiento } from '../domain/compliance'
import { describirDuracion, describirObjetivo } from '../domain/describe'
import { formatDistancia, formatDuracion } from '../domain/format'
import { aplanarPasos, distanciaPlan, duracionPlan, estimarPasos, intensidadPaso } from '../domain/plan'
import { TIPO_PASO_INFO } from '../domain/sports'
import type { Ajustes, Deporte, Paso, Sesion } from '../domain/types'
import { zonasDeporte } from '../domain/zones'
import { IconoDeporte, PuntoEstado } from './comunes'

export function resumenPlan(s: Sesion): string {
  const partes = [duracionPlan(s), distanciaPlan(s)]
  const d = partes[0] ? formatDuracion(partes[0]) : null
  const m = partes[1] ? formatDistancia(partes[1], s.deporte) : null
  return [d, m].filter(Boolean).join(' · ') || 'Sin duración'
}

export function TarjetaSesion({ s, hoy, ajustes, compacta }: { s: Sesion; hoy: string; ajustes?: Ajustes; compacta?: boolean }) {
  const estado = estadoCumplimiento(s, hoy, ajustes)
  const ratio = s.realizado?.hecho ? ratioCumplimiento(s) : null
  return (
    <Link to={`/sesion/${s.id}`} className={`card flex items-center gap-3 ${compacta ? 'px-3 py-2' : 'p-3'} active:bg-surface-2`}>
      <IconoDeporte deporte={s.deporte} tam={compacta ? 'sm' : 'md'} />
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold ${compacta ? 'text-sm' : ''}`}>{s.titulo}</p>
        <p className="truncate text-xs text-muted">
          {resumenPlan(s)}
          {s.realizado?.hecho && (
            <>
              {' '}
              · hecho {s.realizado.duracionSeg ? formatDuracion(s.realizado.duracionSeg) : '✓'}
              {ratio != null && ratio > 0 && ` (${Math.round(ratio * 100)} %)`}
            </>
          )}
        </p>
      </div>
      <PuntoEstado estado={estado} tam={compacta ? 10 : 12} />
    </Link>
  )
}

const COLOR_ZONA = ['var(--color-z1)', 'var(--color-z2)', 'var(--color-z3)', 'var(--color-z4)', 'var(--color-z5)']

/** Perfil gráfico de intensidad (ancho = duración, alto = intensidad). */
export function PerfilIntensidad({ pasos, deporte, ajustes, alto = 64 }: { pasos: Paso[]; deporte: Deporte; ajustes?: Ajustes; alto?: number }) {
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
    <svg viewBox={`0 0 1000 ${alto}`} preserveAspectRatio="none" className="w-full rounded-lg bg-surface-2" style={{ height: alto }} aria-label="Perfil de intensidad">
      {items.map((it, i) => {
        const x = (inicios[i] / total) * 1000
        const w = (it.peso / total) * 1000
        const h = (it.nivel / 5) * (alto - 4)
        return <rect key={i} x={x + 0.5} y={alto - h} width={Math.max(1, w - 1)} height={h} rx={2} fill={COLOR_ZONA[Math.min(4, Math.max(0, Math.round(it.nivel) - 1))]} />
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
            <li key={p.id} className="rounded-xl border border-dashed border-primary/50 bg-primary-soft/40 p-2.5">
              <p className="mb-2 text-sm font-bold text-primary">
                {p.veces} × {p.nota && <span className="font-normal text-muted">· {p.nota}</span>}
              </p>
              <ListaPasos pasos={p.pasos ?? []} deporte={deporte} ajustes={ajustes} nivel={nivel + 1} />
            </li>
          )
        }
        const obj = describirObjetivo(p.objetivo, deporte, zonas)
        const nivelI = p.objetivo?.tipo === 'zonaFC' ? Math.round((p.objetivo.desde + p.objetivo.hasta) / 2) : null
        return (
          <li key={p.id} className="flex items-start gap-3 rounded-xl bg-surface-2 px-3 py-2">
            <span className="mt-1 h-8 w-1.5 shrink-0 rounded-full" style={{ background: nivelI ? COLOR_ZONA[nivelI - 1] : 'var(--color-line)' }} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted uppercase">{TIPO_PASO_INFO[p.tipo]}</p>
              <p className="font-semibold">{describirDuracion(p.duracion, deporte)}</p>
              {p.nota && <p className="text-sm text-muted">{p.nota}</p>}
            </div>
            {obj && (
              <div className="text-right">
                <p className="font-bold">{obj.principal}</p>
                {obj.secundario && <p className="text-xs text-muted">{obj.secundario}</p>}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
