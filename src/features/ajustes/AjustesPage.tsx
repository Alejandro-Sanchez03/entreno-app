import { useState } from 'react'
import { guardarAjustes, useAjustes } from '../../db/repo'
import { formatRitmo, parseRitmo } from '../../domain/format'
import { DEPORTE_INFO } from '../../domain/sports'
import { DEPORTES, type Ajustes, type ConfigZonas, type Deporte, type MetodoZonas } from '../../domain/types'
import { calcularZonas, METODOS, NOMBRES_ZONAS, tablaPorcentajes } from '../../domain/zones'
import { Cabecera, Pagina } from '../../ui/comunes'
import { Campo, CampoNumero } from '../../ui/campos'
import { GlifoDeporte } from '../../ui/iconos'

export default function AjustesPage() {
  const a = useAjustes()
  if (!a) return null
  return <Formulario inicial={a} />
}

const COLOR_ZONA = ['var(--color-z1)', 'var(--color-z2)', 'var(--color-z3)', 'var(--color-z4)', 'var(--color-z5)']

function Formulario({ inicial }: { inicial: Ajustes }) {
  const [a, setA] = useState(inicial)
  const [deporte, setDeporte] = useState<Deporte>('carrera')
  const [guardado, setGuardado] = useState(false)
  const cambiado = JSON.stringify(a) !== JSON.stringify(inicial)
  const cfg = a.zonas[deporte]
  const setCfg = (p: Partial<ConfigZonas>) => {
    setGuardado(false)
    setA((x) => ({ ...x, zonas: { ...x.zonas, [deporte]: { ...x.zonas[deporte], ...p } } }))
  }
  const set = (p: Partial<Ajustes>) => {
    setGuardado(false)
    setA((x) => ({ ...x, ...p }))
  }
  const zonas = calcularZonas(cfg)
  const pct = tablaPorcentajes(cfg.metodo)

  function copiarATodos() {
    setGuardado(false)
    setA((x) => ({ ...x, zonas: Object.fromEntries(DEPORTES.map((d) => [d, { ...x.zonas[deporte], manual: [...x.zonas[deporte].manual] }])) as Ajustes['zonas'] }))
  }

  return (
    <>
      <Cabecera
        atras
        titulo="Zonas y ajustes"
        acciones={
          <button
            className="btn btn-primary px-3 py-1.5"
            disabled={!cambiado}
            onClick={async () => {
              await guardarAjustes(a)
              setGuardado(true)
            }}
          >
            Guardar
          </button>
        }
      />
      <Pagina>
        {guardado && !cambiado && <p className="rounded-xl bg-ok/10 p-3 text-sm font-semibold text-ok">Ajustes guardados.</p>}

        <section className="card space-y-4 p-4">
          <h2 className="font-bold">Zonas de frecuencia cardiaca</h2>
          <div className="grid grid-cols-4 gap-2">
            {DEPORTES.map((d) => (
              <button
                key={d}
                onClick={() => setDeporte(d)}
                className={`flex flex-col items-center gap-1 rounded-2xl py-2.5 text-xs font-bold ${deporte === d ? 'bg-surface ring-2 ring-ink' : 'bg-surface-2'}`}
              >
                <span style={{ color: DEPORTE_INFO[d].color }}>
                  <GlifoDeporte deporte={d} size={22} />
                </span>
                {DEPORTE_INFO[d].nombre}
              </button>
            ))}
          </div>

          <Campo etiqueta="Método" ayuda={METODOS.find((m) => m.id === cfg.metodo)?.ayuda}>
            <select className="input" value={cfg.metodo} onChange={(e) => setCfg({ metodo: e.target.value as MetodoZonas })}>
              {METODOS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </Campo>

          {cfg.metodo !== 'manual' && (
            <div className="grid grid-cols-3 gap-2">
              {(cfg.metodo === 'fcmax' || cfg.metodo === 'reserva') && (
                <Campo etiqueta="FC máx">
                  <CampoNumero valor={cfg.fcMax} onChange={(v) => setCfg({ fcMax: v })} placeholder="lpm" />
                </Campo>
              )}
              {cfg.metodo === 'reserva' && (
                <Campo etiqueta="FC reposo">
                  <CampoNumero valor={cfg.fcReposo} onChange={(v) => setCfg({ fcReposo: v })} placeholder="lpm" />
                </Campo>
              )}
              {cfg.metodo === 'umbral' && (
                <Campo etiqueta="FC umbral">
                  <CampoNumero valor={cfg.fcUmbral} onChange={(v) => setCfg({ fcUmbral: v })} placeholder="lpm" />
                </Campo>
              )}
            </div>
          )}

          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted uppercase">
                <th className="py-1">Zona</th>
                {pct && <th className="py-1 text-right">%</th>}
                <th className="py-1 text-right">lpm</th>
              </tr>
            </thead>
            <tbody>
              {NOMBRES_ZONAS.map((nombre, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="py-2">
                    <span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: COLOR_ZONA[i] }} />
                    <b>Z{i + 1}</b> <span className="text-muted">{nombre}</span>
                  </td>
                  {pct && (
                    <td className="py-2 text-right text-muted">
                      {pct[i][0]}–{pct[i][1]}
                    </td>
                  )}
                  <td className="py-2 text-right font-semibold">
                    {cfg.metodo === 'manual' ? (
                      <div className="flex items-center justify-end gap-1">
                        {[0, 1].map((k) => (
                          <input
                            key={k}
                            className="input w-16 px-1 py-1 text-center"
                            inputMode="numeric"
                            value={cfg.manual[i]?.[k] || ''}
                            onChange={(e) => {
                              const m = Array.from({ length: 5 }, (_, j) => [...(cfg.manual[j] ?? [0, 0])] as [number, number])
                              m[i][k] = Number(e.target.value.replace(/\D/g, '')) || 0
                              setCfg({ manual: m })
                            }}
                          />
                        ))}
                      </div>
                    ) : zonas ? (
                      `${zonas[i][0]}–${zonas[i][1]}`
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!zonas && <p className="text-xs text-muted">{cfg.metodo === 'manual' ? 'Rellena las 5 zonas (mín ≤ máx, en orden creciente).' : 'Introduce los valores de FC para calcular las zonas.'}</p>}
          <button className="btn btn-ghost w-full" onClick={copiarATodos}>
            Usar esta configuración en todos los deportes
          </button>
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">Referencias de ritmo y potencia</h2>
          <p className="text-xs text-muted">Opcional. Se usan para dibujar el perfil de intensidad de las sesiones.</p>
          <div className="grid grid-cols-3 gap-2">
            <Campo etiqueta="Umbral carrera">
              <CampoTextoRitmo valor={a.ritmoUmbralCarrera} onChange={(v) => set({ ritmoUmbralCarrera: v })} sufijo="/km" />
            </Campo>
            <Campo etiqueta="CSS natación">
              <CampoTextoRitmo valor={a.cssNatacion} onChange={(v) => set({ cssNatacion: v })} sufijo="/100" />
            </Campo>
            <Campo etiqueta="FTP bici (W)">
              <CampoNumero valor={a.ftp} onChange={(v) => set({ ftp: v })} />
            </Campo>
          </div>
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">Colores de cumplimiento</h2>
          <p className="text-xs text-muted">Se compara la duración hecha con la planificada (o la distancia si no hay duración). Pasarse también cuenta como desviación.</p>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Verde hasta ±%">
              <CampoNumero valor={Math.round(a.umbralVerde * 100)} onChange={(v) => v != null && set({ umbralVerde: v / 100 })} />
            </Campo>
            <Campo etiqueta="Amarillo hasta ±%">
              <CampoNumero valor={Math.round(a.umbralAmarillo * 100)} onChange={(v) => v != null && set({ umbralAmarillo: v / 100 })} />
            </Campo>
          </div>
          {a.umbralAmarillo < a.umbralVerde && <p className="text-xs font-semibold text-bad">El umbral amarillo debería ser mayor que el verde.</p>}
          <p className="text-xs text-muted">Una sesión pasada sin hacer cuenta como roja.</p>
        </section>

        {cambiado && (
          <button
            className="btn btn-primary w-full"
            onClick={async () => {
              await guardarAjustes(a)
              setGuardado(true)
            }}
          >
            Guardar cambios
          </button>
        )}
      </Pagina>
    </>
  )
}

function CampoTextoRitmo({ valor, onChange, sufijo }: { valor?: number; onChange: (v: number | undefined) => void; sufijo: string }) {
  return (
    <label className="flex items-center gap-1">
      <input
        className="input px-2"
        placeholder="m:ss"
        defaultValue={valor ? formatRitmo(valor) : ''}
        onBlur={(e) => {
          const t = e.target.value.trim()
          if (!t) return onChange(undefined)
          const s = parseRitmo(t)
          if (s != null) onChange(s)
          else e.target.value = valor ? formatRitmo(valor) : ''
        }}
      />
      <span className="text-xs text-muted">{sufijo}</span>
    </label>
  )
}
