import { describe, expect, it } from 'vitest'
import { estadoCumplimiento, estadoPorRatio, UMBRALES_DEFECTO } from './compliance'
import { addDays, addMonths, diasCuadriculaMes, diasEntre, esFechaValida, inicioSemana } from './dates'
import { formatDistancia, formatDuracion, formatRitmo, parseRitmo } from './format'
import { calcularCambios } from './importDiff'
import { duracionPlan, distanciaPlan, estimarPasos } from './plan'
import { parsearPlan } from './planSchema'
import { resumenSemana } from './summary'
import type { Sesion } from './types'
import { calcularZonas, rangoZonas, zonaDeFC } from './zones'

const base = (over: Partial<Sesion> = {}): Sesion => ({
  id: 'x',
  fecha: '2026-12-21',
  deporte: 'carrera',
  titulo: 'Rodaje',
  pasos: [],
  duracionPlanSeg: 3600,
  creado: '',
  actualizado: '',
  ...over,
})

describe('fechas', () => {
  it('semana empieza en lunes', () => {
    expect(inicioSemana('2026-12-20')).toBe('2026-12-14') // domingo
    expect(inicioSemana('2026-12-21')).toBe('2026-12-21') // lunes
  })
  it('suma días y meses cruzando límites', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(diasEntre('2026-12-20', '2027-03-14')).toBe(84)
  })
  it('cuadrícula del mes son semanas completas', () => {
    const d = diasCuadriculaMes('2026-12-10')
    expect(d.length % 7).toBe(0)
    expect(d[0]).toBe('2026-11-30')
    expect(d.at(-1)).toBe('2027-01-03')
  })
  it('valida fechas', () => {
    expect(esFechaValida('2026-02-30')).toBe(false)
    expect(esFechaValida('2026-02-28')).toBe(true)
  })
})

describe('formato', () => {
  it('ritmos', () => {
    expect(parseRitmo('4:05')).toBe(245)
    expect(parseRitmo("4'30")).toBe(270)
    expect(parseRitmo('4:75')).toBeNull()
    expect(formatRitmo(245)).toBe('4:05')
  })
  it('duración y distancia', () => {
    expect(formatDuracion(3900)).toBe('1 h 05 min')
    expect(formatDuracion(2700)).toBe('45 min')
    expect(formatDistancia(1500, 'natacion')).toBe('1500 m')
    expect(formatDistancia(10500)).toBe('10,5 km')
  })
})

describe('zonas FC', () => {
  it('% FC máx', () => {
    const z = calcularZonas({ metodo: 'fcmax', fcMax: 190, manual: [] })!
    expect(z[0]).toEqual([95, 113])
    expect(z[4]).toEqual([171, 190])
  })
  it('Karvonen', () => {
    const z = calcularZonas({ metodo: 'reserva', fcMax: 190, fcReposo: 50, manual: [] })!
    expect(z[1][0]).toBe(134) // 50 + 0,6 × 140
  })
  it('% umbral', () => {
    const z = calcularZonas({ metodo: 'umbral', fcUmbral: 170, manual: [] })!
    expect(z[3]).toEqual([162, 169])
  })
  it('sin datos devuelve null', () => {
    expect(calcularZonas({ metodo: 'reserva', fcMax: 190, manual: [] })).toBeNull()
  })
  it('rango y zona de una FC', () => {
    const z = calcularZonas({ metodo: 'fcmax', fcMax: 200, manual: [] })!
    expect(rangoZonas(z, 2, 3)).toEqual([120, 159])
    expect(zonaDeFC(z, 165)).toBe(4)
  })
})

