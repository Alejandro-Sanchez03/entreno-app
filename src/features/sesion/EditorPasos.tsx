import { formatRitmo, parseRitmo, unidadRitmo } from '../../domain/format'
import { nuevoId } from '../../domain/plan'
import { TIPO_PASO_INFO } from '../../domain/sports'
import type { Deporte, Objetivo, Paso, TipoPaso } from '../../domain/types'
import { CampoDuracion, CampoNumero } from '../../ui/campos'

const TIPOS: TipoPaso[] = ['calentamiento', 'activo', 'intervalo', 'recuperacion', 'descanso', 'enfriamiento']

type TipoObj = Objetivo['tipo'] | 'ninguno'
const OBJETIVOS: { id: TipoObj; nombre: string }[] = [
  { id: 'ninguno', nombre: 'Sin objetivo' },
  { id: 'zonaFC', nombre: 'Zona de FC' },
  { id: 'fc', nombre: 'FC (lpm)' },
  { id: 'ritmo', nombre: 'Ritmo' },
  { id: 'velocidad', nombre: 'Velocidad (km/h)' },
  { id: 'potencia', nombre: 'Potencia (W)' },
  { id: 'rpe', nombre: 'RPE' },
]

function objetivoPorDefecto(t: TipoObj): Objetivo | undefined {
  switch (t) {
    case 'ninguno':
      return undefined
    case 'zonaFC':
      return { tipo: 'zonaFC', desde: 2, hasta: 2 }
    case 'rpe':
      return { tipo: 'rpe', valor: 5 }
    case 'ritmo':
      return { tipo: 'ritmo', min: 300, max: 300 }
    default:
      return { tipo: t, min: 0, max: 0 }
  }
}

function pasoNuevo(tipo: TipoPaso = 'activo'): Paso {
  return { id: nuevoId(), tipo, duracion: { tipo: 'tiempo', seg: 600 } }
}

