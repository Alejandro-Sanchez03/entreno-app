import { BookOpen, CalendarPlus, ChevronRight, CircleCheckBig, Flag, HeartPulse } from 'lucide-react'
import { Link } from 'react-router-dom'
import { diaLargo } from '../domain/dates'
import { Hoja } from './comunes'

/** Menú "+" para añadir algo a un día. */
export function HojaAnadir({ abierta, onCerrar, fecha }: { abierta: boolean; onCerrar: () => void; fecha: string }) {
  const opciones = [
    { to: `/sesion/nueva?fecha=${fecha}`, Icono: CalendarPlus, color: 'var(--color-run)', titulo: 'Planificar sesión', desc: 'Con pasos, zonas y ritmos' },
    { to: `/actividad/nueva?fecha=${fecha}`, Icono: CircleCheckBig, color: 'var(--color-libre)', titulo: 'Registrar actividad hecha', desc: 'Algo que has hecho sin planificar' },
    { to: `/biblioteca?fecha=${fecha}`, Icono: BookOpen, color: 'var(--color-bike)', titulo: 'Desde la biblioteca', desc: 'Usa uno de tus entrenos guardados' },
    { to: `/metricas/registro/${fecha}`, Icono: HeartPulse, color: 'var(--color-bad)', titulo: 'Métricas del día', desc: 'Sueño, FC en reposo, VFC, sensaciones' },
    { to: `/eventos?nuevo=${fecha}`, Icono: Flag, color: 'var(--color-swim)', titulo: 'Evento', desc: 'Carrera u objetivo con cuenta atrás' },
  ]
  return (
    <Hoja abierta={abierta} onCerrar={onCerrar} titulo={`Añadir · ${diaLargo(fecha)}`}>
      <ul className="-mx-2 -mt-2">
        {opciones.map(({ to, Icono, color, titulo, desc }) => (
          <li key={titulo}>
            <Link to={to} onClick={onCerrar} className="flex items-center gap-3 rounded-2xl p-2.5 active:bg-surface-2">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}>
                <Icono size={21} strokeWidth={2.3} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold tracking-tight">{titulo}</p>
                <p className="truncate text-sm text-muted">{desc}</p>
              </div>
              <ChevronRight size={18} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </Hoja>
  )
}