describe('estimación de pasos', () => {
  it('suma repeticiones y convierte distancia con ritmo', () => {
    const e = estimarPasos(
      [
        { id: '1', tipo: 'calentamiento', duracion: { tipo: 'tiempo', seg: 600 } },
        {
          id: '2',
          tipo: 'repeticion',
          veces: 4,
          pasos: [
            { id: '3', tipo: 'intervalo', duracion: { tipo: 'distancia', m: 1000 }, objetivo: { tipo: 'ritmo', min: 240, max: 240 } },
            { id: '4', tipo: 'recuperacion', duracion: { tipo: 'tiempo', seg: 60 } },
          ],
        },
      ],
      'carrera',
    )
    expect(e.seg).toBe(600 + 4 * 300)
    expect(e.segIncompleto).toBe(false)
    // el calentamiento y la recuperación por tiempo no tienen ritmo: la distancia no es completa
    expect(e.m).toBe(4000)
    expect(e.mIncompleto).toBe(true)
  })
  it('no da totales parciales', () => {
    const natacion = base({
      deporte: 'natacion',
      duracionPlanSeg: undefined,
      pasos: [
        { id: '1', tipo: 'intervalo', duracion: { tipo: 'distancia', m: 400 } },
        { id: '2', tipo: 'descanso', duracion: { tipo: 'tiempo', seg: 30 } },
      ],
    })
    expect(duracionPlan(natacion)).toBeUndefined()
    expect(distanciaPlan(natacion)).toBe(400)
  })
  it('lo explícito prevalece', () => {
    expect(duracionPlan(base())).toBe(3600)
    expect(distanciaPlan(base())).toBeUndefined()
  })
})

describe('cumplimiento', () => {
  const u = UMBRALES_DEFECTO
  it('umbrales simétricos', () => {
    expect(estadoPorRatio(1, u)).toBe('verde')
    expect(estadoPorRatio(0.8, u)).toBe('verde')
    expect(estadoPorRatio(1.2, u)).toBe('verde')
    expect(estadoPorRatio(0.79, u)).toBe('amarillo')
    expect(estadoPorRatio(1.5, u)).toBe('amarillo')
    expect(estadoPorRatio(0.49, u)).toBe('rojo')
    expect(estadoPorRatio(1.6, u)).toBe('rojo')
  })
  it('estado según fecha y realizado', () => {
    const hoy = '2026-12-21'
    expect(estadoCumplimiento(base({ fecha: '2026-12-20' }), hoy)).toBe('omitida')
    expect(estadoCumplimiento(base({ libre: true, realizado: { hecho: true, duracionSeg: 600, registrado: '' } }), hoy)).toBe('libre')
    expect(estadoCumplimiento(base(), hoy)).toBe('pendiente')
    expect(estadoCumplimiento(base({ realizado: { hecho: true, duracionSeg: 2400, registrado: '' } }), hoy)).toBe('amarillo')
    expect(estadoCumplimiento(base({ realizado: { hecho: true, registrado: '' } }), hoy)).toBe('verde')
    // sin duración: usa la distancia
    const s = base({ duracionPlanSeg: undefined, distanciaPlanM: 10000, realizado: { hecho: true, distanciaM: 4000, registrado: '' } })
    expect(estadoCumplimiento(s, hoy)).toBe('rojo')
  })
})

describe('resumen semanal', () => {
  it('agrega por deporte', () => {
    const r = resumenSemana(
      [
        base({ id: 'a', realizado: { hecho: true, duracionSeg: 3000, registrado: '' } }),
        base({ id: 'b', deporte: 'natacion', fecha: '2026-12-22', duracionPlanSeg: 1800 }),
        base({ id: 'c', fecha: '2026-12-28' }), // otra semana
      ],
      '2026-12-21',
      '2026-12-21',
      UMBRALES_DEFECTO,
    )
    expect(r.total.sesionesPlan).toBe(2)
    expect(r.total.sesionesHechas).toBe(1)
    expect(r.total.segPlan).toBe(5400)
    expect(r.total.segHecho).toBe(3000)
    expect(r.porDeporte.find((d) => d.deporte === 'natacion')!.segPlan).toBe(1800)
    expect(r.estados.verde).toBe(1)
    expect(r.estados.pendiente).toBe(1)
  })
  it('las actividades no planificadas no suman al plan', () => {
    const r = resumenSemana([base({ id: 'l', libre: true, duracionPlanSeg: undefined, realizado: { hecho: true, duracionSeg: 1800, registrado: '' } })], '2026-12-21', '2026-12-21', UMBRALES_DEFECTO)
    expect(r.total.sesionesPlan).toBe(0)
    expect(r.total.segPlan).toBe(0)
    expect(r.total.segHecho).toBe(1800)
    expect(r.estados.libre).toBe(1)
  })
})

