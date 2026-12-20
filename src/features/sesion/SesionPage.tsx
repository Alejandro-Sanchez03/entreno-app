import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { borrarSesion, guardarSesion, useAjustes, useSesion } from '../../db/repo'
import { ESTADO_INFO, estadoCumplimiento, ratioCumplimiento } from '../../domain/compliance'
import { diaLargo } from '../../domain/dates'
import { formatDistancia, formatDuracion, formatRitmo, unidadRitmo } from '../../domain/format'
import { distanciaPlan, duracionPlan } from '../../domain/plan'
import { DEPORTE_INFO, RPE_DESCRIPCION, SENSACIONES } from '../../domain/sports'
import { zonaDeFC, zonasDeporte } from '../../domain/zones'
import { Cabecera, Confirmar, Pagina, useHoy, Vacio } from '../../ui/comunes'
import { GlifoDeporte } from '../../ui/iconos'
import { InsigniaEstado, ListaPasos, PerfilIntensidad } from '../../ui/sesion'
import { MarcarHecha } from './MarcarHecha'

export default function SesionPage() {
  const { id } = useParams()
  const s = useSesion(id)
  const ajustes = useAjustes()
  const hoy = useHoy()
  const nav = useNavigate()
  const [marcando, setMarcando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [desmarcando, setDesmarcando] = useState(false)

  if (s === undefined) return null
  if (s === null)
    return (
      <>
        <Cabecera atras titulo="Sesión" />
        <Pagina>
          <Vacio icono="🤷" titulo="Esta sesión no existe" />
        </Pagina>
      </>
    )

  const info = DEPORTE_INFO[s.deporte]
  const estado = estadoCumplimiento(s, hoy, ajustes)
  const ratio = ratioCumplimiento(s)
  const dur = duracionPlan(s)
  const dist = distanciaPlan(s)
  const r = s.realizado
  const zonas = zonasDeporte(ajustes, s.deporte)
  const ritmoReal = r?.hecho && r.duracionSeg && r.distanciaM && s.deporte !== 'fuerza' && s.deporte !== 'bici' ? r.duracionSeg / (r.distanciaM / (s.deporte === 'natacion' ? 100 : 1000)) : null
  const velReal = r?.hecho && r.duracionSeg && r.distanciaM && s.deporte === 'bici' ? r.distanciaM / 1000 / (r.duracionSeg / 3600) : null

  return (
    <>
      <Cabecera
        atras
        titulo={s.titulo}
        subtitulo={`${info.nombre} · ${diaLargo(s.fecha)}`}
        acciones={
          <Link to={`/sesion/${s.id}/editar`} className="btn btn-ghost px-2">
            Editar
          </Link>
        }
      />
      <Pagina>
        <section
          className="hero space-y-4 p-5"
          style={{ background: `radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, ${info.color} 45%, transparent), transparent 60%), linear-gradient(150deg, var(--color-hero), var(--color-hero-2))` }}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: info.color }}>
              <GlifoDeporte deporte={s.deporte} size={26} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-white/60 uppercase">{info.nombre}</p>
              <p className="text-sm font-semibold text-white/80">{diaLargo(s.fecha)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-white/50 uppercase">Duración</p>
              <p className="num text-3xl leading-tight font-black">{formatDuracion(dur)}</p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold tracking-wider text-white/50 uppercase">Distancia</p>
              <p className="num text-3xl leading-tight font-black">{formatDistancia(dist, s.deporte)}</p>
            </div>
          </div>
          {s.pasos.length > 0 && (
            <div className="rounded-xl bg-white/5 p-2">
              <PerfilIntensidad pasos={s.pasos} deporte={s.deporte} ajustes={ajustes} alto={56} mini />
            </div>
          )}
          {s.descripcion && <p className="text-sm whitespace-pre-wrap text-white/80">{s.descripcion}</p>}
        </section>

        <section className="card p-4">
          <div className="flex items-center gap-3">
            <InsigniaEstado estado={estado} ratio={r?.hecho ? ratio : null} tam={40} />
            <div className="flex-1">
              <p className="font-extrabold tracking-tight">{ESTADO_INFO[estado].nombre}</p>
              {r?.hecho && ratio != null && <p className="text-sm text-muted">{Math.round(ratio * 100)} % de lo planificado</p>}
            </div>
            {r?.hecho ? (
              <button className="btn btn-secondary" onClick={() => setMarcando(true)}>
                Editar
              </button>
            ) : (
              <button className="btn btn-lima" onClick={() => setMarcando(true)}>
                <Check size={16} strokeWidth={3} /> Hecha
              </button>
            )}
          </div>
          {r?.hecho && (
            <div className="mt-4 space-y-3 border-t border-line pt-4">
              <div className="grid grid-cols-3 gap-2">
                <Dato etiqueta="Tiempo" valor={formatDuracion(r.duracionSeg)} />
                <Dato etiqueta="Distancia" valor={formatDistancia(r.distanciaM, s.deporte)} />
                {ritmoReal ? (
                  <Dato etiqueta="Ritmo" valor={`${formatRitmo(ritmoReal)} ${unidadRitmo(s.deporte)}`} />
                ) : velReal ? (
                  <Dato etiqueta="Velocidad" valor={`${velReal.toFixed(1).replace('.', ',')} km/h`} />
                ) : (
                  <span />
                )}
                <Dato etiqueta="FC media" valor={r.fcMedia ? `${r.fcMedia} lpm${zonas ? ` · Z${zonaDeFC(zonas, r.fcMedia)}` : ''}` : '–'} />
                <Dato etiqueta="RPE" valor={r.rpe ? `${r.rpe}/10` : '–'} sub={r.rpe ? RPE_DESCRIPCION[r.rpe] : undefined} />
                <Dato etiqueta="Sensaciones" valor={r.sensaciones ? SENSACIONES[r.sensaciones - 1].icono : '–'} sub={r.sensaciones ? SENSACIONES[r.sensaciones - 1].nombre : undefined} />
              </div>
              {r.notas && <p className="rounded-xl bg-surface-2 p-3 text-sm whitespace-pre-wrap">{r.notas}</p>}
              <button className="btn btn-ghost w-full text-muted" onClick={() => setDesmarcando(true)}>
                Desmarcar como hecha
              </button>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="titulo-seccion px-1">Pasos</h2>
          {s.pasos.length ? (
            <ListaPasos pasos={s.pasos} deporte={s.deporte} ajustes={ajustes} />
          ) : (
            <p className="text-sm text-muted">Esta sesión no tiene pasos detallados.</p>
          )}
          {!zonas && s.pasos.some((p) => JSON.stringify(p).includes('zonaFC')) && (
            <p className="text-sm text-muted">
              Para ver las zonas en lpm, configura tu FC en{' '}
              <Link to="/ajustes" className="text-primary underline">
                Ajustes
              </Link>
              .
            </p>
          )}
        </section>

        <button className="btn btn-ghost w-full text-bad" onClick={() => setBorrando(true)}>
          Borrar sesión
        </button>
      </Pagina>

      <MarcarHecha s={s} abierta={marcando} onCerrar={() => setMarcando(false)} ajustes={ajustes} />

      <Confirmar
        abierta={borrando}
        titulo="¿Borrar esta sesión?"
        peligro
        textoConfirmar="Borrar"
        onCancelar={() => setBorrando(false)}
        onConfirmar={async () => {
          await borrarSesion(s.id)
          nav(-1)
        }}
      >
        <p>
          Se borrará <b>{s.titulo}</b> del {diaLargo(s.fecha)}
          {r?.hecho && ', incluido lo que registraste (RPE, sensaciones y notas)'}. No se puede deshacer.
        </p>
      </Confirmar>

      <Confirmar
        abierta={desmarcando}
        titulo="¿Desmarcar como hecha?"
        textoConfirmar="Desmarcar"
        onCancelar={() => setDesmarcando(false)}
        onConfirmar={async () => {
          await guardarSesion({ ...s, realizado: undefined })
          setDesmarcando(false)
        }}
      >
        <p>Se eliminarán los datos registrados: tiempo, distancia, FC, RPE, sensaciones y notas.</p>
      </Confirmar>
    </>
  )
}

function Dato({ etiqueta, valor, sub }: { etiqueta: string; valor: string; sub?: string }) {
  return (
    <div>
      <p className="text-[10px] font-extrabold tracking-wider text-muted uppercase">{etiqueta}</p>
      <p className="num font-extrabold">{valor}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  )
}
