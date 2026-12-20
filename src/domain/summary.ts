import { estadoCumplimiento, type Estado, type Umbrales } from './compliance'
import { addDays } from './dates'
import { distanciaHecha, distanciaPlan, duracionHecha, duracionPlan } from './plan'
import { DEPORTES, type Deporte, type Sesion } from './types'

export interface ResumenDeporte {
  deporte: Deporte
  segPlan: number
  segHecho: number
  mPlan: number
  mHecho: number
  sesionesPlan: number
  sesionesHechas: number
}

export interface ResumenSemana {
  lunes: string
  porDeporte: ResumenDeporte[]
  total: Omit<ResumenDeporte, 'deporte'>
  estados: Record<Estado, number>
}

export function resumenSemana(sesiones: Sesion[], lunes: string, hoy: string, u: Umbrales): ResumenSemana {
  const domingo = addDays(lunes, 6)
  const deSemana = sesiones.filter((s) => s.fecha >= lunes && s.fecha <= domingo)
  const vacio = () => ({ segPlan: 0, segHecho: 0, mPlan: 0, mHecho: 0, sesionesPlan: 0, sesionesHechas: 0 })
  const mapa = new Map<Deporte, ResumenDeporte>(DEPORTES.map((d) => [d, { deporte: d, ...vacio() }]))
  const total = vacio()
  const estados: Record<Estado, number> = { verde: 0, amarillo: 0, rojo: 0, pendiente: 0 }

  for (const s of deSemana) {
    const r = mapa.get(s.deporte)!
    const vals = {
      segPlan: duracionPlan(s) ?? 0,
      segHecho: duracionHecha(s),
      mPlan: distanciaPlan(s) ?? 0,
      mHecho: distanciaHecha(s),
      sesionesPlan: 1,
      sesionesHechas: s.realizado?.hecho ? 1 : 0,
    }
    for (const k of Object.keys(vals) as (keyof typeof vals)[]) {
      r[k] += vals[k]
      total[k] += vals[k]
    }
    estados[estadoCumplimiento(s, hoy, u)]++
  }
  return { lunes, porDeporte: [...mapa.values()], total, estados }
}
