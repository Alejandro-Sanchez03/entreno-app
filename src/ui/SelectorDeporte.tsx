import { DEPORTE_INFO } from '../domain/sports'
import { DEPORTES, type Deporte } from '../domain/types'
import { GlifoDeporte } from './iconos'

export function SelectorDeporte({ valor, onChange }: { valor: Deporte; onChange: (d: Deporte) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {DEPORTES.map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => onChange(d)}
          className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-bold ${valor === d ? 'border-transparent ring-2' : 'border-line bg-surface'}`}
          style={valor === d ? { background: `color-mix(in srgb, ${DEPORTE_INFO[d].color} 18%, transparent)`, ['--tw-ring-color' as string]: DEPORTE_INFO[d].color } : undefined}
        >
          <span style={{ color: DEPORTE_INFO[d].color }}>
            <GlifoDeporte deporte={d} size={24} />
          </span>
          {DEPORTE_INFO[d].nombre}
        </button>
      ))}
    </div>
  )
}
