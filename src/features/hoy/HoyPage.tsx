import { ChevronRight, Inbox, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAjustes, useEventos, usePorColocar, useMetricasRango, useSesionesRango } from '../../db/repo'
import { cargaPlanificada, cargaRealizada } from '../../domain/carga'
import { ESTADO_INFO, type Estado } from '../../domain/compliance'
import { addDays, diaLargo, diasEntre, diasSemana, fechaLarga, inicioSemana, parseISO } from '../../domain/dates'
import { formatDistancia, formatHoras } from '../../domain/format'
import { distanciaHecha, distanciaPlan, duracionHecha, duracionPlan } from '../../domain/plan'
import { SENSACIONES } from '../../domain/sports'
import { resumenSemana } from '../../domain/summary'
import type { Ajustes, Evento, Sesion } from '../../domain/types'
import { Pagina, Segmentado, useHoy, Vacio } from '../../ui/comunes'
import { TarjetasForma } from '../../ui/forma'
import { Barras, Donut } from '../../ui/graficos'
import { HojaAnadir } from '../../ui/HojaAnadir'
import { TarjetaRecuperacion } from '../../ui/metricas'
import { NotaDiaEditor } from '../../ui/NotaDia'
import { TarjetaSesion } from '../../ui/sesion'

function saludo(): string {
  const h = new Date().getHours()
  if (h < 6) return 'Buenas noches'
  if (h < 14) return 'Buenos días'
  if (h < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

export default function HoyPage() {
  const hoy = useHoy()
  const manana = addDays(hoy, 1)
  const lunes = inicioSemana(hoy)
  const ajustes = useAjustes()
  const eventos = useEventos()
  // Semana actual + 6 días previos (para la media de sensaciones y RPE)
  const desde = addDays(hoy, -6) < lunes ? addDays(hoy, -6) : lunes
  const sesiones = useSesionesRango(desde, addDays(lunes, 6) > manana ? addDays(lunes, 6) : manana)
  const metricas = useMetricasRango(addDays(hoy, -30), hoy)
  const [anadir, setAnadir] = useState(false)

  const deHoy = sesiones?.filter((s) => s.fecha === hoy) ?? []
  const deManana = sesiones?.filter((s) => s.fecha === manana) ?? []
  const proximos = (eventos ?? []).filter((e) => e.fecha >= hoy)
  const [diaSem, ...resto] = diaLargo(hoy).split(', ')
  const vacia = sesiones !== undefined && eventos !== undefined && !sesiones.length && !eventos.length

  return (
    <>
      <header className="pt-safe mx-auto flex max-w-xl items-end justify-between px-4 pt-6 pb-1">
        <div>
          <p className="text-sm font-semibold text-muted">{saludo()} 👋</p>
          <h1 className="text-[34px] leading-none font-extrabold tracking-tight">{diaSem}</h1>
          <p className="mt-1 text-lg font-bold text-muted">{resto.join(', ')}</p>
        </div>
        <button onClick={() => setAnadir(true)} aria-label="Añadir" className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-ink shadow-lg active:scale-95">
          <Plus size={22} strokeWidth={2.6} />
        </button>
      </header>
      <Pagina>
        <AvisoPorColocar />
        <TarjetasForma hoy={hoy} />

        <section className="space-y-2.5">
          <h2 className="titulo-seccion px-1">Entreno de hoy</h2>
          {sesiones === undefined ? null : deHoy.length ? (
            deHoy.map((s) => <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} />)
          ) : (
            <Vacio icono="🛌" titulo="Día libre">
              Descansa, o{' '}
              <button className="enlace" onClick={() => setAnadir(true)}>
                añade algo
              </button>
              .
            </Vacio>
          )}
        </section>

        <TarjetaRecuperacion hoy={hoy} metricas={metricas} />

        {sesiones && <TarjetaSensaciones sesiones={sesiones.filter((s) => s.fecha >= addDays(hoy, -6) && s.fecha <= hoy)} />}

        {proximos.length > 0 && <TarjetaEvento e={proximos[0]} hoy={hoy} mas={proximos.length - 1} />}

        {sesiones && ajustes && <TarjetaSemana sesiones={sesiones} lunes={lunes} hoy={hoy} ajustes={ajustes} />}

        <NotaDiaEditor fecha={hoy} />

        {deManana.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="titulo-seccion px-1">Mañana</h2>
            {deManana.map((s) => (
              <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} compacta />
            ))}
          </section>
        )}

        {vacia && (
          <section className="hero space-y-3 p-5">
            <p className="text-xl font-extrabold tracking-tight">Empieza aquí</p>
            <p className="text-sm text-white/70">Carga tu plan, registra lo que haces o configura tus zonas de FC.</p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
              <Link to="/importar" className="rounded-2xl bg-white/10 px-2 py-3">
                📥
                <br />
                Importar plan
              </Link>
              <Link to={`/actividad/nueva?fecha=${hoy}`} className="rounded-2xl bg-white/10 px-2 py-3">
                ✅
                <br />
                Registrar
              </Link>
              <Link to="/ajustes" className="rounded-2xl bg-lime px-2 py-3 text-lime-ink">
                ❤️
                <br />
                Zonas FC
              </Link>
            </div>
          </section>
        )}
      </Pagina>
      <HojaAnadir abierta={anadir} onCerrar={() => setAnadir(false)} fecha={hoy} />
    </>
  )
}

