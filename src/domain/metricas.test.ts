import { describe, expect, it } from 'vitest'
import { estadoDia, evaluar, parseFechaHora, parseNumeroLocal, parsearDatosAtajo, referencia, suenoDeTramos, type MetricaDia } from './metricas'

const m = (fecha: string, x: Partial<MetricaDia>): MetricaDia => ({ fecha, actualizado: '', ...x })

describe('números con formato local', () => {
  it('miles, decimales y unidades', () => {
    expect(parseNumeroLocal('10.234')).toBe(10234)
    expect(parseNumeroLocal('10 234')).toBe(10234)
    expect(parseNumeroLocal('72,5')).toBe(72.5)
    expect(parseNumeroLocal('52 lpm')).toBe(52)
    expect(parseNumeroLocal('48.3 ms')).toBe(48.3)
    expect(parseNumeroLocal('nada')).toBeNull()
  })
})

describe('datos del Atajo', () => {
  it('lee líneas clave=valor e infiere la unidad del sueño', () => {
    const r = parsearDatosAtajo('entreno\nsueno=7,2\nfcr=52 lpm\nvfc=48,6\npeso=72,5\npasos=10.234\nfatiga=')
    expect(r).toEqual({ ok: true, valores: { suenoMin: 432, fcReposo: 52, vfc: 49, peso: 72.5, pasos: 10234 }, ignorados: [] })
  })
  it('sueño en segundos, minutos o "h min"', () => {
    const v = (t: string) => (parsearDatosAtajo(t) as { valores: { suenoMin?: number } }).valores.suenoMin
    expect(v('sueno=25920')).toBe(432)
    expect(v('sueno=432')).toBe(432)
    expect(v('sueno=7 h 12 min')).toBe(432)
    expect(v('sueno_min=45')).toBe(45)
  })
  it('acepta JSON, & y fecha; descarta fuera de rango', () => {
    const r = parsearDatosAtajo('{"fecha":"2026-12-21","fcr":"300","hrv":"60"}')
    expect(r.ok && r.fecha).toBe('2026-12-21')
    expect(r.ok && r.valores).toEqual({ vfc: 60 })
    expect(r.ok && r.ignorados.length).toBe(1)
    expect(parsearDatosAtajo('fcr=50&pasos=8000').ok).toBe(true)
  })
  it('error si no hay nada reconocible', () => {
    expect(parsearDatosAtajo('hola').ok).toBe(false)
  })
})

describe('evaluación del día', () => {
  const previos = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'].map((f) => m(f, { fcReposo: 50, vfc: 60, suenoMin: 450 }))
  it('referencia de 7 días con mínimo 3 valores', () => {
    expect(referencia(previos, '2026-12-18', 'fcReposo')).toBe(50)
    expect(referencia(previos.slice(0, 2), '2026-12-18', 'fcReposo')).toBeNull()
    expect(referencia(previos, '2026-12-30', 'fcReposo')).toBeNull()
  })
  it('evalúa FC, VFC y sueño', () => {
    expect(evaluar('fcReposo', 55, 50).nivel).toBe('aviso')
    expect(evaluar('fcReposo', 58, 50).nivel).toBe('mal')
    expect(evaluar('fcReposo', 58, null).nivel).toBeNull()
    expect(evaluar('vfc', 47, 60).nivel).toBe('mal')
    expect(evaluar('suenoMin', 290, null).nivel).toBe('mal')
    expect(evaluar('suenoMin', 380, 450).nivel).toBe('aviso')
    expect(evaluar('peso', 70, 72).nivel).toBeNull()
  })
  it('indicación global', () => {
    expect(estadoDia([...previos, m('2026-12-18', { fcReposo: 51, vfc: 61, suenoMin: 460 })], '2026-12-18')!.color).toBe('verde')
    expect(estadoDia([...previos, m('2026-12-18', { fcReposo: 55, suenoMin: 460 })], '2026-12-18')!.color).toBe('ambar')
    const rojo = estadoDia([...previos, m('2026-12-18', { fcReposo: 58, vfc: 50, fatiga: 4 })], '2026-12-18')!
    expect(rojo.color).toBe('rojo')
    expect(rojo.motivos[0]).toMatch(/lpm por encima/)
    expect(estadoDia(previos, '2026-12-18')).toBeNull()
  })
})

