import { addDays } from './dates'

/**
 * Métricas de un día. `fecha` es la mañana a la que se refieren:
 * el sueño es el de la noche anterior y los pasos son los de ayer.
 */
export interface MetricaDia {
  fecha: string
  suenoMin?: number
  /** 1 muy mala – 5 muy buena */
  calidadSueno?: number
  fcReposo?: number
  /** VFC (variabilidad de la FC) en ms */
  vfc?: number
  peso?: number
  pasos?: number
  /** 1 nada – 5 mucha */
  fatiga?: number
  agujetas?: number
  estres?: number
  /** 1 muy bajo – 5 muy alto */
  animo?: number
  notas?: string
  actualizado: string
}

export type CampoMetrica = Exclude<keyof MetricaDia, 'fecha' | 'notas' | 'actualizado'>

export const CAMPOS_OBJETIVOS: CampoMetrica[] = ['suenoMin', 'fcReposo', 'vfc', 'peso', 'pasos']
export const CAMPOS_SUBJETIVOS: CampoMetrica[] = ['calidadSueno', 'fatiga', 'agujetas', 'estres', 'animo']

export const INFO_METRICA: Record<CampoMetrica, { nombre: string; corto: string; unidad: string; icono: string; escala?: string[] }> = {
  suenoMin: { nombre: 'Sueño', corto: 'Sueño', unidad: '', icono: '😴' },
  calidadSueno: { nombre: 'Calidad del sueño', corto: 'Calidad', unidad: '/5', icono: '🛏️', escala: ['Muy mala', 'Mala', 'Normal', 'Buena', 'Muy buena'] },
  fcReposo: { nombre: 'FC en reposo', corto: 'Reposo', unidad: 'lpm', icono: '❤️' },
  vfc: { nombre: 'VFC', corto: 'VFC', unidad: 'ms', icono: '💓' },
  peso: { nombre: 'Peso', corto: 'Peso', unidad: 'kg', icono: '⚖️' },
  pasos: { nombre: 'Pasos (ayer)', corto: 'Pasos', unidad: '', icono: '👣' },
  fatiga: { nombre: 'Fatiga', corto: 'Fatiga', unidad: '/5', icono: '🥱', escala: ['Nada', 'Poca', 'Normal', 'Bastante', 'Mucha'] },
  agujetas: { nombre: 'Agujetas', corto: 'Agujetas', unidad: '/5', icono: '🦵', escala: ['Nada', 'Pocas', 'Normales', 'Bastantes', 'Muchas'] },
  estres: { nombre: 'Estrés', corto: 'Estrés', unidad: '/5', icono: '🧠', escala: ['Nada', 'Poco', 'Normal', 'Bastante', 'Mucho'] },
  animo: { nombre: 'Ánimo', corto: 'Ánimo', unidad: '/5', icono: '🙂', escala: ['Muy bajo', 'Bajo', 'Normal', 'Bueno', 'Muy bueno'] },
}

export function formatSueno(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return `${h} h ${String(m).padStart(2, '0')}`
}

export function formatMetrica(campo: CampoMetrica, v: number | undefined): string {
  if (v == null) return '–'
  if (campo === 'suenoMin') return formatSueno(v)
  if (campo === 'peso') return `${v.toLocaleString('es-ES', { maximumFractionDigits: 1 })} kg`
  if (campo === 'pasos') return Math.round(v).toLocaleString('es-ES')
  const info = INFO_METRICA[campo]
  if (info.escala) return info.escala[Math.round(v) - 1] ?? String(v)
  return `${Math.round(v)} ${info.unidad}`
}

/* ---------- Referencia de 7 días y estado ---------- */

export type Nivel = 'ok' | 'aviso' | 'mal'