const MES_CORTO = new Intl.DateTimeFormat('es-ES', { month: 'short' })

function TarjetaEvento({ e, hoy, mas }: { e: Evento; hoy: string; mas: number }) {
  const dias = diasEntre(hoy, e.fecha)
  const cuenta = dias === 0 ? '¡Es hoy!' : dias === 1 ? 'Mañana' : dias < 21 ? `${dias} días hasta el evento` : `${Math.floor(dias / 7)} semanas hasta el evento`
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="titulo-seccion">Eventos</h2>
        <Link to={`/eventos?nuevo=${hoy}`} className="text-xs font-bold text-muted">
          + Añadir
        </Link>
      </div>
      <Link to="/eventos" className="card flex items-stretch gap-4 overflow-hidden active:scale-[0.99]">
        <div className="flex w-20 shrink-0 flex-col items-center justify-center bg-lime py-3 text-lime-ink">
          <span className="text-xs font-extrabold tracking-wider uppercase">{MES_CORTO.format(parseISO(e.fecha)).replace('.', '')}</span>
          <span className="num text-4xl leading-none font-black">{parseISO(e.fecha).getDate()}</span>
        </div>
        <div className="min-w-0 flex-1 py-3 pr-3">
          <p className="text-xl leading-tight font-extrabold tracking-tight">{e.nombre}</p>
          <p className="mt-1 text-xs font-extrabold tracking-wider uppercase">{cuenta}</p>
          <p className="mt-1 text-xs text-muted">
            {fechaLarga(e.fecha)} · Prioridad {e.prioridad}
            {mas > 0 && ` · +${mas} más`}
          </p>
        </div>
        <ChevronRight size={18} className="mr-3 self-center text-muted" />
      </Link>
    </section>
  )
}

/** Media de sensaciones y RPE de los últimos 7 días. */
function TarjetaSensaciones({ sesiones }: { sesiones: Sesion[] }) {
  const hechas = sesiones.filter((s) => s.realizado?.hecho)
  if (!hechas.length) return null
  const conSens = hechas.filter((s) => s.realizado!.sensaciones)
  const conRpe = hechas.filter((s) => s.realizado!.rpe)
  const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const sens = conSens.length ? media(conSens.map((s) => s.realizado!.sensaciones!)) : null
  const rpe = conRpe.length ? media(conRpe.map((s) => s.realizado!.rpe!)) : null
  const num = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: 1 })
  return (
    <section className="card divide-y divide-line">
      <Fila
        titulo="Sensaciones"
        sub={`${conSens.length}/${hechas.length} entrenos · media de 7 días`}
        valor={sens != null ? `${SENSACIONES[Math.round(sens) - 1].icono} ${num(sens)}/5` : '–'}
        pos={sens != null ? (sens - 1) / 4 : null}
        gradiente="linear-gradient(90deg, var(--color-bad), var(--color-warn), var(--color-ok))"
      />
      <Fila
        titulo="RPE"
        sub={`${conRpe.length}/${hechas.length} entrenos · media de 7 días`}
        valor={rpe != null ? `${num(rpe)}/10` : '–'}
        pos={rpe != null ? (rpe - 1) / 9 : null}
        gradiente="linear-gradient(90deg, var(--color-swim), var(--color-ok), var(--color-warn), var(--color-bad))"
      />
    </section>
  )
}

