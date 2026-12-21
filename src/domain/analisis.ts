import { cargaPlanificada, cargaRealizada } from './carga'
import { addDays } from './dates'
import { distanciaHecha, distanciaPlan, duracionHecha, duracionPlan } from './plan'
import type { Ajustes, Deporte, Sesion } from './types'

export interface Semana {
  lunes: string
  segPlan: number
  segHecho: number
  mPlan: number
  mHecho: number
  cargaPlan: number
  cargaHecha: number
  /** Carrera: ritmo medio (s/km) y FC media ponderada por tiempo */
  ritmoCarrera?: number
  fcCarrera?: number
}

export function semanas(sesiones: Sesion[], primerLunes: string, n: number, aj?: Ajustes): Semana[] {
  return Array.from({ length: n }, (_, i) => {
    const lunes = addDays(primerLunes, 7 * i)
    const domingo = addDays(lunes, 6)
    const w: Semana = { lunes, segPlan: 0, segHecho: 0, mPlan: 0, mHecho: 0, cargaPlan: 0, cargaHecha: 0 }
    let segRun = 0
    let mRun = 0
    let segFc = 0
    let fcPond = 0
    for (const s of sesiones) {
      if (s.fecha < lunes || s.fecha > domingo) continue
      if (!s.libre) {
        w.segPlan += duracionPlan(s) ?? 0
        w.mPlan += distanciaPlan(s) ?? 0
        w.cargaPlan += cargaPlanificada(s, aj) ?? 0
      }
      w.segHecho += duracionHecha(s)
      w.mHecho += distanciaHecha(s)
      w.cargaHecha += cargaRealizada(s, aj)?.valor ?? 0
      const r = s.realizado
      if (s.deporte === 'carrera' && r?.hecho && r.duracionSeg) {
        if (r.distanciaM) {
          segRun += r.duracionSeg
          mRun += r.distanciaM
        }
        if (r.fcMedia) {
          segFc += r.duracionSeg
          fcPond += r.fcMedia * r.duracionSeg
        }
      }
    }
    if (mRun > 0) w.ritmoCarrera = segRun / (mRun / 1000)
    if (segFc > 0) w.fcCarrera = fcPond / segFc
    return w
  })
}

export interface Marca {
  titulo: string
  valor: string
  detalle?: string
  sesion: Sesion
}

const NOMBRE_LARGA: Record<Deporte, string> = { carrera: 'Carrera más larga', bici: 'Salida en bici más larga', natacion: 'Nado más largo', fuerza: '' }

/** Mejores marcas a partir de los datos totales de cada sesión. */
export function mejoresMarcas(sesiones: Sesion[], fmt: { ritmo: (s: number) => string; dist: (m: number, d: Deporte) => string; dur: (s: number) => string }): Marca[] {
  const hechas = sesiones.filter((s) => s.realizado?.hecho)
  const out: Marca[] = []
  const carreras = hechas.filter((s) => s.deporte === 'carrera' && s.realizado!.distanciaM && s.realizado!.duracionSeg)
  for (const [m, nombre] of [
    [5000, '5 km'],
    [10000, '10 km'],
    [21097, 'Media maratón'],
    [42195, 'Maratón'],
  ] as const) {
    const validas = carreras.filter((s) => s.realizado!.distanciaM! >= m * 0.98)
    if (!validas.length) continue
    const ritmo = (s: Sesion) => s.realizado!.duracionSeg! / (s.realizado!.distanciaM! / 1000)
    const mejor = validas.reduce((a, b) => (ritmo(b) < ritmo(a) ? b : a))
    out.push({ titulo: `Mejor ritmo en ${nombre} o más`, valor: `${fmt.ritmo(ritmo(mejor))} /km`, detalle: `${fmt.dist(mejor.realizado!.distanciaM!, 'carrera')} en ${fmt.dur(mejor.realizado!.duracionSeg!)}`, sesion: mejor })
  }
  for (const d of ['carrera', 'bici', 'natacion'] as Deporte[]) {
    const con = hechas.filter((s) => s.deporte === d && s.realizado!.distanciaM)
    if (!con.length) continue
    const mejor = con.reduce((a, b) => (b.realizado!.distanciaM! > a.realizado!.distanciaM! ? b : a))
    const nombre = NOMBRE_LARGA[d]
    out.push({ titulo: nombre, valor: fmt.dist(mejor.realizado!.distanciaM!, d), sesion: mejor })
  }
  const conTiempo = hechas.filter((s) => s.realizado!.duracionSeg)
  if (conTiempo.length) {
    const mejor = conTiempo.reduce((a, b) => (b.realizado!.duracionSeg! > a.realizado!.duracionSeg! ? b : a))
    out.push({ titulo: 'Sesión más larga', valor: fmt.dur(mejor.realizado!.duracionSeg!), sesion: mejor })
  }
  return out
}