/** Media de los 7 días anteriores (necesita al menos 3 valores). */
export function referencia(metricas: MetricaDia[], fecha: string, campo: CampoMetrica): number | null {
  const desde = addDays(fecha, -7)
  const vals = metricas.filter((m) => m.fecha >= desde && m.fecha < fecha).map((m) => m[campo]).filter((v): v is number => v != null)
  if (vals.length < 3) return null
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

export interface Evaluacion {
  campo: CampoMetrica
  valor: number
  ref: number | null
  nivel: Nivel | null
  motivo?: string
}

/** Evalúa un dato frente a valores absolutos y a tu referencia de 7 días. null = solo informativo. */
export function evaluar(campo: CampoMetrica, valor: number, ref: number | null): Evaluacion {
  const r = (nivel: Nivel | null, motivo?: string): Evaluacion => ({ campo, valor, ref, nivel, ...(motivo ? { motivo } : {}) })
  switch (campo) {
    case 'suenoMin':
      if (valor < 300) return r('mal', 'Menos de 5 h de sueño')
      if (valor < 360) return r('aviso', 'Menos de 6 h de sueño')
      if (ref != null && valor < ref - 60) return r('aviso', 'Más de 1 h por debajo de tu media')
      return r('ok')
    case 'fcReposo':
      if (ref == null) return r(null)
      if (valor >= ref + 7) return r('mal', `${Math.round(valor - ref)} lpm por encima de tu media`)
      if (valor >= ref + 4) return r('aviso', `${Math.round(valor - ref)} lpm por encima de tu media`)
      return r('ok')
    case 'vfc':
      if (ref == null) return r(null)
      if (valor <= ref * 0.8) return r('mal', `${Math.round((1 - valor / ref) * 100)} % por debajo de tu media`)
      if (valor <= ref * 0.9) return r('aviso', `${Math.round((1 - valor / ref) * 100)} % por debajo de tu media`)
      return r('ok')
    case 'calidadSueno':
      return valor <= 1 ? r('mal', 'Noche muy mala') : valor <= 2 ? r('aviso', 'Noche mala') : r('ok')
    case 'fatiga':
    case 'agujetas':
    case 'estres': {
      const nombre = INFO_METRICA[campo].nombre
      return valor >= 5 ? r('mal', `${nombre}: mucha`) : valor >= 4 ? r('aviso', `${nombre}: bastante`) : r('ok')
    }
    case 'animo':
      return valor <= 1 ? r('mal', 'Ánimo muy bajo') : valor <= 2 ? r('aviso', 'Ánimo bajo') : r('ok')
    default:
      return r(null)
  }
}

export interface EstadoDia {
  color: 'verde' | 'ambar' | 'rojo'
  titulo: string
  motivos: string[]
  evaluaciones: Evaluacion[]
}

/** Indicación orientativa del día a partir de todos los datos disponibles. */
export function estadoDia(metricas: MetricaDia[], fecha: string): EstadoDia | null {
  const hoy = metricas.find((m) => m.fecha === fecha)
  if (!hoy) return null
  const evaluaciones = ([...CAMPOS_OBJETIVOS, ...CAMPOS_SUBJETIVOS] as CampoMetrica[])
    .filter((c) => hoy[c] != null)
    .map((c) => evaluar(c, hoy[c]!, referencia(metricas, fecha, c)))
  if (!evaluaciones.length) return null
  const puntos = evaluaciones.reduce((a, e) => a + (e.nivel === 'mal' ? 2 : e.nivel === 'aviso' ? 1 : 0), 0)
  const conMotivo = evaluaciones.filter((e) => e.motivo)
  const motivos = [...conMotivo.filter((e) => e.nivel === 'mal'), ...conMotivo.filter((e) => e.nivel !== 'mal')].map((e) => e.motivo!)
  if (puntos >= 3) return { color: 'rojo', titulo: 'Señales de cansancio: valora ir suave', motivos, evaluaciones }
  if (puntos >= 1) return { color: 'ambar', titulo: 'Algo fuera de lo normal: atento', motivos, evaluaciones }
  return { color: 'verde', titulo: 'Todo en orden', motivos, evaluaciones }
}

/* ---------- Datos que llegan del Atajo de iPhone ---------- */

const ALIAS: Record<string, CampoMetrica | 'fecha' | 'sueno_h' | 'sueno_min' | 'sueno_seg'> = {
  fecha: 'fecha',
  sueno: 'suenoMin',
  sueño: 'suenoMin',
  sueno_h: 'sueno_h',
  sueno_min: 'sueno_min',
  sueno_seg: 'sueno_seg',
  calidad: 'calidadSueno',
  fcr: 'fcReposo',
  fc_reposo: 'fcReposo',
  fcreposo: 'fcReposo',
  vfc: 'vfc',
  hrv: 'vfc',
  peso: 'peso',
  pasos: 'pasos',
  fatiga: 'fatiga',
  agujetas: 'agujetas',
  estres: 'estres',
  estrés: 'estres',
  animo: 'animo',
  ánimo: 'animo',
}

/** "10.234" → 10234 · "7,5" → 7.5 · "52 lpm" → 52. Toma el primer número del texto. */
export function parseNumeroLocal(t: string): number | null {
  const m = /\d[\d.,\s\u00a0\u202f]*/.exec(t)
  if (!m) return null
  const s = m[0].replace(/[\s\u00a0\u202f]+$/, '').replace(/[\u00a0\u202f]/g, ' ')
  // separador de miles: 1.234 / 12 345 / 1,234,567
  if (/^\d{1,3}([., ]\d{3})+$/.test(s)) return Number(s.replace(/[., ]/g, ''))
  const n = Number(s.split(' ')[0].replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** "7 h 12 min" / "7h12" → 432 min; null si no tiene ese formato. */
function parseHorasMinutos(t: string): number | null {
  const m = /(\d+)\s*h(?:oras?)?\s*(?:(\d+)\s*(?:min|m)?)?/i.exec(t)
  return m ? Number(m[1]) * 60 + Number(m[2] ?? 0) : null
}

/** Sueño sin unidad: ≤ 24 → horas, > 1440 → segundos, el resto → minutos. */
function suenoAMinutos(v: number, unidad?: 'h' | 'min' | 'seg'): number {
  if (unidad === 'h' || (!unidad && v <= 24)) return v * 60
  if (unidad === 'seg' || (!unidad && v > 1440)) return v / 60
  return v
}

const RANGOS: Partial<Record<CampoMetrica, [number, number]>> = {
  suenoMin: [0, 1440],
  calidadSueno: [1, 5],
  fcReposo: [25, 130],
  vfc: [1, 300],
  peso: [25, 250],
  pasos: [0, 150000],
  fatiga: [1, 5],
  agujetas: [1, 5],
  estres: [1, 5],
  animo: [1, 5],
}

/* ---------- Tramos de sueño (el Atajo manda cada muestra; aquí se quitan solapes) ---------- */

const MESES: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12,
}

/** Fecha y hora en ISO 8601, "2026-12-21 01:23", "21 dic 2026, 1:23", "21/12/2026 1:23 p. m."… → milisegundos (hora local). */
export function parseFechaHora(s: string): number | null {
  const t = s.trim().replace(/[\u00a0\u202f]/g, ' ')
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{1,2}:\d{2}/.test(t)) {
    const ms = Date.parse(t.replace(' ', 'T'))
    return Number.isNaN(ms) ? null : ms
  }
  const m = /(\d{1,2})[\s/.-]+(?:de\s+)?([a-záéíóú]+\.?|\d{1,2})[\s/.-]+(?:de\s+)?(\d{2,4})\D+?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?/i.exec(t)
  if (!m) return null
  const mes = /^\d+$/.test(m[2]) ? Number(m[2]) : MESES[m[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.]/g, '').slice(0, 3)]
  if (!mes) return null
  let anio = Number(m[3])
  if (anio < 100) anio += 2000
  let h = Number(m[4])
  const ampm = m[7]?.toLowerCase().replace(/[.\s]/g, '')
  if (ampm === 'pm' && h < 12) h += 12
  if (ampm === 'am' && h === 12) h = 0
  return new Date(anio, mes - 1, Number(m[1]), h, Number(m[5]), Number(m[6] ?? 0)).getTime()
}