describe('tramos de sueño', () => {
  it('lee fechas en ISO y en formato español', () => {
    const ref = new Date(2026, 11, 21, 1, 23).getTime()
    expect(parseFechaHora('2026-12-21 01:23')).toBe(ref)
    expect(parseFechaHora('21 dic 2026, 1:23')).toBe(ref)
    expect(parseFechaHora('21 de diciembre de 2026, 1:23')).toBe(ref)
    expect(parseFechaHora('21/12/2026 1:23:00')).toBe(ref)
    expect(parseFechaHora('21/12/26, 1:23 a. m.')).toBe(ref)
    expect(parseFechaHora('20 Dec 2026 at 11:05 PM')).toBe(new Date(2026, 11, 20, 23, 5).getTime())
    expect(parseFechaHora('ayer')).toBeNull()
  })
  it('une tramos repetidos y descarta en cama y despierto', () => {
    const noche = [
      '21 dic 2026, 0:30|21 dic 2026, 0:30|Core',
      '21 dic 2026, 0:30|21 dic 2026, 3:00|Esencial',
      '21 dic 2026, 3:00|21 dic 2026, 3:10|Despierto',
      '21 dic 2026, 3:10|21 dic 2026, 8:00|REM',
      '20 dic 2026, 23:50|21 dic 2026, 8:15|In Bed',
    ]
    // la misma noche, tres veces
    expect(suenoDeTramos([...noche, ...noche, ...noche])).toBe(150 + 290)
  })
  it('si solo hay "en cama", usa ese tiempo', () => {
    expect(suenoDeTramos(['2026-12-21T00:00:00+01:00|2026-12-21T07:30:00+01:00|En cama'])).toBe(450)
  })
  it('en el texto del Atajo, los tramos mandan sobre "sueno"', () => {
    const r = parsearDatosAtajo('entreno\nsueno=105038\ntramo=21 dic 2026, 0:00|21 dic 2026, 8:08|Core\ntramo=21 dic 2026, 0:00|21 dic 2026, 8:08|Core\nfcr=50')
    expect(r).toEqual({ ok: true, valores: { suenoMin: 488, fcReposo: 50 }, ignorados: [] })
    // separados por espacios en lugar de saltos de línea
    const r2 = parsearDatosAtajo('tramo=21 dic 2026, 0:00|21 dic 2026, 1:00|Core tramo=21 dic 2026, 0:30|21 dic 2026, 2:00|REM')
    expect(r2.ok && r2.valores.suenoMin).toBe(120)
  })
  it('con dos noches y una siesta, cuenta solo la última noche (salida real del Atajo)', () => {
    const texto = `entreno
tramo=20 dic 2026, 0:01|20 dic 2026, 6:03|In Bed
tramo=20 dic 2026, 0:01|20 dic 2026, 0:04|Core
tramo=20 dic 2026, 0:04|20 dic 2026, 0:30|Deep
tramo=20 dic 2026, 0:30|20 dic 2026, 0:54|Core
tramo=20 dic 2026, 0:54|20 dic 2026, 0:56|Awake
tramo=20 dic 2026, 0:56|20 dic 2026, 1:09|Core
tramo=20 dic 2026, 1:09|20 dic 2026, 1:13|Awake
tramo=20 dic 2026, 1:13|20 dic 2026, 1:56|Core
tramo=20 dic 2026, 1:56|20 dic 2026, 2:35|Deep
tramo=20 dic 2026, 2:35|20 dic 2026, 3:24|Core
tramo=20 dic 2026, 3:24|20 dic 2026, 3:25|Awake
tramo=20 dic 2026, 3:25|20 dic 2026, 3:28|Core
tramo=20 dic 2026, 3:28|20 dic 2026, 3:50|REM
tramo=20 dic 2026, 3:50|20 dic 2026, 4:18|Core
tramo=20 dic 2026, 4:18|20 dic 2026, 4:19|Awake
tramo=20 dic 2026, 4:19|20 dic 2026, 4:54|Core
tramo=20 dic 2026, 4:54|20 dic 2026, 4:58|Awake
tramo=20 dic 2026, 4:58|20 dic 2026, 5:04|Core
tramo=20 dic 2026, 5:04|20 dic 2026, 5:16|REM
tramo=20 dic 2026, 5:16|20 dic 2026, 6:03|Core
tramo=20 dic 2026, 16:44|20 dic 2026, 17:04|In Bed
tramo=20 dic 2026, 16:44|20 dic 2026, 17:04|Asleep
tramo=21 dic 2026, 1:07|21 dic 2026, 9:21|In Bed
tramo=21 dic 2026, 1:07|21 dic 2026, 1:24|Core
tramo=21 dic 2026, 1:24|21 dic 2026, 2:23|Deep
tramo=21 dic 2026, 2:23|21 dic 2026, 3:12|Core
tramo=21 dic 2026, 3:12|21 dic 2026, 3:36|Deep
tramo=21 dic 2026, 3:36|21 dic 2026, 4:07|Core
tramo=21 dic 2026, 4:07|21 dic 2026, 4:20|REM
tramo=21 dic 2026, 4:20|21 dic 2026, 4:37|Core
tramo=21 dic 2026, 4:37|21 dic 2026, 4:51|REM
tramo=21 dic 2026, 4:51|21 dic 2026, 5:11|Core
tramo=21 dic 2026, 5:11|21 dic 2026, 5:28|Deep
tramo=21 dic 2026, 5:28|21 dic 2026, 6:12|Core
tramo=21 dic 2026, 6:12|21 dic 2026, 6:47|REM
tramo=21 dic 2026, 6:47|21 dic 2026, 7:16|Core
tramo=21 dic 2026, 7:16|21 dic 2026, 7:17|Awake
tramo=21 dic 2026, 7:17|21 dic 2026, 7:27|Core
tramo=21 dic 2026, 7:27|21 dic 2026, 7:34|REM
tramo=21 dic 2026, 7:34|21 dic 2026, 7:43|Core
tramo=21 dic 2026, 7:43|21 dic 2026, 7:44|Awake
tramo=21 dic 2026, 7:44|21 dic 2026, 7:53|Core
tramo=21 dic 2026, 7:53|21 dic 2026, 8:20|REM
tramo=21 dic 2026, 8:20|21 dic 2026, 8:40|Core
tramo=21 dic 2026, 8:40|21 dic 2026, 8:41|Awake
tramo=21 dic 2026, 8:41|21 dic 2026, 9:00|Core
tramo=21 dic 2026, 9:00|21 dic 2026, 9:04|Awake
tramo=21 dic 2026, 9:04|21 dic 2026, 9:21|Core
fcr=48`
    // 21 dic 1:07–9:21 (494 min) menos 7 min despierto
    const r = parsearDatosAtajo(texto)
    expect(r).toEqual({ ok: true, valores: { suenoMin: 487, fcReposo: 48 }, ignorados: [] })
  })
})
