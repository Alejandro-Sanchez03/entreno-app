import { ChevronLeft, ChevronRight, Flag, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAjustes, useEventos, useMetrica, useMetricasRango, useNotasRango, useSesionesRango } from '../../db/repo'
import { cargaPlanificada, cargaRealizada } from '../../domain/carga'
import { ESTADO_INFO, estadoCumplimiento } from '../../domain/compliance'
import { addDays, addMonths, diaSemanaCorto, diasCuadriculaMes, diasEntre, esFechaValida, fechaLarga, mesAnio, parseISO } from '../../domain/dates'
import { formatDistancia, formatHoras } from '../../domain/format'
import { formatMetrica, formatSueno, INFO_METRICA, type CampoMetrica, type MetricaDia } from '../../domain/metricas'
import { distanciaHecha, distanciaPlan, duracionHecha, duracionPlan } from '../../domain/plan'
import type { Ajustes, Evento, NotaDia, Sesion } from '../../domain/types'
import { Cabecera, Pagina, Segmentado, useDeslizar, useHoy } from '../../ui/comunes'
import { Barras } from '../../ui/graficos'
import { HojaAnadir } from '../../ui/HojaAnadir'
import { NotaDiaEditor } from '../../ui/NotaDia'
import { TarjetaSesion } from '../../ui/sesion'
import { VistaSemana } from './VistaSemana'

type Vista = 'semana' | 'mes' | 'graficos' | 'lista'

export function etiquetaDia(fecha: string, hoy: string): string {
  const n = diasEntre(hoy, fecha)
  const rel = { [-1]: 'ayer', 0: 'hoy', 1: 'mañana', 2: 'pasado mañana' }[n] ?? diaSemanaCorto(fecha).toLowerCase()
  return `${rel} · ${fechaLarga(fecha)}`
}

export default function CalendarioPage() {
  const hoy = useHoy()
  const [params, setParams] = useSearchParams()
  const v = params.get('vista')
  const vista: Vista = v === 'graficos' || v === 'lista' || v === 'semana' ? v : 'mes'
  const f = params.get('fecha')
  const fecha = f && esFechaValida(f) ? f : hoy
  const [anadir, setAnadir] = useState(false)
  const ir = (nf: string, nv: Vista = vista) => setParams({ vista: nv, fecha: nf }, { replace: true })

  return (
    <>
      <Cabecera
        titulo="Calendario"
        acciones={
          fecha !== hoy && (
            <button className="btn btn-primary h-9 px-3.5 py-0" onClick={() => ir(hoy)}>
              Hoy
            </button>
          )
        }
      />
      <Pagina>
        <div className="flex justify-center">
          <Segmentado
            opciones={[
              { id: 'semana', nombre: 'Semana' },
              { id: 'mes', nombre: 'Mes' },
              { id: 'graficos', nombre: 'Gráficos' },
              { id: 'lista', nombre: 'Lista' },
            ]}
            valor={vista}
            onChange={(nv) => ir(fecha, nv)}
          />
        </div>
        {vista === 'mes' && <VistaMes fecha={fecha} hoy={hoy} ir={ir} />}
        {vista === 'graficos' && <VistaGraficos fecha={fecha} hoy={hoy} ir={ir} />}
        {vista === 'semana' && <VistaSemana fecha={fecha} hoy={hoy} ir={ir} />}
        {(vista === 'mes' || vista === 'graficos') && <PanelDia fecha={fecha} hoy={hoy} onAnadir={() => setAnadir(true)} />}
        {vista === 'lista' && <VistaLista desde={fecha} hoy={hoy} />}
      </Pagina>
      <button
        onClick={() => setAnadir(true)}
        aria-label="Añadir"
        className="fixed right-4 bottom-24 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-lime text-lime-ink shadow-[0_10px_24px_-8px_rgb(0_0_0/0.5)] active:scale-95"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={26} strokeWidth={2.6} />
      </button>
      <HojaAnadir abierta={anadir} onCerrar={() => setAnadir(false)} fecha={fecha} />
    </>
  )
}

/* ---------- Mes ---------- */

