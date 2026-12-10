

- Un docente ve los estudiantes de sus aulas y puede abrir cualquier unidad.
- Un acompañante solo ve estudiantes vinculados a su cuenta.
- Un estudiante solo ve su propio progreso. Acompañantes y estudiantes deben
  completar las unidades anteriores para desbloquear la siguiente.
- La base de datos rechaza que una cuenta no docente cierre una unidad antes de
  la anterior o cierre varias unidades nuevas en una sola operación.

Para la configuración inicial o una recuperación, las cuentas y vínculos se
pueden provisionar en Supabase SQL Editor. Usa UUID ficticios en estos ejemplos
y no pongas PIN ni claves de servicio en el código:

```sql
-- Crea el aula asociada a un perfil cuyo rol ya sea docente.
insert into public.classrooms (teacher_id, name, code_hash)
values (
  'UUID_DEL_DOCENTE',
  'Aula 1',
  encode(extensions.digest(upper(btrim('CODIGO-AULA')), 'sha256'), 'hex')
)
returning id;

-- Asocia perfiles que ya tengan rol estudiante con el aula creada.
insert into public.classroom_students (classroom_id, student_id)
values ('UUID_DEL_AULA', 'UUID_DEL_ESTUDIANTE');

-- Vincula una cuenta acompañante solamente con el estudiante a su cargo.
insert into public.student_guardians (student_id, guardian_id)
values ('UUID_DEL_ESTUDIANTE', 'UUID_DEL_ACOMPANANTE');

-- Ejecuta después de crear el aula y asociar al estudiante.
select public.create_student_login_credential(
  'UUID_DEL_ESTUDIANTE',
  encode(extensions.digest(upper(btrim('CODIGO-AULA')), 'sha256'), 'hex'),
  'PIN_DE_4_A_8_DIGITOS'
);
```

Al crear la credencial PIN del estudiante, usa el mismo código de aula que se
guardó en `classrooms.code_hash`. Aplica todas las migraciones con
`npx supabase db push --remote`. Si los roles y vínculos no están configurados,
la app informa que no hay estudiantes disponibles; no crea perfiles locales
para una sesión autenticada.

## Administración de aulas (tercera etapa)

El panel docente permite crear aulas, generar o rotar el código de acceso,
registrar estudiantes con PIN y vincular/desvincular acompañantes existentes
por correo. Al rotar el código, la base actualiza las credenciales de los
estudiantes del aula; comunica el código nuevo a las familias. El PIN se crea
con hash bcrypt y nunca se devuelve ni se almacena en claro.

Despliega la función administrativa, que valida el token y el rol docente antes
de usar la clave de servicio:

```powershell
npx supabase functions deploy classroom-admin --no-verify-jwt
```

La cuenta confirmada de acompañante debe existir primero en Supabase Auth; la
función no crea ni invita cuentas adultas. Las cuentas de estudiantes sí se
provisionan desde el panel docente y entran con el código del aula y el PIN.

El currículo personalizado y sus ediciones aún no se sincronizan entre
dispositivos. La secuencia de autorización del servidor cubre las diez unidades
base `m1u1`–`m1u10`; al ampliar el currículo, actualiza `curriculum_sequence`
en una migración antes de publicar esas unidades.
