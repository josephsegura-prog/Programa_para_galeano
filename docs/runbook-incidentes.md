# Runbook de caída y recuperación

## 1. Confirmar el incidente

1. Verifica la disponibilidad de Camino Táctil en Render y consulta el estado,
   eventos y logs del servicio `camino-tactil`.
2. Revisa el último despliegue y los checks de GitHub Actions del commit
   asociado. Comprueba también la salud del proyecto Supabase configurado en
   Render; no compartas claves ni datos personales en issues o logs.
3. Registra hora de inicio, alcance observable, último cambio y acciones
   realizadas en el registro o canal de incidentes aprobado por el equipo.

## 2. Recuperar la aplicación

1. Si la causa es un despliegue reciente, usa el panel de Render para volver al
   último despliegue conocido como bueno o inicia un nuevo despliegue de ese
   commit. No reescribas `main` ni uses force-push como mecanismo de rollback.
2. Si el servicio no recupera, detén nuevos despliegues automáticos desde el
   panel de Render mientras se investiga y valida el arreglo en un PR.
3. Si la causa está en Supabase, revisa su estado y los logs en el panel del
   proyecto. No restaures, borres ni edites datos de producción sin aprobación
   explícita y un respaldo verificado. Una reversión de la aplicación no
   revierte migraciones de base de datos.

## 3. Verificar y cerrar

1. Comprueba que la URL pública responda y que los flujos principales funcionen
   con una cuenta autorizada; confirma que los checks requeridos pasan.
2. Anota el momento de recuperación, duración, impacto conocido, causa raíz y
   acciones preventivas. Añade enlaces a la ejecución y al despliegue, no
   secretos ni datos personales.
3. Si se configuró el workflow **DORA metrics**, ejecuta una medición manual
   después de registrar el despliegue. Sus datos dependen de que GitHub tenga
   deployments/statuses de producción.

## Configuración pendiente (manual)

- **Protección de `main`:** en GitHub abre **Settings → Branches** y edita la
  regla de protección o ruleset aplicable a `main`; desmarca **Allow force
  pushes** y guarda. Confirma también que no haya otra regla que vuelva a
  permitirlos. Este cambio se hace en la interfaz, no mediante scripts ni API.
- **Staging:** antes de habilitarlo, el equipo debe elegir proveedor/cuenta,
  URL, proyecto Supabase separado, responsables y política de acceso. No uses
  credenciales ni datos de producción para poblar staging.
- **Sentry:** requiere que el equipo indique organización, proyecto, entorno,
  responsables y DSN/credencial de ingestión, y apruebe los datos que pueden
  enviarse. No se configura hasta recibir esa decisión y credenciales por un
  canal seguro.
- **Alertas externas:** requiere proveedor/cuenta, canales y destinatarios,
  responsables de guardia, umbrales, horario y ruta de escalamiento. No se
  crean integraciones ni se envían alertas antes de acordarlo.

## Métricas DORA

En GitHub abre **Actions → DORA metrics → Run workflow** y elige una ventana
entre 7 y 365 días. El workflow genera un artefacto `dora-report` con métricas
basadas en deployments del entorno `production`, usando el `GITHUB_TOKEN`
efímero con permiso de lectura; no requiere guardar tokens en el repositorio.
El informe muestra N/D si faltan eventos. La frecuencia y lead time requieren
despliegues registrados en GitHub; la tasa de fallo usa estados fallidos/error
como proxy y el tiempo de recuperación es el intervalo hasta el siguiente
despliegue exitoso, no un MTTR enlazado a incidentes. Render puede no crear
esos registros. Un job de Actions que efectivamente despliegue producción debe
declarar el entorno `production` para producir esos eventos; no se añadió un
job de despliegue porque Render despliega externamente. No se deben interpretar
los N/D ni los proxies como métricas reales de producción.
