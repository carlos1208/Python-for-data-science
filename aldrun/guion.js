// Guion de la campaña: quién sale, qué dice y qué hay que hacer en cada capítulo. Solo textos y datos; las reglas están en historia.js.
// Cada capítulo son pasos: habla (conversación), busca (recoger cosas en un mapa), caza (derrotar a unos cuantos), vence (combate con objetivo propio) y jefe (el de la mazmorra).
// Una conversación es una lista de frases [quién, texto]; { q, op } es una pregunta con respuestas, y con c se recuerda la elegida; una función recibe lo ya elegido y devuelve la frase que toca.
// quién: alguien de GENTE, 'voz' (narración), 'nota' (letra al margen), 'm:0_0' (un monstruo). {n} es el nombre de quien guía al grupo; {apodo}, el nombre que se le puso a quien lleva el censo.
const APODOS = ['Pluma', 'Zapatos', 'Quincena'];
const GENTE = { // k: figura (aspecto.js); cls y esp: con qué oficio pelea cuando acompaña; charla: lo que dice cuando su historia ya ha terminado
  olmo: { n: 'Olmo', o: 'Aprendiz de la Crónica', k: 'olmo' },
  candela: { n: 'Candela', o: 'Molinera de Aldrún', k: 'candela', cls: 'savia', esp: 0, charla: d => [d.c0 ? 'La bordé en el delantal nuevo. Y en las servilletas, y en un calcetín, por si acaso.' : 'Ayer la cantaban unos niños que no conozco. ¡Y con más estrofas! Alguien se las ha inventado. Me parece estupendo.'] },
  rama: { n: 'Rama', o: 'Guarda del bosque', k: 'rama', cls: 'saeta', esp: 0, charla: d => [d.c1 ? 'El domingo estuve con ella. Ha echado tres hojas y una mala contestación. Está perfectamente.' : 'Anoche le leí hasta el capítulo de los piratas. No me dejó parar: me tenía cogida por el tobillo.'] },
  mar: { n: 'Mar', o: 'Farera de Puerto Salobre', k: 'mar', cls: 'piromante', esp: 0, charla: d => [d.c2 ? 'Ya vamos por el año once. Cada noche le cuento uno, y ella me regaña con once años de retraso.' : 'Se lo conté todo en una noche. Al final me dijo: «¿Y la sopa?». Se había quemado, claro.'] },
  dorna: { n: 'Dorna', o: 'Capataz de las minas', k: 'dorna', cls: 'runico', esp: 0, charla: d => [d.c3 ? 'Hoy es fiesta en la fragua. Lo pone en el cartel. Lo he puesto yo, en letras así de grandes.' : 'Le hemos tejido la manta entre todos. Es un poco corta, pero no se ha quejado.'] },
  censo: { n: '{apodo}', o: 'Quien lleva el censo', k: 'censo', cls: 'cronista', esp: 0, charla: d => [d.c4 ? '{apodo}, dos zapatos, presente. Esta mañana no ha faltado nadie. He contado dos veces por gusto.' : 'Próculo, para servirte. Mi madre me ha escrito. Dice que ya era hora.'] },
  zahir: { n: 'Zahir', o: 'Guía del desierto', k: 'zahir', cls: 'filo', esp: 0, charla: d => [d.c5 ? 'A veces, al caer la tarde, el viento dice un nombre corto. Yo le contesto. Es lo educado.' : 'Vienen de lejos a leer las estelas. Les cobro la sombra; la historia es gratis.'] },
  bruna: { n: 'Bruna', o: 'Posadera del Refugio del Oso', k: 'bruna', cls: 'domador', esp: 0, charla: d => [d.c6 ? '¿Sigues teniendo aquello envuelto en lana? No lo gastes en cualquiera. O sí: para eso están.' : 'La frase de la puerta va por su quinta persona. Vuelve siempre, y cada vez más caliente.'] },
  iris: { n: 'Iris Musgo', o: 'Botánica de Copa Alta', k: 'iris', cls: 'savia', esp: 2, charla: d => [d.c7 ? 'Abrí el libro anoche y la espora ya no estaba. En su sitio había un dibujo de un dinosaurio saludando.' : 'Migas ha puesto un huevo. No sé qué va a salir y no he dormido de la ilusión.'] },
  ascua: { n: 'Capitana Ascua', o: 'Guardia del Fortín Brasero', k: 'ascua', cls: 'baluarte', esp: 2, charla: d => [d.c8 ? 'No he visto nada, no he oído nada y no sé quién ha dejado leche caliente en la guarida. Circula.' : 'Han nacido tres. Me siguen por el fortín. He dado orden de que nadie se ría, y la primera en incumplirla he sido yo.'] },
  alba: { n: 'Alba', o: 'Cronista de Aldrún', k: 'alba', charla: d => ['Estoy escribiendo lo de ayer. No me mires así, que sales bien.'] },
};
const CAPITULOS = [
  { n: 'La canción de la cosecha', q: 'candela', d: 'En la aldea nadie recuerda la canción con la que se siega el trigo.', p: [
    { t: 'habla', con: 'olmo', o: 'Habla con Olmo, en el puesto de misiones de la aldea', d: [
      ['olmo', '¡Cuidado con ese charco, que es tinta! Bueno, era tinta. Soy Olmo, aprendiz de la Crónica. De momento, sobre todo, barro.'],
      ['olmo', 'La Crónica es este libro. Aquí dentro está todo lo que ha pasado en el mundo y, mientras siga aquí, nadie lo olvida. Hace una semana amaneció con diez páginas menos. Y sin la persona que lo escribía.'],
      { q: ['olmo', 'Llevo siete días mirando los huecos, por si vuelven solos.'], op: [
        ['¿Quién lo escribía?', [['olmo', 'Mi maestra. Siete años lleva corrigiéndome las comas. Y no consigo acordarme de cómo se llama. ¿Tú lo entiendes? Yo tampoco.']]],
        ['¿Qué había en esas páginas?', [['olmo', 'Eso es lo malo: nadie se acuerda de lo que falta. Se nota por el hueco, como cuando a una escalera le quitan un peldaño. Te enteras al bajar.']]]] },
      ['olmo', 'Aquí el hueco es una canción. Pregúntale a Candela, la molinera: lleva tres días tarareando y no pasa de la segunda nota.']] },
    { t: 'habla', con: 'candela', o: 'Habla con Candela, la molinera', d: [
      ['candela', 'Mmm, mmm… ¡Nada! Se me atasca ahí, como una rueda con un canto. Toda la vida cantándola al segar y ahora no me sale ni el principio.'],
      ['candela', 'Y sin canción no hay cosecha: la gente siega sin compás y se da con la hoz en las espinillas. Llevo vendadas cuatro.'],
      ['candela', 'La tenía apuntada en el delantal. Lo tendí en el prado del oeste y se lo llevaron las jalatinas. Están raras. Antes rebotaban; ahora desfilan.'],
      ['candela', 'Si encuentras los trozos, tráemelos. Con cuidado, que el delantal era de mi madre.']] },
    { t: 'busca', en: [0, 1], cosa: 'tela', o: 'Encuentra los trozos del delantal de Candela', rec: '¿Has encontrado el delantal? Lo tendí en el prado del oeste, junto a la piedra que parece un pan.', d: [
      [['voz', 'Un trozo de delantal con una mancha de mermelada. Debajo pone «sol».']],
      [['voz', '«Que venga el sol, que venga…». El resto está mordido.']],
      [['voz', 'El bolsillo entero. Dentro hay un botón y un papel que no es de Candela.'], ['nota', 'Perdona el delantal. La canción la necesito yo. Solo un rato.']]] },
    { t: 'vence', en: [1, 2], con: 'candela', o: 'Candela ha salido tras las jalatinas: alcánzala en el camino del sur', l: { n: 'Blop', o: 'Aguanta 4 rondas y que Candela siga en pie', ronda: 4, ali: ['candela'], clave: 'candela', olas: 2 }, a: [
      ['candela', '¡Aquí estoy! Las he seguido hasta donde se juntan. Mira cómo hacen corro. ¡Eh, que la del medio lleva una corona de latón!'],
      ['m:0_0', 'Blop.'],
      ['candela', 'Ha dicho «blop», pero con mala intención. Aguanta un poco, que he avisado en el molino. ¡Y a mí que no me toquen, que estoy mayor!']], d: [
      ['candela', '¡Ja! Han salido rodando. ¿Has visto hacia dónde? Van con su rey, a la madriguera del nordeste. Rey, dice. Lo coronó su propio reflejo en un charco.'],
      ['candela', 'La canción está dentro de él. Se le oye borbotear: la, la, blop.']] },
    { t: 'jefe', o: 'Vence al Rey Jalatín en la madriguera, al nordeste', rec: 'Al nordeste, a la madriguera. Pon la oreja: la, la, blop. ¡Es mi canción!' },
    { t: 'habla', con: 'candela', o: 'Lleva la página a Candela', d: [
      ['candela', '«Que venga el sol, que venga, que el trigo lo espera en pie…». ¡Que me sale! ¡Que me sale entera!'],
      ['olmo', 'Es la primera página. Fíjate en el margen: «El resto se lo llevó el Silencio». Esa letra es de mi maestra. Y ella nunca escribía en los márgenes. Decía que el margen es para quien lee.'],
      { c: 'c0', q: ['candela', 'Ahora que la tengo entera, me da miedo que se vuelva a perder. ¿Qué hago con ella?'], op: [
        ['Enséñasela a todo el mundo', [['candela', '¡Eso! Que la lleve la gente en la boca. De ahí no la arranca nadie.']]],
        ['Déjala bien apuntada', [['candela', 'Bien apuntada, sí. Pero en papel no, que se lo comen. La voy a bordar.']]]] },
      ['olmo', 'Quedan nueve páginas. Yo no sé pelear, pero sé leer y se me da bien cargar con peso. Me verás en cada campamento, con el libro. Y con el barro.']] }] },

  { n: 'Una sola palabra', q: 'rama', d: 'Los árboles del Tejo contaban cuentos. Ahora solo dicen «hambre».', p: [
    { t: 'habla', con: 'rama', o: 'Habla con Rama, que guarda el bosque', d: [
      ['rama', 'Chsss. Escucha. ¿Lo oyes?'],
      ['voz', 'El viento pasa entre las ramas. «Hambre», dicen los árboles. «Hambre». «Hambre».'],
      ['rama', 'Me llamo Rama. Sí, ya: mis padres también guardaban el bosque. Ese tejo de ahí me contaba cuentos de piratas cuando yo no le llegaba ni a la raíz. Ahora solo sabe una palabra.'],
      ['rama', 'Y los animales le hacen caso. Los lobos ya no cazan: solo muerden. Si quieres que me fíe de ti, échalos de las sendas.']] },
    { t: 'caza', i: 0, n: 5, o: 'Aparta de las sendas a los lobos de musgo', rec: 'Los lobos de musgo andan por casi todas las sendas. Ellos te encuentran a ti, no te preocupes.' },
    { t: 'busca', en: [1, 2], cosa: 'tronco', o: 'Escucha a los tejos viejos', rec: 'Los tejos viejos están al sur. Acércate y no digas nada: es como se escucha.', d: [
      [['voz', '«Hambre», dice el primer tejo. Y más abajo, casi sin voz: «Se llevó a sus hijos bajo tierra, para que nadie se los olvidara».']],
      [['voz', '«Hambre». En la corteza hay algo grabado hace muchos años: «Madre Zarza nos cuida». La letra es de alguien muy pequeño.']],
      [['voz', '«Hambre». Entre las raíces hay un tintero vacío, todavía húmedo. En la base, una letra.'], ['nota', 'A']]] },
    { t: 'vence', en: [0, 2], con: 'rama', o: 'Rama ha encontrado las semillas del tejo madre: ve con ella al sudoeste', l: { n: 'Semillas bajo tierra', o: 'Recoge las 4 semillas pasando por encima', pistas: 4, ali: ['rama'] }, a: [
      ['rama', 'Mira al suelo. Son las semillas del tejo madre. Las zarzas las están arrastrando bajo tierra.'],
      ['rama', 'Recoge las cuatro antes de que se las traguen. De los que muerden me encargo yo. De casi todos.']], d: [
      ['rama', 'Cuatro. Con cuatro se empieza un bosque.'],
      ['rama', 'Esto es cosa de Madre Zarza. Era quien los cuidaba. Baja a verla, al nordeste. Y si puedes… despacio.']] },
    { t: 'jefe', o: 'Baja a ver a Madre Zarza, al nordeste', rec: 'Está al nordeste, bajo las raíces. No es mala. Tiene miedo, que es peor.' },
    { t: 'habla', con: 'rama', o: 'Vuelve con Rama al Claro del Tejo', d: [
      ['rama', 'Calla. No, tú no: que calle el viento. Escucha.'],
      ['voz', '«Érase una vez», dice el tejo. Y se queda pensando, muy a gusto, por dónde empezar.'],
      { c: 'c1', q: ['rama', 'Madre Zarza ha vuelto a brotar, pequeñita, al pie del tejo. Hay quien quiere arrancarla. ¿Tú qué harías?'], op: [
        ['Dejarla crecer aquí', [['rama', 'Eso pensaba yo. Le leeré por las noches. Así no tendrá que esconder nada para acordarse.']]],
        ['Llevarla a un claro tranquilo', [['rama', 'Donde no haga daño ni se lo hagan. Está bien. Iré a verla los domingos.']]]] },
      ['olmo', '¿Ese tintero? ¡Es el de mi maestra! Y esta A… Ella marcaba así los borradores, con una letra en cada hoja, para que yo los ordenara.'],
      ['olmo', 'Si encontramos las que faltan, sabremos cómo se llama.']] }] },

  { n: 'Diecisiete barcos', q: 'mar', d: 'Nadie recuerda dónde está el puerto, y alguien cobra por decirlo.', p: [
    { t: 'habla', con: 'mar', o: 'Habla con Mar, la farera', d: [
      ['mar', '¿Vienes por mar o por tierra? Por tierra, claro. Por mar ya no viene nadie.'],
      ['mar', 'Soy Mar, la farera. Mis padres tampoco se complicaban. Enciendo el faro cada noche y los barcos pasan de largo, como si la luz ya no quisiera decir nada.'],
      { q: ['mar', 'Faltan diecisiete. Y ahí fuera hay un percebe con galones que vende mapas a precio de oro. Todos llevan a su cueva.'], op: [
        ['¿Desde cuándo faltan?', [['mar', 'El último, desde hace nueve días. El primero, desde hace cuarenta años. A ese lo espero por costumbre.']]],
        ['¿Quién iba a bordo?', [['mar', 'Gente. Abuelos, primas, un gato muy listo. Y en el primero de todos, hace cuarenta años, mi madre.']]]] },
      ['mar', 'La marea ha dejado cuadernos de a bordo en la playa del sur. Yo no puedo dejar sola la luz.']] },
    { t: 'busca', en: [1, 2], cosa: 'cofre', o: 'Recoge los cuadernos de a bordo de la playa', rec: 'Los cuadernos están en la playa del sur. Léelos con cariño, que los escribió gente mareada.', d: [
      [['voz', 'Cuaderno de la Gaviota Coja: «Día 3. Hemos visto una luz muy bonita en la costa. Nos alejamos, por si acaso».']],
      [['voz', 'Cuaderno del Buen Rumbo: «Día 9. El Capitán Percebe nos ha vendido el norte. Nos lo ha envuelto para regalo».']],
      [['voz', 'Una hoja suelta, seca y de letra fina.'], ['nota', 'He preguntado por mí en el muelle. Nadie me ha visto nunca, y eso que les escribí todos los viajes.']]] },
    { t: 'caza', i: 1, n: 5, o: 'Ahuyenta a las gaviotas pirata que roban el aceite del faro', rec: 'Las gaviotas pirata me roban el aceite. Las del parche son las peores.' },
    { t: 'vence', en: [0, 1], con: 'mar', o: 'Mar ha bajado la linterna del faro a la playa del oeste: acompáñala', l: { n: 'Una luz que se mueve', o: 'Que no apaguen la linterna', ali: ['mar'], cosa: 'linterna', olas: 1 }, a: [
      ['mar', 'He bajado la linterna a la arena. Si no entienden un faro quieto, a lo mejor entienden a alguien haciéndoles señas.'],
      ['m:2_1', '¡Aceite!'],
      ['mar', 'Ya vienen a apagarla. ¡Que no la toquen!']], d: [
      ['mar', 'Sigue encendida. Y mira allí, en el horizonte: algo ha parpadeado. ¡Han contestado!'],
      ['mar', 'Pero siguen sin saber por dónde se entra. El único mapa bueno lo tiene el Percebe, en su cueva del nordeste.']] },
    { t: 'jefe', o: 'Quítale el mapa al Capitán Percebe, al nordeste', rec: 'La cueva está al nordeste. Si te ofrece un mapa, no lo compres.' },
    { t: 'habla', con: 'mar', o: 'Vuelve al puerto con Mar', d: [
      ['mar', 'Diecisiete. Los he contado tres veces. Del primero ha bajado una mujer más joven que yo y me ha dicho: «Niña, qué mayor estás».'],
      ['mar', 'Cuarenta años, y para ella ha sido una tarde de niebla. No sé si reñirla o hacerle sopa.'],
      { c: 'c2', q: ['mar', 'Me pregunta qué se ha perdido. ¿Por dónde empiezo?'], op: [
        ['Cuéntaselo todo', [['mar', 'Todo. Pues va a hacer falta mucha sopa.']]],
        ['Empieza por lo bueno', [['mar', 'Por lo bueno. Lo demás ya irá saliendo, como las mareas.']]]] },
      ['olmo', '«Les escribí todos los viajes»… Mi maestra apuntaba cada barco. Nunca pensé que le doliera que nadie la apuntara a ella.']] }] },

  { n: 'Ya puedes parar', q: 'dorna', d: 'Los cristales de la mina se han callado, y abajo algo no deja de cavar.', p: [
    { t: 'habla', con: 'dorna', o: 'Habla con Dorna, la capataz', d: [
      ['dorna', 'Casco. ¿No tienes? Pues agacha la cabeza, que es lo que hacemos aquí desde hace un mes.'],
      ['dorna', 'Soy Dorna, la capataz. Los cristales de esta mina cantaban: una nota larga, y sabías que el techo iba a ceder. Se han callado. Llevamos tres derrumbes sin aviso.'],
      ['dorna', 'Y abajo hay algo que cava y no para ni a comer. Los trasgos le han cogido el gusto y cavan con él, sin saber para qué. Sácamelos de la galería.']] },
    { t: 'caza', i: 0, n: 5, o: 'Saca a los trasgos mineros de la galería', rec: 'Los trasgos de la galería, los del pico. No atienden a razones: ya he probado con las mías.' },
    { t: 'busca', en: [1, 0], cosa: 'cristal', o: 'Examina los cristales mudos', rec: 'Los cristales mudos están en la galería del norte. No les grites, que se ofenden.', d: [
      [['voz', 'El cristal está frío. Le das con la uña y contesta bajito: sol, la, si. Luego se acuerda de que no se acordaba y se calla.']],
      [['voz', 'Este vibra con cada golpe que llega de abajo. Cuentas cien golpes y una pausa. Cien golpes y una pausa. Como quien espera una orden.']],
      [['voz', 'En el tercero han rayado una letra con una plumilla.'], ['nota', 'L']]] },
    { t: 'vence', en: [0, 1], con: 'dorna', o: 'Dorna ha visto a quien da cuerda a los trasgos: ve con ella al oeste', l: { n: 'El Encargado', o: 'Derriba al Encargado: los demás se irán con él', ali: ['dorna'], jefe: { i: 0, n: 'El Encargado', k: 3.4, s: 1.35 } }, a: [
      ['dorna', 'Ese del fondo es el que les da cuerda. Se hace llamar «el Encargado». Nadie le ha encargado nada.'],
      ['m:3_0', '¡Más hondo! ¡Más rápido! ¡Más!'],
      ['dorna', 'Con que caiga ese, los otros se van a su casa. Tumbadlo y acabamos antes de la merienda.']], d: [
      ['dorna', 'Mira cómo corren. Uno me ha dado hasta las gracias.'],
      ['dorna', 'Queda el de abajo. El Gran Hollín fue la fragua de los enanos. Le dijeron «no pares hasta que volvamos». Y no volvieron.']] },
    { t: 'jefe', o: 'Baja al pozo del nordeste a ver al Gran Hollín', rec: 'El pozo está al nordeste. Llévate agua, que ese no sabe estar tibio.' },
    { t: 'habla', con: 'dorna', o: 'Cuéntaselo a Dorna', d: [
      ['dorna', '¿Se lo has dicho? ¿Que ya podía parar? Bien. Se ha quedado templado, como un horno en domingo.'],
      ['voz', 'De la galería llega una nota larga. Todo el mundo sale, sin prisa. Al rato se hunde un techo, y debajo no hay nadie.'],
      { c: 'c3', q: ['dorna', 'Podríamos volver a encenderlo, con turnos y descansos. O dejarlo dormir. A ti te ha escuchado. ¿Qué crees que querría?'], op: [
        ['Que descanse', [['dorna', 'Que descanse, entonces. Le pondremos una manta. Es de hierro, pero le pondremos una manta.']]],
        ['Encendedlo, pero con domingos', [['dorna', 'Con domingos. Lo voy a poner por escrito y en grande, por si algún día me olvido yo.']]]] },
      ['olmo', 'Una L. A, L… Podría ser cualquiera. Aldrún empieza igual. ¿Y si se llamaba como el mundo? No. Se habría reído de mí.']] }] },

  { n: 'Dos zapatos', q: 'censo', d: 'Cada mañana falta un nombre en el censo y sobra una cucharada de sopa.', p: [
    { t: 'habla', con: 'censo', o: 'Habla con quien lleva el censo', d: [
      ['censo', 'Buenos días. Nombre, oficio y número de zapatos. ¿{n}? Qué bien suena. Te lo apunto antes de que se te pierda.'],
      ['censo', 'Yo llevo el censo de Palafito Viejo. De mi nombre hace días que no sé nada. Fui a escribirlo y no había nadie al otro lado de la pluma.'],
      { c: 'apodo', q: ['censo', 'De alguna manera tendrás que llamarme mientras tanto. Elige tú, que a mí me da vergüenza.'], op: [
        ['Pluma', [['censo', 'Pluma. Ligero. Me gusta: parece que peso menos.']]],
        ['Zapatos', [['censo', 'Zapatos. Práctico y verificable. Queda anotado.']]],
        ['Quincena', [['censo', 'Quincena. No sé por qué, pero me siento más puntual.']]]] },
      ['censo', 'Cada mañana falta alguien, y cada noche huele a sopa. Las fichas arrancadas vuelan hacia el oeste. Tráeme las que veas.']] },
    { t: 'busca', en: [0, 1], cosa: 'papel', o: 'Recupera las fichas del censo', rec: 'Las fichas arrancadas vuelan hacia el oeste. Si alguna te muerde, no es del censo.', d: [
      [['voz', '«Berta, alfarera, dos zapatos». La tinta se está yendo hacia una esquina, como si la llamaran.']],
      [['voz', '«Familia Juncal, nueve zapatos». Alguien perdió uno y lo apuntaron igual.']],
      [['voz', 'Una ficha sin nombre: «Cronista. Vino a preguntar por su ficha. No la hay. Se quedó un rato mirando el agua».']]] },
    { t: 'vence', en: [0, 2], con: 'censo', o: 'Acompaña a {apodo} al sudoeste: esta noche se escapan más nombres', l: { n: 'Nombres sueltos', o: 'Recoge los 5 nombres pasando por encima', pistas: 5, que: 'papel', ali: ['censo'] }, a: [
      ['censo', '¡Ahí van los de esta noche! Siguen el olor del caldero.'],
      ['censo', 'Si los pisas con cuidado, se quedan pegados a la suela. Es un método poco digno, pero es el oficial.']], d: [
      ['censo', 'Cinco. A ver… Berta, Fausto, Nela, uno de los Juncal… y el zapato que faltaba.'],
      ['censo', 'Los demás están en el caldero de la Abuela Bruma, al nordeste. No es mala cocinera. Es que no sabe probar sin quedarse con algo.']] },
    { t: 'jefe', o: 'Llega hasta el caldero de la Abuela Bruma, al nordeste', rec: 'Al nordeste. Te ofrecerá una cucharada. Di que ya has cenado.' },
    { t: 'habla', con: 'censo', o: 'Vuelve con {apodo} al palafito', d: [
      ['censo', 'He destapado la sopera y ahí estaba mi nombre, flotando entre dos zanahorias.'],
      ['censo', 'Próculo. Próculo Cienfuegos de la Marisma.'],
      ['voz', 'Hay un silencio largo.'],
      { c: 'c4', q: ['censo', '¿Tú qué harías?'], op: [
        ['Próculo es un buen nombre', [['censo', 'Tienes razón. Mi madre lo eligió, y le costó. Próculo, censista, dos zapatos.']]],
        ['Quédate con el nuevo', [['censo', '{apodo}. Sí. Es corto y cabe en la ficha. En la página pone que dos prefirieron el nuevo. Ya sabes quién es uno.']]]] },
      ['olmo', 'Mi maestra vino a buscar su ficha y no la había. He repasado las siete mil hojas de la Crónica. Sale todo el mundo. Todo el mundo menos quien la escribió.']] }] },

  { n: 'A quien corresponda', q: 'zahir', d: 'El desierto se mueve desde que a su faraón se le borró el nombre.', p: [
    { t: 'habla', con: 'zahir', o: 'Habla con Zahir, el guía', d: [
      ['zahir', 'Te doy la bienvenida al Oasis de Sal. Tenemos agua, tenemos sombra y tenemos una duna que ayer no estaba. No la saludes, que se anima.'],
      ['zahir', 'Soy Zahir, el guía. El desierto da vueltas desde que a su faraón se le borró el nombre. No encuentra la postura. Y nosotros vivimos en la cama.'],
      ['zahir', 'Hubo estelas con su historia. Las picaron todas, pero la piedra tiene buena memoria si le pones la luz de lado.']] },
    { t: 'busca', en: [1, 2], cosa: 'estela', o: 'Lee las estelas picadas', rec: 'Las estelas, al sur. Con la luz de lado, acuérdate. De frente disimulan.', d: [
      [['voz', '«…mandó borrar su nombre para que la muerte no supiera a quién llamar». Debajo han dibujado a la muerte encogiéndose de hombros.']],
      [['voz', '«…y la muerte no vino. Ni vino nadie».']],
      [['voz', 'En la tercera, la tinta está fresca.'], ['nota', 'Qué buena idea, y qué mala. Yo también me dejé fuera, pero fue por modestia. — B']]] },
    { t: 'caza', i: 1, n: 5, o: 'Deja descansar a las momias', rec: 'Las momias siguen las órdenes de alguien que no se acuerda de haberlas dado. Mándalas a dormir.' },
    { t: 'vence', en: [2, 1], con: 'zahir', o: 'Espera la última luz con Zahir, al este', l: { n: 'La última luz', o: 'Aguanta 5 rondas', ronda: 5, ali: ['zahir'], olas: 3 }, a: [
      ['zahir', 'Esa es la puerta. Se abre con el último rayo de la tarde, y todavía falta un rato. Ellos también lo saben.'],
      ['zahir', 'Espalda con espalda y paciencia. No hace falta ganarles: basta con que no nos ganen.']], d: [
      ['zahir', 'Ahora. ¿Ves la grieta? Ya se puede entrar, por el norte.'],
      ['zahir', 'Ahí dentro hay alguien a quien nadie llama por su nombre desde hace tres mil años. Trátale de usted.']] },
    { t: 'jefe', o: 'Entra a ver al Faraón Nadie, al nordeste', rec: 'La puerta está al nordeste. De usted, acuérdate.' },
    { t: 'habla', con: 'zahir', o: 'Vuelve al oasis con Zahir', d: [
      ['zahir', 'Anoche la duna durmió de un tirón. Le he puesto una piedra encima, por si acaso.'],
      { c: 'c5', q: ['zahir', 'La página dice cómo se llamaba. Podemos tallarlo en todas las estelas, o decirlo una vez, en voz alta, y que se lo lleve el viento.'], op: [
        ['Tallarlo en piedra', [['zahir', 'En piedra, entonces. Que la arena tenga algo que leer.']]],
        ['Decirlo una sola vez', [['voz', 'Zahir sube a la duna y lo dice. Es un nombre corto, casi de niño. El viento lo repite dos veces y se lo guarda.']]]] },
      ['olmo', 'Una B. A, L, B… «Me dejé fuera por modestia». ¡Claro! No le borraron el nombre: nunca llegó a escribirlo. Siete mil hojas y ni una firma.']] }] },

  { n: 'Un invierno de palabras', q: 'bruna', d: 'En las cumbres, lo que se dice al aire libre se queda allí, helado.', p: [
    { t: 'habla', con: 'bruna', o: 'Habla con Bruna, la posadera', d: [
      ['voz', 'Bruna abre la boca. Sale una nube, cruje y cae al suelo hecha un carámbano. Lo arrima a la chimenea.'],
      ['voz', '«¡Cierra la puerta, que se escapa el gato!», dice el carámbano al derretirse.'],
      ['bruna', 'Perdona, ese era de antes. Soy Bruna, llevo la posada. Aquí hay que hablar pegado al fuego. Lo que se dice fuera, fuera se queda: hay conversaciones enteras en la nieve.'],
      ['bruna', 'Mi marido me dijo algo en la puerta, en noviembre, y se fue a por leña. Volver, volvió. Pero no se acuerda de qué me dijo, y jura que era importante.']] },
    { t: 'busca', en: [0, 1], cosa: 'hielo', o: 'Recoge frases heladas', rec: 'Las frases heladas están al oeste. Tráelas sin apretar, que se parten por las comas.', d: [
      [['voz', 'Un carámbano corto: «…y le dije: si no te gusta la sopa, la haces tú». Dentro se oyen risas.']],
      [['voz', 'Un carámbano doble: «¿Queda mucho?». «No». «¿Seguro?». «No».']],
      [['voz', 'Un carámbano largo y muy claro. Es la voz de una mujer que no conoces, y suena cansada: «He hablado toda la noche, y al amanecer no quedaba nada dicho. Es un buen sitio para callarse».']]] },
    { t: 'caza', i: 0, n: 5, o: 'Espanta a los lobos blancos, que se comen las frases', rec: 'Los lobos blancos se comen las frases. Las tiernas primero.' },
    { t: 'vence', en: [2, 1], con: 'bruna', o: 'Ayuda a Bruna a encender la hoguera, al este', l: { n: 'Todo lo que quedó por decir', o: 'Derriba a Soplavelas antes de que apaguen la hoguera', ali: ['bruna'], cosa: 'hoguera', jefe: { i: 3, n: 'Soplavelas', k: 3, s: 1.35 } }, a: [
      ['bruna', 'Hemos amontonado aquí todo lo que quedó por decir. Con una hoguera grande lo oiremos de una vez.'],
      ['m:6_3', 'Fffffuuu.'],
      ['bruna', 'Ese yeti viejo es Soplavelas. Si cae él, los demás se callan. ¡Que no apaguen el fuego!']], d: [
      ['voz', 'Las frases se derriten todas a la vez. Durante un minuto, la montaña suena como un mercado.'],
      ['bruna', '¡Ahí! ¡Esa era la suya! «Que no te olvides de dar de comer al gato». Un invierno entero esperando para eso.'],
      ['bruna', 'El resto del invierno lo tiene el Rey Escarcha, al nordeste, donde otros tienen el corazón.']] },
    { t: 'jefe', o: 'Sube al trono del Rey Escarcha, al nordeste', rec: 'Al nordeste, en lo más alto. Y muévete, que ahí quien se para se queda.' },
    { t: 'habla', con: 'bruna', o: 'Vuelve al Refugio del Oso', d: [
      ['bruna', 'Se ha oído todo de golpe. Tres peticiones de mano, dos recetas y una disculpa de mi suegra. De esa quiero copia.'],
      { c: 'c6', q: ['bruna', 'Ha sobrado una frase sin dueño. Dice «te perdono». No la reclama nadie. ¿Qué hago con ella?'], op: [
        ['Déjala en la puerta, para quien la necesite', [['bruna', 'En la puerta. Mira, ya se la han llevado y ya la han devuelto. Debe de funcionar.']]],
        ['Guárdamela', [['bruna', 'Toma, envuelta en lana. No la acerques al fuego hasta que haga falta.']]]] },
      ['olmo', 'La voz del carámbano largo era la suya. «Es un buen sitio para callarse». Creo que no se la llevó nadie, {n}. Creo que se fue ella.']] }] },

  { n: 'Pesadillas con dientes', q: 'iris', d: 'La selva sueña por la noche y por la mañana lo soñado está crecido.', p: [
    { t: 'habla', con: 'iris', o: 'Habla con Iris Musgo, la botánica', d: [
      ['iris', 'No pises eso. Ni eso. Eso puedes, pero pídele perdón.'],
      ['iris', 'Iris Musgo, botánica. La selva duerme de día y sueña de noche, y lo que sueña, a la mañana siguiente está crecido. Suele soñar con helechos. El martes soñó con dientes.'],
      ['iris', 'Necesito saber quién le ha contado ese cuento. Tráeme esporas de los setones guerreros. Los que van a buenas también valen, pero no quedan.']] },
    { t: 'caza', i: 0, n: 5, o: 'Consigue esporas de los setones guerreros', rec: 'Los setones guerreros, los del sombrero rosa. Sacúdelos y corre.' },
    { t: 'busca', en: [1, 2], cosa: 'seta', o: 'Prueba las setas de los sueños', rec: 'Las setas de los sueños están al sur. Un mordisquito. Uno.', d: [
      [['voz', 'La seta azul. Durante un segundo sueñas con un claro lleno de luciérnagas. Huele a lluvia.']],
      [['voz', 'La seta roja. Sueñas con una sombra enorme y muy vieja que ya no tiene a quién asustar.']],
      [['voz', 'La seta blanca. Sueñas con una mujer que escribe de noche. Enfrente hay una silla vacía. En el papel, una letra.'], ['nota', 'A']]] },
    { t: 'vence', en: [0, 1], con: 'iris', o: 'Iris ha encontrado una pesadilla a medio crecer, al oeste', l: { n: 'Un mal sueño', o: 'Despierta a la pesadilla y que a Iris no le pase nada', ali: ['iris'], clave: 'iris', jefe: { i: 2, n: 'Pesadilla', k: 7.5, s: 1.7 }, solo: 1 }, a: [
      ['iris', 'Está soñando ahora mismo. Eso que crece ahí es el sueño.'],
      ['iris', 'Hay que despertarlo, y solo se despierta a golpes, como mi hermano. Tú dale. Yo tomo notas. ¡Que no me coma!']], d: [
      ['iris', 'Fascinante. Se ha deshecho en helechos. Y mira qué había debajo: huellas de tres dedos, de hace un millón de años.'],
      ['iris', 'La selva no se inventa nada: se acuerda. Al nordeste hay un recuerdo muy grande que no sabe que lo es.']] },
    { t: 'jefe', o: 'Encuentra al Rex Micelio, al nordeste', rec: 'Al nordeste. Si ves brotes a su alrededor, písalos. Esos sí.' },
    { t: 'habla', con: 'iris', o: 'Vuelve a Copa Alta con Iris', d: [
      ['iris', 'Ha soñado toda la noche y hoy solo hay helechos. Qué aburrimiento tan bonito.'],
      { c: 'c7', q: ['iris', 'He guardado una espora del Rex. Podría plantarla: saldría pequeño, como una gallina con opiniones. O secarla entre dos hojas y que sea un recuerdo.'], op: [
        ['Plántala', [['iris', '¡Sabía que dirías eso! Ya tiene nombre: Migas.']]],
        ['Sécala entre dos hojas', [['iris', 'En un libro. Es donde mejor están los monstruos.']]]] },
      ['olmo', 'Otra A. Y ya están todas: A, L, B, A. ¡Alba! Olía a tinta y a naranja y se llamaba Alba. ¿Cómo he podido…?'],
      ['olmo', 'Dilo tú también, {n}. Que no se vuelva a ir.']] }] },

  { n: 'Trabajo de puerta', q: 'ascua', d: 'Vharok el Viejo vio escribir la primera página. Tiene la penúltima.', p: [
    { t: 'habla', con: 'ascua', o: 'Habla con la capitana Ascua', d: [
      ['ascua', 'Alto. Por aquí solo pasa quien tenga motivos, y casi nadie los tiene buenos.'],
      ['ascua', 'Capitana Ascua. Llevo once años impidiendo que la gente suba a molestar al dragón, y once impidiendo que el dragón baje a molestar a la gente. Es un trabajo de puerta.'],
      { q: ['ascua', '¿Y bien?'], op: [
        ['Buscamos a la cronista', [['ascua', '¿La de la libreta? Pasó por aquí. No la vi subir. La vi bajar, y ya no hacía ruido al andar.']]],
        ['Vharok tiene una página', [['ascua', 'La tiene, y la vigila. Pero no como se vigila un tesoro. Como se vigila una cerilla.']]]] },
      ['ascua', 'Quítame de encima a los caballeros calcinados y hablamos.']] },
    { t: 'caza', i: 1, n: 5, o: 'Vence a los caballeros calcinados', rec: 'Los caballeros calcinados siguen de guardia. Nadie les ha dicho que su castillo se quemó.' },
    { t: 'busca', en: [1, 2], cosa: 'huella', o: 'Sigue el rastro de la cronista en la ceniza', rec: 'El rastro empieza al sur. La ceniza lo guarda todo, menos los secretos.', d: [
      [['voz', 'Huellas de subida. Botas pequeñas y paso decidido. Cada diez pasos, una mancha de tinta.']],
      [['voz', 'Los restos de una noche al raso. Dos piedras para sentarse: una está gastada y la otra, intacta.']],
      [['voz', 'Huellas de bajada. No pesan. La ceniza está lisa por dentro.']]] },
    { t: 'vence', en: [0, 1], con: 'ascua', o: 'La capitana quiere ponerte a prueba: te espera en el patio del oeste', l: { n: 'La prueba de la capitana', o: 'Vence a la capitana Ascua', duelo: 'ascua' }, a: [
      ['ascua', 'Si el dragón te tumba, me toca a mí escribir la carta a tu casa. Odio escribir cartas.'],
      ['ascua', 'Así que primero me tumbas a mí. Si no puedes, bajas por donde has subido y todos cenamos caliente.']], d: [
      ['ascua', 'Vale. Ayúdame a levantarme, y que no lo vea la tropa.'],
      ['ascua', 'Sube, por el nordeste. Y escúchale antes de pegarle. Habla poco, y casi todo lo dice en serio.']] },
    { t: 'jefe', o: 'Sube a la guarida de Vharok el Viejo, al nordeste', rec: 'La guarida está al nordeste. Escúchale primero.' },
    { t: 'habla', con: 'ascua', o: 'Baja al Fortín Brasero', d: [
      ['ascua', 'Once años de puerta, y resulta que no estaba cerrada.'],
      ['olmo', 'La página está en blanco, salvo una línea: «El Silencio también fue una voz».'],
      ['olmo', 'Vharok vio escribir la primera página, y Alba subió a preguntarle quién la había escrito. El dragón le dijo la verdad: que no se acordaba. De quien escribe no se acuerda nadie.'],
      { c: 'c8', q: ['ascua', 'En la guarida hay huevos, y están tibios. El reglamento dice una cosa y yo pienso otra. ¿Tú qué dices?'], op: [
        ['Cuidadlos', [['ascua', 'Pondré guardia. De la buena, de la que lleva manta.']]],
        ['Que decida la montaña', [['ascua', 'Cerraré la puerta y miraré hacia otro lado. Se me da bien: once años de práctica.']]]] },
      ['olmo', 'No se la llevó el Silencio, {n}. El Silencio es ella.']] }] },

  { n: 'La última página', q: 'alba', d: 'Queda una página, y la lleva puesta quien se ha comido todas las historias.', p: [
    { t: 'habla', con: 'olmo', todos: 1, o: 'Habla con Olmo en el Último Faro', d: [
      ['olmo', 'Este es el último faro. No alumbra nada, porque al otro lado no hay nada que alumbrar.'],
      ['olmo', 'He estado pensando qué decirle. Llevo siete borradores, y en todos me corrige las comas.'],
      ['voz', 'Se oyen pasos en la escalera. Muchos pasos.'],
      ['candela', '¿Es aquí lo del fin del mundo? He traído pan.'],
      d => d.c0 ? ['candela', 'Y la canción, bordada. Que se atreva a comérsela, que lleva alfileres.'] : ['candela', 'Y a media aldea, que viene cantando por la escalera. Se les oye desde abajo.'],
      d => d.c1 ? ['rama', 'Vengo de ver a Madre Zarza. Me ha dado un esqueje «para la señora triste».'] : ['rama', 'Madre Zarza ya me llega por la rodilla. Ha dicho su primera palabra. Es «entonces».'],
      ['mar', 'Diecisiete barcos han dejado la luz encendida, por si hay que volver a oscuras.'],
      ['dorna', 'He venido yo sola. Alguien tenía que quedarse a contar los descansos.'],
      ['olmo', '¿Lo ves? Se lo voy a leer todo. Solo necesito que vuelvas a mirar ahí fuera. Al oeste hay huecos. Creo que son suyos.']] },
    { t: 'busca', en: [0, 1], cosa: 'hueco', o: 'Asómate a los huecos que dejó la cronista', rec: 'Los huecos están al oeste. No te caigas dentro. O cáete un poco, que es como se leen.', d: [
      [['voz', 'Un hueco con forma de silla. Te sientas. Desde aquí se ve el mundo entero, y nadie mira hacia arriba.']],
      [['voz', 'Un hueco con forma de carta. Iba dirigida «a quien lea». No la abrió nadie.']],
      [['voz', 'Un hueco con forma de abrazo. No sabrías decir cómo lo sabes.']]] },
    { t: 'caza', i: 1, n: 5, o: 'Despeja de sombras la escalera de la ciudadela', rec: 'Las sombras tapan la escalera. Antes eran gente apuntada a lápiz.' },
    { t: 'vence', en: [2, 1], con: 'olmo', o: 'Olmo va a leer la Crónica ante la puerta, al este: que no lo interrumpan', l: { n: 'Leer hasta el final', o: 'Aguanta 6 rondas mientras Olmo lee', ronda: 6, clave: 'olmo', olas: 3, eligen: 'c9' }, a: [
      ['olmo', 'La puerta se abre si alguien lee la Crónica entera en voz alta. Leo despacio, pero leo bien. Necesito un rato.'],
      { c: 'c9', q: ['olmo', 'Y necesito que no me coma nadie mientras tanto. ¿Quién se queda contigo?'], op: [
        ['Rama y la capitana Ascua', [['ascua', 'Un trabajo de puerta. Por fin algo que domino.']]],
        ['Zahir y Bruna', [['bruna', 'Tú lee, criatura. Aquí no se congela ni una palabra más.']]],
        ['Mar y Dorna', [['mar', 'Yo pongo la luz y ella los golpes. Llevamos toda la vida ensayando.']]]] },
      ['olmo', '«Página primera. Que venga el sol, que venga…».']], d: [
      ['olmo', '«…y el último faro se quedó encendido». Ya está. No me queda voz.'],
      ['voz', 'La puerta se abre sin hacer ruido.'],
      d => ['censo', d.c4 ? '{apodo}, presente. He apuntado a todo el que entra. Quiero que salgan los mismos.' : 'Próculo, presente. He apuntado a todo el que entra. Quiero que salgan los mismos.'],
      ['olmo', 'Entra tú. Yo no sabría pegarle. Y me parece que primero va a hacer falta.']] },
    { t: 'jefe', o: 'Entra a buscar a la cronista en el corazón de la ciudadela, al nordeste', rec: 'Está ahí dentro, al nordeste. Cuando acabe, dile su nombre.' },
    { t: 'habla', con: 'alba', o: 'Acércate a la mujer que está sentada en el faro', d: [
      ['voz', 'Donde estaba el Silencio hay una mujer sentada en el suelo, con los dedos manchados de tinta. Abre la boca. Hace mucho que no la usa.'],
      ['alba', 'No quería hacer daño. Quería saber cuánto tardaba alguien en darse cuenta de que faltaba algo.'],
      ['alba', 'Siete mil hojas. Apunté a quien pescaba, a quien se equivocaba, al gato. Una noche busqué mi nombre y no estaba. Me lo había dejado yo, claro. Pero tampoco lo había echado nadie de menos.'],
      { q: ['alba', 'Ya no lo recuerdo ni yo. ¿Tú lo sabes?'], op: [
        ['Aldrún', [['alba', 'Ese es el del mundo. Es bonito, pero me queda grande.']], 1],
        ['Elba', [['alba', 'Casi. Así me llama Olmo cuando está resfriado.']], 1],
        ['Alba', [['voz', 'Lo dices. Suena pequeño en una sala tan grande. Y entonces hay eco.']]]] },
      ['olmo', '¡Maestra! Te he dejado una coma mal puesta en la página treinta, para que tuvieras algo que corregir.'],
      ['alba', 'En la veintinueve, Olmo. Está en la veintinueve.'],
      d => d.c6 ? [['voz', 'Sacas la lana del bolsillo y acercas la frase a la llama del faro. «Te perdono», dice. Nadie sabe de quién era. Sirve igual.']] : [['bruna', 'Esto es de la puerta de mi posada. Va por su sexta persona.'], ['voz', '«Te perdono», dice el carámbano, y se derrite en su mano.']],
      d => d.c8 ? ['ascua', 'Yo no he visto a nadie. Aquí no hay ninguna cronista detenida. Circulen.'] : ['ascua', 'La capitana de la guardia hace constar que uno de los dragones se ha dormido encima de la detenida. Queda libre.'],
      { c: 'c10', q: ['alba', 'En la última página queda una línea. ¿Qué pongo?'], op: [
        ['«Lo escribió Alba»', [['alba', '«Lo escribió Alba. Lo hizo posible {n}». No discutas: en este libro mando yo.']]],
        ['Los nombres de quienes vinieron', [['alba', 'Todos. Candela, Rama, Mar, Dorna… Y {n}, arriba del todo y con letra grande. No cabe en una línea. Pues que no quepa.']]],
        ['«Continuará»', [['alba', '«Continuará. Pregunten por {n}». Es lo mejor que he escrito en años.']]]] },
      ['alba', 'Y ahora, fuera de aquí. Ve a hacer algo que valga la pena apuntar.']] }] },
];
