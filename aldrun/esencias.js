// Piezas de clase: legendarias que potencian los poderes de una sola clase. No toca la pantalla: se prueba en Node (tests/esencias.js).
// Lo que las hace especiales es su esencia: it.z, dos letras (la cifra es la clase; la letra, cuál de las suyas). Hay de dos tipos, según el sitio:
//   arma, casco, capa y reliquia: cada esencia cambia un poder concreto. Las ocho primeras valen para toda la clase; las otras doce, para una senda
//   amuleto, anillo, cinto y botas: piezas de conjunto, uno por senda, que premian llevar dos y llevar las cuatro
// La esencia se puede sacar de la pieza (se pierde la pieza y la esencia queda aprendida para siempre) e imprimir en cualquier legendaria, única o ancestral del mismo sitio. Las de conjunto se aprenden sitio a sitio. Al cambiar de pieza, va con quien la lleva
const SITIO_ESE = ['arma', 'casco', 'capa', 'reliquia'], SITIO_CONJ = ['amuleto', 'anillo', 'cinto', 'botas'], LETRA_ESE = 'abcdefghijklmnopqrstuvw', CON_ESENCIA = 3; // CON_ESENCIA: la calidad más baja que admite una
// Una por línea: nombre | poder | lo que le hace. Los sitios se turnan: arma, casco, capa y reliquia. Primero ocho de la clase y luego cuatro de cada senda. No se puede cambiar el orden: es lo que se guarda
//   f fuerza % · a área · r alcance · c recarga · p PA · u usos por turno · g recurso · k crítico % · l robo de vida %
//   e escudo propio, en % de vida · h cura propia, en % de vida · E escudo a quien lo recibe · H cura de más · d daño propio % · D daño que da % · R resistencia que da % · v esquiva propia %
//   j empuja · t atrae · n quita PA · q quita PM · b rebota en otro enemigo · s salta a otro aliado · G deja un glifo · +estado lo pone · x:poder:% el siguiente poder sale más fuerte · o:poder:n adelanta su recarga
const ESENCIAS = {
  baluarte: `Filo de la Cantera|Tajo de montaña|f20;+expuesto
Yelmo del Primer Muro|Muralla|f30;c1
Capa del Adalid|Estandarte|a1;c1
Escudo de Ida y Vuelta|Escudo volador|f25;r2
Quiebrapuertas|Martillo de guerra|f20;c1
Frente de Carnero|Embestida|f40;e3
Manto del Titán|Salto de titán|f15;G12
Sello de los Juramentos|Pacto de armas|r2;R8
Brazo de Represalia|Represalia|f12;x:Losa:20
Voz de Trueno|Grito de guerra|e2
Manto del Temblor|Terremoto|f25;a1
Última Piedra|Fortaleza|f25;h2
Martillo del Alba|Martillo de luz|f35;x:Luz guardiana:20
Halo de la Vigilia|Cadena de luz|f25;c1
Hábito del Templo|Escudo de fe|f30;c1
Cáliz de la Guardia|Luz guardiana|f10;E6
Sentencia de Piedra|Juicio|f25;k15
Máscara de Ira|Ira justa|c1;g1
Torbellino de Acero|Remolino de acero|f20;a1
Cuña de Basalto|Ola de piedra|f35;x:Juicio:20`,
  saeta: `Arco de Tejo Viejo|Flecha certera|f12;b9
Capucha del Halcón|Señalar presa|f30;u1
Nube de Plumas|Lluvia de flechas|a1;+sangrado
Carcaj sin Fondo|Doble disparo|f20;g1
Cuerda Tensa|Flecha perforante|f30;k10
Visor de Ámbar|Ojo de águila|c1;g1
Pies de Corzo|Salto evasivo|r1;v15
Punta Traviesa|Flecha rebotante|f30;c1
Aguja del Norte|Disparo al corazón|f25;k15
Ojo que No Parpadea|Apuntar|c1;d8
Manto de Espectro|Flecha fantasma|f35;r2
Astrolabio Roto|Cometa del norte|f30;c1
Lanzabombas|Flecha bomba|f30;r1
Gafas de Polvorín|Detonar|f35
Capa Chamuscada|Onda expansiva|f50;c1
Barril de Repuesto|Campo de pólvora|f30;a1
Arco de Luna Nueva|Flecha de escarcha|f30;x:Flecha de rocío:20
Tocado de la Vigía|Flecha balsámica|f35;E8
Velo del Estanque|Lluvia de luna|f20;a1
Cuenco de Rocío|Flecha de rocío|f10;s8`,
  filo: `Colmillos Gemelos|Tajo doble|f22;g1
Embozo del Callejón|Golpe bajo|f60;c1
Retal de Medianoche|Paso sombrío|r2;c1
Bolsa de Cuchillos|Abanico de cuchillos|f20;a1
Daga con Nombre|Puñalada|f18;l8
Sonrisa Afilada|Golpe de gracia|f25;c1
Humo Cosido|Desvanecerse|c1;h6
Dedal del Lanzador|Daga arrojadiza|f20;u1
La Última Visita|Degollar|f25;k15
Pico de Cuervo|Caída del cuervo|f40;c1
Luto Riguroso|Hora de la caza|c1;g1
Lista de Encargos|Marca de muerte|c1;+expuesto
Aguijón|Daga emponzoñada|f40;u1
Careta de Médico|Fiebre|f40;c1
Miasma|Nube tóxica|f30;a1
Alambique Negro|Colapso|f25;r2
Sable de Salón|Contradanza|f25;v6
Antifaz Burlón|Burla|a1;v10
Cola de Vestido|Baile de máscaras|f35;c1
Carné de Baile|Reverencia|f40;h2`,
  piromante: `Vara de Yesquero|Chispa|f12;+quemado
Corona de Ascuas|Combustión|f25;r1
Cola de Fuego|Llamarada|f18;a1
Cerilla Eterna|Círculo ígneo|f20;a1
Garganta de Dragón|Lengua de dragón|f25;+quemado2
Mirada de Volcán|Erupción|f15;G11
Hollín Bendito|Cortina de humo|f30;c1
Trozo de Cielo|Meteoro|f22;c1
Sol de Bolsillo|Sol en miniatura|f30;r1
Cejas Quemadas|Yesca|c1;+expuesto
Manto del Mediodía|Llamarada solar|f35;a1
Mecha Larga|Propagar|f55;+quemado
Nudillos de Lava|Puño de lava|f35;e2
Cráter|Rugido del volcán|a1;+quemado
Piel de Basalto|Coraza de magma|f15;h2
Gota de Obsidiana|Colada|f20;+quemado
Báculo del Alba Roja|Llama tibia|f10;s8
Cresta de Fénix|Fuego purificador|f30;c1
Plumaje Caliente|Ala protectora|f10;a1
Huevo Templado|Ascuas de vida|f10;a1`,
  savia: `Vara de Girasol|Espina solar|f20;r1
Diadema de Rocío|Rocío|f15;r1
Hojas de Otoño|Corteza|f30;c1
Maceta Cantarina|Injerto|f25;r1
Tijera de Podar|Pétalos cortantes|f20;a1
Corona de Raíces|Raíces|f35;c1
Enredo|Enredadera|f20;a1
Saco de Esporas|Hongo explosivo|f35;c1
Regadera de Plata|Florecer|f25;r1
Guirnalda|Miel|f30;c1
Falda de Pétalos|Rosaleda|f20;a1
Semillero|Jardín|f20;a1
Garra de Espino|Zarpazo de espino|f35;e3
Cabeza de Zarza|Abrazo de zarzas|a1;e3
Lomo de Erizo|Coraza de espinas|f25;c1
Nudo de Raíces|Latigazo circular|f30;c1
Hoz Marchita|Marchitar|f30;r2
Velo de Moscas|Enjambre|f35;b9
Moho|Esporas|f25;a1
Fruto Negro|Savia negra|f30;l10`,
  domador: `Látigo de Nueve Nudos|Latigazo|f20;r1
Cabeza de Lobo|Llamar al lobo|f30;c1
Piel de la Manada|Manada cerrada|f25;a1
Silbato de Hueso|¡Ataca!|f30;r2
Lanza de Colmillo|Lanzada|f28;r1
Cuernos de Estampida|Estampida|f20;+debilitado
Zurrón de Cecina|Carne fresca|f30;E10
Collar Ancestral|Bestia ancestral|f25;c2
Fauces|Dentellada|f25;k15
Hocico Manchado|Rastro de sangre|f40;c1
Lomo Plateado|Aullido|c1;D10
Uña de Tigre|Presa fácil|f30;r1
Pezuña|Pisotón|f35;a1
Testa de Tricornio|Llamar al tricornio|f25;c1
Lomera|Lomo de hierro|f25;h2
Cencerro|Rugido|a1;e3
Cayado del Chamán|Luz ancestral|f10;s8
Máscara de Abuelo|Canto de los ancestros|f20;a1
Plumas de Lluvia|Lluvia de la selva|f18;a1
Tótem Viajero|Tótem de la luna|f25;c1`,
  cronista: `Minutera|Aguja|f20;r1
Lente de Precisión|Segundero|f25;u1
Faldón de las Horas|Salto temporal|r2;c1
Arena Fina|Reloj de arena|f25;a1
Plomada|Péndulo|f22;n1
Canas de Golpe|Envejecer|f30;c1
Prisa Ajena|Acelerar|r1;R8
Cuenta Atrás|Bomba de tiempo|c1;+expuesto
Filo de Ayer|Paradoja|f30;r1
Dos Caras|Reflejo roto|f30;u1
Manto Descosido|Grieta temporal|f15;G11
Nudo en el Tiempo|Bucle|f35;c1
Llave Maestra|Mazo de péndulo|f50;e2
Gorra de Taller|Contratiempo|f40;c1
Delantal de Grasa|Sincronía|f30;a1
Caja de Repuestos|Repuestos|f35;a1
Segunda Oportunidad|Instante perfecto|f5;s6
Frente Despejada|Rebobinar|f10;r2
Pompa de Cristal|Burbuja de tiempo|f25;r1
Hilo y Aguja|Parche|f15;E6`,
  sanguino: `Tronchahuesos|Hachazo|f12;+sangrado
Frontal de Hierro|Cabezazo|f40;e2
Pellejo Curtido|Piel de cicatrices|f30;c1
Gancho Oxidado|Gancho de carne|f35;r1
Media Hacha|Hacha arrojadiza|f25;b9
Boca Abierta|Sed|f18;l10
Rueda Roja|Remolino|f18;a1
Cubierto de Plata|Festín|f22;c1
El Fin de la Discusión|Ejecución|f25;k15
Sin Frenos|Golpe temerario|f30;l8
Trapo Rojo|Rabia ciega|f30;c1
Nervio Vivo|Frenesí|c1;d6
Dentadura|Mordisco profundo|f28;e3
Corona Reseca|Reto de sangre|a1;h3
Costra Vieja|Coágulo|f25;c1
Copa Llena|Transfusión forzada|f22;l15
Lanceta|Sanguijuela|f30;x:Donar sangre:20
Sien Palpitante|Pulso|f40;l10
Aguacero Tibio|Lluvia carmesí|f20;a1
Vena Abierta|Plasma|f20;a1`,
  tahur: `Baraja Marcada|Carta marcada|f12;b9
Cara de Póquer|Póquer|f20;c1
Mangas Anchas|Barajar|g1;v8
Moneda de Dos Caras|Cara o cruz|f28;g1
Dardo de Feria|Dardo trucado|f28;r1
Visera Verde|Ruleta|f25;c1
Forro Secreto|Lluvia de naipes|f22;c1
Dados de Plomo|Dados cargados|f18;a1
Naipe de Acero|Escalera de color|f25;r1
Sombrero Ladeado|Corte de baraja|f35;u1
As Cosido|As en la manga|c1;d8
Petardo de Corazones|Carta explosiva|f30;a1
Bastón con Truco|Empujón tonto|f40;v6
Nariz Postiza|¡Aquí estoy!|a1;e3
Telón de Naipes|Cortina de cartas|f25;c1
Caja de Doble Fondo|Trile|f35;e2
Rastrillo de Oro|Carta de corazones|f10;s8
Pajarita|Ronda de la casa|f20;a1
Chaleco del Crupier|Cubrir la apuesta|f30;c1
Bote de Propinas|Propina|f25;u1`,
  runico: `Pluma de Hierro|Trazo|f12;G9
Dedos Manchados|Glifo de poder|f18;a1
Pergamino al Viento|Paso de tinta|r2;c1
Lacre|Sello protector|f30;r1
Raspador|Tachón|f25;+expuesto
Ceño Fruncido|Tilde|f35;u1
Hoja Doblada|Runa de arrastre|f32;r1
Tintero Grande|Gran glifo|f18;c1
Estilete de Fuego|Columna rúnica|f25;a1
Buena Letra|Glifo encadenado|f30;r1
Página Quemada|Firma de fuego|f25;a1
Hambre de Tinta|Glifo voraz|f30;a1
Cincel|Golpe de losa|f35;e3
Cabeza de Piedra|Runa de desafío|a1;h2
Muro Portátil|Muro de runas|f25;h2
Compás de Cantero|Círculo de guardia|f20;a1
Pluma de Cisne|Verso reparador|f10;s8
Gafas de Leer|Nota al margen|f32;r1
Margen en Blanco|Borrar|f35;c1
Glifo de Cuna|Glifo de vida|f22;r1`,
};
// Conjuntos de senda, en el orden de las sendas de cada clase. de: con lo que se nombran sus piezas («Anillo del Alba»); dos: los poderes que suben con dos piezas y cuánto; cuatro: [nombre, texto, ganchos] con las cuatro
const unaRonda = (f, u, k) => u.mem[k] === f.round ? false : (u.mem[k] = f.round, true), cuentaEse = (u, k, n) => (u.mem[k] = (u.mem[k] || 0) + 1) % n === 0; // una vez por ronda, y una de cada n veces
const curaAlguien = c => c.sp.fx.some(q => q.k === 'heal' || q.k === 'est' && EST[q.id].hot), primerRival = (u, c) => c.hit.find(w => !w.dead && w.side !== u.side), mias = (f, u) => f.units.filter(w => w.owner === u && !w.dead).length, sobreGlifo = (f, u, w) => f.zones.some(z => z.owner === u && z.z === 'glyph' && dist(z, w) <= z.n);
const CONJ_CLASE = {
  baluarte: [
    { de: 'de la Cordillera', dos: [10, 'Represalia', 'Losa', 'Choque de titanes'], cuatro: ['Nadie pasa', 'Cada poder que provoque le da un escudo del 1,5 % de su vida por enemigo provocado, hasta tres.', { lanza(f, u, c) { if (!c.sp.fx.some(q => q.id === 'provocado')) return; const n = Math.min(3, c.hit.filter(w => w.side !== u.side).length); if (n) f.shield(u, u.mhp * .015 * n, 2, null); } }] },
    { de: 'del Alba', dos: [15, 'Luz guardiana', 'Cadena de luz', 'Escudo de fe'], cuatro: ['Luz que sobra', 'Su primera cura de cada ronda pone además un escudo a quien esté más herido.', { lanza(f, u, c) { if (!curaAlguien(c) || !unaRonda(f, u, 'z_alb')) return; f.escuda(u, f.masHerido(u) || u, 1.3, 2); } }] },
    { de: 'del Retador', dos: [25, 'Estocada baja', 'Quebrantahuesos', 'Remolino de acero'], cuatro: ['Última palabra', 'Al gastar 4 de Honor o más de una vez, golpea otra vez al mismo enemigo.', { lanza(f, u, c) { const w = primerRival(u, c); if (c.gastado > 3 && w) f.pega(u, w, 2.2); } }] },
  ],
  saeta: [
    { de: 'del Cazador Quieto', dos: [25, 'Flecha fantasma', 'Tiro al tobillo', 'Flecha del vendaval'], cuatro: ['Dos en la cuerda', 'Uno de cada cuatro poderes con los que alcance a un enemigo dispara una segunda flecha.', { lanza(f, u, c) { const w = primerRival(u, c); if (w && cuentaEse(u, 'z_caz', 4)) f.pega(u, w, 2.6); } }] },
    { de: 'de la Traca', dos: [25, 'Flecha bomba', 'Salva incendiaria', 'Onda expansiva'], cuatro: ['Traca final', 'Al Detonar, todos los enemigos Quemados a 8 casillas reciben otro golpe.', { lanza(f, u, c) { if (c.sp.n === 'Detonar') for (const w of f.enemigos(u, 8)) if (!f.over && f.est(w, 'quemado')) f.pega(u, w, 1.3); } }] },
    { de: 'de la Luna Llena', dos: [15, 'Flecha de rocío', 'Flecha balsámica', 'Luz de guardia'], cuatro: ['Luna doble', 'Uno de cada tres poderes que curan cura además a quien esté más herido.', { lanza(f, u, c) { if (!curaAlguien(c) || !cuentaEse(u, 'z_lun', 3)) return; const w = f.masHerido(u); if (w) f.cura(u, w, 2); } }] },
  ],
  filo: [
    { de: 'del Sicario', dos: [25, 'Caída del cuervo', 'Garrote', 'Abrir la guardia'], cuatro: ['Trabajo limpio', 'La primera vez que tumba a un enemigo en su turno recupera 2 PA y gana 2 de Combo.', { mata(f, u) { if (f.cur !== u || !unaRonda(f, u, 'z_sic')) return; f.pa(u, 2); f.gana(u, 2); } }] },
    { de: 'del Boticario', dos: [25, 'Daga emponzoñada', 'Frasco de ácido', 'Nube tóxica'], cuatro: ['Se pega', 'Una vez por ronda, al golpear a alguien con 3 de Veneno o más, contagia 2 a los enemigos a 3 casillas.', { golpe(f, u, c) { const w = c.w; if (!w || w.side === u.side || f.est(w, 'veneno') < 3 || !unaRonda(f, u, 'z_bot')) return; for (const q of f.enemigos(u)) if (q !== w && dist(q, w) <= 3) f.pon(u, q, 'veneno', 2); } }] },
    { de: 'de la Comparsa', dos: [20, 'Contradanza', 'Zancadilla', 'Baile de máscaras'], cuatro: ['Al compás', 'Al esquivar un golpe gana 1 de Combo, y la primera vez de cada ronda contesta con otro.', { esquivo(f, u, c) { f.gana(u, 1); if (c.src && !c.src.dead && c.src.side !== u.side && unaRonda(f, u, 'z_com')) f.pega(u, c.src, 1.3); } }] },
  ],
  piromante: [
    { de: 'del Sol Caído', dos: [25, 'Dardo ardiente', 'Cerco de llamas', 'Cadena de incendios'], cuatro: ['Todo arde', 'Hace un 4 % más de daño por cada Quemado que lleve encima su objetivo.', { dano: (f, u, c) => c.w ? 4 * f.est(c.w, 'quemado') : 0 }] },
    { de: 'del Cráter', dos: [15, 'Puño de lava', 'Cadena de obsidiana', 'Suelo fundido'], cuatro: ['Lava bajo la piel', 'El primer golpe que recibe en cada ronda deja a quien lo da con 2 de Quemado y le pone un escudo del 3 % de su vida.', { herido(f, u, c) { if (!c.src || c.src.dead || c.src.side === u.side || !unaRonda(f, u, 'z_cra')) return; f.pon(u, c.src, 'quemado', 2); f.shield(u, u.mhp * .03, 2, null); } }] },
    { de: 'del Nido Ardiente', dos: [12, 'Llama tibia', 'Soplo cálido', 'Ala protectora'], cuatro: ['Calor de hogar', 'Su primera cura de cada ronda deja Regeneración a todo el grupo a 4 casillas.', { lanza(f, u, c) { if (curaAlguien(c) && unaRonda(f, u, 'z_nid')) for (const w of f.aliados(u, 4)) f.pon(u, w, 'regeneracion', 1); } }] },
  ],
  savia: [
    { de: 'del Huerto', dos: [15, 'Florecer', 'Miel', 'Pétalo veloz'], cuatro: ['Lo que da la tierra', 'Al empezar su turno gana 1 semilla y cura a quien esté más herido.', { turno(f, u) { f.gana(u, 1); const w = f.masHerido(u); if (w) f.cura(u, w, 1.1); } }] },
    { de: 'del Matorral', dos: [20, 'Zarpazo de espino', 'Tirón de raíces', 'Latigazo circular'], cuatro: ['Quien se acerca, sangra', 'Al empezar su turno, los enemigos a 2 casillas quedan con 1 de Sangrado y gana un escudo del 1,5 % de su vida por cada uno, hasta cuatro.', { turno(f, u) { const l = f.enemigos(u, 2); for (const w of l) f.pon(u, w, 'sangrado', 1); if (l.length) f.shield(u, u.mhp * .015 * Math.min(4, l.length), 2, null); } }] },
    { de: 'del Pantano', dos: [25, 'Enjambre', 'Savia negra', 'Esporas'], cuatro: ['Raíz hambrienta', 'Al tumbar a un enemigo pone su Semilla parásita en los dos más cercanos.', { mata(f, u, c) { for (const w of f.enemigos(u).filter(q => q !== c.w).sort((a, b) => dist(a, c.w) - dist(b, c.w)).slice(0, 2)) f.pon(u, w, 'parasito', 1); }, dano: (f, u, c) => c.w && f.est(c.w, 'parasito') ? 9 : 0 }, ' A quien ya la tenga le hace un 9 % más de daño.'] },
  ],
  domador: [
    { de: 'de la Jauría', dos: [30, 'Garra y colmillo', 'Presa fácil', 'Dentellada'], cuatro: ['Cazar en grupo', 'Sus bestias pegan un 30 % más. Él hace un 6 % más de daño por cada compañero o bestia a 2 casillas de su objetivo, hasta un 18 %.', { invoca: (f, u, c) => { c.w.du *= 1.3; }, dano: (f, u, c) => c.w ? Math.min(18, 6 * f.units.filter(w => !w.dead && w !== u && w.side === u.side && dist(w, c.w) <= 2).length) : 0 }] },
    { de: 'del Rebaño', dos: [20, 'Pisotón', 'Testuz', 'Embestida pareja'], cuatro: ['Hombro con hombro', 'Recibe un 3 % menos de daño por cada bestia suya en pie, hasta un 9 %.', { recibe: (f, u) => Math.min(9, 3 * mias(f, u)) }] },
    { de: 'de los Ancestros', dos: [15, 'Agua de manantial', 'Luz ancestral', 'Espíritu guardián'], cuatro: ['Voces amigas', 'Al empezar su turno, cada invocación suya, hasta tres, cura a quien esté más herido.', { turno(f, u) { for (let i = Math.min(3, mias(f, u)); i > 0; i--) { const w = f.masHerido(u); if (w) f.cura(u, w, .8); } } }] },
  ],
  cronista: [
    { de: 'de la Hora Rota', dos: [25, 'Reflejo roto', 'Línea paralela', 'Desgarro del tiempo'], cuatro: ['Otra vez', 'Uno de cada cuatro poderes con los que alcance a un enemigo se repite con menos fuerza, y adelanta un turno la recarga de los demás.', { lanza(f, u, c) { const w = primerRival(u, c); if (!w || !cuentaEse(u, 'z_hor', 4)) return; f.pega(u, w, 2); for (const k in u.cds) f.cd(u, k, 1); } }] },
    { de: 'del Engranaje', dos: [25, 'Contratiempo', 'Mazo de péndulo', 'Repuestos'], cuatro: ['Todo encaja', 'El primer poder que use sobre un compañero en cada ronda le da un 8 % más de daño durante 2 turnos y le devuelve 1 de Arena.', { lanza(f, u, c) { const w = c.hit.find(q => q.side === u.side && q !== u && !q.dead); if (!w || !unaRonda(f, u, 'z_eng')) return; f.mejora(u, w, 'dp', 8, 2); f.gana(u, 1); } }] },
    { de: 'del Reloj Parado', dos: [6, 'Instante perfecto', 'Parche', 'Rebobinar'], cuatro: ['Tiempo de sobra', 'Una vez por ronda, cuando un compañero baje de un tercio de su vida, lo cura al instante.', { aliado(f, u, c) { const w = c.w; if (!w || w.dead || w.hp <= 0 || w.hp > w.mhp / 3 || !unaRonda(f, u, 'z_par')) return; f.cura(u, w, .8); } }] },
  ],
  sanguino: [
    { de: 'del Matarife', dos: [25, 'Sangría', 'Golpe temerario', 'Crujir huesos'], cuatro: ['Verlo todo rojo', 'Con menos de media vida hace un 20 % más de daño.', { dano: (f, u) => u.hp < u.mhp / 2 ? 20 : 0 }] },
    { de: 'de la Costra', dos: [20, 'Mordisco profundo', 'Transfusión forzada', 'Baño de sangre'], cuatro: ['Nada se pierde', 'Al acabar su turno gana un escudo del 9 % de la vida que le falte.', { fin(f, u) { if (u.hp < u.mhp) f.shield(u, (u.mhp - u.hp) * .09, 2, null); } }] },
    { de: 'del Donante', dos: [18, 'Pulso', 'Sanguijuela', 'Plasma'], cuatro: ['Siempre queda algo', 'Cada poder que pague con su vida le devuelve un 3 % de ella.', { lanza(f, u, c) { if (u.hp < u.mhp && (c.sp.n === 'Donar sangre' || c.sp.fx.some(q => q.k === 'cost'))) f.heal(u, u.mhp * .03, null, { sec: 1 }); } }] },
  ],
  tahur: [
    { de: 'del Tramposo', dos: [25, 'Corte de baraja', 'Mano sucia', 'Carta explosiva'], cuatro: ['Una carta de más', 'Su primer crítico de cada ronda golpea otra vez y le da 1 carta.', { golpe(f, u, c) { if (!c.crit || !c.w || c.w.dead || c.w.side === u.side || !unaRonda(f, u, 'z_tra')) return; f.gana(u, 1); f.pega(u, c.w, 1.8); } }] },
    { de: 'del Charlatán', dos: [22, 'Empujón tonto', 'Cortina de cartas', 'Farol maestro'], cuatro: ['Nunca estuvo ahí', 'La primera vez que esquiva en cada ronda recupera un 4 % de su vida y deja Debilitado a quien le atacó.', { esquivo(f, u, c) { if (!unaRonda(f, u, 'z_cha')) return; if (u.hp < u.mhp) f.heal(u, u.mhp * .04, null, { sec: 1 }); if (c.src && !c.src.dead && c.src.side !== u.side) f.pon(u, c.src, 'debilitado', 1); } }] },
    { de: 'de la Banca', dos: [15, 'Carta de corazones', 'Propina', 'Cubrir la apuesta'], cuatro: ['La banca gana', 'Si acaba su turno con 3 cartas o más, pone un escudo a quien esté más herido.', { fin(f, u) { if (u.rec > 2) f.escuda(u, f.masHerido(u) || u, 1.4, 2); } }] },
  ],
  runico: [
    { de: 'del Margen Quemado', dos: [25, 'Glifo encadenado', 'Chispa escrita', 'Firma de fuego'], cuatro: ['Entre líneas', 'Hace un 16 % más de daño a quien esté sobre uno de sus glifos.', { dano: (f, u, c) => c.w && sobreGlifo(f, u, c.w) ? 16 : 0 }] },
    { de: 'del Templo', dos: [20, 'Golpe de losa', 'Piedra de sostén', 'Runa de anclaje'], cuatro: ['Tierra firme', 'Sobre uno de sus glifos recibe un 10 % menos de daño.', { recibe: (f, u) => sobreGlifo(f, u, u) ? 10 : 0 }] },
    { de: 'del Escritorio', dos: [15, 'Verso reparador', 'Nota al margen', 'Sello de tinta'], cuatro: ['Posdata', 'Uno de cada tres poderes que curan cura además a quien esté más herido y le quita un mal.', { lanza(f, u, c) { if (!curaAlguien(c) || !cuentaEse(u, 'z_esc', 3)) return; const w = f.masHerido(u); if (w) { f.limpia(w, 1); f.cura(u, w, 1.4); } } }] },
  ],
};

