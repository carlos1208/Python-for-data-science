// Carga las reglas del juego en Node, sin navegador. Uso: const X = require('./carga')();
const fs = require('fs'), path = require('path'), vm = require('vm');
const IDS = ['baluarte', 'saeta', 'filo', 'piromante', 'savia', 'domador', 'cronista', 'sanguino', 'tahur', 'runico'];
const VER = 'CLASE,CLASSES,CLS,SUMMONS,EST,ROL,HOOKS,LV_COMUN,LV_ESP,LV_TAL,LV_SENDA,LV_CUMBRE,sendaDe,talentosDe,partesDe,opcion,contra,REGIONS,TIERS,SLOTS,SETS,ELS,QUAL,MAXLV,Fight,genMap,bossGroup,genGroup,heroUnit,tropa,mobUnit,mkUnit,rng32,autoStats,repartoDe,newHero,xpNeed,fightXp,gainXp,CELLS,EXITS,heroStats,heroSpells,itemStats,areaCells,dist,bfs,DIRS,K,inGrid,resName,recipe,expDmg,expHp,ROLES,S,D,H,HV,SH,SHV,B,PON,QUITA,FN,PUSH,PULL,RPA,RPM,ZONE,ME,TP', PARTIDA = 'eligeSenda,REPARTO,mejora,mejorable,costeMejora,vitrina,compraVitrina,itemPrice,rollItem,enemigosSala,forja,puedeForjar,valorObjeto,ORDEN,regLo,regHi,needLv,semillaDe,haySalida,jefeDe,campamento,entradaMazmorra,tapadas,partidaNueva,validaPartida,aCodigo,deCodigo,pesos,mejorEquipo,hayMejor,armadoRecomendado,perfil,talentosPorElegir,nivelZona,semillaDe,DIFICULTAD,enemigosSala,cobra,misiones,cobraMision,CRONICA,recipe,forja,puedeForjar';
module.exports = (solo) => {
  const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ids = solo ? [].concat(solo) : IDS, X = {};
  const src = ['clases/comun.js', 'data.js', 'engine.js', ...ids.map(i => `clases/${i}.js`), ...(solo ? [] : ['partida.js', 'paletas.js'])].map(f => leer(f)).join('\n');
  vm.runInThisContext(`(X=>{${src}\n;Object.assign(X,{${VER}${solo ? '' : ',' + PARTIDA}});${solo ? '' : 'Object.defineProperty(X,"G",{get:()=>G,set:v=>{G=v}})'}})`, { filename: 'aldrun' })(X); X.IDS = ids; return X;
};
// Equipo del nivel del héroe, con el elemento de su senda.
module.exports.equipa = (X, h, q = 0) => { let t = 0; X.TIERS.forEach((T, i) => { if (T <= h.lvl) t = i; }); const e = X.sendaDe(h); if (h.lvl > 1) for (const s in X.SLOTS) h.eq[s] = { t, s, e: e ? e.el : X.CLS[h.cls].els[0], q }; return h; };
module.exports.heroe = (X, cls, lvl, o = {}) => { const h = X.newHero(o.n || cls, cls); h.lvl = lvl; h.esp = o.esp || 0; h.tal = o.tal || ((X.CLS[cls].esp || [])[h.esp] || {}).tal || [0, 0, 0, 0, 0, 0]; h.pts = (lvl - 1) * 5; X.autoStats(h); return module.exports.equipa(X, h, o.q); };
module.exports.juega = (X, f, max = 60) => { f.start(); let g = 0; while (!f.over && f.round < max && g++ < 8000) { const u = f.cur; let n = 0; while (!f.over && f.cur === u && !u.dead && n++ < 25 && f.auto(u)); if (!f.over) { f.next(); f.take(); } } return f; };
