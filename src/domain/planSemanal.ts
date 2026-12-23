import { diaMes, esFechaValida, inicioSemana } from './dates'
import { formatRitmo } from './format'
import { nuevoId } from './plan'
import type { PlanImportado } from './planSchema'
import type { Deporte, Duracion, Evento, Objetivo, Paso, Realizado, Sesion, Suelto, TipoPaso } from './types'

/**
 * Plan por semanas (formato con "weeks" → "sessions").
 * - Sesión con `fixed_date` → va a ese día.
 * - Sesión sin fecha (`fixed_date: null`) → bandeja «Por colocar» de su semana.
 * - `status: "completed"` → se importa hecha en `actual.date`. `skipped` no se importa.
 * - `goal_event` → evento prioridad A.
 */

type J = Record<string, unknown>
const obj = (v: unknown): J | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as J) : null)
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)
const txt = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const fecha = (v: unknown): string | undefined => (typeof v === 'string' && esFechaValida(v) ? v : undefined)

export function esPlanSemanal(json: unknown): boolean {
  const o = obj(json)
  return !!o && Array.isArray(o.weeks) && arr(o.weeks).some((w) => Array.isArray(obj(w)?.sessions))
}

const DEPORTE_TIPO: Record<string, Deporte> = {
  easy: 'carrera',
  quality: 'carrera',
  long: 'carrera',
  test: 'carrera',
  race: 'carrera',
  run: 'carrera',
  running: 'carrera',
  swim: 'natacion',
  swimming: 'natacion',
  bike: 'bici',
  cycling: 'bici',
  ride: 'bici',
  strength: 'fuerza',
  gym: 'fuerza',
}

const TIPO_PASO: Record<string, TipoPaso> = {
  warmup: 'calentamiento',
  cooldown: 'enfriamiento',
  steady: 'activo',
  active: 'activo',
  work: 'intervalo',
  interval: 'intervalo',
  stride: 'intervalo',
  recovery: 'recuperacion',
  rest: 'descanso',
}

const NOMBRE_VARIANTE: Record<string, string> = { home: 'en casa', gym: 'gimnasio' }

function duracion(s: J): Duracion | undefined {
  const seg = num(s.duration_s)
  if (seg) return { tipo: 'tiempo', seg }
  const m = num(s.distance_m)
  if (m) return { tipo: 'distancia', m }
  return undefined
}

function objetivo(t: J | null): Objetivo | undefined {
  if (!t) return undefined
  const min = num(t.min)
  const max = num(t.max)
  const kind = String(t.kind ?? '')
  if (kind === 'hr' && min != null && max != null) return { tipo: 'fc', min, max }
  if (kind === 'pace' && min != null && max != null) return { tipo: 'ritmo', min: Math.min(min, max), max: Math.max(min, max) }
  if (kind === 'power' && min != null && max != null) return { tipo: 'potencia', min, max }
  if (kind === 'rpe' && num(t.value) != null) return { tipo: 'rpe', valor: num(t.value)! }
  return undefined
}

function notaPaso(s: J): string | undefined {
  const partes = [txt(s.note), txt(s.drill) && (s.drill === 'técnica' ? 'Ejercicio de técnica' : `Técnica: ${s.drill}`), txt(s.equipment) && `Con ${s.equipment}`]
  const n = partes.filter(Boolean).join(' · ')
  return n || undefined
}

function pasos(lista: unknown, avisos: Set<string>): Paso[] {
  const out: Paso[] = []
  for (const x of arr(lista)) {
    const s = obj(x)
    if (!s) continue
    const tipo = String(s.type ?? '')
    if (tipo === 'repeat') {
      out.push({ id: nuevoId(), tipo: 'repeticion', veces: Math.max(1, num(s.count) ?? 1), pasos: pasos(s.steps, avisos) })
      continue
    }
    const t = TIPO_PASO[tipo]
    if (!t) avisos.add(`Tipo de paso desconocido "${tipo}": se importa como bloque normal`)
    const p: Paso = { id: nuevoId(), tipo: t ?? 'activo' }
    const d = duracion(s)
    if (d) p.duracion = d
    const o = objetivo(obj(s.target))
    if (o) p.objetivo = o
    const n = notaPaso(s)
    if (n) p.nota = n
    const descanso = num(s.rest_s)
    const grupo: Paso[] = [p]
    if (descanso) grupo.push({ id: nuevoId(), tipo: 'descanso', duracion: { tipo: 'tiempo', seg: descanso } })
    const veces = num(s.count)
    if (veces && veces > 1) out.push({ id: nuevoId(), tipo: 'repeticion', veces, pasos: grupo })
    else out.push(...grupo)
  }
  return out
}

