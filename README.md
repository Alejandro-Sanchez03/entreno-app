# Entreno

App personal (PWA instalable, en español) para planificar y registrar entrenos de **carrera, natación, bici y fuerza**.

👉 **App:** https://alejandro-sanchez03.github.io/entreno-app/

## Pantallas

**Inicio · Calendario · Biblioteca · Análisis · Más**

- **Inicio**: estado de forma (forma física, fatiga y frescura), entreno de hoy, recuperación (VFC, FC en reposo y sueño frente a tu rango normal), sensaciones y RPE medios de 7 días, próximo evento con semanas restantes y la semana (tiempo, km o carga, hecho frente a planificado) con el círculo de cumplimiento.
- **Calendario**: *Semana* (bandeja **Por colocar** con los entrenos sin fecha; se arrastran desde ⠿ a cada día, o se toca uno y se elige el día; también se mueven entre días o vuelven a la bandeja, con *Deshacer*), *Mes* (puntos por sesión con su color de cumplimiento), *Gráficos* (7 días de tiempo, distancia, carga, sueño, FC en reposo o VFC) y *Lista* de los próximos días. Al tocar un día se ven sus sesiones, métricas y nota. Botón **+** para planificar, registrar una actividad hecha, añadir desde la biblioteca, métricas o un evento.
- **Biblioteca**: entrenos reutilizables (créalos o guarda cualquier sesión con *Guardar en biblioteca*) y añádelos a cualquier día. Pestaña *Planes* para importar un plan JSON.
- **Análisis**: gráfica de forma y fatiga (3 meses, 6 meses o 1 año), tiempo/km/carga por semana frente a lo planificado, ritmo y FC medios de carrera por semana y mejores marcas.

### Carga, forma y fatiga

- **Carga** de una sesión = horas × IF² × 100 (1 h a umbral = 100). IF = FC media / FC umbral (si falta el umbral, 90 % de la FC máx); si no hay FC, IF = 0,5 + 0,05 × RPE; si tampoco, la intensidad de los pasos planificados o 0,7.
- **Forma física**: media ponderada exponencial de 42 días de la carga diaria. **Fatiga**: lo mismo con 7 días. **Frescura** = forma − fatiga del día anterior.
- Las **actividades no planificadas** suman a lo hecho y a la carga, pero no a lo planificado; cuentan como «No planificadas» en el cumplimiento. Una sesión pasada sin hacer cuenta como «Omitida».

## Fase 1

- **Calendario** semanal y mensual (desliza para cambiar de semana o mes).
- **Detalle de sesión**: pasos y repeticiones, perfil de intensidad, zonas de FC en lpm, ritmos objetivo.
- **Marcar como hecha** con tiempo, distancia, FC media, RPE (1-10), sensaciones y notas.
- **Resumen semanal**: horas y distancia por deporte, sesiones hechas frente a planificadas, histórico de 8 semanas.
- **Colores de cumplimiento**: 🟢 desviación ≤ 20 %, 🟡 ≤ 50 %, 🔴 más (o sesión pasada sin hacer). Compara la duración, o la distancia si no hay duración. Umbrales ajustables.
- **Eventos** con cuenta atrás y **notas por día**.
- **Importar plan desde JSON** con vista previa de cambios antes de guardar (nunca borra nada).
- **Zonas de FC** por deporte con 4 métodos: % FC máx, % FC umbral, reserva de FC (Karvonen) o manual.
- **Métricas diarias** ("Cómo llegas hoy"): sueño, FC en reposo, VFC, peso, pasos y sensaciones (calidad del sueño, fatiga, agujetas, estrés, ánimo). Cada dato se compara con tu media de 7 días, con una indicación orientativa del día y gráficas de 30/90 días junto a los minutos entrenados.
- **Atajo de iPhone para leer la app Salud**: copia los datos y la app los pega con vista previa (ver guía en *Más → Atajo de Salud*). Formato: líneas `clave=valor` con `sueno`, `fcr`, `vfc`, `peso`, `pasos`, `calidad`, `fatiga`, `agujetas`, `estres`, `animo` y opcionalmente `fecha`. Para el sueño también acepta varias líneas `tramo=inicio|fin|fase`: une los tramos solapados (Salud puede tener la noche repetida) y descarta «en cama» y «despierto».
- **Copia de seguridad**: exportar/restaurar JSON y copias automáticas antes de cada importación o restauración.

