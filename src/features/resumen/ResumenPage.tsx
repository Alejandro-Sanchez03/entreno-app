import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAjustes, useSesionesRango } from '../../db/repo'
import { ESTADO_INFO, ESTADOS } from '../../domain/compliance'
import { addDays, diaMes, esFechaValida, inicioSemana, rangoSemana } from '../../domain/dates'
import { formatDistancia, formatHoras } from '../../domain/format'
import { DEPORTE_INFO } from '../../domain/sports'
import { resumenSemana } from '../../domain/summary'
import { Anillo } from '../../ui/Anillo'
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
  const totalEstados = Object.values(r.estados).reduce((a, b) => a + b, 0) || 1
  const pctSesiones = r.total.sesionesPlan ? Math.round((r.total.sesionesHechas / r.total.sesionesPlan) * 100) : 0
  const pctHoras = r.total.segPlan ? Math.round((r.total.segHecho / r.total.segPlan) * 100) : 0

  return (
    <>
      <Cabecera
        titulo="Resumen semanal"
        subtitulo={rangoSemana(lunes)}
        acciones={
          <div className="flex items-center gap-1">
            <button className="btn btn-secondary h-9 w-9 p-0" onClick={() => ir(-1)} aria-label="Semana anterior">
              <ChevronLeft size={18} strokeWidth={2.5} />
            </button>
            <button className="btn btn-primary h-9 px-3.5 py-0" onClick={() => setParams({}, { replace: true })}>
              Hoy
            </button>
            <button className="btn btn-secondary h-9 w-9 p-0" onClick={() => ir(1)} aria-label="Semana siguiente">
              <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        }
      />
      <div {...deslizar}>
        <Pagina>
          {r.total.sesionesPlan === 0 && r.total.sesionesHechas === 0 ? (
            <Vacio icono="📭" titulo="No hay sesiones esta semana">
              <Link to={`/calendario?vista=lista&fecha=${lunes}`} className="text-primary underline">
                Ir al calendario
              </Link>
            </Vacio>
          ) : (
            <>
              <section className="hero p-5">
                <div className="flex items-center gap-5">
                  <Anillo valor={r.total.segPlan ? r.total.segHecho / r.total.segPlan : 0} tam={112}>
                    <span className="num text-2xl font-black">{pctHoras}%</span>
                    <span className="text-[9px] font-bold tracking-wider text-white/60 uppercase">del plan</span>
                  </Anillo>
                  <div className="min-w-0 flex-1 space-y-3">
                    <div>
                      <p className="text-[11px] font-extrabold tracking-wider text-white/60 uppercase">Horas</p>
                      <p className="num text-3xl leading-none font-black">{formatHoras(r.total.segHecho)}</p>
                      <p className="num text-xs text-white/60">de {formatHoras(r.total.segPlan)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold tracking-wider text-white/60 uppercase">Sesiones</p>
                      <p className="num text-xl leading-none font-black">
                        {r.total.sesionesHechas}
                        <span className="text-white/50">/{r.total.sesionesPlan}</span> <span className="text-xs font-bold text-lime">{pctSesiones}%</span>
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="card p-4">
                <h2 className="titulo-seccion mb-3">Cumplimiento</h2>
                <div className="flex h-4 gap-0.5 overflow-hidden rounded-full bg-surface-2">
                  {ESTADOS.map((e) =>
                    r.estados[e] ? <div key={e} style={{ width: `${(r.estados[e] / totalEstados) * 100}%`, background: ESTADO_INFO[e].color }} /> : null,
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
                  {ESTADOS.filter((e) => r.estados[e] > 0).map((e) => (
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
                <h2 className="titulo-seccion">Por deporte</h2>
                {deportes.map((d) => (
                  <div key={d.deporte} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <IconoDeporte deporte={d.deporte} tam="sm" />
                      <span className="flex-1 font-extrabold tracking-tight">{DEPORTE_INFO[d.deporte].nombre}</span>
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
            <h2 className="titulo-seccion mb-3">Últimas {SEMANAS_HISTORICO} semanas (horas)</h2>
            <div className="flex h-32 items-end gap-1.5">
              {historico.map((h) => (
                <button key={h.lunes} onClick={() => setParams({ semana: h.lunes }, { replace: true })} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div className="absolute bottom-0 w-full rounded-t-md bg-surface-2" style={{ height: `${(h.total.segPlan / maxHist) * 100}%` }} />
                    <div className={`relative w-2/3 rounded-t-md ${h.lunes === lunes ? 'bg-lime' : 'bg-ink/70'}`} style={{ height: `${(h.total.segHecho / maxHist) * 100}%` }} />
                  </div>
                  <span className={`text-[10px] ${h.lunes === lunes ? 'font-extrabold text-ink' : 'text-muted'}`}>{diaMes(h.lunes)}</span>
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

function Barra({ etiqueta, valor, max, color, suave, texto }: { etiqueta: string; valor: number; max: number; color: string; suave?: boolean; texto: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-10 text-muted">{etiqueta}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full" style={{ width: `${(valor / max) * 100}%`, background: color, opacity: suave ? 0.35 : 1 }} />
      </div>
      <span className="num w-12 text-right font-bold">{texto}</span>
    </div>
  )
}
