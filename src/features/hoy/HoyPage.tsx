import { ChevronRight, Flag, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAjustes, useEventos, useMetricasRango, useSesionesRango } from '../../db/repo'
import { ESTADO_INFO, estadoCumplimiento, type Estado } from '../../domain/compliance'
import { addDays, diaLargo, diasEntre, diasSemana, fechaLarga, inicioSemana } from '../../domain/dates'
import { formatHoras } from '../../domain/format'
import { resumenSemana } from '../../domain/summary'
import type { Sesion } from '../../domain/types'
import { Anillo } from '../../ui/Anillo'
import { Pagina, useHoy, Vacio } from '../../ui/comunes'
import { TarjetaComoLlegas } from '../../ui/metricas'
import { NotaDiaEditor } from '../../ui/NotaDia'
import { TarjetaSesion } from '../../ui/sesion'

function saludo(): string {
  const h = new Date().getHours()
  if (h < 6) return 'Buenas noches'
  if (h < 14) return 'Buenos días'
  if (h < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

const PRIORIDAD_ESTADO: Estado[] = ['rojo', 'amarillo', 'pendiente', 'verde']

export default function HoyPage() {
  const hoy = useHoy()
  const manana = addDays(hoy, 1)
  const lunes = inicioSemana(hoy)
  const ajustes = useAjustes()
  const eventos = useEventos()
  const semana = useSesionesRango(lunes, addDays(lunes, 6))
  const manianaSes = useSesionesRango(manana, manana)
  const metricas = useMetricasRango(addDays(hoy, -7), hoy)

  const deHoy = semana?.filter((s) => s.fecha === hoy) ?? []
  const proximos = (eventos ?? []).filter((e) => e.fecha >= hoy)
  const proximo = proximos[0]
  const res = semana && ajustes ? resumenSemana(semana, lunes, hoy, ajustes) : null
  const [diaSem, ...resto] = diaLargo(hoy).split(', ')

  return (
    <>
      <header className="pt-safe mx-auto flex max-w-xl items-end justify-between px-4 pt-6 pb-1">
        <div>
          <p className="text-sm font-semibold text-muted">{saludo()} 👋</p>
          <h1 className="text-[34px] leading-none font-extrabold tracking-tight">{diaSem}</h1>
          <p className="mt-1 text-lg font-bold text-muted">{resto.join(', ')}</p>
        </div>
        <Link to={`/sesion/nueva?fecha=${hoy}`} aria-label="Nueva sesión" className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-ink shadow-lg active:scale-95">
          <Plus size={22} strokeWidth={2.6} />
        </Link>
      </header>
      <Pagina>
        {res && res.total.sesionesPlan > 0 && <TarjetaSemana semana={semana!} lunes={lunes} hoy={hoy} res={res} umbrales={ajustes} />}

        {proximo && (
          <Link to="/eventos" className="flex items-center gap-4 rounded-[1.5rem] bg-lime p-4 text-lime-ink active:scale-[0.99]">
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-lime-ink text-lime">
              <span className="num text-2xl leading-none font-black">{diasEntre(hoy, proximo.fecha)}</span>
              <span className="text-[9px] font-extrabold tracking-wider uppercase">días</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[11px] font-extrabold tracking-wider uppercase opacity-70">
                <Flag size={12} strokeWidth={3} /> Próximo objetivo · {proximo.prioridad}
              </p>
              <p className="truncate text-lg font-extrabold tracking-tight">{proximo.nombre}</p>
              <p className="text-sm font-medium opacity-75">
                {fechaLarga(proximo.fecha)}
                {proximos.length > 1 && ` · +${proximos.length - 1} más`}
              </p>
            </div>
            <ChevronRight size={20} />
          </Link>
        )}

        <TarjetaComoLlegas hoy={hoy} metricas={metricas} />

        <section className="space-y-2.5">
          <h2 className="titulo-seccion px-1">Entreno de hoy</h2>
          {semana === undefined ? null : deHoy.length ? (
            deHoy.map((s) => <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} />)
          ) : (
            <Vacio icono="🛌" titulo="Día libre">
              Descansa, o{' '}
              <Link className="enlace" to={`/sesion/nueva?fecha=${hoy}`}>
                añade una sesión
              </Link>
              .
            </Vacio>
          )}
        </section>

        <NotaDiaEditor fecha={hoy} />

        {!!manianaSes?.length && (
          <section className="space-y-2.5">
            <h2 className="titulo-seccion px-1">Mañana</h2>
            {manianaSes.map((s) => (
              <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} compacta />
            ))}
          </section>
        )}

        {semana !== undefined && !semana.length && !eventos?.length && (
          <section className="hero space-y-3 p-5">
            <p className="text-xl font-extrabold tracking-tight">Empieza aquí</p>
            <p className="text-sm text-white/70">Carga tu plan, crea tus sesiones o configura tus zonas de FC.</p>
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
              <Link to="/importar" className="rounded-2xl bg-white/10 px-2 py-3">
                📥<br />Importar plan
              </Link>
              <Link to="/calendario" className="rounded-2xl bg-white/10 px-2 py-3">
                📅<br />Calendario
              </Link>
              <Link to="/ajustes" className="rounded-2xl bg-lime px-2 py-3 text-lime-ink">
                ❤️<br />Zonas FC
              </Link>
            </div>
          </section>
        )}
      </Pagina>
    </>
  )
}

function TarjetaSemana({
  semana,
  lunes,
  hoy,
  res,
  umbrales,
}: {
  semana: Sesion[]
  lunes: string
  hoy: string
  res: ReturnType<typeof resumenSemana>
  umbrales?: { umbralVerde: number; umbralAmarillo: number }
}) {
  const pct = res.total.segPlan ? res.total.segHecho / res.total.segPlan : 0
  return (
    <Link to="/resumen" className="hero block p-5 active:scale-[0.99]">
      <div className="flex items-center gap-5">
        <Anillo valor={pct}>
          <span className="num text-2xl font-black">{Math.round(pct * 100)}%</span>
          <span className="text-[9px] font-bold tracking-wider text-white/60 uppercase">semana</span>
        </Anillo>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold tracking-wider text-white/60 uppercase">Esta semana</p>
          <p className="num text-3xl leading-tight font-black">{formatHoras(res.total.segHecho)}</p>
          <p className="num text-sm text-white/70">
            de {formatHoras(res.total.segPlan)} · {res.total.sesionesHechas}/{res.total.sesionesPlan} sesiones
          </p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1.5">
        {diasSemana(lunes).map((d) => {
          const del = semana.filter((s) => s.fecha === d)
          const estados = del.map((s) => estadoCumplimiento(s, hoy, umbrales))
          const peor = PRIORIDAD_ESTADO.find((e) => estados.includes(e))
          const esHoy = d === hoy
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              <span className={`text-[10px] font-bold ${esHoy ? 'text-lime' : 'text-white/50'}`}>{'LMXJVSD'[diasSemana(lunes).indexOf(d)]}</span>
              <span
                className={`h-2.5 w-full rounded-full ${esHoy ? 'ring-2 ring-lime ring-offset-2 ring-offset-hero' : ''}`}
                style={{ background: peor ? (peor === 'pendiente' ? 'rgb(255 255 255 / 0.25)' : ESTADO_INFO[peor].color) : 'rgb(255 255 255 / 0.08)' }}
              />
            </div>
          )
        })}
      </div>
    </Link>
  )
}