// ---- De la línea a lo que hace: por cada marca, cómo cambia el poder y cómo se cuenta ----
const masFx = f => s => ({ fx: [...s.fx, f] }), MARCAS_ESE = {
  f: [(s, v) => ({ fx: s.fx.map(q => q.k === 'fn' && !conFuerza(q) ? { ...q, ...fnFuerte(q, 1 + v / 100) } : masFuerza(q, 1 + v / 100)) }), v => `+${v} % de fuerza`],
  a: [(s, v) => s.a ? { a: [s.a[0], s.a[1] + v] } : { fx: s.fx.map(q => q.k === 'zone' ? { ...q, n: q.n + v } : q) }, v => `+${v} de área`],
  r: [(s, v) => ({ r: [s.r[0], s.r[1] + v] }), v => `+${v} de alcance`],
  c: [(s, v) => ({ cd: Math.max(1, s.cd - v) }), v => `−${v} de recarga`],
  p: [(s, v) => ({ ap: Math.max(1, s.ap - v) }), v => `−${v} PA`],
  u: [(s, v) => ({ pt: s.pt + v }), () => 'un uso más por turno'],
  g: [(s, v) => ({ gana: (s.gana || 0) + v }), (v, c) => `+${v} de ${c.rec.n}`],
  k: [(s, v) => ({ cri: (s.cri || 0) + v }), v => `+${v} % de crítico`],
  l: [(s, v) => ({ fx: s.fx.map(q => q.k === 'dmg' ? { ...q, ls: Math.round(((q.ls || 0) + v / 100) * 100) / 100 } : q) }), v => `devuelve como vida un ${v} % del daño`],
  e: [(s, v) => masFx(SHV(v, 2, ME))(s), v => `da a quien lo usa un escudo del ${v} % de su vida`],
  h: [(s, v) => masFx(HV(v, ME))(s), v => `cura a quien lo usa un ${v} % de su vida`],
  E: [(s, v) => masFx(SH(v / 10, 2))(s), () => 'pone además un escudo'],
  H: [(s, v) => masFx(H(v / 10))(s), () => 'cura además un poco'],
  d: [(s, v) => masFx(B('dp', v, 2, ME))(s), v => `quien lo usa hace un ${v} % más de daño durante 2 turnos`],
  D: [(s, v) => masFx(B('dp', v, 2))(s), v => `quien lo recibe hace un ${v} % más de daño durante 2 turnos`],
  R: [(s, v) => masFx(B('res', v, 2))(s), v => `quien lo recibe gana un ${v} % de resistencia durante 2 turnos`],
  v: [(s, v) => masFx(B('eva', v, 1, ME))(s), v => `+${v} % de esquiva hasta el próximo turno`],
  j: [(s, v) => masFx(PUSH(v))(s), v => `empuja ${v}`],
  t: [(s, v) => masFx(PULL(v))(s), v => `atrae ${v}`],
  n: [(s, v) => masFx(RPA(v))(s), v => `quita ${v} PA`],
  q: [(s, v) => masFx(RPM(v))(s), v => `quita ${v} PM`],
  b: [(s, v) => masFx(REBOTA(1, 4, v / 10))(s), () => 'rebota en otro enemigo cercano'],
  s: [(s, v) => masFx(SALTA_CURA(1, 5, v / 10))(s), () => 'salta a otro compañero herido'],
  G: [(s, v) => masFx(ZONE('glyph', 1, 2, [D('*', v / 10)]))(s), () => 'deja un glifo que hace daño durante 2 turnos'],
};
const leeMarcas = t => t.split(';').map(m => { if (m[0] === '+') { const [, id, n] = m.match(/^\+([a-z]+)(\d?)$/); return { k: '+', id, n: +n || 1 }; } if (m[1] === ':') { const [k, otro, v] = m.split(':'); return { k, otro, v: +v }; } return { k: m[0], v: +m.slice(1) }; });
const cambiaPoder = (s, ms) => { let o = { ...s, ese: 1 }; for (const m of ms) if (m.k === '+') o.fx = [...o.fx, PON(m.id, m.n)]; else if (MARCAS_ESE[m.k]) o = { ...o, ...MARCAS_ESE[m.k][0](o, m.v) }; return o; }; // el orden cuenta: la fuerza va primero y no toca lo que añade la propia esencia
const cuentaMarca = (m, c) => m.k === '+' ? `pone ${m.n} de ${EST[m.id].n}` : m.k === 'x' ? `el siguiente «${m.otro}», un ${m.v} % más fuerte` : m.k === 'o' ? `adelanta ${m.v > 1 ? m.v + ' turnos' : 'un turno'} la recarga de «${m.otro}»` : MARCAS_ESE[m.k][1](m.v, c), listaY = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0] || '';
function ganchosEse(p, ms, k) { // lo que no cabe en el propio poder: que el siguiente salga más fuerte o que otro se adelante
  const g = {}, x = ms.find(m => m.k === 'x'), o = ms.find(m => m.k === 'o'); if (!x && !o) return g; const listo = (f, u, c) => x && c.sp && c.sp.n === x.otro && u.mem[k] && f.round - u.mem[k] < 2 ? x.v : 0;
  g.lanza = (f, u, c) => { if (c.sp.n === p) { if (x) u.mem[k] = f.round; if (o) f.cd(u, o.otro, o.v); } else if (x && c.sp.n === x.otro) u.mem[k] = 0; }; if (x) { g.dano = listo; g.cura = listo; } return g;
}
const claseEse = z => CLASSES[+z[0]], letraEse = z => LETRA_ESE.indexOf(z[1]), esConjunto = z => letraEse(z) > 19, sendaEse = z => { const i = letraEse(z); return i > 19 ? i - 20 : i > 7 ? (i - 8) / 4 | 0 : -1; }, sitiosEse = z => esConjunto(z) ? SITIO_CONJ : [SITIO_ESE[letraEse(z) % 4]];
const FICHAS_ESE = new Map();
function esencia(z) { // { z, cls, esp: senda o −1, n, poder, d, hech, ganchos… } o, si es de conjunto, { …, de, dos, cuatro }
  let q = FICHAS_ESE.get(z); if (q) return q; const c = claseEse(z), i = letraEse(z), esp = sendaEse(z);
  if (i > 19) { const S_ = CONJ_CLASE[c.id][esp], [v, ...ps] = S_.dos, [n, d, g, mas = ''] = S_.cuatro; q = { z, cls: c.id, esp, conj: 1, de: S_.de, n: 'Conjunto ' + S_.de, dos: { n: '', d: `${listaY(ps)}: +${v} % de fuerza.`, ps, hech: Object.fromEntries(ps.map(p => [p, s => cambiaPoder(s, [{ k: 'f', v }])])) }, cuatro: { n, d: d + mas, ...g } }; }
  else { const [n, poder, t] = ESENCIAS[c.id].split('\n')[i].split('|'), ms = leeMarcas(t); q = { z, cls: c.id, esp, n, poder, ms, d: `${poder}: ${listaY(ms.map(m => cuentaMarca(m, c)))}.`, hech: { [poder]: s => cambiaPoder(s, ms) }, ...ganchosEse(poder, ms, 'z_' + z) }; }
  FICHAS_ESE.set(z, q); return q;
}
const okEsencia = (z, it) => typeof z === 'string' && z.length === 2 && !!claseEse(z) && letraEse(z) >= 0 && it.q >= CON_ESENCIA && !(especial(it) && especial(it).sinEse) && it.t > 0 && sitiosEse(z).includes(it.s) ? z : '';
const poderEse = z => { const q = esencia(z), c = CLS[q.cls]; return q.conj ? null : (q.esp < 0 ? c.sp : c.esp[q.esp].sp).find(s => s.n === q.poder); }, nivelEse = z => esConjunto(z) ? LV_SENDA : poderEse(z).lv;
const leVale = (z, h) => { const e = sendaEse(z); return claseEse(z).id === h.cls && h.lvl >= nivelEse(z) && (e < 0 || h.lvl >= LV_SENDA && (h.esp | 0) === e); }; // le sirve de verdad: es de su clase y de su senda, y ya sabe el poder
function conjuntoClase(h) { const n = {}; for (const s of SITIO_CONJ) { const it = h.eq && h.eq[s]; if (it && it.z && leVale(it.z, h)) n[it.z] = (n[it.z] || 0) + 1; } return Object.entries(n).map(([z, k]) => ({ z, k, q: esencia(z) }))[0] || null; }
const esenciasDe = h => SITIO_ESE.map(s => h.eq && h.eq[s]).filter(it => it && it.z && leVale(it.z, h)).map(it => esencia(it.z)), poderesEsencia = h => { const c = conjuntoClase(h); return [...esenciasDe(h), ...(c ? [c.k > 1 && c.q.dos, c.k > 3 && c.q.cuatro].filter(Boolean) : [])]; };
const nombreClase = it => { const q = esencia(it.z); return q.conj ? `${SLOTS[it.s].n} ${q.de}` : q.n; };

