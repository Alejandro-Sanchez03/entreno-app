import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { borrarMetrica, guardarMetrica, useMetrica } from '../../db/repo'
import { diaLargo, esFechaValida } from '../../domain/dates'
import { CAMPOS_SUBJETIVOS, INFO_METRICA, type CampoMetrica, type MetricaDia } from '../../domain/metricas'
import { Cabecera, Confirmar, Pagina, useHoy } from '../../ui/comunes'
import { Campo, CampoDuracion, CampoNumero } from '../../ui/campos'

export default function RegistroMetricaPage() {
  const { fecha: f } = useParams()
  const hoy = useHoy()
  const fecha = f && esFechaValida(f) ? f : hoy
  const existente = useMetrica(fecha)
  if (existente === undefined) return null
  return <Formulario key={fecha} fecha={fecha} inicial={existente ?? undefined} />
}

function Formulario({ fecha, inicial }: { fecha: string; inicial?: MetricaDia }) {
  const nav = useNavigate()
  const [m, setM] = useState<MetricaDia>(inicial ?? { fecha, actualizado: '' })
  const [borrando, setBorrando] = useState(false)
  const set = (p: Partial<MetricaDia>) => setM((x) => ({ ...x, ...p }))

  async function guardar() {
    const limpio = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined && v !== '')) as unknown as MetricaDia
    await guardarMetrica(limpio)
    nav(-1)
  }

  return (
    <>
      <Cabecera atras titulo="Métricas del día" subtitulo={diaLargo(fecha)} acciones={<button className="btn btn-primary px-3 py-1.5" onClick={guardar}>Guardar</button>} />
      <Pagina>
        <section className="card space-y-4 p-4">
          <h2 className="font-bold">Datos del reloj</h2>
          <Campo etiqueta="😴 Horas dormidas (noche anterior)">
            <CampoDuracion segundos={false} valor={m.suenoMin != null ? m.suenoMin * 60 : undefined} onChange={(v) => set({ suenoMin: v ? Math.round(v / 60) : undefined })} />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="❤️ FC reposo (lpm)">
              <CampoNumero valor={m.fcReposo} onChange={(v) => set({ fcReposo: v })} />
            </Campo>
            <Campo etiqueta="💓 VFC (ms)">
              <CampoNumero valor={m.vfc} onChange={(v) => set({ vfc: v })} />
            </Campo>
            <Campo etiqueta="⚖️ Peso (kg)">
              <CampoNumero decimales valor={m.peso} onChange={(v) => set({ peso: v })} />
            </Campo>
            <Campo etiqueta="👣 Pasos de ayer">
              <CampoNumero valor={m.pasos} onChange={(v) => set({ pasos: v })} />
            </Campo>
          </div>
        </section>

        <section className="card space-y-4 p-4">
          <h2 className="font-bold">Cómo te sientes</h2>
          {CAMPOS_SUBJETIVOS.map((c) => (
            <Escala key={c} campo={c} valor={m[c]} onChange={(v) => set({ [c]: v })} />
          ))}
        </section>

        <Campo etiqueta="Notas">
          <textarea className="input" rows={2} value={m.notas ?? ''} placeholder="Molestias, enfermedad, viaje…" onChange={(e) => set({ notas: e.target.value || undefined })} />
        </Campo>

        <button className="btn btn-primary w-full" onClick={guardar}>
          Guardar
        </button>
        {inicial && (
          <button className="btn btn-ghost w-full text-bad" onClick={() => setBorrando(true)}>
            Borrar los datos de este día
          </button>
        )}
      </Pagina>
      <Confirmar
        abierta={borrando}
        titulo="¿Borrar las métricas de este día?"
        peligro
        textoConfirmar="Borrar"
        onCancelar={() => setBorrando(false)}
        onConfirmar={async () => {
          await borrarMetrica(fecha)
          nav(-1)
        }}
      >
        <p>Se borrarán todos los datos del {diaLargo(fecha)}.</p>
      </Confirmar>
    </>
  )
}

function Escala({ campo, valor, onChange }: { campo: CampoMetrica; valor?: number; onChange: (v: number | undefined) => void }) {
  const info = INFO_METRICA[campo]
  return (
    <div>
      <span className="label">
        {info.icono} {info.nombre}
      </span>
      <div className="grid grid-cols-5 gap-1.5">
        {info.escala!.map((nombre, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange(valor === i + 1 ? undefined : i + 1)}
            className={`rounded-lg px-1 py-2 text-[11px] leading-tight font-semibold ${valor === i + 1 ? 'bg-primary text-primary-ink' : 'bg-surface-2'}`}
          >
            <span className="block text-sm">{i + 1}</span>
            {nombre}
          </button>
        ))}
      </div>
    </div>
  )
}
