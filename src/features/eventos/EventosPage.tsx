import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { borrarEvento, guardarEvento, useEventos } from '../../db/repo'
import { diasEntre, esFechaValida, fechaLarga, textoCuentaAtras } from '../../domain/dates'
import { nuevoId } from '../../domain/plan'
import { DEPORTE_INFO } from '../../domain/sports'
import { DEPORTES, type Evento, type Prioridad } from '../../domain/types'
import { Cabecera, Confirmar, Hoja, Pagina, useHoy, Vacio } from '../../ui/comunes'
import { Campo } from '../../ui/campos'
import { GlifoDeporte } from '../../ui/iconos'

export default function EventosPage() {
  const hoy = useHoy()
  const eventos = useEventos()
  const [params] = useSearchParams()
  const fechaNuevo = params.get('nuevo')
  const [editando, setEditando] = useState<Evento | null>(() =>
    fechaNuevo && esFechaValida(fechaNuevo) ? { id: nuevoId(), nombre: '', fecha: fechaNuevo, prioridad: 'A' } : null,
  )
  const [verPasados, setVerPasados] = useState(false)

  const futuros = (eventos ?? []).filter((e) => e.fecha >= hoy)
  const pasados = (eventos ?? []).filter((e) => e.fecha < hoy).reverse()

  const nuevo = (): Evento => ({ id: nuevoId(), nombre: '', fecha: hoy, prioridad: 'A' })

  return (
    <>
      <Cabecera atras titulo="Eventos" acciones={<button className="btn btn-primary px-3 py-1.5" onClick={() => setEditando(nuevo())}>+ Nuevo</button>} />
      <Pagina>
        {eventos && !eventos.length && (
          <Vacio icono="🏁" titulo="Sin eventos">
            Añade tu próxima carrera u objetivo para ver la cuenta atrás.
          </Vacio>
        )}
        {futuros.map((e) => (
          <TarjetaEvento key={e.id} e={e} hoy={hoy} onClick={() => setEditando(e)} />
        ))}
        {pasados.length > 0 && (
          <button className="btn btn-ghost w-full" onClick={() => setVerPasados((v) => !v)}>
            {verPasados ? 'Ocultar' : 'Ver'} eventos pasados ({pasados.length})
          </button>
        )}
        {verPasados && pasados.map((e) => <TarjetaEvento key={e.id} e={e} hoy={hoy} onClick={() => setEditando(e)} />)}
      </Pagina>
      {editando && <FormEvento inicial={editando} existe={!!eventos?.some((e) => e.id === editando.id)} onCerrar={() => setEditando(null)} />}
    </>
  )
}

function TarjetaEvento({ e, hoy, onClick }: { e: Evento; hoy: string; onClick: () => void }) {
  const dias = diasEntre(hoy, e.fecha)
  return (
    <button onClick={onClick} className={`card flex w-full items-center gap-4 p-3 text-left ${dias < 0 ? 'opacity-60' : ''}`}>
      <div className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl ${e.prioridad === 'A' && dias >= 0 ? 'bg-lime text-lime-ink' : 'bg-surface-2'}`}>
        <p className="num text-2xl leading-none font-black">{Math.abs(dias)}</p>
        <p className="text-[9px] font-extrabold tracking-wider uppercase opacity-70">{dias < 0 ? 'atrás' : 'días'}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate font-extrabold tracking-tight">
          {e.deporte && e.deporte !== 'otro' ? (
            <span style={{ color: DEPORTE_INFO[e.deporte].color }}>
              <GlifoDeporte deporte={e.deporte} size={16} />
            </span>
          ) : (
            '🏁'
          )}{' '}
          {e.nombre}
        </p>
        <p className="text-sm text-muted">{fechaLarga(e.fecha)}</p>
        <p className="text-xs text-muted">{textoCuentaAtras(dias)}</p>
      </div>
      <span className={`chip h-7 w-7 justify-center p-0 ${e.prioridad === 'A' ? 'bg-primary text-primary-ink' : 'bg-surface-2 text-ink'}`}>{e.prioridad}</span>
    </button>
  )
}

function FormEvento({ inicial, existe, onCerrar }: { inicial: Evento; existe: boolean; onCerrar: () => void }) {
  const [e, setE] = useState(inicial)
  const [error, setError] = useState<string | null>(null)
  const [borrando, setBorrando] = useState(false)
  const set = (p: Partial<Evento>) => setE((x) => ({ ...x, ...p }))

  if (borrando)
    return (
      <Confirmar
        abierta
        titulo="¿Borrar evento?"
        peligro
        textoConfirmar="Borrar"
        onCancelar={() => setBorrando(false)}
        onConfirmar={async () => {
          await borrarEvento(e.id)
          onCerrar()
        }}
      >
        <p>
          Se borrará <b>{inicial.nombre}</b> ({fechaLarga(inicial.fecha)}).
        </p>
      </Confirmar>
    )

  return (
    <Hoja abierta onCerrar={onCerrar} titulo={existe ? 'Editar evento' : 'Nuevo evento'}>
      <div className="space-y-4">
        {error && <p className="rounded-xl bg-bad/10 p-3 text-sm font-semibold text-bad">{error}</p>}
        <Campo etiqueta="Nombre">
          <input className="input" value={e.nombre} placeholder="p. ej. Media maratón de Valencia" onChange={(x) => set({ nombre: x.target.value })} />
        </Campo>
        <Campo etiqueta="Fecha">
          <input className="input" type="date" value={e.fecha} onChange={(x) => set({ fecha: x.target.value })} />
        </Campo>
        <Campo etiqueta="Deporte">
          <select className="input" value={e.deporte ?? ''} onChange={(x) => set({ deporte: (x.target.value || undefined) as Evento['deporte'] })}>
            <option value="">—</option>
            {DEPORTES.map((d) => (
              <option key={d} value={d}>
                {DEPORTE_INFO[d].nombre}
              </option>
            ))}
            <option value="otro">Otro (triatlón, duatlón…)</option>
          </select>
        </Campo>
        <Campo etiqueta="Prioridad" ayuda="A: objetivo principal · B: importante · C: preparación">
          <div className="grid grid-cols-3 gap-2">
            {(['A', 'B', 'C'] as Prioridad[]).map((p) => (
              <button key={p} type="button" className={`btn ${e.prioridad === p ? 'btn-primary' : 'btn-secondary'}`} onClick={() => set({ prioridad: p })}>
                {p}
              </button>
            ))}
          </div>
        </Campo>
        <Campo etiqueta="Notas">
          <textarea className="input" rows={2} value={e.notas ?? ''} onChange={(x) => set({ notas: x.target.value || undefined })} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-secondary" onClick={onCerrar}>
            Cancelar
          </button>
          <button
            className="btn btn-primary"
            onClick={async () => {
              if (!e.nombre.trim()) return setError('Falta el nombre.')
              if (!esFechaValida(e.fecha)) return setError('Fecha no válida.')
              await guardarEvento({ ...e, nombre: e.nombre.trim() })
              onCerrar()
            }}
          >
            Guardar
          </button>
        </div>
        {existe && (
          <button className="btn btn-ghost w-full text-bad" onClick={() => setBorrando(true)}>
            Borrar evento
          </button>
        )}
      </div>
    </Hoja>
  )
}
