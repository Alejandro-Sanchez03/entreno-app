import { addDays } from './dates'
import { aplanarPasos, duracionPlan, estimarPasos, intensidadPaso } from './plan'
import type { Ajustes, Deporte, Sesion } from './types'

/**
 * Carga de entrenamiento de una sesión (puntos).
 * Escala: 1 hora a intensidad de umbral = 100 puntos.
 *   carga = horas × IF² × 100,  IF = intensidad relativa al umbral.
 * La IF se obtiene, por orden de preferencia:
 *   1. FC media / FC umbral (si no hay umbral, se aproxima con el 90 % de la FC máx).
 *   2. RPE: IF = 0,5 + 0,05 × RPE (RPE 10 ≈ umbral sostenido).
 *   3. Intensidad de los pasos planificados, o moderada (0,7) si no hay más datos.
 */
export type FuenteCarga = 'fc' | 'rpe' | 'plan' | 'estimada'

export interface Carga {
  valor: number
  fuente: FuenteCarga
}

export const FUENTE_CARGA: Record<FuenteCarga, string> = {
  fc: 'calculada con tu FC media',
  rpe: 'calculada con el RPE',
  plan: 'estimada con la intensidad planificada',
  estimada: 'estimada (sin FC ni RPE)',
}

type AjustesCarga = Partial<Pick<Ajustes, 'zonas' | 'ritmoUmbralCarrera' | 'cssNatacion' | 'ftp'>> | undefined

const IF_DEFECTO = 0.7
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const puntos = (seg: number, IF: number) => (seg / 3600) * IF * IF * 100

export function fcUmbral(aj: AjustesCarga, deporte: Deporte): number | undefined {
  const z = aj?.zonas?.[deporte]
  if (z?.fcUmbral) return z.fcUmbral
  if (z?.fcMax) return Math.round(z.fcMax * 0.9)
  // Si el deporte no tiene datos, usa los de carrera
  const c = aj?.zonas?.carrera
  if (c?.fcUmbral) return c.fcUmbral
  if (c?.fcMax) return Math.round(c.fcMax * 0.9)
  return undefined
}

export const ifDeRpe = (rpe: number) => 0.5 + 0.05 * clamp(rpe, 1, 10)
const ifDeNivel = (nivel: number) => 0.45 + 0.11 * clamp(nivel, 1, 5)

/** IF media de los pasos (ponderada por tiempo), o null si no hay pasos con tiempo. */
function ifPasos(s: Pick<Sesion, 'pasos' | 'deporte'>, aj: AjustesCarga): { seg: number; puntos: number } | null {
  const ref = { ritmoUmbral: s.deporte === 'natacion' ? aj?.cssNatacion : aj?.ritmoUmbralCarrera, ftp: aj?.ftp }
  let seg = 0
  let pts = 0
  for (const p of aplanarPasos(s.pasos)) {
    const e = estimarPasos([p], s.deporte)
    if (!e.seg) continue
    seg += e.seg
    pts += puntos(e.seg, ifDeNivel(intensidadPaso(p, ref)))
  }
  return seg > 0 ? { seg, puntos: pts } : null
}

/** Carga prevista de una sesión planificada. */
export function cargaPlanificada(s: Sesion, aj?: AjustesCarga): number | null {
  if (s.libre) return null
  const dur = duracionPlan(s)
  const p = ifPasos(s, aj)
  if (p && (!dur || Math.abs(dur - p.seg) < 60)) return Math.round(p.puntos)
  if (!dur) return null
  // Hay duración total pero los pasos no la cubren: aplica la IF media de los pasos al total
  const IF = p ? Math.sqrt(p.puntos / ((p.seg / 3600) * 100)) : IF_DEFECTO
  return Math.round(puntos(dur, IF))
}

/** Carga de lo realizado. */
export function cargaRealizada(s: Sesion, aj?: AjustesCarga): Carga | null {
  const r = s.realizado
  if (!r?.hecho) return null
  const seg = r.duracionSeg ?? duracionPlan(s)
  if (!seg) return null
  const u = fcUmbral(aj, s.deporte)
  if (r.fcMedia && u) return { valor: Math.round(puntos(seg, clamp(r.fcMedia / u, 0.4, 1.2))), fuente: 'fc' }
  if (r.rpe) return { valor: Math.round(puntos(seg, ifDeRpe(r.rpe))), fuente: 'rpe' }
  const p = ifPasos(s, aj)
  if (p) return { valor: Math.round(puntos(seg, Math.sqrt(p.puntos / ((p.seg / 3600) * 100)))), fuente: 'plan' }
  return { valor: Math.round(puntos(seg, IF_DEFECTO)), fuente: 'estimada' }
}

/** Suma de la carga realizada por día. */
export function cargasPorDia(sesiones: Sesion[], aj?: AjustesCarga): Map<string, number> {
  const m = new Map<string, number>()
  for (const s of sesiones) {
    const c = cargaRealizada(s, aj)
    if (c) m.set(s.fecha, (m.get(s.fecha) ?? 0) + c.valor)
  }
  return m
}

/* ---------- Forma física, fatiga y frescura ---------- */

export interface PuntoForma {
  fecha: string
  carga: number
  /** Media ponderada de 42 días (forma física / estado de base) */
  forma: number
  /** Media ponderada de 7 días */
  fatiga: number
  /** forma − fatiga del día anterior: positivo = fresco */
  frescura: number
}

export const DIAS_FORMA = 42
export const DIAS_FATIGA = 7

/** Serie diaria desde `desde` hasta `hasta`; el cálculo arranca en el primer día con carga. */
export function serieForma(cargas: Map<string, number>, desde: string, hasta: string): PuntoForma[] {
  const fechas = [...cargas.keys()].sort()
  let d = fechas.length && fechas[0] < desde ? fechas[0] : desde
  let forma = 0
  let fatiga = 0
  const out: PuntoForma[] = []
  for (; d <= hasta; d = addDays(d, 1)) {
    const frescura = forma - fatiga
    const carga = cargas.get(d) ?? 0
    forma += (carga - forma) / DIAS_FORMA
    fatiga += (carga - fatiga) / DIAS_FATIGA
    if (d >= desde) out.push({ fecha: d, carga, forma, fatiga, frescura })
  }
  return out
}

export function estadoFrescura(tsb: number): { nombre: string; color: string } {
  if (tsb > 15) return { nombre: 'Muy fresco', color: 'var(--color-swim)' }
  if (tsb > 5) return { nombre: 'Fresco', color: 'var(--color-ok)' }
  if (tsb > -10) return { nombre: 'Equilibrado', color: 'var(--color-muted)' }
  if (tsb > -30) return { nombre: 'Cargando', color: 'var(--color-warn)' }
  return { nombre: 'Sobrecarga', color: 'var(--color-bad)' }
}
