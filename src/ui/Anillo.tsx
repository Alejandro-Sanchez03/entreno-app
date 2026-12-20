import type { ReactNode } from 'react'

/** Anillo de progreso (0–1). Se pasa de 1 con un segundo tramo más claro. */
export function Anillo({ valor, tam = 104, grosor = 11, color = 'var(--color-lime)', fondo = 'rgb(255 255 255 / 0.12)', children }: { valor: number; tam?: number; grosor?: number; color?: string; fondo?: string; children?: ReactNode }) {
  const r = (tam - grosor) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, valor))
  return (
    <div className="relative shrink-0" style={{ width: tam, height: tam }}>
      <svg width={tam} height={tam} className="-rotate-90">
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={fondo} strokeWidth={grosor} />
        <circle
          cx={tam / 2}
          cy={tam / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={grosor}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}
