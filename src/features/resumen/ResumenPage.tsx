import { Link, useSearchParams } from 'react-router-dom'
import { useAjustes, useSesionesRango } from '../../db/repo'
import { ESTADO_INFO, type Estado } from '../../domain/compliance'
import { addDays, diaMes, esFechaValida, inicioSemana, rangoSemana } from '../../domain/dates'
import { formatDistancia, formatHoras } from '../../domain/format'
import { DEPORTE_INFO } from '../../domain/sports'
import { resumenSemana } from '../../domain/summary'
import { Cabecera, IconoDeporte, Pagina, PuntoEstado, useDeslizar, useHoy, Vacio } from '../../ui/comunes'

const SEMANAS_HISTORICO = 8

export default function ResumenPage() {
  const hoy = useHoy()
  const [params, setParams] = useSearchParams()
  const p = params.get('semana')
  const lunes = inicioSemana(p && esFechaValida(p) ? p : hoy)
  const desdeHist = addDays(lunes, -7 * (SEMANAS_HISTORICO - 1))
  const sesiones = useSesionesRango(desdeHist, addDays(lunes, 6))
  const ajustes = useAjustes()
  const ir = (n: number) => setParams({ semana: addDays(lunes, 7 * n) }, { replace: true })
  const deslizar = useDeslizar(
    () => ir(1),
    () => ir(-1),
  )

  if (!sesiones || !ajustes) return null
  const r = resumenSemana(sesiones, lunes, hoy, ajustes)
  const historico = Array.from({ length: SEMANAS_HISTORICO }, (_, i) => resumenSemana(sesiones, addDays(desdeHist, 7 * i), hoy, ajustes))
  const maxHist = Math.max(1, ...historico.map((h) => Math.max(h.total.segPlan, h.total.segHecho)))
  const deportes = r.porDeporte.filter((d) => d.sesionesPlan > 0)
  const maxDep = Math.max(1, ...deportes.map((d) => Math.max(d.segPlan, d.segHecho)))
  const pctSesiones = r.total.sesionesPlan ? Math.round((r.total.sesionesHechas / r.total.sesionesPlan) * 100) : 0
  const pctHoras = r.total.segPlan ? Math.round((r.total.segHecho / r.total.segPlan) * 100) : 0

  return (
    <>
      <Cabecera
        titulo="Resumen semanal"
        subtitulo={rangoSemana(lunes)}
        acciones={
          <div className="flex items-center gap-1">
            <button className="btn btn-secondary px-3 py-1.5" onClick={() => ir(-1)} aria-label="Semana anterior">
              ‹
            </button>
            <button className="btn btn-secondary px-3 py-1.5" onClick={() => setParams({}, { replace: true })}>
              Hoy
            </button>
            <button className="btn btn-secondary px-3 py-1.5" onClick={() => ir(1)} aria-label="Semana siguiente">
              ›
            </button>
          </div>
        }
      />
      <div {...deslizar}>
        <Pagina>
          {r.total.sesionesPlan === 0 ? (
            <Vacio icono="📭" titulo="No hay sesiones esta semana">
              <Link to={`/calendario?vista=semana&fecha=${lunes}`} className="text-primary underline">
                Ir al calendario
              </Link>
            </Vacio>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Kpi etiqueta="Horas" valor={formatHoras(r.total.segHecho)} sub={`de ${formatHoras(r.total.segPlan)} · ${pctHoras} %`} />
                <Kpi etiqueta="Sesiones" valor={`${r.total.sesionesHechas}/${r.total.sesionesPlan}`} sub={`${pctSesiones} % hechas`} />
              </div>

              <section className="card p-4">
                <h2 className="mb-3 text-sm font-bold text-muted uppercase">Cumplimiento</h2>
                <div className="flex h-3 overflow-hidden rounded-full bg-surface-2">
                  {(['verde', 'amarillo', 'rojo', 'pendiente'] as Estado[]).map((e) =>
                    r.estados[e] ? <div key={e} style={{ width: `${(r.estados[e] / r.total.sesionesPlan) * 100}%`, background: ESTADO_INFO[e].color }} /> : null,
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
                  {(['verde', 'amarillo', 'rojo', 'pendiente'] as Estado[]).map((e) => (
                    <div key={e} className="flex items-center gap-2">
                      <PuntoEstado estado={e} />
                      <span>
                        {ESTADO_INFO[e].nombre}: <b>{r.estados[e]}</b>
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card space-y-4 p-4">
                <h2 className="text-sm font-bold text-muted uppercase">Por deporte</h2>
                {deportes.map((d) => (
                  <div key={d.deporte} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <IconoDeporte deporte={d.deporte} tam="sm" />
                      <span className="flex-1 font-semibold">{DEPORTE_INFO[d.deporte].nombre}</span>
                      <span className="text-sm text-muted">
                        {d.sesionesHechas}/{d.sesionesPlan}
                      </span>
                    </div>
                    <Barra etiqueta="Plan" valor={d.segPlan} max={maxDep} color={DEPORTE_INFO[d.deporte].color} suave texto={formatHoras(d.segPlan)} />
                    <Barra etiqueta="Hecho" valor={d.segHecho} max={maxDep} color={DEPORTE_INFO[d.deporte].color} texto={formatHoras(d.segHecho)} />
                    {d.deporte !== 'fuerza' && (d.mPlan > 0 || d.mHecho > 0) && (
                      <p className="text-xs text-muted">
                        Distancia: {d.mHecho > 0 ? formatDistancia(d.mHecho, d.deporte) : '0'} de {d.mPlan > 0 ? formatDistancia(d.mPlan, d.deporte) : '–'}
                      </p>
                    )}
                  </div>
                ))}
              </section>
            </>
          )}

          <section className="card p-4">
            <h2 className="mb-3 text-sm font-bold text-muted uppercase">Últimas {SEMANAS_HISTORICO} semanas (horas)</h2>
            <div className="flex h-32 items-end gap-1.5">
              {historico.map((h) => (
                <button key={h.lunes} onClick={() => setParams({ semana: h.lunes }, { replace: true })} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div className="absolute bottom-0 w-full rounded-t-md bg-surface-2" style={{ height: `${(h.total.segPlan / maxHist) * 100}%` }} />
                    <div className={`relative w-2/3 rounded-t-md ${h.lunes === lunes ? 'bg-primary' : 'bg-primary/50'}`} style={{ height: `${(h.total.segHecho / maxHist) * 100}%` }} />
                  </div>
                  <span className={`text-[10px] ${h.lunes === lunes ? 'font-bold text-primary' : 'text-muted'}`}>{diaMes(h.lunes)}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Fondo gris: planificado · Barra: hecho</p>
          </section>
        </Pagina>
      </div>
    </>
  )
}

function Kpi({ etiqueta, valor, sub }: { etiqueta: string; valor: string; sub: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-bold text-muted uppercase">{etiqueta}</p>
      <p className="text-2xl font-black">{valor}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  )
}

function Barra({ etiqueta, valor, max, color, suave, texto }: { etiqueta: string; valor: number; max: number; color: string; suave?: boolean; texto: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-10 text-muted">{etiqueta}</span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full" style={{ width: `${(valor / max) * 100}%`, background: color, opacity: suave ? 0.35 : 1 }} />
      </div>
      <span className="w-12 text-right font-semibold">{texto}</span>
    </div>
  )
}
