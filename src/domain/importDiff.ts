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
  /** Ids de la bandeja que el plan ya trae con día */
  quitarDeBandeja: string[]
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

const CAMPOS_PLAN = ['titulo', 'descripcion', 'pasos', 'duracionPlanSeg', 'distanciaPlanM'] as const
const normPasos = { pasos: (v: unknown) => sinIds(v as Paso[]) }

/** Actualiza una sesión guardada con el contenido del plan, conservando su día y lo que hayas registrado. */
function cambioSesion(prev: Sesion, s: Sesion | Suelto, ahora: string): Cambio<Sesion> {
  // Si el plan la trae hecha y tú aún no la habías registrado, manda el plan (día y datos reales)
  const traeHecha = 'fecha' in s && !!s.realizado?.hecho && !prev.realizado?.hecho
  const nuevo: Sesion = {
    ...prev,
    titulo: s.titulo,
    descripcion: s.descripcion,
    pasos: s.pasos,
    duracionPlanSeg: s.duracionPlanSeg,
    distanciaPlanM: s.distanciaPlanM,
    ...(s.ref ? { ref: s.ref } : {}),
    ...(traeHecha ? { fecha: (s as Sesion).fecha, realizado: (s as Sesion).realizado } : {}),
  }
  const campos = camposDistintos(prev, nuevo, [...CAMPOS_PLAN, 'fecha', 'realizado'], normPasos)
  if (!campos.length) return { tipo: 'igual', nuevo: prev, anterior: prev }
  return { tipo: 'modificado', anterior: prev, campos, nuevo: { ...nuevo, actualizado: ahora } }
}

/**
 * Compara el plan importado con lo guardado.
 * - Si la sesión trae identificador del plan (`ref`), se busca por él en el calendario y en «Por colocar»:
 *   así, al reimportar, lo que ya colocaste se actualiza en su día en vez de duplicarse.
 * - Si no, sesión: misma fecha + deporte + título; suelto: mismo deporte + título en la bandeja.
 * - Evento: mismo nombre + fecha (o un evento ya guardado ese mismo día, que se respeta).
 * - Nota del día: misma fecha.
 * Nunca se borra nada (salvo sacar de la bandeja un suelto que el plan ya trae con día).
 */
export function calcularCambios(
  plan: PlanImportado,
  actual: { sesiones: Sesion[]; eventos: Evento[]; notas: NotaDia[]; porColocar?: Suelto[] },
): CambiosPlan {
  const ahora = new Date().toISOString()
  const bandeja = actual.porColocar ?? []
  const mapaS = new Map(actual.sesiones.map((s) => [`${s.fecha}|${s.deporte}|${clave(s.titulo)}`, s]))
  const refS = new Map(actual.sesiones.filter((s) => s.ref && !s.libre).map((s) => [s.ref!, s]))
  const refB = new Map(bandeja.filter((s) => s.ref).map((s) => [s.ref!, s]))
  const mapaB = new Map(bandeja.map((s) => [`${s.deporte}|${clave(s.titulo)}`, s]))
  const quitarDeBandeja: string[] = []

  const sesiones: Cambio<Sesion>[] = plan.sesiones.map((s) => {
    const prev = (s.ref && refS.get(s.ref)) || mapaS.get(`${s.fecha}|${s.deporte}|${clave(s.titulo)}`)
    if (prev) return cambioSesion(prev, s, ahora)
    const enBandeja = s.ref ? refB.get(s.ref) : undefined
    if (enBandeja) quitarDeBandeja.push(enBandeja.id)
    return { tipo: 'nuevo', nuevo: s }
  })

  const sueltos: Cambio<Suelto>[] = []
  for (const s of plan.sueltos) {
    // Ya lo pusiste en un día: se actualiza ahí
    const colocada = s.ref ? refS.get(s.ref) : undefined
    if (colocada) {
      sesiones.push(cambioSesion(colocada, s, ahora))
      continue
    }
    const prev = (s.ref && refB.get(s.ref)) || mapaB.get(`${s.deporte}|${clave(s.titulo)}`)
    if (!prev) {
      sueltos.push({ tipo: 'nuevo', nuevo: s })
      continue
    }
    const nuevo: Suelto = { ...s, id: prev.id, creado: prev.creado, actualizado: ahora }
    const campos = camposDistintos(prev, nuevo, [...CAMPOS_PLAN, 'semana'], normPasos)
    sueltos.push(campos.length ? { tipo: 'modificado', anterior: prev, campos, nuevo } : { tipo: 'igual', nuevo: prev, anterior: prev })
  }

  const mapaE = new Map(actual.eventos.map((e) => [`${e.fecha}|${clave(e.nombre)}`, e]))
  const eventos: Cambio<Evento>[] = plan.eventos.map((e) => {
    const prev = mapaE.get(`${e.fecha}|${clave(e.nombre)}`)
    if (!prev) {
      // Ya tienes un evento ese día (quizá con otro nombre): se respeta el tuyo
      const mismoDia = actual.eventos.find((x) => x.fecha === e.fecha)
      return mismoDia ? { tipo: 'igual', nuevo: mismoDia, anterior: mismoDia } : { tipo: 'nuevo', nuevo: e }
    }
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

  return { sesiones, eventos, notas, sueltos, quitarDeBandeja }
}

export function contarCambios(c: CambiosPlan) {
  const todos = [...c.sesiones, ...c.eventos, ...c.notas, ...c.sueltos]
  return {
    nuevos: todos.filter((x) => x.tipo === 'nuevo').length,
    modificados: todos.filter((x) => x.tipo === 'modificado').length,
    iguales: todos.filter((x) => x.tipo === 'igual').length,
  }
}
