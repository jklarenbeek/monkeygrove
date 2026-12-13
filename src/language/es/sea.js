import { pick, write } from '../items.js';
import { build } from './standards.js';

export const sea = {
  title: 'El mar en el desván',
  hook: 'Por una gotera cae un banco de peces que llega tarde a natación.',
  gates: ['El ferri de Dot o la torre del reloj', 'El bosque o tu canción de la isla'],
  pages: [
    {
      text: 'Dot recoge la primera gota en una taza. La segunda gota es un arenque. La tercera, un banco de peces con gorros de baño. «¡Llegamos tarde a natación!». Arriba, en el desván, una ballena se ha puesto el puerto de sombrero.',
      tasks: [
        pick('read', '¿Qué recoge primero Dot?', 'Una gota', 'Un arenque', 'Un gorro', 'Busca la palabra primera.', 'La primera gota cae en la taza.'),
        pick('meaning', '¿Qué significa «banco» en esta historia?', 'Grupo de peces', 'Asiento largo', 'Lugar donde guardar dinero', 'Mira lo que cae del techo.', 'Banco puede nombrar un conjunto de peces.'),
        pick('edit', '¿Qué título conserva el juego con el agua y la escuela?', 'Los peces que faltaron a natación', 'El precio del té', 'El puerto de madera', 'Recuerda la excusa de los peces.', 'La clase de natación resulta absurda para unos peces.'),
      ],
      reveal: 'Una barca se desliza por la barandilla. En el gorro de la ballena hay tres letras bordadas en hilo de espuma.',
    },
    {
      text: 'Las letras dicen ZUM. Cada vez que Zum respira, algo más sube al desván. Primero el faro. Luego el alcalde en pijama. Dot pesca una nota empapada. «Si suena la alarma, salvad la isla». Debajo de la cama suena una campana.',
      tasks: [
        write('spell', 'La campana suena dos … . Escribe el plural de «vez».', 'veces', 'Recuerda qué letra va ante la e.', 'Vez cambia la z por c antes de añadir -es.'),
        write('spell', 'Corrige «alcaldia» en la carta del alcalde.', 'alcaldía', 'La i tónica va separada de la a.', 'El hiato í-a exige tilde en la i.'),
        write('spell', 'Elige aun o aún. La alarma … suena. Significa todavía.', 'aún', 'Prueba a sustituirlo por todavía.', 'Aún lleva tilde cuando equivale a todavía.'),
      ],
      reveal: 'Un farero navega en un tapón de corcho. Usa una cucharilla como remo.',
    },
    {
      text: 'El farero señala la campana. «Zum creyó que nos hundíamos. Para salvar la isla sopló todo el mar escaleras arriba». Una cuerda deshilachada baja hasta una bota. Cada vez que Zum tiene hipo, la bota da un brinco.',
      tasks: [
        write('verb', 'Hoy las botas … solas. Usa saltar en presente.', 'saltan', 'Hay varias botas.', 'Saltan concuerda con el sujeto plural.'),
        write('verb', 'Antes Zum … en el puerto. Usa dormir en imperfecto.', 'dormía', 'Es una costumbre pasada.', 'Dormía lleva tilde en la i.'),
        write('verb', 'Si pudiera, yo … el mar. Usa bajar en condicional.', 'bajaría', 'Añade la terminación al infinitivo.', 'Bajaría nombra una acción posible.'),
      ],
      reveal: 'Por un agujero de la suela asoma una diminuta pinza azul.',
    },
    {
      text: 'Diario de Dot · «La alarma sonó con marea baja». Cartel del farero · «Tocar solo con marea alta». En la bota, la cangrejita tira de la cuerda porque tiene una pinza atrapada en el nudo.',
      tasks: [
        pick('source', 'Según Dot, ¿cómo estaba la marea?', 'Baja', 'Alta', 'Congelada', 'Lee el diario.', 'Dot anotó marea baja.'),
        pick('source', '¿Por qué no correspondía tocar la campana?', 'La marea estaba baja', 'Era de noche', 'Faltaba la cuerda', 'Compara diario y cartel.', 'El cartel exige marea alta y Dot anotó marea baja.'),
        pick('read', '¿Qué explica la alarma sin suponer que la cangrejita quería asustar a nadie?', 'Intentaba liberar su pinza', 'Quería clases de natación', 'Quería robar la campana', 'Busca la causa del tirón.', 'El nudo permite explicar el accidente sin inventar una intención.'),
      ],
      reveal: 'Deshaces el nudo. La campana calla. Zum ha olvidado cómo bajar las escaleras. Nadie le había avisado de que una ballena no tiene pies.',
    },
    {
      text: 'Entre dos olas se abre una burbuja. Dentro hay una puerta con buzón. Al otro lado suena el octavo tictac. La corriente ha revuelto las instrucciones para volver.',
      tasks: [
        build(['Una ola', 'baja', 'la escalera.'], 'Empieza por la ola.', 'Baja expresa el movimiento.'),
        build(['Al sonar la campana,', 'la ballena', 'subió al desván.'], 'Empieza por el sonido.', 'La acción va después de la coma.'),
        build(['Aunque no tenga pies,', 'Zum', 'sabrá bajar.'], 'Empieza con el obstáculo.', 'Aunque presenta una dificultad que no impide bajar.'),
      ],
      reveal: 'Tras la puerta hay una cama de espuma. Dos huellas de botas con dedos de raíz avanzan hacia un reloj.',
    },
  ],
  endings: [
    { label: 'Silbar por la barandilla', text: 'Zum sigue el silbido. El mar baja peldaño a peldaño. Los arenques reciben un diploma y Dot una escalera empapada.', gift: 'Zum silba por un tubo de latón.' },
    { label: 'Hacer escalones de luz', text: 'Cada reflejo se vuelve un escalón. Zum se desliza de barriga. Dot atrapa la luna en la taza y la devuelve al cielo.', gift: 'Zum trae una gota luminosa en una taza.' },
    { label: 'Doblar el mar en una canción', text: 'Al llegar al estribillo, el mar cabe en una lágrima. Zum estornuda y llena el puerto de golpe. Y las zapatillas del alcalde.', gift: 'Zum estornuda una ola al ritmo de tu canción.' },
  ],
  tell: 'Escribe al farero. Explica por qué sonó la alarma, cita las dos notas y propón cómo evitar otro remojón.',
};
