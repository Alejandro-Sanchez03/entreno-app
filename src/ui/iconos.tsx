import { Dumbbell, Footprints, WavesHorizontal, type LucideProps } from 'lucide-react'
import type { Deporte } from '../domain/types'

/** Bicicleta dibujada en el mismo estilo de línea que el resto de iconos. */
function Bici({ size = 24, strokeWidth = 2, className, ...rest }: LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...(rest as React.SVGProps<SVGSVGElement>)}
    >
      <circle cx="5.5" cy="16.5" r="3.5" />
      <circle cx="18.5" cy="16.5" r="3.5" />
      <path d="M5.5 16.5 9.5 9h6l3 7.5" />
      <path d="m9.5 9 3 7.5h-7" />
      <path d="M8 6h3" />
      <path d="M15.5 9 14.5 6H17" />
    </svg>
  )
}

const GLIFOS: Record<Deporte, (p: LucideProps) => React.ReactNode> = {
  carrera: (p) => <Footprints {...p} />,
  natacion: (p) => <WavesHorizontal {...p} />,
  bici: (p) => <Bici {...p} />,
  fuerza: (p) => <Dumbbell {...p} />,
}

export function GlifoDeporte({ deporte, ...p }: LucideProps & { deporte: Deporte }) {
  return GLIFOS[deporte]({ strokeWidth: 2.2, ...p })
}
