# Proceso Scrum del proyecto

## Product Goal

Construir un taller interactivo que ayude a docentes a diseñar, validar y exportar láminas táctiles Braille accesibles y listas para producir.

## Roles y responsabilidades

| Rol | Responsable | Responsabilidades |
|---|---|---|
| Product Owner | Joseph Segura (`josephsegura-prog`) | Revisa y prioriza los Issues, da el visto bueno al alcance y acepta el resultado funcional. No aprueba ni fusiona Pull Requests por sí solo. |
| Scrum Master | Jacobo Arenas Mayor (`JacoboAM1703`) | Coordina el seguimiento del proceso, ayuda a remover impedimentos y mantiene organizados los registros y acuerdos del equipo. |
| Equipo de desarrollo | Jhoan Manuel Chávez (`Jhoanmco`) | Realiza las modificaciones principales y desarrolla la solución. |
| Revisión y diagramas | Sharon Zapata (`sharon-07L`) | Revisa el trabajo entregado y prepara los diagramas del proyecto. |
| Documentación y guías | Jacobo Arenas Mayor (`JacoboAM1703`) | Prepara las guías y la documentación técnica y Scrum. |
| Revisión adicional | Joseph Segura (`josephsegura-prog`) | Revisa Issues, realiza la revisión final y da el visto bueno definido por el equipo. |

Esta asignación describe las responsabilidades acordadas por el equipo. No
documenta por sí sola la asistencia a ceremonias históricas ni reemplaza las
actas de Planning, Daily, Review y Retrospectiva.

## Flujo del sprint

1. **Refinamiento y estimación:** el PO presenta Issues priorizados; el equipo aclara alcance, dependencias y criterios de aceptación y estima las historias. Una historia debe cumplir el [Definition of Ready](definition-of-ready.md) antes de entrar al sprint.
2. **Sprint Planning:** el equipo acuerda un Sprint Goal y selecciona trabajo según prioridad y capacidad. Registrar el objetivo, backlog y acuerdos en el acta de Planning.
3. **Daily:** reunión de hasta 15 minutos para inspeccionar el avance hacia el Sprint Goal y adaptar el plan. Registrar cada Daily en el acta común del sprint.
4. **Trabajo y revisión:** cada Issue se desarrolla en una rama propia y se integra exclusivamente mediante Pull Request. Moverlo a revisión cuando el PR esté abierto.
5. **Sprint Review:** demostrar el incremento y comparar el resultado con el Planning. El PO recoge retroalimentación y ajusta prioridades del backlog.
6. **Retrospectiva:** acordar pocas acciones medibles para mejorar la forma de trabajar en el próximo sprint.

Las plantillas en `docs/sprints/plantillas/` son formatos reutilizables, no actas de ceremonias que hayan ocurrido. Crear y completar un acta después de cada ceremonia con la información que el equipo haya confirmado; no presentar una plantilla vacía como evidencia de una reunión. Archivos:

- Planning: `docs/sprints/AAAA-MM-DD-sprint-N-planning.md`
- Daily: `docs/sprints/sprint-N-dailys.md` (agregar cada reunión al final, sin reescribir las anteriores)
- Review: `docs/sprints/AAAA-MM-DD-sprint-N-review.md`
- Retrospectiva: `docs/sprints/AAAA-MM-DD-sprint-N-retrospectiva.md`

Cada acta real se entrega mediante Pull Request. No completar nombres, fechas, estimaciones, decisiones ni resultados hasta que el equipo los acuerde.

## GitHub Projects

El equipo usa el Project [**para galeano sprints**](https://github.com/users/josephsegura-prog/projects/24) para consultar el Product Backlog y el avance. El flujo se representa con el campo `Status` y estas opciones:

| Status | Significado |
|---|---|
| Backlog | Issue priorizado o pendiente de refinamiento/selección |
| Sprint Backlog | Comprometido en el sprint actual |
| In Progress | Alguien del equipo está trabajando en él |
| In Review | Tiene un Pull Request abierto y espera revisión |
| Done | Cumple el DoD y el Pull Request fue integrado |

El [registro retrospectivo de evidencia de los Sprints 2 y 3](sprints/registro-evidencia-sprints-2-3.md) resume el avance que puede verificarse en el Project y sus Issues. No es un acta original; los campos de ceremonia sin evidencia se dejan sin registrar.

Las [reconstrucciones documentales del Sprint 2](sprints/reconstrucciones/sprint-2.md) y [Sprint 3](sprints/reconstrucciones/sprint-3.md) ordenan los datos comprobables según las plantillas, pero **no son actas de reuniones**. Las fechas de actividad técnica, autores de commits y responsables actuales de Issues no prueban asistencia, acuerdos ni aceptación del Product Owner. La [línea de tiempo de commits y Pull Requests](sprints/linea-tiempo-commits-y-pr.md) conserva esas fechas como evidencia técnica separada. Para ceremonias futuras, completar y presentar el acta real después de cada reunión.

## Issues, ramas y Pull Requests

- El PO crea un Issue por unidad de trabajo usando las plantillas del repositorio. Las historias de usuario deben incluir criterios de aceptación verificables en Gherkin.
- El equipo no empieza un Issue hasta que cumpla el DoR y haya sido seleccionado para el sprint, salvo acuerdo explícito registrado en el acta.
- Crear una rama por Issue, por ejemplo `feat/42-exportar-svg` o `fix/43-validar-distancia`.
- Abrir un Pull Request por Issue. Incluir `Closes #N`, resumen y pasos concretos para probar los criterios de aceptación.
- Solicitar aprobación a otro integrante del mismo equipo, distinto del autor y del Product Owner. No subir cambios directamente a `main`.
- Si no hay una persona disponible para una revisión independiente, registrar la excepción y las pruebas realizadas; el responsable del repositorio decide si fusiona el PR. No se debe simular una aprobación.
- Tras la integración, comprobar el DoD y mover el Issue a `Done`.
- Si una persona no es colaboradora del repositorio, trabaja desde un fork y abre el PR contra el repositorio original. No se le asigna el Issue ni se espera que mueva tarjetas; el Scrum Master o el PO registra esos cambios.

El propietario del repositorio debe configurar protección de `main` para exigir Pull Request y la revisión acordada. La documentación describe el proceso, pero GitHub debe aplicar esa protección en la configuración del repositorio.
