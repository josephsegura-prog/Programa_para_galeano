# Arquitectura y paquetes

Camino Táctil es una aplicación web de una sola página (SPA) hecha con React 19, TypeScript, Vite y Tailwind. En producción, `Proyecto/Dockerfile` compila la app con Node 22 y la sirve con Nginx en el puerto 10000. Si `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están configuradas, la app usa Supabase (Auth, PostgreSQL y Edge Functions); si no, trabaja en modo local con `localStorage` (RF-09).

```mermaid
flowchart TB
    B[Navegador: móvil o escritorio]

    subgraph RENDER[Render · servicio camino-tactil]
        NGX[Nginx alpine · puerto 10000<br/>sirve dist/ y redirige<br/>toda ruta a index.html]
    end

    subgraph SPA[Proyecto/src · React 19 + Vite + Tailwind]
        direction TB
        APP[main.tsx · App.tsx<br/>rutas por hash: landing, login,<br/>aula, unidad, docente,<br/>evaluacion, taller]

        subgraph CTX[context/ · estado de la app]
            direction LR
            AUTH[AuthContext.tsx<br/>sesión, perfil y rol]
            CAM[CaminoContext.tsx<br/>progreso, alumnos, currículo<br/>modo local o nube]
        end

        subgraph VIS[components/ · vistas]
            direction LR
            V1[LandingView · AuthGate · TopBar]
            V2[AulaView · UnidadView<br/>InteractivePlate · EvaluacionView]
            V3[DocenteView<br/>ClassroomManagement]
            V4[TallerView · Modals]
        end

        subgraph DAT[data/ y utils/]
            direction LR
            D1[braille.ts · preBraille.ts<br/>curriculum.ts]
            U1[tactileGeometry.ts<br/>distancia 2.5 mm y retícula 5 mm]
            U2[audio.ts · printTemplates.ts]
        end

        LIB[lib/supabase.ts<br/>cliente con clave publicable]
    end

    LS[(localStorage<br/>modo local y cambios<br/>pendientes del currículo)]

    subgraph SUPA[Supabase]
        direction TB
        SAUTH[Auth<br/>correo y contraseña]
        subgraph EF[Edge Functions · Deno]
            direction LR
            F1[student-login<br/>código de aula + PIN]
            F2[classroom-admin<br/>crear aula, rotar código,<br/>inscribir, vincular acompañante]
        end
        PG[(PostgreSQL con RLS<br/>profiles, classrooms, classroom_students,<br/>student_guardians, student_progress,<br/>student_teacher_notes, curriculum_units,<br/>student_login_credentials...)]
    end

    B -->|HTTPS| NGX
    NGX -->|index.html y JS| B
    B --> APP
    APP --> CTX
    APP --> VIS
    VIS --> CTX
    VIS --> DAT
    CTX --> LS
    CTX --> LIB
    VIS -->|ClassroomManagement| LIB
    LIB -->|signInWithPassword| SAUTH
    LIB -->|functions.invoke| EF
    LIB -->|consultas y RPC<br/>save_student_progress,<br/>get_curriculum_units| PG
    EF -->|service_role y RPC| PG
    EF --> SAUTH
```

## Cosas que tener en cuenta

- `lib/supabase.ts` solo crea el cliente si la URL es HTTPS (HTTP solo en `localhost`) y existe la clave publicable. En el navegador nunca va la clave `service_role`: esa solo la usan las Edge Functions.
- Sin sesión, `App.tsx` solo deja ver la portada (`LandingView`) y el inicio de sesión (`AuthGate`).
- `CaminoContext.tsx` guarda en `localStorage` cuando no hay usuario autenticado; con sesión trabaja en modo `nube` y guarda el progreso con el RPC `save_student_progress`.
- El Taller (`TallerView.tsx`) usa `tactileGeometry.ts` para la distancia mínima de 2.5 mm (RF-02) y la retícula de 5 mm (RF-03), y `printTemplates.ts` para exportar el SVG A4 (RF-01).
- Con sesión iniciada, `CaminoContext.tsx` sube a la tabla `curriculum_units` los cambios del currículo que quedaron pendientes y luego lo descarga con `get_curriculum_units`; sin sesión, el currículo se queda en el navegador. El texto actual de RF-08 dice que no se sincroniza: su corrección se sigue en un issue aparte (#89).
- Docker, GitHub Actions, GHCR y el despliegue en Render no están en este diagrama.