const ritmoTxt = (a: number, b: number, unidad: string) => `${formatRitmo(Math.min(a, b))}–${formatRitmo(Math.max(a, b))}${unidad}`

const REGISTROS: Record<string, string> = { avg_pace_sec_per_km: 'ritmo medio', avg_hr: 'FC media', max_hr: 'FC máxima', distance_m: 'distancia', duration_s: 'tiempo' }

function ejercicio(e: J): string {
  const reps = e.reps != null ? `×${e.reps}` : num(e.duration_s) ? `×${e.duration_s} s` : ''
  const series = num(e.sets) ? `${e.sets}${reps}` : reps.replace('×', '')
  const extra = [e.per_side ? 'por lado' : '', num(e.load_max_kg) ? `máx. ${e.load_max_kg} kg` : '', txt(e.note) ?? ''].filter(Boolean).join(', ')
  return `• ${txt(e.name) ?? 'Ejercicio'}${series ? `: ${series}` : ''}${extra ? ` (${extra})` : ''}`
}

function descripcion(s: J, semana: { n?: number; fase?: string; nota?: string }): string {
  const bloques: string[] = []
  const cab = [semana.n != null ? `Semana ${semana.n}` : '', semana.fase ?? ''].filter(Boolean).join(' · ')
  if (cab) bloques.push(semana.nota ? `${cab}. ${semana.nota}` : cab)
  if (txt(s.notes)) bloques.push(txt(s.notes)!)
  if (txt(s.venue_hint)) bloques.push(`Dónde: ${s.venue_hint}`)
  const gate = txt(s.gate)
  const alt = num(s.fallback_duration_min)
  if (gate) bloques.push(`Condición: ${gate}${alt && !gate.includes(String(alt)) ? ` (si no, ${alt}')` : ''}`)
  const fin = obj(s.optional_finish)
  if (fin) {
    const t = obj(fin.target)
    const mins = num(fin.duration_s) ? `${Math.round(num(fin.duration_s)! / 60)}'` : ''
    const r = t && num(t.min) != null && num(t.max) != null ? ` a ${ritmoTxt(num(t.min)!, num(t.max)!, '/km')}` : ''
    bloques.push(`Final opcional: ${mins}${r}`)
  }
  const pbg = obj(s.pace_by_goal)
  if (pbg) {
    const l = Object.entries(pbg)
      .filter(([, v]) => Array.isArray(v) && v.length === 2)
      .map(([k, v]) => `${k.replace(/:00$/, '')} → ${ritmoTxt((v as number[])[0], (v as number[])[1], '/km')}`)
    if (l.length) bloques.push(`Ritmo según objetivo: ${l.join(' · ')}`)
  }
  const reg = arr(s.records_required).map((r) => REGISTROS[String(r)] ?? String(r))
  if (reg.length) bloques.push(`Anota: ${reg.join(', ')}`)
  const add = obj(s.add_on)
  if (add) {
    const ej = arr(add.exercises).map(String).join(' · ')
    const nota = txt(add.note) && !/^\d+$/.test(String(add.note)) ? ` ${add.note}.` : ''
    bloques.push(`${txt(add.name) ?? 'Complemento'}${num(add.duration_min) ? ` (${add.duration_min}')` : ''}: ${ej}.${txt(add.location) ? ` ${add.location}.` : ''}${nota}`)
  }
  const variantes = obj(s.variants)
  if (variantes) {
    if (txt(s.variant_note)) bloques.push(txt(s.variant_note)!)
    const def = String(s.default_variant ?? '')
    const orden = Object.keys(variantes).sort((a, b) => (a === def ? -1 : b === def ? 1 : 0))
    for (const k of orden) {
      const v = obj(variantes[k])
      if (!v) continue
      const titulo = `Variante ${NOMBRE_VARIANTE[k] ?? k}${k === def && orden.length > 1 ? ' (por defecto)' : ''}${num(v.planned_duration_min) ? ` · ${v.planned_duration_min}'` : ''}`
      const lineas = arr(v.exercises).map((e) => ejercicio(obj(e) ?? {}))
      const equipo = arr(v.equipment).map(String).join(', ')
      bloques.push([`${titulo}:`, ...lineas, equipo ? `Material: ${equipo}` : ''].filter(Boolean).join('\n'))
    }
  }
  return bloques.join('\n\n')
}

export function convertirPlanSemanal(json: unknown): { ok: true; plan: PlanImportado } | { ok: false; errores: string[] } {
  const raiz = obj(json)!
  const plan = obj(raiz.plan) ?? {}
  const deporteDefecto = DEPORTE_TIPO[String(plan.sport ?? '')] ?? 'carrera'
  const ahora = Date.now()
  let orden = 0
  const marca = () => new Date(ahora + orden++).toISOString()
  const avisos = new Set<string>()
  const errores: string[] = []
  const sesiones: Sesion[] = []
  const sueltos: Suelto[] = []
  let omitidas = 0

  arr(raiz.weeks).forEach((wx, wi) => {
    const w = obj(wx)
    if (!w) return
    const inicio = fecha(w.start)
    const semana = { n: num(w.week), fase: txt(w.phase), nota: txt(w.note) }
    arr(w.sessions).forEach((sx, si) => {
      const s = obj(sx)
      const ruta = `weeks[${wi}].sessions[${si}]`
      if (!s) return
      const titulo = txt(s.title)
      if (!titulo) return void errores.push(`${ruta}: falta "title"`)
      const estado = String(s.status ?? 'planned')
      if (estado === 'skipped') return void omitidas++
      const deporte = DEPORTE_TIPO[String(s.type ?? '')] ?? deporteDefecto
      if (!DEPORTE_TIPO[String(s.type ?? '')]) avisos.add(`Tipo de sesión desconocido "${String(s.type)}": se importa como ${deporteDefecto}`)
      const slot = txt(s.slot)
      const tituloFinal = `${deporte === 'natacion' && slot ? `Natación ${slot}: ` : ''}${titulo}${s.optional === true ? ' (opcional)' : ''}`
      const variante = obj(obj(s.variants)?.[String(s.default_variant ?? '')])
      const min = num(variante?.planned_duration_min) ?? num(s.planned_duration_min)
      const dist = num(s.planned_distance_m) ?? (num(s.estimated_distance_km) ? num(s.estimated_distance_km)! * 1000 : undefined)
      const desc = descripcion(s, semana)
      const t = marca()
      const base = {
        deporte,
        titulo: tituloFinal,
        ...(desc ? { descripcion: desc } : {}),
        pasos: pasos(s.steps, avisos),
        ...(min ? { duracionPlanSeg: Math.round(min * 60) } : {}),
        ...(dist ? { distanciaPlanM: Math.round(dist) } : {}),
        ...(txt(s.id) ? { ref: txt(s.id) } : {}),
        creado: t,
        actualizado: t,
      }
      const act = obj(s.actual)
      const dia = (estado === 'completed' ? fecha(act?.date) : undefined) ?? fecha(s.fixed_date)
      if (estado === 'completed') {
        const fcMax = num(act?.max_hr)
        const realizado: Realizado = {
          hecho: true,
          ...(num(act?.duration_s) ? { duracionSeg: Math.round(num(act?.duration_s)!) } : {}),
          ...(num(act?.distance_m) ? { distanciaM: Math.round(num(act?.distance_m)!) } : {}),
          ...(num(act?.avg_hr) ? { fcMedia: Math.round(num(act?.avg_hr)!) } : {}),
          ...(fcMax ? { notas: `FC máxima ${Math.round(fcMax)} ppm` } : {}),
          registrado: t,
        }
        const d = dia ?? inicio
        if (!d) return void errores.push(`${ruta}: sesión hecha sin fecha`)
        sesiones.push({ ...base, id: nuevoId(), fecha: d, realizado })
      } else if (dia) {
        sesiones.push({ ...base, id: nuevoId(), fecha: dia })
      } else {
        sueltos.push({ ...base, id: nuevoId(), ...(inicio ? { semana: inicioSemana(inicio) } : {}) })
      }
    })
  })
  if (errores.length) return { ok: false, errores }

  const eventos: Evento[] = []
  const meta = obj(plan.goal_event)
  const fMeta = fecha(meta?.date)
  if (meta && fMeta && txt(meta.name)) {
    const opciones = arr(meta.target_time_options).map(String)
    const notas = [
      txt(meta.start_time) && `Salida ${meta.start_time}.`,
      txt(meta.default_target) && `Objetivo ${meta.default_target}${opciones.length ? ` (opciones: ${opciones.join(', ')})` : ''}.`,
      fecha(meta.decision_date) && `Se decide el ${diaMes(String(meta.decision_date))}${txt(meta.decision_source) ? `: ${meta.decision_source}` : ''}.`,
    ]
      .filter(Boolean)
      .join(' ')
    eventos.push({ id: nuevoId(), nombre: txt(meta.name)!, fecha: fMeta, deporte: deporteDefecto, prioridad: 'A', ...(notas ? { notas } : {}) })
  }

  const lista = [...avisos]
  if (omitidas) lista.push(`${omitidas} sesiones marcadas como "skipped" no se importan`)
  return { ok: true, plan: { sesiones, sueltos, eventos, notas: [], ...(lista.length ? { avisos: lista } : {}) } }
}
