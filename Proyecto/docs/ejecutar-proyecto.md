# Cómo ejecutar Camino Táctil

## Requisitos

- Node.js `20.19+` o `22.12+`.
- npm, incluido con Node.js.

## Instalación y arranque local

Desde PowerShell, abre la carpeta del proyecto y ejecuta:

```powershell
npm ci
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en el navegador. Para detener
el servidor, vuelve a la terminal y presiona `Ctrl+C`.

El modo local funciona sin Docker ni Supabase. Cuando no configuramos Supabase,
el progreso se guarda en el almacenamiento local del navegador.

## Ejecución con Docker Compose

Desde la raíz del repositorio, cambia a `Proyecto/` (donde están
`compose.yaml` y `Dockerfile`) y arranca el contenedor de la aplicación:

```powershell
Set-Location Proyecto
docker compose up --build -d
```

Abre [http://localhost:3000](http://localhost:3000). Para ver el estado y los
logs, ejecuta `docker compose ps` y `docker compose logs -f app`. Este Compose
inicia solo la aplicación web: no inicia PostgreSQL ni los servicios de
Supabase. Elige uno de los dos backends descritos abajo antes de construirla.

Compose lee el archivo `Proyecto/.env` o las variables del proceso; no carga
`.env.local` automáticamente. Los valores `VITE_` se incorporan al JavaScript
que recibe el navegador. La clave publicable es visible para el cliente y no es
un secreto; nunca pongas una clave `secret` o `service_role` en una variable
`VITE_`, Git o la imagen. Los archivos `.env*` están excluidos de Git y del
contexto Docker.

## Backend y base de datos locales con Supabase

Se requiere Docker Desktop con el motor Linux activo, o Docker Engine en Linux
o WSL. Desde la raíz del repositorio, inicia los servicios configurados en
`Proyecto/supabase/config.jsonc`:

```powershell
Set-Location Proyecto
npx supabase start
npx supabase status
npx supabase migration list
```

La CLI inicia los contenedores locales de Supabase, incluida la base PostgreSQL
y su API, y aplica las migraciones de `supabase/migrations/`. La URL local de la
API es `http://127.0.0.1:54321`. La salida de estado incluye claves: copia solo
la clave publicable/anon, no la `secret` ni `service_role`, y no compartas la
salida completa.

En otra terminal, desde `Proyecto/`, crea `.env` si todavía no existe y edítalo
para usar la API local y la clave publicable que mostró Supabase CLI:

```powershell
Set-Location Proyecto
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Configura en `.env`:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=PEGA_AQUI_LA_CLAVE_PUBLICABLE_LOCAL
```

Luego construye y arranca la aplicación:

```powershell
docker compose up --build -d
```

Abre [http://127.0.0.1:3000](http://127.0.0.1:3000). Las cuentas del proyecto
remoto no se copian al Supabase local; si se elige este backend, los usuarios
tienen que existir en el Auth local. `docker compose ps` muestra la app y
`docker ps` muestra también los contenedores de Supabase. Para los logs de la
app, usa `docker compose logs --tail=100 app`.

La CLI también puede servir las Edge Functions locales con
`npx supabase functions serve`. Para las variables locales que requieren las
funciones, usa valores de desarrollo y mantenlos fuera de Git; la guía de
configuración de funciones y secretos está en el
[README del proyecto](../README.md).

## Usar un proyecto Supabase en línea

Si la cuenta ya existe en un proyecto Supabase alojado, configura la app Docker
con ese proyecto. El Auth local y el remoto son independientes; para usar la
cuenta existente no uses la clave local de `npx supabase status`.

Desde `Proyecto/`, crea `.env` a partir de la plantilla si hace falta y edita
`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con la URL HTTPS y la clave
publicable/anon del proyecto remoto (también puedes copiar esos dos valores de
un `.env.local` existente):

```powershell
Set-Location Proyecto
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Después reconstruye la app para que use esos valores:

```powershell
docker compose up --build -d
```

Esto configura únicamente la compilación local del cliente; no despliega ni
cambia el proyecto remoto. No incluyas una clave `secret` o `service_role` en
`.env`, en variables `VITE_` ni en el repositorio.

Para detener solo la aplicación, ejecuta `docker compose down` sin `-v`; esto
no detiene los servicios iniciados por Supabase CLI. No uses
`npx supabase stop --no-backup`, porque elimina los volúmenes de datos.

## Conectar con Supabase para desarrollo con Vite

Para que el servidor Vite use el proyecto elegido, copia `.env.example` como
`.env.local`, asigna a `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` los valores
locales o remotos correspondientes, y reinicia el servidor si ya estaba en
marcha. No pongas contraseñas, PIN, tokens ni la clave `service_role` en el
código o en variables `VITE_`. No subas `.env.local` a GitHub.

## Comprobar la compilación

Desde la raíz del repositorio, instala las dependencias de forma reproducible
y ejecuta todas las validaciones:

```powershell
Set-Location Proyecto
npm ci
npm run lint
npm run types
npm test
npm run build
```

`npm run lint` ejecuta ESLint, `npm run types` conserva la comprobación
`tsc --noEmit` y `npm test` ejecuta las pruebas con Vitest. GitHub Actions
ejecuta estos mismos comandos al abrir/actualizar Pull Requests hacia `main` y
al hacer push a `main`.

Para previsualizar localmente la compilación:

```powershell
npm run preview
```

## Publicación de imagen en GHCR

El workflow de GitHub Actions publica
[`ghcr.io/josephsegura-prog/programa_para_galeano`](https://ghcr.io/josephsegura-prog/programa_para_galeano)
al hacer push a `main` o
al crear una etiqueta `v*` (por ejemplo, `v1.0.0`), y solo después de pasar
lint, tipos, pruebas y build. El job de publicación usa `GITHUB_TOKEN` con
permiso de escritura de paquetes; las ejecuciones de Pull Request validan el
código sin publicar imágenes.

## Despliegue en Render

La aplicación está disponible en
[camino-tactil.onrender.com](https://camino-tactil.onrender.com). El manifiesto
[`Proyecto/render.yaml`](../render.yaml) configura el servicio web Docker
`camino-tactil`, con el Dockerfile y el contexto de construcción en
`Proyecto/`, y despliegues automáticos por cada commit de `main`. El servicio
usa el plan gratuito de Render de forma predeterminada; puedes cambiarlo en el
panel si necesitas otro plan.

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
4. No configures `GEMINI_API_KEY` ni `APP_URL` en Render por esta
   infraestructura: aunque aparecen como ejemplos en `.env.example`, la
   aplicación actual no los lee.

Cuando Render solicite las variables `sync: false` durante la creación, puedes
dejarlas vacías si no vas a conectar Supabase y añadirlas después en
**Environment**.
