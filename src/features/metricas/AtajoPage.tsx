import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Cabecera, Pagina } from '../../ui/comunes'

const PLANTILLA = `entreno
[Sueño]
fcr=[FC reposo]
vfc=[VFC]
peso=[Peso]
pasos=[Pasos]`

const EJEMPLO = `entreno
sueno=7,2
fcr=52
vfc=48
peso=72,5
pasos=10.234`

function Paso({ n, titulo, children }: { n: number; titulo: string; children: ReactNode }) {
  return (
    <li className="card flex gap-3 p-4">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-ink">{n}</span>
      <div className="min-w-0 flex-1 space-y-1.5 text-sm">
        <p className="font-bold">{titulo}</p>
        {children}
      </div>
    </li>
  )
}

const B = ({ children }: { children: ReactNode }) => <b className="rounded bg-surface-2 px-1">{children}</b>

export default function AtajoPage() {
  return (
    <>
      <Cabecera atras titulo="Atajo de Salud" subtitulo="Se configura una vez, en la app Atajos del iPhone" />
      <Pagina>
        <section className="card space-y-2 p-4 text-sm">
          <p>
            Esta app funciona en el navegador y no puede leer la app Salud directamente. El Atajo hace de puente: lee tus datos, los <b>copia</b> y tú los pegas aquí con <b>«Pegar de Salud»</b>. Nada sale de tu móvil.
          </p>
          <p className="text-muted">Garmin Connect solo envía a Salud algunos datos. Si alguno sale vacío, no pasa nada: se ignora.</p>
        </section>

        <ol className="space-y-3">
          <Paso n={1} titulo="Crea el atajo">
            <p>
              Abre <B>Atajos</B> → <B>+</B> → ponle de nombre <B>Entreno Salud</B>.
            </p>
          </Paso>

          <Paso n={2} titulo="Sueño de anoche (tramo a tramo)">
            <p>
              Añade <B>Buscar muestras médicas</B>: tipo <B>Sueño</B>, fecha de inicio <B>en los últimos 1 día</B>.
            </p>
            <p>
              Añade <B>Repetir con cada</B> (elemento de Muestras médicas). Dentro, un <B>Texto</B> con:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs">tramo=[Fecha de inicio]|[Fecha de finalización]|[Valor]</pre>
            <p>
              Cada [ ] es la variable <B>Elemento de repetición</B>: tócala y elige la propiedad (Fecha de inicio, Fecha de finalización, Valor).
            </p>
            <p>
              Después de <B>Fin de la repetición</B>: <B>Combinar texto</B> (Resultados de repetición, con <B>Nueva línea</B>) y <B>Definir variable</B> → <B>Sueño</B>.
            </p>
            <p className="text-muted">La app une los tramos que se solapan, así que no importa si Salud tiene la noche repetida, y descarta «en cama» y «despierto».</p>
          </Paso>

          <Paso n={3} titulo="FC en reposo">
            <p>
              <B>Buscar muestras de salud</B>: tipo <B>Frecuencia cardiaca en reposo</B>, ordenar por <B>fecha de inicio</B>, <B>más reciente primero</B>, límite <B>1</B>. Llama a la variable <B>FC reposo</B>.
            </p>
          </Paso>

          <Paso n={4} titulo="VFC">
            <p>
              <B>Buscar muestras de salud</B>: tipo <B>Variabilidad de la frecuencia cardiaca</B>, en los últimos 1 día → <B>Calcular estadísticas</B> → <B>Media</B>. Variable <B>VFC</B>.
            </p>
          </Paso>

          <Paso n={5} titulo="Peso y pasos (opcional)">
            <p>
              Peso: tipo <B>Peso</B>, más reciente, límite 1 → variable <B>Peso</B>.
            </p>
            <p>
              Pasos: tipo <B>Pasos</B>, en los últimos 1 día → <B>Calcular estadísticas</B> → <B>Suma</B> → variable <B>Pasos</B>.
            </p>
          </Paso>

          <Paso n={6} titulo="Prepara el texto y cópialo">
            <p>
              Añade <B>Texto</B> con este contenido, insertando cada variable donde pone [ ]:
            </p>
            <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs">{PLANTILLA}</pre>
            <p>
              Luego <B>Copiar al portapapeles</B> y, si quieres, <B>Mostrar notificación</B> con «Métricas copiadas: abre Entreno».
            </p>
          </Paso>

          <Paso n={7} titulo="Que se ejecute solo cada mañana">
            <p>
              Pestaña <B>Automatización</B> → <B>+</B> → <B>Hora del día</B> (por ejemplo 8:00, a diario) → <B>Ejecutar inmediatamente</B> → atajo <B>Entreno Salud</B>.
            </p>
            <p className="text-muted">La primera vez te pedirá permiso para leer Salud: acepta los tipos de datos que quieras compartir.</p>
          </Paso>

          <Paso n={8} titulo="Cada mañana">
            <p>
              Abre Entreno → <B>Inicio</B> → tarjeta <B>Recuperación</B> → <B>Pegar de Salud</B>. Verás una vista previa y nada se guarda hasta que pulses «Guardar». Después puedes añadir cómo te sientes.
            </p>
          </Paso>
        </ol>

        <section className="card space-y-3 p-4 text-sm">
          <p className="font-bold">¿Quieres ver cómo funciona antes?</p>
          <p className="text-muted">Prueba la vista previa con datos de ejemplo (no se guarda nada si cancelas).</p>
          <Link to="/metricas/recibir" state={{ texto: EJEMPLO }} className="btn btn-secondary w-full">
            Probar con datos de ejemplo
          </Link>
        </section>

        <p className="text-center text-xs text-muted">Los nombres de las acciones pueden variar un poco según tu versión de iOS. Si algo no cuadra, mándame una captura y lo ajustamos.</p>
      </Pagina>
    </>
  )
}
