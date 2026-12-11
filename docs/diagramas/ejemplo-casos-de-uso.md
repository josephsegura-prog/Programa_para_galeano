# Diagramas del proyecto (Mermaid)

## Caso de uso del Taller

Los docentes realizan dos acciones relacionadas dentro del Taller: exportar la lámina y validar la separación entre puntos.

```mermaid
flowchart TD
    Docente([Docente])
    Taller[Editor Taller]
    Lienzo[(Lienzo A4)]
    Exportar{RF-01: Descargar SVG}
    Validar{RF-02: Validar distancia}
    SVG[[Archivo SVG 210 x 297 mm]]
    Advertencia[[Advertencia de puntos menores a 2.5 mm]]

    Docente --> Taller
    Taller --> Lienzo
    Lienzo --> Exportar
    Exportar --> SVG
    Lienzo --> Validar
    Validar -->|Distancia menor a 2.5 mm| Advertencia
    Advertencia -->|Mover o separar puntos| Validar
    Validar -->|Todos cumplen RNF-01| Lienzo
    Lienzo --> Reticula{RF-03: Snap-to-grid}
    Reticula -->|Posición ajustada| Punto[(Punto o celdilla)]
    Reticula -->|Interacción terminada| Validar
    Punto --> Validar
```

## Caso de uso de acceso y aprendizaje

```mermaid
flowchart TD
    Docente([Docente])
    Acompanante([Acompañante])
    Estudiante([Estudiante])
    Config{"Supabase configurado"}
    Local[(Datos guardados en el navegador)]
    Correo[Iniciar sesión con correo y contraseña]
    Codigo[Ingresar código de aula y PIN]
    Rol{Rol autorizado}
    Gestion[Aula: inscribir estudiantes y vincular acompañantes]
    Progreso[Registrar y consultar progreso]
    Alcance{Estudiante autorizado}
    Secuencia{Unidad anterior completada}
    Contenido[Completar pasos y actividades]
    Nube[(Progreso sincronizado en Supabase)]

    Docente --> Config
    Acompanante --> Config
    Estudiante --> Config
    Config -->|No| Local
    Config -->|Sí: docente o acompañante| Correo
    Config -->|Sí: estudiante| Codigo
    Correo --> Rol
    Codigo --> Rol
    Rol -->|Docente| Gestion
    Rol -->|Docente, acompañante o estudiante| Alcance
    Alcance -->|Sí| Progreso
    Alcance -->|No| Denegado[[Acceso rechazado]]
    Progreso --> Secuencia
    Secuencia -->|Sí o rol docente| Contenido
    Secuencia -->|No| Bloqueo[[Unidad bloqueada]]
    Contenido --> Nube
    Contenido --> Local
```

## Trazabilidad

- [RF-01](../requisitos/funcionales.md) y [RNF-02](../requisitos/no-funcionales.md) corresponden a la historia [#34](https://github.com/josephsegura-prog/Programa_para_galeano/issues/34).
- [RF-02](../requisitos/funcionales.md), [RNF-01](../requisitos/no-funcionales.md) y [RNF-03](../requisitos/no-funcionales.md) corresponden a la historia [#38](https://github.com/josephsegura-prog/Programa_para_galeano/issues/38) y a las tareas técnicas [#39](https://github.com/josephsegura-prog/Programa_para_galeano/issues/39) y [#40](https://github.com/josephsegura-prog/Programa_para_galeano/issues/40).
- [RF-03](../requisitos/funcionales.md) y [RNF-05](../requisitos/no-funcionales.md) corresponden a la historia [#41](https://github.com/josephsegura-prog/Programa_para_galeano/issues/41).
- [RF-04](../requisitos/funcionales.md) y [RNF-07](../requisitos/no-funcionales.md) corresponden a las historias de acceso adulto [#76](https://github.com/josephsegura-prog/Programa_para_galeano/issues/76), estudiante [#75](https://github.com/josephsegura-prog/Programa_para_galeano/issues/75) y acompañante [#73](https://github.com/josephsegura-prog/Programa_para_galeano/issues/73).
- [RF-05](../requisitos/funcionales.md) y [RNF-06](../requisitos/no-funcionales.md) corresponden a la historia de gestión de aula [#71](https://github.com/josephsegura-prog/Programa_para_galeano/issues/71) y a la tarea técnica [#53](https://github.com/josephsegura-prog/Programa_para_galeano/issues/53).
- [RF-06](../requisitos/funcionales.md), [RF-07](../requisitos/funcionales.md), [RNF-06](../requisitos/no-funcionales.md) y [RNF-09](../requisitos/no-funcionales.md) corresponden a las historias de seguimiento docente [#70](https://github.com/josephsegura-prog/Programa_para_galeano/issues/70), estudiante [#75](https://github.com/josephsegura-prog/Programa_para_galeano/issues/75) y acompañante [#73](https://github.com/josephsegura-prog/Programa_para_galeano/issues/73), además de la tarea de sincronización [#54](https://github.com/josephsegura-prog/Programa_para_galeano/issues/54).
- [RF-08](../requisitos/funcionales.md) y [RNF-09](../requisitos/no-funcionales.md) corresponden a la historia de personalización de unidades [#74](https://github.com/josephsegura-prog/Programa_para_galeano/issues/74).
- [RF-09](../requisitos/funcionales.md) y [RNF-09](../requisitos/no-funcionales.md) corresponden a la historia de uso local [#72](https://github.com/josephsegura-prog/Programa_para_galeano/issues/72) y a la documentación de modos [#47](https://github.com/josephsegura-prog/Programa_para_galeano/issues/47).
- La validación integral de autenticación, permisos y sincronización sigue pendiente en [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51).
