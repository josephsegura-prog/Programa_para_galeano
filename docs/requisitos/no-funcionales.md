# Requisitos no funcionales

| Código | Categoría | Descripción | Prioridad |
|--------|-----------|-------------|-----------|
| RNF-01 | Accesibilidad táctil | La separación mínima entre puntos de una lámina debe ser al menos 2.5 mm; un valor menor a este umbral debe producir una advertencia visible y accesible. | Alta |
| RNF-02 | Interoperabilidad | El archivo exportado debe ser SVG válido y estándar, conservar la orientación A4 y abrirse en aplicaciones vectoriales sin depender de la aplicación del Taller. | Media |
| RNF-03 | Usabilidad | Las advertencias de distancia deben aparecer al colocar o mover puntos y desaparecer cuando todos los pares vuelvan a cumplir el umbral mínimo. | Alta |
| RNF-04 | Precisión geométrica | Los cálculos físicos deben usar la conversión exacta de las coordenadas del lienzo a milímetros y deben contemplar los límites de 2.49, 2.50 y 2.51 mm. | Alta |
| RNF-05 | Precisión de cuadrícula | Cuando la retícula de 5 mm esté activa, las posiciones ajustadas deben corresponder a intersecciones exactas y la distancia entre puntos consecutivos debe ser un múltiplo de 5 mm. | Media |
| RNF-06 | Seguridad y privacidad | El servidor debe autorizar cada lectura y escritura según el rol y la relación con el aula: el estudiante accede solo a sus datos, el acompañante a estudiantes vinculados y el docente a estudiantes de sus aulas. Las notas docentes solo deben estar disponibles para docentes autorizados. | Alta |
| RNF-07 | Protección de credenciales | Los PIN y códigos de aula no deben almacenarse en texto plano. El acceso estudiantil no debe revelar la cuenta interna del estudiante y los intentos fallidos deben limitarse por dirección IP. Los secretos de servicio deben permanecer exclusivamente en el servidor. | Alta |
| RNF-08 | Accesibilidad web | Los controles deben tener nombres y estados accesibles, poder operarse mediante teclado y exponer a tecnologías de asistencia los mensajes de estado y error; la información no debe comunicarse únicamente mediante color. | Media |
| RNF-09 | Persistencia y sincronización | En modo conectado, el progreso guardado debe poder recuperarse al volver a iniciar sesión desde otro dispositivo y los fallos de guardado deben informarse. En modo local, los datos se conservan solo en el navegador y la interfaz debe comunicar esa limitación. | Alta |

Los RNF-06 a RNF-09 amplían los atributos de calidad de los flujos de
autenticación, aulas y progreso. La integración y sincronización entre
dispositivos deben verificarse con los escenarios pendientes de
[#51](https://github.com/josephsegura-prog/Programa_para_galeano/issues/51);
la presencia de controles ARIA en el código no sustituye una prueba de
accesibilidad con teclado y tecnologías de asistencia.
