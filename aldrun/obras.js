// Objetos únicos: lo que solo sale de un taller. Hay uno por cada conjunto y sitio, con su nombre y un poder propio; mejores que lo legendario y nunca a la venta en la tienda, la forja o el botín.
// Una pieza única es como las demás, con calidad 4: { t conjunto, s sitio, e elemento, q: 4 }. El nombre y el poder salen de t y s, así que no ocupa más en la partida ni en las cartas
const UNICO = 4;
QUAL[UNICO] = { n: 'Único', c: '#3ff0c8', m: 1.65 };
const OBRAS = [null, // por conjunto: arma, casco, capa, amuleto, anillo, cinturón, botas y reliquia
  ['Colmillo Pícaro', 'Orejas de Guindilla', 'Cola Prestada', 'Llave del Gallinero', 'Anillo del Ladrón', 'Cinto de Siete Nudos', 'Pisa y Calla', 'Hocico de la Suerte'],
  ['Aspa Mayor', 'Harinero', 'Velamen Blanco', 'Grano de Oro', 'Piedra Solera', 'Correa del Molinero', 'Zuecos de la Era', 'Viento en Tarro'],
  ['Verdugona', 'Cabeza de Turba', 'Manto del Claro', 'Gota que Escucha', 'Aro de Raíz', 'Liana Paciente', 'Pasos de Rocío', 'Caracola del Bosque'],
  ['Rama Testaruda', 'Copa de Tejo', 'Umbría', 'Baya Prohibida', 'Cien Anillos', 'Corteza Vieja', 'Raíces Andantes', 'Nido Vacío'],
  ['Espina de Pez Luna', 'Escafandra', 'Resaca', 'Ojo de Pulpo', 'Nudo Marinero', 'Maroma', 'Pies de Espuma', 'Botella sin Mensaje'],
  ['Última Orden', 'Tricornio Hundido', 'Trapo de Abordaje', 'Medalla Robada', 'Promesa del Puerto', 'Talabarte', 'Patapalo', 'Brújula Terca'],
  ['Pico de la Abuela', 'Luz de Galería', 'Polvo y Gloria', 'Pepita Fea', 'Veta Cerrada', 'Arnés del Pozo', 'Botas de Derrumbe', 'Canario Valiente'],
  ['Atizador', 'Chimenea', 'Humareda', 'Ascua Dormida', 'Tizne', 'Fuelle', 'Suelas de Carbón', 'Farol sin Dueño'],
  ['Dicen que Corta', 'Rostro Borroso', 'Nadie', 'Nombre Perdido', 'Casi un Anillo', 'Niebla Atada', 'Orilla Falsa', 'Cucharón de la Vieja'],
  ['Caña Brava', 'Garza', 'Ala de Cigüeña', 'Croar de Medianoche', 'Trenza de Junco', 'Red Remendada', 'Zancos', 'Nana del Pantano'],
  ['Media Luna', 'Turbante del Sediento', 'Tormenta de Arena', 'Ojo de Oasis', 'Espejismo', 'Faja del Caravanero', 'Babuchas del Viento', 'Escorpión de Ámbar'],
  ['Cetro Mellado', 'Corona de Nadie', 'Sudario de Oro', 'Escarabajo Real', 'Sello de la Tumba', 'Vendas Eternas', 'Sandalias del Juicio', 'Vaso de los Suspiros'],
  ['Carámbano', 'Capucha del Yeti', 'Ventisca', 'Primer Copo', 'Huella Blanca', 'Cordada', 'Raquetas Viejas', 'Bola que no Nieva'],
  ['Diente de Glaciar', 'Yelmo de Cristal', 'Aurora', 'Lágrima Helada', 'Invierno Pequeño', 'Cincha de Hielo', 'Crampones', 'Corazón en Pausa'],
  ['Hifa', 'Sombrero Luminoso', 'Polen Nocturno', 'Semilla Inquieta', 'Corro de Brujas', 'Tallo Trenzado', 'Salto de Espora', 'Farolillo Vivo'],
  ['La que Crece', 'Mente Colmena', 'Telaraña Dorada', 'Voz de Abajo', 'Red sin Fin', 'Abrazo de Raíz', 'Pies en la Tierra', 'Memoria del Bosque'],
  ['Rescoldo', 'Cráneo de Tizón', 'Cielo Rojo', 'Chispa Testaruda', 'Aro Candente', 'Brasa Ceñida', 'Pisada de Lava', 'Urna del Volcán'],
  ['Garra de Vharok', 'Cuernos de Vharok', 'Ala de Vharok', 'Escama del Pecho', 'Ojo de Vharok', 'Cola de Vharok', 'Espolones', 'Aliento Guardado'],
  ['Filo Ausente', 'Corona de Estrellas', 'Noche Doblada', 'Agujero de Bolsillo', 'Órbita', 'Ecuador', 'Gravedad', 'Cometa Cautivo'],
  ['Punto Final', 'Última Palabra', 'Telón', 'Pausa', 'Promesa Cumplida', 'Nudo del Mundo', 'Camino de Vuelta', 'La Página en Blanco'],
];
// Poderes: cuatro por sitio, que se turnan de un conjunto al siguiente y vuelven más fuertes. z: de 1 (niveles 10 a 40) a 5 (170 a 200)
// Cada uno: [nombre, dibujo, z => lo que hace, z => ganchos]. Los ganchos son los de las clases (clases/LEEME.md); stats retoca las características
const unaVez = (u, k, v) => u.mem[k] === v ? false : (u.mem[k] = v, true), PODERES = {
  arma: [
    ['Segundo tajo', 'fangs', z => `Un golpe crítico golpea otra vez con el ${20 + z * 6} % de fuerza de un PA. Una vez por poder.`, z => ({ antes(f, u) { u.mem.taj = 0; }, golpe(f, u, c) { if (!c.crit || u.mem.taj || c.w.dead) return; u.mem.taj = 1; f.pega(u, c.w, .2 + z * .06); } })],
    ['Remate', 'bloody-sword', z => `Hace un ${5 + z} % más de daño a quien le quede menos de un 35 % de vida.`, z => ({ dano: (f, u, c) => c.w && c.w.hp < c.w.mhp * .35 ? 5 + z : 0 })],
    ['Mano rápida', 'thunder-blade', z => `El primer poder de cada turno hace un ${4 + z} % más de daño.`, z => ({ dano: (f, u) => u.hechos.length ? 0 : 4 + z })],
    ['Sed de más', 'drink-me', z => `Al tumbar a un enemigo hace un ${6 + z * 2} % más de daño durante 2 turnos y gana 1 de recurso.`, z => ({ mata(f, u) { f.mejora(u, u, 'dp', 6 + z * 2, 2); f.gana(u, 1); } })],
  ],
  casco: [
    ['Mente despierta', 'brain', z => `Empieza los combates con ${z > 2 ? 2 : 1} más de recurso y un ${z + 1} % más de crítico.`, z => ({ stats(s) { s.reci += z > 2 ? 2 : 1; s.crit += z + 1; } })],
    ['Cabeza fría', 'ice-cube', z => `Con menos de un 40 % de vida recibe un ${7 + z} % menos de daño.`, z => ({ recibe: (f, u) => u.hp < u.mhp * .4 ? 7 + z : 0 })],
    ['Ojo clínico', 'third-eye', z => `Sus críticos hacen un ${4 + z} % más.`, z => ({ stats(s) { s.mcrit *= 1.04 + z * .01; } })],
    ['Oído fino', 'drum', z => `Cada paso del ritmo le da un ${z > 3 ? 3 : 2} % más.`, z => ({ stats(s) { s.comp += z > 3 ? 3 : 2; } })],
  ],
  capa: [
    ['Vuelo', 'feathered-wing', z => `Esquiva un ${2 + z} % de los golpes.`, z => ({ esquiva: () => 2 + z })],
    ['Abrigo', 'wool', z => `Empieza los combates con un escudo del ${6 + z} % de su vida durante 3 turnos.`, z => ({ inicio(f, u) { f.shield(u, u.mhp * (.06 + z * .01), 3, null); } })],
    ['Estela', 'wind-hole', z => `Después de andar 3 casillas o más en el turno, hace un ${3 + z} % más de daño.`, z => ({ turno(f, u) { u.mem.est = 0; }, mueve(f, u, c) { u.mem.est = (u.mem.est || 0) + c.n; }, dano: (f, u) => u.mem.est > 2 ? 3 + z : 0 })],
    ['Sombra larga', 'cloak', z => `Recibe un ${5 + z} % menos de daño de quien le pegue desde lejos, a más de 3 casillas.`, z => ({ recibe: (f, u, c) => c.src && dist(u, c.src) > 3 ? 5 + z : 0 })],
  ],
  amuleto: [
    ['Latido', 'heart-beats', z => `Recupera un ${(1 + z * .4).toLocaleString('es')} % de su vida al empezar cada turno.`, z => ({ turno(f, u) { if (u.hp < u.mhp) f.heal(u, u.mhp * (.01 + z * .004), null, { sec: 1 }); } })],
    ['Una más', 'ringing-bell', z => `Una vez por combate, en vez de caer se queda con un ${8 + z * 2} % de vida.`, z => ({ salva(f, u) { if (u.hp >= 1 || u.mem.unaMas) return; u.mem.unaMas = 1; u.hp = 1; f.texto(u, '¡Una más!', '#3ff0c8'); f.heal(u, u.mhp * (.08 + z * .02), null, { sec: 1 }); } })],
    ['Eco amable', 'echo-ripples', z => `Cada reacción que provoca cura un poco a quien esté más herido del grupo.`, z => ({ reac(f, u) { const w = f.masHerido(u); if (w) f.cura(u, w, .35 + z * .08); } })],
    ['Caudal', 'waterfall', z => `Cada ${z > 3 ? 3 : 4} rondas tiene 1 PA más.`, z => ({ turno(f, u) { if (f.round % (z > 3 ? 3 : 4) === 0 && unaVez(u, 'cau', f.round)) f.pa(u, 1); } })],
  ],
  anillo: [
    ['Detonador', 'power-lightning', z => `Las reacciones que provoca hacen un ${20 + z * 6} % más de daño.`, z => ({ stats(s) { s.chis += .2 + z * .06; } })],
    ['Cazagigantes', 'giant', z => `Hace un ${4 + z} % más de daño a los jefes.`, z => ({ dano: (f, u, c) => c.w && c.w.boss ? 4 + z : 0 })],
    ['Buen pulso', 'targeting', z => `Tiene un ${4 + z} % más de crítico.`, z => ({ stats(s) { s.crit += 4 + z; } })],
    ['Interés', 'coins', z => `Gana 1 de recurso cada ${z > 3 ? 2 : 3} rondas.`, z => ({ turno(f, u) { if (f.round % (z > 3 ? 2 : 3) === 0 && unaVez(u, 'int', f.round)) f.gana(u, 1); } })],
  ],
  cinto: [
    ['Buen saque', 'abdominal-armor', z => `Tiene un ${3 + z} % más de vida.`, z => ({ stats(s) { s.hp *= 1.03 + z * .01; } })],
    ['Púas', 'spiked-armor', z => `Devuelve un pinchazo al primero que le pegue en cada ronda.`, z => ({ herido(f, u, c) { if (c.src && !c.src.dead && c.src.side !== u.side && unaVez(u, 'pua', f.round)) f.pega(u, c.src, .5 + z * .1); } })],
    ['Hebilla firme', 'belt-buckles', z => `Si acaba el turno sin PA, se cubre con un escudo del ${(2 + z * .5).toLocaleString('es')} % de su vida hasta el final del siguiente.`, z => ({ fin(f, u) { if (u.pa < 1) f.shield(u, u.mhp * (.02 + z * .005), 2, null); } })],
    ['Bolsillo secreto', 'knapsack', z => `Cada 3 rondas se quita un mal de encima y recupera un ${2 + z} % de vida.`, z => ({ turno(f, u) { if (f.round % 3 || !unaVez(u, 'bol', f.round)) return; f.limpia(u, 1); if (u.hp < u.mhp) f.heal(u, u.mhp * (.02 + z * .01), null, { sec: 1 }); } })],
  ],
  botas: [
    ['Primer paso', 'sprint', z => `Tiene ${z > 2 ? 3 : 2} PM más en su primer turno.`, z => ({ turno(f, u) { if (unaVez(u, 'pas', 1)) f.pm(u, z > 2 ? 3 : 2); } })],
    ['Ventaja', 'wingfoot', z => `Suma ${60 * z} de iniciativa y hace un ${5 + z * 2} % más de daño en la primera ronda.`, z => ({ stats(s) { s.ini += 60 * z; }, dano: f => f.round < 2 ? 5 + z * 2 : 0 })],
    ['Siempre en marcha', 'footsteps', z => `Si anda 3 casillas o más, recibe un ${4 + z} % menos de daño hasta su próximo turno.`, z => ({ turno(f, u) { u.mem.mar = 0; }, mueve(f, u, c) { u.mem.mar = (u.mem.mar || 0) + c.n; }, recibe: (f, u) => u.mem.mar > 2 ? 4 + z : 0 })],
    ['Paso adelante', 'boot-stomp', z => `Al tumbar a un enemigo en su turno recupera 2 PM y un ${2 + z} % de vida.`, z => ({ mata(f, u) { if (f.cur !== u) return; f.pm(u, 2); if (u.hp < u.mhp) f.heal(u, u.mhp * (.02 + z * .01), null, { sec: 1 }); } })],
  ],
  reliquia: [
    ['Fondo de reserva', 'battery-pack', z => `Guarda ${z > 2 ? 2 : 1} más de recurso y tiene un ${2 + z} % más de resistencia.`, z => ({ stats(s) { s.rec += z > 2 ? 2 : 1; s.res += 2 + z; } })],
    ['Grito de salida', 'shouting', z => `Al empezar el combate, todo el grupo hace un ${3 + z} % más de daño durante 3 turnos.`, z => ({ inicio(f, u) { for (const w of f.aliados(u)) f.mejora(u, w, 'dp', 3 + z, 3); } })],
    ['Espejo de elementos', 'mirror-mirror', z => `Hace un ${4 + z} % más de daño a los elementos que vence, y un ${8 + z * 2} % más a los que le aguantan.`, z => ({ dano: (f, u, c) => { if (!c.w || !c.e) return 0; const x = eficacia(c.e === '*' ? u.el : c.e, c.w.el); return x > 1 ? 4 + z : x < 1 ? 8 + z * 2 : 0; } })],
    ['Reloj de bolsillo', 'hourglass', z => `Cada ${z > 3 ? 3 : 4} rondas, todos sus poderes en recarga se adelantan un turno.`, z => ({ turno(f, u) { if (f.round % (z > 3 ? 3 : 4) || !unaVez(u, 'rel', f.round)) return; for (const k in u.cds) f.cd(u, k, 1); } })],
  ],
};
const PIEZAS_ORDEN = Object.keys(SLOTS), esUnico = it => it.q === UNICO, nombreObra = (t, s) => OBRAS[t][PIEZAS_ORDEN.indexOf(s)], fuerzaObra = t => 1 + ((t - 1) / 4 | 0);
const poderDe = (() => { const l = new Map(); return (t, s) => { const k = t + s; if (!l.has(k)) { const z = fuerzaObra(t), [n, ico, d, g] = PODERES[s][(t - 1) % 4]; l.set(k, { n, ico, d: d(z), ...g(z) }); } return l.get(k); }; })();
const poderesDe = h => Object.values(h.eq || {}).filter(it => it && esUnico(it) && OBRAS[it.t]).map(it => poderDe(it.t, it.s));
// Lo que suma un poder a la hora de comparar piezas, en tanto por uno de lo que vale la pieza: por eso una única gana siempre a una legendaria de su nivel
const VALE_PODER = .12;
