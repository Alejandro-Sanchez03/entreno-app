import type { Deporte } from './types'

export function formatDuracion(seg: number | undefined): string {
  if (seg == null || !isFinite(seg)) return '–'
  const total = Math.round(seg / 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

/** Duración corta para pasos: "90 s", "15 min", "1 h 05 min", "2:30 min". */
export function formatDuracionPaso(seg: number): string {
  if (seg < 120 && seg % 60 !== 0) return `${seg} s`
  if (seg < 3600) {
    const m = Math.floor(seg / 60)
    const s = seg % 60
    return s ? `${m}:${String(s).padStart(2, '0')} min` : `${m} min`
  }
  return formatDuracion(seg)
}

export function formatHoras(seg: number): string {
  const h = seg / 3600
  return `${h.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: h > 0 && h < 10 ? 1 : 0 })} h`
}

export function formatDistancia(m: number | undefined, deporte?: Deporte): string {
  if (m == null || !isFinite(m) || m <= 0) return '–'
  if (deporte === 'natacion' || m < 1000) return `${Math.round(m).toLocaleString('es-ES')} m`
  const km = m / 1000
  return `${km.toLocaleString('es-ES', { maximumFractionDigits: km < 100 ? 2 : 0 })} km`
}

/** 245 -> "4:05" */
export function formatRitmo(seg: number): string {
  const s = Math.round(seg)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** "4:05" -> 245; "4" -> 240; acepta también "4'05". Devuelve null si no es válido. */
export function parseRitmo(txt: string): number | null {
  const t = txt.trim().replace(/['’]/g, ':').replace(/"$/, '')
  const m = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(t)
  if (!m) return null
  const s = m[2] ? Number(m[2]) : 0
  if (s >= 60) return null
  return Number(m[1]) * 60 + s
}

export function unidadRitmo(deporte: Deporte): string {
  return deporte === 'natacion' ? '/100 m' : '/km'
}
