# Modelo entidad-relación

Tablas que crean las migraciones de `Proyecto/supabase/migrations/`. `auth.users` es la tabla de usuarios de Supabase Auth; las demás están en el esquema `public` y tienen RLS activado. Los nombres de tablas y columnas son los mismos del código SQL.

```mermaid
erDiagram
    auth_users {
        uuid id PK
        text email
        timestamptz email_confirmed_at
        jsonb raw_user_meta_data
    }
    profiles {
        uuid id PK, FK
        text role "docente, acompanante o estudiante"
        text display_name "puede ser nulo"
        timestamptz created_at
    }
    student_login_credentials {
        uuid user_id PK, FK
        text class_code_hash
        text pin_hash
        boolean enabled
        timestamptz created_at
    }
    student_login_rate_limits {
        text bucket_hash PK
        timestamptz window_started_at
        integer attempts
    }
    classrooms {
        uuid id PK
        uuid teacher_id FK
        text name
        text code_hash UK
        timestamptz created_at
    }
    classroom_students {
        uuid classroom_id PK, FK
        uuid student_id PK, FK, UK
        timestamptz created_at
    }
    student_guardians {
        uuid student_id PK, FK
        uuid guardian_id PK, FK
        timestamptz created_at
    }
    student_progress {
        uuid student_id PK, FK
        jsonb student_profile
        jsonb done
        jsonb checks
        jsonb activities
        jsonb attempts
        timestamptz updated_at
    }
    student_teacher_notes {
        uuid student_id PK, FK
        text note
        timestamptz updated_at
    }
    curriculum_units {
        uuid teacher_id PK, FK
        text unit_id PK
        jsonb unit_data
        timestamptz updated_at
    }
    curriculum_sequence {
        text unit_id PK
        integer position UK
    }

    auth_users ||--|| profiles : "1 a 1"
    profiles ||--o| student_login_credentials : "tiene credencial"
    profiles ||--o| student_progress : "registra avance"
    profiles ||--o| student_teacher_notes : "recibe nota"
    profiles ||--o{ classrooms : "docente dirige"
    classrooms ||--o{ classroom_students : "contiene"
    profiles ||--o| classroom_students : "inscrito en una aula"
    profiles ||--o{ student_guardians : "estudiante"
    profiles ||--o{ student_guardians : "acompanante"
    profiles ||--o{ curriculum_units : "docente personaliza"
    classrooms ||..o{ student_login_credentials : "mismo codigo (logica)"
    curriculum_sequence |o..o{ curriculum_units : "orden (logica)"
```

## Cosas que tener en cuenta

- Las líneas continuas son llaves foráneas reales; las punteadas son relaciones lógicas que no tienen `references` en SQL: el código de aula se compara por hash y el orden de las unidades se une por `unit_id`.
- `classroom_students.student_id` es único, así que cada estudiante pertenece a una sola aula.
- `student_guardians` no permite que un perfil sea su propio acompañante (`check (student_id <> guardian_id)`).
- El código de aula y el PIN se guardan como hash, nunca en texto plano (RNF-07).
