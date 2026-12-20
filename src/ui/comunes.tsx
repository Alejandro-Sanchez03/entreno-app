import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ESTADO_INFO, type Estado } from '../domain/compliance'
import { hoyISO } from '../domain/dates'
import { DEPORTE_INFO } from '../domain/sports'
import type { Deporte } from '../domain/types'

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
    <header className="pt-safe sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-3">
        {atras && (
          <button aria-label="Volver" onClick={() => (history.length > 1 ? nav(-1) : nav('/'))} className="-ml-2 rounded-full p-2 text-xl leading-none text-primary">
            ‹
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{titulo}</h1>
          {subtitulo && <p className="truncate text-xs text-muted">{subtitulo}</p>}
        </div>
        {acciones}
      </div>
    </header>
  )
}

export function Pagina({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-xl space-y-4 px-4 pt-4 pb-28">{children}</main>
}

export function IconoDeporte({ deporte, tam = 'md' }: { deporte: Deporte; tam?: 'sm' | 'md' | 'lg' }) {
  const info = DEPORTE_INFO[deporte]
  const cls = tam === 'sm' ? 'h-6 w-6 text-sm' : tam === 'lg' ? 'h-12 w-12 text-2xl' : 'h-9 w-9 text-lg'
  return (
    <span
      title={info.nombre}
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${cls}`}
      style={{ background: `color-mix(in srgb, ${info.color} 18%, transparent)` }}
    >
      {info.icono}
    </span>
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
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="absolute inset-0 bg-black/40" onClick={onCerrar} />
      <div className="pb-safe relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-surface shadow-xl sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-5 py-3">
          <h2 className="text-base font-bold">{titulo}</h2>
          <button onClick={onCerrar} className="rounded-full px-2 text-2xl leading-none text-muted" aria-label="Cerrar">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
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
    <div className="card flex flex-col items-center gap-2 px-6 py-8 text-center">
      <span className="text-3xl">{icono}</span>
      <p className="font-semibold">{titulo}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  )
}

export function Segmentado<T extends string>({ opciones, valor, onChange }: { opciones: { id: T; nombre: string }[]; valor: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-surface-2 p-1">
      {opciones.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${valor === o.id ? 'bg-primary text-primary-ink shadow-sm' : 'text-muted'}`}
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
