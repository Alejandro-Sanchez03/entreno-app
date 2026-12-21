import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMetricasRango, useSesionesRango } from '../../db/repo'
import { addDays, diaMes, diaSemanaCorto } from '../../domain/dates'
import { CAMPOS_OBJETIVOS, CAMPOS_SUBJETIVOS, estadoDia, evaluar, formatMetrica, INFO_METRICA, referencia, type CampoMetrica, type MetricaDia } from '../../domain/metricas'
import { duracionHecha } from '../../domain/plan'
import type { Sesion } from '../../domain/types'
import { Cabecera, Pagina, Segmentado, useHoy, Vacio } from '../../ui/comunes'
import { BotonPegarSalud, COLOR_NIVEL, TarjetaRecuperacion } from '../../ui/metricas'

type Rango = '30' | '90'

export default function MetricasPage() {
  const hoy = useHoy()
  const [rango, setRango] = useState<Rango>('30')
  const [campo, setCampo] = useState<CampoMetrica>('fcReposo')
  const dias = Number(rango)
  const desde = addDays(hoy, -(dias - 1))
  // 7 días extra para calcular la referencia del primer día
  const metricas = useMetricasRango(addDays(desde, -7), hoy)
  const sesiones = useSesionesRango(desde, hoy)

  if (!metricas || !sesiones) return null
  const conDato = (c: CampoMetrica) => metricas.some((m) => m[c] != null)
  const disponibles = [...CAMPOS_OBJETIVOS, ...CAMPOS_SUBJETIVOS].filter(conDato)
  const campoActivo = disponibles.includes(campo) ? campo : disponibles[0]
  const recientes = [...metricas].filter((m) => m.fecha >= desde).reverse()

  return (
    <>
      <Cabecera titulo="Métricas" subtitulo="Sueño, FC, VFC y sensaciones" acciones={<Link to={`/metricas/registro/${hoy}`} className="btn btn-primary px-3 py-1.5">+ Hoy</Link>} />
      <Pagina>
        <TarjetaRecuperacion hoy={hoy} metricas={metricas} />

        {!metricas.length ? (
          <Vacio icono="📈" titulo="Todavía no hay métricas">
            <p>Registra cada mañana cómo has dormido y cómo te sientes, o deja que un Atajo del iPhone lo lea de Salud.</p>
          </Vacio>
        ) : (
          <>
            <section className="card space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-muted uppercase">Evolución</h2>
                <Segmentado
                  opciones={[
                    { id: '30', nombre: '30 d' },
                    { id: '90', nombre: '90 d' },
                  ]}
                  valor={rango}
                  onChange={setRango}
                />
              </div>
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                {disponibles.map((c) => (
                  <button key={c} onClick={() => setCampo(c)} className={`chip shrink-0 px-3 py-1.5 ${c === campoActivo ? 'bg-primary text-primary-ink' : 'bg-surface-2 text-ink'}`}>
                    {INFO_METRICA[c].icono} {INFO_METRICA[c].corto}
                  </button>
                ))}
              </div>
              {campoActivo && <Grafica metricas={metricas} sesiones={sesiones} campo={campoActivo} desde={desde} hasta={hoy} />}
            </section>

            <section className="space-y-2">
              <h2 className="text-sm font-bold text-muted uppercase">Días registrados</h2>
              <ul className="card divide-y divide-line">
                {recientes.map((m) => (
                  <FilaDia key={m.fecha} m={m} todas={metricas} />
                ))}
              </ul>
            </section>
          </>
        )}

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">Leer los datos de Salud (iPhone)</h2>
          <p className="text-sm text-muted">Un Atajo lee cada mañana tu sueño, FC en reposo, VFC, peso y pasos de la app Salud y los copia. Luego aquí pulsas «Pegar de Salud».</p>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/metricas/atajo" className="btn btn-secondary">
              📖 Crear el Atajo
            </Link>
            <BotonPegarSalud />
          </div>
        </section>
      </Pagina>
    </>
  )
}

