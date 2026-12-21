import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { guardarSesion, useAjustes, useSesion } from '../../db/repo'
import { esFechaValida } from '../../domain/dates'
import { nuevoId } from '../../domain/plan'
import { DEPORTE_INFO } from '../../domain/sports'
import type { Sesion } from '../../domain/types'
import { Cabecera, Pagina, useHoy } from '../../ui/comunes'
import { Campo } from '../../ui/campos'
import { SelectorDeporte } from '../../ui/SelectorDeporte'
import { AvisoCarga, CamposRealizado, realizadoLimpio, type DatosRealizado } from '../sesion/MarcarHecha'

/** Registrar (o editar) una actividad hecha sin haberla planificado. */
export default function ActividadPage() {
  const { id } = useParams()
  const existente = useSesion(id)
  if (id && existente === undefined) return null
  if (id && existente === null) return <Cabecera atras titulo="Actividad no encontrada" />
  return <Formulario key={id ?? 'nueva'} inicial={existente ?? undefined} />
}

function Formulario({ inicial }: { inicial?: Sesion }) {
  const hoy = useHoy()
  const ajustes = useAjustes()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const f = params.get('fecha')
  const [s, setS] = useState<Sesion>(
    () =>
      inicial ?? {
        id: nuevoId(),
        fecha: f && esFechaValida(f) ? f : hoy,
        deporte: 'carrera',
        titulo: '',
        pasos: [],
        libre: true,
        creado: new Date().toISOString(),
        actualizado: new Date().toISOString(),
      },
  )
  const [r, setR] = useState<DatosRealizado>(() => ({ ...inicial?.realizado, notas: inicial?.realizado?.notas ?? '' }))
  const [error, setError] = useState<string | null>(null)

  async function guardar() {
    if (!esFechaValida(s.fecha)) return setError('La fecha no es válida.')
    if (!r.duracionSeg && !r.distanciaM) return setError('Indica al menos el tiempo o la distancia.')
    await guardarSesion({ ...s, titulo: s.titulo.trim() || DEPORTE_INFO[s.deporte].nombre, realizado: realizadoLimpio(r) })
    nav(`/sesion/${s.id}`, { replace: true })
  }

  const simulada: Sesion = { ...s, realizado: { ...r, hecho: true, registrado: '' } }

  return (
    <>
      <Cabecera atras titulo={inicial ? 'Editar actividad' : 'Registrar actividad'} subtitulo="Hecha sin planificar" acciones={<button className="btn btn-primary px-3 py-1.5" onClick={guardar}>Guardar</button>} />
      <Pagina>
        {error && <p className="rounded-xl bg-bad/10 p-3 text-sm font-semibold text-bad">{error}</p>}
        <SelectorDeporte valor={s.deporte} onChange={(deporte) => setS((x) => ({ ...x, deporte }))} />
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Título">
            <input className="input" value={s.titulo} placeholder={DEPORTE_INFO[s.deporte].nombre} onChange={(e) => setS((x) => ({ ...x, titulo: e.target.value }))} />
          </Campo>
          <Campo etiqueta="Fecha">
            <input className="input" type="date" value={s.fecha} onChange={(e) => setS((x) => ({ ...x, fecha: e.target.value }))} />
          </Campo>
        </div>
        <CamposRealizado r={r} set={(p) => setR((x) => ({ ...x, ...p }))} deporte={s.deporte} extra={<AvisoCarga s={simulada} ajustes={ajustes} />} />
        <button className="btn btn-primary w-full" onClick={guardar}>
          Guardar actividad
        </button>
      </Pagina>
    </>
  )
}
