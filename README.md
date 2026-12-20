# Entreno

App personal (PWA instalable, en español) para planificar y registrar entrenos de **carrera, natación, bici y fuerza**.

👉 **App:** https://alejandro-sanchez03.github.io/entreno-app/

## Fase 1 (esta versión)

- **Calendario** semanal y mensual (desliza para cambiar de semana o mes).
- **Detalle de sesión**: pasos y repeticiones, perfil de intensidad, zonas de FC en lpm, ritmos objetivo.
- **Marcar como hecha** con tiempo, distancia, FC media, RPE (1-10), sensaciones y notas.
- **Resumen semanal**: horas y distancia por deporte, sesiones hechas frente a planificadas, histórico de 8 semanas.
- **Colores de cumplimiento**: 🟢 desviación ≤ 20 %, 🟡 ≤ 50 %, 🔴 más (o sesión pasada sin hacer). Compara la duración, o la distancia si no hay duración. Umbrales ajustables.
- **Eventos** con cuenta atrás y **notas por día**.
- **Importar plan desde JSON** con vista previa de cambios antes de guardar (nunca borra nada).
- **Zonas de FC** por deporte con 4 métodos: % FC máx, % FC umbral, reserva de FC (Karvonen) o manual.
- **Métricas diarias** ("Cómo llegas hoy"): sueño, FC en reposo, VFC, peso, pasos y sensaciones (calidad del sueño, fatiga, agujetas, estrés, ánimo). Cada dato se compara con tu media de 7 días, con una indicación orientativa del día y gráficas de 30/90 días junto a los minutos entrenados.
- **Atajo de iPhone para leer la app Salud**: copia los datos y la app los pega con vista previa (ver guía en *Más → Atajo de Salud*). Formato: líneas `clave=valor` con `sueno`, `fcr`, `vfc`, `peso`, `pasos`, `calidad`, `fatiga`, `agujetas`, `estres`, `animo` y opcionalmente `fecha`.
- **Copia de seguridad**: exportar/restaurar JSON y copias automáticas antes de cada importación o restauración.

Los datos se guardan **solo en el dispositivo** (IndexedDB). El acceso a datos está aislado en `src/db/repo.ts` para poder añadir Supabase más adelante.

## Instalar en el móvil

- **iPhone (Safari):** Compartir → *Añadir a pantalla de inicio*.
- **Android (Chrome):** menú ⋮ → *Instalar aplicación*.

## Formato del plan (JSON)

Ejemplo completo en [`public/plan-ejemplo.json`](public/plan-ejemplo.json).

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

- **Fase 2:** actividades de Strava, carga por sesión basada en FC y gráfica de forma (media de 42 días, media de 7 días y su diferencia), planificado frente a hecho y gráficas de ritmo/FC.
- **Fase 3:** constructor de entrenos con arrastrar y soltar, exportar a `.fit` (Garmin) y `.ics`, biblioteca de entrenos y registro de fuerza.
