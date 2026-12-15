# Evidencias DevOps y Scrum

Aquí reunimos las fuentes que usamos para presentar la gestión, validación y
despliegue de Camino Táctil, junto con los pasos para levantar el entorno local.

## Evidencia disponible

| Tema | Evidencia |
|---|---|
| Repositorio | [Repositorio público](https://github.com/josephsegura-prog/Programa_para_galeano). |
| Protección de `main` | La configuración de protección de rama y el permiso de force-push se administran en GitHub Settings, no desde este repositorio; deben revisarse allí para confirmar que `main` no permita force-push. |
| Gestión del proyecto | [GitHub Projects #24](https://github.com/users/josephsegura-prog/projects/24): issues, estados, sprints, asignaciones y etiquetas. La épica [#106](https://github.com/josephsegura-prog/Programa_para_galeano/issues/106) agrupa el trabajo de cierre. |
| Scrum | [Proceso y roles](scrum.md), [plantillas de ceremonias](sprints/plantillas/), [reconstrucciones documentales de Sprints 2 y 3](sprints/reconstrucciones/), [registro de reunión del 3 de diciembre](sprints/reunion-coordinacion-2026-12-03.md) y [línea de tiempo de commits y PR](sprints/linea-tiempo-commits-y-pr.md). |
| Docker | [Dockerfile](../Proyecto/Dockerfile) y [Compose de la aplicación web](../Proyecto/compose.yaml). Compose aún inicia solo la app; el backend integrado y su validación Linux/WSL siguen pendientes en [#104](https://github.com/josephsegura-prog/Programa_para_galeano/issues/104). |
| Pruebas | Pruebas unitarias con Vitest para Braille, progreso sin conexión y geometría táctil; pruebas de integración con Supabase local para autenticación, persistencia de progreso y RLS; E2E de acceso y avance con usuario temporal aislado. El CI publica la cobertura unitaria como artefacto. |
| CI/CD | [Workflows de GitHub Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions): lint, tipos, pruebas, build, aplicación y lint de migraciones de Supabase; publicación en GHCR solo después de validar. Los tags `vX.Y.Z` deben coincidir con `Proyecto/package.json` y generan una versión de GitHub con notas automáticas. Render espera que pasen los checks antes de desplegar. |
| Seguridad automatizada | Dependabot para npm y GitHub Actions, CodeQL para JavaScript/TypeScript y Trivy para escanear la imagen del contenedor en PR y pushes a `main`. |
| Operaciones | [Runbook de caída y recuperación](runbook-incidentes.md), pasos manuales para deshabilitar force-push en `main` y workflow manual [DORA metrics](../.github/workflows/dora-metrics.yml); las métricas dependen de eventos de despliegue registrados en GitHub. |
| Pull requests | [Plantilla](../.github/pull_request_template.md) con issue relacionada, evidencia de pruebas y lista de verificación. |
| Registro de contenedores | [Imagen de producción en GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano). |
| Producción | [Aplicación en Render](https://camino-tactil.onrender.com/) y [manifiesto](../Proyecto/render.yaml). |

Con Vitest validamos la codificación Braille, la conversión de celdas, el
progreso sin conexión y la extracción de puntos táctiles de líneas. El CI
genera cobertura unitaria, aplica y valida migraciones en Supabase local, y
ejecuta pruebas de integración y E2E con datos temporales aislados. Estos
resultados no equivalen a cobertura de producción ni a un entorno staging.
Staging, Sentry y alertas externas siguen pendientes de proveedor, cuentas,
responsables y credenciales aprobadas; los pasos requeridos están en el
[runbook](runbook-incidentes.md#configuración-pendiente-manual).

## Mapa de criterios y evidencias para la sustentación

Los únicos porcentajes localizados en las issues del proyecto son los de
Docker/Compose, GHCR y GitHub Projects. Los porcentajes de los demás criterios
deben contrastarse con la rúbrica oficial del curso antes de presentar la tabla
como completa; no se estiman ni se inventan.

| Criterio | Peso confirmado | Evidencia para mostrar | Estado y límite |
|---|---:|---|---|
| Docker y Docker Compose | 20 % ([#104](https://github.com/josephsegura-prog/Programa_para_galeano/issues/104)) | [Compose](../Proyecto/compose.yaml), [Dockerfile](../Proyecto/Dockerfile) y `docker compose up --build -d` desde `Proyecto/`. Capturar `docker compose ps` y HTTP 200 de la app. | Parcial: Compose actualmente inicia solo la app. Backend, PostgreSQL, migraciones y prueba Linux/WSL siguen pendientes en #104; no presentarlos como terminados. |
| Publicación en GHCR | 10 % ([#112](https://github.com/josephsegura-prog/Programa_para_galeano/issues/112)) | [Workflow CI](../.github/workflows/ci.yml), [paquete GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano) y [releases](https://github.com/josephsegura-prog/Programa_para_galeano/releases). | La versión 1.0.0 ya está en `package.json`; #112 continúa abierta. Al verificar esta guía no aparecía una release v1.0.0; no presentarla como publicada hasta comprobar el tag, release e imagen versionada. |
| GitHub Projects | 5 % ([#113](https://github.com/josephsegura-prog/Programa_para_galeano/issues/113)) | [Project del equipo](https://github.com/users/josephsegura-prog/projects/24): filtrar Sprint 4 y mostrar estado, responsable, Story Points, etiquetas y milestone. | En curso: #113 está abierta; mostrar solo los campos que ya estén comprobados en el tablero. |
| CI/CD y despliegue en Render | Por confirmar en la rúbrica oficial | [CI de GitHub Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions), [configuración Render](../Proyecto/render.yaml) y [sitio desplegado](https://camino-tactil.onrender.com/). | CI y `checksPass` están configurados. Render puede tardar en despertar; comprobar la respuesta el día de la presentación y no afirmar despliegues no verificados. |
| Pruebas y cobertura | Por confirmar en la rúbrica oficial | En `Proyecto/`: `npm test` y `npm run test:coverage`. En Actions, abrir el workflow y su artefacto de cobertura. Para integración y E2E, mostrar el resultado de CI que inicia Supabase local y usa datos temporales. | La cobertura reportada corresponde al alcance unitario medido, no a cobertura global. |
| Seguridad automatizada | Por confirmar en la rúbrica oficial | Workflows [CodeQL](../.github/workflows/codeql.yml), [escaneo de contenedor](../.github/workflows/container-security.yml) y [Dependabot](../.github/dependabot.yml). | Mostrar resultados reales de Actions para el commit correspondiente; un job omitido no equivale a un análisis aprobado. |
| Scrum y documentación | Por confirmar en la rúbrica oficial | [Proceso Scrum](scrum.md), [actas y registros](sprints/) y Project del equipo. | No afirmar asistencia, acuerdos ni ceremonias más allá de lo registrado en actas confirmadas. |

## Guion de demo en Linux o WSL

Antes del ensayo, iniciar Docker Desktop con integración WSL habilitada o
Docker Engine dentro de la distribución; verificar que Node.js y npm estén
instalados. Ejecutar desde la raíz clonada del repositorio:

1. **Levantar y comprobar Compose (terminal WSL):**

   ```bash
   cd Proyecto
   docker info
   docker compose version
   docker compose config --quiet
   docker compose up --build -d
   docker compose ps
   curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://localhost:3000/
   ```

   Debe responder `HTTP 200`. En el estado actual este Compose levanta la app,
   no PostgreSQL ni la pila Supabase; el arranque integrado se demuestra solo
   cuando #104 esté implementada y validada en Linux/WSL.

2. **Ejecutar pruebas locales (desde `Proyecto/`):**

   ```bash
   npm ci
   npm test
   npm run test:coverage
   npm run lint
   npm run types
   npm run build
   ```

   Las pruebas de integración y E2E se muestran desde un run de CI exitoso:
   ese workflow levanta una instancia Supabase local aislada, aplica
   migraciones y usa datos temporales. No copiar claves ni apuntar las pruebas
   a un proyecto Supabase alojado.

3. **Mostrar CI y publicación:** abrir [Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions), seleccionar el run asociado al commit integrado y enseñar los checks y el artefacto de cobertura. Abrir la [imagen GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano). Mostrar `v1.0.0` únicamente después de verificar que existen el tag, el release y la imagen versionada.

4. **Mostrar Render:** abrir [camino-tactil.onrender.com](https://camino-tactil.onrender.com/) unos minutos antes de la sustentación para que el servicio gratuito despierte; confirmar que carga y advertir que Render puede tardar en activarse tras inactividad.

5. **Cerrar el entorno local:** al terminar la demostración de la app, ejecutar desde `Proyecto/`:

   ```bash
   docker compose down
   ```

   Hacer un ensayo completo con todo el equipo, registrar quién presenta cada
   evidencia y preparar capturas de respaldo. No simular ejecuciones, estados
   saludables ni resultados que no se hayan observado.

## Actas y datos de equipo

En cada ceremonia registramos fecha, asistentes, objetivo, acuerdos y acciones
en la plantilla correspondiente, y versionamos el acta mediante un Pull
Request. Para las reuniones ya realizadas, usamos las notas y acuerdos del
equipo al completar sus registros y asociamos issues, responsables, milestones
y sprints conforme a lo gestionado en GitHub.
