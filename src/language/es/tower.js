import { pick, write } from '../items.js';
import { build } from './standards.js';

export const tower = {
  title: 'La decimotercera campanada',
  hook: 'Tu sombra se ha ido a mañana sin ti.',
  gates: ['Tres señales de Bahía Luna o el bosque', 'El taller de farolillos, Zum o tu canción'],
  pages: [
    {
      text: 'Sale el sol. Bostezas. Sale el sol. Bostezas. Al tercer amanecer ves a tu sombra en la torre torcida. Levanta un cartel. «EN HUELGA. Tú bostezas y a mí me toca recortarme un agujero enorme en la cara».',
      tasks: [
        pick('read', '¿Dónde está tu sombra?', 'En la torre', 'En la barca', 'Bajo el agua', 'Busca el tercer amanecer.', 'La ves en la torre torcida.'),
        pick('marks', 'Completa «¡Otra mañana□» con el signo de cierre.', '!', '?', ',', 'El primer signo expresa sorpresa.', 'La exclamación se cierra con !.'),
        pick('edit', '¿Qué consigue repetir «Sale el sol. Bostezas»?', 'Hace sentir que el tiempo se repite', 'Explica la hora exacta', 'Presenta a dos narradores', '¿Qué debería pasar entre dos amaneceres?', 'La repetición hace vivir el problema antes de explicarlo.'),
      ],
      reveal: 'La sombra entra en la torre. En el reverso del cartel hay un dibujo de una cangrejita con maleta.',
    },
    {
      text: 'Un búho con bigote de pasta de dientes corre escaleras arriba detrás de su propio ayer. «Soy Ulú. Usa el ascensor. Solo sube si aciertas las palabras. El martes me equivoqué y salí en marzo».',
      tasks: [
        write('spell', 'Escribe el nombre del ave nocturna con su tilde. Es un …', 'búho', 'La u es tónica y la h no impide el hiato.', 'Búho lleva h y tilde en la u.'),
        write('verb', 'Ayer Ulú … por la escalera. Usa subir en pretérito perfecto simple.', 'subió', 'La subida terminó.', 'Subió lleva tilde en la última sílaba.'),
        write('verb', 'Si acertaras, … al último piso. Usa llegar en condicional, con tú.', 'llegarías', 'La acción depende de acertar.', 'Llegarías concuerda con tú y expresa el resultado posible.'),
      ],
      reveal: 'El ascensor se abre en el piso AYER. Una sombra se cuela entre los engranajes.',
    },
    {
      text: 'Falta un minuto para medianoche. La sombra tira de un hilo negro. El reloj da trece campanadas y vuelve a salir el sol. En la pared tiembla el dibujo de la cangrejita. El hilo llega hasta tus pies.',
      tasks: [
        write('syntax', 'Copia el sujeto. La sombra tira del hilo.', 'La sombra', '¿Quién tira del hilo?', 'El sujeto es la sombra.'),
        pick('class', '¿Qué clase de palabra es «negro» en «un hilo negro»?', 'Adjetivo', 'Adverbio', 'Verbo', 'Describe un color.', 'Negro concuerda con hilo.'),
        write('syntax', 'Copia el complemento directo. El reloj da trece campanadas.', 'trece campanadas', 'El reloj las da.', 'El pronombre las sustituye al grupo entero.'),
      ],
      reveal: 'Tu sombra sujeta el hilo. «Solo quería que se quedara un día más».',
    },
    {
      text: 'Dos notas recortadas con una pinza. «Zarpo al amanecer. ¡Hasta nunca!». La otra sigue húmeda. «Escribí nunca. Quise decir pronto. Mi pluma tiene hipo cuando estoy triste». Tu sombra lee las dos y suelta el hilo.',
      tasks: [
        pick('source', '¿Qué quería escribir la cangrejita en lugar de nunca?', 'Pronto', 'Anoche', 'Tarde', 'Lee la segunda nota.', 'Quiso escribir hasta pronto.'),
        pick('read', '¿Por qué suelta el hilo la sombra?', 'Ahora cree que su amiga volverá', 'Se ha roto el reloj', 'Quiere perder la nota', 'Compara nunca y pronto.', 'La segunda nota le devuelve la esperanza.'),
        pick('source', '¿Qué prueba cambia el sentido de la despedida?', 'La corrección de la segunda nota', 'El color del hilo', 'El bigote del búho', 'Busca las palabras de la autora.', 'La autora explica su intención y corrige el mensaje.'),
      ],
      reveal: 'Se puede decir adiós sin parar el tiempo. Pero todavía queda una campanada suelta haciendo ruido en el reloj.',
    },
    {
      text: 'Del número ocho sale un cajón lleno de minutos perdidos. Hay una llave diminuta. Sus dientes son palabras en desorden. Bajo la ventana espera la cangrejita con su maleta.',
      tasks: [
        build(['Mi amiga', 'lleva', 'una maleta.'], 'Empieza por la amiga.', 'La maleta es lo que lleva.'),
        build(['Al salir el sol,', 'la barca', 'dejará el puerto.'], 'Empieza con el momento del día.', 'La acción sigue al grupo inicial.'),
        build(['Aunque me vaya,', 'te prometo', 'que volveré.'], 'Empieza por la despedida.', 'La última parte explica la promesa.'),
      ],
      reveal: 'La llave tira de ti hacia abajo. Bajo la torre huele a pan recién hecho. Se oye el ruido de tres cerraduras.',
    },
  ],
  endings: [
    { label: 'Dar vacaciones a la campanada', text: 'La campanada bosteza y se duerme en el bolsillo de Ulú. Tu sombra se despide con la mano. Por una vez la imitas tú.', gift: 'Ulú lleva una campanada dormida.' },
    { label: 'Plantar el segundo de más', text: 'Nace un árbol que florece un segundo más cada día. En la rama más baja cuelgan dos billetes para mañana.', gift: 'Ulú trae una flor que frena el tiempo.' },
    { label: 'Encender las estrellas', text: 'La campanada estalla en mil luces. La cangrejita las sigue mar adentro. Una parpadea de vuelta. Tu sombra sigue saludando cuando ya duermes.', gift: 'Ulú se sacude una estrella del bigote.' },
  ],
  tell: 'Cuenta el último amanecer desde el punto de vista de tu sombra. Añade una frase graciosa y otra que dé un poco de pena.',
};
