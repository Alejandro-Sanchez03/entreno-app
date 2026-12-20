import { useState, type ReactNode } from 'react'

/** Campo de duración en h / min / s. Valor en segundos (undefined = vacío). */
export function CampoDuracion({ valor, onChange, segundos = true }: { valor: number | undefined; onChange: (seg: number | undefined) => void; segundos?: boolean }) {
  const h = valor != null ? Math.floor(valor / 3600) : undefined
  const m = valor != null ? Math.floor((valor % 3600) / 60) : undefined
  const s = valor != null ? Math.round(valor % 60) : undefined
  const set = (nh?: number, nm?: number, ns?: number) => {
    if (nh == null && nm == null && ns == null) return onChange(undefined)
    onChange((nh ?? 0) * 3600 + (nm ?? 0) * 60 + (ns ?? 0))
  }
  const num = (v: string) => (v === '' ? undefined : Math.max(0, Number(v)))
  return (
    <div className="flex items-center gap-2">
      <Unidad u="h">
        <input className="input min-w-0 px-1 text-center" inputMode="numeric" type="number" min={0} value={valor != null && h ? h : ''} placeholder="0" onChange={(e) => set(num(e.target.value), m, s)} />
      </Unidad>
      <Unidad u="min">
        <input className="input min-w-0 px-1 text-center" inputMode="numeric" type="number" min={0} max={59} value={m ?? ''} placeholder="0" onChange={(e) => set(h, num(e.target.value), s)} />
      </Unidad>
      {segundos && (
        <Unidad u="s">
          <input className="input min-w-0 px-1 text-center" inputMode="numeric" type="number" min={0} max={59} value={s ?? ''} placeholder="0" onChange={(e) => set(h, m, num(e.target.value))} />
        </Unidad>
      )}
    </div>
  )
}

export function Unidad({ u, children }: { u: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-1">
      {children}
      <span className="text-sm text-muted">{u}</span>
    </label>
  )
}

export function Campo({ etiqueta, children, ayuda }: { etiqueta: string; children: ReactNode; ayuda?: ReactNode }) {
  return (
    <div>
      <span className="label">{etiqueta}</span>
      {children}
      {ayuda && <p className="mt-1 text-xs text-muted">{ayuda}</p>}
    </div>
  )
}

/** Input numérico opcional. Acepta coma decimal. */
export function CampoNumero({
  valor,
  onChange,
  decimales,
  placeholder,
  min = 0,
}: {
  valor: number | undefined
  onChange: (v: number | undefined) => void
  decimales?: boolean
  placeholder?: string
  min?: number
}) {
  const aTexto = (v: number | undefined) => (v != null ? String(v).replace('.', ',') : '')
  const [texto, setTexto] = useState(() => aTexto(valor))
  // Si el valor cambia desde fuera, se refleja en el campo
  const [previo, setPrevio] = useState(valor)
  if (valor !== previo) {
    setPrevio(valor)
    if (parsear(texto) !== valor) setTexto(aTexto(valor))
  }
  function parsear(t: string): number | undefined {
    const x = t.replace(',', '.').trim()
    if (x === '') return undefined
    const n = Number(x)
    if (!isFinite(n) || n < min) return NaN
    return decimales ? n : Math.round(n)
  }
  return (
    <input
      className="input"
      type="text"
      inputMode={decimales ? 'decimal' : 'numeric'}
      placeholder={placeholder}
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value)
        const n = parsear(e.target.value)
        if (n === undefined || !Number.isNaN(n)) onChange(n)
      }}
    />
  )
}
