# Registro retrospectivo de evidencia: Sprints 2 y 3

> Este documento reconstruye el avance visible en los artefactos del proyecto; no es un acta original ni reemplaza las actas de Planning, Daily, Review o Retrospectiva. Los estados y asignaciones reflejan la consulta del Project #24 del 10 de diciembre de 2026 (UTC−05:00) y pueden cambiar.

> **Actualización al 2026-12-13:** la consulta actual del Project #24 muestra 34 elementos en `Done`: 13 asignados a Sprint 2, 11 a Sprint 3 y 10 sin sprint. En particular, el Issue #51 ahora aparece en `Done`; en la fotografía del 10 de diciembre seguía en `Sprint Backlog`. Esta actualización no cambia lo que se observó en la fecha anterior ni demuestra que haya ocurrido una Review.

Para organizar lo que sí puede afirmarse sin inventar ceremonias, consulta las [reconstrucciones documentales de Sprint 2](reconstrucciones/sprint-2.md) y [Sprint 3](reconstrucciones/sprint-3.md), además de la [línea de tiempo de commits y PR](linea-tiempo-commits-y-pr.md). Las responsabilidades técnicas que compartió el equipo y la asignación de roles acordada se registran allí separadas de la asistencia a las ceremonias, que no está documentada.

## Asignación acordada de responsabilidades

| Integrante | Responsabilidad |
|---|---|
| Jhoan Manuel Chávez (`Jhoanmco`) | Desarrollo principal del proyecto y modificaciones técnicas. |
| Joseph Segura (`josephsegura-prog`) | Product Owner; revisión de Issues, visto bueno y revisión final. |
| Sharon Zapata (`sharon-07L`) | Revisión del trabajo y elaboración de diagramas. |
| Jacobo Arenas Mayor (`JacoboAM1703`) | Scrum Master; preparación de guías y documentación. |

La asignación anterior identifica responsabilidades acordadas del equipo, no
demuestra por sí sola que cada persona asistiera a las ceremonias o firmara
un acta histórica.

## Evidencia temporal de reuniones

La evidencia visual y técnica disponible se concentra en estas fechas:

- **24 de noviembre de 2026:** inicio del trabajo del Sprint 2 y creación de
  la plantilla de épica, trazabilidad y README.
- **3 de diciembre de 2026:** reuniones capturadas en Google Meet y registro
  del flujo Scrum en el repositorio.
- **10 de diciembre de 2026:** trabajo intensivo sobre Supabase, Docker,
  integración de aulas, CI y Render.
- **11 de diciembre de 2026:** correcciones de GHCR, despliegue, requisitos,
  trazabilidad y documentación Scrum.
- **13 de diciembre de 2026:** actualización final de la guía Docker/Supabase.

Consulte [Evidencia temporal de reuniones y cargas importantes](evidencia-reuniones.md)
para la correlación detallada. Esta evidencia no reemplaza actas originales.

## Criterio y fuentes

