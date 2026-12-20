import { UMBRALES_DEFECTO } from './compliance'
import { DEPORTES, type Ajustes, type ConfigZonas, type Deporte } from './types'

export function configZonasVacia(): ConfigZonas {
  return { metodo: 'fcmax', manual: [] }
}

export function ajustesPorDefecto(): Ajustes {
  return {
    id: 'ajustes',
    zonas: Object.fromEntries(DEPORTES.map((d) => [d, configZonasVacia()])) as Record<Deporte, ConfigZonas>,
    ...UMBRALES_DEFECTO,
  }
}
