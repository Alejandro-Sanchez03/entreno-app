import { Navigate, useParams } from 'react-router-dom'

/** Las fechas sueltas se abren en el calendario con ese día seleccionado. */
export default function DiaPage() {
  const { fecha } = useParams()
  return <Navigate to={`/calendario?vista=mes&fecha=${fecha ?? ''}`} replace />
}
