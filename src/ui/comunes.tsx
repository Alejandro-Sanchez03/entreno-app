import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { ESTADO_INFO, type Estado } from '../domain/compliance'
import { hoyISO } from '../domain/dates'
import { DEPORTE_INFO } from '../domain/sports'
import type { Deporte } from '../domain/types'
import { GlifoDeporte } from './iconos'

/** Fecha de hoy; se actualiza al volver a la app (por si cambia el día). */
export function useHoy(): string {
  const [hoy, setHoy] = useState(hoyISO)
  useEffect(() => {
    const f = () => setHoy(hoyISO())
    document.addEventListener('visibilitychange', f)
    const t = setInterval(f, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', f)
      clearInterval(t)
    }
  }, [])
  return hoy
}

export function Cabecera({ titulo, subtitulo, atras, acciones }: { titulo: ReactNode; subtitulo?: ReactNode; atras?: boolean; acciones?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="pt-safe sticky top-0 z-20 bg-bg/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-4 pt-3 pb-2">
        {atras && (
          <button
            aria-label="Volver"
            onClick={() => (history.length > 1 ? nav(-1) : nav('/'))}
            className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface active:scale-95"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className={`truncate font-extrabold tracking-tight ${atras ? 'text-lg' : 'text-2xl'}`}>{titulo}</h1>
          {subtitulo && <p className="truncate text-xs font-medium text-muted">{subtitulo}</p>}
        </div>
        {acciones}
      </div>
    </header>
  )
}

export function Pagina({ children }: { children: ReactNode }) {
  return <main className="aparecer mx-auto max-w-xl space-y-4 px-4 pt-3 pb-32">{children}</main>
}

export function IconoDeporte({ deporte, tam = 'md' }: { deporte: Deporte; tam?: 'sm' | 'md' | 'lg' }) {
  const info = DEPORTE_INFO[deporte]
  const [cls, px] = tam === 'sm' ? ['h-7 w-7 rounded-lg', 15] : tam === 'lg' ? ['h-14 w-14 rounded-2xl', 28] : ['h-11 w-11 rounded-xl', 22]
  return (
    <span
      title={info.nombre}
      className={`inline-flex shrink-0 items-center justify-center ${cls}`}
      style={{
        background: `color-mix(in srgb, ${info.color} 16%, transparent)`,
        color: info.color,
      }}
    >
      <GlifoDeporte deporte={deporte} size={px} />
    </span>
  )
}

/** Botón redondo de icono para cabeceras. */
export function BotonIcono({ onClick, etiqueta, children, oscuro }: { onClick?: () => void; etiqueta: string; children: ReactNode; oscuro?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={etiqueta}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full active:scale-95 ${oscuro ? 'bg-primary text-primary-ink' : 'border border-line bg-surface'}`}
    >
      {children}
    </button>
  )
}

export function PuntoEstado({ estado, tam = 10 }: { estado: Estado; tam?: number }) {
  return (
    <span
      title={ESTADO_INFO[estado].nombre}
      aria-label={ESTADO_INFO[estado].nombre}
      className="inline-block shrink-0 rounded-full"
      style={{ width: tam, height: tam, background: ESTADO_INFO[estado].color }}
    />
  )
}

export function Hoja({ abierta, onCerrar, titulo, children }: { abierta: boolean; onCerrar: () => void; titulo: string; children: ReactNode }) {
  useEffect(() => {
    if (!abierta) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    document.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [abierta, onCerrar])
  if (!abierta) return null
  // En el body, para quedar siempre por encima de la barra de navegación
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onCerrar} />
      <div className="pb-safe aparecer relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-surface shadow-2xl sm:rounded-[2rem]">
        <div className="sticky top-0 z-10 bg-surface px-5 pt-2 pb-3">
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line" />
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight">{titulo}</h2>
            <button onClick={onCerrar} className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-muted" aria-label="Cerrar">
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function Confirmar({
  abierta,
  titulo,
  children,
  textoConfirmar = 'Confirmar',
  peligro,
  onConfirmar,
  onCancelar,
}: {
  abierta: boolean
  titulo: string
  children: ReactNode
  textoConfirmar?: string
  peligro?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}) {
  return (
    <Hoja abierta={abierta} onCerrar={onCancelar} titulo={titulo}>
      <div className="space-y-4 text-sm">{children}</div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button className="btn btn-secondary" onClick={onCancelar}>
          Cancelar
        </button>
        <button className={`btn ${peligro ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirmar}>
          {textoConfirmar}
        </button>
      </div>
    </Hoja>
  )
}

export function Vacio({ icono, titulo, children }: { icono: string; titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[1.25rem] border border-dashed border-line px-6 py-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-3xl">{icono}</span>
      <p className="font-extrabold">{titulo}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  )
}

export function Segmentado<T extends string>({
  opciones,
  valor,
  onChange,
  compacto,
}: {
  opciones: { id: T; nombre: string }[]
  valor: T
  onChange: (v: T) => void
  compacto?: boolean
}) {
  return (
    <div className={`inline-flex shrink-0 rounded-full bg-surface-2 ${compacto ? 'p-0.5' : 'p-1'}`}>
      {opciones.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full font-bold transition ${compacto ? 'px-2.5 py-1 text-xs' : 'px-4 py-1.5 text-sm'} ${valor === o.id ? 'bg-primary text-primary-ink shadow-sm' : 'text-muted'}`}
        >
          {o.nombre}
        </button>
      ))}
    </div>
  )
}

/** Detecta deslizamiento horizontal para cambiar de semana/mes. */
export function useDeslizar(onIzquierda: () => void, onDerecha: () => void) {
  const [inicio, setInicio] = useState<{ x: number; y: number } | null>(null)
  return {
    onTouchStart: (e: React.TouchEvent) => setInicio({ x: e.touches[0].clientX, y: e.touches[0].clientY }),
    onTouchEnd: (e: React.TouchEvent) => {
      if (!inicio) return
      const dx = e.changedTouches[0].clientX - inicio.x
      const dy = e.changedTouches[0].clientY - inicio.y
      setInicio(null)
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? onIzquierda : onDerecha)()
    },
  }
}

export function descargar(nombre: string, contenido: string, tipo = 'application/json') {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