function FilaDia({ m, todas }: { m: MetricaDia; todas: MetricaDia[] }) {
  const e = estadoDia(todas, m.fecha)
  const color = e ? { verde: 'var(--color-ok)', ambar: 'var(--color-warn)', rojo: 'var(--color-bad)' }[e.color] : 'var(--color-pending)'
  const resumen = (['suenoMin', 'fcReposo', 'vfc'] as CampoMetrica[])
    .filter((c) => m[c] != null)
    .map((c) => `${INFO_METRICA[c].icono} ${formatMetrica(c, m[c] as number)}`)
    .join('  ')
  return (
    <li>
      <Link to={`/metricas/registro/${m.fecha}`} className="flex items-center gap-3 px-4 py-3">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
        <span className="w-16 text-sm font-semibold">
          {diaSemanaCorto(m.fecha)} {Number(m.fecha.slice(8))}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-muted">{resumen || 'Solo sensaciones'}</span>
        <span className="text-muted">›</span>
      </Link>
    </li>
  )
}

/** Línea del dato elegido, banda de tu media de 7 días y barras con los minutos entrenados. */
function Grafica({ metricas, sesiones, campo, desde, hasta }: { metricas: MetricaDia[]; sesiones: Sesion[]; campo: CampoMetrica; desde: string; hasta: string }) {
  const dias: string[] = []
  for (let d = desde; d <= hasta; d = addDays(d, 1)) dias.push(d)
  const porFecha = new Map(metricas.map((m) => [m.fecha, m]))
  const puntos = dias.map((d, i) => ({ i, d, v: porFecha.get(d)?.[campo] as number | undefined, ref: referencia(metricas, d, campo) }))
  const valores = puntos.flatMap((p) => [p.v, p.ref]).filter((v): v is number => v != null)
  if (!valores.length) return <p className="text-sm text-muted">Sin datos en este periodo.</p>

  const esc = INFO_METRICA[campo].escala
  let min = esc ? 1 : Math.min(...valores)
  let max = esc ? 5 : Math.max(...valores)
  if (max - min < 1e-6) {
    min -= 1
    max += 1
  }
  const pad = esc ? 0 : (max - min) * 0.15
  min -= pad
  max += pad

  const W = 340
  const H = 150
  const TOP = 8
  const BARRAS = 28 // franja inferior para el entrenamiento
  const AREA = H - TOP - BARRAS - 4
  const x = (i: number) => (dias.length === 1 ? W / 2 : (i / (dias.length - 1)) * (W - 16) + 8)
  const y = (v: number) => TOP + AREA - ((v - min) / (max - min)) * AREA

  const minutos = new Map<string, number>()
  for (const s of sesiones) minutos.set(s.fecha, (minutos.get(s.fecha) ?? 0) + duracionHecha(s) / 60)
  const maxMin = Math.max(60, ...minutos.values())
  const anchoBarra = Math.max(2, (W - 16) / dias.length - 2)

  const tramo = (sel: (p: (typeof puntos)[number]) => number | null | undefined) => {
    let path = ''
    let abierto = false
    for (const p of puntos) {
      const v = sel(p)
      if (v == null) {
        abierto = false
        continue
      }
      path += `${abierto ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(v).toFixed(1)} `
      abierto = true
    }
    return path
  }

  const ultimo = [...puntos].reverse().find((p) => p.v != null)
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <p className="text-2xl font-black">{ultimo ? formatMetrica(campo, ultimo.v) : '–'}</p>
        <p className="text-xs text-muted">{ultimo && diaMes(ultimo.d)}</p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Evolución de ${INFO_METRICA[campo].nombre}`}>
        {dias.map((d, i) => {
          const mm = minutos.get(d)
          if (!mm) return null
          const h = (mm / maxMin) * BARRAS
          return <rect key={d} x={x(i) - anchoBarra / 2} y={H - h} width={anchoBarra} height={h} rx={1} fill="var(--color-primary)" opacity={0.25} />
        })}
        <line x1={0} x2={W} y1={H - BARRAS - 2} y2={H - BARRAS - 2} stroke="var(--color-line)" />
        <path d={tramo((p) => p.ref)} fill="none" stroke="var(--color-muted)" strokeWidth={1.5} strokeDasharray="4 3" />
        <path d={tramo((p) => p.v)} fill="none" stroke="var(--color-primary)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {puntos.map((p) => {
          if (p.v == null) return null
          const n = evaluar(campo, p.v, p.ref).nivel
          return <circle key={p.d} cx={x(p.i)} cy={y(p.v)} r={dias.length > 40 ? 2 : 3} fill={n ? COLOR_NIVEL[n] : 'var(--color-primary)'} />
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>{diaMes(desde)}</span>
        <span>{diaMes(hasta)}</span>
      </div>
      <p className="mt-2 text-xs text-muted">Línea discontinua: tu media de 7 días · Barras: minutos entrenados</p>
    </div>
  )
}