// ---- Cuánto valen para elegir equipo, en tanto por uno de lo que vale la pieza ----
const VALE_ESE = .1, valeEsencia = (it, h) => h && it.z && !esConjunto(it.z) && leVale(it.z, h) ? VALE_ESE : 0;
const valeConjClase = (eq, w) => { const h = w.h; if (!h) return 0; const c = conjuntoClase({ cls: h.cls, lvl: h.lvl, esp: h.esp, eq }); if (!c || c.k < 2) return 0; let t = 0; for (const s of SITIO_CONJ) if (eq[s]) t = Math.max(t, eq[s].t); return valorObjeto({ t, s: 'anillo', e: 'x', q: 3 }, w) * (c.k > 3 ? 1.5 : .55); };
const pasaEsencia = (de, a) => !!(de && a && de.z && !a.z && okEsencia(de.z, a)), conEsenciaDe = (it, p) => pasaEsencia(p, it) ? { ...it, z: p.z } : it; // al cambiar de pieza la esencia va con quien la lleva, si la nueva no trae la suya

// ---- El códice: las esencias aprendidas, para siempre. G.es = { c: una cifra por clase, con una marca por esencia; k: lo mismo con las piezas de conjunto, sitio a sitio; f: victorias seguidas sin que caiga ninguna } ----
const RACHA_ESE = 9, codice = () => G.es ||= { c: CLASSES.map(() => 0), k: CLASSES.map(() => 0), f: RACHA_ESE }, marcaEse = (z, s) => esConjunto(z) ? ['k', sendaEse(z) * 4 + SITIO_CONJ.indexOf(s)] : ['c', letraEse(z)]; // quien estrena el códice encuentra la primera en su próxima victoria
const sabeEse = (z, s) => { const [k, i] = marcaEse(z, s); return !!((G.es && G.es[k][+z[0]] || 0) >> i & 1); }, aprendeEse = (z, s) => { const [k, i] = marcaEse(z, s); codice()[k][+z[0]] |= 1 << i; }, POR_CLASE = 32; // de cada clase, 20 esencias sueltas y 12 piezas de conjunto
const unosEse = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; }, cuantasEse = i => G.es ? unosEse(G.es.c[i]) + unosEse(G.es.k[i]) : 0, todasEse = id => { const i = CLASSES.findIndex(c => c.id === id); return [...LETRA_ESE].map(l => i + l); };
function validaEse(o) { if (!o || typeof o !== 'object' || !Array.isArray(o.c)) return null; const l = (a, n) => CLASSES.map((_, i) => a && Number.isInteger(a[i]) && a[i] > 0 ? a[i] & (1 << n) - 1 : 0); return { c: l(o.c, 20), k: l(o.k, 12), f: Number.isInteger(o.f) ? Math.max(0, Math.min(RACHA_ESE, o.f)) : 0 }; }
const ensenaAlgo = it => !!it.z && !sabeEse(it.z, it.s);
function extraeEse(it) { const i = G.inv.indexOf(it); if (i < 0 || !ensenaAlgo(it)) return false; G.inv.splice(i, 1); aprendeEse(it.z, it.s); suma('ese'); return true; } // se pierde la pieza y se aprende lo que llevaba
const porExtraer = () => { const v = new Set(); return G.inv.filter(it => ensenaAlgo(it) && !sirveA(it).length && !(esConjunto(it.z) && grupo().some(h => leVale(it.z, h))) && !v.has(it.z + it.s) && v.add(it.z + it.s)); }; // las que enseñan algo nuevo y no le mejoran el equipo a nadie; las de un conjunto que alguien puede llevar tampoco, que de una en una no lucen
const costeImprimir = it => 40 + it.t * it.t * 12 + it.t * 60, puedeImprimir = (h, s, z) => { const it = h.eq[s]; return !!it && it.z !== z && !!okEsencia(z, it) && sabeEse(z, s) && G.gold >= costeImprimir(it); };
function imprimeEse(h, s, z) { if (!puedeImprimir(h, s, z)) return false; const it = h.eq[s]; G.gold -= costeImprimir(it); if (it.z) aprendeEse(it.z, s); it.z = z; suma('imp'); return true; } // la que hubiera no se pierde: queda aprendida

