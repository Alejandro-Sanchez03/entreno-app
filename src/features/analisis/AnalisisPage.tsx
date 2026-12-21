import { ChevronRight, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAjustes, useTodasSesiones } from '../../db/repo'
import { mejoresMarcas, semanas } from '../../domain/analisis'
import { cargasPorDia, DIAS_FATIGA, DIAS_FORMA, estadoFrescura, serieForma } from '../../domain/carga'
import { addDays, diaMes, inicioSemana } from '../../domain/dates'
import { formatDistancia, formatDuracion, formatHoras, formatRitmo } from '../../domain/format'
import { Cabecera, IconoDeporte, Pagina, Segmentado, useHoy, Vacio } from '../../ui/comunes'
import { COLOR_FATIGA, COLOR_FORMA, COLOR_FRESCURA } from '../../ui/forma'
import { Barras, Lineas } from '../../ui/graficos'

type Rango = '90' | '180' | '365'
type Medida = 'horas' | 'km' | 'carga'
const SEMANAS = 12

export default function AnalisisPage() {
  const hoy = useHoy()
  const sesiones = useTodasSesiones()
  const ajustes = useAjustes()
  const nav = useNavigate()
  const [rango, setRango] = useState<Rango>('90')
  const [medida, setMedida] = useState<Medida>('horas')

  if (!sesiones || !ajustes) return null
  const hechas = sesiones.filter((s) => s.realizado?.hecho)
  const serie = serieForma(cargasPorDia(sesiones, ajustes), addDays(hoy, -(Number(rango) - 1)), hoy)
  const h = serie[serie.length - 1]
  const fr = estadoFrescura(h.frescura)
  const lunesActual = inicioSemana(hoy)
  const ws = semanas(sesiones, addDays(lunesActual, -7 * (SEMANAS - 1)), SEMANAS, ajustes)
  const marcas = mejoresMarcas(sesiones, { ritmo: formatRitmo, dist: formatDistancia, dur: formatDuracion })
  const conRitmo = ws.filter((w) => w.ritmoCarrera).length
  const conFc = ws.filter((w) => w.fcCarrera).length

  const fmtMedida = (v: number) => (medida === 'horas' ? formatHoras(v) : medida === 'km' ? formatDistancia(v) : String(Math.round(v)))
  const columnas = ws.map((w) => ({
    clave: w.lunes,
    etiqueta: diaMes(w.lunes).split(' ')[0],
    hecho: medida === 'horas' ? w.segHecho : medida === 'km' ? w.mHecho : w.cargaHecha,
    plan: medida === 'horas' ? w.segPlan : medida === 'km' ? w.mPlan : w.cargaPlan,
    destacada: w.lunes === lunesActual,
    onClick: () => nav(`/resumen?semana=${w.lunes}`),
  }))

  return (
    <>
      <Cabecera titulo="Análisis" />
      <Pagina>
        {!hechas.length ? (
          <Vacio icono="📈" titulo="Aún no hay entrenos hechos">
            Marca sesiones como hechas o registra actividades y aquí verás tu forma, tu carga semanal y tus mejores marcas.
          </Vacio>
        ) : (
          <section className="card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold tracking-tight">Forma y fatiga</h2>
              <Segmentado
                opciones={[
                  { id: '90', nombre: '3 m' },
                  { id: '180', nombre: '6 m' },
                  { id: '365', nombre: '1 año' },
                ]}
                valor={rango}
                onChange={setRango}
                compacto
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Cifra nombre="Forma física" valor={Math.round(h.forma)} color={COLOR_FORMA} />
              <Cifra nombre="Fatiga" valor={Math.round(h.fatiga)} color={COLOR_FATIGA} />
              <Cifra nombre="Frescura" valor={Math.round(h.frescura)} color={COLOR_FRESCURA} sub={fr.nombre} />
            </div>
            <Lineas
              key={rango}
              etiquetas={serie.map((p) => diaMes(p.fecha))}
              series={[
                { nombre: 'Forma', valores: serie.map((p) => p.forma), color: COLOR_FORMA },
                { nombre: 'Fatiga', valores: serie.map((p) => p.fatiga), color: COLOR_FATIGA },
              ]}
              barras={{ nombre: 'Frescura', valores: serie.map((p) => p.frescura), color: COLOR_FRESCURA }}
            />
            <details className="text-xs text-muted">
              <summary className="cursor-pointer font-bold">¿Qué significa?</summary>
              <div className="mt-2 space-y-1.5">
                <p>
                  <b>Carga</b> de cada sesión: 1 hora a tu intensidad de umbral = 100. Se calcula con tu FC media y tu FC umbral (Ajustes); si no hay FC, con el RPE.
                </p>
                <p>
                  <b>Forma física</b>: media ponderada de tu carga de los últimos {DIAS_FORMA} días. Sube despacio con la constancia.
                </p>
                <p>
                  <b>Fatiga</b>: lo mismo con {DIAS_FATIGA} días. Sube y baja rápido.
                </p>
                <p>
                  <b>Frescura</b> = forma − fatiga. Negativa cuando estás cargando; conviene llegar a una carrera importante con ella positiva (entre +5 y +20).
                </p>
              </div>
            </details>
          </section>
        )}

        <section className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold tracking-tight">Por semanas</h2>
            <Segmentado
              opciones={[
                { id: 'horas', nombre: 'Tiempo' },
                { id: 'km', nombre: 'Km' },
                { id: 'carga', nombre: 'Carga' },
              ]}
              valor={medida}
              onChange={setMedida}
              compacto
            />
          </div>
          <Barras columnas={columnas} alto={110} formato={fmtMedida} />
          <p className="text-xs text-muted">Recuadro: planificado · Barra: hecho. Toca una semana para ver su resumen.</p>
          <Link to="/resumen" className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2.5 text-sm font-bold">
            Resumen detallado de esta semana <ChevronRight size={16} />
          </Link>
        </section>

        {(conRitmo >= 2 || conFc >= 2) && (
          <section className="card space-y-3 p-4">
            <h2 className="text-lg font-extrabold tracking-tight">Carrera: ritmo y FC por semana</h2>
            {conRitmo >= 2 && (
              <Lineas
                alto={110}
                etiquetas={ws.map((w) => `Semana del ${diaMes(w.lunes)}`)}
                series={[{ nombre: 'Ritmo medio', valores: ws.map((w) => w.ritmoCarrera ?? null), color: 'var(--color-run)' }]}
                formato={(v) => `${formatRitmo(v)} /km`}
                invertir
              />
            )}
            {conFc >= 2 && (
              <Lineas
                alto={110}
                etiquetas={ws.map((w) => `Semana del ${diaMes(w.lunes)}`)}
                series={[{ nombre: 'FC media', valores: ws.map((w) => w.fcCarrera ?? null), color: 'var(--color-bad)' }]}
                formato={(v) => `${Math.round(v)} lpm`}
              />
            )}
            <p className="text-xs text-muted">Medias de las carreras hechas cada semana. Si el ritmo mejora con la misma FC, estás ganando forma aeróbica.</p>
          </section>
        )}

        {marcas.length > 0 && (
          <section className="space-y-2">
            <h2 className="titulo-seccion flex items-center gap-1.5 px-1">
              <Trophy size={14} /> Mejores marcas
            </h2>
            <ul className="card divide-y divide-line">
              {marcas.map((m) => (
                <li key={m.titulo}>
                  <Link to={`/sesion/${m.sesion.id}`} className="flex items-center gap-3 px-4 py-3">
                    <IconoDeporte deporte={m.sesion.deporte} tam="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{m.titulo}</p>
                      <p className="truncate text-xs text-muted">
                        {m.detalle ? `${m.detalle} · ` : ''}
                        {diaMes(m.sesion.fecha)} {m.sesion.fecha.slice(0, 4)}
                      </p>
                    </div>
                    <span className="num font-black">{m.valor}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="px-1 text-xs text-muted">Calculadas con el total de cada sesión (no con tramos dentro de ella).</p>
          </section>
        )}
      </Pagina>
    </>
  )
}

function Cifra({ nombre, valor, color, sub }: { nombre: string; valor: number; color: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-2 py-2.5">
      <p className="num text-2xl leading-none font-black">{valor}</p>
      <p className="mt-1 truncate text-[11px] font-extrabold" style={{ color }}>
        {nombre}
      </p>
      {sub && <p className="truncate text-[10px] text-muted">{sub}</p>}
    </div>
  )
}
