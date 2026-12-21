import { useState } from 'react'
import type { DatosCompletos } from '../../db/db'
import { borrarCopia, borrarTodo, leerTodo, restaurarDatos, serializarCopia, useCopias, validarCopia } from '../../db/repo'
import { hoyISO } from '../../domain/dates'
import { Cabecera, Confirmar, descargar, Pagina } from '../../ui/comunes'

const fmtFechaHora = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' })

function Conteo({ d }: { d: DatosCompletos }) {
  const hechas = d.sesiones.filter((s) => s.realizado?.hecho).length
  return (
    <span>
      {d.sesiones.length} sesiones ({hechas} hechas) · {d.eventos.length} eventos · {d.notas.length} notas · {d.metricas?.length ?? 0} días de métricas · {d.plantillas?.length ?? 0} entrenos de biblioteca{d.ajustes ? ' · ajustes' : ''}
    </span>
  )
}

export default function CopiaPage() {
  const copias = useCopias()
  const [pendiente, setPendiente] = useState<{ datos: DatosCompletos; actual: DatosCompletos; origen: string } | null>(null)
  const [borrandoTodo, setBorrandoTodo] = useState(false)
  const [confirmTexto, setConfirmTexto] = useState('')
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function prepararRestaurar(datos: DatosCompletos, origen: string) {
    setPendiente({ datos, actual: await leerTodo(), origen })
  }

  return (
    <>
      <Cabecera atras titulo="Copia de seguridad" />
      <Pagina>
        {mensaje && <p className="rounded-xl bg-ok/10 p-3 text-sm font-semibold text-ok">{mensaje}</p>}
        {error && <p className="rounded-xl bg-bad/10 p-3 text-sm font-semibold text-bad">{error}</p>}

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">Exportar</h2>
          <p className="text-sm text-muted">Descarga todos tus datos en un archivo JSON. Guárdalo en tu nube o en el ordenador de vez en cuando.</p>
          <button
            className="btn btn-primary w-full"
            onClick={async () => {
              descargar(`entreno-copia-${hoyISO()}.json`, serializarCopia(await leerTodo()))
              setMensaje('Copia descargada.')
            }}
          >
            Descargar copia
          </button>
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">Restaurar desde archivo</h2>
          <p className="text-sm text-muted">Sustituye todos los datos actuales por los del archivo. Antes verás qué cambia.</p>
          <label className="btn btn-secondary w-full">
            Elegir copia…
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                setError(null)
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                try {
                  const d = validarCopia(JSON.parse(await f.text()))
                  if (!d) return setError('Ese archivo no es una copia de esta app. Para cargar un plan usa "Importar plan".')
                  await prepararRestaurar(d, f.name)
                } catch {
                  setError('No se ha podido leer el archivo (JSON no válido).')
                }
              }}
            />
          </label>
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">Copias automáticas</h2>
          <p className="text-sm text-muted">La app guarda una copia antes de cada importación o restauración (se conservan las 10 últimas, en este dispositivo).</p>
          {copias?.length ? (
            <ul className="divide-y divide-line">
              {copias.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{c.motivo}</p>
                    <p className="text-xs text-muted">
                      {fmtFechaHora.format(new Date(c.fecha))} · <Conteo d={c.datos} />
                    </p>
                  </div>
                  <button className="btn btn-secondary px-3 py-1.5" onClick={() => prepararRestaurar(c.datos, `copia del ${fmtFechaHora.format(new Date(c.fecha))}`)}>
                    Restaurar
                  </button>
                  <button className="btn px-2 py-1.5 text-muted" aria-label="Eliminar copia" onClick={() => c.id != null && borrarCopia(c.id)}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Todavía no hay copias automáticas.</p>
          )}
        </section>

        <section className="card space-y-3 border-bad/40 p-4">
          <h2 className="font-bold text-bad">Borrar todos los datos</h2>
          <p className="text-sm text-muted">Elimina sesiones, eventos, notas, métricas, biblioteca y ajustes de este dispositivo (se guarda antes una copia automática).</p>
          <button className="btn btn-danger w-full" onClick={() => setBorrandoTodo(true)}>
            Borrar todo…
          </button>
        </section>
      </Pagina>

      <Confirmar
        abierta={!!pendiente}
        titulo="¿Restaurar esta copia?"
        textoConfirmar="Restaurar"
        peligro
        onCancelar={() => setPendiente(null)}
        onConfirmar={async () => {
          if (!pendiente) return
          await restaurarDatos(pendiente.datos)
          setPendiente(null)
          setMensaje('Copia restaurada.')
        }}
      >
        {pendiente && (
          <>
            <p>
              Origen: <b>{pendiente.origen}</b>
            </p>
            <div className="space-y-2 rounded-xl bg-surface-2 p-3">
              <p>
                <b>Ahora:</b> <Conteo d={pendiente.actual} />
              </p>
              <p>
                <b>Después:</b> <Conteo d={pendiente.datos} />
              </p>
            </div>
            <p className="text-muted">Todo lo actual se sustituirá. Se guarda antes una copia automática por si quieres volver atrás.</p>
          </>
        )}
      </Confirmar>

      <Confirmar
        abierta={borrandoTodo}
        titulo="¿Borrar todos los datos?"
        textoConfirmar="Borrar todo"
        peligro
        onCancelar={() => {
          setBorrandoTodo(false)
          setConfirmTexto('')
        }}
        onConfirmar={async () => {
          if (confirmTexto.trim().toUpperCase() !== 'BORRAR') return
          await borrarTodo()
          setBorrandoTodo(false)
          setConfirmTexto('')
          setMensaje('Datos borrados. Puedes recuperarlos desde las copias automáticas.')
        }}
      >
        <p>
          Escribe <b>BORRAR</b> para confirmar.
        </p>
        <input className="input" value={confirmTexto} onChange={(e) => setConfirmTexto(e.target.value)} autoCapitalize="characters" />
      </Confirmar>
    </>
  )
}
