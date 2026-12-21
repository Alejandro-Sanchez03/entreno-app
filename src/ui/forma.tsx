import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAjustes, useTodasSesiones } from '../db/repo'
import { cargasPorDia, estadoFrescura, serieForma, type PuntoForma } from '../domain/carga'
import { addDays } from '../domain/dates'

/** Serie de forma/fatiga/frescura entre dos fechas, con toda la historia como base. */
export function useSerieForma(desde: string, hasta: string): PuntoForma[] | undefined {
  const sesiones = useTodasSesiones()
  const ajustes = useAjustes()
  if (!sesiones || !ajustes) return undefined
  return serieForma(cargasPorDia(sesiones, ajustes), desde, hasta)
}

export const COLOR_FORMA = 'var(--color-swim)'
export const COLOR_FATIGA = 'var(--color-gym)'
export const COLOR_FRESCURA = 'var(--color-run)'

function Tendencia({ ahora, antes }: { ahora: number; antes: number }) {
  const d = ahora - antes
  const I = Math.abs(d) < 1 ? ArrowRight : d > 0 ? ArrowUp : ArrowDown
  return <I size={14} strokeWidth={2.8} className="text-muted" />
}

/** Tres tarjetas: forma física, fatiga y frescura de hoy, con la tendencia de la última semana. */
export function TarjetasForma({ hoy }: { hoy: string }) {
  const serie = useSerieForma(addDays(hoy, -7), hoy)
  if (!serie) return null
  const h = serie[serie.length - 1]
  const antes = serie[0]
  if (h.forma < 0.5 && h.fatiga < 0.5) {
    return (
      <Link to="/analisis" className="card block p-4">
        <p className="titulo-seccion">Estado de forma</p>
        <p className="mt-1 text-sm text-muted">Cuando registres entrenos hechos (con FC o RPE) verás aquí tu forma física, tu fatiga y tu frescura.</p>
      </Link>
    )
  }
  const fr = estadoFrescura(h.frescura)
  const items = [
    { nombre: 'Forma física', valor: h.forma, antes: antes.forma, color: COLOR_FORMA, sub: 'media 42 d' },
    { nombre: 'Fatiga', valor: h.fatiga, antes: antes.fatiga, color: COLOR_FATIGA, sub: 'media 7 d' },
    { nombre: 'Frescura', valor: h.frescura, antes: antes.frescura, color: COLOR_FRESCURA, sub: fr.nombre },
  ]
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="titulo-seccion">Estado de forma</h2>
        <Link to="/analisis" className="text-xs font-bold text-muted">
          Ver evolución ›
        </Link>
      </div>
      <Link to="/analisis" className="grid grid-cols-3 gap-2">
        {items.map((it) => (
          <div key={it.nombre} className="card overflow-hidden p-3">
            <div className="flex items-center gap-1">
              <span className="num text-[26px] leading-none font-black">{Math.round(it.valor)}</span>
              <Tendencia ahora={it.valor} antes={it.antes} />
            </div>
            <div className="mt-2 h-1 rounded-full" style={{ background: it.color }} />
            <p className="mt-1.5 truncate text-xs font-extrabold" style={{ color: it.color }}>
              {it.nombre}
            </p>
            <p className="truncate text-[10px] text-muted">{it.sub}</p>
          </div>
        ))}
      </Link>
    </section>
  )
}