const NO_DORMIDO = /cama|bed|despiert|awake|vigilia/i
const EN_CAMA = /cama|bed/i

/** Une tramos solapados y devuelve los intervalos resultantes, ordenados. */
function unir(tramos: [number, number][]): [number, number][] {
  const orden = [...tramos].sort((a, b) => a[0] - b[0])
  const res: [number, number][] = []
  for (const [a, b] of orden) {
    const ult = res[res.length - 1]
    if (ult && a <= ult[1]) ult[1] = Math.max(ult[1], b)
    else res.push([a, b])
  }
  return res
}

const HUECO_MAX = 2 * 3_600_000
const NOCHE_MIN = 3 * 3_600_000

/**
 * Minutos de la última noche: agrupa los tramos separados por menos de 2 h y se queda
 * con el último grupo de al menos 3 h (las siestas y noches anteriores no cuentan).
 * Si no hay ninguno tan largo, usa el último grupo.
 */
function minutosUltimaNoche(tramos: [number, number][]): number {
  const intervalos = unir(tramos)
  const grupos: [number, number][][] = []
  for (const iv of intervalos) {
    const g = grupos[grupos.length - 1]
    if (g && iv[0] - g[g.length - 1][1] <= HUECO_MAX) g.push(iv)
    else grupos.push([iv])
  }
  if (!grupos.length) return 0
  const largo = (g: [number, number][]) => g[g.length - 1][1] - g[0][0]
  const noche = [...grupos].reverse().find((g) => largo(g) >= NOCHE_MIN) ?? grupos[grupos.length - 1]
  return Math.round(noche.reduce((s, [a, b]) => s + (b - a), 0) / 60000)
}

