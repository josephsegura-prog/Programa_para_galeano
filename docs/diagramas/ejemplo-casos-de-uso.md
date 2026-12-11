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

- [RF-01](../requisitos/funcionales.md) y [RNF-02](../requisitos/no-funcionales.md) corresponden a la historia [#6](https://github.com/josephsegura-prog/Programa_para_galeano/issues/6).
- [RF-02](../requisitos/funcionales.md), [RNF-01](../requisitos/no-funcionales.md) y [RNF-03](../requisitos/no-funcionales.md) corresponden a la historia [#7](https://github.com/josephsegura-prog/Programa_para_galeano/issues/7).
- [RF-02](../requisitos/funcionales.md) y [RNF-04](../requisitos/no-funcionales.md) corresponden a las implementaciones técnicas [#9](https://github.com/josephsegura-prog/Programa_para_galeano/issues/9) y [#10](https://github.com/josephsegura-prog/Programa_para_galeano/issues/10).
- [RF-03](../requisitos/funcionales.md) y [RNF-05](../requisitos/no-funcionales.md) corresponden a la historia [#11](https://github.com/josephsegura-prog/Programa_para_galeano/issues/11).
- [RF-04](../requisitos/funcionales.md) y [RNF-07](../requisitos/no-funcionales.md) se relacionan con el acceso estudiantil de [#52](https://github.com/josephsegura-prog/Programa_para_galeano/issues/52) y su validación integral en [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51).
- [RF-05](../requisitos/funcionales.md) y [RNF-06](../requisitos/no-funcionales.md) se relacionan con los permisos de administración de aulas de [#53](https://github.com/josephsegura-prog/Programa_para_galeano/issues/53).
- [RF-06](../requisitos/funcionales.md), [RF-07](../requisitos/funcionales.md), [RNF-06](../requisitos/no-funcionales.md) y [RNF-09](../requisitos/no-funcionales.md) se relacionan con progreso y autorización en [#54](https://github.com/josephsegura-prog/Programa_para_galeano/issues/54) y [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51).
- [RF-09](../requisitos/funcionales.md) se relaciona con la documentación de modos local y autenticado de [#47](https://github.com/josephsegura-prog/Programa_para_galeano/issues/47).
