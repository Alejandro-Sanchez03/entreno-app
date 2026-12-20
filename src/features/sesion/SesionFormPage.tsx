import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { guardarSesion, useSesion } from '../../db/repo'
import { esFechaValida } from '../../domain/dates'
import { formatDistancia, formatDuracion } from '../../domain/format'
import { estimarPasos, nuevoId } from '../../domain/plan'
import { DEPORTE_INFO } from '../../domain/sports'
import { DEPORTES, type Sesion } from '../../domain/types'
import { Cabecera, Pagina, useHoy } from '../../ui/comunes'
import { Campo, CampoDuracion, CampoNumero } from '../../ui/campos'
import { EditorPasos } from './EditorPasos'
import { GlifoDeporte } from '../../ui/iconos'

export default function SesionFormPage() {
  const { id } = useParams()
  const existente = useSesion(id)
  if (id && existente === undefined) return null
  if (id && existente === null) return <Cabecera atras titulo="Sesión no encontrada" />
  return <Formulario key={id ?? 'nueva'} inicial={existente ?? undefined} />
}

function Formulario({ inicial }: { inicial?: Sesion }) {
  const hoy = useHoy()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const fechaParam = params.get('fecha')
  const [s, setS] = useState<Sesion>(
    () =>
      inicial ?? {
        id: nuevoId(),
        fecha: fechaParam && esFechaValida(fechaParam) ? fechaParam : hoy,
        deporte: 'carrera',
        titulo: '',
        pasos: [],
        creado: new Date().toISOString(),
        actualizado: new Date().toISOString(),
      },
  )
  const [error, setError] = useState<string | null>(null)
  const set = (p: Partial<Sesion>) => setS((x) => ({ ...x, ...p }))
  const est = estimarPasos(s.pasos, s.deporte)
  const natacion = s.deporte === 'natacion'

  async function guardar() {
    if (!s.titulo.trim()) return setError('Ponle un título a la sesión.')
    if (!esFechaValida(s.fecha)) return setError('La fecha no es válida.')
    const limpia: Sesion = { ...s, titulo: s.titulo.trim(), descripcion: s.descripcion?.trim() || undefined }
    if (!limpia.duracionPlanSeg) delete limpia.duracionPlanSeg
    if (!limpia.distanciaPlanM) delete limpia.distanciaPlanM
    if (!limpia.descripcion) delete limpia.descripcion
    await guardarSesion(limpia)
    nav(`/sesion/${s.id}`, { replace: true })
  }

  return (
    <>
      <Cabecera atras titulo={inicial ? 'Editar sesión' : 'Nueva sesión'} acciones={<button className="btn btn-primary px-3 py-1.5" onClick={guardar}>Guardar</button>} />
      <Pagina>
        {error && <p className="rounded-xl bg-bad/10 p-3 text-sm font-semibold text-bad">{error}</p>}
        <div className="grid grid-cols-4 gap-2">
          {DEPORTES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => set({ deporte: d })}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-bold ${s.deporte === d ? 'border-transparent ring-2' : 'border-line bg-surface'}`}
              style={s.deporte === d ? { background: `color-mix(in srgb, ${DEPORTE_INFO[d].color} 18%, transparent)`, ['--tw-ring-color' as string]: DEPORTE_INFO[d].color } : undefined}
            >
              <span style={{ color: DEPORTE_INFO[d].color }}>
                <GlifoDeporte deporte={d} size={24} />
              </span>
              {DEPORTE_INFO[d].nombre}
            </button>
          ))}
        </div>
        <Campo etiqueta="Título">
          <input className="input" value={s.titulo} placeholder="p. ej. Rodaje suave, Series 6×1 km" onChange={(e) => set({ titulo: e.target.value })} />
        </Campo>
        <Campo etiqueta="Fecha">
          <input className="input" type="date" value={s.fecha} onChange={(e) => set({ fecha: e.target.value })} />
        </Campo>
        <Campo etiqueta="Descripción">
          <textarea className="input" rows={2} value={s.descripcion ?? ''} placeholder="Objetivo de la sesión, indicaciones…" onChange={(e) => set({ descripcion: e.target.value })} />
        </Campo>

        <section className="space-y-2">
          <h2 className="label">Pasos</h2>
          <EditorPasos pasos={s.pasos} onChange={(pasos) => set({ pasos })} deporte={s.deporte} />
          {(est.seg > 0 || est.m > 0) && (
            <p className="text-sm text-muted">
              Según los pasos:{' '}
              {[
                est.seg ? (est.segIncompleto ? `más de ${formatDuracion(est.seg)}` : formatDuracion(est.seg)) : null,
                est.m ? (est.mIncompleto ? `más de ${formatDistancia(est.m, s.deporte)}` : formatDistancia(est.m, s.deporte)) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </section>

        <section className="card space-y-3 p-4">
          <p className="text-sm text-muted">Totales planificados. Déjalos vacíos para usar lo calculado a partir de los pasos.</p>
          <Campo etiqueta="Duración">
            <CampoDuracion segundos={false} valor={s.duracionPlanSeg} onChange={(v) => set({ duracionPlanSeg: v || undefined })} />
          </Campo>
          {s.deporte !== 'fuerza' && (
            <Campo etiqueta={natacion ? 'Distancia (m)' : 'Distancia (km)'}>
              <CampoNumero
                decimales={!natacion}
                valor={s.distanciaPlanM != null ? (natacion ? s.distanciaPlanM : s.distanciaPlanM / 1000) : undefined}
                onChange={(v) => set({ distanciaPlanM: v ? (natacion ? v : Math.round(v * 1000)) : undefined })}
              />
            </Campo>
          )}
        </section>

        <button className="btn btn-primary w-full" onClick={guardar}>
          Guardar sesión
        </button>
      </Pagina>
    </>
  )
}
