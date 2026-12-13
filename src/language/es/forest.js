import { pick, write } from '../items.js';
import { build } from './standards.js';

export const forest = {
  title: 'El bosque sin nombres',
  hook: 'A tu nombre le salen seis patas y se escapa del sobre.',
  gates: ['Una carta del pueblo o la ballena Zum', 'La torre del reloj o tu canción de la isla'],
  pages: [
    {
      text: 'Te hace cosquillas el pulgar. ¡Tu nombre acaba de saltar de un sobre! En los árboles zumban letras. El topo cartero ha olvidado cómo se llama. Lee la etiqueta de su abrigo. «Lavar a mano». Hace una reverencia. «Mucho gusto. Para los amigos, Lavar».',
      tasks: [
        write('spell', 'Tu nombre deja una marca en el sobre. Completa «ara…azo» con n o ñ y escribe la palabra entera.', 'arañazo', 'Piensa en el nombre de la letra con el trazo encima.', 'Arañazo viene de arañar y lleva ñ.'),
        pick('read', '¿Por qué resulta gracioso el nombre del cartero?', 'Ha confundido una instrucción con su nombre', 'Ha leído tu nombre', 'Se ha lavado las manos', 'Lee de nuevo la etiqueta.', 'Lavar a mano indica cómo cuidar el abrigo.'),
        pick('meaning', '¿Qué recurso da vida al nombre?', 'La personificación', 'La enumeración', 'La rima', '¿Puede correr normalmente un nombre?', 'Se atribuye una acción de un ser vivo a una palabra.'),
      ],
      reveal: 'Una eñe con ojos de oro se engancha a tu dedo. La tilde se curva como una ceja y señala el bosque.',
    },
    {
      text: 'Cada rama lleva un buzón. Por las ranuras asoman lenguas de papel. «Se comen los errores», dice Lavar. «Mi tío perdió aquí tres comas y todavía no ha parado a respirar». Una boca enorme tiene los dientes hechos de verbos.',
      tasks: [
        write('verb', 'Cada noche el árbol … un error. Usa comer en presente.', 'come', 'Es un solo árbol.', 'Come concuerda con el árbol.'),
        write('verb', 'Ayer el árbol … mi carta. Usa esconder en pretérito perfecto simple.', 'escondió', 'Es una acción terminada.', 'Escondió es la tercera persona del singular.'),
        write('verb', 'Ojalá el árbol no … mi firma. Usa morder en presente de subjuntivo.', 'muerda', 'Piensa en un deseo y en el cambio de la o.', 'Muerda expresa el deseo con el cambio de o a ue.'),
      ],
      reveal: 'El árbol bosteza. De sus raíces cuelgan tarros. Dentro de cada tarro tiembla un suspiro.',
    },
    {
      text: 'La eñe despliega alas. «Soy Tinta, polilla de tinta. Alguien ha encerrado aquí los nombres de los árboles». El tarro pequeño tiembla. Lavar pega la oreja al cristal. «Conozco ese ruido. Lo haces cuando intentas no llorar».',
      tasks: [
        pick('marks', '¿Qué falta en «□Quién llora?» al principio de la pregunta?', '¿', '¡', ',', 'Busca el signo que empareja con el final.', 'Las preguntas directas llevan dos signos.'),
        pick('class', '¿Qué clase de palabra es «pequeño» en «el tarro pequeño»?', 'Adjetivo', 'Pronombre', 'Verbo', 'Describe el tamaño.', 'Pequeño atribuye una cualidad al tarro.'),
        write('syntax', 'Copia el complemento directo de «Tinta despliega las alas».', 'las alas', 'Tinta las despliega.', '«Las alas» es el grupo que puede sustituirse por «las».'),
      ],
      reveal: 'Sale un arbolito con mocos. En cada raíz lleva una bota de cordones.',
    },
    {
      text: '«Soy Brote. Cuando digo un nombre, un árbol contesta. Si responden todos, quizá oiga a mamá». Desenrolla un mapa. Al dorso, en tinta verde, se lee «Solo el árbol que te vio nacer conoce tu apodo de semilla».',
      tasks: [
        pick('read', '¿A quién busca Brote?', 'A su madre', 'Al cartero', 'A una ballena', 'Fíjate en a quién quiere oír.', 'Espera reconocer la voz de su madre.'),
        pick('source', 'Según el mapa, ¿qué permitirá reconocer a su madre?', 'Un apodo de semilla', 'Unas botas limpias', 'El color de los tarros', 'Lee la nota verde.', 'El apodo es la clave que solo ella conoce.'),
        pick('edit', '¿Qué resumen respeta el motivo de Brote?', 'Guardó nombres para encontrar a su madre.', 'Guardó botas para el invierno.', 'Quiso quedarse con el bosque.', 'Distingue lo que hizo de lo que quería.', 'El resumen relaciona el robo y la búsqueda.'),
      ],
      reveal: '«¡Mi pequeño Botas Torcidas!», grita una voz bajo tierra. Brote echa raíces tan deprisa que revienta las dos botas. ¿Y los nombres robados?',
    },
    {
      text: 'Entre las raíces hay un sobre sin dirección. Suena un octavo tictac. Una cangrejita ha recortado su mensaje en tiras y se ha llevado hasta el punto de la i. ¡Ordena lo que queda!',
      tasks: [
        build(['Mi casa', 'tiene', 'tres puertas.'], 'Empieza por la casa.', 'Tiene une la casa con sus puertas.'),
        build(['Debajo de las raíces,', 'mi puerta', 'da al mar.'], 'Empieza indicando el lugar.', 'El grupo de lugar termina en coma.'),
        build(['Si guardas este sello,', 'la puerta', 'te reconocerá.'], 'Coloca primero la condición.', 'Si introduce la condición y el futuro expresa su resultado.'),
      ],
      reveal: 'Del sobre brota un pomo. A su lado hay la huella de una pinza diminuta. Dentro se oye el mar.',
    },
  ],
  endings: [
    { label: 'Abrir los tarros', text: 'Los nombres salen como polen. El topo recupera el suyo, Pip, y una Q de propina. Cada vez que tiene hipo dice «¡Cu!».', gift: 'Tinta trae un tarro lleno de risitas.' },
    { label: 'Repartir los nombres por correo', text: 'Cada nombre escribe su dirección. Pip se entrega la última carta a sí mismo y pide al abrigo que firme.', gift: 'Tinta llega en un avión de papel sellado.' },
    { label: 'Cantar los nombres', text: 'Cantas y el bosque contesta «¡Presente!». Por fin algo responde desde tu bolsillo. Es el tictac perdido.', gift: 'Tinta lleva una carta que canta entre las alas.' },
  ],
  tell: 'Escribe a Brote dos instrucciones por si vuelve a perderse. ¿Podría seguirlas un amigo? Firma como lo haría el cartero.',
};