/**
 * Minutos dormidos a partir de líneas "inicio|fin|fase". Une los tramos que se solapan
 * (Salud puede tener la misma noche repetida), descarta "en cama" y "despierto" y
 * se queda con la última noche (sin siestas ni noches anteriores).
 * Si solo hay tramos "en cama", usa esos.
 */
export function suenoDeTramos(lineas: string[]): number | null {
  const dormido: [number, number][] = []
  const cama: [number, number][] = []
  for (const l of lineas) {
    const [a, b, fase = ''] = l.split('|').map((x) => x.trim())
    const ini = a ? parseFechaHora(a) : null
    const fin = b ? parseFechaHora(b) : null
    if (ini == null || fin == null || fin <= ini || fin - ini > 86_400_000) continue
    if (!NO_DORMIDO.test(fase)) dormido.push([ini, fin])
    else if (EN_CAMA.test(fase)) cama.push([ini, fin])
  }
  const min = dormido.length ? minutosUltimaNoche(dormido) : cama.length ? minutosUltimaNoche(cama) : 0
  return min > 0 ? min : null
}

export type DatosRecibidos = { ok: true; fecha?: string; valores: Partial<Record<CampoMetrica, number>>; ignorados: string[] } | { ok: false; error: string }

/**
 * Lee el texto que copia el Atajo. Acepta líneas "clave=valor" (o separadas por &),
 * "clave: valor" o un objeto JSON. Ignora claves vacías o desconocidas.
 */
export function parsearDatosAtajo(texto: string): DatosRecibidos {
  const t = texto.trim()
  if (!t) return { ok: false, error: 'No hay nada que leer.' }
  let pares: [string, string][] = []
  if (t.startsWith('{')) {
    try {
      pares = Object.entries(JSON.parse(t) as Record<string, unknown>).map(([k, v]) => [k, String(v ?? '')])
    } catch {
      return { ok: false, error: 'El texto parece JSON pero no es válido.' }
    }
  } else {
    pares = t
      .split(/[\n&;]+|(?=tramo\s*=)/)
      .map((l) => l.trim())
      .filter((l) => /[=:]/.test(l))
      .map((l) => {
        const i = l.search(/[=:]/)
        return [decodeURIComponent(l.slice(0, i).trim()), decodeURIComponent(l.slice(i + 1).trim())] as [string, string]
      })
  }
  const valores: Partial<Record<CampoMetrica, number>> = {}
  const ignorados: string[] = []
  let fecha: string | undefined
  const tramos = pares.filter(([k]) => k.toLowerCase() === 'tramo').map(([, v]) => v)
  if (tramos.length) {
    const min = suenoDeTramos(tramos)
    if (min != null && min <= 1440) valores.suenoMin = min
    else ignorados.push('Sueño: no se han podido leer los tramos')
  }
  for (const [kRaw, vRaw] of pares) {
    if (tramos.length && /^sue[nñ]o/i.test(kRaw)) continue
    const k = ALIAS[kRaw.toLowerCase().replace(/\s+/g, '_')]
    if (!k) continue
    if (k === 'fecha') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(vRaw)) fecha = vRaw
      continue
    }
    if (!vRaw) continue
    const esSueno = k === 'sueno_h' || k === 'sueno_min' || k === 'sueno_seg' || k === 'suenoMin'
    const hm = esSueno ? parseHorasMinutos(vRaw) : null
    const n = hm ?? parseNumeroLocal(vRaw)
    if (n == null) {
      ignorados.push(`${kRaw}: "${vRaw}" no es un número`)
      continue
    }
    let campo: CampoMetrica
    let valor = n
    if (esSueno) {
      campo = 'suenoMin'
      valor = hm != null ? hm : Math.round(suenoAMinutos(n, k === 'sueno_h' ? 'h' : k === 'sueno_min' ? 'min' : k === 'sueno_seg' ? 'seg' : undefined))
    } else campo = k
    if (campo !== 'peso') valor = Math.round(valor)
    else valor = Math.round(valor * 10) / 10
    const rango = RANGOS[campo]
    if (rango && (valor < rango[0] || valor > rango[1])) {
      ignorados.push(`${INFO_METRICA[campo].nombre}: ${vRaw} fuera de rango`)
      continue
    }
    if (campo === 'suenoMin' && valor === 0) continue
    valores[campo] = valor
  }
  if (!Object.keys(valores).length) return { ok: false, error: 'No se ha encontrado ningún dato reconocible (sueno, fcr, vfc, peso, pasos…).' }
  return { ok: true, ...(fecha ? { fecha } : {}), valores, ignorados }
}
