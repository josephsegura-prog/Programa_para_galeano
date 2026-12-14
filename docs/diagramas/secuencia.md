# Diagramas de secuencia

Los flujos salen del código actual de `Proyecto/`. Cada uno indica los archivos que participan y los requisitos relacionados.

## Ingreso del estudiante con código de aula y PIN (RF-04): `AuthGate.tsx` → `student-login`

```mermaid
sequenceDiagram
    actor E as Estudiante
    participant G as AuthGate.tsx
    participant A as AuthContext.tsx
    participant F as Edge Function student-login
    participant DB as PostgreSQL (verify_student_login)
    participant SA as Supabase Auth

    E->>G: código de aula + PIN
    G->>A: signInStudent(classCode, pin)
    A->>F: functions.invoke('student-login?v=2', classCode, pin)
    alt origen no permitido
        F-->>A: 403 origin_not_allowed
        A-->>G: "No se pudo validar el acceso estudiantil..."
    else formato inválido (código 4-20, PIN 4-8 dígitos)
        F-->>A: 401 invalid_credentials
        A-->>G: "Código de aula o PIN incorrectos."
    else datos con formato correcto
        F->>F: SHA-256 del código y HMAC de la IP con el pepper
        F->>DB: rpc verify_student_login(hash del código, PIN, clave de límite)
        DB-->>F: id del estudiante (o vacío)
        alt PIN o código incorrectos, o 30 intentos fallidos en 15 minutos desde esa IP
            F-->>A: 401 invalid_credentials
            A-->>G: "Código de aula o PIN incorrectos."
        else credenciales válidas
            F->>SA: getUserById(id) y generateLink(magiclink)
            SA-->>F: token del enlace
            F->>SA: verifyOtp(token_hash)
            SA-->>F: sesión
            F-->>A: 200 access_token + refresh_token
            A->>SA: setSession(tokens)
            A->>DB: SELECT profiles (rol estudiante)
            A-->>E: entra a la app en modo nube con CaminoProvider
        end
    end
```

## Ingreso del docente o acompañante y recuperación de contraseña (RF-04): `AuthGate.tsx` → Supabase Auth

```mermaid
sequenceDiagram
    actor U as Docente o acompañante
    participant G as AuthGate.tsx
    participant A as AuthContext.tsx
    participant SA as Supabase Auth
    participant DB as PostgreSQL (profiles)

    alt iniciar sesión
        U->>G: correo + contraseña
        G->>A: signInWithEmail(email, password)
        A->>SA: signInWithPassword
        alt credenciales inválidas
            SA-->>A: error invalid_credentials
            A-->>G: "Correo o contraseña incorrectos."
        else sesión creada
            SA-->>A: onAuthStateChange(sesión)
            A->>DB: SELECT id, role, display_name FROM profiles WHERE id = usuario
            alt sin perfil o rol no válido
                A-->>G: "Tu cuenta todavía no tiene un rol asignado..." o "El rol de esta cuenta no es válido..."
            else perfil con rol docente o acompañante
                A-->>U: entra a la app en modo nube con CaminoProvider
            end
        end
    else olvidó la contraseña
        U->>G: correo
        G->>A: requestPasswordReset(email)
        A->>SA: resetPasswordForEmail(email, redirectTo = origen del sitio)
        alt error
            A-->>G: "No se pudo enviar el enlace de recuperación."
        else enviado
            SA-->>U: correo con enlace de recuperación
        end
    end
```

## Guardar el progreso del estudiante (RF-06, RF-07, RNF-09): `UnidadView.tsx` → `save_student_progress`

