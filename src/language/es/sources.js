import { ES } from '../curricula.js';
import { pairedTexts } from '../graded.js';
import { pick } from '../items.js';
import { align } from './standards.js';

const papers = [
  [
    ['A · Cuaderno de Pip', 'A las ocho la nieve estaba lisa. A las nueve vi huellas desde la verja hasta la ventana. No vi ningún animal.'],
    ['B · La Gaceta del Pueblo', '¡Un zorro pasó a las nueve! Pip nos ha contado que encontró huellas en la nieve.'],
  ],
  [
    ['A · Registro de Dot', 'Entre las cuatro y las cinco hubo cuatro ráfagas. El faro estornudó con las primeras tres. Con la cuarta no se oyó nada.'],
    ['B · Anuncio del faro', '¡Nuestro faro estornuda con cada ráfaga de viento! Ven a escucharlo. Vendemos pañuelos de tamaño gigante.'],
  ],
];

const questions = [
  [
    pick('source', '¿Dónde empiezan las huellas?', 'En la verja', 'En el puerto', 'En el tejado', 'Busca desde.', 'Pip indica desde la verja.'),
    pick('source', '¿Quién escribió el cuaderno?', 'Pip', 'Dot', 'Un zorro', 'Lee el título A.', 'El primer título nombra a Pip.'),
    { ...pick('source', '¿Qué animal menciona la gaceta?', 'Un zorro', 'Una rana', 'Un conejo', 'Lee B.', 'La gaceta nombra un zorro.'),
      tell: 'Cuenta con tus palabras qué vio Pip.' },
    pick('source', '¿Quién registró el viento?', 'Dot', 'Pip', 'La gaceta', 'Lee el título del registro.', 'Es el registro de Dot.'),
    pick('source', '¿Cuántas ráfagas hubo?', 'Cuatro', 'Tres', 'Cinco', 'Distingue viento y ruido.', 'La cuarta fue silenciosa.'),
    { ...pick('source', '¿Qué vende el anuncio?', 'Pañuelos', 'Billetes', 'Libros', 'Lee la última frase.', 'El anuncio ofrece pañuelos gigantes.'),
      tell: 'Dibuja con palabras el pañuelo que necesitaría un faro.' },
  ],
  [
    pick('source', '¿En qué coinciden A y B?', 'Había huellas', 'Pip vio un zorro', 'No había nieve', 'Busca un dato compartido.', 'Ambos textos hablan de huellas.'),
    pick('source', '¿Qué hora indica una observación y no el paso de un animal?', 'Las nueve en A', 'Las siete en A', 'Las diez en B', '¿Cuándo vio Pip las huellas?', 'Pip las encontró a las nueve.'),
    { ...pick('source', '¿Qué añade B sin que Pip lo confirme?', 'La especie del animal', 'La nieve', 'Las huellas', 'Lee la última frase de A.', 'Pip no vio al animal.'),
      tell: 'Redacta un titular que solo cuente lo comprobado.' },
    pick('source', '¿Cuántos estornudos se oyeron según A?', 'Tres', 'Cuatro', 'Uno', 'Cuenta las primeras ráfagas.', 'Hubo sonido en las tres primeras.'),
    pick('source', '¿Qué vende B que no menciona A?', 'Pañuelos', 'Comida', 'Mapas', 'Distingue observación y publicidad.', 'Solo el anuncio intenta vender algo.'),
    { ...pick('source', '¿Qué ráfaga contradice el anuncio?', 'La cuarta', 'La primera', 'La segunda', 'Compara cada con no se oyó.', 'No hubo ruido en la cuarta.'),
      tell: 'Corrige el anuncio sin perder el sentido del humor.' },
  ],
  [
    pick('source', '¿Son A y B dos testigos independientes?', 'No, B cita a Pip', 'Sí, son dos títulos', 'Sí, Dot también lo vio', 'Busca de dónde sale la noticia.', 'La gaceta usa el relato de Pip.'),
    pick('source', '¿Qué dato ayudaría a identificar al animal?', 'Una foto de las pisadas con escala', 'El precio del diario', 'La edad de Pip', 'Busca una prueba física.', 'La forma y el tamaño permiten comparar rastros.'),
    { ...pick('source', '¿Qué conclusión respeta los límites de A?', 'Las huellas aparecieron entre las ocho y las nueve', 'El zorro llegó a las nueve en punto', 'Pip siguió al zorro', 'Distingue observación y hora exacta.', 'A acota un intervalo y no identifica al autor.'),
      tell: 'Escribe una rectificación con una prueba de A y una duda sobre B.' },
    pick('source', '¿Qué palabra de B convierte un caso en una regla sin excepciones?', 'Cada', 'Gigante', 'Ven', 'Piensa en la frecuencia.', 'Cada incluye incluso la ráfaga silenciosa.'),
    pick('source', '¿Qué propósito de B puede explicar la exageración?', 'Atraer visitantes', 'Medir el viento', 'Registrar horas', 'Observa la invitación y la venta.', 'El anuncio busca público.'),
    { ...pick('source', '¿Qué conclusión permite el registro?', 'Tres coincidencias no prueban una causa', 'Todo viento produce ruido', 'Los pañuelos causan el ruido', 'Distingue coincidencia y causa.', 'Solo se observó una hora y hubo una excepción.'),
      tell: 'Propón cómo comprobarías la afirmación con un nuevo registro.' },
  ],
];

export const harbour = pairedTexts(ES, align, papers, questions);
