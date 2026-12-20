import { distanciaPlan, duracionPlan } from './plan'
import type { Sesion } from './types'

export type Estado = 'verde' | 'amarillo' | 'rojo' | 'pendiente'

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
  const dp = duracionPlan(s)
  if (dp && r.duracionSeg != null) return r.duracionSeg / dp
  const mp = distanciaPlan(s)
  if (mp && r.distanciaM != null) return r.distanciaM / mp
  return null
}

export function estadoPorRatio(ratio: number, u: Umbrales): Exclude<Estado, 'pendiente'> {
  const desv = Math.abs(1 - ratio)
  if (desv <= u.umbralVerde + 1e-9) return 'verde'
  if (desv <= u.umbralAmarillo + 1e-9) return 'amarillo'
  return 'rojo'
}

/**
 * - Hecha: color según desviación (simétrico: pasarse también cuenta).
 *   Si se marcó hecha sin datos comparables, se considera cumplida (verde).
 * - No hecha y ya pasada: rojo.
 * - No hecha, hoy o futura: pendiente.
 */
export function estadoCumplimiento(s: Sesion, hoy: string, u: Umbrales = UMBRALES_DEFECTO): Estado {
  if (s.realizado?.hecho) {
    const ratio = ratioCumplimiento(s)
    return ratio == null ? 'verde' : estadoPorRatio(ratio, u)
  }
  return s.fecha < hoy ? 'rojo' : 'pendiente'
}

export const ESTADO_INFO: Record<Estado, { nombre: string; clase: string; color: string }> = {
  verde: { nombre: 'Cumplida', clase: 'bg-ok', color: 'var(--color-ok)' },
  amarillo: { nombre: 'Parcial', clase: 'bg-warn', color: 'var(--color-warn)' },
  rojo: { nombre: 'No cumplida', clase: 'bg-bad', color: 'var(--color-bad)' },
  pendiente: { nombre: 'Pendiente', clase: 'bg-pending', color: 'var(--color-pending)' },
}