```mermaid
sequenceDiagram
    actor E as Estudiante, docente o acompañante
    participant V as UnidadView.tsx
    participant C as CaminoContext.tsx
    participant LS as localStorage
    participant DB as PostgreSQL (save_student_progress)

    E->>V: marca un paso o una actividad
    V->>C: marcarPaso(unitId, idx, checked)
    C->>C: persistirProgreso(checks)
    alt sin sesión (modo local)
        C->>LS: guarda alumnos y ct-progreso
        C-->>E: progreso guardado solo en este navegador
    else con sesión (modo nube)
        C->>C: espera 500 ms y agrupa los cambios
        C->>DB: rpc save_student_progress(student_id, profile, done, checks, activities, attempts, teacher_note)
        DB->>DB: verifica que el usuario sea el estudiante, su docente o un acompañante vinculado
        alt sin permiso sobre ese estudiante
            DB-->>C: error "Not authorized to update this student"
        else el estudiante intenta saltarse una unidad o cambiar una ya cerrada
            DB-->>C: error (orden de curriculum_sequence o cierre ya registrado)
        else datos válidos
            DB->>DB: INSERT o UPDATE en student_progress
            opt el que guarda es el docente
                DB->>DB: guarda la nota en student_teacher_notes
            end
            DB-->>C: ok
        end
        opt hubo error
            C->>C: activa el modo solo lectura
            C-->>E: "No se pudo guardar en Supabase. Revisa la conexión y los permisos del aula."
        end
    end
```

## Gestionar el aula (RF-05, RNF-06, RNF-07): `ClassroomManagement.tsx` → `classroom-admin`

```mermaid
sequenceDiagram
    actor D as Docente
    participant M as ClassroomManagement.tsx
    participant F as Edge Function classroom-admin
    participant SA as Supabase Auth
    participant DB as PostgreSQL

    D->>M: crear aula, rotar código, inscribir o vincular
    M->>F: functions.invoke('classroom-admin', action) con el token de la sesión
    F->>SA: getUser(token)
    F->>DB: SELECT role FROM profiles
    alt sin sesión o rol distinto de docente
        F-->>M: 401 unauthorized o 403 teacher_role_required
    else docente
        alt create_classroom
            F->>F: genera código CT-... y su SHA-256
            F->>DB: INSERT classrooms (teacher_id, name, code_hash)
            F-->>M: 201 aula + código (solo se guarda el hash)
        else rotate_class_code
            F->>DB: rpc rotate_classroom_code(nuevo hash)
            F-->>M: 200 código nuevo (el anterior deja de funcionar)
        else enroll_student (nombre + PIN de 4 a 8 dígitos)
            F->>SA: createUser con correo interno del estudiante
            F->>DB: UPDATE profiles SET role = estudiante
            F->>DB: INSERT classroom_students
            F->>DB: rpc create_student_login_credential(hash del código, PIN)
            alt falla algún paso
                F->>DB: borra la inscripción
                F->>SA: deleteUser (deshace la cuenta)
                F-->>M: 409 pin_already_used o 500 student_enrollment_failed
            else inscrito
                F-->>M: 201 estudiante
            end
        else link_guardian (correo del acompañante)
            F->>DB: rpc find_auth_user_by_email y SELECT profiles
            alt no existe o no es acompañante
                F-->>M: 404 guardian_not_found o 409 account_is_not_a_companion
            else acompañante válido
                F->>DB: UPSERT student_guardians
                F-->>M: 200 acompañante vinculado
            end
        end
    end
    M-->>D: muestra el resultado o el error
```

## Validar la distancia y ajustar a la retícula en el Taller (RF-02, RF-03, RNF-01, RNF-03, RNF-05): `TallerView.tsx` → `tactileGeometry.ts`

```mermaid
sequenceDiagram
    actor D as Docente
    participant T as TallerView.tsx
    participant G as tactileGeometry.ts

    D->>T: coloca o arrastra un punto en el lienzo A4
    T->>T: toMm() convierte la posición del puntero a milímetros
    alt imán activo
        T->>T: snapCoordMm() ajusta a la retícula de 5 mm
    else imán libre
        T->>T: redondea al milímetro
    end
    T->>T: setElementos(lista actualizada)
    T->>G: evaluarDistanciaEuclidianaTactil(elementos, 2.5 mm)
    G->>G: extraerCentrosTactiles() y distancia euclidiana entre cada par
    G-->>T: paresEnConflicto, cumpleNorma, distancia mínima por punto
    alt hay pares a menos de 2.5 mm
        T-->>D: líneas rojas entre los puntos en conflicto y tooltip con la distancia
    else todos cumplen
        T-->>D: sin advertencias
    end
    opt "Alinear a la retícula"
        D->>T: alinearTodoARejilla()
        T-->>D: "Elementos alineados a la retícula de 5 mm."
    end
```
