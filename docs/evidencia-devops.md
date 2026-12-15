# Evidencias DevOps y Scrum

Aquí reunimos las fuentes que usamos para presentar la gestión, validación y
despliegue de Camino Táctil, junto con los pasos para levantar el entorno local.

## Evidencia disponible

| Tema | Evidencia |
|---|---|
| Repositorio | [Repositorio público](https://github.com/josephsegura-prog/Programa_para_galeano). |
| Protección de `main` | La configuración de protección de rama y el permiso de force-push se administran en GitHub Settings, no desde este repositorio; deben revisarse allí para confirmar que `main` no permita force-push. |
| Gestión del proyecto | [GitHub Projects #24](https://github.com/users/josephsegura-prog/projects/24): issues, estados, sprints, asignaciones y etiquetas. La épica [#35](https://github.com/josephsegura-prog/Programa_para_galeano/issues/35) agrupa sub-issues. El campo Sprint organiza el trabajo iterativo y los milestones se gestionan desde GitHub. |
| Scrum | [Proceso y roles](scrum.md), [plantillas de ceremonias](sprints/plantillas/), [reconstrucciones documentales de Sprints 2 y 3](sprints/reconstrucciones/), [registro de reunión del 3 de diciembre](sprints/reunion-coordinacion-2026-12-03.md) y [línea de tiempo de commits y PR](sprints/linea-tiempo-commits-y-pr.md). |
| Docker | [Dockerfile](../Proyecto/Dockerfile) y [Compose de la aplicación web](../Proyecto/compose.yaml). El backend y PostgreSQL locales se inician con Supabase CLI y Docker, según la [guía de ejecución](../Proyecto/docs/ejecutar-proyecto.md#backend-y-base-de-datos-locales-con-supabase). |
| Pruebas | Pruebas unitarias con Vitest para Braille, progreso sin conexión y geometría táctil; el CI publica el reporte de cobertura como artefacto. Aún no hay integración funcional con Supabase ni pruebas E2E. |
| CI/CD | [Workflows de GitHub Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions): lint, tipos, pruebas, build, aplicación y lint de migraciones de Supabase; publicación en GHCR solo después de validar. Los tags `vX.Y.Z` deben coincidir con `Proyecto/package.json` y generan una versión de GitHub con notas automáticas. Render espera que pasen los checks antes de desplegar. |
| Seguridad automatizada | Dependabot para npm y GitHub Actions, CodeQL para JavaScript/TypeScript y Trivy para escanear la imagen del contenedor en PR y pushes a `main`. |
| Pull requests | [Plantilla](../.github/pull_request_template.md) con issue relacionada, evidencia de pruebas y lista de verificación. |
| Registro de contenedores | [Imagen de producción en GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano). |
| Producción | [Aplicación en Render](https://camino-tactil.onrender.com/) y [manifiesto](../Proyecto/render.yaml). |

Con Vitest validamos la codificación Braille, la conversión de celdas, el
progreso sin conexión y la extracción de puntos táctiles de líneas. El CI
genera un reporte de cobertura y reinicia la base local desde sus migraciones
antes de validarla. Aún faltan pruebas de integración funcional con Supabase y
E2E.

## Demostrar la aplicación y Supabase locales

1. Iniciamos Docker Desktop con el motor Linux o Docker Engine y, desde
   `Proyecto/`, ejecutamos `npx supabase start`.
2. Consultamos `npx supabase status`. La API local usa
   `http://127.0.0.1:54321`; configuramos el cliente con la clave
   publicable/anon local. Antes de compartir la salida, ocultamos las claves
   secretas.
3. En otra terminal, desde `Proyecto/`, establecemos
   `VITE_SUPABASE_URL=http://127.0.0.1:54321` y
   `VITE_SUPABASE_ANON_KEY` con la clave publicable local; luego ejecutamos
   `docker compose up --build -d`.
4. Verificamos los servicios con `docker compose ps`, `npx supabase status` y
   `docker ps`, y guardamos una captura de la aplicación en funcionamiento.
   Para probar las Edge Functions locales, ejecutamos
   `npx supabase functions serve` con variables de desarrollo.
5. Al finalizar, detenemos los servicios con `docker compose down` y
   `npx supabase stop`.

La [guía de ejecución](../Proyecto/docs/ejecutar-proyecto.md) contiene los
comandos completos. Para la demostración, guardamos las salidas de las
herramientas y una captura funcional del entorno local.

## Actas y datos de equipo

En cada ceremonia registramos fecha, asistentes, objetivo, acuerdos y acciones
en la plantilla correspondiente, y versionamos el acta mediante un Pull
Request. Para las reuniones ya realizadas, usamos las notas y acuerdos del
equipo al completar sus registros y asociamos issues, responsables, milestones
y sprints conforme a lo gestionado en GitHub.
