/** Utilidades de fecha en hora local con cadenas YYYY-MM-DD. */

const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function hoyISO(): string {
  return toISO(new Date())
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function addMonths(iso: string, n: number): string {
  const d = parseISO(iso)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return toISO(d)
}

/** Lunes de la semana de la fecha dada. */
export function inicioSemana(iso: string): string {
  const d = parseISO(iso)
  const dow = (d.getDay() + 6) % 7 // 0 = lunes
  return addDays(iso, -dow)
}

export function diasSemana(lunes: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(lunes, i))
}

export function inicioMes(iso: string): string {
  return iso.slice(0, 8) + '01'
}

/** Días de la cuadrícula mensual (semanas completas de lunes a domingo). */
export function diasCuadriculaMes(iso: string): string[] {
  const primero = inicioMes(iso)
  const d = parseISO(primero)
  const ultimo = toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12))
  const desde = inicioSemana(primero)
  const hasta = addDays(inicioSemana(ultimo), 6)
  const dias: string[] = []
  for (let x = desde; x <= hasta; x = addDays(x, 1)) dias.push(x)
  return dias
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((parseISO(hasta).getTime() - parseISO(desde).getTime()) / 86_400_000)
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-ES', opts)
const fmtDiaSemanaCorto = fmt({ weekday: 'short' })
const fmtDiaLargo = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const fmtDiaMes = fmt({ day: 'numeric', month: 'short' })
const fmtMesAnio = fmt({ month: 'long', year: 'numeric' })
const fmtFechaLarga = fmt({ day: 'numeric', month: 'long', year: 'numeric' })

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const diaSemanaCorto = (iso: string) => cap(fmtDiaSemanaCorto.format(parseISO(iso)).replace('.', ''))
export const diaLargo = (iso: string) => cap(fmtDiaLargo.format(parseISO(iso)))
export const diaMes = (iso: string) => fmtDiaMes.format(parseISO(iso)).replace('.', '')
export const mesAnio = (iso: string) => cap(fmtMesAnio.format(parseISO(iso)))
export const fechaLarga = (iso: string) => fmtFechaLarga.format(parseISO(iso))

export function rangoSemana(lunes: string): string {
  return `${diaMes(lunes)} – ${diaMes(addDays(lunes, 6))}`
}

export function esFechaValida(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  return toISO(parseISO(s)) === s
}

export function textoCuentaAtras(dias: number): string {
  if (dias === 0) return '¡Es hoy!'
  if (dias === 1) return 'Mañana'
  if (dias === -1) return 'Ayer'
  if (dias < 0) return `Hace ${-dias} días`
  return `Faltan ${dias} días`
}
