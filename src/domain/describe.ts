import { formatDistancia, formatDuracionPaso, formatRitmo, unidadRitmo } from './format'
import { rangoZonas } from './zones'
import type { Deporte, Duracion, Objetivo } from './types'

export function describirDuracion(d: Duracion | undefined, deporte: Deporte): string {
  if (!d || d.tipo === 'abierto') return 'Libre'
  if (d.tipo === 'tiempo') return formatDuracionPaso(d.seg)
  return formatDistancia(d.m, deporte === 'natacion' ? 'natacion' : undefined)
}

export function describirObjetivo(
  o: Objetivo | undefined,
  deporte: Deporte,
  zonas: [number, number][] | null,
): { principal: string; secundario?: string } | null {
  if (!o) return null
  switch (o.tipo) {
    case 'zonaFC': {
      const nombre = o.desde === o.hasta ? `Z${o.desde}` : `Z${o.desde}–Z${o.hasta}`
      const r = rangoZonas(zonas, o.desde, o.hasta)
      return { principal: nombre, secundario: r ? `${r[0]}–${r[1]} lpm` : undefined }
    }
    case 'fc':
      return { principal: `${o.min}–${o.max} lpm` }
    case 'ritmo': {
      const u = unidadRitmo(deporte)
      const txt = o.min === o.max ? formatRitmo(o.min) : `${formatRitmo(o.min)}–${formatRitmo(o.max)}`
      return { principal: `${txt} ${u}` }
    }
    case 'velocidad':
      return { principal: o.min === o.max ? `${o.min} km/h` : `${o.min}–${o.max} km/h` }
    case 'potencia':
      return { principal: o.min === o.max ? `${o.min} W` : `${o.min}–${o.max} W` }
    case 'rpe':
      return { principal: `RPE ${o.valor}` }
  }
}
