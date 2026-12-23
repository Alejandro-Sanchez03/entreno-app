import { useLiveQuery } from 'dexie-react-hooks'
import { inicioSemana } from '../domain/dates'
import { ajustesPorDefecto } from '../domain/defaults'
import type { CambiosPlan } from '../domain/importDiff'
import type { MetricaDia } from '../domain/metricas'
import type { Ajustes, Evento, NotaDia, Plantilla, Sesion, Suelto } from '../domain/types'
import { db, type Copia, type DatosCompletos } from './db'

const MAX_COPIAS = 10

/* ---------- Lectura reactiva ---------- */

export function useSesionesRango(desde: string, hasta: string): Sesion[] | undefined {
  return useLiveQuery(() => db.sesiones.where('fecha').between(desde, hasta, true, true).toArray(), [desde, hasta])
}

/** Todas las sesiones (para la forma física y el análisis). */
export function useTodasSesiones(): Sesion[] | undefined {
  return useLiveQuery(() => db.sesiones.toArray(), [])
}

export function usePlantillas(): Plantilla[] | undefined {
  return useLiveQuery(() => db.plantillas.toArray(), [])
}

export function usePlantilla(id: string | undefined): Plantilla | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.plantillas.get(id)) ?? null) : null), [id])
}

export async function leerPlantilla(id: string): Promise<Plantilla | undefined> {
  return db.plantillas.get(id)
}

export async function guardarPlantilla(p: Plantilla): Promise<void> {
  await db.plantillas.put({ ...p, actualizado: new Date().toISOString() })
}

export async function borrarPlantilla(id: string): Promise<void> {
  await db.plantillas.delete(id)
}

/* ---------- Bandeja «Por colocar» ---------- */

export function usePorColocar(): Suelto[] | undefined {
  return useLiveQuery(async () => (await db.porColocar.toArray()).sort((a, b) => a.creado.localeCompare(b.creado)), [])
}

export async function guardarSuelto(s: Suelto): Promise<void> {
  await db.porColocar.put(s)
}

export async function borrarSuelto(id: string): Promise<void> {
  await db.porColocar.delete(id)
}

/** Pasa un entreno de la bandeja a un día (conserva el id, para poder deshacer). */
export async function colocarSuelto(id: string, fecha: string): Promise<void> {
  await db.transaction('rw', ['porColocar', 'sesiones'], async () => {
    const s = await db.porColocar.get(id)
    if (!s) return
    const { semana: _s, ...resto } = s
    await db.sesiones.put({ ...resto, fecha, actualizado: new Date().toISOString() })
    await db.porColocar.delete(id)
  })
}

/** Devuelve a la bandeja una sesión planificada que aún no está hecha. */
export async function devolverABandeja(id: string): Promise<void> {
  await db.transaction('rw', ['porColocar', 'sesiones'], async () => {
    const s = await db.sesiones.get(id)
    if (!s || s.realizado?.hecho || s.libre) return
    const { fecha, realizado: _r, libre: _l, ...resto } = s
    await db.porColocar.put({ ...resto, semana: inicioSemana(fecha), actualizado: new Date().toISOString() })
    await db.sesiones.delete(id)
  })
}

export async function moverSesion(id: string, fecha: string): Promise<void> {
  const s = await db.sesiones.get(id)
  if (s) await db.sesiones.put({ ...s, fecha, actualizado: new Date().toISOString() })
}

export function useSesion(id: string | undefined): Sesion | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.sesiones.get(id)) ?? null) : null), [id])
}

export function useEventos(): Evento[] | undefined {
  return useLiveQuery(() => db.eventos.orderBy('fecha').toArray(), [])
}

export function useNota(fecha: string): NotaDia | null | undefined {
  return useLiveQuery(async () => (await db.notas.get(fecha)) ?? null, [fecha])
}

export function useNotasRango(desde: string, hasta: string): NotaDia[] | undefined {
  return useLiveQuery(() => db.notas.where('fecha').between(desde, hasta, true, true).toArray(), [desde, hasta])
}

export function useAjustes(): Ajustes | undefined {
  return useLiveQuery(async () => {
    const a = await db.ajustes.get('ajustes')
    const def = ajustesPorDefecto()
    return a ? { ...def, ...a, zonas: { ...def.zonas, ...a.zonas } } : def
  }, [])
}

export function useMetricasRango(desde: string, hasta: string): MetricaDia[] | undefined {
  return useLiveQuery(() => db.metricas.where('fecha').between(desde, hasta, true, true).toArray(), [desde, hasta])
}

export function useMetrica(fecha: string): MetricaDia | null | undefined {
  return useLiveQuery(async () => (await db.metricas.get(fecha)) ?? null, [fecha])
}

export async function leerMetrica(fecha: string): Promise<MetricaDia | undefined> {
  return db.metricas.get(fecha)
}

export async function guardarMetrica(m: MetricaDia): Promise<void> {
  await db.metricas.put({ ...m, actualizado: new Date().toISOString() })
}

export async function borrarMetrica(fecha: string): Promise<void> {
  await db.metricas.delete(fecha)
}

export function useCopias(): Copia[] | undefined {
  return useLiveQuery(() => db.copias.orderBy('fecha').reverse().toArray(), [])
}

