import type { PlanImportado } from './planSchema'
import type { Evento, NotaDia, Paso, Sesion, Suelto } from './types'

export type TipoCambio = 'nuevo' | 'modificado' | 'igual'

export interface Cambio<T> {
  tipo: TipoCambio
  /** Valor que quedará guardado */
  nuevo: T
  anterior?: T
  campos?: string[]
}

export interface CambiosPlan {
  sesiones: Cambio<Sesion>[]
  eventos: Cambio<Evento>[]
  notas: Cambio<NotaDia>[]
  sueltos: Cambio<Suelto>[]
}

const clave = (s: string) => s.trim().toLowerCase()

function sinIds(pasos: Paso[]): unknown {
  return pasos.map(({ id: _id, pasos: sub, ...resto }) => ({ ...resto, ...(sub ? { pasos: sinIds(sub) } : {}) }))
}

function camposDistintos<T extends object>(a: T, b: T, campos: (keyof T)[], norm: Partial<Record<keyof T, (v: unknown) => unknown>> = {}): string[] {
  return campos
    .filter((c) => {
      const f = norm[c] ?? ((v: unknown) => v)
      return JSON.stringify(f(a[c]) ?? null) !== JSON.stringify(f(b[c]) ?? null)
    })
    .map(String)
}

/**
 * Compara el plan importado con lo guardado.
 * - Sesión: misma fecha + deporte + título → se actualiza (manteniendo lo realizado). Si no, se añade.
 * - Evento: mismo nombre + fecha.
 * - Nota del día: misma fecha.
 * Nunca se borra nada.
 */
export function calcularCambios(
  plan: PlanImportado,
  actual: { sesiones: Sesion[]; eventos: Evento[]; notas: NotaDia[]; porColocar?: Suelto[] },
): CambiosPlan {
  const ahora = new Date().toISOString()
  const mapaS = new Map(actual.sesiones.map((s) => [`${s.fecha}|${s.deporte}|${clave(s.titulo)}`, s]))
  const sesiones: Cambio<Sesion>[] = plan.sesiones.map((s) => {
    const prev = mapaS.get(`${s.fecha}|${s.deporte}|${clave(s.titulo)}`)
    if (!prev) return { tipo: 'nuevo', nuevo: s }
    const campos = camposDistintos(prev, s, ['titulo', 'descripcion', 'pasos', 'duracionPlanSeg', 'distanciaPlanM'], {
      pasos: (v) => sinIds(v as Paso[]),
    })
    if (!campos.length) return { tipo: 'igual', nuevo: prev, anterior: prev }
    return {
      tipo: 'modificado',
      anterior: prev,
      campos,
      nuevo: { ...s, id: prev.id, creado: prev.creado, actualizado: ahora, realizado: prev.realizado },
    }
  })

  const mapaE = new Map(actual.eventos.map((e) => [`${e.fecha}|${clave(e.nombre)}`, e]))
  const eventos: Cambio<Evento>[] = plan.eventos.map((e) => {
    const prev = mapaE.get(`${e.fecha}|${clave(e.nombre)}`)
    if (!prev) return { tipo: 'nuevo', nuevo: e }
    const campos = camposDistintos(prev, e, ['nombre', 'deporte', 'prioridad', 'notas'])
    if (!campos.length) return { tipo: 'igual', nuevo: prev, anterior: prev }
    return { tipo: 'modificado', anterior: prev, campos, nuevo: { ...e, id: prev.id } }
  })

  const mapaN = new Map(actual.notas.map((n) => [n.fecha, n]))
  const notas: Cambio<NotaDia>[] = plan.notas.map((n) => {
    const prev = mapaN.get(n.fecha)
    if (!prev) return { tipo: 'nuevo', nuevo: n }
    if (prev.texto === n.texto) return { tipo: 'igual', nuevo: prev, anterior: prev }
    return { tipo: 'modificado', anterior: prev, campos: ['texto'], nuevo: n }
  })

  // Sueltos: mismo deporte + título en la bandeja → se actualiza; si no, se añade
  const mapaB = new Map((actual.porColocar ?? []).map((s) => [`${s.deporte}|${clave(s.titulo)}`, s]))
  const sueltos: Cambio<Suelto>[] = plan.sueltos.map((s) => {
    const prev = mapaB.get(`${s.deporte}|${clave(s.titulo)}`)
    if (!prev) return { tipo: 'nuevo', nuevo: s }
    const campos = camposDistintos(prev, s, ['titulo', 'descripcion', 'pasos', 'duracionPlanSeg', 'distanciaPlanM'], {
      pasos: (v) => sinIds(v as Paso[]),
    })
    if (!campos.length) return { tipo: 'igual', nuevo: prev, anterior: prev }
    return { tipo: 'modificado', anterior: prev, campos, nuevo: { ...s, id: prev.id, creado: prev.creado, actualizado: ahora } }
  })

  return { sesiones, eventos, notas, sueltos }
}

export function contarCambios(c: CambiosPlan) {
  const todos = [...c.sesiones, ...c.eventos, ...c.notas, ...c.sueltos]
  return {
    nuevos: todos.filter((x) => x.tipo === 'nuevo').length,
    modificados: todos.filter((x) => x.tipo === 'modificado').length,
    iguales: todos.filter((x) => x.tipo === 'igual').length,
  }
}
