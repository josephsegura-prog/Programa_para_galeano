import { GuiaImprimible, UnitDef } from '../types/camino';

const guiaBase = '/guias/pre-braille';

function guias(
  ejercicio: string
): NonNullable<UnitDef['guias']> {
  const [modulo] = ejercicio.split('.');
  const carpeta = `${guiaBase}/{{ROL}}/modulo-${modulo}/ejercicio-${ejercicio}`;
  const nombre = `Ejercicio ${ejercicio}`;
  const documento = (
    rol: 'docente' | 'acompanante' | 'estudiante',
    archivo: string,
    titulo: string
  ): GuiaImprimible => ({
    titulo,
    href: carpeta.replace('{{ROL}}', rol) + '/' + archivo,
  });

  return {
    docente: [
      documento(
        'docente',
        `${nombre} - 1 Braille nino.docx`,
        'Hoja braille del estudiante'
      ),
      documento(
        'docente',
        `${nombre} - 2 Texto acompanante.docx`,
        'Texto del acompañante'
      ),
      documento(
        'docente',
        `${nombre} - 3 Docente.docx`,
        'Hoja del docente'
      ),
    ],
    acompanante: [
      documento(
        'acompanante',
        `${nombre} - 1 Braille nino.docx`,
        'Hoja braille del estudiante'
      ),
      documento(
        'acompanante',
        `${nombre} - 2 Texto acompanante.docx`,
        'Texto del acompañante'
      ),
      documento(
        'acompanante',
        `${nombre} - Guia del ejercicio.docx`,
        'Guía completa del ejercicio'
      ),
    ],
    estudiante: [
      documento(
        'estudiante',
        `${nombre} - 1 Braille nino.docx`,
        'Guía braille para imprimir'
      ),
    ],
  };
}

function ejercicio(
  ejercicioId: string,
  titulo: string,
  objetivo: string,
  materiales: string[],
  pasos: string[],
  mano: string,
  consejo: string,
  competencia: string,
  resultado: string,
  criterio: string
): UnitDef {
  const [modulo, numero] = ejercicioId.split('.');
  return {
    id: `m${modulo}u${numero}`,
    modulo: `m${modulo}` as UnitDef['modulo'],
    etapa: Number(modulo),
    titulo,
    duracion: '5 a 10 minutos',
    objetivo,
    materiales,
    pasos,
    mano,
    consejo,
    competencia,
    resultado,
    criterio,
    actividad: { tipo: 'ninguna' },
    guias: guias(ejercicioId),
  };
}

