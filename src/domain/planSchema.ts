import { z } from 'zod'
import { esFechaValida } from './dates'
import { parseRitmo } from './format'
import { nuevoId } from './plan'
import { convertirPlanSemanal, esPlanSemanal } from './planSemanal'
import type { Deporte, Duracion, Evento, NotaDia, Objetivo, Paso, Sesion, Suelto, TipoPaso } from './types'

/**
 * Formato JSON de importación del plan (pensado para escribirlo a mano o generarlo).
 * Ver public/plan-ejemplo.json.
 */

const fecha = z.string().refine(esFechaValida, 'Fecha no válida (usa AAAA-MM-DD)')

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

const ALIAS_DEPORTE: Record<string, Deporte> = {
  carrera: 'carrera',
  correr: 'carrera',
  running: 'carrera',
  run: 'carrera',
  natacion: 'natacion',
  nadar: 'natacion',
  swim: 'natacion',
  bici: 'bici',
  bicicleta: 'bici',
  ciclismo: 'bici',
  bike: 'bici',
  fuerza: 'fuerza',
  gimnasio: 'fuerza',
  gym: 'fuerza',
  strength: 'fuerza',
}

const deporte = z.string().transform((s, ctx) => {
  const d = ALIAS_DEPORTE[normalizar(s)]
  if (!d) {
    ctx.addIssue({ code: 'custom', message: `Deporte desconocido "${s}" (usa carrera, natación, bici o fuerza)` })
    return z.NEVER
  }
  return d
})

const ALIAS_TIPO: Record<string, TipoPaso> = {
  calentamiento: 'calentamiento',
  activo: 'activo',
  bloque: 'activo',
  intervalo: 'intervalo',
  serie: 'intervalo',
  recuperacion: 'recuperacion',
  descanso: 'descanso',
  enfriamiento: 'enfriamiento',
  vuelta_calma: 'enfriamiento',
  repeticion: 'repeticion',
  repetir: 'repeticion',
}

const tipoPaso = z.string().transform((s, ctx) => {
  const t = ALIAS_TIPO[normalizar(s).replace(/\s+/g, '_')]
  if (!t) {
    ctx.addIssue({ code: 'custom', message: `Tipo de paso desconocido "${s}"` })
    return z.NEVER
  }
  return t
})

const num = z.number().nonnegative()
const par = z.union([num, z.tuple([num, num])])

const duracionIn = z.union([
  z.literal('abierto'),
  z
    .object({ h: num.optional(), min: num.optional(), seg: num.optional(), km: num.optional(), m: num.optional() })
    .strict()
    .refine((d) => Object.keys(d).length > 0, 'Duración vacía'),
])

const ritmoTxt = z.string().refine((s) => parseRitmo(s) != null, 'Ritmo no válido (usa m:ss, por ejemplo "4:05")')

const objetivoIn = z
  .object({
    zonaFC: z.union([z.number().int().min(1).max(5), z.tuple([z.number().int().min(1).max(5), z.number().int().min(1).max(5)])]).optional(),
    fc: z.tuple([num, num]).optional(),
    ritmo: z.union([ritmoTxt, z.tuple([ritmoTxt, ritmoTxt])]).optional(),
    velocidad: par.optional(),
    potencia: par.optional(),
    rpe: z.number().min(1).max(10).optional(),
  })
  .strict()
  .refine((o) => Object.keys(o).length === 1, 'El objetivo debe tener exactamente un tipo (zonaFC, fc, ritmo, velocidad, potencia o rpe)')

export interface PasoIn {
  tipo: string
  duracion?: z.input<typeof duracionIn>
  objetivo?: z.input<typeof objetivoIn>
  veces?: number
  pasos?: PasoIn[]
  nota?: string
}

const pasoIn: z.ZodType<PasoIn> = z.lazy(() =>
  z
    .object({
      tipo: z.string(),
      duracion: duracionIn.optional(),
      objetivo: objetivoIn.optional(),
      veces: z.number().int().min(1).max(100).optional(),
      pasos: z.array(pasoIn).optional(),
      nota: z.string().optional(),
    })
    .strict(),
)

