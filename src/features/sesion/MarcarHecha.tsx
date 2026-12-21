import { useState } from 'react'
import { guardarSesion } from '../../db/repo'
import { cargaRealizada, FUENTE_CARGA } from '../../domain/carga'
import { ESTADO_INFO, estadoCumplimiento, ratioCumplimiento } from '../../domain/compliance'
import { distanciaPlan, duracionPlan } from '../../domain/plan'
import { RPE_DESCRIPCION, SENSACIONES } from '../../domain/sports'
import type { Ajustes, Deporte, Realizado, Sesion } from '../../domain/types'
import { Hoja, PuntoEstado } from '../../ui/comunes'
import { Campo, CampoDuracion, CampoNumero } from '../../ui/campos'

export type DatosRealizado = Omit<Realizado, 'registrado' | 'hecho'>

export function realizadoLimpio(r: DatosRealizado): Realizado {
  const limpio: Realizado = { hecho: true, registrado: new Date().toISOString() }
  if (r.duracionSeg) limpio.duracionSeg = r.duracionSeg
  if (r.distanciaM) limpio.distanciaM = r.distanciaM
  if (r.fcMedia) limpio.fcMedia = r.fcMedia
  if (r.rpe) limpio.rpe = r.rpe
  if (r.sensaciones) limpio.sensaciones = r.sensaciones
  if (r.notas?.trim()) limpio.notas = r.notas.trim()
  return limpio
}

/** Campos de lo realizado: tiempo, distancia, FC, RPE, sensaciones y notas. */
export function CamposRealizado({ r, set, deporte, extra }: { r: DatosRealizado; set: (p: Partial<DatosRealizado>) => void; deporte: Deporte; extra?: React.ReactNode }) {
  const natacion = deporte === 'natacion'
  return (
    <>
      <Campo etiqueta="Tiempo total">
        <CampoDuracion valor={r.duracionSeg} onChange={(v) => set({ duracionSeg: v })} />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        {deporte !== 'fuerza' && (
          <Campo etiqueta={natacion ? 'Distancia (m)' : 'Distancia (km)'}>
            <CampoNumero
              decimales={!natacion}
              valor={r.distanciaM != null ? (natacion ? r.distanciaM : r.distanciaM / 1000) : undefined}
              onChange={(v) => set({ distanciaM: v == null ? undefined : natacion ? v : Math.round(v * 1000) })}
            />
          </Campo>
        )}
        <Campo etiqueta="FC media (lpm)">
          <CampoNumero valor={r.fcMedia} onChange={(v) => set({ fcMedia: v })} placeholder="Opcional" />
        </Campo>
      </div>

      {extra}

      <Campo etiqueta="Esfuerzo percibido (RPE)" ayuda={r.rpe ? `${r.rpe} · ${RPE_DESCRIPCION[r.rpe]}` : 'Del 1 (muy suave) al 10 (máximo)'}>
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => set({ rpe: r.rpe === n ? undefined : n })}
              className={`aspect-square rounded-lg text-sm font-bold transition ${r.rpe === n ? 'text-white' : 'bg-surface-2 text-ink'}`}
              style={r.rpe === n ? { background: `hsl(${130 - n * 13} 70% 42%)` } : undefined}
            >
              {n}
            </button>
          ))}
        </div>
      </Campo>

      <Campo etiqueta="Sensaciones">
        <div className="grid grid-cols-5 gap-2">
          {SENSACIONES.map((x) => (
            <button
              key={x.valor}
              type="button"
              onClick={() => set({ sensaciones: r.sensaciones === x.valor ? undefined : x.valor })}
              className={`flex flex-col items-center rounded-xl py-2 transition ${r.sensaciones === x.valor ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface-2'}`}
            >
              <span className="text-2xl">{x.icono}</span>
              <span className="text-[10px] font-semibold text-muted">{x.nombre}</span>
            </button>
          ))}
        </div>
      </Campo>

      <Campo etiqueta="Notas">
        <textarea rows={3} className="input" placeholder="¿Cómo ha ido? Molestias, clima, material…" value={r.notas} onChange={(e) => set({ notas: e.target.value })} />
      </Campo>
    </>
  )
}

/** Línea con la carga que saldrá con los datos introducidos. */
export function AvisoCarga({ s, ajustes }: { s: Sesion; ajustes?: Ajustes }) {
  const c = cargaRealizada(s, ajustes)
  if (!c) return null
  return (
    <p className="text-xs text-muted">
      Carga: <b className="num text-ink">{c.valor}</b> · {FUENTE_CARGA[c.fuente]}
    </p>
  )
}

export function MarcarHecha(props: { s: Sesion; abierta: boolean; onCerrar: () => void; ajustes?: Ajustes }) {
  if (!props.abierta) return null
  return <Formulario {...props} />
}

function Formulario({ s, onCerrar, ajustes }: { s: Sesion; onCerrar: () => void; ajustes?: Ajustes }) {
  const previo = s.realizado
  const [r, setR] = useState<DatosRealizado>(() => ({
    duracionSeg: previo?.duracionSeg ?? (s.libre ? undefined : duracionPlan(s)),
    distanciaM: previo?.distanciaM ?? (s.libre ? undefined : distanciaPlan(s)),
    fcMedia: previo?.fcMedia,
    rpe: previo?.rpe,
    sensaciones: previo?.sensaciones,
    notas: previo?.notas ?? '',
  }))
  const set = (p: Partial<DatosRealizado>) => setR((x) => ({ ...x, ...p }))

  const simulada: Sesion = { ...s, realizado: { ...r, hecho: true, registrado: '' } }
  const estado = estadoCumplimiento(simulada, '9999-12-31', ajustes)
  const ratio = ratioCumplimiento(simulada)

  async function guardar() {
    await guardarSesion({ ...s, realizado: realizadoLimpio(r) })
    onCerrar()
  }

  return (
    <Hoja abierta onCerrar={onCerrar} titulo={previo?.hecho ? 'Editar lo realizado' : 'Marcar como hecha'}>
      <div className="space-y-5">
        <CamposRealizado
          r={r}
          set={set}
          deporte={s.deporte}
          extra={
            <div className="space-y-1 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              {!s.libre && (
                <p className="flex items-center gap-2">
                  <PuntoEstado estado={estado} />
                  <span className="font-semibold">{ESTADO_INFO[estado].nombre}</span>
                  {ratio != null && <span className="text-muted">· {Math.round(ratio * 100)} % de lo planificado</span>}
                </p>
              )}
              <AvisoCarga s={simulada} ajustes={ajustes} />
            </div>
          }
        />
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-secondary" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={guardar}>
            Guardar
          </button>
        </div>
      </div>
    </Hoja>
  )
}
