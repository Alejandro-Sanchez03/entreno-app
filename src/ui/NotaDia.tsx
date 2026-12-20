import { useState } from 'react'
import { guardarNota, useNota } from '../db/repo'

/** Nota libre de un día: se edita en el sitio y se guarda al pulsar "Guardar". */
export function NotaDiaEditor({ fecha }: { fecha: string }) {
  return <Editor key={fecha} fecha={fecha} />
}

function Editor({ fecha }: { fecha: string }) {
  const nota = useNota(fecha)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')

  if (nota === undefined) return null

  if (!editando) {
    return (
      <button
        onClick={() => {
          setTexto(nota?.texto ?? '')
          setEditando(true)
        }}
        className="card flex w-full items-start gap-3 p-3 text-left"
      >
        <span className="text-lg">📝</span>
        {nota ? <p className="flex-1 text-sm whitespace-pre-wrap">{nota.texto}</p> : <p className="flex-1 text-sm text-muted">Añadir nota del día</p>}
      </button>
    )
  }
  return (
    <div className="card space-y-3 p-3">
      <textarea autoFocus rows={3} className="input" placeholder="Cómo te encuentras, viajes, molestias…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="flex justify-end gap-2">
        <button className="btn btn-secondary" onClick={() => setEditando(false)}>
          Cancelar
        </button>
        <button
          className="btn btn-primary"
          onClick={async () => {
            await guardarNota(fecha, texto)
            setEditando(false)
          }}
        >
          Guardar
        </button>
      </div>
    </div>
  )
}