const sesionIn = z
  .object({
    /** Sin fecha, el entreno va a la bandeja «Por colocar» */
    fecha: fecha.optional(),
    deporte,
    titulo: z.string().min(1, 'Falta el título'),
    descripcion: z.string().optional(),
    notas: z.string().optional(),
    duracion: z.object({ h: num.optional(), min: num.optional(), seg: num.optional() }).strict().optional(),
    distancia: z.object({ km: num.optional(), m: num.optional() }).strict().optional(),
    pasos: z.array(pasoIn).optional(),
  })
  .strict()

const eventoIn = z
  .object({
    nombre: z.string().min(1),
    fecha,
    deporte: z.string().optional(),
    prioridad: z.enum(['A', 'B', 'C']).optional(),
    notas: z.string().optional(),
  })
  .strict()

const notaIn = z.object({ fecha, texto: z.string() }).strict()

export const planSchema = z
  .object({
    version: z.literal(1).optional(),
    sesiones: z.array(sesionIn).optional(),
    eventos: z.array(eventoIn).optional(),
    notasDia: z.array(notaIn).optional(),
  })
  .strict()

export interface PlanImportado {
  sesiones: Sesion[]
  /** Entrenos sin fecha: van a la bandeja «Por colocar» */
  sueltos: Suelto[]
  /** Cosas del archivo que no se importan o se interpretan de otra forma */
  avisos?: string[]
  eventos: Evento[]
  notas: NotaDia[]
}

function convDuracion(d: z.infer<typeof duracionIn> | undefined): Duracion | undefined {
  if (!d) return undefined
  if (d === 'abierto') return { tipo: 'abierto' }
  if (d.km != null || d.m != null) return { tipo: 'distancia', m: (d.km ?? 0) * 1000 + (d.m ?? 0) }
  return { tipo: 'tiempo', seg: Math.round((d.h ?? 0) * 3600 + (d.min ?? 0) * 60 + (d.seg ?? 0)) }
}

const rango = (v: number | [number, number]): [number, number] => (Array.isArray(v) ? [Math.min(...v), Math.max(...v)] : [v, v])

function convObjetivo(o: z.infer<typeof objetivoIn> | undefined): Objetivo | undefined {
  if (!o) return undefined
  if (o.zonaFC != null) {
    const [desde, hasta] = rango(o.zonaFC)
    return { tipo: 'zonaFC', desde, hasta }
  }
  if (o.fc) {
    const [min, max] = rango(o.fc)
    return { tipo: 'fc', min, max }
  }
  if (o.ritmo != null) {
    const vals = (Array.isArray(o.ritmo) ? o.ritmo : [o.ritmo, o.ritmo]).map((s) => parseRitmo(s)!)
    return { tipo: 'ritmo', min: Math.min(...vals), max: Math.max(...vals) }
  }
  if (o.velocidad != null) {
    const [min, max] = rango(o.velocidad)
    return { tipo: 'velocidad', min, max }
  }
  if (o.potencia != null) {
    const [min, max] = rango(o.potencia)
    return { tipo: 'potencia', min, max }
  }
  if (o.rpe != null) return { tipo: 'rpe', valor: o.rpe }
  return undefined
}

function convPaso(p: PasoIn, ruta: string, errores: string[]): Paso {
  const t = tipoPaso.safeParse(p.tipo)
  const tipo: TipoPaso = t.success ? t.data : 'activo'
  if (!t.success) errores.push(`${ruta}.tipo: ${t.error.issues[0].message}`)
  const paso: Paso = { id: nuevoId(), tipo }
  if (tipo === 'repeticion' || p.pasos) {
    paso.tipo = 'repeticion'
    paso.veces = p.veces ?? 1
    paso.pasos = (p.pasos ?? []).map((x, i) => convPaso(x, `${ruta}.pasos[${i}]`, errores))
    if (!paso.pasos.length) errores.push(`${ruta}: una repetición necesita "pasos"`)
  } else {
    paso.duracion = convDuracion(p.duracion as z.infer<typeof duracionIn>)
    paso.objetivo = convObjetivo(p.objetivo as z.infer<typeof objetivoIn>)
  }
  if (p.nota) paso.nota = p.nota
  return paso
}

