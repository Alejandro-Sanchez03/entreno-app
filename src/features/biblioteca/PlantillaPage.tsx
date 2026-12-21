import { CalendarPlus, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { borrarPlantilla, guardarSesion, useAjustes, usePlantilla } from '../../db/repo'
import { cargaPlanificada } from '../../domain/carga'
import { diaLargo, esFechaValida } from '../../domain/dates'
import { formatDistancia, formatDuracion } from '../../domain/format'
import { distanciaPlan, duracionPlan, nuevoId } from '../../domain/plan'
import { DEPORTE_INFO } from '../../domain/sports'
import { Cabecera, Confirmar, Pagina, useHoy, Vacio } from '../../ui/comunes'
import { Campo } from '../../ui/campos'
import { GlifoDeporte } from '../../ui/iconos'
import { ListaPasos, PerfilIntensidad } from '../../ui/sesion'
import { comoSesion } from './BibliotecaPage'

export default function PlantillaPage() {
  const { id } = useParams()
  const p = usePlantilla(id)
  const ajustes = useAjustes()
  const hoy = useHoy()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const f = params.get('fecha')
  const [fecha, setFecha] = useState(f && esFechaValida(f) ? f : hoy)
  const [borrando, setBorrando] = useState(false)

  if (p === undefined) return null
  if (p === null)
    return (
      <>
        <Cabecera atras titulo="Biblioteca" />
        <Pagina>
          <Vacio icono="🤷" titulo="Este entreno no existe" />
        </Pagina>
      </>
    )

  const s = comoSesion(p)
  const info = DEPORTE_INFO[p.deporte]
  const carga = cargaPlanificada(s, ajustes)

  async function anadir() {
    if (!esFechaValida(fecha)) return
    const ahora = new Date().toISOString()
    const nueva = { ...JSON.parse(JSON.stringify(p)), id: nuevoId(), fecha, creado: ahora, actualizado: ahora }
    await guardarSesion(nueva)
    nav(`/sesion/${nueva.id}`, { replace: true })
  }

  return (
    <>
      <Cabecera
        atras
        titulo={p.titulo}
        subtitulo={`Biblioteca · ${info.nombre}`}
        acciones={
          <Link to={`/biblioteca/${p.id}/editar`} className="btn btn-ghost px-2" aria-label="Editar">
            <Pencil size={18} />
          </Link>
        }
      />
      <Pagina>
        <section
          className="hero space-y-4 p-5"
          style={{ background: `radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, ${info.color} 45%, transparent), transparent 60%), linear-gradient(150deg, var(--color-hero), var(--color-hero-2))` }}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: info.color }}>
            <GlifoDeporte deporte={p.deporte} size={26} />
          </span>
          <div className="grid grid-cols-3 gap-3">
            <Cifra etiqueta="Duración" valor={formatDuracion(duracionPlan(s))} />
            <Cifra etiqueta="Distancia" valor={formatDistancia(distanciaPlan(s), p.deporte)} />
            <Cifra etiqueta="Carga" valor={carga ? `≈${carga}` : '–'} />
          </div>
          {p.pasos.length > 0 && (
            <div className="rounded-xl bg-white/5 p-2">
              <PerfilIntensidad pasos={p.pasos} deporte={p.deporte} ajustes={ajustes} alto={56} mini />
            </div>
          )}
          {p.descripcion && <p className="text-sm whitespace-pre-wrap text-white/80">{p.descripcion}</p>}
        </section>

        <section className="card space-y-3 p-4">
          <Campo etiqueta="Añadir al calendario el día">
            <input className="input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Campo>
          <button className="btn btn-lima w-full" onClick={anadir} disabled={!esFechaValida(fecha)}>
            <CalendarPlus size={18} strokeWidth={2.5} /> Añadir el {esFechaValida(fecha) ? diaLargo(fecha).toLowerCase() : '…'}
          </button>
        </section>

        <section className="space-y-2">
          <h2 className="titulo-seccion px-1">Pasos</h2>
          {p.pasos.length ? <ListaPasos pasos={p.pasos} deporte={p.deporte} ajustes={ajustes} /> : <p className="text-sm text-muted">Sin pasos detallados.</p>}
        </section>

        <button className="btn btn-ghost w-full text-bad" onClick={() => setBorrando(true)}>
          <Trash2 size={16} /> Borrar de la biblioteca
        </button>
      </Pagina>
      <Confirmar
        abierta={borrando}
        titulo="¿Borrar este entreno de la biblioteca?"
        peligro
        textoConfirmar="Borrar"
        onCancelar={() => setBorrando(false)}
        onConfirmar={async () => {
          await borrarPlantilla(p.id)
          nav('/biblioteca', { replace: true })
        }}
      >
        <p>
          Se borrará <b>{p.titulo}</b> de la biblioteca. Las sesiones que ya añadiste al calendario no cambian.
        </p>
      </Confirmar>
    </>
  )
}

function Cifra({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-extrabold tracking-wider text-white/50 uppercase">{etiqueta}</p>
      <p className="num truncate text-2xl leading-tight font-black">{valor}</p>
    </div>
  )
}