Los datos se guardan **solo en el dispositivo** (IndexedDB). El acceso a datos está aislado en `src/db/repo.ts` para poder añadir Supabase más adelante.

## Instalar en el móvil

- **iPhone (Safari):** Compartir → *Añadir a pantalla de inicio*.
- **Android (Chrome):** menú ⋮ → *Instalar aplicación*.

## Formato del plan (JSON)

Ejemplo completo en [`public/plan-ejemplo.json`](public/plan-ejemplo.json).

Una sesión **sin `fecha`** va a la bandeja *Por colocar* (Calendario → Semana). También se acepta una lista de sesiones (`[ {...}, {...} ]`), una sola sesión o la lista bajo `"entrenos"`.

También entiende el **plan por semanas** (`weeks` → `sessions`): las sesiones con `fixed_date` van a su día, las que lo tienen a `null` van a *Por colocar* de su semana, las `completed` se importan hechas en `actual.date` y `goal_event` se convierte en evento A. Cada sesión guarda su `id` del plan, así que al reimportar una versión nueva se actualiza en el día donde la pusiste, sin duplicarse.

```jsonc
{
  "version": 1,
  "eventos": [{ "nombre": "Media maratón", "fecha": "2027-03-14", "deporte": "carrera", "prioridad": "A" }],
  "sesiones": [{
    "fecha": "2026-12-23",
    "deporte": "carrera",               // carrera | natacion | bici | fuerza
    "titulo": "Series 6×1 km",
    "descripcion": "Opcional",
    "duracion": { "h": 1, "min": 0 },   // opcional: si falta se calcula con los pasos
    "distancia": { "km": 10 },          // opcional
    "pasos": [
      { "tipo": "calentamiento", "duracion": { "min": 15 }, "objetivo": { "zonaFC": [1, 2] } },
      { "tipo": "repeticion", "veces": 6, "pasos": [
        { "tipo": "intervalo", "duracion": { "km": 1 }, "objetivo": { "ritmo": ["4:05", "4:15"] } },
        { "tipo": "recuperacion", "duracion": { "seg": 90 }, "objetivo": { "zonaFC": 1 } }
      ] },
      { "tipo": "enfriamiento", "duracion": { "min": 10 } }
    ]
  }],
  "notasDia": [{ "fecha": "2026-12-25", "texto": "Navidad: descanso" }]
}
```

- **Tipos de paso:** `calentamiento`, `activo`, `intervalo`, `recuperacion`, `descanso`, `enfriamiento`, `repeticion` (con `veces` y `pasos`).
- **Duración del paso:** `{ "min": 10 }`, `{ "seg": 90 }`, `{ "h": 1, "min": 30 }`, `{ "km": 1 }`, `{ "m": 400 }` o `"abierto"`.
- **Objetivo (uno):** `zonaFC` (1-5 o `[desde, hasta]`), `fc` (`[min, max]` lpm), `ritmo` (`"4:05"` o `["4:05","4:15"]`; por km en carrera y por 100 m en natación), `velocidad` (km/h), `potencia` (W), `rpe` (1-10).
- **`nota`** libre por paso (útil en fuerza: "Sentadilla 4×8 · 60 kg").
- Al reimportar, una sesión con la **misma fecha, deporte y título** se actualiza, conservando lo que hayas registrado.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # tests de dominio (Vitest)
npm run build    # compilación en dist/
```

Stack: Vite + React + TypeScript, Tailwind CSS, Dexie (IndexedDB), Zod, vite-plugin-pwa. Se publica en GitHub Pages con `.github/workflows/deploy.yml`.

## Próximas fases

- **Hecho:** carga por sesión, gráfica de forma, planificado frente a hecho, ritmo/FC por semana y biblioteca de entrenos.
- **Pendiente:** actividades de Strava, constructor de entrenos con arrastrar y soltar, exportar a `.fit` (Garmin) y `.ics`, y registro de fuerza (series, repeticiones y peso).
