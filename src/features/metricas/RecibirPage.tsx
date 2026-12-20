import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { guardarMetrica, leerMetrica } from '../../db/repo'
import { diaLargo, esFechaValida } from '../../domain/dates'
import { formatMetrica, INFO_METRICA, parsearDatosAtajo, type CampoMetrica, type MetricaDia } from '../../domain/metricas'
import { Cabecera, Pagina, useHoy } from '../../ui/comunes'
import { Campo } from '../../ui/campos'

/** Vista previa de los datos copiados por el Atajo antes de guardarlos. */
export default function RecibirPage() {
  const hoy = useHoy()
  const nav = useNavigate()
  const loc = useLocation()
  const [texto, setTexto] = useState<string>((loc.state as { texto?: string } | null)?.texto ?? '')
  const [analizado, setAnalizado] = useState(texto)
  const r = analizado ? parsearDatosAtajo(analizado) : null
  const [fecha, setFecha] = useState(r?.ok && r.fecha ? r.fecha : hoy)
  const [actual, setActual] = useState<MetricaDia | null | undefined>(undefined)

  useEffect(() => {
    let vivo = true
    leerMetrica(fecha).then((m) => vivo && setActual(m ?? null))
    return () => {
      vivo = false
    }
  }, [fecha])

  const campos = r?.ok ? (Object.keys(r.valores) as CampoMetrica[]) : []
  const cambios = r?.ok && actual !== undefined ? campos.filter((c) => actual?.[c] !== r.valores[c]) : []

  return (
    <>
      <Cabecera atras titulo="Datos de Salud" />
      <Pagina>
        {!analizado || !r?.ok ? (
          <>
            {r && !r.ok && <p className="rounded-xl bg-bad/10 p-3 text-sm font-semibold text-bad">{r.error}</p>}
            {!analizado && (
              <p className="rounded-xl bg-surface-2 p-3 text-sm">No se ha podido leer el portapapeles automáticamente. Mantén pulsado el cuadro y elige «Pegar».</p>
            )}
            <textarea className="input font-mono text-sm" rows={8} placeholder={'sueno=7,2\nfcr=52\nvfc=48\npeso=72,5\npasos=10234'} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button
              className="btn btn-primary w-full"
              disabled={!texto.trim()}
              onClick={() => {
                const p = parsearDatosAtajo(texto)
                if (p.ok && p.fecha) setFecha(p.fecha)
                setAnalizado(texto)
              }}
            >
              Revisar datos
            </button>
            <Link to="/metricas/atajo" className="btn btn-ghost w-full">
              ¿Cómo creo el Atajo?
            </Link>
          </>
        ) : (
          <>
            <Campo etiqueta="Día al que corresponden">
              <input className="input" type="date" value={fecha} onChange={(e) => esFechaValida(e.target.value) && setFecha(e.target.value)} />
            </Campo>
            <section className="card p-4">
              <h2 className="mb-1 font-bold">Vista previa</h2>
              <p className="mb-3 text-sm text-muted">{diaLargo(fecha)}</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted uppercase">
                    <th className="py-1">Dato</th>
                    <th className="py-1 text-right">Ahora</th>
                    <th className="py-1 text-right">Nuevo</th>
                  </tr>
                </thead>
                <tbody>
                  {campos.map((c) => {
                    const antes = actual?.[c] as number | undefined
                    const cambia = antes !== r.valores[c]
                    return (
                      <tr key={c} className="border-t border-line">
                        <td className="py-2">
                          {INFO_METRICA[c].icono} {INFO_METRICA[c].nombre}
                        </td>
                        <td className="py-2 text-right text-muted">{formatMetrica(c, antes)}</td>
                        <td className={`py-2 text-right font-bold ${cambia ? '' : 'text-muted'}`}>{formatMetrica(c, r.valores[c])}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {r.ignorados.length > 0 && (
                <div className="mt-3 rounded-lg bg-warn/15 p-2 text-xs">
                  <p className="font-semibold">No se guardará:</p>
                  {r.ignorados.map((x) => (
                    <p key={x}>{x}</p>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-muted">Solo se actualizan los datos de la tabla; lo demás que tengas ese día (sensaciones, notas…) se mantiene.</p>
            </section>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn btn-secondary" onClick={() => nav(-1)}>
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                disabled={!cambios.length}
                onClick={async () => {
                  await guardarMetrica({ ...(actual ?? { fecha }), ...r.valores, fecha, actualizado: '' })
                  nav(`/metricas/registro/${fecha}`, { replace: true })
                }}
              >
                {cambios.length ? `Guardar ${cambios.length} datos` : 'Sin cambios'}
              </button>
            </div>
            <p className="text-center text-xs text-muted">Después podrás añadir cómo te sientes.</p>
          </>
        )}
      </Pagina>
    </>
  )
}
