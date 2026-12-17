# Repaso

App de estudio (PWA) para la clase: fichas y preguntas con repetición espaciada, simulacros con nota
y teoría, **sin conexión** y sincronizada entre dispositivos por QR, sin cuentas.

El código es público; **el contenido de clase no**: vive en Supabase, tras el código de clase.
`legacy/`, `content/` y `dist/` están en `.gitignore` y nunca deben subirse.

## Puesta en marcha (una vez)

1. Crea un proyecto gratuito en supabase.com.
2. **Authentication → Sign In / Providers → Allow anonymous sign-ins**: activado.
3. **SQL Editor**: pega y ejecuta `supabase/schema.sql`.
4. **Project Settings → API**: copia la *Project URL* y la clave *anon public* en `app/config.js`.
5. **Settings → Pages → Source: «GitHub Actions»**. Cada push a `main` publica `app/` (`.github/workflows/pages.yml`).
6. Abre la app → «Crear una clase nueva» → elige el código de clase. Quedas como admin.
7. ☰ → Administrar la clase → «Importar asignatura» con `dist/orto.repaso.json` y `dist/odp.repaso.json`.
   Ahí mismo: formato del examen, «próximamente» (Legal, Gero) y pódcasts.

## Desarrollo

```bash
node scripts/export-legacy.mjs   # legacy/ → content/ y dist/
python3 -m http.server 8765      # y abre http://localhost:8765/app/?demo  (lee content/, sin Supabase)
bash supabase/test/run.sh        # pruebas de seguridad del esquema en un Postgres local
node scripts/stamp-sw.mjs        # antes de publicar: versión y lista de archivos del modo sin conexión
```
