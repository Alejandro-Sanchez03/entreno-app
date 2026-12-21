import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { guardarPlantilla, guardarSesion, usePlantilla, useSesion } from '../../db/repo'
import { esFechaValida } from '../../domain/dates'
import { formatDistancia, formatDuracion } from '../../domain/format'
import { estimarPasos, nuevoId } from '../../domain/plan'
import type { Plantilla, Sesion } from '../../domain/types'
import { Cabecera, Pagina, useHoy } from '../../ui/comunes'
import { Campo, CampoDuracion, CampoNumero } from '../../ui/campos'
import { SelectorDeporte } from '../../ui/SelectorDeporte'
import { EditorPasos } from './EditorPasos'

/** Crear/editar una sesión del calendario (o partir de un entreno de la biblioteca con ?plantilla=). */
export default function SesionFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const existente = useSesion(id)
  const plantilla = usePlantilla(id ? undefined : (params.get('plantilla') ?? undefined))
  if (id && existente === undefined) return null
  if (id && existente === null) return <Cabecera atras titulo="Sesión no encontrada" />
  if (!id && plantilla === undefined) return null
  return <Formulario key={id ?? 'nueva'} inicial={existente ?? undefined} base={plantilla ?? undefined} modo="sesion" />
}

/** Crear/editar un entreno de la biblioteca. */
export function PlantillaFormPage() {
  const { id } = useParams()
  const existente = usePlantilla(id)
  if (id && existente === undefined) return null
  if (id && existente === null) return <Cabecera atras titulo="Entreno no encontrado" />
  return <Formulario key={id ?? 'nueva'} inicial={existente ? { ...existente, fecha: '' } : undefined} modo="plantilla" />
}

function Formulario({ inicial, base, modo }: { inicial?: Sesion; base?: Plantilla; modo: 'sesion' | 'plantilla' }) {
  const hoy = useHoy()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const fechaParam = params.get('fecha')
  const [s, setS] = useState<Sesion>(
    () =>
      inicial ?? {
        deporte: 'carrera',
        titulo: '',
        pasos: [],
        ...(base ? JSON.parse(JSON.stringify(base)) : {}),
        id: nuevoId(),
        fecha: fechaParam && esFechaValida(fechaParam) ? fechaParam : hoy,
        creado: new Date().toISOString(),
        actualizado: new Date().toISOString(),
      },
  )
  const [error, setError] = useState<string | null>(null)
  const set = (p: Partial<Sesion>) => setS((x) => ({ ...x, ...p }))
  const est = estimarPasos(s.pasos, s.deporte)
  const natacion = s.deporte === 'natacion'

  async function guardar() {
    if (!s.titulo.trim()) return setError('Ponle un título.')
    if (modo === 'sesion' && !esFechaValida(s.fecha)) return setError('La fecha no es válida.')
    const limpia: Sesion = { ...s, titulo: s.titulo.trim(), descripcion: s.descripcion?.trim() || undefined }
    if (!limpia.duracionPlanSeg) delete limpia.duracionPlanSeg
    if (!limpia.distanciaPlanM) delete limpia.distanciaPlanM
    if (!limpia.descripcion) delete limpia.descripcion
    if (modo === 'plantilla') {
      const { id, deporte, titulo, descripcion, pasos, duracionPlanSeg, distanciaPlanM, creado, actualizado } = limpia
      await guardarPlantilla({ id, deporte, titulo, pasos, creado, actualizado, ...(descripcion ? { descripcion } : {}), ...(duracionPlanSeg ? { duracionPlanSeg } : {}), ...(distanciaPlanM ? { distanciaPlanM } : {}) })
      nav(`/biblioteca/${id}`, { replace: true })
      return
    }
    await guardarSesion(limpia)
    nav(`/sesion/${s.id}`, { replace: true })
  }

  return (
    <>
      <Cabecera atras titulo={modo === 'plantilla' ? (inicial ? 'Editar entreno' : 'Nuevo entreno') : inicial ? 'Editar sesión' : 'Nueva sesión'} subtitulo={modo === 'plantilla' ? 'Biblioteca' : base ? `A partir de «${base.titulo}»` : undefined} acciones={<button className="btn btn-primary px-3 py-1.5" onClick={guardar}>Guardar</button>} />
      <Pagina>
        {error && <p className="rounded-xl bg-bad/10 p-3 text-sm font-semibold text-bad">{error}</p>}
        <SelectorDeporte valor={s.deporte} onChange={(deporte) => set({ deporte })} />
        <Campo etiqueta="Título">
          <input className="input" value={s.titulo} placeholder="p. ej. Rodaje suave, Series 6×1 km" onChange={(e) => set({ titulo: e.target.value })} />
        </Campo>
        {modo === 'sesion' && (
          <Campo etiqueta="Fecha">
            <input className="input" type="date" value={s.fecha} onChange={(e) => set({ fecha: e.target.value })} />
          </Campo>
        )}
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
          {modo === 'plantilla' ? 'Guardar en la biblioteca' : 'Guardar sesión'}
        </button>
      </Pagina>
    </>
  )
}
