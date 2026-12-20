import type { Deporte, Objetivo, Paso, Sesion } from './types'

export interface Estimacion {
  seg: number
  m: number
  /** true si algún paso no permite calcular su tiempo (distancia sin ritmo, libre) */
  segIncompleto: boolean
  /** true si algún paso no permite calcular su distancia (tiempo sin ritmo, libre) */
  mIncompleto: boolean
}

/** Ritmo/velocidad medio del objetivo convertido a metros por segundo. */
function velocidadObjetivo(obj: Objetivo | undefined, deporte: Deporte): number | null {
  if (!obj) return null
  if (obj.tipo === 'ritmo') {
    const ritmo = (obj.min + obj.max) / 2 // s por unidad
    if (ritmo <= 0) return null
    const unidad = deporte === 'natacion' ? 100 : 1000
    return unidad / ritmo
  }
  if (obj.tipo === 'velocidad') {
    const kmh = (obj.min + obj.max) / 2
    return kmh > 0 ? kmh / 3.6 : null
  }
  return null
}

export function estimarPasos(pasos: Paso[], deporte: Deporte): Estimacion {
  let seg = 0
  let m = 0
  let segIncompleto = false
  let mIncompleto = false
  for (const p of pasos) {
    if (p.tipo === 'repeticion') {
      const sub = estimarPasos(p.pasos ?? [], deporte)
      const n = Math.max(1, p.veces ?? 1)
      seg += sub.seg * n
      m += sub.m * n
      segIncompleto ||= sub.segIncompleto
      mIncompleto ||= sub.mIncompleto
      continue
    }
    const v = velocidadObjetivo(p.objetivo, deporte)
    const d = p.duracion
    if (!d || d.tipo === 'abierto') {
      segIncompleto = true
      mIncompleto = true
    } else if (d.tipo === 'tiempo') {
      seg += d.seg
      // Descansos parados no suman distancia
      if (v) m += d.seg * v
      else if (p.tipo !== 'descanso') mIncompleto = true
    } else {
      m += d.m
      if (v) seg += d.m / v
      else segIncompleto = true
    }
  }
  return { seg, m, segIncompleto, mIncompleto }
}

/** Duración planificada (s): la indicada explícitamente o la de los pasos, solo si se puede calcular entera. */
export function duracionPlan(s: Sesion): number | undefined {
  if (s.duracionPlanSeg) return s.duracionPlanSeg
  const e = estimarPasos(s.pasos, s.deporte)
  return e.seg > 0 && !e.segIncompleto ? Math.round(e.seg) : undefined
}

/** Distancia planificada (m): la indicada explícitamente o la de los pasos, solo si se puede calcular entera. */
export function distanciaPlan(s: Sesion): number | undefined {
  if (s.distanciaPlanM) return s.distanciaPlanM
  const e = estimarPasos(s.pasos, s.deporte)
  return e.m > 0 && !e.mIncompleto ? Math.round(e.m) : undefined
}

/** Duración real si está hecha (o la planificada si se marcó hecha sin datos). */
export function duracionHecha(s: Sesion): number {
  if (!s.realizado?.hecho) return 0
  return s.realizado.duracionSeg ?? duracionPlan(s) ?? 0
}

export function distanciaHecha(s: Sesion): number {
  if (!s.realizado?.hecho) return 0
  return s.realizado.distanciaM ?? distanciaPlan(s) ?? 0
}

/** Nivel de intensidad 1–5 de un paso, para dibujar el perfil. */
export function intensidadPaso(p: Paso, ref: { ritmoUmbral?: number; ftp?: number }): number {
  const o = p.objetivo
  if (o) {
    switch (o.tipo) {
      case 'zonaFC':
        return (o.desde + o.hasta) / 2
      case 'rpe':
        return Math.min(5, Math.max(1, o.valor / 2))
      case 'ritmo':
        if (ref.ritmoUmbral) {
          const ratio = ref.ritmoUmbral / ((o.min + o.max) / 2) // >1 más rápido que umbral
          return clamp(1 + (ratio - 0.75) * 12, 1, 5)
        }
        break
      case 'potencia':
        if (ref.ftp) {
          const ratio = (o.min + o.max) / 2 / ref.ftp
          return clamp(1 + (ratio - 0.5) * 7, 1, 5)
        }
        break
    }
  }
  const porTipo: Record<string, number> = {
    calentamiento: 2,
    activo: 3,
    intervalo: 4,
    recuperacion: 1.5,
    descanso: 1,
    enfriamiento: 1.5,
  }
  return porTipo[p.tipo] ?? 2
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

/** Aplana repeticiones para dibujar el perfil. */
export function aplanarPasos(pasos: Paso[]): Paso[] {
  const out: Paso[] = []
  for (const p of pasos) {
    if (p.tipo === 'repeticion') {
      const sub = aplanarPasos(p.pasos ?? [])
      for (let i = 0; i < Math.max(1, p.veces ?? 1); i++) out.push(...sub)
    } else out.push(p)
  }
  return out
}

export function nuevoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}