export function EditorPasos({ pasos, onChange, deporte, anidado }: { pasos: Paso[]; onChange: (p: Paso[]) => void; deporte: Deporte; anidado?: boolean }) {
  const cambiar = (i: number, p: Paso) => onChange(pasos.map((x, j) => (j === i ? p : x)))
  const mover = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= pasos.length) return
    const n = [...pasos]
    ;[n[i], n[j]] = [n[j], n[i]]
    onChange(n)
  }
  const quitar = (i: number) => onChange(pasos.filter((_, j) => j !== i))

  return (
    <div className="space-y-2">
      {pasos.map((p, i) => (
        <div key={p.id} className={`rounded-xl border p-3 ${p.tipo === 'repeticion' ? 'border-dashed border-primary/60 bg-primary-soft/30' : 'border-line bg-surface-2'}`}>
          <div className="mb-2 flex items-center gap-1">
            {p.tipo === 'repeticion' ? (
              <label className="flex flex-1 items-center gap-2 text-sm font-bold text-primary">
                Repetir
                <input
                  className="input w-20 py-1.5 text-center"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={p.veces ?? 1}
                  onChange={(e) => cambiar(i, { ...p, veces: Math.max(1, Number(e.target.value) || 1) })}
                />
                veces
              </label>
            ) : (
              <select className="input flex-1 py-1.5" value={p.tipo} onChange={(e) => cambiar(i, { ...p, tipo: e.target.value as TipoPaso })}>
                {TIPOS.map((t) => (
                  <option key={t} value={t}>
                    {TIPO_PASO_INFO[t]}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="btn px-2 py-1 text-muted" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">
              ↑
            </button>
            <button type="button" className="btn px-2 py-1 text-muted" onClick={() => mover(i, 1)} disabled={i === pasos.length - 1} aria-label="Bajar">
              ↓
            </button>
            <button type="button" className="btn px-2 py-1 text-bad" onClick={() => quitar(i)} aria-label="Quitar paso">
              ✕
            </button>
          </div>
          {p.tipo === 'repeticion' ? (
            <EditorPasos pasos={p.pasos ?? []} onChange={(sub) => cambiar(i, { ...p, pasos: sub })} deporte={deporte} anidado />
          ) : (
            <EditorPaso p={p} onChange={(np) => cambiar(i, np)} deporte={deporte} />
          )}
        </div>
      ))}
      <div className="flex gap-2">
        <button type="button" className="btn btn-secondary flex-1" onClick={() => onChange([...pasos, pasoNuevo(pasos.length ? 'activo' : 'calentamiento')])}>
          + Paso
        </button>
        {!anidado && (
          <button
            type="button"
            className="btn btn-secondary flex-1"
            onClick={() =>
              onChange([
                ...pasos,
                {
                  id: nuevoId(),
                  tipo: 'repeticion',
                  veces: 4,
                  pasos: [
                    { ...pasoNuevo('intervalo'), duracion: { tipo: 'tiempo', seg: 180 } },
                    { ...pasoNuevo('recuperacion'), duracion: { tipo: 'tiempo', seg: 90 } },
                  ],
                },
              ])
            }
          >
            + Repetición
          </button>
        )}
      </div>
    </div>
  )
}

function EditorPaso({ p, onChange, deporte }: { p: Paso; onChange: (p: Paso) => void; deporte: Deporte }) {
  const tipoDur = p.duracion?.tipo ?? 'abierto'
  const tipoObj: TipoObj = p.objetivo?.tipo ?? 'ninguno'
  const o = p.objetivo
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <select
          className="input w-28 shrink-0 px-2 py-1.5"
          value={tipoDur}
          onChange={(e) => {
            const t = e.target.value
            onChange({ ...p, duracion: t === 'tiempo' ? { tipo: 'tiempo', seg: 600 } : t === 'distancia' ? { tipo: 'distancia', m: deporte === 'natacion' ? 100 : 1000 } : { tipo: 'abierto' } })
          }}
        >
          <option value="tiempo">Tiempo</option>
          <option value="distancia">Distancia</option>
          <option value="abierto">Libre</option>
        </select>
        <div className="min-w-0 flex-1">
          {p.duracion?.tipo === 'tiempo' && <CampoDuracion valor={p.duracion.seg} onChange={(v) => onChange({ ...p, duracion: { tipo: 'tiempo', seg: v ?? 0 } })} />}
          {p.duracion?.tipo === 'distancia' && (
            <label className="flex items-center gap-1">
              <CampoNumero valor={p.duracion.m} onChange={(v) => onChange({ ...p, duracion: { tipo: 'distancia', m: v ?? 0 } })} />
              <span className="text-sm text-muted">m</span>
            </label>
          )}
          {tipoDur === 'abierto' && <p className="py-2 text-sm text-muted">Hasta pulsar vuelta</p>}
        </div>
      </div>

      <div className="flex gap-2">
        <select className="input w-28 shrink-0 px-2 py-1.5" value={tipoObj} onChange={(e) => onChange({ ...p, objetivo: objetivoPorDefecto(e.target.value as TipoObj) })}>
          {OBJETIVOS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.id === 'ritmo' ? `Ritmo (${unidadRitmo(deporte)})` : x.nombre}
            </option>
          ))}
        </select>
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {o?.tipo === 'zonaFC' && (
            <>
              <SelectZona valor={o.desde} onChange={(d) => onChange({ ...p, objetivo: { ...o, desde: d, hasta: Math.max(d, o.hasta) } })} />
              <span className="text-muted">–</span>
              <SelectZona valor={o.hasta} onChange={(h) => onChange({ ...p, objetivo: { ...o, hasta: h, desde: Math.min(h, o.desde) } })} />
            </>
          )}
          {o?.tipo === 'rpe' && (
            <select className="input py-1.5" value={o.valor} onChange={(e) => onChange({ ...p, objetivo: { tipo: 'rpe', valor: Number(e.target.value) } })}>
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          )}
          {o?.tipo === 'ritmo' && (
            <>
              <CampoRitmo valor={o.min} onChange={(v) => onChange({ ...p, objetivo: { ...o, min: v } })} />
              <span className="text-muted">–</span>
              <CampoRitmo valor={o.max} onChange={(v) => onChange({ ...p, objetivo: { ...o, max: v } })} />
            </>
          )}
          {(o?.tipo === 'fc' || o?.tipo === 'velocidad' || o?.tipo === 'potencia') && (
            <>
              <CampoNumero decimales={o.tipo === 'velocidad'} valor={o.min || undefined} onChange={(v) => onChange({ ...p, objetivo: { ...o, min: v ?? 0 } })} />
              <span className="text-muted">–</span>
              <CampoNumero decimales={o.tipo === 'velocidad'} valor={o.max || undefined} onChange={(v) => onChange({ ...p, objetivo: { ...o, max: v ?? 0 } })} />
            </>
          )}
        </div>
      </div>
      <input className="input py-1.5 text-sm" placeholder={deporte === 'fuerza' ? 'Ejercicio, p. ej. Sentadilla 4×8 · 60 kg' : 'Nota (opcional)'} value={p.nota ?? ''} onChange={(e) => onChange({ ...p, nota: e.target.value || undefined })} />
    </div>
  )
}

function SelectZona({ valor, onChange }: { valor: number; onChange: (z: number) => void }) {
  return (
    <select className="input py-1.5" value={valor} onChange={(e) => onChange(Number(e.target.value))}>
      {[1, 2, 3, 4, 5].map((z) => (
        <option key={z} value={z}>
          Z{z}
        </option>
      ))}
    </select>
  )
}

function CampoRitmo({ valor, onChange }: { valor: number; onChange: (s: number) => void }) {
  return (
    <input
      className="input min-w-0 px-1 py-1.5 text-center"
      inputMode="text"
      placeholder="m:ss"
      defaultValue={valor ? formatRitmo(valor) : ''}
      onBlur={(e) => {
        const s = parseRitmo(e.target.value)
        if (s != null) {
          onChange(s)
          e.target.value = formatRitmo(s)
        } else e.target.value = valor ? formatRitmo(valor) : ''
      }}
    />
  )
}
