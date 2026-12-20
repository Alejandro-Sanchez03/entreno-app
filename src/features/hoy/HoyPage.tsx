import { Link } from 'react-router-dom'
import { useAjustes, useEventos, useMetricasRango, useSesionesRango } from '../../db/repo'
import { addDays, diaLargo, diasEntre, fechaLarga, inicioSemana } from '../../domain/dates'
import { formatHoras } from '../../domain/format'
import { resumenSemana } from '../../domain/summary'
import { Cabecera, Pagina, useHoy, Vacio } from '../../ui/comunes'
import { TarjetaComoLlegas } from '../../ui/metricas'
import { NotaDiaEditor } from '../../ui/NotaDia'
import { TarjetaSesion } from '../../ui/sesion'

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

  return (
    <>
      <Cabecera titulo="Hoy" subtitulo={diaLargo(hoy)} acciones={<Link to={`/sesion/nueva?fecha=${hoy}`} className="btn btn-ghost px-2 text-2xl" aria-label="Nueva sesión">+</Link>} />
      <Pagina>
        {proximo && (
          <Link to="/eventos" className="card block overflow-hidden">
            <div className="flex items-center gap-4 bg-primary p-4 text-primary-ink">
              <div className="text-center">
                <p className="text-4xl leading-none font-black">{diasEntre(hoy, proximo.fecha)}</p>
                <p className="text-xs font-semibold uppercase opacity-80">días</p>
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{proximo.nombre}</p>
                <p className="text-sm opacity-90">
                  {fechaLarga(proximo.fecha)} · Prioridad {proximo.prioridad}
                </p>
              </div>
            </div>
            {proximos.length > 1 && <p className="px-4 py-2 text-xs text-muted">+{proximos.length - 1} eventos más</p>}
          </Link>
        )}

        <TarjetaComoLlegas hoy={hoy} metricas={metricas} />

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-muted uppercase">Sesiones de hoy</h2>
          {semana === undefined ? null : deHoy.length ? (
            deHoy.map((s) => <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} />)
          ) : (
            <Vacio icono="🛌" titulo="Hoy no hay nada planificado">
              Día de descanso, o <Link className="text-primary underline" to={`/sesion/nueva?fecha=${hoy}`}>añade una sesión</Link>.
            </Vacio>
          )}
        </section>

        <NotaDiaEditor fecha={hoy} />

        {!!manianaSes?.length && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-muted uppercase">Mañana</h2>
            {manianaSes.map((s) => (
              <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} compacta />
            ))}
          </section>
        )}

        {res && res.total.sesionesPlan > 0 && (
          <Link to="/resumen" className="card block p-4">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-bold text-muted uppercase">Esta semana</h2>
              <span className="text-sm text-muted">
                {res.total.sesionesHechas}/{res.total.sesionesPlan} sesiones
              </span>
            </div>
            <p className="text-2xl font-bold">
              {formatHoras(res.total.segHecho)} <span className="text-base font-normal text-muted">de {formatHoras(res.total.segPlan)}</span>
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (res.total.segHecho / Math.max(1, res.total.segPlan)) * 100)}%` }} />
            </div>
          </Link>
        )}

        {semana !== undefined && !semana.length && !eventos?.length && (
          <Vacio icono="👋" titulo="Empieza aquí">
            <p>
              <Link className="text-primary underline" to="/importar">Importa tu plan</Link> desde un JSON, crea sesiones a mano desde el{' '}
              <Link className="text-primary underline" to="/calendario">calendario</Link> o configura tus{' '}
              <Link className="text-primary underline" to="/ajustes">zonas de FC</Link>.
            </p>
          </Vacio>
        )}
      </Pagina>
    </>
  )
}
