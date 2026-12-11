# Requisitos funcionales

| Código | Descripción | Prioridad | Historia relacionada |
|--------|-------------|-----------|----------------------|
| RF-01 | El Taller debe permitir descargar la composición actual del lienzo A4 como archivo SVG estandarizado, incluyendo el triángulo de orientación y todos los elementos visibles. | Media | [#6](https://github.com/josephsegura-prog/Programa_para_galeano/issues/6) |
| RF-02 | El editor debe identificar cada par de puntos cuya distancia física sea menor a 2.5 mm y mostrar una advertencia asociada a ambos puntos. | Alta | [#7](https://github.com/josephsegura-prog/Programa_para_galeano/issues/7), [#9](https://github.com/josephsegura-prog/Programa_para_galeano/issues/9), [#10](https://github.com/josephsegura-prog/Programa_para_galeano/issues/10) |
| RF-03 | El lienzo del Taller debe permitir ajustar automáticamente puntos y celdillas Braille a una retícula activa de 5 mm. | Media | [#11](https://github.com/josephsegura-prog/Programa_para_galeano/issues/11) |
| RF-04 | El sistema debe permitir que docentes y acompañantes inicien y cierren sesión con correo y contraseña, y soliciten recuperación de contraseña. El estudiante debe ingresar con el código de su aula y su PIN. | Alta | [#49](https://github.com/josephsegura-prog/Programa_para_galeano/issues/49), [#52](https://github.com/josephsegura-prog/Programa_para_galeano/issues/52), [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51) |
| RF-05 | El docente debe poder crear aulas, generar o rotar su código de acceso, inscribir estudiantes con un PIN de 4 a 8 dígitos y vincular o desvincular cuentas existentes de acompañantes. Al rotar el código, el anterior debe dejar de funcionar. | Alta | [#53](https://github.com/josephsegura-prog/Programa_para_galeano/issues/53), [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51) |
| RF-06 | El sistema debe permitir registrar y consultar por estudiante los pasos realizados, las actividades completadas, los intentos, los cierres de unidad y las notas docentes. | Alta | [#54](https://github.com/josephsegura-prog/Programa_para_galeano/issues/54), [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51) |
| RF-07 | El sistema debe permitir a docentes consultar todas las unidades y el progreso de estudiantes de sus aulas. Estudiantes y acompañantes deben acceder solo a estudiantes autorizados y avanzar en el orden curricular establecido. | Alta | [#54](https://github.com/josephsegura-prog/Programa_para_galeano/issues/54), [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51) |
| RF-08 | El docente debe poder crear unidades personalizadas, editar u ocultar unidades base, restaurar su contenido original y eliminar unidades personalizadas. Los cambios del currículo se guardan en el navegador y no se sincronizan entre dispositivos. | Media | Funcionalidad identificada en el código; sin historia de usuario vinculada. |
| RF-09 | Cuando Supabase no está configurado, el sistema debe permitir utilizar el modo local y conservar en el dispositivo el roster, el progreso y las ediciones del currículo. | Media | [#47](https://github.com/josephsegura-prog/Programa_para_galeano/issues/47) |

Los RF-04 a RF-09 formalizan flujos adicionales identificados en la
implementación. Las prioridades son propuestas para revisión del Product
Owner. La validación de extremo a extremo con un proyecto Supabase real sigue
pendiente en [#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51).

## Criterios de trazabilidad

- El lienzo exportable se representa en formato A4 de `210 x 297 mm`.
- Los elementos exportados por RF-01 deben usar las mismas coordenadas físicas que aplica RF-02 para validar distancias.
- Las historias técnicas #9 y #10 son implementaciones específicas de RF-02 y deben verificar las reglas de RNF-01 y RNF-03.
- La retícula de RF-03 se mide en coordenadas físicas y debe producir posiciones múltiples exactas de 5 mm.
- RF-04 y RF-05 se validan con cuentas y aulas configuradas en Supabase; el acceso por PIN debe probarse con credenciales válidas e inválidas.
- RF-06 y RF-07 deben probar persistencia, aislamiento entre estudiantes y rechazo de avances no autorizados, además del comportamiento visual de la aplicación.
- RF-08 y RF-09 deben indicar con claridad que el contenido y los datos del modo local se conservan en el navegador y no se comparten entre dispositivos.
- Cuando una historia cambie su comportamiento o diseño, deben actualizarse a la vez el requisito relacionado, la documentación y el diagrama de casos de uso.
