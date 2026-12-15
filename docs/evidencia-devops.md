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

Los ocho criterios puntuados suman 100 %. La rúbrica también evalúa por
separado las evidencias Scrum listadas debajo.

| Criterio | Peso | Evidencia para mostrar | Estado y límite |
|---|---:|---|---|
| Repositorio en GitHub | 5 % | [Repositorio público](https://github.com/josephsegura-prog/Programa_para_galeano), historial de commits y PRs. | Mostrar la estructura, el historial y los cambios revisados mediante PR. |
| Docker y Docker Compose en Linux/WSL | 20 % ([#104](https://github.com/josephsegura-prog/Programa_para_galeano/issues/104)) | [Compose](../Proyecto/compose.yaml), [Dockerfile](../Proyecto/Dockerfile) y `docker compose up --build -d` desde `Proyecto/`. Capturar `docker compose ps` y HTTP 200 de la app. | Parcial hasta validar #104 en Linux/WSL: Compose actualmente inicia solo la app, no el backend/PostgreSQL local. No presentar esa parte como terminada. |
| GitHub Projects | 5 % ([#113](https://github.com/josephsegura-prog/Programa_para_galeano/issues/113)) | [Project del equipo](https://github.com/users/josephsegura-prog/projects/24): filtrar Sprint 4 y mostrar estado, responsable, Story Points, etiquetas y milestone. | Mostrar los campos que estén efectivamente actualizados en el tablero. |
| Pipeline de CI/CD con GitHub Actions | 15 % | [Workflows y ejecuciones](https://github.com/josephsegura-prog/Programa_para_galeano/actions), especialmente CI para PR y push a `main`, y publicación condicionada a validaciones. | Abrir una ejecución exitosa y recorrer sus jobs; un job omitido no equivale a un check aprobado. |
| Validación del código con Linter | 10 % | Job `Lint, types, tests, and build` en [GitHub Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions) y comando `npm run lint` en `Proyecto/`. | Ejecutar y mostrar el resultado real del run seleccionado. |
| Pruebas automáticas | 15 % | En `Proyecto/`: `npm test` y `npm run test:coverage`. En Actions, mostrar el artefacto de cobertura, integración y E2E con Supabase local aislado. | La cobertura corresponde al alcance unitario medido, no a cobertura global; las pruebas integrales se muestran con el run CI. |
| Despliegue en GHCR | 10 % ([#112](https://github.com/josephsegura-prog/Programa_para_galeano/issues/112)) | [Release v1.0.0](https://github.com/josephsegura-prog/Programa_para_galeano/releases/tag/v1.0.0), [paquete GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano) y comandos `docker pull`/`docker run` del guion. | La imagen `v1.0.0` está publicada y probada. El alias `1.0.0` que pide #112 se publicará al integrar el workflow y empujar el tag Git `1.0.0`. |
| Producción en Render | 20 % | [Sitio en Render](https://camino-tactil.onrender.com/) y [manifiesto](../Proyecto/render.yaml), con `autoDeployTrigger: checksPass`. | Abrir unos minutos antes; el plan gratuito puede tardar en despertar. Comprobar HTTP y apariencia el día de la sustentación. |

### Evidencias Scrum complementarias

| Aspecto | Evidencia | Estado |
|---|---|---|
| Planning del Sprint 4 | Acta en [PR #117](https://github.com/josephsegura-prog/Programa_para_galeano/pull/117). | Aprobada; sigue el proceso de merge. La corrección de cronología se registrará con datos confirmados por el equipo. |
| Review y Retrospectiva del Sprint 4 | [Issue #114](https://github.com/josephsegura-prog/Programa_para_galeano/issues/114) y sus PRs de actas. | Registrar después de las ceremonias lo que realmente ocurra el 16 y 17 de diciembre; no anticipar acuerdos ni resultados. |
| Registro de reuniones | [Registro de coordinación](sprints/reunion-coordinacion-2026-12-03.md) y actas correspondientes al Sprint 4. | Usar los registros de reuniones realizadas; el timebox del sprint por sí solo no prueba asistencia o acuerdos. |
| Roles de Product Owner y Scrum Master | [Issue #115](https://github.com/josephsegura-prog/Programa_para_galeano/issues/115) e informes del equipo en `docs/sprints/`. | Los informes de roles siguen pendientes; enlazarlos aquí cuando se integren. |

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

3. **Mostrar CI y GHCR:** abrir [Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions), seleccionar el run asociado al commit integrado y enseñar los checks y el artefacto de cobertura. Abrir la [release v1.0.0](https://github.com/josephsegura-prog/Programa_para_galeano/releases/tag/v1.0.0) y la [imagen GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano). La imagen escucha internamente en el puerto `10000` (`EXPOSE 10000` en el Dockerfile); mapearla a `3001` en el host para no chocar con Compose. El alias `1.0.0` estará disponible después de integrar el workflow y empujar el tag Git homónimo; hasta entonces, el tag publicado y probado es `v1.0.0`:

   ```bash
   docker pull ghcr.io/josephsegura-prog/programa_para_galeano:1.0.0
   docker run --rm --detach --name camino-tactil-v1 \
     --publish 3001:10000 \
     ghcr.io/josephsegura-prog/programa_para_galeano:1.0.0
   curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://localhost:3001/
   docker stop camino-tactil-v1
   ```

   Abrir [http://localhost:3001](http://localhost:3001) para mostrar la versión publicada.

4. **Mostrar Render y la app:** abrir [camino-tactil.onrender.com](https://camino-tactil.onrender.com/) unos minutos antes de la sustentación para que el servicio gratuito despierte; confirmar que carga y advertir que Render puede tardar en activarse tras inactividad. Para Galeano, enfocar la demo de la app en su aspecto visual.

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
