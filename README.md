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

La aplicación quedará disponible en [http://localhost:3000](http://localhost:3000).
Para consultar el estado y los registros:

```bash
docker compose ps
docker compose logs -f
```

Detén el servicio con:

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

El manifiesto de configuración de Render está en
[`Proyecto/render.yaml`](Proyecto/render.yaml). Para desplegar, conecta el
repositorio en Render mediante un Blueprint y confirma allí la ruta del
manifiesto, el contexto y el Dockerfile antes de crear el servicio. La
configuración del manifiesto no confirma por sí sola que exista un servicio
activo; añade aquí la URL pública cuando el despliegue esté disponible.

## Organización del repositorio

- `Proyecto/`: aplicación, Dockerfile, Compose, pruebas y configuración de
  despliegue.
- `docs/investigacion/`: investigación sobre Braille y su enseñanza.
- `docs/requisitos/`: catálogo de [requisitos funcionales](docs/requisitos/funcionales.md)
  y [no funcionales](docs/requisitos/no-funcionales.md).
- `docs/sprints/`: actas y plantillas de ceremonias Scrum.
- `docs/diagramas/`: diagramas del proyecto.
- `.github/ISSUE_TEMPLATE/`: plantillas para épicas, historias y requisitos.

Consulta [`docs/scrum.md`](docs/scrum.md) para conocer el flujo de trabajo y
[`docs/definition-of-done.md`](docs/definition-of-done.md) junto con
[`docs/definition-of-ready.md`](docs/definition-of-ready.md) para los criterios
de trabajo.

## Trazabilidad del Taller

Esta tabla resume la trazabilidad específica del Taller (RF-01 a RF-03). El
catálogo completo de requisitos funcionales y no funcionales está en
[`docs/requisitos/`](docs/requisitos/).

| Historia | Requisito funcional | Requisitos no funcionales | Resultado documentado |
|----------|---------------------|----------------------------|-----------------------|
| [#6 Exportar lámina A4 a SVG](https://github.com/josephsegura-prog/Programa_para_galeano/issues/6) | [RF-01](docs/requisitos/funcionales.md) | RNF-02 | Generación vectorial estándar de la composición actual |
| [#7 Validar distancia mínima](https://github.com/josephsegura-prog/Programa_para_galeano/issues/7) | [RF-02](docs/requisitos/funcionales.md) | RNF-01 y RNF-03 | Advertencia de pares de puntos menores a 2.5 mm |
| [#9 Integrar cálculo euclidiano](https://github.com/josephsegura-prog/Programa_para_galeano/issues/9) | [RF-02](docs/requisitos/funcionales.md) | RNF-01, RNF-03 y RNF-04 | Servicio de separación física activado tras interacciones y arrastres |
| [#10 Conectar validación con TallerView](https://github.com/josephsegura-prog/Programa_para_galeano/issues/10) | [RF-02](docs/requisitos/funcionales.md) | RNF-01, RNF-03 y RNF-04 | Clase visual y tooltip exacto en los puntos conflictivos |
| [#11 Implementar snap-to-grid](https://github.com/josephsegura-prog/Programa_para_galeano/issues/11) | [RF-03](docs/requisitos/funcionales.md) | RNF-05 | Ajuste automático de puntos y celdillas a una retícula de 5 mm |

Las decisiones de diseño deben reflejarse en
[los diagramas](docs/diagramas/ejemplo-casos-de-uso.md) y verificarse contra
el [DoD](docs/definition-of-done.md).