// ---- Cuándo sale una: siempre para la clase de alguien del grupo ----
const SUERTE_ESE = .07, SUERTE_ESE_JEFE = [.5, .8, 1];
function piezaClase(l, hs, rnd = Math.random, seguro = 0) { // l: nivel de quien la suelta; seguro: que potencie un poder que alguien ya usa
  const h = hs[rnd() * hs.length | 0], c = CLASSES.findIndex(q => q.id === h.cls), t = Math.max(1, TIERS.reduce((a, T, i) => T <= l + 2 ? i : a, 0)), e = sendaDe(h), saca = a => a[rnd() * a.length | 0], tiene = ([z, s]) => sabeEse(z, s) || G.inv.some(q => q.z === z && q.s === s) || G.heroes.some(q => q.eq[s] && q.eq[s].z === z);
  const con = si => [...LETRA_ESE].map(x => c + x).filter(si).flatMap(z => sitiosEse(z).map(s => [z, s])), suyas = con(z => leVale(z, h)), otras = con(z => sendaEse(z) >= 0 && sendaEse(z) !== (h.esp | 0) && nivelEse(z) <= h.lvl), todas = suyas.length && (seguro || rnd() < .88) ? suyas : otras.length ? otras : suyas; if (!todas.length) return null;
  const nuevas = todas.filter(q => !tiene(q)), de = nuevas.length && rnd() < .8 ? nuevas : todas, conj = de.filter(q => esConjunto(q[0])), solas = de.filter(q => !esConjunto(q[0])), [z, s] = saca(conj.length && (!solas.length || !seguro && rnd() < .35) ? conj : solas);
  return { t, s, e: rnd() < .88 ? (e ? e.el : CLS[h.cls].els[0]) : 'x', q: 3, z };
}
function sueltaClase(l, hs, jefe, dif = 0, k = 1, rnd = Math.random) { // al ganar un combate: una pieza o nada. A la décima victoria sin ninguna, sale seguro
  hs = hs.filter(h => h.lvl >= 5); if (l < 8 || !hs.length) return null; const C = codice(); if (C.f < RACHA_ESE && rnd() >= (jefe ? SUERTE_ESE_JEFE[dif] : SUERTE_ESE * k) * (1 + ventaja('clase', hs))) { C.f++; return null; } const it = piezaClase(l, hs, rnd, C.f >= RACHA_ESE); if (it) C.f = 0; return it;
}
const cartaEsencias = h => { const l = Object.keys(SLOTS).map(s => h.eq[s] && h.eq[s].z || '--'); return l.some(z => z !== '--') ? l.join('') : ''; }, ES_ESENCIAS = /^(?:\d[a-w]|--){8}$/, REGLAS_ESE = () => [ESENCIAS, CONJ_CLASE, MARCAS_ESE, unaRonda, cuentaEse, sobreGlifo, CON_ESENCIA].map(o => JSON.stringify(o, (k, v) => typeof v === 'function' ? String(v) : v) || String(o)); // para las cartas y para la firma de las reglas
