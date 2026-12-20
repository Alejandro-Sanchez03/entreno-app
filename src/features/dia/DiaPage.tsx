import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAjustes, useEventos, useSesionesRango } from '../../db/repo'
import { addDays, diaLargo, diasEntre, esFechaValida, inicioSemana, textoCuentaAtras } from '../../domain/dates'
import { Cabecera, Pagina, useDeslizar, useHoy, Vacio } from '../../ui/comunes'
import { NotaDiaEditor } from '../../ui/NotaDia'
import { TarjetaSesion } from '../../ui/sesion'

export default function DiaPage() {
  const { fecha: f } = useParams()
  const hoy = useHoy()
  const fecha = f && esFechaValida(f) ? f : hoy
  const nav = useNavigate()
  const sesiones = useSesionesRango(fecha, fecha)
  const eventos = useEventos()?.filter((e) => e.fecha === fecha)
  const ajustes = useAjustes()
  const ir = (n: number) => nav(`/dia/${addDays(fecha, n)}`, { replace: true })
  const deslizar = useDeslizar(
    () => ir(1),
    () => ir(-1),
  )

  return (
    <>
      <Cabecera
        atras
        titulo={diaLargo(fecha)}
        subtitulo={fecha === hoy ? 'Hoy' : textoCuentaAtras(diasEntre(hoy, fecha)).replace('Faltan', 'Dentro de')}
        acciones={
          <div className="flex gap-1">
            <button className="btn btn-secondary px-3 py-1.5" onClick={() => ir(-1)} aria-label="Día anterior">
              ‹
            </button>
            <button className="btn btn-secondary px-3 py-1.5" onClick={() => ir(1)} aria-label="Día siguiente">
              ›
            </button>
          </div>
        }
      />
      <div {...deslizar}>
        <Pagina>
          {eventos?.map((e) => (
            <div key={e.id} className="card bg-primary p-4 text-primary-ink">
              <p className="text-xs font-bold uppercase opacity-80">Evento · Prioridad {e.prioridad}</p>
              <p className="text-lg font-bold">🏁 {e.nombre}</p>
            </div>
          ))}
          <section className="space-y-2">
            {sesiones?.length
              ? sesiones.map((s) => <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} />)
              : sesiones && <Vacio icono="🛌" titulo="Sin sesiones planificadas" />}
            <Link to={`/sesion/nueva?fecha=${fecha}`} className="btn btn-secondary w-full">
              + Añadir sesión
            </Link>
          </section>
          <NotaDiaEditor fecha={fecha} />
          <Link to={`/calendario?vista=semana&fecha=${inicioSemana(fecha)}`} className="btn btn-ghost w-full">
            Ver semana en el calendario
          </Link>
        </Pagina>
      </div>
    </>
  )
}