function VistaMes({ fecha, hoy, ir }: { fecha: string; hoy: string; ir: (f: string) => void }) {
  const dias = diasCuadriculaMes(fecha)
  const sesiones = useSesionesRango(dias[0], dias[dias.length - 1])
  const notas = useNotasRango(dias[0], dias[dias.length - 1])
  const eventos = useEventos()
  const ajustes = useAjustes()
  const mover = (n: number) => ir(addMonths(fecha, n))
  const deslizar = useDeslizar(
    () => mover(1),
    () => mover(-1),
  )
  const mes = fecha.slice(0, 7)
  const porDia = agrupar(sesiones ?? [])
  const conNota = new Set((notas ?? []).map((n) => n.fecha))
  const conEvento = new Set((eventos ?? []).map((e) => e.fecha))

  return (
    <section className="card p-3" {...deslizar}>
      <div className="mb-2 flex items-center justify-between">
        <button className="flex h-9 w-9 items-center justify-center rounded-full active:bg-surface-2" onClick={() => mover(-1)} aria-label="Mes anterior">
          <ChevronLeft size={20} strokeWidth={2.5} />
        </button>
        <p className="text-base font-extrabold tracking-tight">{mesAnio(fecha)}</p>
        <button className="flex h-9 w-9 items-center justify-center rounded-full active:bg-surface-2" onClick={() => mover(1)} aria-label="Mes siguiente">
          <ChevronRight size={20} strokeWidth={2.5} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-extrabold text-muted">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <div key={d} className="pb-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {dias.map((d) => {
          const lista = porDia.get(d) ?? []
          const fuera = d.slice(0, 7) !== mes
          const esHoy = d === hoy
          const sel = d === fecha
          return (
            <button key={d} onClick={() => ir(d)} className={`flex flex-col items-center gap-0.5 py-1 ${fuera ? 'opacity-35' : ''}`} aria-label={fechaLarga(d)} aria-pressed={sel}>
              <span
                className={`num relative flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-bold ${esHoy ? 'bg-lime text-lime-ink' : lista.length ? 'bg-surface-2' : ''} ${sel ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`}
              >
                {parseISO(d).getDate()}
                {conEvento.has(d) && <Flag size={10} strokeWidth={3} className="absolute -top-0.5 -right-0.5 text-bad" fill="currentColor" />}
              </span>
              <span className="flex h-1.5 items-center gap-0.5">
                {lista.slice(0, 3).map((s) => (
                  <span key={s.id} className="h-1.5 w-1.5 rounded-full" style={{ background: ESTADO_INFO[estadoCumplimiento(s, hoy, ajustes)].color }} />
                ))}
                {conNota.has(d) && !lista.length && <span className="h-1.5 w-1.5 rounded-full border border-muted" />}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

/* ---------- Gráficos ---------- */

type Serie = 'duracion' | 'distancia' | 'carga' | 'suenoMin' | 'fcReposo' | 'vfc'
const SERIES: { id: Serie; nombre: string }[] = [
  { id: 'duracion', nombre: 'Tiempo' },
  { id: 'distancia', nombre: 'Distancia' },
  { id: 'carga', nombre: 'Carga' },
  { id: 'suenoMin', nombre: 'Sueño' },
  { id: 'fcReposo', nombre: 'FC reposo' },
  { id: 'vfc', nombre: 'VFC' },
]

function VistaGraficos({ fecha, hoy, ir }: { fecha: string; hoy: string; ir: (f: string) => void }) {
  const [serie, setSerie] = useState<Serie>('duracion')
  const desde = addDays(fecha, -6)
  const sesiones = useSesionesRango(desde, fecha)
  const metricas = useMetricasRango(desde, fecha)
  const ajustes = useAjustes()
  const mover = (n: number) => ir(addDays(fecha, 7 * n))
  const deslizar = useDeslizar(
    () => mover(1),
    () => mover(-1),
  )
  const dias = Array.from({ length: 7 }, (_, i) => addDays(desde, i))
  const porDia = agrupar(sesiones ?? [])
  const met = new Map((metricas ?? []).map((m) => [m.fecha, m]))
  const esMetrica = serie === 'suenoMin' || serie === 'fcReposo' || serie === 'vfc'

  const valor = (d: string, hecho: boolean): number => {
    const del = porDia.get(d) ?? []
    if (serie === 'duracion') return del.reduce((a, s) => a + (hecho ? duracionHecha(s) : s.libre ? 0 : (duracionPlan(s) ?? 0)), 0)
    if (serie === 'distancia') return del.reduce((a, s) => a + (hecho ? distanciaHecha(s) : s.libre ? 0 : (distanciaPlan(s) ?? 0)), 0)
    if (serie === 'carga') return del.reduce((a, s) => a + (hecho ? (cargaRealizada(s, ajustes)?.valor ?? 0) : (cargaPlanificada(s, ajustes) ?? 0)), 0)
    return hecho ? ((met.get(d)?.[serie as CampoMetrica] as number | undefined) ?? 0) : 0
  }
  const fmt = (v: number) =>
    serie === 'duracion' ? formatHoras(v) : serie === 'distancia' ? formatDistancia(v) : serie === 'suenoMin' ? formatSueno(v) : esMetrica ? formatMetrica(serie as CampoMetrica, v) : String(Math.round(v))
  const columnas = dias.map((d) => ({
    clave: d,
    etiqueta: diaSemanaCorto(d).slice(0, 3).toLowerCase(),
    hecho: valor(d, true),
    plan: esMetrica ? undefined : valor(d, false),
    destacada: d === fecha,
    onClick: () => ir(d),
  }))
  const total = columnas.reduce((a, c) => a + c.hecho, 0)
  const conDato = columnas.filter((c) => c.hecho > 0)

  return (
    <section className="card space-y-3 p-4" {...deslizar}>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4">
        {SERIES.map((s) => (
          <button key={s.id} onClick={() => setSerie(s.id)} className={`chip shrink-0 px-3 py-1.5 ${serie === s.id ? 'bg-primary text-primary-ink' : 'bg-surface-2'}`}>
            {s.nombre}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button className="flex h-8 w-8 items-center justify-center rounded-full active:bg-surface-2" onClick={() => mover(-1)} aria-label="Semana anterior">
          <ChevronLeft size={18} strokeWidth={2.5} />
        </button>
        <div className="text-center">
          <p className="num text-xl font-black">
            {conDato.length ? (esMetrica ? fmt(total / conDato.length) : fmt(total)) : '–'}
          </p>
          <p className="text-[11px] text-muted">
            {esMetrica ? 'media' : 'total'} · {diaSemanaCorto(desde)} {parseISO(desde).getDate()} – {diaSemanaCorto(fecha)} {parseISO(fecha).getDate()}
            {fecha > hoy && ' (futuro)'}
          </p>
        </div>
        <button className="flex h-8 w-8 items-center justify-center rounded-full active:bg-surface-2" onClick={() => mover(1)} aria-label="Semana siguiente">
          <ChevronRight size={18} strokeWidth={2.5} />
        </button>
      </div>
      <Barras columnas={columnas} alto={110} formato={fmt} colorHecho={esMetrica ? 'var(--color-swim)' : 'var(--color-ink)'} />
    </section>
  )
}

/* ---------- Panel del día seleccionado ---------- */

function PanelDia({ fecha, hoy, onAnadir }: { fecha: string; hoy: string; onAnadir: () => void }) {
  const sesiones = useSesionesRango(fecha, fecha)
  const eventos = useEventos()?.filter((e) => e.fecha === fecha)
  const ajustes = useAjustes()
  const metrica = useMetrica(fecha)
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-lg font-extrabold tracking-tight first-letter:uppercase">{etiquetaDia(fecha, hoy)}</h2>
        <button onClick={onAnadir} className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2" aria-label="Añadir a este día">
          <Plus size={18} strokeWidth={2.5} />
        </button>
      </div>
      {eventos?.map((e) => (
        <Link key={e.id} to="/eventos" className="flex items-center gap-3 rounded-[1.25rem] bg-lime p-4 text-lime-ink">
          <Flag size={20} strokeWidth={2.6} />
          <div>
            <p className="text-[11px] font-extrabold tracking-wider uppercase opacity-70">Evento · Prioridad {e.prioridad}</p>
            <p className="text-lg font-extrabold tracking-tight">{e.nombre}</p>
          </div>
        </Link>
      ))}
      {sesiones?.map((s) => <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} />)}
      {sesiones && !sesiones.length && !eventos?.length && (
        <button onClick={onAnadir} className="flex w-full items-center justify-center gap-1.5 rounded-[1.25rem] border border-dashed border-line px-3 py-4 text-sm font-semibold text-muted">
          <Plus size={15} strokeWidth={2.5} /> {fecha < hoy ? 'Registrar algo' : 'Planificar algo'} para este día
        </button>
      )}
      {metrica && <ResumenMetrica m={metrica} />}
      <NotaDiaEditor fecha={fecha} />
    </section>
  )
}

function ResumenMetrica({ m }: { m: MetricaDia }) {
  const campos = (['suenoMin', 'fcReposo', 'vfc', 'peso', 'fatiga', 'animo'] as CampoMetrica[]).filter((c) => m[c] != null)
  if (!campos.length) return null
  return (
    <Link to={`/metricas/registro/${m.fecha}`} className="card block p-3">
      <p className="titulo-seccion mb-2">Métricas del día</p>
      <div className="flex flex-wrap gap-1.5">
        {campos.map((c) => (
          <span key={c} className="chip bg-surface-2 py-1">
            {INFO_METRICA[c].icono} {INFO_METRICA[c].corto}: <b>{formatMetrica(c, m[c] as number)}</b>
          </span>
        ))}
      </div>
    </Link>
  )
}

/* ---------- Lista ---------- */

function VistaLista({ desde, hoy }: { desde: string; hoy: string }) {
  const [dias, setDias] = useState(21)
  const hasta = addDays(desde, dias - 1)
  const sesiones = useSesionesRango(desde, hasta)
  const notas = useNotasRango(desde, hasta)
  const eventos = useEventos()
  const ajustes = useAjustes()
  const [anadirEn, setAnadirEn] = useState<string | null>(null)
  const porDia = agrupar(sesiones ?? [])
  const notaDia = new Map((notas ?? []).map((n) => [n.fecha, n]))
  const eventoDia = new Map<string, Evento[]>()
  for (const e of eventos ?? []) eventoDia.set(e.fecha, [...(eventoDia.get(e.fecha) ?? []), e])

  return (
    <div className="space-y-2">
      {Array.from({ length: dias }, (_, i) => addDays(desde, i)).map((d) => (
        <DiaLista key={d} d={d} hoy={hoy} sesiones={porDia.get(d) ?? []} nota={notaDia.get(d)} eventos={eventoDia.get(d) ?? []} ajustes={ajustes} onAnadir={() => setAnadirEn(d)} />
      ))}
      <button className="btn btn-secondary w-full" onClick={() => setDias((n) => n + 21)}>
        Ver más días
      </button>
      <HojaAnadir abierta={!!anadirEn} onCerrar={() => setAnadirEn(null)} fecha={anadirEn ?? hoy} />
    </div>
  )
}

function DiaLista({ d, hoy, sesiones, nota, eventos, ajustes, onAnadir }: { d: string; hoy: string; sesiones: Sesion[]; nota?: NotaDia; eventos: Evento[]; ajustes?: Ajustes; onAnadir: () => void }) {
  const vacio = !sesiones.length && !eventos.length && !nota
  return (
    <section className={vacio ? '' : 'space-y-2 pb-2'}>
      <div className={`flex items-center justify-between ${vacio ? 'rounded-2xl border border-line px-4 py-3' : 'px-1 pt-1'}`}>
        <Link to={`/calendario?vista=mes&fecha=${d}`} className={`font-bold first-letter:uppercase ${d === hoy ? 'text-ink' : vacio ? 'text-muted' : ''}`}>
          {etiquetaDia(d, hoy)}
        </Link>
        <button onClick={onAnadir} className="flex h-7 w-7 items-center justify-center rounded-full text-muted active:bg-surface-2" aria-label={`Añadir el ${d}`}>
          <Plus size={18} strokeWidth={2.4} />
        </button>
      </div>
      {eventos.map((e) => (
        <p key={e.id} className="chip bg-lime py-1 text-lime-ink">
          <Flag size={12} strokeWidth={3} /> {e.nombre}
        </p>
      ))}
      {sesiones.map((s) => (
        <TarjetaSesion key={s.id} s={s} hoy={hoy} ajustes={ajustes} compacta />
      ))}
      {nota && <p className="truncate rounded-xl bg-surface-2 px-3 py-2 text-sm text-muted">📝 {nota.texto}</p>}
    </section>
  )
}

function agrupar(sesiones: Sesion[]): Map<string, Sesion[]> {
  const m = new Map<string, Sesion[]>()
  for (const s of sesiones) m.set(s.fecha, [...(m.get(s.fecha) ?? []), s])
  return m
}
