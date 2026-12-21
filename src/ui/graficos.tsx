import { useState } from 'react'
import type { ReactNode } from 'react'

/** Anillo dividido en segmentos de colores. */
export function Donut({ segmentos, tam = 104, grosor = 12, children }: { segmentos: { valor: number; color: string }[]; tam?: number; grosor?: number; children?: ReactNode }) {
  const total = segmentos.reduce((a, s) => a + s.valor, 0)
  const r = (tam - grosor) / 2
  const c = 2 * Math.PI * r
  const hueco = total > 1 ? 3 : 0
  const largos = segmentos.map((s) => (total ? (s.valor / total) * c : 0))
  const inicios = largos.map((_, i) => largos.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <div className="relative shrink-0" style={{ width: tam, height: tam }}>
      <svg width={tam} height={tam} className="-rotate-90">
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="var(--color-surface-2)" strokeWidth={grosor} />
        {total > 0 &&
          segmentos.map((s, i) => {
            if (!s.valor) return null
            return (
              <circle
                key={i}
                cx={tam / 2}
                cy={tam / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={grosor}
                strokeDasharray={`${Math.max(0.5, largos[i] - hueco)} ${c}`}
                strokeDashoffset={-inicios[i]}
              />
            )
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

export interface Columna {
  clave: string
  etiqueta: string
  hecho: number
  plan?: number
  destacada?: boolean
  onClick?: () => void
}

/** Barras verticales: fondo = planificado, barra = hecho. */
export function Barras({ columnas, alto = 120, formato, colorHecho = 'var(--color-ink)' }: { columnas: Columna[]; alto?: number; formato?: (v: number) => string; colorHecho?: string }) {
  const max = Math.max(1e-9, ...columnas.map((c) => Math.max(c.hecho, c.plan ?? 0)))
  return (
    <div className="flex items-end gap-1.5" style={{ height: alto + 34 }}>
      {columnas.map((c) => {
        const Tag = c.onClick ? 'button' : 'div'
        return (
          <Tag key={c.clave} onClick={c.onClick} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            {formato && <span className="num h-3.5 truncate text-[9px] font-bold text-muted">{c.hecho > 0 ? formato(c.hecho) : ''}</span>}
            <div className="relative flex w-full items-end justify-center" style={{ height: alto }}>
              {!!c.plan && <div className="absolute bottom-0 w-full rounded-t-md border-2 border-b-0 border-dashed border-line bg-surface-2/60" style={{ height: `${(c.plan / max) * 100}%` }} />}
              {c.hecho > 0 && <div className="relative w-2/3 rounded-t-md" style={{ height: `${Math.max(2, (c.hecho / max) * 100)}%`, background: c.destacada ? 'var(--color-lime)' : colorHecho, outline: c.destacada ? '1.5px solid var(--color-ink)' : undefined }} />}
            </div>
            <span className={`text-[10px] ${c.destacada ? 'font-extrabold text-ink' : 'text-muted'}`}>{c.etiqueta}</span>
          </Tag>
        )
      })}
    </div>
  )
}

/** Barra horizontal con una banda "normal" y un marcador. */
export function BarraRango({ min, max, banda, valor, color }: { min: number; max: number; banda?: [number, number]; valor: number; color: string }) {
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min || 1)) * 100))}%`
  return (
    <div className="relative h-2.5 rounded-full bg-surface-2">
      {banda && <div className="absolute inset-y-0 rounded-full" style={{ left: pos(banda[0]), right: `calc(100% - ${pos(banda[1])})`, background: 'color-mix(in srgb, var(--color-ok) 28%, transparent)' }} />}
      <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface shadow" style={{ left: pos(valor), background: color }} />
    </div>
  )
}

export interface SerieLinea {
  nombre: string
  valores: (number | null)[]
  color: string
  discontinua?: boolean
}

/** Gráfica de líneas simple con selección al tocar. */
export function Lineas({
  series,
  etiquetas,
  alto = 160,
  formato = (v) => String(Math.round(v)),
  barras,
  invertir,
}: {
  series: SerieLinea[]
  etiquetas: string[]
  alto?: number
  formato?: (v: number) => string
  /** Serie opcional dibujada como barras alrededor de cero (debajo de las líneas) */
  barras?: SerieLinea
  /** Eje invertido (p. ej. ritmo: más bajo = mejor arriba) */
  invertir?: boolean
}) {
  const [sel, setSel] = useState<number | null>(null)
  const n = etiquetas.length
  const W = 340
  const vals = series.flatMap((s) => s.valores).filter((v): v is number => v != null)
  if (!vals.length || n === 0) return <p className="py-6 text-center text-sm text-muted">Todavía no hay datos.</p>
  let min = Math.min(...vals)
  let max = Math.max(...vals)
  if (max - min < 1e-6) {
    min -= 1
    max += 1
  }
  const pad = (max - min) * 0.1
  min -= pad
  max += pad
  const bAlto = barras ? 50 : 0
  const H = alto + bAlto
  const x = (i: number) => (n === 1 ? W / 2 : 6 + (i / (n - 1)) * (W - 12))
  const y = (v: number) => {
    const t = (v - min) / (max - min)
    return 6 + (invertir ? t : 1 - t) * (alto - 12)
  }
  const camino = (vs: (number | null)[]) => {
    let p = ''
    let abierto = false
    vs.forEach((v, i) => {
      if (v == null) {
        abierto = false
        return
      }
      p += `${abierto ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `
      abierto = true
    })
    return p
  }
  const bVals = barras?.valores.filter((v): v is number => v != null) ?? []
  const bMax = Math.max(1, ...bVals.map(Math.abs))
  const cero = alto + bAlto / 2
  const i = sel ?? n - 1
  const tocar = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    setSel(Math.max(0, Math.min(n - 1, Math.round(((px - 6) / (W - 12)) * (n - 1)))))
  }
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-xs font-bold text-muted">{etiquetas[i]}</span>
        {[...series, ...(barras ? [barras] : [])].map((s) => (
          <span key={s.nombre} className="flex items-center gap-1.5 text-xs">
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
            <span className="text-muted">{s.nombre}</span>
            <b className="num">{s.valores[i] != null ? formato(s.valores[i]!) : '–'}</b>
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" onPointerDown={tocar} onPointerMove={(e) => e.buttons && tocar(e)} role="img">
        {barras && (
          <>
            <line x1={0} x2={W} y1={cero} y2={cero} stroke="var(--color-line)" />
            {barras.valores.map((v, k) =>
              v == null ? null : (
                <rect
                  key={k}
                  x={x(k) - Math.max(1, W / n / 2 - 0.5)}
                  width={Math.max(1, W / n - 1)}
                  y={v >= 0 ? cero - (v / bMax) * (bAlto / 2 - 2) : cero}
                  height={Math.abs(v / bMax) * (bAlto / 2 - 2)}
                  fill={barras.color}
                  opacity={0.55}
                />
              ),
            )}
          </>
        )}
        {series.map((s) => (
          <path key={s.nombre} d={camino(s.valores)} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.discontinua ? '5 4' : undefined} />
        ))}
        <line x1={x(i)} x2={x(i)} y1={0} y2={H} stroke="var(--color-muted)" strokeWidth={1} strokeDasharray="2 3" />
        {series.map((s) => (s.valores[i] != null ? <circle key={s.nombre} cx={x(i)} cy={y(s.valores[i]!)} r={4} fill={s.color} stroke="var(--color-surface)" strokeWidth={2} /> : null))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted">
        <span>{etiquetas[0]}</span>
        <span>{etiquetas[n - 1]}</span>
      </div>
    </div>
  )
}