export const PRE_BRAILLE_BASE: UnitDef[] = [
  ejercicio(
    '1.1',
    'Encuentro los puntitos',
    'Explorar la hoja con las manos y sentir puntos en relieve.',
    ['Hoja braille del ejercicio 1.1', 'Una hoja limpia y un lugar tranquilo'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: encuentre los 3 puntitos de arriba y tóquelos uno por uno con la yema del índice.',
      'Pregunte: “¿Cuántos hay?”.',
      'Actividad B: baje un poco y encuentre la fila más larga; tóquela punto por punto.',
      'Pregunte: “¿Esta fila es más corta o más larga?”.',
    ],
    'Lleve sus manos al centro y deje que explore con las yemas del índice.',
    'Si no los encuentra, lleve su dedo hasta los puntos y celebre el logro. Si aprieta fuerte, recuérdele tocar suave.',
    'Localiza puntos en relieve mediante exploración táctil.',
    'El estudiante encuentra los puntos de las actividades A y B.',
    'Observe si explora con ambas manos, usa la yema del índice y no aplasta los puntos.'
  ),
  ejercicio(
    '1.2',
    'Uno, dos y tres puntos',
    'Sentir que un signo puede tener 1, 2 o 3 puntos y contarlos.',
    ['Hoja braille del ejercicio 1.2', 'Objetos reales para contar'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: toque cada signo de arriba hacia abajo y cuente 1, 2 y 3 puntos.',
      'Actividad B: cuente los signos de la fila inferior y diga cuál tiene más puntos.',
      'Compare el resultado con objetos reales si lo necesita.',
    ],
    'Acompañe el movimiento de arriba hacia abajo y recuerde que cada signo es una unidad separada.',
    'Si cuenta de más, baje el dedo despacio punto por punto. Si mezcla signos, recuérdele el espacio entre ellos.',
    'Cuenta y compara signos de 1, 2 y 3 puntos por medio del tacto.',
    'El estudiante cuenta correctamente los puntos de cada signo y reconoce el signo con más puntos.',
    'Observe si identifica los espacios y cuenta con precisión en las actividades A y B.'
  ),
  ejercicio(
    '1.3',
    'De pocos a muchos puntos',
    'Reconocer signos de 1 a 6 puntos y conocer la cajita llena.',
    ['Hoja braille del ejercicio 1.3', 'Una hoja limpia y un lugar tranquilo'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: recorra la fila de izquierda a derecha y sienta cómo crecen los signos.',
      'En el último signo, cuenten juntos los 6 puntos de la cajita llena.',
      'Actividad B: toque los tres signos y encuentre la cajita llena.',
      'Pregunte: “¿Dónde está la más grande?”.',
    ],
    'Guíe el recorrido de izquierda a derecha sin saltar signos.',
    'Si no nota la diferencia, compare solo el primer y el último signo.',
    'Ordena signos de menor a mayor cantidad de puntos y reconoce la celda completa.',
    'El estudiante reconoce la cajita llena en las actividades A y B.',
    'Observe si recorre de izquierda a derecha y diferencia los signos por cantidad de puntos.'
  ),
  ejercicio(
    '2.1',
    'Junto y separado',
    'Diferenciar por el tacto signos juntos y signos separados por espacios.',
    ['Hoja braille del ejercicio 2.1', 'Tapas o objetos para juntar y separar'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: toque las cajitas de arriba y diga si están juntas o separadas.',
      'Actividad B: toque las cajitas de abajo y cuente los huecos.',
      'Compare con objetos reales: juntos y separados.',
    ],
    'Ayude al niño a recorrer cada fila de forma lenta para sentir los huecos.',
    'Si no nota los huecos, vaya más despacio y practique primero con objetos.',
    'Diferencia signos juntos y signos separados por espacios.',
    'El estudiante usa las palabras “junto” y “separado” y cuenta los huecos.',
    'Observe si nota los espacios vacíos en las actividades A y B.'
  ),
  ejercicio(
    '2.2',
    'Al principio y al final',
    'Ubicar el principio y el final de una fila de signos en relieve.',
    ['Hoja braille del ejercicio 2.2', 'Un carrito de juguete'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: recorra la fila de arriba desde la izquierda y diga dónde está la cajita llena.',
      'Actividad B: recorra la fila de abajo desde la izquierda y diga dónde está la cajita llena.',
      'Use el carrito para representar el inicio y el final del camino.',
    ],
    'Comience siempre por el lado izquierdo y recorra la fila completa.',
    'Explique que el principio es donde se empieza y el final es donde termina el camino.',
    'Identifica el principio y el final de una fila de signos.',
    'El estudiante acierta en las dos actividades.',
    'Observe si empieza por la izquierda y distingue principio de final.'
  ),
  ejercicio(
    '2.3',
    'Arriba y abajo',
    'Diferenciar arriba y abajo en la hoja.',
    ['Hoja braille del ejercicio 2.3', 'Un pañuelo para cubrir los ojos'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: encuentre los dos signos de la primera torre y diga dónde está la cajita llena.',
      'Actividad B: haga lo mismo con la segunda torre.',
      'Relacione arriba con lejos de la barriga y abajo con cerca de la barriga.',
    ],
    'Deslice la mano desde la barriga hacia afuera para explicar arriba y abajo.',
    'Si se confunde, practique primero con las manos arriba y las rodillas abajo.',
    'Ubica elementos en relieve arriba y abajo.',
    'El estudiante identifica correctamente la posición de la cajita llena en las dos torres.',
    'Observe si diferencia la cajita llena del punto solo y usa correctamente arriba y abajo.'
  ),
  ejercicio(
    '3.1',
    'La línea acostada',
    'Seguir una línea recta de izquierda a derecha.',
    ['Hoja braille del ejercicio 3.1', 'Lana pegada sobre papel'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: ponga los dos índices al principio de la línea larga y camine hasta el final.',
      'Actividad B: baje a la línea corta y recórdala igual.',
      'Pregunte cuál camino fue más largo.',
    ],
    'Acompañe la mano al inicio y deje que el niño mantenga el contacto con la línea.',
    'Si se sale de la línea, lleve el dedo al último punto tocado. Si va al revés, recuerde empezar a la izquierda.',
    'Sigue una línea horizontal de izquierda a derecha sin perder el contacto.',
    'El estudiante recorre las líneas A y B completas y compara su longitud.',
    'Observe si ubica el inicio a la izquierda y mantiene los dedos sobre la línea.'
  ),
  ejercicio(
    '3.2',
    'La línea parada',
    'Seguir una línea de arriba hacia abajo y diferenciarla de la línea acostada.',
    ['Hoja braille del ejercicio 3.2', 'Un brazo para usar como modelo'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: encuentre la parte superior de la línea larga, baje hasta el final y suba.',
      'Actividad B: haga lo mismo con la línea corta.',
      'Pregunte cuál es más larga y si las líneas están acostadas o paradas.',
    ],
    'Guíe el recorrido vertical sin dejar que el dedo se desvíe.',
    'Si cree que la línea terminó, recuerde que entre renglones hay un espacio corto y siga bajando.',
    'Sigue una línea vertical y la diferencia de una horizontal.',
    'El estudiante recorre las líneas hacia abajo y hacia arriba.',
    'Observe si encuentra el extremo superior y nombra las líneas como “paradas”.'
  ),
  ejercicio(
    '3.3',
    'Bajo de renglón',
    'Terminar una línea, regresar al principio y bajar a la siguiente.',
    ['Hoja braille del ejercicio 3.3', 'Una hoja limpia y un lugar tranquilo'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: recorra la primera línea, regrese al principio y baje a la segunda.',
      'Actividad B: recorra las tres líneas inferiores contando “uno, dos, tres”.',
      'Asegúrese de que vuelva al inicio antes de bajar.',
    ],
    'Muéstrele el regreso al inicio las primeras veces y deje que lo repita.',
    'Si se salta una línea, cuente en voz alta. Si baja en diagonal, recuerde volver al principio.',
    'Realiza el cambio de renglón sin saltarse ninguna línea.',
    'El estudiante recorre las líneas en orden y cambia de renglón correctamente.',
    'Observe si completa 2 líneas en A y 3 líneas en B sin repetir ni saltar.'
  ),
  ejercicio(
    '4.1',
    'El cuadrado',
    'Reconocer un cuadrado por sus líneas rectas y cuatro esquinas.',
    ['Hoja braille del ejercicio 4.1', 'Una caja pequeña'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Antes, deje que toque una caja pequeña.',
      'Actividad A: encuentre una esquina del cuadrado grande y recorra los cuatro lados.',
      'Actividad B: haga lo mismo con el cuadrado pequeño.',
      'Pregunte cuál es más grande.',
    ],
    'Deténgase en cada esquina y pregunte hacia dónde sigue el camino.',
    'Si se va hacia el centro, llévelo de nuevo al borde.',
    'Reconoce el cuadrado identificando lados rectos y cuatro esquinas.',
    'El estudiante recorre ambos cuadrados y cuenta las esquinas.',
    'Observe si reconoce el cuadrado aunque cambie de tamaño.'
  ),
  ejercicio(
    '4.2',
    'El círculo',
    'Reconocer una figura redonda sin esquinas y diferenciarla del cuadrado.',
    ['Hoja braille del ejercicio 4.2', 'Un plato o una tapa'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Antes, deje que toque un plato o una tapa.',
      'Actividad A: encuentre la parte superior del círculo, deje un dedo como marca y déle la vuelta.',
      'Actividad B: toque la figura de al lado y recórrela.',
      'Pregunte cuál tiene esquinas y cuál es el círculo.',
    ],
    'Use un dedo como marca mientras el otro recorre el contorno.',
    'Explique que el borde tiene pequeños espacios, pero la línea da la vuelta redonda.',
    'Reconoce el círculo y lo diferencia del cuadrado.',
    'El estudiante recorre el círculo y explica que no tiene esquinas.',
    'Observe si distingue el círculo del cuadrado cuando están juntos.'
  ),
  ejercicio(
    '4.3',
    '¿Qué figura es?',
    'Reconocer y nombrar línea, cuadrado y círculo cuando están mezclados.',
    ['Hoja braille del ejercicio 4.3', 'Una hoja limpia y un lugar tranquilo'],
    [
      'Siente al niño con la hoja derecha y lleve sus manos al centro.',
      'Actividad A: toque las dos figuras de arriba y diga cuál es el cuadrado y cuál el círculo.',
      'Actividad B: toque las dos figuras de abajo y diga sus nombres.',
      'Pregunte cuál figura está primero.',
    ],
    'Ayude al niño a explorar cada grupo de forma organizada, sin dejar figuras sin tocar.',
    'Si confunde el cuadrado y el círculo, busque esquinas. Si se cansa, haga solo la actividad A.',
    'Identifica línea, cuadrado y círculo mezclados en la hoja.',
    'El estudiante nombra todas las figuras de las actividades A y B.',
    'Observe si usa las características de cada figura y explora todas las figuras.'
  ),
];
