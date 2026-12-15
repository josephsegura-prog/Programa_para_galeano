# Diagramas de clases

Estructura del código de `Proyecto/src/` y de las Edge Functions. Se divide en cuatro diagramas para que cada uno se lea bien en GitHub.

## 1. Modelo de dominio

Tipos de `Proyecto/src/types/camino.ts`. `GuiasPorRol` representa el objeto anónimo `guias` de `UnitDef`.

```mermaid
classDiagram
    direction LR

    class RolUsuario {
        <<enumeration>>
        acompanante
        docente
        estudiante
    }
    class ModuloId {
        <<enumeration>>
        m1
        m2
        m3
        m4
    }
    class LogroTipo {
        <<enumeration>>
        solo
        ayuda
        aun
    }
    class ActividadTipo {
        <<enumeration>>
        presencia
        tamanos
        camino
        laberinto
        buscar
        cuerpo
        direcciones
        referencia
        lineas
        formas
        ninguna
    }
    class ModoPersistencia {
        <<enumeration>>
        local
        nube
    }
    class TallerElementoTipo {
        <<enumeration>>
        dot-std
        dot-macro
        braille-cell
        scan-line
    }

    class ModuloDef {
        <<interface>>
        +ModuloId id
        +number num
        +string titulo
        +string desc
    }
    class UnitDef {
        <<interface>>
        +string id
        +ModuloId modulo
        +number etapa
        +string titulo
        +string duracion
        +string objetivo
        +string[] materiales
        +string[] pasos
        +string mano
        +string consejo
        +string competencia
        +string resultado
        +string criterio
        +ActividadConfig actividad
        +GuiasPorRol guias
        +number orden
        +boolean base
        +boolean custom
        +boolean editada
        +boolean oculta
    }
    class ActividadConfig {
        <<interface>>
        +ActividadTipo tipo
        +number n
    }
    class GuiaImprimible {
        <<interface>>
        +string titulo
        +string href
    }
    class GuiasPorRol {
        <<interface>>
        +GuiaImprimible[] docente
        +GuiaImprimible[] acompanante
        +GuiaImprimible[] estudiante
    }
    class StudentRecord {
        <<interface>>
        +string id
        +PerfilAcompanamiento perfil
        +Record~string, DoneRecord~ done
        +Record~string, boolean[]~ checks
        +Record~string, boolean~ actividades
        +Record~string, number~ intentos
        +string notaDocente
        +number actualizado
    }
    class PerfilAcompanamiento {
        <<interface>>
        +string nino
        +string acompanante
        +string relacion
    }
    class DoneRecord {
        <<interface>>
        +number t
        +solo|ayuda logro
    }
    class AjustesUsuario {
        <<interface>>
        +boolean voz
        +boolean grande
        +boolean contraste
        +number escala
    }
    class TallerElemento {
        <<interface>>
        +string id
        +TallerElementoTipo tipo
        +number xMm
        +number yMm
        +number x2Mm
        +number y2Mm
        +number[] dots
        +string etiqueta
    }
    class RutaApp {
        <<union>>
        landing
        login
        aula
        unidad(unitId)
        docente
        evaluacion(alumnoId)
        taller
    }

    ModuloDef "1" --> "*" UnitDef : agrupa
    ModuloDef --> ModuloId
    UnitDef --> ModuloId
    UnitDef *-- "1" ActividadConfig
    UnitDef *-- "0..1" GuiasPorRol
    GuiasPorRol *-- "*" GuiaImprimible
    ActividadConfig --> ActividadTipo
    StudentRecord *-- "1" PerfilAcompanamiento
    StudentRecord *-- "*" DoneRecord : done por unidad
    StudentRecord ..> UnitDef : unitId
    DoneRecord ..> LogroTipo
    TallerElemento --> TallerElementoTipo
```

## 2. Estado global y servicios

Contextos de `src/context/` y módulos de `src/data/`, `src/utils/` y `src/lib/`.

