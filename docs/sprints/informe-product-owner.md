# Informe del Product Owner

| | |
|---|---|
| Proyecto | Programa_para_galeano (Camino Táctil) |
| Product Owner | Joseph Segura (`josephsegura-prog`) |
| Periodo | Sprint 4 (15 al 17 de diciembre de 2026) |
| Issue | #115 |

## Priorización del backlog

Ordené la épica #106 en dos niveles. Prioridad Alta para lo que bloquea la sustentación y el entorno de la demo (#104 Compose con base de datos, #101 CI y seguridad, #113, #114 y #116). Prioridad Media para lo que refuerza la evidencia (#102, #103, #105, #112 y #115).

También confirmé el Tipo y la Prioridad de las historias de usuario #70 a #76 y de las historias técnicas #51 y #87 en el Project.

## Historias aceptadas (Sprint 4)

Como Product Owner, acepto las cinco historias del Sprint 4. Cumplen sus criterios de aceptación, se fusionaron por PR con la revisión de un integrante distinto del autor y los checks pasaron.

- **#101 (CI, seguridad y releases):** fusionada en el PR #100. CI con lint, tipos, pruebas, build y migraciones; Dependabot, CodeQL y Trivy funcionando.
- **#102 (cobertura):** fusionada en el PR #100. El CI publica el reporte de cobertura de Vitest como artefacto.
- **#103 (integración y E2E):** fusionada en el PR #100. 2 pruebas de integración y 1 E2E contra Supabase local, corriendo en el CI.
- **#105 (runbook y DORA):** fusionada en el PR #100. `docs/runbook-incidentes.md` y el workflow DORA. La métrica DORA puede mostrar N/D mientras no haya deployments registrados.
- **#112 (release v1.0.0):** release e imagen `:v1.0.0` publicadas. La documentación para ejecutar la imagen versionada la agrega Sharon en su guía (#130) y queda como seguimiento.

Lo que quede sin terminar al cierre del Sprint 4 se decide en la Sprint Review.

## Decisiones de producto

1. La base de datos de producción se queda en Supabase y la app en Render, porque la app usa Auth, RLS, RPC y Edge Functions, y pasarla a Render obligaría a reescribir el backend.
2. Cerré las issues duplicadas #107 a #111 para mantener una sola issue por trabajo.
3. Cerré el PR #57 porque #102 y #103 ya cubren las pruebas.
4. Se desactivó el force push en `main` para proteger la rama.
