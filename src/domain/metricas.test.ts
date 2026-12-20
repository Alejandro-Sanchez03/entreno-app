import { describe, expect, it } from 'vitest'
import { estadoDia, evaluar, parseNumeroLocal, parsearDatosAtajo, referencia, type MetricaDia } from './metricas'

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
