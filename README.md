# Proyecto Braille

**Camino Táctil** es una aplicación educativa para apoyar la enseñanza del
Braille a niños. Incluye actividades interactivas, contenido organizado por
unidades y herramientas para docentes y acompañantes.

El proyecto está organizado con Scrum y mantiene su trabajo en GitHub Projects.

## Enlaces del proyecto

- [Tablero de GitHub Projects](https://github.com/users/josephsegura-prog/projects/24)
- [Ejecuciones de GitHub Actions](https://github.com/josephsegura-prog/Programa_para_galeano/actions)
- [Imagen publicada en GHCR](https://ghcr.io/josephsegura-prog/programa_para_galeano)

## Requisitos

- Node.js `20.19+` o `22.12+` y npm.
- Para ejecutar con contenedores: Docker y Docker Compose v2. En Windows, se
  puede usar Docker Desktop con integración de WSL 2.

## Ejecutar en desarrollo

Desde la raíz del repositorio:

```bash
cd Proyecto
npm ci
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Para configurar la
integración opcional con Supabase, sigue las instrucciones de
[`Proyecto/README.md`](Proyecto/README.md) y usa únicamente la clave publicable
`VITE_SUPABASE_ANON_KEY` en el cliente. Nunca incluyas una clave
`service_role` en el código ni en variables `VITE_`.

## Ejecutar con Docker Compose

Desde la raíz del repositorio, en Linux, macOS o WSL con Docker disponible:

```bash
cd Proyecto
docker compose up --build -d
```

La aplicación quedará disponible en [http://localhost:3000](http://localhost:3000)
y el healthcheck de Compose indicará si Nginx responde.
Para consultar el estado y los registros:

```bash
docker compose ps
docker compose logs -f
```

Sin `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, la app mantiene el modo
local independiente. Para iniciar además Auth, PostgREST y PostgreSQL locales
mediante Supabase CLI, consulta el issue
[#104](https://github.com/josephsegura-prog/Programa_para_galeano/issues/104),
que cubre la integración local de Compose.

Detén solo la aplicación con:

```bash
docker compose down
```

La configuración y variables opcionales están descritas en
[`Proyecto/docs/ejecutar-proyecto.md`](Proyecto/docs/ejecutar-proyecto.md).

## Validación y pruebas

Desde `Proyecto/`, ejecuta:

```bash
npm run lint
npm run types
npm test
npm run build
```

GitHub Actions ejecuta estas verificaciones en las solicitudes de cambio hacia
`main` y en cada actualización de `main`. La publicación de la imagen ocurre
después de que todas las validaciones pasan.

## Imagen de producción en GHCR

La imagen del contenedor se publica en GitHub Container Registry:

```bash
docker pull ghcr.io/josephsegura-prog/programa_para_galeano:latest
docker run --rm -p 3000:10000 ghcr.io/josephsegura-prog/programa_para_galeano:latest
```

Luego abre [http://localhost:3000](http://localhost:3000). La configuración
para construir y publicar la imagen está en
[`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Despliegue en Render

La aplicación está desplegada en
[camino-tactil.onrender.com](https://camino-tactil.onrender.com). El servicio
`camino-tactil` se configura mediante el manifiesto
[`Proyecto/render.yaml`](Proyecto/render.yaml) y se despliega automáticamente
con los cambios en `main`.

## Organización del repositorio

- `Proyecto/`: aplicación, Dockerfile, Compose, pruebas y configuración de
  despliegue.
- `docs/investigacion/`: investigación sobre Braille y su enseñanza.
- `docs/requisitos/`: catálogo de [requisitos funcionales](docs/requisitos/funcionales.md)
  y [no funcionales](docs/requisitos/no-funcionales.md).
- `docs/sprints/`: plantillas y registros de evidencia de los sprints.
- `docs/diagramas/`: diagramas del proyecto: [arquitectura](docs/diagramas/arquitectura.md),
  [secuencia](docs/diagramas/secuencia.md) y
  [casos de uso](docs/diagramas/ejemplo-casos-de-uso.md).
- `.github/ISSUE_TEMPLATE/`: plantillas para épicas, historias y requisitos.

Consulta [`docs/scrum.md`](docs/scrum.md) para conocer el flujo de trabajo y
[`docs/definition-of-done.md`](docs/definition-of-done.md) junto con
[`docs/definition-of-ready.md`](docs/definition-of-ready.md) para los criterios
de trabajo. La [guía de evidencias DevOps y Scrum](docs/evidencia-devops.md)
reúne los enlaces verificables y los pasos para demostrar el entorno local.

## Equipo y responsabilidades

| Integrante | GitHub | Responsabilidad principal |
|---|---|---|
| Jhoan Manuel Chávez | [`Jhoanmco`](https://github.com/Jhoanmco) | Desarrollo principal del proyecto y modificaciones técnicas. |
| Sharon Zapata | [`sharon-07L`](https://github.com/sharon-07L) | Revisión del trabajo y elaboración de diagramas. |
| Jacobo Arenas Mayor | [`JacoboAM1703`](https://github.com/JacoboAM1703) | Scrum Master, preparación de guías y documentación. |
| Joseph Segura | [`josephsegura-prog`](https://github.com/josephsegura-prog) | Product Owner, revisión de Issues, visto bueno y revisión final. |

## Requisitos funcionales

Resumen de los requisitos funcionales del proyecto. La especificación detallada
se mantiene en [`docs/requisitos/funcionales.md`](docs/requisitos/funcionales.md).

| Código | Requisito | Prioridad |
|--------|-----------|-----------|
| RF-01 | Descargar la composición actual del lienzo A4 como SVG estandarizado, incluyendo el triángulo de orientación y los elementos visibles. | Media |
| RF-02 | Identificar pares de puntos separados por menos de 2.5 mm y mostrar una advertencia asociada a ambos. | Alta |
| RF-03 | Ajustar automáticamente puntos y celdillas Braille a una retícula activa de 5 mm. | Media |
| RF-04 | Permitir que docentes y acompañantes inicien y cierren sesión con correo y contraseña, y soliciten recuperación de contraseña; estudiantes ingresan con código de aula y PIN. | Alta |
| RF-05 | Permitir al docente crear aulas, generar o rotar el código de acceso, inscribir estudiantes con PIN de 4 a 8 dígitos y vincular o desvincular cuentas existentes de acompañantes. Al rotar el código, el anterior deja de funcionar. | Alta |
| RF-06 | Registrar y consultar por estudiante los pasos realizados, las actividades completadas, los intentos, los cierres de unidad y las notas docentes. | Alta |
| RF-07 | Permitir a docentes consultar todas las unidades y el progreso de estudiantes de sus aulas; estudiantes y acompañantes acceden solo a estudiantes autorizados y avanzan en el orden curricular. | Alta |
| RF-08 | Permitir al docente crear unidades personalizadas, editar u ocultar unidades base, restaurar su contenido original y eliminar unidades personalizadas. Con sesión iniciada, los cambios se guardan en Supabase y se recuperan desde otro dispositivo; en modo local, solo en el navegador. | Media |
| RF-09 | Cuando Supabase no está configurado, permitir el modo local y conservar en el dispositivo el roster, el progreso y las ediciones del currículo. | Media |

## Requisitos no funcionales

Resumen de los requisitos no funcionales; la especificación completa está en
[`docs/requisitos/no-funcionales.md`](docs/requisitos/no-funcionales.md).

| Código | Categoría | Requisito | Prioridad |
|--------|-----------|-----------|-----------|
| RNF-01 | Accesibilidad táctil | Mantener al menos 2.5 mm entre puntos; si la distancia es menor, mostrar una advertencia visible y accesible. | Alta |
| RNF-02 | Interoperabilidad | Exportar SVG válido y estándar, con orientación A4, que pueda abrirse en aplicaciones vectoriales independientes del Taller. | Media |
| RNF-03 | Usabilidad | Mostrar advertencias al colocar o mover puntos y quitarlas cuando vuelvan a cumplir la distancia mínima. | Alta |
| RNF-04 | Precisión geométrica | Convertir coordenadas del lienzo a milímetros con precisión y tratar correctamente los límites de 2.49, 2.50 y 2.51 mm. | Alta |
| RNF-05 | Precisión de cuadrícula | Ajustar puntos a intersecciones exactas de 5 mm y mantener distancias entre puntos consecutivos que sean múltiplos de 5 mm. | Media |
| RNF-06 | Seguridad y privacidad | Autorizar lecturas y escrituras según el rol y la relación con el aula; restringir datos de estudiantes y notas docentes a usuarios autorizados. | Alta |
| RNF-07 | Protección de credenciales | No almacenar PIN ni códigos de aula en texto plano; no revelar la cuenta interna del estudiante; limitar intentos fallidos por IP y mantener secretos de servicio solo en el servidor. | Alta |
| RNF-08 | Accesibilidad web | Ofrecer nombres y estados accesibles, operación por teclado y anuncios de estado y error para tecnologías de asistencia; no comunicar información solo mediante color. | Media |
| RNF-09 | Persistencia y sincronización | En modo conectado, recuperar el progreso desde otro dispositivo y avisar si falla el guardado. En modo local, conservarlo solo en el navegador y comunicar esa limitación. | Alta |

Las prioridades de RF-04 a RF-09 y RNF-06 a RNF-09 son propuestas. La
integración de extremo a extremo con Supabase y la validación de accesibilidad
deben confirmarse siguiendo las pruebas y tareas pendientes del proyecto.

## Trazabilidad del Taller

La siguiente tabla muestra qué historias implementan los requisitos del Taller.

| Historia | Requisito funcional | Requisitos no funcionales | Resultado documentado |
|----------|---------------------|----------------------------|-----------------------|
| [#34 Exportar lámina A4 a SVG](https://github.com/josephsegura-prog/Programa_para_galeano/issues/34) | [RF-01](docs/requisitos/funcionales.md) | RNF-02 | Generación vectorial estándar de la composición actual |
| [#38 Validar distancia mínima](https://github.com/josephsegura-prog/Programa_para_galeano/issues/38) | [RF-02](docs/requisitos/funcionales.md) | RNF-01 y RNF-03 | Advertencia de pares de puntos menores a 2.5 mm |
| [#39 Integrar cálculo euclidiano](https://github.com/josephsegura-prog/Programa_para_galeano/issues/39) | [RF-02](docs/requisitos/funcionales.md) | RNF-01, RNF-03 y RNF-04 | Servicio de separación física activado tras interacciones y arrastres |
| [#40 Conectar validación con TallerView](https://github.com/josephsegura-prog/Programa_para_galeano/issues/40) | [RF-02](docs/requisitos/funcionales.md) | RNF-01, RNF-03 y RNF-04 | Clase visual y tooltip exacto en los puntos conflictivos |
| [#41 Implementar snap-to-grid](https://github.com/josephsegura-prog/Programa_para_galeano/issues/41) | [RF-03](docs/requisitos/funcionales.md) | RNF-05 | Ajuste automático de puntos y celdillas a una retícula de 5 mm |

Las decisiones de diseño deben reflejarse en
[los diagramas](docs/diagramas/ejemplo-casos-de-uso.md) y verificarse contra
el [DoD](docs/definition-of-done.md).

## Trazabilidad de gestión y aprendizaje

| Historia de usuario | Requisitos relacionados |
|---------------------|-------------------------|
| [#76 Iniciar sesión y recuperar acceso de adulto](https://github.com/josephsegura-prog/Programa_para_galeano/issues/76) | RF-04, RNF-06, RNF-07 |
| [#71 Gestionar aulas y vincular estudiantes y acompañantes](https://github.com/josephsegura-prog/Programa_para_galeano/issues/71) | RF-05, RNF-06, RNF-07 |
| [#75 Acceder al aula y avanzar como estudiante](https://github.com/josephsegura-prog/Programa_para_galeano/issues/75) | RF-04, RF-06, RF-07, RNF-06, RNF-07, RNF-09 |
| [#73 Consultar el progreso de estudiantes vinculados](https://github.com/josephsegura-prog/Programa_para_galeano/issues/73) | RF-04, RF-06, RF-07, RNF-06, RNF-09 |
| [#70 Revisar el progreso y registrar observaciones docentes](https://github.com/josephsegura-prog/Programa_para_galeano/issues/70) | RF-06, RF-07, RNF-06, RNF-09 |
| [#74 Personalizar el contenido de las unidades](https://github.com/josephsegura-prog/Programa_para_galeano/issues/74) | RF-08, RNF-09 |
| [#72 Continuar el aprendizaje en modo local](https://github.com/josephsegura-prog/Programa_para_galeano/issues/72) | RF-09, RNF-09 |

Las tareas técnicas relacionadas incluyen autenticación estudiantil ([#52](https://github.com/josephsegura-prog/Programa_para_galeano/issues/52)),
permisos de administración de aulas ([#53](https://github.com/josephsegura-prog/Programa_para_galeano/issues/53))
y sincronización del progreso ([#54](https://github.com/josephsegura-prog/Programa_para_galeano/issues/54)).
La validación de extremo a extremo con Supabase continúa pendiente en
[#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51).

