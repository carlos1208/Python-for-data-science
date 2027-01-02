// Retratos: pinta personajes en lienzos 2D con el mismo motor del mundo. Los fijos se guardan; los vivos se repintan en cada cuadro.
const RETRATO = (() => {
  const esc = new T3.Scene(), cam = new T3.PerspectiveCamera(22, 1, .1, 60), hechos = new Map(), cola = new Map(), vivos = new Set(), FOV = Math.tan(11 * Math.PI / 180) * 2;
  const llave = new T3.DirectionalLight('#fff0da', 3), contra = new T3.DirectionalLight('#9fc0ff', 2.4), cielo = new T3.HemisphereLight('#dfe6ff', '#6a5078', 1.5); llave.position.set(-2.4, 3.2, 4); contra.position.set(2.6, 2.2, -3.4); esc.add(llave, contra, cielo);
  let peana = null; const col = new T3.Color(), caja = new T3.Box3(), gala = new T3.Box3();
  // Dibuja al actor en la esquina del lienzo principal, justo antes de que el mundo lo tape. m = [altura a la que mira, altura visible]
  function tira(a, w, h, m) {
    const ren = M3.ren, pr = ren.getPixelRatio(), alfa = ren.getClearAlpha(), tono = ren.getClearColor(col).getHex(); cam.aspect = w / h; cam.updateProjectionMatrix(); const d = m[1] / FOV; cam.position.set(0, m[0] + d * .1, d); cam.lookAt(0, m[0], 0);
    esc.environment = M3.mundo.environment; esc.environmentIntensity = .35; a.g.visible = true; ren.setRenderTarget(null); ren.setViewport(0, 0, w / pr, h / pr); ren.setScissor(0, 0, w / pr, h / pr); ren.setScissorTest(true); ren.setClearColor(0x000000, 0); ren.clear(); const tz = TRAZO.x.value, tx = tz.x, ty = tz.y; tz.set(2 * pr / w, 2 * pr / h);
    const s = ren.shadowMap.autoUpdate; ren.shadowMap.autoUpdate = false; ren.render(esc, cam); ren.shadowMap.autoUpdate = s; tz.set(tx, ty); ren.setScissorTest(false); ren.setClearColor(tono, alfa); a.g.visible = false; return [0, ren.domElement.height - h, w, h];
  }
  function encuadre(a, busto) { // plano de busto para quien tiene cuerpo humano; entero para lo demás. marco: quien ya sabe cómo se le mira
    if (a.marco) return a.marco;
    if (busto && a.look.m === 'heroes') { const e = (a.look.copete || 0) * (a.m.W ? a.m.busto[1] : 1); if (a.m.W) { const [c, k] = a.m.busto; return [a.alto * (c + .16 * k + e * .1), a.alto * (.86 * k + e * .3)]; } return [a.alto * (.7 + e * .1), a.alto * (.78 + e * .3)]; } a.g.updateMatrixWorld(true); a.mesh.skeleton.update(); a.mesh.computeBoundingBox(); caja.copy(a.mesh.boundingBox).applyMatrix4(a.mesh.matrixWorld); for (const o of a.galas || []) { o.geometry.computeBoundingBox(); caja.union(gala.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } const h = caja.max.y - caja.min.y, w = Math.max(caja.max.x - caja.min.x, (caja.max.z - caja.min.z) * .8);
    return busto ? [caja.min.y + h * .54, Math.max(h * 1.14, w * .8)] : [caja.min.y + h * .5, Math.max(h * 1.16, w * 1.1)];
  }
  function fondo(x, w, c) { const g = x.createRadialGradient(w * .5, w * .42, w * .05, w * .5, w * .5, w * .75); g.addColorStop(0, claro(c, .35)); g.addColorStop(.45, oscuro(c, .25)); g.addColorStop(1, oscuro(c, .82)); x.fillStyle = g; x.fillRect(0, 0, w, w); }
  function pinta(k) {
    const { look, c } = cola.get(k); cola.delete(k); const a = new Actor(look), W = 144, w = Math.min(W * 2, M3.ren.domElement.width, M3.ren.domElement.height), l = document.createElement('canvas'); l.width = l.height = W; const x = l.getContext('2d');
    esc.add(a.g); a.rot = a.ang = .42; a.update(.4); const q = tira(a, w, w, encuadre(a, 1)); fondo(x, W, c); x.imageSmoothingQuality = 'high'; x.drawImage(M3.ren.domElement, ...q, 0, 0, W, W); a.libera();
    const u = l.toDataURL('image/webp', .88); hechos.set(k, u); for (const i of document.querySelectorAll('img[data-cara]')) if (i.dataset.cara === k) { i.src = u; i.classList.remove('vacia'); }
  }
  const NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const claveDe = u => u.cria ? 'c:' + lookCria(u.cria).cria : u.k ? 'v:' + u.k : u.look || u.sum ? 's:' + (u.look || u.sum) + (u.look === 'copia' ? lookHeroe(u.owner.hero).key : '') : u.mob ? 'm:' + u.mob : lookHeroe(u.hero || u).key;
  const colorDe = u => { if (u.cria) return ELS[MASCOTAS[u.cria.huevo || u.cria.id].el].c; const h = u.hero || u; return h.cls && CLS[h.cls] && !u.mob ? h.col || CLS[h.cls].col : u.mob ? u.boss ? '#a8324a' : ELS[u.el || REGIONS[u.mob[0]].m[u.mob[2]][5]].c : '#6a86c8'; };
  return {
    // <img> con la cara de una unidad, un héroe, un vecino o un monstruo ({ mob: '0_1' }); si aún no está pintada, aparece en cuanto lo esté
    cara(u, cl = '') { const k = claveDe(u), h = hechos.get(k); if (!h && !cola.has(k)) cola.set(k, { look: lookDe(u), c: colorDe(u) }); return `<img class="cara ${cl}${h ? '' : ' vacia'}" data-cara="${k}" src="${h || NADA}" alt="">`; },
    // Personaje animado en un lienzo de la página: se puede girar arrastrando
    vivo(lienzo, u, o = {}) {
      const a = o.hace ? o.hace() : new Actor(lookDe(u)); a.g.visible = false; esc.add(a.g); a.rot = a.ang = o.giro ?? .35; a.update(.01); const r = { lienzo, a, x: lienzo.getContext('2d'), o, una: (n, q) => r.a.una(n, q), gira(g) { r.a.rot = g; }, viste(u) { const L = lookDe(u); if (L.key === r.a.look.key) return; const n = new Actor(L); n.g.visible = false; esc.add(n.g); n.rot = r.a.rot; n.ang = r.a.ang; n.update(.01); r.a.libera(); r.a = n; mide(); } }, mide = () => { r.m = encuadre(r.a, 0); r.an = r.m[2]; if (o.suelo) { r.m = [caja.max.y * .5, caja.max.y * 1.22]; r.an = Math.max(caja.max.x - caja.min.x, (caja.max.z - caja.min.z) * .9) * 1.14 / (o.zoom || 1); } if (o.zoom) r.m[1] /= o.zoom; if (o.y) r.m[0] += r.a.alto * o.y; }; mide();
      lienzo.style.touchAction = 'pan-y'; lienzo.onpointerdown = e => { r.px = e.clientX; try { lienzo.setPointerCapture(e.pointerId); } catch { } }; lienzo.onpointermove = e => { if (r.px === undefined) return; r.a.rot += (e.clientX - r.px) * .012; r.a.ang = r.a.rot; r.px = e.clientX; r.movido = 1; }; lienzo.onpointerup = lienzo.onpointercancel = () => { if (!r.movido && o.toca) o.toca(); else if (!r.movido && !o.quieto) r.a.una(['attack', 'cast'][Math.random() * 2 | 0]); r.px = undefined; r.movido = 0; };
      vivos.add(r); return r;
    },
    cuadro(dt) { // se llama una vez por cuadro, antes de pintar el mundo
      if (M3.ren.getContext().isContextLost()) return; // sin gráfica saldrían en blanco, y se guardarían así
      let n = 0; const t0 = performance.now(); for (const k of cola.keys()) { if (n > 2 || n && performance.now() - t0 > 9) break; n++; try { pinta(k); } catch (e) { cola.delete(k); console.warn(e); } }
      for (const r of vivos) {
        const { lienzo: l, a, x } = r; if (!l.isConnected) { vivos.delete(r); r.muerto = 1; a.libera(); continue; } if (!l.clientWidth) continue; const e = Math.min(2, devicePixelRatio || 1), W = Math.round(l.clientWidth * e), H = Math.round(l.clientHeight * e), g = M3.ren.domElement, f = Math.min(1.6 / e + .4, g.width / W, g.height / H); if (l.width !== W || l.height !== H) { l.width = W; l.height = H; }
        a.update(dt); const m = r.an ? [r.m[0], Math.max(r.m[1], r.an * H / W)] : r.m; if (r.o.peana !== 0) { if (!peana) { peana = pieza(une([tinte(new T3.CylinderGeometry(1.02, 1.16, .2, 40).translate(0, -.1, 0), '#4a4d68', 0, .5), tinte(new T3.TorusGeometry(.95, .035, 6, 48).rotateX(Math.PI / 2).translate(0, .012, 0), '#ffc94a', 1), tinte(new T3.TorusGeometry(.72, .018, 6, 48).rotateX(Math.PI / 2).translate(0, .01, 0), '#6fd0ff', 2)])); esc.add(peana); } peana.visible = true; peana.scale.setScalar(r.o.suelo ? m[1] * Math.min(1, W / H * 1.08) / 2.7 : Math.max(.75, r.m[1] / 2.3)); }
        const q = tira(a, Math.round(W * f), Math.round(H * f), m); if (peana) peana.visible = false; x.clearRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(g, ...q, 0, 0, W, H);
      }
    },
    get pendientes() { return cola.size; }, olvida() { hechos.clear(); },
  };
})();
