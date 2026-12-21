import { distanciaPlan, duracionPlan } from './plan'
import type { Sesion } from './types'

/**
 * - verde / amarillo / rojo: hecha, según lo cerca que quedó de lo planificado.
 * - omitida: planificada, ya pasada y sin hacer.
 * - pendiente: planificada para hoy o más adelante.
 * - libre: actividad hecha sin planificar.
 */
export type Estado = 'verde' | 'amarillo' | 'rojo' | 'omitida' | 'pendiente' | 'libre'
export const ESTADOS: Estado[] = ['verde', 'amarillo', 'rojo', 'omitida', 'libre', 'pendiente']

export interface Umbrales {
  umbralVerde: number
  umbralAmarillo: number
}

export const UMBRALES_DEFECTO: Umbrales = { umbralVerde: 0.2, umbralAmarillo: 0.5 }

/**
 * Ratio hecho/planificado. Usa la duración y, si falta, la distancia.
 * Devuelve null si no hay con qué comparar.
 */
export function ratioCumplimiento(s: Sesion): number | null {
  const r = s.realizado
  if (!r?.hecho) return 0
  if (s.libre) return null
  const dp = duracionPlan(s)
  if (dp && r.duracionSeg != null) return r.duracionSeg / dp
  const mp = distanciaPlan(s)
  if (mp && r.distanciaM != null) return r.distanciaM / mp
  return null
}

export function estadoPorRatio(ratio: number, u: Umbrales): 'verde' | 'amarillo' | 'rojo' {
  const desv = Math.abs(1 - ratio)
  if (desv <= u.umbralVerde + 1e-9) return 'verde'
  if (desv <= u.umbralAmarillo + 1e-9) return 'amarillo'
  return 'rojo'
}

/**
 * - Hecha: color según desviación (simétrico: pasarse también cuenta).
 *   Si se marcó hecha sin datos comparables, se considera cumplida (verde).
 * - No hecha y ya pasada: omitida.
 * - No hecha, hoy o futura: pendiente.
 */
export function estadoCumplimiento(s: Sesion, hoy: string, u: Umbrales = UMBRALES_DEFECTO): Estado {
  if (s.libre) return 'libre'
  if (s.realizado?.hecho) {
    const ratio = ratioCumplimiento(s)
    return ratio == null ? 'verde' : estadoPorRatio(ratio, u)
  }
  return s.fecha < hoy ? 'omitida' : 'pendiente'
}

export const ESTADO_INFO: Record<Estado, { nombre: string; plural: string; color: string }> = {
  verde: { nombre: 'Cumplida', plural: 'Cumplidas', color: 'var(--color-ok)' },
  amarillo: { nombre: 'Parcial', plural: 'Parciales', color: 'var(--color-warn)' },
  rojo: { nombre: 'No cumplida', plural: 'No cumplidas', color: 'var(--color-bad)' },
  omitida: { nombre: 'Omitida', plural: 'Omitidas', color: 'var(--color-omit)' },
  libre: { nombre: 'No planificada', plural: 'No planificadas', color: 'var(--color-libre)' },
  pendiente: { nombre: 'Pendiente', plural: 'Pendientes', color: 'var(--color-pending)' },
}