```mermaid
classDiagram
    direction TB

    class AuthProvider {
        <<context>>
        +boolean configured
        +string configurationError
        +boolean loading
        +Session session
        +AuthProfile profile
        +string profileError
        +string authError
        +signInWithEmail(email, password) Promise~void~
        +signInStudent(classCode, pin) Promise~void~
        +requestPasswordReset(email) Promise~boolean~
        +signOut() Promise~void~
        +clearAuthError() void
    }
    class AuthProfile {
        <<interface>>
        +string id
        +RolUsuario role
        +string displayName
    }
    class StudentLoginSession {
        <<interface>>
        +string access_token
        +string refresh_token
    }

    class CaminoProvider {
        <<context>>
        +RutaApp ruta
        +ModoPersistencia modo
        +RolUsuario rol
        +boolean puedeDocente
        +string uid
        +boolean soloLectura
        +boolean cargando
        +PerfilAcompanamiento perfil
        +Record~string, DoneRecord~ done
        +Record~string, boolean[]~ checks
        +Record~string, boolean~ actividades
        +Record~string, number~ intentos
        +string notaDocente
        +Record~string, PartialUnitDef~ contenido
        +boolean contenidoSincronizado
        +StudentRecord[] alumnos
        +string activoId
        +AjustesUsuario ajustes
        +string tabUnidad
        +string toastMsg
        +string vivoText
        +navegar(hash) void
        +setRol(rol) void
        +setPerfil(p) void
        +crearAlumno(perfil) void
        +seleccionarAlumno(id) void
        +eliminarAlumno(id) void
        +refrescarDatos() void
        +actualizarAjustes(patch) void
        +marcarPaso(unitId, idx, checked) void
        +completarActividadDigital(unitId) void
        +registrarCierreUnidad(unitId, logro) void
        +guardarContenido(id, obj) void
        +guardarNotaAlumnoCloud(alumnoId, nota) Promise~void~
        +reiniciarAvanceAlumno(alumnoId, perfil, notaPrev) Promise~void~
        +mostrarToast(msg) void
        +anunciarVivo(msg) void
    }
    class ProgresoGuardado {
        <<interface>>
        +PerfilAcompanamiento perfil
        +Record~string, DoneRecord~ done
        +Record~string, boolean[]~ checks
        +Record~string, boolean~ actividades
        +Record~string, number~ intentos
        +string notaDocente
    }
    class LS {
        <<module>>
        +get(key, fallback) T
        +set(key, value) void
    }

    class SupabaseClient {
        <<module lib/supabase>>
        +boolean isSupabaseConfigured
        +string supabaseConfigurationError
        +from(tabla)
        +rpc(funcion, params)
        +functions.invoke(nombre, body)
        +channel(nombre)
        +auth
    }

    class Curriculum {
        <<module data/curriculum>>
        +ModuloDef[] MODULOS
        +UnitDef[] BASE
        +Record~number, string~ ETAPAS
        +aplicar(base, override) UnitDef
        +unidadesDe(moduloId, contenido, todas) UnitDef[]
        +secuencia(contenido) UnitDef[]
        +unidad(id, contenido) UnitDef
        +abierta(u, rol, done, contenido) boolean
        +pendiente(done, contenido) UnitDef
        +anteriorDe(u, contenido) UnitDef
        +siguienteDe(u, contenido) UnitDef
        +numEnModulo(u, contenido) object
        +avanceMod(moduloId, done, contenido) object
    }
    class PreBraille {
        <<module data/preBraille>>
        +UnitDef[] PRE_BRAILLE_BASE
    }
    class Braille {
        <<module data/braille>>
        +BrailleCharDef[] BRAILLE_ALPHABET
        +BrailleCharDef[] BRAILLE_INDICATORS_AND_PUNCT
        +Record~string, number~ PERKINS_KEY_TO_DOT
        +dotsToUnicode(dots) string
        +unicodeToDots(ch) number[]
        +encodeTextToBrailleCells(texto) EncodedBrailleCell[]
        +encodeTextToBrailleUnicode(texto) string
        +decodeDotsToLabel(dots) string
    }
    class BrailleCharDef {
        <<interface>>
        +string char
        +number[] dots
        +string unicode
        +string category
        +string description
    }
    class EncodedBrailleCell {
        <<interface>>
        +string sourceChar
        +number[] dots
        +string unicode
    }
    class TactileGeometry {
        <<module utils/tactileGeometry>>
        +number MIN_WCAG_AAA_DISTANCE_MM
        +number SCAN_LINE_DOT_SPACING_MM
        +puntosLineaBarrido(elemento) Punto[]
        +distanciaEuclidianaMm(ax, ay, bx, by) number
        +extraerCentrosTactiles(elementos) CentroTactil[]
        +evaluarDistanciaEuclidianaTactil(elementos, minMm) ResultadoValidacionTactil
        +obtenerTooltipWcagPoint(key, resultado, minMm) TooltipWcagInfo
    }
    class CentroTactil {
        <<interface>>
        +string key
        +string elementId
        +number x
        +number y
        +number r
        +string label
    }
    class ParEnConflicto {
        <<interface>>
        +string id
        +CentroTactil a
        +CentroTactil b
        +number distMm
    }
    class ResultadoValidacionTactil {
        <<interface>>
        +CentroTactil[] centros
        +number minGapMm
        +boolean cumpleNorma
        +ParEnConflicto[] paresEnConflicto
        +Set~string~ puntosEnConflicto
        +Set~string~ elementosEnConflicto
        +Record~string, number~ distanciaMinimaPorPunto
    }
    class TooltipWcagInfo {
        <<interface>>
        +boolean cumple
        +string titulo
        +string detalle
        +number distanciaMm
    }
    class PrintTemplates {
        <<module utils/printTemplates>>
        +setCloudDownloads(dl) void
        +laminas(unidad, escala) LaminaGenerada[]
        +descargarSVG(...) void
        +descargarCartilla(...) void
        +fecha(ts) string
        +slug(s) string
        +esc(s) string
    }
    class LaminaGenerada {
        <<interface>>
        +string titulo
        +string svg
    }
    class Audio {
        <<module utils/audio>>
        +SON sonidos
        +setCloudTTS(tts) void
        +tono(...) void
        +callar() void
        +vozDisponible() boolean
    }

    AuthProvider *-- "0..1" AuthProfile
    AuthProvider ..> StudentLoginSession : recibe de student-login
    AuthProvider ..> SupabaseClient : usa
    CaminoProvider ..> AuthProvider : authUserId, authRole
    CaminoProvider o-- "*" StudentRecord : alumnos
    CaminoProvider o-- "1" AjustesUsuario
    CaminoProvider ..> ProgresoGuardado
    CaminoProvider ..> LS : modo local
    CaminoProvider ..> SupabaseClient : modo nube
    CaminoProvider ..> Curriculum
    Curriculum ..> PreBraille : BASE
    Curriculum ..> UnitDef
    Braille ..> BrailleCharDef
    Braille ..> EncodedBrailleCell
    TactileGeometry ..> TallerElemento
    TactileGeometry ..> ResultadoValidacionTactil
    ResultadoValidacionTactil *-- "*" CentroTactil
    ResultadoValidacionTactil *-- "*" ParEnConflicto
    ParEnConflicto --> "2" CentroTactil
    TactileGeometry ..> TooltipWcagInfo
    PrintTemplates ..> LaminaGenerada
    PrintTemplates ..> UnitDef
```

