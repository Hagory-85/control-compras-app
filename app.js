// Software control compras · pantallas. El cálculo está en nucleo.js.
import * as N from './nucleo.js';
const { eur, vivos, TIENDAS } = N, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const enlace = u => /^https:\/\//.test(u || '') ? esc(u) : '';
let db = N.vacia(), pc = null, rev = 0, lista = null;
const E = { ident: '', nombre: '', sucio: false, usado: false, SQL: null }; // el archivo compra.db: identificador, nombre y si hay cambios sin guardar en iCloud
const v = { sec: 'inicio', comprasModo: 'mes', estModo: 'mes', estSel: null, prodQ: '', prodCat: '', prodPer: 'todo', prodOrd: 'veces', reparto: 'repartido' };
const hoy = () => N.iso(new Date());

const IC = { inicio: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6', compras: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', estadisticas: 'M4 20h16M7 17v-6M12 17V5M17 17v-9', lista: 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2', productos: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', mas: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', compartir: 'M12 15V3M8 7l4-4 4 4M5 13v7h14v-7', euro: 'M18 6a7 7 0 100 12M4 10h9M4 14h8' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const SEC = [['inicio', 'Inicio'], ['compras', 'Compras'], ['estadisticas', 'Estadísticas'], ['lista', 'Lista'], ['productos', 'Productos']];
const tienda = t => `<span class="t ${t}">${TIENDAS[t] || 'Otra tienda'}</span>`;
const fcorta = f => f ? f.slice(8, 10) + '/' + f.slice(5, 7) + '/' + f.slice(2, 4) : '';
const cantTxt = (c, u) => u === 'kg' ? c.toLocaleString('es-ES', { maximumFractionDigits: 3 }) + ' kg' : c + (c === 1 ? ' ud' : ' uds');
const nomP = N.nombreDe, nomL = l => nomP(db.productos[l.prod] || l);
const precioTxt = (p, u) => p.unidad === 'kg' && u.base === 'kg' && u.ref ? eur(u.ref) + '/kg' : eur(u.precio);
const btn = (a, txt, cls = '', extra = '') => `<button class="b ${cls}" data-a="${a}" ${extra}>${txt}</button>`;
let tAviso; function aviso(t) { const c = $('#aviso'); c.innerHTML = `<div>${esc(t)}</div>`; clearTimeout(tAviso); tAviso = setTimeout(() => c.innerHTML = '', 4500); }

// ------------------------------------------------------------------ guardar y cargar
const idb = (modo, f) => new Promise((ok, mal) => {
  const r = indexedDB.open('jd-compra-2', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onerror = () => mal(r.error);
  r.onsuccess = () => { const t = r.result.transaction('d', modo), q = f(t.objectStore('d')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = () => mal(t.error); };
});
const api = async (ruta, op = {}) => { const r = await fetch('api/' + ruta, { ...op, headers: { 'X-JD': '1' } }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { cod: r.status }); return r.json(); };
let cola = Promise.resolve();
function guardar() {
  const copia = JSON.stringify(db);
  cola = cola.then(async () => {
    if (pc) { const r = await api('datos', { method: 'POST', body: copia }); rev = r.rev; db = N.unir(db, r.db); }
    else { E.sucio = E.usado = true; pintaBarra(); await idb('readwrite', s => s.put({ copia, ident: E.ident, nombre: E.nombre, sucio: E.sucio }, 'actual')); }
  }).catch(() => aviso(pc ? 'No se ha podido guardar: el programa del PC no responde.' : 'No se ha podido guardar en este dispositivo.'));
  return cola;
}
const toca = f => { f.mod = Math.max(Date.now(), (f.mod || 0) + 1); return f; };
const borra = (tabla, id) => { db[tabla][id] = toca({ id, borrado: true, mod: db[tabla][id]?.mod }); };
const sesion = () => idb('readwrite', s => s.put({ copia: JSON.stringify(db), ident: E.ident, nombre: E.nombre, sucio: E.sucio }, 'actual')).catch(() => aviso('No se ha podido guardar en este dispositivo.'));
// compra.db es SQLite, el mismo archivo que usa el PC (sql.js va incluido: no hace falta internet)
async function sqljs() {
  if (!E.SQL) {
    if (!window.initSqlJs) await new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'sql-wasm.js'; s.onload = ok; s.onerror = () => mal(new Error('No se ha podido cargar SQLite.')); document.head.append(s); });
    E.SQL = await window.initSqlJs({ locateFile: f => f });
  }
  return E.SQL;
}
async function abrirDb(file) {
  const SQL = await sqljs(), b = new SQL.Database(new Uint8Array(await file.arrayBuffer())), d = N.vacia();
  try {
    const filas = b.exec('SELECT tabla, id, datos FROM fichas')[0]?.values || [], m = b.exec("SELECT valor FROM meta WHERE clave='bd'")[0];
    for (const [t, id, datos] of filas) if (t === 'ajustes') d.ajustes = JSON.parse(datos); else if (N.TABLAS.includes(t)) d[t][id] = JSON.parse(datos);
    const antes = JSON.stringify(N.unir(d, d)); db = N.unir(d, db); // lo que ya tenías en el móvil no se pierde: se une
    E.ident = m ? m.values[0][0] : N.uid(); E.nombre = file.name; E.usado = true; E.sucio = JSON.stringify(db) !== antes;
  } finally { b.close(); }
  await sesion(); pinta();
}
async function guardarDb() {
  const SQL = await sqljs(), b = new SQL.Database(); E.ident ||= N.uid();
  b.run('CREATE TABLE fichas (tabla TEXT, id TEXT, mod INTEGER, datos TEXT, PRIMARY KEY (tabla, id)); CREATE TABLE meta (clave TEXT PRIMARY KEY, valor TEXT)');
  b.run('INSERT INTO meta VALUES (?,?)', ['bd', E.ident]); b.run('BEGIN');
  const q = b.prepare('INSERT INTO fichas VALUES (?,?,?,?)');
  for (const t of N.TABLAS) for (const [id, f] of Object.entries(db[t])) q.run([t, id, f.mod || 0, JSON.stringify(f)]);
  q.run(['ajustes', 'ajustes', db.ajustes.mod || 0, JSON.stringify(db.ajustes)]); q.free(); b.run('COMMIT');
  const bytes = b.export(); b.close();
  if (!await descarga('compra.db', bytes, 'application/octet-stream')) return aviso('No se ha guardado');
  E.nombre = 'compra.db'; E.sucio = false; await sesion(); pinta(); aviso('Hecho. Si lo has dejado en iCloud Drive, ya lo tienes también en el PC.');
}
const ajusta = o => { db.ajustes = toca({ ...db.ajustes, ...o }); guardar(); };
async function refrescar() {
  if (!pc || document.hidden) return;
  try { const r = await api('datos?rev=' + rev); if (r.db) { rev = r.rev; db = N.unir(db, r.db); if (!$('#dlg').open && !/INPUT|SELECT/.test(document.activeElement?.tagName)) pinta(); } } catch { /* ya avisará al guardar */ }
}
const almacen = () => { if (db.ajustes.almacen) return db.ajustes.almacen; const cp = vivos(db.tickets).map(t => t.cp).find(Boolean) || '46'; return { '03': 'alc1', '30': 'alc1', '02': 'alc1', '46': 'vlc1', '12': 'vlc1', '08': 'bcn1', '17': 'bcn1', '25': 'bcn1', '43': 'bcn1', '07': 'bcn1', '41': 'svq1', '11': 'svq1', '14': 'svq1', '21': 'svq1', '29': 'svq1', '18': 'svq1' }[cp.slice(0, 2)] || 'mad1'; };

// ------------------------------------------------------------------ precios
async function buscarEn(t, q) {
  let j;
  if (pc) j = await api(`buscar?t=${t}&wh=${almacen()}&q=${encodeURIComponent(q)}`);
  else {
    const op = { signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined };
    const r = t === 'mercadona'
      ? await fetch(`https://7uzjkl1dj0-dsn.algolia.net/1/indexes/products_prod_${almacen()}_es/query?x-algolia-application-id=7UZJKL1DJ0&x-algolia-api-key=9d8f2e39e90df472b4f2e559a116fe17`, { ...op, method: 'POST', body: JSON.stringify({ query: q, hitsPerPage: 20 }) })
      : await fetch(`https://tienda.consum.es/api/rest/V1.0/catalog/product?limit=20&offset=0&q=${encodeURIComponent(q)}`, op);
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { cod: r.status });
    j = await r.json();
  }
  return t === 'mercadona' ? N.deMercadona(j) : N.deConsum(j);
}
const ficha = (c, ok, id) => ({ id: c.id, nombre: c.nombre, marca: c.marca || '', precio: c.precio, ref: c.ref, base: c.base, url: c.url, oferta: !!c.oferta, fecha: hoy(), ok, prod: id });
const fallo = (t, e) => e.cod === 403 || e.cod === 429 ? `${TIENDAS[t]} ha rechazado la consulta. Espera un rato y vuelve a probar.`
  : e.message === 'formato' ? `${TIENDAS[t]} ha cambiado su web: hay que actualizar la app.`
  : e.cod ? `${TIENDAS[t]} no responde (${e.cod === 504 ? 'sin conexión' : e.cod}).`
  : t === 'consum' && !pc && navigator.onLine ? 'Consum no deja consultar desde el navegador del móvil. Trae sus precios desde el PC o con la Wi-Fi de casa.' : `No hay conexión con ${TIENDAS[t]}.`;
