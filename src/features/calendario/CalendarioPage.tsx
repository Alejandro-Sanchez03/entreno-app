import { ChevronLeft, ChevronRight, Flag, NotebookPen, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAjustes, useEventos, useNotasRango, useSesionesRango } from '../../db/repo'
import { estadoCumplimiento } from '../../domain/compliance'
import {
  addDays,
  addMonths,
  diaSemanaCorto,
  diasCuadriculaMes,
  diasSemana,
  esFechaValida,
  inicioSemana,
  mesAnio,
  parseISO,
  rangoSemana,
} from '../../domain/dates'
import { formatHoras } from '../../domain/format'
import { DEPORTE_INFO } from '../../domain/sports'
import { resumenSemana } from '../../domain/summary'
import type { Ajustes, Evento, NotaDia, Sesion } from '../../domain/types'
import { Cabecera, Pagina, PuntoEstado, Segmentado, useDeslizar, useHoy } from '../../ui/comunes'
import { GlifoDeporte } from '../../ui/iconos'
import { TarjetaSesion } from '../../ui/sesion'

type Vista = 'semana' | 'mes'

export default function CalendarioPage() {
  const hoy = useHoy()
  const [params, setParams] = useSearchParams()
  const vista: Vista = params.get('vista') === 'mes' ? 'mes' : 'semana'
  const fechaParam = params.get('fecha')
  const fecha = fechaParam && esFechaValida(fechaParam) ? fechaParam : hoy

  const ir = (f: string, v: Vista = vista) => setParams({ vista: v, fecha: f }, { replace: true })
  const mover = (n: number) => ir(vista === 'semana' ? addDays(fecha, 7 * n) : addMonths(fecha, n))
  const deslizar = useDeslizar(
    () => mover(1),
    () => mover(-1),
  )

  const dias = vista === 'semana' ? diasSemana(inicioSemana(fecha)) : diasCuadriculaMes(fecha)
  const desde = dias[0]
  const hasta = dias[dias.length - 1]
  const sesiones = useSesionesRango(desde, hasta)
  const notas = useNotasRango(desde, hasta)
  const eventos = useEventos()
  const ajustes = useAjustes()

  const porDia = new Map<string, Sesion[]>()
  for (const s of sesiones ?? []) porDia.set(s.fecha, [...(porDia.get(s.fecha) ?? []), s])
  const notaDia = new Map((notas ?? []).map((n) => [n.fecha, n]))
  const eventoDia = new Map<string, Evento[]>()
  for (const e of eventos ?? []) eventoDia.set(e.fecha, [...(eventoDia.get(e.fecha) ?? []), e])

  const titulo = vista === 'semana' ? rangoSemana(dias[0]) : mesAnio(fecha)

  return (
    <>
      <Cabecera
        titulo={titulo}
        acciones={
          <div className="flex items-center gap-1">
            <button className="btn btn-secondary h-9 w-9 p-0" onClick={() => mover(-1)} aria-label="Anterior">
              <ChevronLeft size={18} strokeWidth={2.5} />
            </button>
            <button className="btn btn-primary h-9 px-3.5 py-0" onClick={() => ir(hoy)}>
              Hoy
            </button>
            <button className="btn btn-secondary h-9 w-9 p-0" onClick={() => mover(1)} aria-label="Siguiente">
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        }
      />
      <Pagina>
        <div className="flex justify-center">
          <Segmentado
            opciones={[
              { id: 'semana', nombre: 'Semana' },
              { id: 'mes', nombre: 'Mes' },
            ]}
            valor={vista}
            onChange={(v) => ir(fecha, v)}
          />
        </div>
        <div {...deslizar}>
          {vista === 'semana' ? (
            <VistaSemana dias={dias} hoy={hoy} porDia={porDia} notaDia={notaDia} eventoDia={eventoDia} sesiones={sesiones} ajustes={ajustes} />
          ) : (
            <VistaMes dias={dias} mes={fecha.slice(0, 7)} hoy={hoy} porDia={porDia} notaDia={notaDia} eventoDia={eventoDia} umbrales={ajustes} />
          )}
        </div>
      </Pagina>
    </>
  )
}