## 3. Componentes de la interfaz

Componentes de `src/components/` y las rutas que muestra `AppShell`.

```mermaid
classDiagram
    direction TB

    class App {
        <<component>>
    }
    class AppShell {
        <<component>>
        +render() vista segun ruta
    }
    class AuthGate {
        <<component>>
        login docente/acompanante por correo
        login estudiante por codigo + PIN
    }
    class TopBar {
        <<component>>
    }
    class LandingView {
        <<component>>
    }
    class AulaView {
        <<component>>
        mapa de modulos y unidades
    }
    class UnidadView {
        <<component>>
        +string unitId
    }
    class DocenteView {
        <<component>>
        panel del docente
    }
    class EvaluacionView {
        <<component>>
        +string alumnoId
    }
    class TallerView {
        <<component>>
        +TallerElemento[] elementos
    }
    class ClassroomManagement {
        <<component>>
        +Classroom[] aulas
        +GuardianLink[] acompanantes
        +runAdminAction(body) ClassroomAdminResponse
    }
    class InteractivePlate {
        <<component>>
        +UnitDef unit
    }
    class AjustesModal {
        <<component>>
    }
    class PerfilModal {
        <<component>>
    }
    class ConfirmarModal {
        <<component>>
    }
    class AlumnoDetalleModal {
        <<component>>
    }
    class UnidadEditarModal {
        <<component>>
    }
    class Classroom {
        <<interface>>
        +string id
        +string name
    }
    class GuardianLink {
        <<interface>>
        +string id
        +string name
    }
    class ClassroomAdminResponse {
        <<interface>>
        +Classroom classroom
        +string code
        +Student student
        +GuardianLink guardian
    }

    App *-- AuthProvider
    App *-- CaminoProvider
    App *-- AppShell
    AppShell *-- TopBar
    AppShell *-- AjustesModal
    AppShell *-- PerfilModal
    AppShell --> AuthGate : ruta login
    AppShell --> LandingView : ruta landing
    AppShell --> AulaView : ruta aula
    AppShell --> UnidadView : ruta unidad
    AppShell --> DocenteView : ruta docente
    AppShell --> EvaluacionView : ruta evaluacion
    AppShell --> TallerView : ruta taller
    AulaView *-- UnidadEditarModal
    UnidadView *-- UnidadEditarModal
    UnidadView *-- InteractivePlate
    DocenteView *-- ClassroomManagement
    DocenteView *-- AlumnoDetalleModal
    DocenteView *-- ConfirmarModal
    ClassroomManagement ..> ClassroomAdminResponse
    ClassroomAdminResponse --> Classroom
    ClassroomAdminResponse --> GuardianLink

    class AuthProvider {
        <<context>>
    }
    class CaminoProvider {
        <<context>>
    }
    AuthGate ..> AuthProvider : useAuth()
    AulaView ..> CaminoProvider : useCamino()
    UnidadView ..> CaminoProvider : useCamino()
    DocenteView ..> CaminoProvider : useCamino()
    EvaluacionView ..> CaminoProvider : useCamino()
    TallerView ..> CaminoProvider : useCamino()
```

