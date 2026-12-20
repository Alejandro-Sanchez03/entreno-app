import type { Ajustes, ConfigZonas, Deporte, MetodoZonas } from './types'

type Tabla = [number, number][]

/** Porcentajes por defecto de cada método (5 zonas). */
export const PCT_FCMAX: Tabla = [[50, 60], [60, 70], [70, 80], [80, 90], [90, 100]]
export const PCT_UMBRAL: Tabla = [[65, 85], [85, 90], [90, 95], [95, 100], [100, 106]]
export const PCT_RESERVA: Tabla = [[50, 60], [60, 70], [70, 80], [80, 90], [90, 100]]

export const NOMBRES_ZONAS = ['Recuperación', 'Aeróbico', 'Tempo', 'Umbral', 'Máximo']

export const METODOS: { id: MetodoZonas; nombre: string; ayuda: string }[] = [
  { id: 'fcmax', nombre: '% FC máxima', ayuda: 'Zonas como porcentaje de tu FC máxima.' },
  { id: 'umbral', nombre: '% FC umbral', ayuda: 'Zonas respecto a tu FC en umbral (la de un esfuerzo sostenido de ~1 h).' },
  { id: 'reserva', nombre: 'Reserva de FC (Karvonen)', ayuda: 'FC reposo + % × (FC máx − FC reposo).' },
  { id: 'manual', nombre: 'Manual', ayuda: 'Escribe tú los límites de cada zona en lpm.' },
]

/** Convierte una tabla de bpm en rangos contiguos sin solapes (el máx de una zona = mín de la siguiente − 1). */
function contiguo(rangos: Tabla): Tabla {
  return rangos.map(([lo, hi], i) => (i < rangos.length - 1 ? [lo, Math.max(lo, rangos[i + 1][0] - 1)] : [lo, hi]))
}

export function calcularZonas(cfg: ConfigZonas): Tabla | null {
  const r = Math.round
  switch (cfg.metodo) {
    case 'fcmax':
      if (!cfg.fcMax) return null
      return contiguo(PCT_FCMAX.map(([a, b]) => [r((cfg.fcMax! * a) / 100), r((cfg.fcMax! * b) / 100)]))
    case 'umbral':
      if (!cfg.fcUmbral) return null
      return contiguo(PCT_UMBRAL.map(([a, b]) => [r((cfg.fcUmbral! * a) / 100), r((cfg.fcUmbral! * b) / 100)]))
    case 'reserva': {
      if (!cfg.fcMax || !cfg.fcReposo || cfg.fcReposo >= cfg.fcMax) return null
      const res = cfg.fcMax - cfg.fcReposo
      return contiguo(PCT_RESERVA.map(([a, b]) => [r(cfg.fcReposo! + (res * a) / 100), r(cfg.fcReposo! + (res * b) / 100)]))
    }
    case 'manual': {
      const ok =
        cfg.manual.length === 5 &&
        cfg.manual.every(([a, b]) => a > 0 && b >= a) &&
        cfg.manual.every(([a], i) => i === 0 || a >= cfg.manual[i - 1][0])
      return ok ? cfg.manual : null
    }
  }
}

export function tablaPorcentajes(metodo: MetodoZonas): Tabla | null {
  return metodo === 'fcmax' ? PCT_FCMAX : metodo === 'umbral' ? PCT_UMBRAL : metodo === 'reserva' ? PCT_RESERVA : null
}

export function zonasDeporte(ajustes: Ajustes | undefined, deporte: Deporte): Tabla | null {
  if (!ajustes) return null
  return calcularZonas(ajustes.zonas[deporte])
}

/** Rango de lpm de un objetivo "zona X–Y". */
export function rangoZonas(zonas: Tabla | null, desde: number, hasta: number): [number, number] | null {
  if (!zonas) return null
  const a = zonas[desde - 1]
  const b = zonas[hasta - 1]
  if (!a || !b) return null
  return [a[0], b[1]]
}

/** Zona (1-5) a la que pertenece una FC. */
export function zonaDeFC(zonas: Tabla | null, fc: number): number | null {
  if (!zonas) return null
  for (let i = zonas.length - 1; i >= 0; i--) if (fc >= zonas[i][0]) return i + 1
  return 1
}