function Fila({ titulo, sub, valor, pos, gradiente }: { titulo: string; sub: string; valor: string; pos: number | null; gradiente: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-extrabold tracking-tight">{titulo}</p>
        <p className="truncate text-xs text-muted">{sub}</p>
      </div>
      <div className="w-28 space-y-1.5 text-right">
        <p className="num font-black">{valor}</p>
        <div className="relative h-2 rounded-full" style={{ background: gradiente, opacity: pos == null ? 0.3 : 1 }}>
          {pos != null && <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface bg-ink" style={{ left: `${pos * 100}%` }} />}
        </div>
      </div>
    </div>
  )
}

type Medida = 'duracion' | 'distancia' | 'carga'
const CONTADOS: Estado[] = ['verde', 'amarillo', 'rojo', 'omitida', 'libre', 'pendiente']

function TarjetaSemana({ sesiones, lunes, hoy, ajustes }: { sesiones: Sesion[]; lunes: string; hoy: string; ajustes: Ajustes }) {
  const [medida, setMedida] = useState<Medida>('duracion')
  const res = resumenSemana(sesiones, lunes, hoy, ajustes)
  const total = Object.values(res.estados).reduce((a, b) => a + b, 0)
  if (!total) return null
  const valor = (s: Sesion, hecho: boolean): number => {
    if (medida === 'duracion') return hecho ? duracionHecha(s) : s.libre ? 0 : (duracionPlan(s) ?? 0)
    if (medida === 'distancia') return hecho ? distanciaHecha(s) : s.libre ? 0 : (distanciaPlan(s) ?? 0)
    return hecho ? (cargaRealizada(s, ajustes)?.valor ?? 0) : (cargaPlanificada(s, ajustes) ?? 0)
  }
  const fmt = (v: number) => (medida === 'duracion' ? formatHoras(v) : medida === 'distancia' ? formatDistancia(v) : String(Math.round(v)))
  const tot = {
    duracion: [res.total.segHecho, res.total.segPlan],
    distancia: [res.total.mHecho, res.total.mPlan],
    carga: [res.total.cargaHecha, res.total.cargaPlan],
  }[medida]
  const columnas = diasSemana(lunes).map((d, i) => {
    const del = sesiones.filter((s) => s.fecha === d)
    return {
      clave: d,
      etiqueta: 'LMXJVSD'[i],
      hecho: del.reduce((a, s) => a + valor(s, true), 0),
      plan: del.reduce((a, s) => a + valor(s, false), 0),
      destacada: d === hoy,
    }
  })
  return (
    <section className="card space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold tracking-tight">Esta semana</h2>
        <Segmentado
          opciones={[
            { id: 'duracion', nombre: 'Tiempo' },
            { id: 'distancia', nombre: 'Km' },
            { id: 'carga', nombre: 'Carga' },
          ]}
          valor={medida}
          onChange={setMedida}
          compacto
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="num text-2xl font-black">{tot[0] ? fmt(tot[0]) : '0'}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <span className="h-2 w-2 rounded-full bg-ink" /> Hecho
          </p>
        </div>
        <div>
          <p className="num text-2xl font-black text-muted">{tot[1] ? fmt(tot[1]) : '–'}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <span className="h-2 w-2 rounded-full border border-dashed border-muted" /> Planificado
          </p>
        </div>
      </div>
      <Barras columnas={columnas} alto={96} />

      <div className="border-t border-line pt-4">
        <h3 className="mb-3 font-extrabold tracking-tight">Cumplimiento</h3>
        <div className="flex items-center gap-4">
          <Donut segmentos={CONTADOS.map((e) => ({ valor: res.estados[e], color: ESTADO_INFO[e].color }))}>
            <span className="num text-2xl leading-none font-black">{total}</span>
            <span className="text-[10px] font-bold text-muted">{total === 1 ? 'entreno' : 'entrenos'}</span>
          </Donut>
          <ul className="grid flex-1 grid-cols-1 gap-1 text-sm">
            {CONTADOS.filter((e) => res.estados[e] > 0 || e === 'verde').map((e) => (
              <li key={e} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ESTADO_INFO[e].color }} />
                <span className="num w-4 font-black">{res.estados[e]}</span>
                <span className="text-muted">{ESTADO_INFO[e].plural}</span>
              </li>
            ))}
          </ul>
        </div>
        <Link to="/analisis" className="mt-3 block text-center text-xs font-bold text-muted">
          Ver análisis ›
        </Link>
      </div>
    </section>
  )
}

function AvisoPorColocar() {
  const lunes = inicioSemana(useHoy())
  const n = usePorColocar()?.filter((s) => !s.semana || s.semana <= lunes).length ?? 0
  if (!n) return null
  return (
    <Link to="/calendario?vista=semana" className="card flex items-center gap-3 p-3.5 active:scale-[0.99]">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime text-lime-ink">
        <Inbox size={20} strokeWidth={2.4} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold tracking-tight">
          {n} {n === 1 ? 'entreno' : 'entrenos'} por colocar
        </p>
        <p className="text-xs text-muted">Elige qué día haces cada uno esta semana</p>
      </div>
      <ChevronRight size={18} className="text-muted" />
    </Link>
  )
}
