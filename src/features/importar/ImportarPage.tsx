import { useState } from 'react'
import { Link } from 'react-router-dom'
import { aplicarCambiosPlan, leerTodo } from '../../db/repo'
import { diaMes } from '../../domain/dates'
import { formatDistancia, formatDuracion } from '../../domain/format'
import { calcularCambios, contarCambios, type Cambio, type CambiosPlan } from '../../domain/importDiff'
import { distanciaPlan, duracionPlan } from '../../domain/plan'
import { parsearPlan } from '../../domain/planSchema'
import { DEPORTE_INFO } from '../../domain/sports'
import type { Evento, NotaDia, Sesion } from '../../domain/types'
import { Cabecera, Pagina } from '../../ui/comunes'
import { GlifoDeporte } from '../../ui/iconos'
import { comoSesion } from '../biblioteca/BibliotecaPage'

type Paso = { fase: 'elegir' } | { fase: 'errores'; errores: string[] } | { fase: 'vista'; cambios: CambiosPlan; avisos?: string[] } | { fase: 'hecho'; n: number; sueltos: number }

export default function ImportarPage() {
  const [paso, setPaso] = useState<Paso>({ fase: 'elegir' })
  const [texto, setTexto] = useState('')
  const [aplicando, setAplicando] = useState(false)

  async function analizar(contenido: string) {
    const r = parsearPlan(contenido)
    if (!r.ok) return setPaso({ fase: 'errores', errores: r.errores })
    const actual = await leerTodo()
    setPaso({ fase: 'vista', cambios: calcularCambios(r.plan, actual), avisos: r.plan.avisos })
  }

  async function aplicar(c: CambiosPlan) {
    setAplicando(true)
    try {
      await aplicarCambiosPlan(c)
      const n = contarCambios(c)
      setPaso({ fase: 'hecho', n: n.nuevos + n.modificados, sueltos: c.sueltos.filter((x) => x.tipo !== 'igual').length })
    } finally {
      setAplicando(false)
    }
  }

  return (
    <>
      <Cabecera atras titulo="Importar plan" />
      <Pagina>
        {paso.fase === 'elegir' && (
          <>
            <section className="card space-y-3 p-4 text-sm">
              <p>
                Carga un archivo <b>.json</b> con sesiones, eventos y notas del día. Antes de guardar nada verás exactamente qué se añade y qué se modifica.
              </p>
              <p>
                Los entrenos <b>sin fecha</b> van a la bandeja <b>Por colocar</b>: luego los pasas a cada día desde <b>Calendario → Semana</b>.
              </p>
              <p className="text-muted">Nunca se borra nada. Si una sesión ya existe (misma fecha, deporte y título) se actualiza conservando lo que hayas registrado.</p>
              <a className="btn btn-secondary w-full" href={`${import.meta.env.BASE_URL}plan-ejemplo.json`} download>
                Descargar JSON de ejemplo
              </a>
            </section>
            <label className="btn btn-primary w-full">
              Elegir archivo…
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (f) await analizar(await f.text())
                  e.target.value = ''
                }}
              />
            </label>
            <details className="card p-4">
              <summary className="cursor-pointer text-sm font-semibold">…o pega el JSON aquí</summary>
              <textarea className="input mt-3 font-mono text-xs" rows={8} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder='{ "sesiones": [ … ] }' />
              <button className="btn btn-primary mt-3 w-full" disabled={!texto.trim()} onClick={() => analizar(texto)}>
                Revisar cambios
              </button>
            </details>
          </>
        )}

        {paso.fase === 'errores' && (
          <>
            <section className="card space-y-2 border-bad/50 p-4">
              <p className="font-bold text-bad">No se ha importado nada: el archivo tiene errores</p>
              <ul className="list-disc space-y-1 pl-5 font-mono text-xs">
                {paso.errores.slice(0, 30).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
              {paso.errores.length > 30 && <p className="text-xs text-muted">…y {paso.errores.length - 30} más</p>}
            </section>
            <button className="btn btn-secondary w-full" onClick={() => setPaso({ fase: 'elegir' })}>
              Volver
            </button>
          </>
        )}

        {paso.fase === 'vista' && <VistaPrevia cambios={paso.cambios} avisos={paso.avisos} aplicando={aplicando} onAplicar={() => aplicar(paso.cambios)} onCancelar={() => setPaso({ fase: 'elegir' })} />}

        {paso.fase === 'hecho' && (
          <section className="card space-y-3 p-6 text-center">
            <p className="text-4xl">✅</p>
            <p className="font-bold">Plan importado</p>
            <p className="text-sm text-muted">{paso.n} elementos guardados. Se hizo una copia de seguridad automática antes de aplicar los cambios.</p>
            {paso.sueltos > 0 ? (
              <Link to="/calendario?vista=semana" className="btn btn-primary w-full">
                Colocar {paso.sueltos === 1 ? 'el entreno' : `los ${paso.sueltos} entrenos`} en la semana
              </Link>
            ) : (
              <Link to="/calendario" className="btn btn-primary w-full">
                Ver calendario
              </Link>
            )}
          </section>
        )}
      </Pagina>
    </>
  )
}

