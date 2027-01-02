// Logros: qué se cuenta, cuándo se consigue cada uno, qué se cobra y los títulos. No toca la pantalla: se prueba en Node (tests/logros.js).
// Son de la cuenta: valen los de cualquiera de tus héroes, y lo que haga uno se junta con lo de los demás (conLosOtros, en vidas.js).
// G.lg = { c: cuentas que no salen de otro sitio, v: grados conseguidos, g: grados cobrados, k: cofres abiertos, t: logro cuyo título se lleva }. Un grado conseguido no se pierde aunque la cuenta baje.
const lgNuevo = () => ({ c: {}, v: {}, g: {}, k: 0, t: '' }), lg = () => G.lg || (G.lg = lgNuevo()), cta = k => (G.lg && G.lg.c[k]) || 0;
const suma = (k, n = 1) => { const c = lg().c; c[k] = (c[k] || 0) + n; }, tope = (k, v) => { const c = lg().c; if (v > (c[k] || 0)) c[k] = Math.round(v); }, marcaBit = (k, i) => { const c = lg().c; c[k] = (c[k] || 0) | 1 << i; };
const RAMAS_LOGRO = [['historia', 'Historia', 'quests'], ['combate', 'Combate', 'duelo'], ['jefes', 'Jefes', 'mazmorra'], ['mundo', 'Mundo', 'map'], ['equipo', 'Equipo', 'inv'], ['grupo', 'Grupo', 'team'], ['mascotas', 'Mascotas', 'mas'], ['oficios', 'Oficios', 'oficios'], ['otros', 'Otros', 'sala']];
const PUNTOS = [5, 10, 20, 40], sumaDe = (o, f = v => v) => Object.values(o).reduce((a, v) => a + f(v), 0), especies = () => Object.keys(G.kills).filter(k => !esMobJefe(k) && G.kills[k]).length, jefesA = (d, cima = 0) => Object.keys(G.maz).filter(k => (k[0] === 'c') === !!cima && G.maz[k] > d).length + (cima && G.maz[9] > d ? 1 : 0);
// id: [rama, nombre, qué hay que hacer ({g} es la cifra), grados, por dónde va, título al completarlo, puntos]
const LOGROS = Object.entries({
  h_cap: ['historia', 'Capítulo a capítulo', 'Cierra {g} {capítulo|capítulos} de la historia', [1, 3, 6, 10], () => capitulosHechos(), 'Voz de la Crónica'],
  h_pag: ['historia', 'Hojas sueltas', 'Recupera {g} {página|páginas} de la Crónica', [1, 5, 10], () => paginas(), 'Guardapáginas'],
  h_nom: ['historia', 'Cuatro letras', 'Encuentra las {g} letras de un nombre', [4], () => letrasVistas().filter(Boolean).length],
  h_enc: ['historia', 'Hoy por ti', 'Cobra {g} encargos', [5, 20, 50], () => Object.keys(G.claimed).length, 'Manos a la obra'],
  c_win: ['combate', 'A la carga', 'Gana {g} combates', [10, 100, 500, 1500], () => G.wins, 'Leyenda de Aldrún'],
  c_kil: ['combate', 'Limpieza general', 'Derrota a {g} monstruos', [50, 500, 3000], () => sumaDe(G.kills)],
  c_esp: ['combate', 'Bestiario', 'Vence al menos una vez a {g} especies distintas', [8, 20, 40], () => especies(), 'Ojo de naturalista'],
  c_cri: ['combate', 'Donde más duele', 'Da {g} golpes críticos', [50, 500, 2500], () => cta('cri')],
  c_efi: ['combate', 'Agua para el fuego', 'Da {g} golpes muy eficaces', [50, 500, 2500], () => cta('efi'), 'Sangre de los cuatro elementos'],
  c_gol: ['combate', '¡Vaya golpe!', 'Quita {g} de vida de un solo golpe', [100, 500, 2000], () => cta('gol'), 'Mano pesada'],
  c_san: ['combate', 'Ni un rasguño', 'Gana {g} combates con más del 90 % de la vida', [10, 75, 300], () => cta('san')],
  c_rap: ['combate', 'Con prisa', 'Gana {g} combates en 2 rondas o menos', [5, 50, 250], () => cta('rap'), 'Visto y no visto'],
  c_ret: ['combate', 'Apuesta ganada', 'Cumple {g} retos de combate', [5, 50, 250], () => cta('ret')],
  c_rit: ['combate', 'Sin perder el compás', 'Encadena 5 poderes distintos en un turno en {g} {combate|combates}', [1, 40, 200], () => cta('rit'), 'Sin perder el compás'],
  c_rea: ['combate', 'Química básica', 'Provoca {g} reacciones entre elementos', [10, 250, 1500], () => cta('rea')],
  c_sie: ['combate', 'Las siete a la vez', 'Provoca {g} reacciones distintas', [3, 7], () => p1s(cta('sie')), 'Alquimista de campo'],
  j_0: ['jefes', 'A dieta', 'Vence al Rey Jalatín sin que se coma ni un pedazo', [1], () => cta('j0')],
  j_1: ['jefes', 'Pies ligeros', 'Vence a Madre Zarza sin que sus raíces atrapen a nadie', [1], () => cta('j1')],
  j_2: ['jefes', 'Por la espalda', 'Vence al Capitán Percebe dándole por la espalda el doble de golpes que de frente', [1], () => cta('j2')],
  j_3: ['jefes', 'Agua fría', 'Vence al Gran Hollín después de apagarlo cuando iba a reventar', [1], () => cta('j3')],
  j_4: ['jefes', 'Despejado', 'Vence a la Abuela Bruma en 8 rondas o menos', [1], () => cta('j4')],
  j_5: ['jefes', 'Devuelto al remitente', 'Vence al Faraón Nadie haciendo que su maldición estalle 3 veces entre los suyos', [1], () => cta('j5')],
  j_6: ['jefes', 'Entrar en calor', 'Vence al Rey Escarcha sin que congele a nadie', [1], () => cta('j6')],
  j_7: ['jefes', 'Malas hierbas', 'Vence al Rex Micelio arrancando 4 brotes o más', [1], () => cta('j7')],
  j_8: ['jefes', 'Ignífugo', 'Vence a Vharok el Viejo sin que su llamarada alcance a nadie', [1], () => cta('j8')],
  j_9: ['jefes', 'Ni una voz menos', 'Vence al Silencio sin que caiga nadie', [1], () => cta('j9')],
  j_10: ['jefes', 'Ni despeinado', 'Vence al Trasgo Molinero sin que sus aspas toquen a nadie', [1], () => cta('j10')],
  j_11: ['jefes', 'Madera para todos', 'Vence al Ogro Carbonero haciendo que sus árboles aplasten a 3 de sus monstruos', [1], () => cta('j11')],
  j_12: ['jefes', 'Pies secos', 'Vence al Almirante Croac sin que la marea moje a nadie', [1], () => cta('j12')],
  j_13: ['jefes', 'Obras paradas', 'Vence al Taladro Mayor después de atascarlo 2 veces', [1], () => cta('j13')],
  j_14: ['jefes', 'Que descansen', 'Vence al Enterrador sin dejarle levantar a más de uno', [1], () => cta('j14')],
  j_15: ['jefes', 'Aire, aire', 'Vence al Maestro Simún haciéndole fallar 2 saltos', [1], () => cta('j15')],
  j_16: ['jefes', 'Cable suelto', 'Vence a la Coronel Plumarrosa partiéndole el cable 2 veces', [1], () => cta('j16')],
  j_17: ['jefes', 'Con las manos pringosas', 'Vence a la Reina Zumbona sin dejar reventar ninguna celda', [1], () => cta('j17')],
  j_18: ['jefes', 'Manos quietas', 'Vence al Ídolo de Obsidiana dándole 4 golpes como mucho mientras brilla', [1], () => cta('j18')],
  j_19: ['jefes', 'A la orden', 'Vence al Rey Olvidado sin desobedecer ni una orden', [1], () => cta('j19')],
  j_her: ['jefes', 'Hazaña', 'Supera {g} {mazmorra|mazmorras} en heroico', [1, 5, 10, 20], () => jefesA(1)],
  j_mit: ['jefes', 'Mito', 'Supera {g} {mazmorra|mazmorras} en mítico', [1, 5, 10, 20], () => jefesA(2), 'Mito viviente'],
  j_cim: ['jefes', 'Todas en la cima', 'Supera {g} {mazmorra|mazmorras} a nivel 200', [1, 5, 10, 20], () => jefesA(0, 1), 'En la cima'],
  j_sol: ['jefes', 'Cara a cara', 'Vence a {g} {jefe|jefes distintos} sin la ayuda de nadie', [1, 5, 10, 20], () => p1s(cta('sol')), 'Sin compañía'],
  m_reg: ['mundo', 'Trotamundos', 'Llega al campamento de {g} regiones', [2, 5, 10], () => REGIONS.filter((_, r) => G.visto['r' + r]).length, 'Trotamundos'],
  m_map: ['mundo', 'Suelas gastadas', 'Pisa {g} mapas distintos', [9, 45, 90], () => REGIONS.reduce((a, _, r) => a + p1s(cta('x' + r)), 0), 'Suelas gastadas'],
  m_lej: ['mundo', 'Más allá del mapa', 'Pisa {g} mapas de las tierras lejanas', [8, 48, 160], () => lejosPisados(), 'Sin mapa'],
  m_pie: ['mundo', 'Leer piedras', 'Lee {g} piedras de las ruinas', [4, 20, 40], () => piedrasLeidas(), 'Quien lee piedras'],
  m_bes: ['mundo', 'Con nombre y todo', 'Vence a {g} {bestia|bestias} con nombre', [1, 15, 80], () => cta('bes')],
  m_esc: ['mundo', 'Buen olfato', 'Abre {g} {cofre escondido|cofres escondidos}', [1, 15, 80], () => cta('esc')],
  m_oro: ['mundo', 'Bolsillos hondos', 'Junta {g} de oro a la vez', [1000, 20000, 150000], () => G.gold, 'Bolsillos hondos'],
  h_cro: ['historia', 'Entre líneas', 'Cierra {g} {acto|actos} de la Crónica del mes', [1, 8, 24], () => cta('cro'), 'Entre líneas'],
  h_crs: ['historia', 'Lacrado y sellado', 'Cierra {g} {acto|actos} con sus tres sellos', [1, 6, 20], () => cta('crs')],
  h_crf: ['historia', 'Seis historias', 'Acaba {g} {Crónica del mes|Crónicas del mes}', [1, 3, 6], () => cta('crf'), 'Quien lee hasta el final'],
  e_tin: ['equipo', 'Dedos manchados', 'Gasta tinta {g} {vez|veces}', [1, 12, 50], () => cta('tin'), 'Dedos de tinta'],
  e_for: ['equipo', 'Chispas', 'Forja {g} {pieza|piezas}', [1, 10, 50], () => cta('for')],
  e_mej: ['equipo', 'Todo es mejorable', 'Mejora {g} {pieza|piezas} en la forja', [1, 10, 50], () => cta('mej'), 'Yunque y paciencia'],
  e_leg: ['equipo', 'De cuento', 'Lleva {g} {pieza legendaria|piezas legendarias a la vez}', [1, 4, 8], () => Math.max(...G.heroes.map(h => Object.values(h.eq).filter(i => i && i.q >= 3).length)), 'De cuento'],
  e_con: ['equipo', 'A juego', 'Lleva las 8 piezas del mismo conjunto', [1], () => G.heroes.some(h => { const t = new Set(Object.keys(SLOTS).map(s => h.eq[s] ? h.eq[s].t : -1)); return t.size === 1 && !t.has(-1); }) ? 1 : 0],
  e_asp: ['equipo', 'Fondo de armario', 'Consigue {g} prendas para el vestidor', [16, 64, 160], () => G.asp.reduce((a, v) => a + p1s(v), 0), 'Percha de Aldrún'],
  e_ran: ['equipo', 'De tanto llevarla', 'Sube {g} {rango|rangos} de equipo', [1, 40, 200, 480], () => cta('ran'), 'Veterano de mil golpes'],
  e_par: ['equipo', 'Más allá', 'Reparte {g} puntos de Paragón con un héroe', [5, 50, 100, 200], () => Math.max(...G.heroes.map(gastadoParagon)), 'Leyenda viva'],
  e_ese: ['equipo', 'Lo llevas en la esencia', 'Aprende {g} {esencia|esencias} de clase', [1, 15, 60, 160], () => CLASSES.reduce((a, _, i) => a + cuantasEse(i), 0), 'Archivo de esencias'],
  e_cla: ['equipo', 'Con uniforme', 'Lleva las 4 piezas de un conjunto de clase', [1], () => G.heroes.some(h => (conjuntoClase(h) || {}).k > 3) ? 1 : 0, 'Con uniforme'],
  g_niv: ['grupo', 'Cuesta arriba', 'Llega al nivel {g} con un héroe', [10, 50, 100, 200], () => Math.max(...G.heroes.map(h => h.lvl)), 'Cumbre de Aldrún'],
  g_tre: ['grupo', 'Casa llena', 'Ten 3 héroes de nivel {g} o más', [20, 100, 200], () => losHeroes().map(h => h.lvl).sort((a, b) => b - a)[2] || 0],
  g_cla: ['grupo', 'De todos los oficios', 'Ten héroes de {g} clases distintas', [3, 6, 10], () => new Set(losHeroes().map(h => h.cls)).size, 'De todos los oficios'],
  g_rol: ['grupo', 'Cada cual a lo suyo', 'En compañía, gana {g} {combate|combates} con tanque, sanador y atacante', [1, 10, 50], () => cta('rol')],
  p_nac: ['mascotas', 'Algo se mueve', 'Abre {g} {huevo|huevos}', [1, 5, 20], () => cta('nac'), 'Calor de nido'],
  p_esp: ['mascotas', 'Arca de Aldrún', 'Reúne {g} mascotas distintas', [3, 12, 24, 36], () => cuantasMascotas(), 'Arca de Aldrún'],
  p_adu: ['mascotas', 'Cómo pasa el tiempo', 'Cría {g} {mascota|mascotas} hasta que {sea adulta|sean adultas}', [1, 5, 15], () => adultas()],
  p_niv: ['mascotas', 'Uña y carne', 'Lleva una mascota al nivel {g}', [20, 50, 100], () => mejorNivelMas(), 'Uña y carne'],
  p_leg: ['mascotas', 'De otra pasta', 'Consigue {g} {mascota épica o legendaria|mascotas épicas o legendarias}', [1, 5, 13], () => deRareza(2), 'Quien susurra a leyendas'],
  p_pel: ['mascotas', 'De todos los colores', 'Consigue {g} pelajes', [5, 20, 50], () => pelajes(), 'De todos los colores'],
  p_rac: ['mascotas', 'Otra más y ya', 'Da de comer {g} veces', [5, 60, 300], () => cta('rac')],
  p_mim: ['mascotas', '¿Quién es buenísimo?', 'Acaricia a tus mascotas {g} veces', [3, 30, 120], () => cta('mim'), 'Mano suave'],
  o_rec: ['oficios', 'Manos a la tierra', 'Vacía {g} yacimientos', [5, 100, 500], () => cta('rec'), 'Manos a la tierra'],
  o_gem: ['oficios', 'Entre la grava', 'Encuentra {g} {hallazgo|hallazgos} al recoger', [1, 15, 60], () => cta('gem')],
  o_niv: ['oficios', 'Aprendiz de mucho', 'Llega al nivel {g} en un oficio', [10, 25, 50], () => mejorOficio(), 'Mano maestra'],
  o_tod: ['oficios', 'Un poco de todo', 'Lleva los nueve oficios al nivel {g}', [5, 20, 40], () => peorOficio()],
  o_gta: ['oficios', 'Diamante en bruto', 'Talla {g} {gema|gemas}', [1, 20, 80], () => cta('gta')],
  o_gsu: ['oficios', 'Que brille más', 'Sube de nivel {g} {gema|gemas}', [1, 40, 200], () => cta('gsu'), 'Ojo de joyería'],
  e_ful: ['equipo', 'Fulgor', 'Reúne {g} de fulgor de una misma gema en un héroe', FULGOR, () => Math.max(0, ...G.heroes.flatMap(h => fulgorDe(h).map(q => q.n))), 'Luz propia'],
  o_fab: ['oficios', 'Hecho a mano', 'Fabrica {g} {pieza|piezas} en el taller', [1, 15, 60], () => cta('fab')],
  o_coc: ['oficios', 'Buen provecho', 'Cocina {g} veces', [3, 40, 150], () => cta('coc'), 'Cucharón de Aldrún'],
  o_uni: ['oficios', 'Pieza de museo', 'Fabrica {g} {objeto único|objetos únicos distintos}', [1, 20, 80], () => cuantosUnicos(), 'Pieza de museo'],
  o_eli: ['oficios', 'Agítese antes de usar', 'Prepara {g} {elixir|elixires}', [1, 25, 100], () => cta('eli'), 'Agítese antes de usar'],
  e_anc: ['equipo', 'Lo que guardan los jefes', 'Consigue {g} {pieza ancestral distinta|piezas ancestrales distintas}', [1, 12, 40, 80], () => TESOROS.reduce((a, _, m) => a + cuantasJefe(m) + cuantasJefe(m, 1), 0), 'Lo que guardan los jefes'],
  e_uni: ['equipo', 'No hay dos iguales', 'Lleva {g} {pieza única|piezas únicas a la vez}', [1, 4, 8], () => Math.max(...G.heroes.map(h => Object.values(h.eq).filter(i => i && i.q === UNICO).length)), 'No hay dos iguales'],
  o_ped: ['oficios', 'Para lo que haga falta', 'Entrega {g} {pedido|pedidos}', [1, 25, 100], () => cta('ped')],
  a_ven: ['otros', 'Tendero', 'Vende {g} {cosa|cosas} a otras personas', [1, 15, 60], () => cta('ven'), 'Con puesto propio'],
  a_com: ['otros', 'Buena compañía', 'Gana {g} {combate|combates} de mazmorra con otras personas', [1, 15, 60], () => cta('com'), 'Buena compañía'],
  a_due: ['otros', 'Sin rencores', 'Gana {g} {duelo|duelos} en directo', [1, 10, 50], () => (G.due || {}).g || 0, 'Sin rencores'],
  a_are: ['otros', 'Que ruja la arena', 'Gana {g} {combate|combates} en la arena', [1, 25, 100], () => cta('are')],
  a_tor: ['otros', 'Hasta donde llegue', 'Gana {g} combates en un mismo torneo', [3, 6, 9, 12], () => (G.cum || {}).x || 0, 'Favorito del público'],
  a_doc: ['otros', 'Doce de doce', 'Gana {g} {torneo entero|torneos enteros}', [1, 3, 10], () => (G.cum || {}).d || 0, 'Doce de doce'],
  a_liz: ['otros', 'Vestir para el duelo', 'Consigue {g} {pieza|piezas} de duelo', [1, 8, 24], () => cta('liz'), 'De punta en blanco'],
  a_grd: ['otros', 'Más filo', 'Sube {g} grados de armadura de duelo', [5, 40, 120], () => cta('grd')],
  a_cru: ['otros', 'Cruce de caminos', 'Gana en {g} {cruce|cruces}', [1, 10, 50], () => (G.li || {}).r || 0, 'Quien espera en el cruce'],
  a_sem: ['otros', 'Fiel a la cita', 'Abre {g} {cofre|cofres} de la semana', [1, 8, 26], () => (G.cum || {}).co || 0, 'Fiel a la cita'],
  a_cam: ['otros', 'Quítate, que me pongo', 'Vence al rival del trono en {g} {semana|semanas distintas}', [1, 8, 26], () => (G.tr || {}).v || 0, 'Terror de estatuas'],
  a_tro: ['otros', 'De piedra me quedo', 'Recoge {g} {tributo|tributos} con tu estatua en la plaza', [1, 7, 30], () => (G.tr || {}).r || 0, 'Quien manda en la plaza'],
  j_inf: ['jefes', 'Cuesta abajo', 'Limpia el piso {g} del Infierno', [5, 15, 25, 40], () => (G.inf || {}).x || 0, 'Quien volvió del fondo'],
  j_gua: ['jefes', 'Portería cerrada', 'Vence a {g} {guardián|guardianes} del Infierno', [1, 10, 50], () => (G.inf || {}).g || 0],
  a_lig: ['otros', 'Escalafón', 'Llega a la liga {g}', [1, 2, 3, 5], () => Math.max(cta('lig'), G.ar ? ligaDe(G.ar.b) : 0), 'Leyenda de la arena'],
}).map(([id, [c, n, d, g, v, t, p]]) => ({ id, c, n, d, g, v: () => conLosOtros(id, v), t, p: p || (g.length < 2 ? [15] : PUNTOS) })), LOGRO = Object.fromEntries(LOGROS.map(l => [l.id, l]));
const textoLogro = (l, i) => l.d.replace('{g}', l.id === 'a_lig' ? LIGAS[l.g[i]].n : l.g[i].toLocaleString('es')).replace(/\{([^|{}]*)\|([^}]*)\}/g, l.g[i] === 1 ? '$1' : '$2');
function validaLg(o) {
  if (!o || typeof o !== 'object') return null; const a = lgNuevo(), n = v => Math.max(0, Math.min(1e9, aNum(v) | 0)); for (const k in o.c || {}) if (/^[a-z]{1,3}\d?$/.test(k) && n(o.c[k])) a.c[k] = n(o.c[k]);
  for (const l of LOGROS) { const v = Math.min(l.g.length, n(o.v && o.v[l.id])), g = Math.min(v, n(o.g && o.g[l.id])); if (v) a.v[l.id] = v; if (g) a.g[l.id] = g; } a.k = Math.min(COFRES.length, n(o.k)); if (LOGRO[o.t] && LOGRO[o.t].t && a.g[o.t] === LOGRO[o.t].g.length) a.t = o.t; return a;
}
function revisaLogros() { // mira si hay grados nuevos y los apunta. La primera vez de una partida que ya estaba empezada se apuntan de golpe: { antes: cuántos había ya }
  const nuevo = !G.lg, a = lg(), l = []; for (const q of LOGROS) { const t = a.v[q.id] || 0; if (t >= q.g.length) continue; const v = q.v(); let i = t; while (i < q.g.length && v >= q.g[i]) i++; if (i > t) { a.v[q.id] = i; l.push({ l: q, i: i - 1, n: i - t }); } } return nuevo ? { antes: l.reduce((s, q) => s + q.n, 0), l: [] } : { antes: 0, l };
}
const PERFECTO = [f => !f.hitos.come, f => !f.hitos.raices, f => (f.hitos.espalda || 0) >= 2 * (f.hitos.frente || 0), f => f.hitos.apaga > 0, f => f.round <= 8, f => f.hitos.rebote > 2, f => !f.hitos.hielo, f => f.hitos.arranca > 3, f => !f.hitos.abrasa, (f, hs) => hs.every(u => !u.dead), f => !f.hitos.aspas, f => f.hitos.tala > 2, f => !f.hitos.marea, f => f.hitos.atasco > 1, f => (f.hitos.levanta || 0) < 2, f => f.hitos.falla > 1, f => f.hitos.cable > 1, f => f.hitos.tapa > 0 && !f.hitos.celda, f => (f.hitos.vidrio || 0) < 5, f => !f.hitos.orden]; // lo que pide el logro de cada jefe
function apuntaLucha(f, { gana, reto, junto, arena } = {}) { // lo que un combate suma a las cuentas; se llama una vez, al acabar
  if (arena) { if (gana) suma('are'); if (G.ar) tope('lig', ligaDe(G.ar.b)); return; } const h = f.hitos, hs = f.units.filter(u => u.hero && !u.k && !u.side); if (h.crit) suma('cri', h.crit); if (h.eficaz) suma('efi', h.eficaz); tope('gol', h.golpe || 0); if (h.reac) { suma('rea', h.reac); Object.keys(REAC).forEach((k, i) => { if (h.reacs[k]) marcaBit('sie', i); }); } if (h.ritmo > 4) suma('rit'); if (!gana) return;
  if (hs.reduce((a, u) => a + Math.max(0, u.hp), 0) > .9 * hs.reduce((a, u) => a + u.mhp, 0)) suma('san'); if (f.round < 3) suma('rap'); if (reto) suma('ret'); if (junto) suma('com'); const rol = r => hs.some(u => u.rol === r); if (rol('tanque') && rol('sanador') && rol('dano')) suma('rol');
  if (f.jefe) { const m = mazDe(f.jefe.mob); if (PERFECTO[m](f, hs)) tope('j' + m, 1); if (hs.length === 1) marcaBit('sol', m); }
}
const pisaMapa = () => marcaBit('x' + G.r, bitMapa(G.mx, G.my));
// ---- Cobrar: cada grado da puntos y oro; los puntos abren cofres ----
const oroLogro = p => Math.round(p * (6 + lider().lvl * 1.5)), puntosLogro = () => LOGROS.reduce((a, l) => { for (let i = 0; i < (lg().g[l.id] || 0); i++) a += l.p[i]; return a; }, 0), PUNTOS_MAX = LOGROS.reduce((a, l) => a + l.g.reduce((s, _, i) => s + l.p[i], 0), 0);
const porCobrar = l => (lg().v[l.id] || 0) - (lg().g[l.id] || 0), logrosPendientes = () => LOGROS.reduce((a, l) => a + porCobrar(l), 0) + (cofreListo() ? 1 : 0);
function cobraLogro(id) { const l = LOGRO[id]; if (!l || porCobrar(l) < 1) return null; const i = lg().g[id] || 0, oro = oroLogro(l.p[i]); lg().g[id] = i + 1; G.gold += oro; const t = i + 1 === l.g.length && l.t || ''; if (t && !lg().t) lg().t = id; return { l, i, oro, p: l.p[i], t }; }
const COFRES = [{ p: 40, q: 2, asp: 6 }, { p: 120, q: 2, asp: 10 }, { p: 250, q: 3, asp: 13 }, { p: 450, q: 3, asp: 16 }, { p: 700, q: 3, asp: 18 }, { p: 950, q: 3, asp: 20 }], cofreListo = () => { const c = COFRES[lg().k]; return !!c && puntosLogro() >= c.p; }; // asp: conjunto cuyo aspecto completo se abre en el vestidor
function cobraCofre() { // una pieza buena del elemento de quien guía y el vestuario entero de un conjunto
  if (!cofreListo()) return null; const c = COFRES[lg().k++], h = lider(), e = sendaDe(h), t = TIERS.reduce((a, T, i) => T <= h.lvl ? i : a, 0), hay = Object.keys(SLOTS), peor = hay.reduce((a, s) => valorObjeto(h.eq[s] || { t: 0, s, e: 'x', q: 0 }, pesos(h)) < valorObjeto(h.eq[a] || { t: 0, s: a, e: 'x', q: 0 }, pesos(h)) ? s : a), it = { t, s: peor, e: e ? e.el : CLS[h.cls].els[0], q: c.q }; conArma(it, [h]);
  if (G.inv.length < MAX_BOLSA) G.inv.push(it); else G.gold += Math.round(itemPrice(it) / 4); G.asp[c.asp] = 255; return { it, asp: c.asp };
}
const titulosTengo = () => LOGROS.filter(l => l.t && (lg().g[l.id] || 0) >= l.g.length), titulo = () => { const l = G && G.lg && LOGRO[G.lg.t]; return l ? l.t : ''; }, ponTitulo = id => { lg().t = titulosTengo().some(l => l.id === id) ? id : ''; };
