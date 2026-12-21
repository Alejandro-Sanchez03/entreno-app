import { describe, expect, it } from 'vitest'
import { cargaPlanificada, cargaRealizada, cargasPorDia, serieForma } from './carga'
import { ajustesPorDefecto } from './defaults'
import type { Sesion } from './types'

const s = (p: Partial<Sesion> = {}): Sesion => ({
  id: 'x',
  fecha: '2026-12-21',
  deporte: 'carrera',
  titulo: 'Rodaje',
  pasos: [],
  duracionPlanSeg: 3600,
  creado: '',
  actualizado: '',
  ...p,
})

describe('carga', () => {
  it('1 h en umbral de FC = 100', () => {
    const aj = ajustesPorDefecto()
    aj.zonas.carrera = { metodo: 'umbral', fcUmbral: 170, manual: [] }
    const c = cargaRealizada(s({ realizado: { hecho: true, duracionSeg: 3600, fcMedia: 170, registrado: '' } }), aj)
    expect(c).toEqual({ valor: 100, fuente: 'fc' })
  })
  it('sin umbral usa el 90 % de la FC máx', () => {
    const aj = ajustesPorDefecto()
    aj.zonas.carrera = { metodo: 'fcmax', fcMax: 200, manual: [] }
    expect(cargaRealizada(s({ realizado: { hecho: true, duracionSeg: 1800, fcMedia: 180, registrado: '' } }), aj)!.valor).toBe(50)
  })
  it('sin FC usa el RPE, y sin nada una intensidad moderada', () => {
    const c = cargaRealizada(s({ realizado: { hecho: true, duracionSeg: 3600, rpe: 10, registrado: '' } }))
    expect(c).toEqual({ valor: 100, fuente: 'rpe' })
    expect(cargaRealizada(s({ realizado: { hecho: true, duracionSeg: 3600, registrado: '' } }))).toEqual({ valor: 49, fuente: 'estimada' })
    expect(cargaRealizada(s())).toBeNull()
  })
  it('carga planificada con pasos por zonas', () => {
    const plan = s({
      duracionPlanSeg: undefined,
      pasos: [{ id: 'a', tipo: 'activo', duracion: { tipo: 'tiempo', seg: 3600 }, objetivo: { tipo: 'zonaFC', desde: 5, hasta: 5 } }],
    })
    expect(cargaPlanificada(plan)).toBe(100)
    expect(cargaPlanificada(s({ libre: true }))).toBeNull()
  })
})

describe('forma y fatiga', () => {
  it('con carga constante converge y la frescura es la del día anterior', () => {
    const cargas = new Map<string, number>()
    const desde = '2026-01-01'
    let d = desde
    for (let i = 0; i < 400; i++) {
      cargas.set(d, 50)
      d = new Date(Date.parse(d + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10)
    }
    const serie = serieForma(cargas, '2026-12-01', '2026-12-31')
    const u = serie[serie.length - 1]
    expect(u.forma).toBeCloseTo(50, 0)
    expect(u.fatiga).toBeCloseTo(50, 0)
    expect(Math.abs(u.frescura)).toBeLessThan(1)
  })
  it('un día de carga sube más la fatiga que la forma', () => {
    const serie = serieForma(new Map([['2026-12-01', 100]]), '2026-12-01', '2026-12-02')
    expect(serie[0].fatiga).toBeGreaterThan(serie[0].forma)
    expect(serie[1].frescura).toBeLessThan(0)
  })
  it('suma la carga de varias sesiones del mismo día', () => {
    const m = cargasPorDia([
      s({ id: 'a', realizado: { hecho: true, duracionSeg: 3600, rpe: 10, registrado: '' } }),
      s({ id: 'b', realizado: { hecho: true, duracionSeg: 3600, rpe: 10, registrado: '' } }),
      s({ id: 'c' }),
    ])
    expect(m.get('2026-12-21')).toBe(200)
  })
})
