import { ChevronRight, FileJson, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAjustes, usePlantillas } from '../../db/repo'
import { cargaPlanificada } from '../../domain/carga'
import { diaLargo, esFechaValida } from '../../domain/dates'
import { DEPORTE_INFO } from '../../domain/sports'
import { DEPORTES, type Deporte, type Plantilla, type Sesion } from '../../domain/types'
import { Cabecera, IconoDeporte, Pagina, Segmentado, Vacio } from '../../ui/comunes'
import { PerfilIntensidad, resumenPlan } from '../../ui/sesion'

export const comoSesion = (p: Plantilla): Sesion => ({ ...p, fecha: '' })

type Pestana = 'entrenos' | 'planes'

export default function BibliotecaPage() {
  const [params, setParams] = useSearchParams()
  const f = params.get('fecha')
  const fecha = f && esFechaValida(f) ? f : null
  const pestana: Pestana = params.get('ver') === 'planes' ? 'planes' : 'entrenos'
  const plantillas = usePlantillas()
  const ajustes = useAjustes()
  const [texto, setTexto] = useState('')
  const [deporte, setDeporte] = useState<Deporte | 'todos'>('todos')

  const q = texto.trim().toLowerCase()
  const lista = (plantillas ?? [])
    .filter((p) => deporte === 'todos' || p.deporte === deporte)
    .filter((p) => !q || p.titulo.toLowerCase().includes(q) || p.descripcion?.toLowerCase().includes(q))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'))
  const presentes = DEPORTES.filter((d) => plantillas?.some((p) => p.deporte === d))

  return (
    <>
      <Cabecera
        titulo="Biblioteca"
        acciones={
          <Link to="/biblioteca/nueva" className="btn btn-primary h-9 px-3 py-0">
            <Plus size={16} strokeWidth={2.6} /> Nuevo
          </Link>
        }
      />
      <Pagina>
        {fecha && (
          <div className="flex items-center gap-2 rounded-2xl bg-lime px-4 py-3 text-sm font-bold text-lime-ink">
            <span className="flex-1">Elige un entreno para el {diaLargo(fecha).toLowerCase()}</span>
            <button className="text-xs underline" onClick={() => setParams({}, { replace: true })}>
              Cancelar
            </button>
          </div>
        )}
        <div className="flex justify-center">
          <Segmentado
            opciones={[
              { id: 'entrenos', nombre: 'Entrenos' },
              { id: 'planes', nombre: 'Planes' },
            ]}
            valor={pestana}
            onChange={(v) => setParams({ ...(fecha ? { fecha } : {}), ...(v === 'planes' ? { ver: 'planes' } : {}) }, { replace: true })}
          />
        </div>

        {pestana === 'entrenos' ? (
          <>
            {!!plantillas?.length && (
              <>
                <label className="flex items-center gap-2 rounded-full bg-surface-2 px-4 py-2.5">
                  <Search size={18} className="text-muted" />
                  <input className="w-full bg-transparent outline-none" placeholder="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} />
                </label>
                {presentes.length > 1 && (
                  <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4">
                    {(['todos', ...presentes] as const).map((d) => (
                      <button key={d} onClick={() => setDeporte(d)} className={`chip shrink-0 px-3 py-1.5 ${deporte === d ? 'bg-primary text-primary-ink' : 'bg-surface-2'}`}>
                        {d === 'todos' ? 'Todos' : DEPORTE_INFO[d].nombre}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            {plantillas && !plantillas.length && (
              <Vacio icono="📚" titulo="Tu biblioteca está vacía">
                Crea un entreno con <b>+ Nuevo</b>, o abre cualquier sesión del calendario y pulsa <b>Guardar en biblioteca</b>.
              </Vacio>
            )}
            {!!plantillas?.length && !lista.length && <p className="text-center text-sm text-muted">Nada coincide con la búsqueda.</p>}
            <ul className="space-y-2">
              {lista.map((p) => {
                const s = comoSesion(p)
                const carga = cargaPlanificada(s, ajustes)
                return (
                  <li key={p.id}>
                    <Link to={`/biblioteca/${p.id}${fecha ? `?fecha=${fecha}` : ''}`} className="card flex items-center gap-3 p-3.5 active:scale-[0.99]">
                      <IconoDeporte deporte={p.deporte} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold tracking-tight">{p.titulo}</p>
                        <p className="num truncate text-xs text-muted">
                          {resumenPlan(s)}
                          {carga ? ` · ≈${carga} de carga` : ''}
                        </p>
                        {p.pasos.length > 0 && (
                          <div className="mt-1.5">
                            <PerfilIntensidad pasos={p.pasos} deporte={p.deporte} ajustes={ajustes} alto={14} mini />
                          </div>
                        )}
                      </div>
                      <ChevronRight size={18} className="text-muted" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </>
        ) : (
          <>
            <Link to="/importar" className="card flex items-center gap-3 p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary dark:text-lime">
                <FileJson size={22} />
              </span>
              <div className="flex-1">
                <p className="font-extrabold tracking-tight">Importar un plan</p>
                <p className="text-sm text-muted">Carga semanas de sesiones, eventos y notas desde un archivo JSON. Antes de aplicar nada verás los cambios.</p>
              </div>
              <ChevronRight size={18} className="text-muted" />
            </Link>
            <section className="hero space-y-2 p-5 text-sm text-white/75">
              <p className="text-base font-extrabold text-lime">¿Cómo consigo un plan?</p>
              <p>Pídeme tu plan (por ejemplo, para la media maratón) y te lo preparo en el formato de la app. Lo importas aquí y aparece en el calendario.</p>
            </section>
          </>
        )}
      </Pagina>
    </>
  )
}
