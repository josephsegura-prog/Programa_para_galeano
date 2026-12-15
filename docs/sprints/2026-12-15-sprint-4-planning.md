# Acta de Sprint Planning, Sprint 4

El Sprint Backlog y el Sprint Goal acordados quedan registrados aquí. Los cambios durante el sprint se anotan al final sin borrar el compromiso original.

| | |
|---|---|
| Sprint | 4 |
| Fecha y hora | 2026-12-15; sesión presencial del equipo iniciada a las 12:00, dentro de la cual se realizó la Sprint Planning |
| Duración | Sprint del 2026-12-15 al 2026-12-17; el equipo acordó terminar el trabajo el 2026-12-15 |
| Lugar o medio | Presencial, biblioteca |
| Scrum Master | Jacobo Arenas Mayor (`JacoboAM1703`) |
| Product Owner | Joseph Segura (`josephsegura-prog`) |
| Equipo de desarrollo | Jhoan Manuel Chávez (`Jhoanmco`), Sharon Zapata (`sharon-07L`) |
| Asistentes y ausentes (con motivo) | Asistieron los cuatro integrantes. Sin ausencias. |

## Product Goal

Construir un taller interactivo que ayude a docentes a diseñar, validar y exportar láminas táctiles Braille accesibles y listas para producir.

## Sprint Goal

Dejar el proyecto listo para la sustentación según la rúbrica del curso: entorno local con Docker Compose (app y base de datos), CI/CD con pruebas, imagen versionada en GHCR, producción en Render y la gestión Scrum documentada.

## Sprint Backlog

Épica: #106 [ÉPICA] Cierre de la entrega DevOps y sustentación. Todas las issues se asignaron al Sprint 4 en el Project durante la reunión.

| Issue | Tipo | Título | Requisito relacionado | Story points | Responsable | Cumple DoR |
|---|---|---|---|---:|---|---|
| #104 | HT | Compose local con la pila de Supabase (app y base de datos) | Rúbrica: Docker y Docker Compose | 8 | Jhoanmco | Sí |
| #116 | HT | Guía de sustentación: mapa de criterios y evidencias | Rúbrica: todos los criterios | 5 | sharon-07L | Sí |
| #113 | HT | Ordenar GitHub Projects: etiquetas, milestones y Story Points | Rúbrica: GitHub Projects | 3 | JacoboAM1703, josephsegura-prog | Sí |
| #114 | HT | Registrar las actas del Sprint 4 | Gestión de sprints | 3 | JacoboAM1703 | Sí |
| #115 | HT | Informes de rol: Scrum Master y Product Owner | Rol en el proyecto | 3 | JacoboAM1703, josephsegura-prog | Sí |
| #112 | HT | Publicar la versión v1.0.0 con release e imagen en GHCR | Rúbrica: GHCR | 2 | JacoboAM1703 | Sí |
| #101 | HT | Registrar evidencia de CI, seguridad y releases | RNF-06, RNF-07; rúbrica: CI/CD y Render | 2 | sharon-07L | Sí |
| #102 | HT | Precisar alcance de cobertura y evidencia unitaria | Rúbrica: pruebas | 2 | sharon-07L | Sí |
| #103 | HT | Verificar integración y E2E con Supabase local | Rúbrica: pruebas | 2 | sharon-07L | Sí |
| #105 | HT | Consolidar runbook, DORA y evidencia operativa | Rúbrica: CI/CD | 2 | sharon-07L | Sí |

- **Puntos comprometidos:** 32.
- **Capacidad estimada:** sprint de tres días con los cuatro integrantes; 8 de los puntos (#101, #102, #103 y #105) corresponden a trabajo ya avanzado en el PR #100.
- **Base de la estimación:** velocidad del Sprint 3 (25 puntos en 10 issues estimadas) y disponibilidad del equipo para la sesión presencial del 15 de diciembre.

## Plan de Dailys

- **Horario y medio:** no se programan Dailies. El equipo trabaja el 2026-12-15 en una sesión presencial continua y el seguimiento se hace en la misma sesión.
- **Participantes:** Joseph, Jacobo, Jhoan y Sharon.

## Dependencias, riesgos e impedimentos

- Las #101, #102, #103 y #105 ya estaban en "In Progress" antes de esta Planning porque su trabajo está en el PR #100; se asignaron al Sprint 4 en esta reunión.
- El PR #100 se fusiona cuando tenga los `Closes`, los ajustes pedidos en la revisión y la aprobación de un integrante que no sea el autor ni el PO.
- #112 (release v1.0.0) depende de que se fusione el PR #100.
- #104 es la tarea más grande del sprint. Riesgo: que no alcance a terminarse y validarse en Linux/WSL en la sesión del 2026-12-15.
- El ensayo de la demo (#116) depende de #104 y #112.
- Render gratuito se apaga por inactividad: abrir la URL unos minutos antes de la sustentación.

## Acuerdos

1. La base de datos de producción se mantiene en Supabase, porque la app usa su autenticación, RLS, RPC y Edge Functions; la app sigue desplegada en Render. La #104 cubre solo el entorno local.
2. #104: el entorno local usa la composición oficial de Supabase recortada a `db`, `auth`, `rest`, `realtime`, `functions`, `kong`, un migrador de una sola ejecución y la app. Criterio: los servicios persistentes quedan *healthy* y el migrador termina en `Exited (0)`. Debe funcionar en Linux/WSL, sin PowerShell.
3. Sharon saca `pfc-demo.ps1` y la sección del stack PFC-demo del PR #100, porque ese entorno local queda cubierto por la #104.
4. Cada Pull Request incluye `Closes #N` (o "Parte de #N" si no termina la issue), pasos para probar y evidencia, y lo revisa un integrante distinto del autor y del PO.
5. Una issue se cierra solo después de fusionar su PR y revisar el DoD. No se hace force push.
6. El trabajo del sprint se termina el 2026-12-15. La Sprint Review y la Retrospectiva se hacen ese mismo día al cerrar la sesión y se registran en actas separadas.

## Cambios al Sprint Backlog durante el sprint

Registrar quién acordó cada cambio y por qué; no eliminar la selección original.

| Fecha | Cambio | Issue | Acordado por | Motivo |
|---|---|---|---|---|
| | | | | |