/* ---------- Escritura ---------- */

export async function guardarSesion(s: Sesion): Promise<void> {
  await db.sesiones.put({ ...s, actualizado: new Date().toISOString() })
}

export async function borrarSesion(id: string): Promise<void> {
  await db.sesiones.delete(id)
}

export async function guardarEvento(e: Evento): Promise<void> {
  await db.eventos.put(e)
}

export async function borrarEvento(id: string): Promise<void> {
  await db.eventos.delete(id)
}

export async function guardarNota(fecha: string, texto: string): Promise<void> {
  if (texto.trim()) await db.notas.put({ fecha, texto })
  else await db.notas.delete(fecha)
}

export async function guardarAjustes(a: Ajustes): Promise<void> {
  await db.ajustes.put(a)
}

/* ---------- Copias de seguridad ---------- */

export async function leerTodo(): Promise<DatosCompletos> {
  const [sesiones, eventos, notas, metricas, plantillas, porColocar, ajustes] = await Promise.all([
    db.sesiones.toArray(),
    db.eventos.toArray(),
    db.notas.toArray(),
    db.metricas.toArray(),
    db.plantillas.toArray(),
    db.porColocar.toArray(),
    db.ajustes.get('ajustes'),
  ])
  return { sesiones, eventos, notas, metricas, plantillas, porColocar, ...(ajustes ? { ajustes } : {}) }
}

/** Guarda una copia automática (se conservan las 10 últimas). */
export async function crearCopia(motivo: string): Promise<void> {
  const datos = await leerTodo()
  await db.copias.add({ fecha: new Date().toISOString(), motivo, datos })
  const ids = await db.copias.orderBy('fecha').primaryKeys()
  if (ids.length > MAX_COPIAS) await db.copias.bulkDelete(ids.slice(0, ids.length - MAX_COPIAS))
}

export async function aplicarCambiosPlan(c: CambiosPlan): Promise<void> {
  await crearCopia('Antes de importar un plan')
  await db.transaction('rw', ['sesiones', 'eventos', 'notas', 'porColocar'], async () => {
    await db.porColocar.bulkPut(c.sueltos.filter((x) => x.tipo !== 'igual').map((x) => x.nuevo))
    await db.porColocar.bulkDelete(c.quitarDeBandeja)
    await db.sesiones.bulkPut(c.sesiones.filter((x) => x.tipo !== 'igual').map((x) => x.nuevo))
    await db.eventos.bulkPut(c.eventos.filter((x) => x.tipo !== 'igual').map((x) => x.nuevo))
    await db.notas.bulkPut(c.notas.filter((x) => x.tipo !== 'igual').map((x) => x.nuevo))
  })
}

/** Sustituye todos los datos por los de una copia (guardando antes una copia del estado actual). */
export async function restaurarDatos(datos: DatosCompletos, motivo = 'Antes de restaurar una copia'): Promise<void> {
  await crearCopia(motivo)
  await db.transaction('rw', ['sesiones', 'eventos', 'notas', 'metricas', 'plantillas', 'porColocar', 'ajustes'], async () => {
    await Promise.all([db.sesiones.clear(), db.eventos.clear(), db.notas.clear(), db.metricas.clear(), db.plantillas.clear(), db.porColocar.clear(), db.ajustes.clear()])
    await db.sesiones.bulkPut(datos.sesiones)
    await db.eventos.bulkPut(datos.eventos)
    await db.notas.bulkPut(datos.notas)
    await db.metricas.bulkPut(datos.metricas ?? [])
    await db.plantillas.bulkPut(datos.plantillas ?? [])
    await db.porColocar.bulkPut(datos.porColocar ?? [])
    if (datos.ajustes) await db.ajustes.put(datos.ajustes)
  })
}

export async function borrarTodo(): Promise<void> {
  await restaurarDatos({ sesiones: [], eventos: [], notas: [], metricas: [], plantillas: [], porColocar: [] }, 'Antes de borrar todos los datos')
}

export async function borrarCopia(id: number): Promise<void> {
  await db.copias.delete(id)
}

export function validarCopia(json: unknown): DatosCompletos | null {
  if (!json || typeof json !== 'object') return null
  const o = json as Record<string, unknown>
  if (o.app !== 'entreno' || !Array.isArray(o.sesiones) || !Array.isArray(o.eventos) || !Array.isArray(o.notas)) return null
  return {
    sesiones: o.sesiones as Sesion[],
    eventos: o.eventos as Evento[],
    notas: o.notas as NotaDia[],
    metricas: Array.isArray(o.metricas) ? (o.metricas as MetricaDia[]) : [],
    plantillas: Array.isArray(o.plantillas) ? (o.plantillas as Plantilla[]) : [],
    porColocar: Array.isArray(o.porColocar) ? (o.porColocar as Suelto[]) : [],
    ...(o.ajustes ? { ajustes: o.ajustes as Ajustes } : {}),
  }
}

export function serializarCopia(d: DatosCompletos): string {
  return JSON.stringify({ app: 'entreno', formato: 1, exportado: new Date().toISOString(), ...d }, null, 2)
}
