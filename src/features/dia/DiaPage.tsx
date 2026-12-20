import { ChevronLeft, ChevronRight } from 'lucide-react'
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
            <button className="btn btn-secondary h-9 w-9 p-0" onClick={() => ir(-1)} aria-label="Día anterior">
              <ChevronLeft size={18} strokeWidth={2.5} />
            </button>
            <button className="btn btn-secondary h-9 w-9 p-0" onClick={() => ir(1)} aria-label="Día siguiente">
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        }
      />
      <div {...deslizar}>
        <Pagina>
          {eventos?.map((e) => (
            <div key={e.id} className="rounded-[1.5rem] bg-lime p-4 text-lime-ink">
              <p className="text-[11px] font-extrabold tracking-wider uppercase opacity-70">Evento · Prioridad {e.prioridad}</p>
              <p className="text-lg font-extrabold tracking-tight">🏁 {e.nombre}</p>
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