La pertenencia a cada sprint, sus fechas y los estados de trabajo se toman del [Project para galeano sprints](https://github.com/users/josephsegura-prog/projects/24). Los títulos y enlaces remiten a los Issues del repositorio. Los Pull Requests y commits solo sirven como evidencia técnica complementaria cuando existe una referencia explícita; no prueban por sí solos que una ceremonia ocurrió ni permiten inferir acuerdos, asistentes o retroalimentación.

Los títulos de Issues resumen el alcance registrado, no una verificación independiente de cada criterio de aceptación. `Done` es el estado observado en el Project.

## Sprint 2

El Project confirma inicio el **23 de noviembre de 2026** y duración de **14 días**.

| Issue | Trabajo descrito en el Issue | Estado en el Project |
|---|---|---|
| [#34](https://github.com/josephsegura-prog/Programa_para_galeano/issues/34) | Exportar lámina A4 como SVG | Done |
| [#38](https://github.com/josephsegura-prog/Programa_para_galeano/issues/38) | Advertir puntos separados menos de 2.5 mm | Done |
| [#39](https://github.com/josephsegura-prog/Programa_para_galeano/issues/39) | Integrar un servicio de cálculo de distancia euclidiana | Done |
| [#40](https://github.com/josephsegura-prog/Programa_para_galeano/issues/40) | Implementar un servicio en `TallerView.tsx` | Done |
| [#41](https://github.com/josephsegura-prog/Programa_para_galeano/issues/41) | Implementar snap-to-grid de 5 mm | Done |
| [#42](https://github.com/josephsegura-prog/Programa_para_galeano/issues/42) | Investigación sobre Braille y pre-Braille | Done |
| [#43](https://github.com/josephsegura-prog/Programa_para_galeano/issues/43) | Investigación sobre el aula inclusiva y los docentes | Done |
| [#44](https://github.com/josephsegura-prog/Programa_para_galeano/issues/44) | Investigación sobre el niño con visibilidad reducida y su desarrollo | Done |
| [#45](https://github.com/josephsegura-prog/Programa_para_galeano/issues/45) | Investigación sobre la familia y el hogar | Done |
| [#46](https://github.com/josephsegura-prog/Programa_para_galeano/issues/46) | Diagrama de secuencia del guardado del progreso | Done |
| [#47](https://github.com/josephsegura-prog/Programa_para_galeano/issues/47) | Diagramas de casos de uso: modo local y modo autenticado | Done |
| [#48](https://github.com/josephsegura-prog/Programa_para_galeano/issues/48) | Diagrama del registro de estudiante y acompañante | Done |
| [#49](https://github.com/josephsegura-prog/Programa_para_galeano/issues/49) | Diagramas entidad-relación e inicio de sesión | Done |

El alcance visible agrupa trabajo de exportación y validación del lienzo, servicios y ajuste a cuadrícula, investigación de usuarios y documentación de diseño. El Project muestra los 13 Issues anteriores en `Done`; esto no permite reconstruir el objetivo acordado ni el resultado formal de una Review.

## Sprint 3

El Project confirma inicio el **7 de diciembre de 2026** y duración de **14 días**.

| Issue | Trabajo descrito en el Issue | Estado en el Project |
|---|---|---|
| [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51) | Validar la integración de extremo a extremo con Supabase | Sprint Backlog |
| [#52](https://github.com/josephsegura-prog/Programa_para_galeano/issues/52) | Configurar la función Edge `student-login` | Done |
| [#53](https://github.com/josephsegura-prog/Programa_para_galeano/issues/53) | Crear migración y permisos para `classroom-admin` | Done |
| [#54](https://github.com/josephsegura-prog/Programa_para_galeano/issues/54) | Implementar `UnidadView` para sincronización de unidades y progreso | Done |
| [#55](https://github.com/josephsegura-prog/Programa_para_galeano/issues/55) | Documentar perfiles de credenciales de prueba y política de manejo seguro | Done |
| [#58](https://github.com/josephsegura-prog/Programa_para_galeano/issues/58) | Configurar scripts, dependencias y requisitos de Node.js | Done |
| [#59](https://github.com/josephsegura-prog/Programa_para_galeano/issues/59) | Configurar plantilla de Nginx con variable de entorno `PORT` para producción | Done |
| [#60](https://github.com/josephsegura-prog/Programa_para_galeano/issues/60) | Validar pipeline de CI/CD y publicación de imagen en GHCR | Done |
| [#61](https://github.com/josephsegura-prog/Programa_para_galeano/issues/61) | Configurar despliegue automático en Render mediante `render.yaml` | Done |
| [#62](https://github.com/josephsegura-prog/Programa_para_galeano/issues/62) | Crear archivo de ejemplo de variables de entorno para Docker y Supabase | Done |
| [#63](https://github.com/josephsegura-prog/Programa_para_galeano/issues/63) | Asegurar ejecución y cobertura de pruebas de datos Braille en Vitest | Done |

El Project muestra diez Issues en `Done` y el #51 aún en `Sprint Backlog`. Por ello, este registro describe el avance visible, no afirma que el sprint haya concluido ni que todo el trabajo seleccionado se haya entregado.

## Trabajo Done sin Sprint asignado

Los siguientes Issues aparecen en `Done` en el Project, pero no tienen un valor en el campo `Sprint`. Se conservan como trabajo completado sin atribuirlos a Sprint 2, Sprint 3 ni a otro sprint:

| Issue | Trabajo descrito en el Issue | Estado en el Project |
|---|---|---|
| [#70](https://github.com/josephsegura-prog/Programa_para_galeano/issues/70) | Revisar el progreso y registrar observaciones docentes | Done — sin Sprint asignado |
| [#71](https://github.com/josephsegura-prog/Programa_para_galeano/issues/71) | Gestionar aulas y vincular estudiantes y acompañantes | Done — sin Sprint asignado |
| [#72](https://github.com/josephsegura-prog/Programa_para_galeano/issues/72) | Continuar el aprendizaje en modo local | Done — sin Sprint asignado |
| [#73](https://github.com/josephsegura-prog/Programa_para_galeano/issues/73) | Consultar el progreso de estudiantes vinculados | Done — sin Sprint asignado |
| [#74](https://github.com/josephsegura-prog/Programa_para_galeano/issues/74) | Personalizar el contenido de las unidades | Done — sin Sprint asignado |
| [#75](https://github.com/josephsegura-prog/Programa_para_galeano/issues/75) | Acceder al aula y avanzar como estudiante | Done — sin Sprint asignado |
| [#76](https://github.com/josephsegura-prog/Programa_para_galeano/issues/76) | Iniciar sesión y recuperar acceso de adulto | Done — sin Sprint asignado |

## Información de ceremonias no localizada

En `docs/sprints/` se encontraron las plantillas reutilizables, pero no actas históricas para estos sprints. Tampoco se localizaron evidencias verificables en los artefactos revisados para completar:

- **Planning:** fecha y hora de la reunión, medio, Scrum Master, Product Owner, asistentes y ausentes, Sprint Goal, capacidad, puntos comprometidos, base de estimación, riesgos, dependencias y acuerdos.
- **Daily:** fechas, participantes, avances comunicados, bloqueos, ajustes del plan y responsables o plazos de acciones.
- **Review:** demostración, resultado frente al Sprint Goal, retroalimentación del Product Owner y cambios acordados al Product Backlog.
- **Retrospectiva:** observaciones sobre el proceso, compromisos anteriores, acciones de mejora con responsables y medición, y decisiones de ajuste al DoR o DoD.

La falta de estos registros en los artefactos consultados no demuestra que las ceremonias no hayan ocurrido. No se completan fechas de reuniones, participantes, objetivos, discusiones, decisiones ni acciones por inferencia. Las plantillas permanecen como formatos reutilizables para ceremonias futuras.