async function traerPrecios(ids, forzar) {
  const tareas = [];
  for (const id of ids) for (const t of ['mercadona', 'consum']) { const p = db.productos[id]; if (p && !p.borrado && (forzar || !p[t] || (!p[t].manual && p[t].fecha !== hoy()))) tareas.push([p.id, t]); }
  if (!tareas.length) return aviso('Los precios ya son de hoy.');
  let parar = false; const mal = {}; let nuevos = 0, sin = 0;
  abre('Trayendo precios', `<div class="c"><p id="pq">Empezando…</p><progress id="pp" max="${tareas.length}" value="0"></progress></div>`, btn('cierra', 'Parar'), () => parar = true);
  let i = 0;
  for (const [id, t] of tareas) {
    if (parar) break;
    const p = db.productos[id]; $('#pp').value = i++; $('#pq').textContent = `${TIENDAS[t]}: ${nomP(p)}`;
    if (mal[t]) continue;
    try {
      const ya = p[t], pedido = ya?.id ? (t === 'consum' ? ya.id : ya.nombre) : N.consulta(p, t), cs = await buscarEn(t, pedido);
      if (parar && !cs) break;
      if (ya?.id) { const c = cs.find(x => x.id === ya.id); if (c) { p[t] = ficha(c, ya.ok, id); nuevos++; toca(p); } else { sin++; p[t] = { ...ya, falta: true }; toca(p); } }
      else {
        const otra = t === 'consum' ? p.mercadona : p.consum, ult = N.historial(db, id, t).pop();
        const { mejor } = N.elegir(p, cs, pedido, ult?.precio, otra);
        if (mejor) { p[t] = ficha(mejor, false, id); nuevos++; toca(p); } else sin++;
      }
    } catch (e) { mal[t] = fallo(t, e); }
    await new Promise(r => setTimeout(r, pc ? 50 : 500));
  }
  await guardar(); pinta();
  const m = Object.values(mal);
  if (m.length || sin) abre('Precios', `<div class="c"><p>${nuevos} precio${nuevos === 1 ? '' : 's'} actualizado${nuevos === 1 ? '' : 's'}.${sin ? ` ${sin} sin encontrar: tócalos en la lista para buscarlos con otras palabras o poner el precio a mano.` : ''}</p>${m.map(x => `<p class="av">${esc(x)}</p>`).join('')}</div>`, btn('cierra', 'Entendido', 'pr'));
  else { cierra(); aviso(`${nuevos} precios actualizados`); }
}

// ------------------------------------------------------------------ ventana de diálogo
let alCerrar = null;
function abre(tit, cuerpo, pie = '', cerrar = null) {
  const d = $('#dlg'); alCerrar = cerrar;
  d.innerHTML = `<header><h2>${esc(tit)}</h2><button class="b ic" data-a="cierra" aria-label="Cerrar">${ic('x')}</button></header>${cuerpo}${pie ? `<footer>${pie}</footer>` : ''}`;
  if (!d.open) d.showModal(); d.scrollTop = 0;
}
const cierra = () => { if (!$('#dlg').open) return; const f = alCerrar; alCerrar = null; $('#dlg').close(); f?.(); };
$('#dlg').addEventListener('close', () => { if ($('#dlg').open) return; const f = alCerrar; alCerrar = null; f?.(); }); // con Esc
function confirma(tit, txt, si, f) { abre(tit, `<div class="c"><p>${esc(txt)}</p></div>`, btn('cierra', 'Cancelar') + btn('si', si, 'mal')); acc.si = () => { cierra(); f(); }; }

