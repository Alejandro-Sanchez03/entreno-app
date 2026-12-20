import Dexie, { type EntityTable } from 'dexie'
import type { MetricaDia } from '../domain/metricas'
import type { Ajustes, Evento, NotaDia, Sesion } from '../domain/types'

export interface Copia {
  id?: number
  fecha: string
  motivo: string
  datos: DatosCompletos
}

export interface DatosCompletos {
  sesiones: Sesion[]
  eventos: Evento[]
  notas: NotaDia[]
  metricas?: MetricaDia[]
  ajustes?: Ajustes
}

/**
 * Almacenamiento local en el dispositivo (IndexedDB).
 * Toda la app accede a los datos a través de ./repo.ts, para poder
 * cambiar más adelante a Supabase sin tocar las pantallas.
 */
export class EntrenoDB extends Dexie {
  sesiones!: EntityTable<Sesion, 'id'>
  eventos!: EntityTable<Evento, 'id'>
  notas!: EntityTable<NotaDia, 'fecha'>
  ajustes!: EntityTable<Ajustes, 'id'>
  copias!: EntityTable<Copia, 'id'>
  metricas!: EntityTable<MetricaDia, 'fecha'>

  constructor(nombre = 'entreno') {
    super(nombre)
    this.version(1).stores({
      sesiones: 'id, fecha, deporte',
      eventos: 'id, fecha',
      notas: 'fecha',
      ajustes: 'id',
      copias: '++id, fecha',
    })
    this.version(2).stores({ metricas: 'fecha' })
  }
}

export const db = new EntrenoDB()