function VistaSemana({
  dias,
  hoy,
  ajustes,
  porDia,
  notaDia,
  eventoDia,
  sesiones,
}: {
  dias: string[]
  hoy: string
  porDia: Map<string, Sesion[]>
  notaDia: Map<string, NotaDia>
  eventoDia: Map<string, Evento[]>
  sesiones?: Sesion[]
  ajustes?: Ajustes
}) {
  const res = sesiones && ajustes ? resumenSemana(sesiones, dias[0], hoy, ajustes) : null
  return (
    <div className="space-y-3">
      {dias.map((d) => {
        const lista = porDia.get(d) ?? []
        const esHoy = d === hoy
        return (
          <section key={d} className="flex gap-3">
            <div className="flex w-11 shrink-0 flex-col items-center pt-1">
              <Link to={`/dia/${d}`} className="flex flex-col items-center">
              <span className={`text-[10px] font-extrabold tracking-wider uppercase ${esHoy ? 'text-ink' : 'text-muted'}`}>{diaSemanaCorto(d)}</span>
              <span className={`num mt-0.5 flex h-9 w-9 items-center justify-center rounded-full text-lg font-extrabold ${esHoy ? 'bg-lime text-lime-ink' : d < hoy ? 'text-muted' : ''}`}>
                {parseISO(d).getDate()}
              </span>
              </Link>
              {lista.length > 0 && (
                <Link to={`/sesion/nueva?fecha=${d}`} aria-label={`Añadir sesión el ${d}`} className="mt-1 flex h-6 w-6 items-center justify-center rounded-full text-muted active:bg-surface-2">
                  <Plus size={14} strokeWidth={2.5} />
                </Link>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2 border-b border-line pb-3">
              {((eventoDia.get(d) ?? []).length > 0 || notaDia.has(d)) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(eventoDia.get(d) ?? []).map((e) => (
                    <span key={e.id} className="chip bg-primary py-1 text-primary-ink">
                      <Flag size={12} strokeWidth={3} /> {e.nombre}
                    </span>
                  ))}
                  {notaDia.has(d) && (
                    <Link to={`/dia/${d}`} className="chip max-w-full bg-surface-2 py-1 text-muted">
                      <NotebookPen size={12} strokeWidth={2.5} /> <span className="truncate">{notaDia.get(d)!.texto}</span>
                    </Link>
                  )}
                </div>
              )}
              {lista.map((s) => (
                <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} compacta />
              ))}
              {!lista.length && (
                <Link
                  to={`/sesion/nueva?fecha=${d}`}
                  aria-label={`Añadir sesión el ${d}`}
                  className="flex items-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-2.5 text-sm font-semibold text-muted"
                >
                  <Plus size={14} strokeWidth={2.5} /> Descanso · añadir sesión
                </Link>
              )}
            </div>
          </section>
        )
      })}
      {res && res.total.sesionesPlan > 0 && (
        <Link to={`/resumen?semana=${dias[0]}`} className="card flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-bold text-muted uppercase">Total semana</p>
            <p className="text-lg font-bold">
              {formatHoras(res.total.segHecho)} / {formatHoras(res.total.segPlan)}
            </p>
          </div>
          <p className="text-sm text-muted">
            {res.total.sesionesHechas}/{res.total.sesionesPlan} sesiones ›
          </p>
        </Link>
      )}
    </div>
  )
}

function VistaMes({
  dias,
  mes,
  hoy,
  porDia,
  notaDia,
  eventoDia,
  umbrales,
}: {
  dias: string[]
  mes: string
  hoy: string
  porDia: Map<string, Sesion[]>
  notaDia: Map<string, NotaDia>
  eventoDia: Map<string, Evento[]>
  umbrales?: { umbralVerde: number; umbralAmarillo: number }
}) {
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-line text-center text-[10px] font-extrabold tracking-wider text-muted">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <div key={d} className="py-1.5">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {dias.map((d) => {
          const lista = porDia.get(d) ?? []
          const fuera = d.slice(0, 7) !== mes
          const esHoy = d === hoy
          const ev = eventoDia.get(d)
          return (
            <Link key={d} to={`/dia/${d}`} className={`flex min-h-16 flex-col gap-1 border-r border-b border-line p-1 last:border-r-0 ${fuera ? 'opacity-40' : ''} ${ev ? 'bg-primary-soft' : ''}`}>
              <div className="flex items-center justify-between">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${esHoy ? 'bg-lime text-lime-ink' : ''}`}>
                  {parseISO(d).getDate()}
                </span>
                {notaDia.has(d) && <span className="text-[10px]">📝</span>}
              </div>
              {ev && <span className="truncate text-[10px] leading-tight font-extrabold">🏁 {ev[0].nombre}</span>}
              <div className="flex flex-wrap gap-0.5">
                {lista.map((s) => (
                  <span key={s.id} className="relative flex h-5 w-5 items-center justify-center rounded-md" style={{ background: `color-mix(in srgb, ${DEPORTE_INFO[s.deporte].color} 18%, transparent)`, color: DEPORTE_INFO[s.deporte].color }}>
                    <GlifoDeporte deporte={s.deporte} size={12} />
                    <span className="absolute -right-0.5 -bottom-0.5 rounded-full ring-2 ring-surface">
                      <PuntoEstado estado={estadoCumplimiento(s, hoy, umbrales)} tam={6} />
                    </span>
                  </span>
                ))}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
