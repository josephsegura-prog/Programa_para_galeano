# Cómo ejecutar Camino Táctil

## Requisitos

- Node.js `20.19+` o `22.12+`.
- npm, incluido con Node.js.

## Instalación y arranque local

Desde `Proyecto/`, instala dependencias y ejecuta Vite:

```sh
npm ci
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Sin la configuración de
Supabase, la app funciona en modo local independiente del navegador, pero esos
datos no se sincronizan con la nube.

## Supabase local con Docker Compose (Linux o WSL)

Este stack local usa los servicios oficiales de Supabase que requiere la app:
PostgreSQL, Auth, PostgREST, Realtime y Edge Functions, detrás de Kong. El
migrador aplica una vez los SQL de `supabase/migrations/` después de que la base
y Auth estén healthy. La app solo arranca cuando las migraciones terminan con
código cero. No incluye Studio, Storage ni Analytics; producción permanece en
Supabase y no se modifica con estos comandos.

Requiere Docker Engine con Docker Compose v2 y Python 3. Desde `Proyecto/`:

```sh
sh scripts/generate-compose-env.sh
docker compose up -d
docker compose ps
docker compose ps --all
curl --fail http://localhost:3000/
set -a
. ./.env
set +a
curl --fail --header "apikey: $ANON_KEY" http://localhost:54321/auth/v1/health
```

El puerto de la app es `3000` por defecto. Si ya está ocupado, cambia
`APP_PORT` en `.env` y usa ese puerto para abrirla.

`docker compose up -d` construye la app y las imágenes locales de configuración
si hace falta. `docker compose ps` muestra los servicios en ejecución; usa
`docker compose ps --all` para ver también `migrator` como `Exited (0)`. Las
comprobaciones de salud cubren DB (con `pg_isready`), Auth, PostgREST, Realtime,
Functions, Kong y la app. Las migraciones y configuraciones se copian a las
imágenes locales durante el build: no se necesitan bind mounts del host ni el
socket de Docker, por lo que funciona desde un checkout dentro del filesystem
de WSL.

El script crea `.env` con claves JWT HS256 locales compatibles entre Auth,
PostgREST y Kong, contraseñas aleatorias y permisos `0600`; no imprime los
valores ni sobrescribe un `.env` existente. `.env.example` solo contiene
marcadores y el comando de generación. No subas `.env`, no uses claves de
producción y nunca pongas `SERVICE_ROLE_KEY` en una variable `VITE_`. La app
recibe únicamente la clave anon/publicable.

Los datos viven en volúmenes con nombre. Para detener el stack y conservarlos:

```sh
docker compose down
```

Para eliminar también todos los datos locales de la DB, ejecuta
`docker compose down --volumes`. Si agregas migraciones mientras los servicios
siguen activos, reconstruye la imagen que las empaqueta y aplícalas:

```sh
docker compose build migrator
docker compose run --rm migrator
```

## Supabase en línea y trabajo offline

Para Vite, configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en
`.env.local` con los datos del proyecto Supabase alojado. Para Compose puedes
definir los mismos valores en `.env`; en ese caso el cliente usa el backend
indicado en vez del local. La clave publicable es visible para el cliente; no
configures una clave `service_role` en una variable `VITE_`, Git o la imagen.

Para habilitar el modo offline, inicia sesión y deja que carguen el perfil, el
aula y el currículo mientras hay Internet. Si se pierde la conexión, solo se
mantiene el acceso de una sesión que ya estaba guardada en ese navegador. El
progreso, las notas del docente y los cambios del currículo se guardan en una
cola local del navegador y se envían a Supabase al recuperar conexión. Los
cambios offline prevalecen en los campos que modificaron; los cambios remotos
no conflictivos se conservan. Cuentas, contraseñas, roles y vínculos de aulas
no se crean ni se sincronizan offline. La cola pertenece a ese navegador y
dispositivo; no depende del Supabase local de Docker.

## Comprobar la compilación

Desde `Proyecto/`:

```sh
npm ci
npm run lint
npm run types
npm test
npm run build
```

`npm run lint` ejecuta ESLint, `npm run types` conserva la comprobación
`tsc --noEmit` y `npm test` ejecuta Vitest. GitHub Actions ejecuta estos mismos
comandos al abrir/actualizar Pull Requests hacia `main` y al hacer push a
`main`.

## Pruebas de integración y E2E con Supabase local

Inicia primero el stack Compose. Luego, desde `Proyecto/`, carga las claves
locales en el entorno de la terminal sin imprimirlas y ejecuta las pruebas:

```sh
set -a
. ./.env
set +a
export SUPABASE_URL="http://localhost:${API_PORT:-54321}"
export SUPABASE_ANON_KEY="$ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
npm run test:integration
npm run test:e2e
```

La clave `service_role` solo se usa desde Node para crear/eliminar fixtures en
esta instancia local; no es una variable `VITE_` ni debe ser una clave de
producción. Las pruebas crean usuarios aleatorios, comprueban autenticación,
RLS y sincronización de progreso, y borran los usuarios al terminar. E2E levanta
Vite en el puerto 3100; si está ocupado, define `E2E_PORT=3101`.

Para previsualizar localmente la compilación:

```sh
npm run preview
```

## Publicación de imagen en GHCR

El workflow de GitHub Actions publica
[`ghcr.io/josephsegura-prog/programa_para_galeano`](https://ghcr.io/josephsegura-prog/programa_para_galeano)
al hacer push a `main` o al crear una etiqueta `v*` (por ejemplo, `v1.0.0`),
y solo después de pasar lint, tipos, pruebas y build. El job de publicación usa
`GITHUB_TOKEN` con permiso de escritura de paquetes; las ejecuciones de Pull
Request validan el código sin publicar.

## Despliegue en Render

La aplicación está disponible en
[camino-tactil.onrender.com](https://camino-tactil.onrender.com). El manifiesto
[`Proyecto/render.yaml`](../render.yaml) configura el servicio web Docker
`camino-tactil`, con el Dockerfile y el contexto de construcción en `Proyecto/`,
y despliegues automáticos por cada commit de `main`. El servicio usa el plan
gratuito de Render de forma predeterminada; puedes cambiarlo en el panel si
necesitas otro plan.

La creación y autorización externas siguen siendo manuales:

1. Inicia sesión en Render y conecta/autoriza la cuenta de GitHub que puede
   acceder a este repositorio.
2. En Render, crea un **Blueprint** y selecciona este repositorio, la rama
   `main` y el manifiesto `Proyecto/render.yaml`. Confirma la creación del
   servicio `camino-tactil` y el primer despliegue. El Blueprint no crea ni
autoriza la integración de GitHub por ti.
3. Si la app debe usar Supabase, configura en el panel de Render las variables
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores reales del
   proyecto y vuelve a desplegar. Son opcionales: sin ellas, la app arranca en
   modo local. La clave publicable se incrusta en el cliente durante la
   compilación y no es un secreto; nunca configures una clave `service_role`.

Cuando Render solicite las variables `sync: false` durante la creación, puedes
dejarlas vacías si no vas a conectar Supabase y añadirlas después en
**Environment**.