describe('importar plan', () => {
  const json = JSON.stringify({
    version: 1,
    eventos: [{ nombre: 'Media', fecha: '2027-03-14', deporte: 'carrera', prioridad: 'A' }],
    sesiones: [
      {
        fecha: '2026-12-22',
        deporte: 'Natación',
        titulo: 'Técnica',
        pasos: [
          { tipo: 'calentamiento', duracion: { m: 300 } },
          { tipo: 'repeticion', veces: 8, pasos: [{ tipo: 'intervalo', duracion: { m: 50 }, objetivo: { ritmo: ['1:45', '1:50'] } }] },
        ],
      },
    ],
    notasDia: [{ fecha: '2026-12-24', texto: 'Viaje' }],
  })

  it('convierte el formato de importación', () => {
    const r = parsearPlan(json)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const s = r.plan.sesiones[0]
    expect(s.deporte).toBe('natacion')
    expect(s.pasos[1].pasos![0].objetivo).toEqual({ tipo: 'ritmo', min: 105, max: 110 })
    expect(distanciaPlan(s)).toBe(700)
    expect(r.plan.eventos[0].prioridad).toBe('A')
  })

  it('informa de errores legibles', () => {
    const r = parsearPlan(JSON.stringify({ sesiones: [{ fecha: '2026-13-01', deporte: 'remo', titulo: 'x' }] }))
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.errores.join(' ')).toMatch(/Fecha no válida/)
    expect(r.errores.join(' ')).toMatch(/Deporte desconocido/)
  })

  it('detecta nuevos, modificados e iguales, conservando lo realizado', () => {
    const r = parsearPlan(json)
    if (!r.ok) throw new Error()
    const previa = { ...r.plan.sesiones[0], id: 'prev', realizado: { hecho: true, registrado: 'x' } }
    const igual = calcularCambios(r.plan, { sesiones: [previa], eventos: [], notas: [] })
    expect(igual.sesiones[0].tipo).toBe('igual')
    expect(igual.eventos[0].tipo).toBe('nuevo')

    const cambiada = { ...previa, descripcion: 'otra' }
    const c = calcularCambios(r.plan, { sesiones: [cambiada], eventos: [], notas: [{ fecha: '2026-12-24', texto: 'Antes' }] })
    expect(c.sesiones[0].tipo).toBe('modificado')
    expect(c.sesiones[0].campos).toEqual(['descripcion'])
    expect(c.sesiones[0].nuevo.id).toBe('prev')
    expect(c.sesiones[0].nuevo.realizado?.hecho).toBe(true)
    expect(c.notas[0].tipo).toBe('modificado')
  })

  it('los entrenos sin fecha van a «Por colocar»', () => {
    const suelto = { deporte: 'carrera', titulo: 'Series 6x1000', pasos: [{ tipo: 'serie', duracion: { km: 1 } }] }
    const r = parsearPlan(JSON.stringify({ sesiones: [suelto, { ...suelto, fecha: '2026-12-28', titulo: 'Rodaje' }] }))
    if (!r.ok) throw new Error(r.errores.join())
    expect(r.plan.sesiones.map((s) => s.titulo)).toEqual(['Rodaje'])
    expect(r.plan.sueltos).toHaveLength(1)
    expect(r.plan.sueltos[0]).not.toHaveProperty('fecha')

    // también como lista suelta, un solo objeto o bajo "entrenos"
    for (const v of [[suelto], suelto, { entrenos: [suelto] }]) {
      const x = parsearPlan(JSON.stringify(v))
      expect(x.ok && x.plan.sueltos.length).toBe(1)
    }

    // si ya está en la bandeja igual, no se duplica
    const prev = { ...r.plan.sueltos[0], id: 'b1' }
    const c = calcularCambios(r.plan, { sesiones: [], eventos: [], notas: [], porColocar: [prev] })
    expect(c.sueltos[0].tipo).toBe('igual')
  })

  it('entiende el plan por semanas (weeks → sessions)', () => {
    const plan = {
      plan: { sport: 'running', goal_event: { name: 'Media', date: '2027-02-21', start_time: '09:30', default_target: '2:05:00' } },
      weeks: [
        {
          week: 1,
          start: '2026-12-21',
          phase: 'Base',
          sessions: [
            { id: 'S1', type: 'easy', title: 'Rodaje', status: 'completed', fixed_date: null, planned_duration_min: 30, steps: [{ type: 'steady', duration_s: 1800, target: { kind: 'hr', unit: 'bpm', min: 120, max: 139 } }], actual: { date: '2026-12-22', duration_s: 1850, avg_hr: 131 } },
            { id: 'S2', type: 'quality', title: 'Series', status: 'planned', fixed_date: null, steps: [{ type: 'stride', count: 4, duration_s: 20 }, { type: 'repeat', count: 5, steps: [{ type: 'work', distance_m: 1000, target: { kind: 'pace', unit: 'sec_per_km', min: 335, max: 345 } }, { type: 'recovery', duration_s: 90 }] }] },
            { id: 'N1', type: 'swim', slot: 'A', title: 'Técnica', status: 'planned', fixed_date: null, planned_distance_m: 1600, steps: [{ type: 'repeat', count: 6, steps: [{ type: 'work', distance_m: 100, drill: 'técnica', rest_s: 15 }] }] },
            { id: 'F1', type: 'strength', title: 'Fuerza A', status: 'planned', fixed_date: '2026-12-24', planned_duration_min: 25, default_variant: 'home', variants: { home: { exercises: [{ name: 'Puente', sets: 2, reps: 10, per_side: true }] } } },
            { id: 'X', type: 'easy', title: 'Saltada', status: 'skipped', fixed_date: null },
          ],
        },
      ],
    }
    const r = parsearPlan(JSON.stringify(plan))
    if (!r.ok) throw new Error(r.errores.join())
    const { sesiones, sueltos, eventos } = r.plan
    expect(sesiones.map((s) => [s.ref, s.fecha])).toEqual([
      ['S1', '2026-12-22'],
      ['F1', '2026-12-24'],
    ])
    expect(sesiones[0].realizado).toMatchObject({ hecho: true, duracionSeg: 1850, fcMedia: 131 })
    expect(sesiones[1].descripcion).toMatch(/• Puente: 2×10 \(por lado\)/)
    expect(sueltos.map((s) => [s.ref, s.semana, s.deporte])).toEqual([
      ['S2', '2026-12-21', 'carrera'],
      ['N1', '2026-12-21', 'natacion'],
    ])
    expect(sueltos[1].titulo).toBe('Natación A: Técnica')
    const [strides, serie] = sueltos[0].pasos
    expect(strides).toMatchObject({ tipo: 'repeticion', veces: 4 })
    expect(serie.pasos![0]).toMatchObject({ tipo: 'intervalo', duracion: { tipo: 'distancia', m: 1000 }, objetivo: { tipo: 'ritmo', min: 335, max: 345 } })
    expect(sueltos[1].pasos[0].pasos!.map((p) => p.tipo)).toEqual(['intervalo', 'descanso'])
    expect(eventos[0]).toMatchObject({ nombre: 'Media', fecha: '2027-02-21', prioridad: 'A' })
    expect(r.plan.avisos?.join()).toMatch(/1 sesiones/)

    // Reimportar después de colocar un suelto: se actualiza en su día, no se duplica
    const colocada = { ...sueltos[0], id: 'c', fecha: '2026-12-23' }
    const c = calcularCambios(r.plan, { sesiones: [...sesiones, colocada], eventos: [], notas: [], porColocar: [sueltos[1]] })
    expect(c.sueltos.map((x) => x.tipo)).toEqual(['igual'])
    expect(c.sesiones.find((x) => x.nuevo.ref === 'S2')).toMatchObject({ tipo: 'igual', nuevo: { fecha: '2026-12-23' } })

    // Si el plan trae con día algo que estaba en la bandeja, sale de la bandeja
    const enBandeja = { ...sueltos[0], ref: 'F1', id: 'b' }
    const c2 = calcularCambios(r.plan, { sesiones: [], eventos: [], notas: [], porColocar: [enBandeja] })
    expect(c2.quitarDeBandeja).toEqual(['b'])
  })
})

