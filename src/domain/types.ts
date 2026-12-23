export type Deporte = 'carrera' | 'natacion' | 'bici' | 'fuerza'
export const DEPORTES: Deporte[] = ['carrera', 'natacion', 'bici', 'fuerza']

export type TipoPaso =
  | 'calentamiento'
  | 'activo'
  | 'intervalo'
  | 'recuperacion'
  | 'descanso'
  | 'enfriamiento'
  | 'repeticion'

export type Duracion =
  | { tipo: 'tiempo'; seg: number }
  | { tipo: 'distancia'; m: number }
  | { tipo: 'abierto' }

/**
 * Objetivo de intensidad de un paso.
 * - ritmo: segundos por km (carrera) o por 100 m (natación). `min` es el más rápido.
 * - velocidad: km/h.
 */
export type Objetivo =
  | { tipo: 'zonaFC'; desde: number; hasta: number }
  | { tipo: 'fc'; min: number; max: number }
  | { tipo: 'ritmo'; min: number; max: number }
  | { tipo: 'velocidad'; min: number; max: number }
  | { tipo: 'potencia'; min: number; max: number }
  | { tipo: 'rpe'; valor: number }

export interface Paso {
  id: string
  tipo: TipoPaso
  duracion?: Duracion
  objetivo?: Objetivo
  /** Solo para tipo 'repeticion' */
  veces?: number
  pasos?: Paso[]
  nota?: string
}

export interface Realizado {
  hecho: boolean
  duracionSeg?: number
  distanciaM?: number
  fcMedia?: number
  rpe?: number
  /** 1 (muy mal) – 5 (muy bien) */
  sensaciones?: number
  notas?: string
  registrado: string
}

export interface Sesion {
  id: string
  fecha: string // YYYY-MM-DD
  deporte: Deporte
  titulo: string
  descripcion?: string
  pasos: Paso[]
  /** Si se indica, prevalece sobre lo calculado a partir de los pasos */
  duracionPlanSeg?: number
  distanciaPlanM?: number
  realizado?: Realizado
  /** Actividad registrada sin haberla planificado */
  libre?: boolean
  /** Identificador de la sesión en el plan importado (para actualizarla al reimportar) */
  ref?: string
  creado: string
  actualizado: string
}

export type Prioridad = 'A' | 'B' | 'C'

export interface Evento {
  id: string
  nombre: string
  fecha: string
  deporte?: Deporte | 'otro'
  prioridad: Prioridad
  notas?: string
}

export interface NotaDia {
  fecha: string
  texto: string
}

export type MetodoZonas = 'fcmax' | 'umbral' | 'reserva' | 'manual'

export interface ConfigZonas {
  metodo: MetodoZonas
  fcMax?: number
  fcReposo?: number
  fcUmbral?: number
  /** 5 zonas [mín, máx] en lpm, solo para el método manual */
  manual: [number, number][]
}

export interface Ajustes {
  id: 'ajustes'
  zonas: Record<Deporte, ConfigZonas>
  /** s/km */
  ritmoUmbralCarrera?: number
  /** s/100 m */
  cssNatacion?: number
  ftp?: number
  /** Desviación máxima para verde y amarillo (0,2 = 20 %) */
  umbralVerde: number
  umbralAmarillo: number
}

/** Entreno guardado en la biblioteca para reutilizarlo. */
/** Entreno suelto pendiente de asignar a un día (bandeja «Por colocar»). */
export interface Suelto extends Plantilla {
  /** Lunes de la semana en la que toca (si el plan lo indica) */
  semana?: string
  /** Identificador de la sesión en el plan importado */
  ref?: string
}

export interface Plantilla {
  id: string
  deporte: Deporte
  titulo: string
  descripcion?: string
  pasos: Paso[]
  duracionPlanSeg?: number
  distanciaPlanM?: number
  creado: string
  actualizado: string
}
