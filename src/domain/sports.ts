import type { Deporte, TipoPaso } from './types'

export const DEPORTE_INFO: Record<Deporte, { nombre: string; icono: string; color: string }> = {
  carrera: { nombre: 'Carrera', icono: '🏃', color: 'var(--color-run)' },
  natacion: { nombre: 'Natación', icono: '🏊', color: 'var(--color-swim)' },
  bici: { nombre: 'Bici', icono: '🚴', color: 'var(--color-bike)' },
  fuerza: { nombre: 'Fuerza', icono: '🏋️', color: 'var(--color-gym)' },
}

export const TIPO_PASO_INFO: Record<TipoPaso, string> = {
  calentamiento: 'Calentamiento',
  activo: 'Bloque',
  intervalo: 'Intervalo',
  recuperacion: 'Recuperación',
  descanso: 'Descanso',
  enfriamiento: 'Enfriamiento',
  repeticion: 'Repetir',
}

export const SENSACIONES = [
  { valor: 1, icono: '😫', nombre: 'Muy mal' },
  { valor: 2, icono: '😕', nombre: 'Mal' },
  { valor: 3, icono: '😐', nombre: 'Normal' },
  { valor: 4, icono: '🙂', nombre: 'Bien' },
  { valor: 5, icono: '😄', nombre: 'Muy bien' },
]

export const RPE_DESCRIPCION: Record<number, string> = {
  1: 'Muy, muy suave',
  2: 'Muy suave',
  3: 'Suave',
  4: 'Moderado',
  5: 'Algo duro',
  6: 'Duro',
  7: 'Muy duro',
  8: 'Muy, muy duro',
  9: 'Casi máximo',
  10: 'Máximo',
}