// ------------------------------------------------------------------ tickets
let pdfjs;
async function leerPdf(archivo) {
  if (!pdfjs) { pdfjs = await import('./pdf.min.js'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.js', location.href).href; }
  const datos = new Uint8Array(await archivo.arrayBuffer()), doc = await pdfjs.getDocument({ data: datos.slice(), isEvalSupported: false }).promise, lin = [];
  for (let i = 1; i <= Math.min(doc.numPages, 10); i++) lin.push(...N.lineasDePdf((await (await doc.getPage(i)).getTextContent()).items));
  doc.destroy();
  if (!lin.length) throw new Error('vacio');
  return { t: N.leerTicket(lin), datos };
}
async function meterPdfs(archivos) {
  const rev = [], mal = []; let bien = 0, rep = 0, ultimo;
  aviso('Leyendo…');
  for (const a of archivos) try {
    const { t, datos } = await leerPdf(a), id = N.idTicket(t);
    if (db.tickets[id] && !db.tickets[id].borrado) { rep++; continue; }
    if (t.avisos.length) rev.push({ t, datos }); else { ultimo = N.guardarTicket(db, t); bien++; subePdf(ultimo.id, datos); }
  } catch (e) { mal.push(`${a.name}: ${e.message === 'vacio' ? 'es una imagen, no tiene texto' : 'no se ha podido leer'}`); }
  if (bien) { await guardar(); ir('compras'); }
  if (mal.length) aviso(mal.join(' · ')); else aviso([bien && `${bien} ticket${bien > 1 ? 's' : ''} guardado${bien > 1 ? 's' : ''}`, rep && `${rep} ya estaba${rep > 1 ? 'n' : ''}`, rev.length && `${rev.length} por revisar`].filter(Boolean).join(', '));
  const sig = () => { const x = rev.shift(); if (x) editar(x.t, x.datos, sig); };
  if (rev.length) sig(); else if (bien === 1) verTicket(ultimo.id);
}
const subePdf = (id, datos) => { if (pc) fetch('api/pdf?id=' + encodeURIComponent(id), { method: 'POST', body: datos, headers: { 'X-JD': '1' } }).catch(() => {}); };
let ed = null;
function editar(t, datos = null, luego = null) {
  ed = { t: structuredClone(t), datos, luego, id: t.id };
  const T = ed.t;
  abre(t.id ? 'Editar ticket' : 'Revisar ticket', `<div class="c">${(T.avisos || []).map(a => `<p class="av">${esc(a)}</p>`).join('')}
  <div class="g2"><label class="k">Tienda<select id="eT">${[...Object.entries(TIENDAS), ['otra', 'Otra tienda']].map(([k, n]) => `<option value="${k}" ${k === T.tienda ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="k">Fecha<input type="date" id="eF" value="${esc(T.fecha)}"></label></div><h3 style="font-size:14px;margin:14px 0 6px">Artículos</h3><div id="eL"></div>
  <div class="fila" style="margin-top:8px">${btn('eMas', ic('mas') + 'Añadir artículo')}<b class="crece n" id="eS"></b></div></div>`, btn('cierra', 'Cancelar') + btn('eOk', 'Guardar ticket', 'pr'), () => { const s = ed?.luego; ed = null; s?.(); });
  pintaLineas();
}
function pintaLineas() {
  $('#eL').innerHTML = ed.t.lineas.map((l, i) => `<div class="le" data-i="${i}"><input data-e="nombre" aria-label="Artículo" value="${esc(l.nombre)}" placeholder="Artículo"><button class="b ic mal" data-a="eQuita" data-i="${i}" aria-label="Quitar ${esc(l.nombre)}">${ic('x')}</button>
  <div class="tri"><input data-e="cant" inputmode="decimal" aria-label="Cantidad" value="${String(l.cant).replace('.', ',')}"><select data-e="unidad" aria-label="Unidad"><option value="ud">uds</option><option value="kg" ${l.unidad === 'kg' ? 'selected' : ''}>kg</option></select><input data-e="precio" inputmode="decimal" aria-label="Precio de cada uno" value="${l.precio.toFixed(2).replace('.', ',')}"></div></div>`).join('');
  sumaLineas();
}
const sumaLineas = () => $('#eS').textContent = 'Total ' + eur(N.r2(ed.t.lineas.reduce((a, l) => a + (l.importe || 0), 0)));
$('#dlg').addEventListener('input', e => {
  const k = e.target.dataset.e, c = e.target.closest('[data-i]'); if (!k || !c || !ed) return;
  const l = ed.t.lineas[+c.dataset.i]; l[k] = k === 'cant' || k === 'precio' ? N.num(e.target.value) || 0 : e.target.value;
  if (k !== 'nombre' && k !== 'unidad') l.importe = N.r2(l.cant * l.precio); ed.tocado = true; sumaLineas();
});
function verTicket(id) {
  const t = db.tickets[id]; if (!t) return;
  let otra = 0, aqui = 0, n = 0; const riv = t.tienda === 'mercadona' ? 'consum' : 'mercadona';
  if (TIENDAS[t.tienda]) for (const l of t.lineas) { const p = db.productos[l.prod]; if (!p) continue; const c = N.comparar(db, p, l.cant); if (c[t.tienda] && c[riv] && c.igual) { n++; aqui += l.importe; otra += c[riv].coste; } }
  abre(N.nombrePeriodo(t.fecha, 'dia'), `<div class="c"><div class="fila">${tienda(t.tienda)}<span class="crece sub">${esc([t.hora, t.factura && 'Ticket ' + t.factura].filter(Boolean).join(' · '))}</span><b class="n" style="font-size:21px">${eur(t.total)}</b></div>
  ${n ? `<p class="av" style="margin-top:10px">${n} de estos ${t.lineas.length} artículos, a igual cantidad, costarían ${eur(N.r2(otra))} en ${TIENDAS[riv]}. Aquí has pagado ${eur(N.r2(aqui))}.</p>` : ''}</div>
  <ul class="l" style="border-top:1px solid var(--b2)">${t.lineas.map(l => `<li class="to"><button data-a="prod" data-id="${esc(l.prod)}"><span class="x">${esc(nomL(l))}<small>${cantTxt(l.cant, l.unidad)} × ${eur(l.precio)}${l.unidad === 'kg' ? '/kg' : ''}</small></span><b class="n">${eur(l.importe)}</b></button></li>`).join('')}</ul>`,
  btn('tBorra', 'Borrar', 'mal', `data-id="${esc(id)}"`) + btn('tEdita', 'Editar', '', `data-id="${esc(id)}"`) + btn('tLista', 'Repetir esta compra', 'pr', `data-id="${esc(id)}"`));
}

// ------------------------------------------------------------------ gráficos
function barras(d, sel, etiq, accion, todo) {
  const W = Math.max(290, Math.min(1180, $('#vista').clientWidth || 360) * (innerWidth >= 900 && !todo ? .58 : 1) - (innerWidth >= 900 ? 56 : 50)), H = 190, m = { i: 42, a: 20, b: 22 }, max = Math.max(1, ...d.map(x => x.total));
  const mag = 10 ** Math.floor(Math.log10(max / 3)), paso = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => max / k <= 4) || 10 * mag, tope = Math.ceil(max / paso) * paso;
  const y = q => m.a + (H - m.a - m.b) * (1 - q / tope), an = (W - m.i) / d.length, w = Math.min(38, an - 3), cada = Math.ceil(d.length / (W / 46));
  let s = ''; for (let q = 0; q <= tope + .001; q += paso) s += `<line class="z" x1="${m.i}" x2="${W}" y1="${y(q)}" y2="${y(q)}"/><text x="${m.i - 6}" y="${y(q) + 4}" text-anchor="end">${q.toLocaleString('es-ES')}</text>`;
  d.forEach((x, i) => {
    const cx = m.i + an * (i + .5), yy = y(x.total), h = y(0) - yy, r = Math.min(4, h, w / 2), on = x.p === sel;
    s += `<g class="g" data-a="${accion}" data-p="${x.p}" role="button" tabindex="0" aria-label="${esc(etiq(x.p))}: ${eur(x.total)}"><title>${esc(etiq(x.p))}: ${eur(x.total)}</title><rect x="${cx - an / 2}" y="${m.a}" width="${an}" height="${H - m.a}" fill="transparent"/>${h > 0 ? `<path class="ba ${on ? 'on' : ''}" d="M${cx - w / 2},${y(0)}V${yy + r}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}V${y(0)}z"/>` : ''}${on && x.total ? `<text x="${Math.min(W - 24, cx)}" y="${yy - 6}" text-anchor="middle" style="fill:var(--t);font-weight:600">${eur(x.total)}</text>` : ''}${(d.length - 1 - i) % cada === 0 ? `<text x="${cx}" y="${H - 5}" text-anchor="middle">${esc(N.nombrePeriodo(x.p, d.modo, true))}</text>` : ''}</g>`;
  });
  return `<svg class="gr" viewBox="0 0 ${W} ${H}" role="group" aria-label="Gasto por periodos, en euros">${s}</svg>`;
}
function lineaPrecio(h) {
  const W = 340, H = 150, a = Math.min(...h.map(x => x.precio)), b = Math.max(...h.map(x => x.precio)), lo = Math.max(0, a - (b - a || a) * .25), hi = b + (b - a || a) * .25, t = h.map(x => Date.parse(x.fecha)), d0 = t[0], d1 = t[t.length - 1];
  const X = i => 14 + (W - 28) * (d1 > d0 ? (t[i] - d0) / (d1 - d0) : .5), Y = q => 22 + 98 * (1 - (q - lo) / (hi - lo));
  return `<svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="Precio pagado en cada compra"><line class="z" x1="0" x2="${W}" y1="124" y2="124"/><path class="li" d="M${h.map((x, i) => X(i).toFixed(1) + ',' + Y(x.precio).toFixed(1)).join('L')}"/>${h.map((x, i) => `<circle class="pt" r="5" cx="${X(i)}" cy="${Y(x.precio)}"><title>${fcorta(x.fecha)}: ${eur(x.precio)}</title></circle>`).join('')}<text style="font-size:12px" x="4" y="${Math.max(14, Y(h[0].precio) - 10)}">${eur(h[0].precio)}</text><text style="font-size:12px" x="${W - 4}" y="${Math.max(14, Y(h[h.length - 1].precio) - 10)}" text-anchor="end">${eur(h[h.length - 1].precio)}</text><text style="font-size:12px" x="4" y="145">${fcorta(h[0].fecha)}</text><text style="font-size:12px" x="${W - 4}" y="145" text-anchor="end">${fcorta(h[h.length - 1].fecha)}</text></svg>`;
}
const barrasH = (d, tot) => `<ul class="l">${d.map(x => `<li><span class="x">${esc(x.nom)}<div class="hb" style="width:${(x.v / d[0].v * 100).toFixed(1)}%"></div></span><span class="n"><b>${eur(x.v)}</b><small>${(x.v / tot * 100).toFixed(0)} %</small></span></li>`).join('')}</ul>`;
const seg = (acc_, act, ops) => `<div class="seg">${ops.map(([k, n]) => `<button data-a="${acc_}" data-k="${k}" aria-pressed="${k === act}">${n}</button>`).join('')}</div>`;
const MODOS = [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']];

// ------------------------------------------------------------------ secciones
const tickets = () => vivos(db.tickets).sort((a, b) => a.fecha + a.hora < b.fecha + b.hora ? 1 : -1);
const productos = () => vivos(db.productos);
const listas = () => vivos(db.listas).sort((a, b) => b.creada - a.creada);
const filaTicket = t => `<li class="to"><button data-a="ticket" data-id="${esc(t.id)}"><span class="x">${esc(N.nombrePeriodo(t.fecha, 'dia'))}<small>${tienda(t.tienda)} ${t.lineas.length} artículos</small></span><b class="n">${eur(t.total)}</b></button></li>`;
const sinTickets = () => `<section class="p todo vacio"><h2 style="background:none;border:0;justify-content:center">Empieza con un ticket</h2><p>Añade los tickets en PDF que te da la app de Mercadona. Puedes elegir varios a la vez.</p>${btn('pdf', ic('mas') + 'Añadir tickets PDF', 'pr')} ${btn('nuevoT', 'Escribir uno a mano')}</section>`;
const varia = (a, b) => `<em>${b ? 'anterior: ' + eur(b) : '&nbsp;'}</em>`;

const S = {
  inicio() {
    const T = tickets(); if (!T.length) return sinTickets();
    const g = (m, d = 0) => { const p = N.mover(N.periodo(hoy(), m), m, d); return N.r2(T.filter(t => N.periodo(t.fecha, m) === p).reduce((a, t) => a + t.total, 0)); };
    const d = N.serie(T, 'mes', 12, hoy()); d.modo = 'mes';
    const L = listas()[0], frec = N.porProducto(T, db).sort((a, b) => b.veces - a.veces).slice(0, 6);
    const r = L && N.resumenLista(db, L.items);
    return `<section class="p todo"><div class="kpi"><div><span>Hoy</span><b>${eur(g('dia'))}</b></div><div><span>Esta semana</span><b>${eur(g('semana'))}</b>${varia(g('semana'), g('semana', -1))}</div><div><span>Este mes</span><b>${eur(g('mes'))}</b>${varia(g('mes'), g('mes', -1))}</div><div><span>Este año</span><b>${eur(g('anio'))}</b>${varia(g('anio'), g('anio', -1))}</div></div></section>
    <div class="col"><section class="p"><h2>Gasto por meses</h2><div class="c">${barras(d, N.periodo(hoy(), 'mes'), p => N.nombrePeriodo(p, 'mes'), 'irMes')}</div></section>
    <section class="p"><h2>Últimas compras</h2><ul class="l">${T.slice(0, 4).map(filaTicket).join('')}</ul></section></div>
    <div class="col"><section class="p"><h2>Lista de la compra</h2><div class="c">${L ? `<p><b>${esc(L.nombre)}</b>: ${L.items.filter(i => !i.hecho).length} por comprar.${r.comunes ? ` Sale mejor en <b>${r.mercadona <= r.consum ? 'Mercadona' : 'Consum'}</b> por ${eur(Math.abs(r.mercadona - r.consum))}.` : ''}</p>` : '<p>Todavía no tienes ninguna lista.</p>'}${btn('sec', L ? 'Abrir la lista' : 'Hacer una lista', 'pr', 'data-k="lista"')}</div></section>
    <section class="p"><h2>Lo que más compras</h2><ul class="l">${frec.map(filaProd).join('')}</ul></section></div>`;
  },
  compras() {
    const T = tickets(); if (!T.length) return sinTickets();
    return `<div class="todo">${seg('cModo', v.comprasModo, MODOS)}</div>${N.agrupar(T, v.comprasModo).slice(0, 120).map(g => `<section class="p todo"><h2><span>${esc(N.nombrePeriodo(g.p, v.comprasModo))}</span><b class="n">${eur(g.total)}</b></h2><ul class="l">${v.comprasModo === 'dia' ? g.tickets.map(t => filaTicket(t)).join('') + g.tickets.flatMap(t => t.lineas).map(l => `<li><span class="x">${esc(nomL(l))}<small>${cantTxt(l.cant, l.unidad)} × ${eur(l.precio)}</small></span><b class="n">${eur(l.importe)}</b></li>`).join('')
      : `<li class="to"><button data-a="listado" data-p="${g.p}"><span class="x">Listado de lo comprado<small>${N.porProducto(g.tickets, db).length} productos en ${g.tickets.length} compra${g.tickets.length > 1 ? 's' : ''}</small></span><span class="n">Ver</span></button></li>` + g.tickets.map(filaTicket).join('')}</ul></section>`).join('')}`;
  },
  estadisticas() {
    const T = tickets(); if (!T.length) return sinTickets();
    const m = v.estModo, d = N.serie(T, m, { dia: 14, semana: 12, mes: 12, anio: 5 }[m], hoy()); d.modo = m;
    if (!v.estSel || !d.some(x => x.p === v.estSel)) v.estSel = [...d].reverse().find(x => x.total)?.p || d[d.length - 1].p;
    const X = T.filter(t => N.periodo(t.fecha, m) === v.estSel), tot = N.r2(X.reduce((a, t) => a + t.total, 0)), ant = N.r2(T.filter(t => N.periodo(t.fecha, m) === N.mover(v.estSel, m, -1)).reduce((a, t) => a + t.total, 0));
    const P = N.porProducto(X, db), C = N.porCategoria(X, db), K = N.cambios(T, db).slice(0, 12), con = d.filter(x => x.total), porT = ['mercadona', 'consum', 'otra'].map(k => [k, N.r2(X.filter(t => t.tienda === k).reduce((a, t) => a + t.total, 0))]).filter(x => x[1]);
    return `<div class="todo">${seg('eModo', m, MODOS)}</div>
    <section class="p todo"><h2>Gasto por ${{ dia: 'días', semana: 'semanas', mes: 'meses', anio: 'años' }[m]} <small>Toca una barra para ver el detalle</small></h2><div class="c">${barras(d, v.estSel, p => N.nombrePeriodo(p, m), 'eSel', true)}</div></section>
    <section class="p todo"><h2>${esc(N.nombrePeriodo(v.estSel, m))}</h2><div class="kpi"><div><span>Gastado</span><b>${eur(tot)}</b>${varia(tot, ant)}</div><div><span>Compras</span><b>${X.length}</b><em>${porT.map(([k, n]) => `${TIENDAS[k] || 'Otras'} ${eur(n)}`).join(' · ')}</em></div><div><span>Media por compra</span><b>${X.length ? eur(tot / X.length) : '—'}</b></div><div><span>Media por ${{ dia: 'día', semana: 'semana', mes: 'mes', anio: 'año' }[m]}</span><b>${eur(con.reduce((a, x) => a + x.total, 0) / (con.length || 1))}</b><em>contando los que hay compras</em></div></div></section>
    ${X.length ? `<div class="col"><section class="p"><h2>En qué se va</h2>${barrasH(C.filter(c => c.importe > 0).map(c => ({ nom: c.cat, v: c.importe })), tot)}</section></div>
    <div class="col"><section class="p"><h2>Productos <small>por gasto</small></h2><ul class="l">${P.slice(0, 15).map(filaProd).join('')}</ul></section></div>` : ''}
    <section class="p todo"><h2>Precios que han cambiado <small>entre tus tickets</small></h2>${K.length ? `<ul class="l">${K.map(k => `<li class="to"><button data-a="prod" data-id="${esc(k.id)}"><span class="x">${esc(k.nombre)}<small>${tienda(k.tienda)} ${fcorta(k.f1)} a ${fcorta(k.f2)}</small></span><span class="n"><b class="${k.pct > 0 ? 'sube' : 'baja'}">${k.pct > 0 ? '+' : '−'}${Math.abs(k.pct).toFixed(1).replace('.', ',')} %</b><small>${eur(k.de)} → ${eur(k.a)}</small></span></button></li>`).join('')}</ul>` : '<div class="c">Saldrán aquí cuando tengas el mismo producto en tickets de días distintos.</div>'}</section>
    <div class="todo fila">${btn('csv', 'Exportar todo a Excel (CSV)')}</div>`;
  },
  lista() {
    const Ls = listas(); if (!Ls.some(l => l.id === lista)) lista = Ls[0]?.id || null;
    const L = db.listas[lista];
    if (!L) return `<section class="p todo vacio"><h2 style="background:none;border:0;justify-content:center">Haz tu primera lista</h2><p>Apunta lo que necesitas o parte de lo que sueles comprar. La app te dice en qué tienda sale más barato.</p>${btn('lNueva', ic('mas') + 'Nueva lista', 'pr')} ${tickets().length ? btn('lFrec', 'Empezar con lo de siempre') : ''}</section>`;
    const r = N.resumenLista(db, L.items), pend = r.filas.filter(f => !f.it.hecho), faltan = r.filas.some(f => !f.p.mercadona || !f.p.consum), mx = Math.max(r.mercadona, r.consum) || 1;
    const op = (k, n, val, col) => `<button data-a="rep" data-k="${k}" aria-pressed="${v.reparto === k}"><span>${n}</span><b class="n">${eur(val)}</b><span class="pista"><i style="width:${val / mx * 100}%;background:${col}"></i></span></button>`;
    const de = f => v.reparto !== 'repartido' ? v.reparto : f.c.mejor && f.c.mejor !== 'igual' ? f.c.mejor : f.c.mercadona ? 'mercadona' : f.c.consum ? 'consum' : 'mercadona';
    const fila = f => { const k = de(f), x = f.c[k], y = f.c[k === 'consum' ? 'mercadona' : 'consum'];
      return `<li class="${f.it.hecho ? 'hecho' : ''}" style="padding:6px 12px 6px 4px"><input type="checkbox" class="ck" data-c="hecho" data-id="${esc(f.p.id)}" aria-label="${esc(nomP(f.p))} comprado" ${f.it.hecho ? 'checked' : ''}><button class="x" data-a="item" data-id="${esc(f.p.id)}" style="border:0;background:none;text-align:left;padding:6px 0"><span>${esc(nomP(f.p))}</span><small>${cantTxt(f.it.cant, f.p.unidad)}${x?.envases && x.envases !== f.it.cant ? ` · coge ${x.envases}` : ''}${x && x.de !== 'ticket' ? ' · ' + esc(x.nombre) : ''}${(x && !x.ok) || (y && !y.ok) ? ' · <span class="duda">por revisar</span>' : y && !f.c.igual ? ' · <span class="duda">otro envase</span>' : ''}</small></button><span class="n"><b>${x ? eur(x.coste) : '—'}</b><small>${y ? `${k === 'consum' ? 'Merc.' : 'Consum'} ${eur(y.coste)}` : x ? 'sin comparar' : 'sin precio'}</small></span></li>`; };
    const grupos = ['mercadona', 'consum'].map(k => [k, pend.filter(f => de(f) === k)]).filter(g => g[1].length), hechos = r.filas.filter(f => f.it.hecho);
    return `<div class="todo fila"><label class="crece"><select data-c="lista" aria-label="Lista">${Ls.map(l => `<option value="${l.id}" ${l.id === lista ? 'selected' : ''}>${esc(l.nombre)}</option>`).join('')}</select></label>${btn('lNueva', ic('mas'), 'ic', 'aria-label="Nueva lista"')}${btn('lComparte', ic('compartir'), 'ic', 'aria-label="Compartir la lista"')}</div>
    <form class="todo fila" data-f="add"><input class="crece" name="q" list="dl" placeholder="Añadir producto" aria-label="Añadir producto" autocomplete="off" enterkeyhint="done" style="width:auto"><button class="b pr">Añadir</button><datalist id="dl">${productos().map(p => `<option value="${esc(nomP(p))}">`).join('')}</datalist></form>
    ${L.items.length ? `<section class="p todo"><h2>Dónde sale mejor ${r.comunes ? `<small>${r.comunes} de ${r.filas.length} con precio en las dos</small>` : ''}</h2>${r.comunes ? `<div class="vs">${op('mercadona', 'Todo en Mercadona', r.mercadona, 'var(--mer)')}${op('consum', 'Todo en Consum', r.consum, 'var(--con)')}${op('repartido', 'Cada cosa en la más barata', r.repartido, 'var(--ac)')}</div><div class="c" style="padding-top:0"><p>${r.mercadona === r.consum ? 'Cuesta lo mismo en las dos.' : `<b>${r.mercadona < r.consum ? 'Mercadona' : 'Consum'}</b> sale ${eur(Math.abs(r.mercadona - r.consum))} más barato.`} ${N.r2(Math.min(r.mercadona, r.consum) - r.repartido) > 0 ? `Repartiendo te ahorras otros ${eur(N.r2(Math.min(r.mercadona, r.consum) - r.repartido))}.` : ''}</p><p class="sub">Cuentas a igual cantidad (por kilo, litro o unidad).${r.dudas ? ` ${r.dudas} por revisar: comprueba que sea el mismo producto.` : ''}${r.distintos ? ` ${r.distintos} con envases que no se pueden comparar: se suma el precio de cada envase.` : ''}</p></div>` : '<div class="c">Trae los precios para comparar Mercadona y Consum.</div>'}<div class="c fila" style="padding-top:0">${btn('lPrecios', ic('euro') + (faltan ? 'Traer precios' : 'Actualizar precios'), 'pr')}${r.dudas ? btn('dudas', `Revisar ${r.dudas}`) : ''}</div></section>
    ${grupos.map(([k, fs]) => `<section class="p todo"><h2>${tienda(k)}<b class="n">${eur(N.r2(fs.reduce((a, f) => a + (f.c[k]?.coste || 0), 0)))}</b></h2><ul class="l">${fs.map(fila).join('')}</ul></section>`).join('')}
    ${hechos.length ? `<section class="p todo"><h2>En el carro <small>${hechos.length}</small></h2><ul class="l">${hechos.map(fila).join('')}</ul></section>` : ''}` : '<section class="p todo"><div class="c">La lista está vacía. Escribe arriba el primer producto.</div></section>'}
    <div class="todo fila">${tickets().length ? btn('lFrec', 'Añadir lo de siempre') : ''}${hechos.length ? btn('lLimpia', 'Quitar lo comprado') : ''}${btn('lNombre', 'Cambiar nombre')}${btn('lBorra', 'Borrar lista', 'mal')}</div>`;
  },
  productos() {
    if (!tickets().length) return sinTickets();
    return `<div class="todo">${seg('pPer', v.prodPer, N.PERIODOS)}</div><div class="todo g2"><select data-c="ord" aria-label="Ordenar por">${[['veces', 'Más veces'], ['cant', 'Más cantidad'], ['importe', 'Más gasto'], ['ultima', 'Más reciente'], ['nombre', 'Por nombre']].map(([k, n]) => `<option value="${k}" ${k === v.prodOrd ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-c="cat" aria-label="Categoría"><option value="">Todas</option>${N.CATEGORIAS.filter(c => productos().some(p => p.cat === c)).map(c => `<option ${c === v.prodCat ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <div class="todo"><input type="search" data-q="prod" placeholder="Buscar producto" aria-label="Buscar producto" value="${esc(v.prodQ)}"></div>
    <section class="p todo"><h2>Lo que más compras <small id="pn"></small></h2><ul class="l" id="pl"></ul></section>`;
  },
  ajustes() {
    const n = tickets().length;
    return `<div class="col"><section class="p"><h2>Base de datos</h2><div class="c">${pc ? '<p>Estás usando los datos del PC por la Wi-Fi: todo se guarda allí al momento.</p>' : `<p>${E.nombre ? `Trabajas con <b>${esc(E.nombre)}</b>.` : 'Todavía no la has guardado en iCloud Drive.'} ${E.sucio ? 'Tienes cambios sin guardar en iCloud.' : ''}</p><p class="sub">Al abrir compra.db se une con lo que ya tienes aquí: no se pierde nada.</p><div class="fila">${btn('guardarDb', 'Guardar', 'pr')}${btn('abrirDb', 'Abrir compra.db')}</div>`}<p class="sub" style="margin-top:12px">${n} ticket${n === 1 ? '' : 's'}, ${productos().length} productos y ${listas().length} lista${listas().length === 1 ? '' : 's'}.</p></div></section></div>
    <div class="col"><section class="p"><h2>Aspecto y precios</h2><div class="c"><label class="k">Tema<select data-c="tema">${[['', 'Como el dispositivo'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, x]) => `<option value="${k}" ${k === (localTema() || '') ? 'selected' : ''}>${x}</option>`).join('')}</select></label><br><label class="k">Zona de precios de Mercadona<select data-c="almacen"><option value="">Según tus tickets</option>${[['vlc1', 'Valencia y Castellón'], ['alc1', 'Alicante, Murcia y Albacete'], ['mad1', 'Madrid y centro'], ['bcn1', 'Barcelona y nordeste'], ['svq1', 'Sevilla y sur']].map(([k, x]) => `<option value="${k}" ${k === db.ajustes.almacen ? 'selected' : ''}>${x}</option>`).join('')}</select></label><p class="sub">Los precios son los de las tiendas online. En la tienda física pueden cambiar algo.</p></div></section></div>`;
  },
};
const filaProd = x => `<li class="to"><button data-a="prod" data-id="${esc(x.id)}"><span class="x">${esc(x.nombre)}<small>${cantTxt(x.cant, x.unidad)} en ${x.veces} compra${x.veces > 1 ? 's' : ''}</small></span><b class="n">${eur(x.importe)}</b></button></li>`;
function pintaProds() {
  const q = N.sinTildes(v.prodQ).toLowerCase(), k = v.prodOrd, T = N.desde(tickets(), v.prodPer, hoy());
  let P = N.habitos(T, db).filter(x => (!v.prodCat || x.cat === v.prodCat) && N.sinTildes(x.nombre + ' ' + (db.productos[x.id]?.nombre || '')).toLowerCase().includes(q));
  if (k === 'nombre') P.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); else if (k !== 'veces') P.sort((a, b) => a[k] < b[k] ? 1 : a[k] > b[k] ? -1 : 0);
  const mx = Math.max(1, ...P.map(x => x.veces));
  $('#pn').textContent = `${P.length} en ${T.length} compra${T.length === 1 ? '' : 's'}`;
  $('#pl').innerHTML = P.slice(0, 300).map(x => `<li class="to"><button data-a="prod" data-id="${esc(x.id)}"><span class="x">${esc(x.nombre)}<small>${cantTxt(x.cant, x.unidad)} · ${eur(x.importe)}${x.cada ? ` · cada ${x.cada} días` : ''}</small><div class="hb" style="width:${x.veces / mx * 100}%"></div></span><span class="n"><b>${x.veces} ${x.veces === 1 ? 'vez' : 'veces'}</b><small>${fcorta(x.ultima)}</small></span></button></li>`).join('') || '<li>Nada en este periodo.</li>';
}
const localTema = () => { try { return localStorage.getItem('jdc-tema'); } catch { return ''; } };
function tema() { document.documentElement.dataset.tema = localTema() || (matchMedia('(prefers-color-scheme:dark)').matches ? 'oscuro' : 'claro'); }

// ------------------------------------------------------------------ ficha de producto y parejas
function verProducto(id) {
  const p = db.productos[id]; if (!p) return; const h = N.historial(db, id), tiendas = v.sec === 'lista', k = tiendas ? N.comparar(db, p, 1) : {}, x = N.habitos(tickets(), db).find(z => z.id === id);
  const caja = t => { const w = p[t], u = N.precioEn(db, p, t); return `<section class="p" style="margin-top:10px"><h2>${tienda(t)}<b class="n">${u ? precioTxt(p, u) : 'sin precio'}</b></h2><div class="c">${w ? `<p>${enlace(w.url) ? `<a href="${enlace(w.url)}" target="_blank" rel="noopener" style="color:var(--ac)">${esc(w.nombre)}</a>` : esc(w.nombre)}<span class="sub">${w.ref ? `${eur(w.ref)} por ${w.base} · ` : ''}${w.manual ? 'puesto a mano' : 'web'} el ${fcorta(w.fecha)}${w.oferta ? ' · en oferta' : ''}${w.falta ? ' · ya no sale en la web' : ''}</span></p>` : u ? `<p class="sub">Del ticket del ${fcorta(u.fecha)}</p>` : ''}<div class="fila">${w && !w.ok ? btn('ok', 'Es el mismo', 'pr', `data-id="${esc(id)}" data-t="${t}"`) : ''}${btn('busca', w ? 'Elegir otro' : 'Buscar en la web', '', `data-id="${esc(id)}" data-t="${t}"`)}${btn('mano', 'Precio a mano', '', `data-id="${esc(id)}" data-t="${t}"`)}</div></div></section>`; };
  abre(nomP(p), `<div class="c"><div class="g2"><label class="k">Nombre<input data-c="alias" data-id="${esc(id)}" value="${esc(nomP(p))}"></label><label class="k">Categoría<select data-c="pcat" data-id="${esc(id)}">${N.CATEGORIAS.map(c => `<option ${c === p.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
  ${k.mejor ? `<p class="av" style="margin-top:10px">${!k.igual ? 'Los envases no se pueden comparar por kilo o litro: mira que sean parecidos.' : k.mejor === 'igual' ? 'Cuesta lo mismo en las dos.' : `A igual cantidad sale mejor en <b>${TIENDAS[k.mejor]}</b>: ${eur(k[k.mejor].coste)} frente a ${eur(k[k.mejor === 'consum' ? 'mercadona' : 'consum'].coste)}.`}</p>` : ''}${x ? `<section class="p" style="margin-top:10px"><div class="kpi" style="grid-template-columns:repeat(2,1fr)"><div><span>Comprado</span><b>${x.veces} ${x.veces === 1 ? 'vez' : 'veces'}</b><em>${x.cada ? `cada ${x.cada} días más o menos` : ''}</em></div><div><span>Gastado</span><b>${eur(x.importe)}</b><em>${cantTxt(x.cant, x.unidad)}</em></div></div></section>` : ''}${tiendas ? caja('mercadona') + caja('consum') : ''}
  ${h.length ? `<section class="p" style="margin-top:10px"><h2>Lo que has pagado <small>${p.unidad === 'kg' ? 'por kilo' : 'por unidad'}</small></h2>${h.length > 1 ? `<div class="c">${lineaPrecio(h)}</div>` : ''}<ul class="l">${[...h].reverse().slice(0, 12).map(x => `<li><span class="x">${fcorta(x.fecha)} ${tienda(x.tienda)}</span><b class="n">${eur(x.precio)}</b></li>`).join('')}</ul></section>` : ''}</div>`,
  (h.length ? '' : btn('pBorra', 'Borrar', 'mal', `data-id="${esc(id)}"`)) + btn('aLista', 'Añadir a la lista', 'pr', `data-id="${esc(id)}"`));
}
let cands = [];
async function buscarPareja(id, t, q) {
  const p = db.productos[id]; q ??= N.consulta(p, t);
  const web = t === 'consum' ? 'https://tienda.consum.es/es/s/' + encodeURIComponent(q) : 'https://tienda.mercadona.es/search-results?query=' + encodeURIComponent(q);
  abre(`${nomP(p)} en ${TIENDAS[t]}`, `<div class="c"><form class="fila" data-f="busca" data-id="${esc(id)}" data-t="${t}"><input class="crece" name="q" value="${esc(q)}" aria-label="Buscar" enterkeyhint="search" style="width:auto"><button class="b pr">Buscar</button></form></div><div id="cs"><div class="c">Buscando…</div></div>`, `<a class="b" href="${esc(web)}" target="_blank" rel="noopener">Abrir la web</a>` + btn('mano', 'Precio a mano', '', `data-id="${esc(id)}" data-t="${t}"`));
  try {
    const otra = t === 'consum' ? p.mercadona : p.consum; cands = N.elegir(p, await buscarEn(t, q), q, N.historial(db, id, t).pop()?.precio, otra).orden;
    if ($('#cs')) $('#cs').innerHTML = cands.length ? `<ul class="l">${cands.slice(0, 20).map((c, i) => `<li class="to"><button data-a="elige" data-i="${i}" data-id="${esc(id)}" data-t="${t}" data-b="${esc(q)}"><span class="x">${esc(c.nombre)}<small>${esc([c.formato, c.marca, c.oferta && 'en oferta'].filter(Boolean).join(' · '))}</small></span><span class="n"><b>${eur(c.precio)}</b><small>${c.ref ? eur(c.ref) + '/' + c.base : ''}</small></span></button></li>`).join('')}</ul>` : '<div class="c">Nada con esas palabras. Prueba con menos.</div>';
  } catch (e) { if ($('#cs')) $('#cs').innerHTML = `<div class="c"><p class="av">${esc(fallo(t, e))}</p></div>`; }
}
function aMano(id, t) {
  const p = db.productos[id], w = p[t];
  abre(`Precio en ${TIENDAS[t]}`, `<form class="c" data-f="mano" data-id="${esc(id)}" data-t="${t}"><p>${esc(nomP(p))}</p><div class="g2"><label class="k">Precio del envase (€)<input name="precio" inputmode="decimal" required value="${w ? String(w.precio).replace('.', ',') : ''}"></label><label class="k">Cuánto trae<input name="tam" inputmode="decimal" value="${w?.ref ? String(+(w.precio / w.ref).toFixed(3)).replace('.', ',') : p.unidad === 'kg' ? '1' : ''}" placeholder="0,75"></label><label class="k">Medida<select name="base">${['kg', 'L', 'ud', 'lavado', 'm'].map(b => `<option ${b === (w?.base || (p.unidad === 'kg' ? 'kg' : 'ud')) ? 'selected' : ''}>${b}</option>`).join('')}</select></label></div><p class="sub">Con lo que trae el envase puedo comparar tamaños distintos.</p><button class="b pr ancho">Guardar precio</button></form>`);
}

// ------------------------------------------------------------------ acciones
const L = () => db.listas[lista];
const nuevaLista = n => { const id = N.uid(); db.listas[id] = { id, nombre: n || 'Compra del ' + fcorta(hoy()), creada: Date.now(), items: [], mod: Date.now() }; lista = id; };
function meter(prod, cant = 1) { if (!L() || L().borrado) nuevaLista(); const it = L().items.find(i => i.prod === prod); if (it) { if (it.hecho) { it.hecho = false; it.cant = cant; } else it.cant = +(it.cant + cant).toFixed(3); } else L().items.push({ prod, cant }); toca(L()); }
async function descarga(nombre, texto, tipo) {
  const f = new File([texto], nombre, { type: tipo });
  if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  baja(f); return true;
}
const baja = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
const acc = {
  sec: d => ir(d.k), ajustes: () => ir('ajustes'), cierra, pdf: () => $('#fPdf').click(), ticket: d => verTicket(d.id), prod: d => verProducto(d.id),
  nuevoT: () => editar({ tienda: 'consum', fecha: hoy(), hora: '', factura: '', total: 0, lineas: [{ nombre: '', cant: 1, unidad: 'ud', precio: 0, importe: 0 }] }),
  tEdita: d => editar(db.tickets[d.id]), tBorra: d => confirma('Borrar ticket', 'Se quita de las compras y de las estadísticas.', 'Borrar ticket', () => { borra('tickets', d.id); guardar(); pinta(); }),
  tLista: d => { nuevaLista(); for (const l of db.tickets[d.id].lineas) meter(l.prod, l.cant); guardar(); cierra(); ir('lista'); },
  eMas: () => { ed.t.lineas.push({ nombre: '', cant: 1, unidad: 'ud', precio: 0, importe: 0 }); ed.tocado = true; pintaLineas(); $$('#eL [data-e=nombre]').pop().focus(); },
  eQuita: d => { ed.t.lineas.splice(+d.i, 1); ed.tocado = true; pintaLineas(); },
  eOk: async () => {
    const t = ed.t; t.tienda = $('#eT').value; t.fecha = $('#eF').value; t.lineas = t.lineas.filter(l => l.nombre.trim());
    if (!t.fecha) return aviso('Falta la fecha.'); if (!t.lineas.length) return aviso('Añade al menos un artículo.');
    if (ed.tocado) t.total = N.r2(t.lineas.reduce((a, l) => a + l.importe, 0));
    const g = N.guardarTicket(db, t); if (ed.datos) subePdf(g.id, ed.datos); const s = ed.luego; ed = null; cierra(); await guardar(); ir('compras'); aviso('Ticket guardado'); s?.();
  },
  pPer: d => { v.prodPer = d.k; pinta(); }, cModo: d => { v.comprasModo = d.k; pinta(); }, eModo: d => { v.estModo = d.k; v.estSel = null; pinta(); }, eSel: d => { v.estSel = d.p; pinta(); }, irMes: d => { v.estModo = 'mes'; v.estSel = d.p; ir('estadisticas'); },
  listado: d => { const m = v.comprasModo, X = tickets().filter(t => N.periodo(t.fecha, m) === d.p), P = N.porProducto(X, db); abre(N.nombrePeriodo(d.p, m), N.porCategoria(X, db).map(c => `<section><h2 style="font-size:14px;margin:0;padding:9px 12px;background:var(--cab);color:var(--cabt);display:flex;justify-content:space-between"><span>${c.cat}</span><span class="n">${eur(c.importe)}</span></h2><ul class="l">${P.filter(x => x.cat === c.cat).map(filaProd).join('')}</ul></section>`).join(''), btn('cierra', 'Cerrar')); },
  csv: () => { const f = [['Fecha', 'Hora', 'Tienda', 'Ticket', 'Producto', 'Categoría', 'Cantidad', 'Unidad', 'Precio', 'Importe']]; for (const t of tickets()) for (const l of t.lineas) f.push([fcorta(t.fecha), t.hora, TIENDAS[t.tienda] || 'Otra', t.factura, nomL(l), db.productos[l.prod]?.cat, String(l.cant).replace('.', ','), l.unidad, l.precio.toFixed(2).replace('.', ','), l.importe.toFixed(2).replace('.', ',')]); descarga('Compras.csv', '\ufeff' + f.map(r => r.map(c => `"${String(c ?? '').replace(/^(?=[=+@])/, "'").replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv'); },
  rep: d => { v.reparto = d.k; pinta(); }, lNueva: () => { nuevaLista(); guardar(); pinta(); },
  lFrec: () => { const n = tickets().length, P = N.porProducto(tickets(), db).sort((a, b) => b.veces - a.veces).filter(x => n < 4 || x.veces >= 2).slice(0, 60); abre('Lo de siempre', `<ul class="l">${P.map(x => `<li><input type="checkbox" class="ck fr" value="${esc(x.id)}" id="f-${esc(x.id)}"><label class="x" for="f-${esc(x.id)}">${esc(x.nombre)}<small>${x.veces} compra${x.veces > 1 ? 's' : ''}</small></label></li>`).join('')}</ul>`, btn('frOk', 'Añadir a la lista', 'pr')); },
  frOk: () => { $$('.fr:checked').forEach(c => meter(c.value)); guardar(); cierra(); pinta(); },
  lLimpia: () => { L().items = L().items.filter(i => !i.hecho); toca(L()); guardar(); pinta(); },
  lBorra: () => confirma('Borrar lista', `Se borra «${L().nombre}». Los productos y sus precios se quedan.`, 'Borrar lista', () => { borra('listas', lista); lista = null; guardar(); pinta(); }),
  lNombre: () => abre('Nombre de la lista', `<form class="c" data-f="nombre"><label class="k">Nombre<input name="n" value="${esc(L().nombre)}" required></label><br><button class="b pr ancho">Guardar</button></form>`),
  lComparte: () => { const r = N.resumenLista(db, L().items), txt = L().nombre + '\n' + ['mercadona', 'consum'].map(k => { const f = r.filas.filter(f => !f.it.hecho && (v.reparto !== 'repartido' ? v.reparto === k : (f.c.mejor === 'consum' || (!f.c.mercadona && f.c.consum)) === (k === 'consum'))); return f.length ? `\n${TIENDAS[k].toUpperCase()}\n` + f.map(f => `- ${nomP(f.p)}: ${cantTxt(f.it.cant, f.p.unidad)}${f.c[k] ? ' (' + eur(f.c[k].coste) + ')' : ''}`).join('\n') : ''; }).filter(Boolean).join('\n'); navigator.share ? navigator.share({ text: txt }).catch(() => {}) : navigator.clipboard?.writeText(txt).then(() => aviso('Lista copiada')); },
  lPrecios: () => traerPrecios(L().items.map(i => i.prod), !L().items.some(i => ['mercadona', 'consum'].some(t => { const w = db.productos[i.prod]?.[t]; return !w || (!w.manual && w.fecha !== hoy()); }))),
  item: d => { const p = db.productos[d.id], it = L().items.find(i => i.prod === d.id), c = N.comparar(db, p, it.cant); abre(nomP(p), `<div class="c"><div class="fila"><span class="crece">Cantidad</span><div class="pm"><button data-a="cant" data-n="-1" data-id="${esc(d.id)}" aria-label="Menos">−</button><output>${cantTxt(it.cant, p.unidad)}</output><button data-a="cant" data-n="1" data-id="${esc(d.id)}" aria-label="Más">+</button></div></div></div><ul class="l" style="border-top:1px solid var(--b2)">${['mercadona', 'consum'].map(t => `<li><span class="x">${tienda(t)}<small>${c[t] ? esc(c[t].nombre) + (c[t].envases ? ` · ${c[t].envases} × ${eur(c[t].precio)}` : '') : 'sin precio'}</small></span><b class="n">${c[t] ? eur(c[t].coste) : '—'}</b></li>`).join('')}</ul>`, btn('iQuita', 'Quitar', 'mal', `data-id="${esc(d.id)}"`) + btn('prod', 'Ver producto y precios', '', `data-id="${esc(d.id)}"`) + btn('cierra', 'Hecho', 'pr')); },
  cant: d => { const it = L().items.find(i => i.prod === d.id), paso = db.productos[d.id].unidad === 'kg' ? .25 : 1; it.cant = Math.max(paso, +(it.cant + paso * d.n).toFixed(3)); toca(L()); guardar(); pinta(); acc.item(d); },
  iQuita: d => { L().items = L().items.filter(i => i.prod !== d.id); toca(L()); guardar(); cierra(); pinta(); },
  aLista: d => { meter(d.id); guardar(); cierra(); pinta(); aviso(`Añadido a «${L().nombre}»`); }, pBorra: d => { for (const l of listas()) if (l.items.some(i => i.prod === d.id)) { l.items = l.items.filter(i => i.prod !== d.id); toca(l); } borra('productos', d.id); guardar(); cierra(); pinta(); },
  ok: d => { const p = db.productos[d.id]; p[d.t] = { ...p[d.t], ok: true }; toca(p); guardar(); pinta(); revisando ? acc.dudas() : verProducto(d.id); },
  busca: d => buscarPareja(d.id, d.t), mano: d => aMano(d.id, d.t),
  elige: d => { const p = db.productos[d.id]; p[d.t] = ficha(cands[+d.i], true, d.id); toca(p); guardar(); pinta(); revisando ? acc.dudas() : verProducto(d.id); },
  dudas: () => {
    const ids = L().items.map(i => i.prod), D = ids.flatMap(id => ['mercadona', 'consum'].filter(t => db.productos[id]?.[t] && !db.productos[id][t].ok).map(t => [db.productos[id], t]));
    if (!D.length) { revisando = false; cierra(); return aviso('No hay parejas por revisar'); }
    abre(`¿Es el mismo producto? (${D.length})`, `<ul class="l">${D.slice(0, 40).map(([p, t]) => `<li style="flex-wrap:wrap"><span class="x" style="flex-basis:100%">${esc(nomP(p))}<small>${tienda(t)} ${esc(p[t].nombre)} · ${eur(p[t].precio)}${p[t].ref ? ` (${eur(p[t].ref)}/${p[t].base})` : ''}</small></span>${btn('ok', 'Sí', 'pr', `data-id="${esc(p.id)}" data-t="${t}"`)}${btn('busca', 'Elegir otro', '', `data-id="${esc(p.id)}" data-t="${t}"`)}</li>`).join('')}</ul>`, btn('okTodo', 'Todas están bien'), () => revisando = false); revisando = true;
    acc.okTodo = () => { for (const [p, t] of D) { p[t] = { ...p[t], ok: true }; toca(p); } guardar(); cierra(); pinta(); };
  },
  abrirDb: () => $('#fDb').click(), guardarDb: () => guardarDb().catch(e => aviso(e.message)), nuevaDb: () => { E.usado = true; sesion(); pinta(); },
};
let revisando = false;
const formularios = {
  add: f => { const n = f.q.value.trim(); if (!n) return; const c = N.sinTildes(n).toLowerCase(), p = productos().find(p => [p.nombre, p.alias].some(x => x && N.sinTildes(x).toLowerCase() === c)) || N.fichaProducto(db, n); meter(p.id); guardar(); pinta(); $('[data-f=add] input').focus(); },
  nombre: f => { L().nombre = f.n.value.trim() || L().nombre; toca(L()); guardar(); cierra(); pinta(); },
  busca: f => buscarPareja(f.dataset.id, f.dataset.t, f.q.value.trim()),
  mano: f => { const { id, t } = f.dataset, precio = N.num(f.precio.value), tam = N.num(f.tam.value), p = db.productos[id]; if (!(precio > 0)) return aviso('Escribe el precio, por ejemplo 1,85.'); p[t] = { id: '', nombre: p[t]?.nombre || nomP(p), precio, ref: tam > 0 ? precio / tam : null, base: tam > 0 ? f.base.value : null, fecha: hoy(), ok: true, manual: true }; toca(p); guardar(); pinta(); verProducto(id); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acc[b.dataset.a]?.(b.dataset); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); acc[e.target.dataset.a](e.target.dataset); } });
document.addEventListener('submit', e => { e.preventDefault(); formularios[e.target.dataset.f]?.(e.target); });
document.addEventListener('input', e => { if (e.target.dataset.q === 'prod') { v.prodQ = e.target.value; pintaProds(); } });
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset.c, id = t.dataset.id;
  if (c === 'hecho') { L().items.find(i => i.prod === id).hecho = t.checked; toca(L()); guardar(); pinta(); }
  if (c === 'lista') { lista = t.value; pinta(); } if (c === 'cat') { v.prodCat = t.value; pintaProds(); } if (c === 'ord') { v.prodOrd = t.value; pintaProds(); }
  if (c === 'alias') { const p = db.productos[id], n = t.value.trim(); if (n) { p.alias = n === p.nombre ? undefined : n; toca(p); guardar(); pinta(); $('#dlg h2').textContent = n; } }
  if (c === 'pcat') { const p = db.productos[id]; p.cat = t.value; toca(p); guardar(); pinta(); }
  if (c === 'tema') { try { localStorage.setItem('jdc-tema', t.value); } catch { /* sin memoria */ } tema(); } if (c === 'almacen') ajusta({ almacen: t.value });
});
$('#fPdf').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) meterPdfs(f); });
$('#fDb').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) abrirDb(f).then(() => aviso('Abierto: ' + f.name)).catch(() => aviso('Ese archivo no es una base de datos de Software control compras.')); });
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('soltar'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('soltar'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('soltar'); const f = [...e.dataTransfer.files].filter(f => /\.pdf$/i.test(f.name)); if (f.length) meterPdfs(f); });

function ir(s) { v.sec = s; pinta(); scrollTo(0, 0); $('#vista').focus({ preventScroll: true }); }
function pintaBarra() {
  const s = v.sec;
  $('#cab').innerHTML = `<img src="icono-180.png" alt="" width="32" height="32"><div class="tit"><h1>Software control compras</h1><span>${esc(pc ? 'Datos del PC' : E.nombre || 'En este dispositivo')}</span></div>${pc ? '' : `<button class="bb" data-a="abrirDb">Abrir</button><button class="bb guardar ${E.sucio ? 'sucio' : ''}" data-a="guardarDb">Guardar</button>`}<button class="bb" data-a="ajustes" aria-label="Ajustes" ${s === 'ajustes' ? 'aria-current="page"' : ''}>${ic('ajustes')}</button>`;
  $('#nav').innerHTML = SEC.map(([k, n]) => `<button data-a="sec" data-k="${k}" ${k === s ? 'aria-current="page"' : ''}>${n}</button>`).join('');
}
function pinta() {
  const s = v.sec, vacio = !pc && !E.usado;
  pintaBarra(); $('#nav').hidden = vacio; document.body.classList.toggle('nuevo', vacio);
  if (vacio && s !== 'ajustes') { $('#vista').innerHTML = `<section class="p todo" style="max-width:620px;margin:4vh auto 0"><div class="c" style="padding:22px"><h2 style="margin:0 0 6px;font-size:22px;color:var(--cabt)">Abre tu base de datos</h2><p style="color:var(--t2)">Es el archivo compra.db que usa el programa del PC. Búscalo en iCloud Drive.</p>${btn('abrirDb', 'Abrir compra.db…', 'pr ancho')}<p style="color:var(--t2);margin-top:18px">¿Aún no tienes? Empieza aquí y guárdala después en iCloud.</p>${btn('nuevaDb', 'Empezar una nueva', 'ancho')}</div></section>`; return; }
  const mas = s === 'inicio' || s === 'compras' ? `<div class="todo fila">${btn('pdf', ic('mas') + 'Añadir tickets PDF', 'pr crece')}${btn('nuevoT', 'A mano')}</div>` : '';
  $('#vista').innerHTML = (tickets().length ? mas : '') + S[s](); if (s === 'productos' && $('#pl')) pintaProds();
}

tema(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tema);
if (location.protocol === 'http:') try { pc = await api('estado'); } catch { pc = null; }
try {
  if (pc) { const r = await api('datos'); db = N.unir(db, r.db); rev = r.rev; }
  else { const d = await idb('readonly', s => s.get('actual')); if (d) { db = N.unir(db, JSON.parse(d.copia)); Object.assign(E, { ident: d.ident, nombre: d.nombre, sucio: d.sucio, usado: true }); } navigator.storage?.persist?.(); }
} catch { aviso('No se han podido cargar los datos.'); }
pinta();
if (!pc) sqljs().catch(() => {}); // se prepara ya: el iPhone solo abre «Compartir» si responde al momento al toque
if (pc) { setInterval(refrescar, 8000); document.addEventListener('visibilitychange', refrescar); }
else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
let anchoAnt = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - anchoAnt) > 60 && !$('#dlg').open) { anchoAnt = innerWidth; pinta(); } });