/**
 * Acepta también una lista de entrenos (`[ {...}, {...} ]`), un solo entreno (`{ "titulo": … }`)
 * o la lista bajo "entrenos".
 */
function normalizarRaiz(json: unknown): unknown {
  if (Array.isArray(json)) return { sesiones: json }
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>
    if ('titulo' in o && 'deporte' in o) return { sesiones: [o] }
    if ('entrenos' in o && !('sesiones' in o)) {
      const { entrenos, ...resto } = o
      return { ...resto, sesiones: entrenos }
    }
  }
  return json
}

export type ResultadoParse = { ok: true; plan: PlanImportado } | { ok: false; errores: string[] }

export function parsearPlan(texto: string): ResultadoParse {
  let json: unknown
  try {
    json = JSON.parse(texto)
  } catch (e) {
    return { ok: false, errores: [`El archivo no es un JSON válido: ${(e as Error).message}`] }
  }
  if (esPlanSemanal(json)) return convertirPlanSemanal(json)
  const r = planSchema.safeParse(normalizarRaiz(json))
  if (!r.success) {
    return {
      ok: false,
      errores: r.error.issues.map((i) => `${i.path.length ? i.path.join('.') : 'raíz'}: ${i.message}`),
    }
  }
  const ahora = new Date().toISOString()
  const errores: string[] = []
  const todas = (r.data.sesiones ?? []).map((s, i) => {
    const dur = s.duracion ? Math.round((s.duracion.h ?? 0) * 3600 + (s.duracion.min ?? 0) * 60 + (s.duracion.seg ?? 0)) : undefined
    const dist = s.distancia ? (s.distancia.km ?? 0) * 1000 + (s.distancia.m ?? 0) : undefined
    const desc = [s.descripcion, s.notas].filter(Boolean).join('\n\n')
    return {
      id: nuevoId(),
      fecha: s.fecha ?? '',
      deporte: s.deporte,
      titulo: s.titulo.trim(),
      ...(desc ? { descripcion: desc } : {}),
      pasos: (s.pasos ?? []).map((p, j) => convPaso(p, `sesiones.${i}.pasos[${j}]`, errores)),
      ...(dur ? { duracionPlanSeg: dur } : {}),
      ...(dist ? { distanciaPlanM: dist } : {}),
      creado: ahora,
      actualizado: ahora,
    }
  })
  if (errores.length) return { ok: false, errores }
  const sesiones: Sesion[] = todas.filter((s) => s.fecha)
  // Cada suelto con un instante distinto, para que la bandeja respete el orden del archivo
  const t0 = Date.now()
  const sueltos: Suelto[] = todas
    .filter((s) => !s.fecha)
    .map(({ fecha: _f, ...resto }, i) => {
      const t = new Date(t0 + i).toISOString()
      return { ...resto, creado: t, actualizado: t }
    })
  const eventos: Evento[] = (r.data.eventos ?? []).map((e) => {
    const d = e.deporte ? ALIAS_DEPORTE[normalizar(e.deporte)] ?? 'otro' : undefined
    return {
      id: nuevoId(),
      nombre: e.nombre.trim(),
      fecha: e.fecha,
      prioridad: e.prioridad ?? 'B',
      ...(d ? { deporte: d } : {}),
      ...(e.notas ? { notas: e.notas } : {}),
    }
  })
  const notas: NotaDia[] = (r.data.notasDia ?? []).map((n) => ({ fecha: n.fecha, texto: n.texto }))
  return { ok: true, plan: { sesiones, sueltos, eventos, notas } }
}
