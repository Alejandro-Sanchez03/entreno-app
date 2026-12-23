import { CheckCircle2, ChevronLeft, ChevronRight, GripVertical, Inbox, Timer, Trash2, Undo2, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { borrarSuelto, guardarSuelto, colocarSuelto, devolverABandeja, moverSesion, useAjustes, usePorColocar, useSesionesRango } from '../../db/repo'
import { cargaPlanificada, cargaRealizada } from '../../domain/carga'
import { addDays, diaMes, diaSemanaCorto, diasSemana, esFechaValida, fechaLarga, inicioSemana, parseISO, rangoSemana } from '../../domain/dates'
import { formatDistancia, formatDuracion, formatHoras } from '../../domain/format'
import { distanciaHecha, distanciaPlan, duracionHecha, duracionPlan } from '../../domain/plan'
import { DEPORTE_INFO } from '../../domain/sports'
import type { Ajustes, Deporte, Sesion, Suelto } from '../../domain/types'
import { Confirmar, Hoja, IconoDeporte, useDeslizar } from '../../ui/comunes'

/** Un bloque que se puede mover: un entreno de la bandeja o una sesión ya puesta en un día. */
type Bloque = { tipo: 'suelto'; s: Suelto } | { tipo: 'sesion'; s: Sesion }

const BANDEJA = 'bandeja'

interface Arrastre {
  b: Bloque
  x: number
  y: number
  ancho: number
  dx: number
  dy: number
  destino: string | null
}

interface Deshacer {
  texto: string
  accion: () => Promise<void>
}

const comoSesion = (s: Suelto): Sesion => ({ ...s, fecha: '' })
const sesionDe = (b: Bloque): Sesion => (b.tipo === 'suelto' ? comoSesion(b.s) : b.s)
const movible = (b: Bloque) => b.tipo === 'suelto' || (!b.s.realizado?.hecho && !b.s.libre)
const origen = (b: Bloque) => (b.tipo === 'suelto' ? BANDEJA : b.s.fecha)

function nombreDestino(d: string) {
  return d === BANDEJA ? 'Por colocar' : `${diaSemanaCorto(d)} ${parseISO(d).getDate()}`
}

export function VistaSemana({ fecha, hoy, ir }: { fecha: string; hoy: string; ir: (f: string) => void }) {
  const lunes = inicioSemana(fecha)
  const dias = diasSemana(lunes)
  const sesiones = useSesionesRango(dias[0], dias[6])
  const todos = usePorColocar()
  // La bandeja muestra lo de esta semana, lo que no tiene semana y lo atrasado
  const bandeja = todos?.filter((s) => !s.semana || s.semana <= lunes).sort((a, b) => (a.semana ?? '').localeCompare(b.semana ?? ''))
  const siguientes = todos?.filter((s) => s.semana && s.semana > lunes).length ?? 0
  const ajustes = useAjustes()
  const [arrastre, setArrastre] = useState<Arrastre | null>(null)
  const [elegido, setElegido] = useState<Bloque | null>(null)
  const [borrar, setBorrar] = useState<Suelto | null>(null)
  const [deshacer, setDeshacer] = useState<Deshacer | null>(null)
  const deslizar = useDeslizar(
    () => ir(addDays(lunes, 7)),
    () => ir(addDays(lunes, -7)),
  )

  useEffect(() => {
    if (!deshacer) return
    const t = setTimeout(() => setDeshacer(null), 6000)
    return () => clearTimeout(t)
  }, [deshacer])

  async function mover(b: Bloque, destino: string) {
    const desde = origen(b)
    if (destino === desde) return
    const texto = `${b.s.titulo} → ${nombreDestino(destino)}`
    if (b.tipo === 'suelto') {
      await colocarSuelto(b.s.id, destino)
      setDeshacer({ texto, accion: () => devolverABandeja(b.s.id) })
    } else if (destino === BANDEJA) {
      await devolverABandeja(b.s.id)
      setDeshacer({ texto, accion: () => colocarSuelto(b.s.id, desde) })
    } else {
      await moverSesion(b.s.id, destino)
      setDeshacer({ texto, accion: () => moverSesion(b.s.id, desde) })
    }
    navigator.vibrate?.(10)
  }

  const porDia = new Map<string, Sesion[]>()
  for (const s of sesiones ?? []) porDia.set(s.fecha, [...(porDia.get(s.fecha) ?? []), s])

  return (
    <>
      <section className="card p-3" {...(arrastre ? {} : deslizar)}>
        <div className="flex items-center justify-between">
          <button className="flex h-9 w-9 items-center justify-center rounded-full active:bg-surface-2" onClick={() => ir(addDays(lunes, -7))} aria-label="Semana anterior">
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          <div className="text-center">
            <p className="text-base font-extrabold tracking-tight">{rangoSemana(lunes)}</p>
            <ResumenSemana sesiones={sesiones ?? []} ajustes={ajustes} />
          </div>
          <button className="flex h-9 w-9 items-center justify-center rounded-full active:bg-surface-2" onClick={() => ir(addDays(lunes, 7))} aria-label="Semana siguiente">
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      </section>

      <ZonaDestino id={BANDEJA} arrastre={arrastre} className="card space-y-2 p-3">
        <div className="flex items-center gap-2">
          <Inbox size={18} strokeWidth={2.4} className="text-muted" />
          <h2 className="flex-1 font-extrabold tracking-tight">Por colocar</h2>
          {!!bandeja?.length && <span className="chip num bg-lime text-lime-ink">{bandeja.length}</span>}
        </div>
        {bandeja && bandeja.length === 0 && siguientes > 0 && <p className="text-sm text-muted">Todo colocado esta semana. Quedan {siguientes} en semanas siguientes.</p>}
        {bandeja && bandeja.length === 0 && !siguientes && (
          <p className="text-sm text-muted">
            No hay entrenos pendientes. Los que importes sin fecha desde{' '}
            <Link to="/importar" className="font-semibold text-ink underline">
              Importar
            </Link>{' '}
            aparecerán aquí.
          </p>
        )}
        {!!bandeja?.length && (
          <p className="text-xs text-muted">
            Arrástralos desde ⠿ hasta un día, o toca uno para elegir el día.
            {siguientes > 0 && ` Hay ${siguientes} más en semanas siguientes.`}
          </p>
        )}
        {bandeja?.map((s) => (
          <TarjetaBloque key={s.id} b={{ tipo: 'suelto', s }} lunes={lunes} ajustes={ajustes} arrastre={arrastre} setArrastre={setArrastre} onSoltar={mover} onTocar={setElegido} />
        ))}
      </ZonaDestino>

      <div className="space-y-2">
        {dias.map((d) => {
          const lista = porDia.get(d) ?? []
          return (
            <ZonaDestino key={d} id={d} arrastre={arrastre} className="card p-3">
              <div className="flex items-baseline gap-2">
                <button onClick={() => ir(d)} className={`text-sm font-extrabold ${d === hoy ? 'rounded-full bg-lime px-2 text-lime-ink' : ''}`}>
                  {diaSemanaCorto(d)} {parseISO(d).getDate()}
                </button>
                <span className="flex-1" />
                {lista.length > 0 && <TotalesDia sesiones={lista} ajustes={ajustes} />}
              </div>
              <div className="mt-2 space-y-2">
                {lista.map((s) => (
                  <TarjetaBloque key={s.id} b={{ tipo: 'sesion', s }} ajustes={ajustes} arrastre={arrastre} setArrastre={setArrastre} onSoltar={mover} onTocar={setElegido} />
                ))}
                {lista.length === 0 && <p className="rounded-xl border border-dashed border-line py-2 text-center text-xs text-muted">Descanso · suelta aquí</p>}
              </div>
            </ZonaDestino>
          )
        })}
      </div>

      {arrastre && createPortal(<Fantasma a={arrastre} ajustes={ajustes} />, document.body)}

      <HojaMover
        b={elegido}
        dias={dias}
        hoy={hoy}
        onCerrar={() => setElegido(null)}
        onMover={async (b, d) => {
          setElegido(null)
          await mover(b, d)
        }}
        onBorrar={(s) => {
          setElegido(null)
          setBorrar(s)
        }}
      />

      <Confirmar
        abierta={!!borrar}
        titulo="Quitar de Por colocar"
        textoConfirmar="Quitar"
        peligro
        onCancelar={() => setBorrar(null)}
        onConfirmar={async () => {
          if (borrar) {
            const s = borrar
            await borrarSuelto(s.id)
            setDeshacer({
              texto: `${s.titulo} quitado`,
              accion: () => guardarSuelto(s),
            })
          }
          setBorrar(null)
        }}
      >
        <p>
          ¿Quitar <b>{borrar?.titulo}</b> de la bandeja? No se pone en ningún día.
        </p>
      </Confirmar>

      {deshacer &&
        createPortal(
          <div
            className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-bg shadow-xl"
            style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
            role="status"
          >
            <span className="min-w-0 flex-1 truncate">{deshacer.texto}</span>
            <button
              className="flex items-center gap-1 font-bold text-lime"
              onClick={async () => {
                const d = deshacer
                setDeshacer(null)
                await d.accion()
              }}
            >
              <Undo2 size={16} strokeWidth={2.6} /> Deshacer
            </button>
          </div>,
          document.body,
        )}
    </>
  )
}

/* ---------- Totales ---------- */

function totales(sesiones: Sesion[], ajustes?: Ajustes) {
  let seg = 0
  let carga = 0
  for (const s of sesiones) {
    const hecha = !!s.realizado?.hecho
    seg += hecha ? duracionHecha(s) : (duracionPlan(s) ?? 0)
    carga += (hecha ? cargaRealizada(s, ajustes)?.valor : cargaPlanificada(s, ajustes)) ?? 0
  }
  return { seg, carga: Math.round(carga) }
}

function ResumenSemana({ sesiones, ajustes }: { sesiones: Sesion[]; ajustes?: Ajustes }) {
  const t = totales(sesiones, ajustes)
  return (
    <p className="num text-xs font-semibold text-muted">
      {sesiones.length} {sesiones.length === 1 ? 'sesión' : 'sesiones'} · {formatHoras(t.seg)} · carga {t.carga}
    </p>
  )
}

function TotalesDia({ sesiones, ajustes }: { sesiones: Sesion[]; ajustes?: Ajustes }) {
  const t = totales(sesiones, ajustes)
  return (
    <span className="num flex items-center gap-2 text-xs font-semibold text-muted">
      {t.seg > 0 && (
        <span className="inline-flex items-center gap-0.5">
          <Timer size={12} strokeWidth={2.5} />
          {formatDuracion(t.seg)}
        </span>
      )}
      {t.carga > 0 && (
        <span className="inline-flex items-center gap-0.5">
          <Zap size={12} strokeWidth={2.5} />
          {t.carga}
        </span>
      )}
    </span>
  )
}

/* ---------- Zonas y bloques ---------- */

function ZonaDestino({ id, arrastre, className, children }: { id: string; arrastre: Arrastre | null; className: string; children: React.ReactNode }) {
  const activa = arrastre?.destino === id && origen(arrastre.b) !== id
  return (
    <section data-destino={id} className={`${className} transition ${activa ? 'ring-2 ring-lime ring-offset-2 ring-offset-bg' : ''} ${arrastre && !activa ? 'opacity-90' : ''}`}>
      {children}
    </section>
  )
}

function Contenido({ b, ajustes, lunes }: { b: Bloque; ajustes?: Ajustes; lunes?: string }) {
  const atrasado = b.tipo === 'suelto' && lunes && b.s.semana && b.s.semana < lunes ? b.s.semana : null
  const s = sesionDe(b)
  const hecha = !!s.realizado?.hecho
  const dur = hecha ? duracionHecha(s) : duracionPlan(s)
  const dist = hecha ? distanciaHecha(s) : distanciaPlan(s)
  const carga = hecha ? cargaRealizada(s, ajustes)?.valor : cargaPlanificada(s, ajustes)
  return (
    <>
      <IconoDeporte deporte={s.deporte} tam="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold tracking-tight">{s.titulo}</p>
        <p className="num flex items-center gap-2 text-xs font-medium text-muted">
          {dur ? <span>{formatDuracion(dur)}</span> : null}
          {dist && (s.deporte === 'natacion' || !dur) ? <span>{formatDistancia(dist, s.deporte)}</span> : null}
          {carga != null && <span>⚡ {hecha ? Math.round(carga) : `≈${Math.round(carga)}`}</span>}
          {hecha && (
            <span className="inline-flex items-center gap-0.5 font-bold text-ok">
              <CheckCircle2 size={12} strokeWidth={2.6} /> Hecha
            </span>
          )}
          {s.libre && <span>Libre</span>}
          {atrasado && <span className="font-bold text-warn">De la semana del {diaMes(atrasado)}</span>}
        </p>
      </div>
    </>
  )
}

const color = (d: Deporte) => DEPORTE_INFO[d].color

function TarjetaBloque({
  b,
  lunes,
  ajustes,
  arrastre,
  setArrastre,
  onSoltar,
  onTocar,
}: {
  b: Bloque
  lunes?: string
  ajustes?: Ajustes
  arrastre: Arrastre | null
  setArrastre: (a: Arrastre | null | ((p: Arrastre | null) => Arrastre | null)) => void
  onSoltar: (b: Bloque, destino: string) => void
  onTocar: (b: Bloque) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const puede = movible(b)
  const arrastrando = arrastre?.b.s.id === b.s.id

  function empezar(e: React.PointerEvent) {
    if (!puede || !ref.current) return
    e.preventDefault()
    const r = ref.current.getBoundingClientRect()
    const a: Arrastre = {
      b,
      x: e.clientX,
      y: e.clientY,
      ancho: r.width,
      dx: e.clientX - r.left,
      dy: e.clientY - r.top,
      destino: origen(b),
    }
    setArrastre(a)
    navigator.vibrate?.(8)
    let y = e.clientY
    let x = e.clientX
    let raf = 0
    const destinoEn = (px: number, py: number) => (document.elementFromPoint(px, py)?.closest('[data-destino]') as HTMLElement | null)?.dataset.destino ?? null
    const paso = () => {
      const margen = 90
      const abajo = window.innerHeight - 130
      if (y < margen) window.scrollBy(0, -Math.ceil((margen - y) / 6))
      else if (y > abajo) window.scrollBy(0, Math.ceil((y - abajo) / 6))
      setArrastre((p) => (p ? { ...p, destino: destinoEn(x, y) } : p))
      raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    const mueve = (ev: PointerEvent) => {
      x = ev.clientX
      y = ev.clientY
      setArrastre((p) => (p ? { ...p, x, y, destino: destinoEn(x, y) } : p))
    }
    const fin = (ev: PointerEvent) => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', mueve)
      window.removeEventListener('pointerup', fin)
      window.removeEventListener('pointercancel', fin)
      const destino = ev.type === 'pointerup' ? destinoEn(ev.clientX, ev.clientY) : null
      setArrastre(null)
      if (destino) onSoltar(b, destino)
    }
    window.addEventListener('pointermove', mueve)
    window.addEventListener('pointerup', fin)
    window.addEventListener('pointercancel', fin)
  }

  const cuerpo = (
    <>
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: color(b.s.deporte) }} />
      <Contenido b={b} ajustes={ajustes} lunes={lunes} />
    </>
  )

  return (
    <div ref={ref} className={`relative flex items-stretch overflow-hidden rounded-2xl border border-line bg-surface transition ${arrastrando ? 'opacity-30' : ''}`}>
      {puede ? (
        <button className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-1 pl-3 text-left active:bg-surface-2" onClick={() => onTocar(b)} aria-label={`Mover ${b.s.titulo}`}>
          {cuerpo}
        </button>
      ) : (
        <Link to={`/sesion/${b.s.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-3 active:bg-surface-2">
          {cuerpo}
        </Link>
      )}
      {puede && (
        <span
          onPointerDown={empezar}
          className="flex w-11 shrink-0 cursor-grab touch-none items-center justify-center text-muted select-none active:cursor-grabbing active:bg-surface-2"
          aria-hidden
          title="Arrastrar"
        >
          <GripVertical size={20} strokeWidth={2.4} />
        </span>
      )}
    </div>
  )
}

function Fantasma({ a, ajustes }: { a: Arrastre; ajustes?: Ajustes }) {
  return (
    <div
      className="pointer-events-none fixed z-50 flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface py-2.5 pr-3 pl-3 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)]"
      style={{
        left: a.x - a.dx,
        top: a.y - a.dy,
        width: a.ancho,
        transform: 'rotate(-1.5deg) scale(1.03)',
      }}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: color(a.b.s.deporte) }} />
      <Contenido b={a.b} ajustes={ajustes} />
      {a.destino && a.destino !== origen(a.b) && <span className="chip shrink-0 bg-lime text-lime-ink">{nombreDestino(a.destino)}</span>}
    </div>
  )
}

/* ---------- Elegir día tocando ---------- */

function HojaMover({
  b,
  dias,
  hoy,
  onCerrar,
  onMover,
  onBorrar,
}: {
  b: Bloque | null
  dias: string[]
  hoy: string
  onCerrar: () => void
  onMover: (b: Bloque, destino: string) => void
  onBorrar: (s: Suelto) => void
}) {
  const [otra, setOtra] = useState('')
  if (!b) return null
  const actual = origen(b)
  return (
    <Hoja abierta onCerrar={onCerrar} titulo={b.s.titulo}>
      <p className="mb-3 text-sm text-muted">{b.tipo === 'suelto' ? '¿Qué día lo haces?' : `Ahora: ${fechaLarga(actual)}. ¿A qué día lo mueves?`}</p>
      <div className="grid grid-cols-7 gap-1.5">
        {dias.map((d) => (
          <button
            key={d}
            disabled={d === actual}
            onClick={() => onMover(b, d)}
            className={`flex flex-col items-center rounded-xl py-2 font-bold disabled:opacity-35 ${d === hoy ? 'bg-lime text-lime-ink' : 'bg-surface-2'} active:scale-95`}
          >
            <span className="text-[11px]">{diaSemanaCorto(d).slice(0, 2)}</span>
            <span className="num text-lg">{parseISO(d).getDate()}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input type="date" className="input flex-1" value={otra} onChange={(e) => setOtra(e.target.value)} aria-label="Otra fecha" />
        <button className="btn btn-secondary" disabled={!esFechaValida(otra) || otra === actual} onClick={() => onMover(b, otra)}>
          Otra fecha
        </button>
      </div>
      <div className="mt-4 space-y-2">
        {b.tipo === 'sesion' && (
          <>
            <button className="btn btn-secondary w-full" onClick={() => onMover(b, BANDEJA)}>
              <Inbox size={16} /> Devolver a Por colocar
            </button>
            <Link to={`/sesion/${b.s.id}`} className="btn btn-secondary w-full">
              Ver detalle
            </Link>
          </>
        )}
        {b.tipo === 'suelto' && (
          <button className="btn w-full text-bad" onClick={() => onBorrar(b.s)}>
            <Trash2 size={16} /> Quitar de la bandeja
          </button>
        )}
      </div>
    </Hoja>
  )
}