function VistaPrevia({ cambios, avisos, aplicando, onAplicar, onCancelar }: { cambios: CambiosPlan; avisos?: string[]; aplicando: boolean; onAplicar: () => void; onCancelar: () => void }) {
  const n = contarCambios(cambios)
  const hayCambios = n.nuevos + n.modificados > 0
  return (
    <>
      <section className="card p-4">
        <h2 className="mb-3 font-bold">Vista previa de cambios</h2>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Contador n={n.nuevos} etiqueta="Nuevos" clase="text-ok" />
          <Contador n={n.modificados} etiqueta="Modificados" clase="text-warn" />
          <Contador n={n.iguales} etiqueta="Sin cambios" clase="text-muted" />
        </div>
      </section>

      {!!avisos?.length && (
        <section className="card space-y-1 border-warn/50 p-4 text-sm">
          <p className="font-bold">A tener en cuenta</p>
          <ul className="list-disc space-y-1 pl-5 text-xs">
            {avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
      )}
      <Grupo titulo="Por colocar (sin fecha)" items={cambios.sueltos} render={(c) => <LineaSesion c={{ ...c, nuevo: comoSesion(c.nuevo), anterior: c.anterior && comoSesion(c.anterior) }} etiqueta={c.nuevo.semana ? `Sem. ${diaMes(c.nuevo.semana)}` : 'Sin día'} />} />
      <Grupo titulo="Sesiones" items={cambios.sesiones} render={(c) => <LineaSesion c={c} />} />
      <Grupo titulo="Eventos" items={cambios.eventos} render={(c) => <LineaEvento c={c} />} />
      <Grupo titulo="Notas del día" items={cambios.notas} render={(c) => <LineaNota c={c} />} />

      <div className="pb-safe sticky bottom-20 grid grid-cols-2 gap-3 rounded-2xl bg-bg/90 py-2 backdrop-blur">
        <button className="btn btn-secondary" onClick={onCancelar}>
          Cancelar
        </button>
        <button className="btn btn-primary" disabled={!hayCambios || aplicando} onClick={onAplicar}>
          {aplicando ? 'Aplicando…' : hayCambios ? `Aplicar ${n.nuevos + n.modificados} cambios` : 'Nada que aplicar'}
        </button>
      </div>
    </>
  )
}

function Contador({ n, etiqueta, clase }: { n: number; etiqueta: string; clase: string }) {
  return (
    <div className="rounded-xl bg-surface-2 py-2">
      <p className={`text-2xl font-black ${clase}`}>{n}</p>
      <p className="text-xs text-muted">{etiqueta}</p>
    </div>
  )
}

function Grupo<T>({ titulo, items, render }: { titulo: string; items: Cambio<T>[]; render: (c: Cambio<T>) => React.ReactNode }) {
  const [verIguales, setVerIguales] = useState(false)
  if (!items.length) return null
  const relevantes = items.filter((c) => c.tipo !== 'igual')
  const iguales = items.length - relevantes.length
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-bold text-muted uppercase">
        {titulo} ({items.length})
      </h3>
      <ul className="card divide-y divide-line">
        {(verIguales ? items : relevantes).map((c, i) => (
          <li key={i} className="p-3">
            {render(c)}
          </li>
        ))}
        {iguales > 0 && (
          <li>
            <button className="w-full p-3 text-left text-sm text-muted" onClick={() => setVerIguales((v) => !v)}>
              {verIguales ? 'Ocultar' : 'Mostrar'} {iguales} sin cambios
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}

function Etiqueta({ tipo }: { tipo: Cambio<unknown>['tipo'] }) {
  const m = { nuevo: ['Nuevo', 'bg-ok/15 text-ok'], modificado: ['Modifica', 'bg-warn/20 text-ink'], igual: ['Igual', 'bg-surface-2 text-muted'] }[tipo]
  return <span className={`chip ${m[1]}`}>{m[0]}</span>
}

const NOMBRE_CAMPO: Record<string, string> = {
  titulo: 'título',
  descripcion: 'descripción',
  pasos: 'pasos',
  duracionPlanSeg: 'duración',
  distanciaPlanM: 'distancia',
  nombre: 'nombre',
  deporte: 'deporte',
  prioridad: 'prioridad',
  notas: 'notas',
  texto: 'texto',
}

function resumen(s: Sesion) {
  return [formatDuracion(duracionPlan(s)), formatDistancia(distanciaPlan(s), s.deporte)].filter((x) => x !== '–').join(' · ')
}

function LineaSesion({ c, etiqueta }: { c: Cambio<Sesion>; etiqueta?: string }) {
  const s = c.nuevo
  return (
    <div className="space-y-1 text-sm">
      <div className="flex items-center gap-2">
        <Etiqueta tipo={c.tipo} />
        <span className="shrink-0 text-muted">{etiqueta ?? (s.fecha ? diaMes(s.fecha) : 'Sin día')}</span>
        <span style={{ color: DEPORTE_INFO[s.deporte].color }}>
          <GlifoDeporte deporte={s.deporte} size={16} />
        </span>
        <span className="truncate font-semibold">{s.titulo}</span>
      </div>
      <p className="text-xs text-muted">
        {resumen(s)} {s.pasos.length > 0 && `· ${s.pasos.length} pasos`}
      </p>
      {c.tipo === 'modificado' && c.anterior && (
        <div className="rounded-lg bg-surface-2 p-2 text-xs">
          <p>
            Cambia: <b>{c.campos?.map((x) => NOMBRE_CAMPO[x] ?? x).join(', ')}</b>
          </p>
          <p className="text-muted">
            Antes: {resumen(c.anterior) || '—'} {c.anterior.pasos.length > 0 && `· ${c.anterior.pasos.length} pasos`}
          </p>
          {c.anterior.realizado?.hecho && <p className="text-ok">Se conserva lo que registraste (hecha, RPE, notas).</p>}
        </div>
      )}
    </div>
  )
}

function LineaEvento({ c }: { c: Cambio<Evento> }) {
  return (
    <div className="space-y-1 text-sm">
      <div className="flex items-center gap-2">
        <Etiqueta tipo={c.tipo} />
        <span className="text-muted">{diaMes(c.nuevo.fecha)}</span>
        <span className="font-semibold">🏁 {c.nuevo.nombre}</span>
        <span className="chip bg-surface-2">{c.nuevo.prioridad}</span>
      </div>
      {c.tipo === 'modificado' && <p className="text-xs text-muted">Cambia: {c.campos?.map((x) => NOMBRE_CAMPO[x] ?? x).join(', ')}</p>}
    </div>
  )
}

function LineaNota({ c }: { c: Cambio<NotaDia> }) {
  return (
    <div className="space-y-1 text-sm">
      <div className="flex items-center gap-2">
        <Etiqueta tipo={c.tipo} />
        <span className="text-muted">{diaMes(c.nuevo.fecha)}</span>
      </div>
      {c.tipo === 'modificado' && <p className="text-xs text-muted line-through">{c.anterior?.texto}</p>}
      <p className="text-xs">{c.nuevo.texto}</p>
    </div>
  )
}