## 4. Backend (Edge Functions)

Edge Functions de `Proyecto/supabase/functions/` y las tablas que usan. Los nombres de tablas son los de `er.md`.

```mermaid
classDiagram
    direction LR

    class ClassroomAdminFunction {
        <<edge function classroom-admin>>
        +create_classroom(name)
        +rotate_class_code(classroomId)
        +enroll_student(classroomId, name, pin)
        +link_guardian(classroomId, studentId, email)
        +unlink_guardian(classroomId, studentId, guardianId)
        -makeClassCode() string
        -isUuid(v) boolean
        -isEmail(v) boolean
    }
    class StudentLoginFunction {
        <<edge function student-login>>
        +login(classCode, pin) StudentLoginSession
        -corsHeaders(origin)
    }
    class ClassroomManagement {
        <<component>>
    }
    class AuthProvider {
        <<context>>
    }
    class CaminoProvider {
        <<context>>
    }

    class profiles {
        <<table>>
    }
    class classrooms {
        <<table>>
    }
    class classroom_students {
        <<table>>
    }
    class student_guardians {
        <<table>>
    }
    class student_login_credentials {
        <<table>>
    }
    class student_login_rate_limits {
        <<table>>
    }
    class student_progress {
        <<table>>
    }
    class student_teacher_notes {
        <<table>>
    }
    class curriculum_units {
        <<table>>
    }

    ClassroomManagement ..> ClassroomAdminFunction : functions.invoke
    AuthProvider ..> StudentLoginFunction : functions.invoke
    ClassroomAdminFunction ..> classrooms : insert / rpc rotate_classroom_code
    ClassroomAdminFunction ..> profiles : auth.admin.createUser + update role
    ClassroomAdminFunction ..> classroom_students : insert
    ClassroomAdminFunction ..> student_login_credentials : rpc create_student_login_credential
    ClassroomAdminFunction ..> student_guardians : insert / delete
    StudentLoginFunction ..> student_login_credentials : rpc verify_student_login
    StudentLoginFunction ..> student_login_rate_limits : rpc verify_student_login
    CaminoProvider ..> student_progress : rpc save_student_progress
    CaminoProvider ..> student_teacher_notes : rpc save_student_progress
    CaminoProvider ..> curriculum_units : upsert / rpc get_curriculum_units / realtime
```
