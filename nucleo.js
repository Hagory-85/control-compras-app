// Software control compras · motor: lectura de tickets, base de datos, estadísticas y comparación. No toca la pantalla.
export const TIENDAS = { mercadona: 'Mercadona', consum: 'Consum' };
export const CATEGORIAS = ['Fruta y verdura', 'Carne', 'Pescado', 'Charcutería y quesos', 'Lácteos y huevos', 'Panadería y dulces',
  'Despensa', 'Congelados', 'Platos preparados', 'Bebidas', 'Limpieza y hogar', 'Higiene y perfumería', 'Bebé', 'Mascotas', 'Otros'];
const PALABRAS = [ // el orden importa: gana la primera que coincide
  ['Mascotas', 'gato|perro|pienso|arena gat'],
  ['Bebé', 'panal|toallitas beb|potito|papilla|leche contin'],
  ['Higiene y perfumería', 'champu|gel|dentif|cepillo|desod|colonia|crema facial|crema manos|maquin|compresa|tampon|jabon|serum|protector solar|algodon|bastoncillo|panuelo'],
  ['Limpieza y hogar', 'lejia|deterg|suaviz|lavavaj|fregas|friega|estropajo|bayeta|papel hig|higienico|servillet|bolsa bas|basura|cocina papel|rollo|limpia|amoniaco|ambientad|aluminio|film|vela|bombilla|pilas|escoba|insecticida'],
  ['Congelados', 'cong|helado|hielo|guisante ultra|croqueta|nugget'],
  ['Platos preparados', 'pizza|lasana|tortilla pat|ensaladilla|gazpacho|salmorejo|hummus|guacamole|empanad|sushi|caldo|sopa|pure'],
  ['Panadería y dulces', 'pan|barra|baguette|chapata|molde|bolleria|croissant|napolitana|magdalena|galleta|bizcocho|tarta|donut|turron|polvoron|mazapan|roscon|panettone|bombon|chocolate|choco|cacao|caramelo|chicle|cereales|rosquilleta|picos'],
  ['Charcutería y quesos', 'jamon|pavo|chorizo|salchichon|lomo embuch|fuet|mortadela|bacon|sobrasada|pate|queso|q|mozzarella|parmesano|longaniza curada|fiambre'],
  ['Lácteos y huevos', 'leche|yog|yogur|kefir|huevo|huevos|mantequilla|margarina|nata|cuajada|flan|natilla|natillas|batido|lcasei|casei|bifidus|gelatina|postre'],
  ['Pescado', 'salmon|merluza|bacalao|dorada|lubina|gamba|langostino|calamar|sepia|mejillon|pescad|boqueron|sardina fres|emperador|rape|pulpo|surimi'],
  ['Carne', 'pollo|pechuga|ternera|cerdo|lomo|hamburg|salchicha|longaniza|morcilla|cordero|conejo|carne|picada|costilla|solomillo|muslo|contramuslo|albondiga|burger'],
  ['Bebidas', 'agua|cerveza|vino|cola|refresco|zumo|cava|tonica|gaseosa|limonada|nestea|aquarius|isotonic|ginebra|ron|whisky|vermut|sidra|horchata|bebida'],
  ['Despensa', 'aceite|vinagre|sal|azucar|harina|impulsor|levadura|arroz|pasta|macarron|espagueti|fideo|lenteja|garbanzo|alubia|tomate frito|tomate trit|atun|conserva|aceituna|mayonesa|ketchup|salsa|especia|pimenton|oregano|cafe|infusion|te|miel|mermelada|patatas fri|snack|frutos secos|nuez|almendra|pistacho|cacahuete|maiz|edulcorante|caldo'],
  ['Fruta y verdura', 'platano|banana|manzana|pera|fresa|freson|naranja|mandarina|limon|uva|kiwi|melon|sandia|pina|mango|aguacate|melocoton|nectarina|cereza|ciruela|arandano|frambuesa|granada|caqui|tomate|lechuga|cebolla|ajo|ajos|patata|patatas|zanahoria|pimiento|calabacin|berenjena|pepino|brocoli|coliflor|espinaca|judia|champinon|seta|calabaza|puerro|apio|alcachofa|ensalada|canonigo|rucula|perejil|verdura|boniato'],
];
const ABREV = { yog: 'yogur', q: 'queso', choco: 'chocolate', lcasei: 'l.casei', cong: 'congelado', deterg: 'detergente', semi: 'semi', pq: '', bipack: '', pack: '',
  desnat: 'desnatada', semides: 'semidesnatada', choc: 'chocolate', hig: 'higiénico', nat: 'natural', veg: 'vegetal', integ: 'integral', past: 'pasta', tom: 'tomate' };

export const num = s => typeof s === 'number' ? s : parseFloat(String(s ?? '').trim().replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
export const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
export const sinTildes = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const clave = s => sinTildes(s).toLowerCase().replace(/[^a-z0-9%]+/g, '-').replace(/^-|-$/g, '') || 'sin-nombre';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/** «LECHE ENTERA PACK 6» → «Leche entera pack 6» */
export const nombreDe = p => { if (p.alias) return p.alias; const s = String(p.nombre || ''); if (s !== s.toUpperCase()) return s; const m = s.toLowerCase().replace(/^\P{L}*\p{L}/u, z => z.toUpperCase()); return m.replace(/^Q /, 'Queso ').replace(/^Yog /, 'Yogur ').replace(/^Choco /, 'Chocolate ').replace(/^Lcasei/, 'L.casei'); };
const palabras = s => sinTildes(s).toLowerCase().split(/[^a-z0-9%]+/).filter(Boolean);

export function categoriaDe(nombre) {
  const t = ' ' + palabras(nombre).join(' ');
  for (const [cat, lista] of PALABRAS)
    for (const p of lista.split('|')) if (p.length <= 3 ? (t + ' ').includes(' ' + p + ' ') : t.includes(' ' + p)) {
      if (cat === 'Lácteos y huevos' || cat === 'Panadería y dulces' || cat !== 'Fruta y verdura') return cat;
      return cat;
    }
  return 'Otros';
}

// ---------------------------------------------------------------- lectura del ticket
const IMP = '-?\\d{1,3}(?:\\.\\d{3})*,\\d{2}';
export function leerTicket(lineas) {
  const L = lineas.map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean), todo = L.join('\n');
  const t = { tienda: /mercadona|A-?46103834/i.test(todo) ? 'mercadona' : /consum\b|F-?46078986/i.test(todo) ? 'consum' : 'otra',
    fecha: '', hora: '', factura: '', cp: '', total: null, lineas: [], avisos: [] };
  let m = todo.match(/\b(\d{2})[/.-](\d{2})[/.-](\d{4}|\d{2})\b(?:\s+(?:a las\s+)?(\d{1,2}:\d{2}))?/);
  if (m) { t.fecha = `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2]}-${m[1]}`; t.hora = (m[4] || '').padStart(m[4] ? 5 : 0, '0'); }
  if ((m = todo.match(/factura\s+simplificada\s*:?\s*(?:n[ºo.]*\s*)?([A-Z0-9][A-Z0-9/-]{4,})/i))) t.factura = m[1];
  if ((m = todo.match(/^(\d{5})\s+[A-ZÁÉÍÓÚÑ]/m))) t.cp = m[1];
  let ini = L.findIndex(l => /descripci[oó]n/i.test(l)), fin = L.findIndex((l, i) => i > ini && /^(importe\s+)?total\b/i.test(l));
  if (fin < 0) fin = L.length;
  if (ini < 0) ini = Math.max(-1, L.slice(0, fin).findIndex(l => /\d{2}[/.-]\d{2}[/.-]\d{2,4}/.test(l)));
  if (fin < L.length && (m = L[fin].match(new RegExp(`(${IMP})\\s*€?$`)))) t.total = num(m[1]);
  const rePeso = new RegExp(`^(\\d+,\\d{1,3}) ?kg (?:x )?(\\d+,\\d{2}) ?€ ?/ ?kg (${IMP})$`, 'i');
  const reArt = new RegExp(`^(\\d+) (.+?)(?: (${IMP}))? (${IMP})$`), reLibre = new RegExp(`^(.+?)(?: (${IMP}))? (${IMP})(?: ?[A-Z€])?$`);
  let pend = null, sueltas = [];
  const mete = (nombre, cant, unidad, precio, importe) => t.lineas.push({ nombre, cant, unidad, precio: r2(precio), importe: r2(importe) });
  for (const l of L.slice(ini + 1, fin)) {
    if ((m = l.match(rePeso))) {
      if (pend) mete(pend, num(m[1]), 'kg', num(m[2]), num(m[3])); else { mete('ARTÍCULO A PESO', num(m[1]), 'kg', num(m[2]), num(m[3])); t.avisos.push('Hay un artículo a peso sin nombre.'); }
      pend = null; continue;
    }
    if (pend) { sueltas.push(pend); pend = null; }
    if ((m = l.match(reArt))) {
      const c = +m[1], imp = num(m[4]); let nom = m[2], pu = m[3] ? num(m[3]) : null;
      if (pu !== null && Math.abs(pu * c - imp) > 0.02) { nom += ' ' + m[3]; pu = null; }
      mete(nom, c, 'ud', pu ?? imp / c, imp);
    } else if ((m = l.match(/^\d+ (.+)$/))) pend = m[1];
    else if (t.tienda !== 'mercadona' && (m = l.match(reLibre)) && !/\biva\b|tarjeta|efectivo|cambio/i.test(l)) mete(m[1], 1, 'ud', num(m[3]), num(m[3]));
    else if (/^[^\d]{3,}$/.test(l) && !/cnt|importe|p\. unit/i.test(l)) pend = null; // cabecera de sección (PESCADO…)
    else if (/\d,\d{2}/.test(l)) sueltas.push(l);
  }
  if (pend) sueltas.push(pend);
  const suma = r2(t.lineas.reduce((a, x) => a + x.importe, 0));
  if (sueltas.length) t.avisos.push('No he entendido: ' + sueltas.slice(0, 4).join(' · '));
  if (t.total === null) { t.total = suma; t.avisos.push('No he encontrado el total: pongo la suma de los artículos.'); }
  else if (Math.abs(suma - t.total) > 0.01) t.avisos.push(`Los artículos suman ${eur(suma)} y el ticket ${eur(t.total)}.`);
  if (!t.fecha) t.avisos.push('No he encontrado la fecha.');
  if (!t.lineas.length) t.avisos.push('No he encontrado artículos.');
  return t;
}
/** Junta los trozos de texto que da pdf.js en líneas, de arriba abajo y de izquierda a derecha. */
export function lineasDePdf(items) {
  const filas = [];
  for (const i of items) {
    if (!i.str.trim()) continue;
    const x = i.transform[4], y = i.transform[5], f = filas.find(f => Math.abs(f.y - y) < 3);
    f ? f.t.push([x, i.str]) : filas.push({ y, t: [[x, i.str]] });
  }
  return filas.sort((a, b) => b.y - a.y).map(f => f.t.sort((a, b) => a[0] - b[0]).map(z => z[1]).join(' '));
}

// ---------------------------------------------------------------- base de datos (fichas con fecha de cambio: se pueden unir)
export const TABLAS = ['tickets', 'productos', 'listas'];
export const vacia = () => ({ app: 'Software control compras', version: 1, tickets: {}, productos: {}, listas: {}, ajustes: { mod: 0 } });
export function unir(a, b) {
  const s = vacia();
  for (const k of TABLAS) {
    Object.assign(s[k], a?.[k]);
    for (const [id, f] of Object.entries(b?.[k] || {})) if (!s[k][id] || (f.mod || 0) > (s[k][id].mod || 0)) s[k][id] = f;
  }
  s.ajustes = (b?.ajustes?.mod || 0) > (a?.ajustes?.mod || 0) ? b.ajustes : (a?.ajustes || s.ajustes);
  return s;
}
export const vivos = tabla => Object.values(tabla).filter(f => !f.borrado);
export const idTicket = t => t.factura ? `${t.tienda}-${clave(t.factura)}` : `${t.tienda}-${t.fecha}-${t.hora}-${Math.round(t.total * 100)}`;
export function fichaProducto(db, nombre, unidad = 'ud') {
  const id = clave(nombre);
  let p = db.productos[id];
  if (!p || p.borrado) p = db.productos[id] = { id, nombre, unidad, cat: categoriaDe(nombre), mod: Date.now() };
  return p;
}
export function guardarTicket(db, t) {
  const id = t.id || idTicket(t);
  for (const l of t.lineas) l.prod = fichaProducto(db, l.nombre, l.unidad).id;
  const { avisos, ...f } = t;
  return (db.tickets[id] = { ...f, id, mod: Date.now() });
}

// ---------------------------------------------------------------- periodos
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const aFecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d || 1, 12); };
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export function periodo(fecha, modo) {
  if (modo === 'dia') return fecha;
  if (modo === 'mes') return fecha.slice(0, 7);
  if (modo === 'anio') return fecha.slice(0, 4);
  const d = aFecha(fecha); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); // lunes de esa semana
}
export function mover(p, modo, n) {
  if (modo === 'anio') return String(+p + n);
  const d = aFecha(p);
  if (modo === 'mes') { d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); }
  d.setDate(d.getDate() + n * (modo === 'semana' ? 7 : 1)); return iso(d);
}
export function nombrePeriodo(p, modo, corto) {
  if (modo === 'anio') return p;
  const d = aFecha(p), m = MES[d.getMonth()];
  if (modo === 'mes') return corto ? m.slice(0, 3) : `${m} ${d.getFullYear()}`;
  if (modo === 'dia') return corto ? `${d.getDate()}/${d.getMonth() + 1}` : `${DIA[d.getDay()]} ${d.getDate()} de ${m} ${d.getFullYear()}`;
  if (corto) return `${d.getDate()}/${d.getMonth() + 1}`;
  const f = new Date(d); f.setDate(f.getDate() + 6);
  return `${d.getDate()} ${m.slice(0, 3)} – ${f.getDate()} ${MES[f.getMonth()].slice(0, 3)} ${f.getFullYear()}`;
}
export const eur = (v, dec = 2) => v === null || v === undefined || isNaN(v) ? '—' : v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }) + ' €';

export function agrupar(tickets, modo) {
  const g = new Map();
  for (const t of tickets) { const k = periodo(t.fecha, modo); if (!g.has(k)) g.set(k, []); g.get(k).push(t); }
  return [...g].sort((a, b) => a[0] < b[0] ? 1 : -1).map(([p, ts]) => ({ p, tickets: ts, total: r2(ts.reduce((a, t) => a + t.total, 0)) }));
}
export function serie(tickets, modo, n, hasta) {
  const s = Object.fromEntries(agrupar(tickets, modo).map(g => [g.p, g])), fin = periodo(hasta, modo);
  return Array.from({ length: n }, (_, i) => mover(fin, modo, i - n + 1)).map(p => ({ p, total: s[p]?.total || 0, n: s[p]?.tickets.length || 0 }));
}
export function porProducto(tickets, db) {
  const m = new Map();
  for (const t of tickets) for (const l of t.lineas) {
    const p = db.productos[l.prod] || { id: l.prod, nombre: l.nombre, cat: 'Otros' };
    const x = m.get(p.id) || { id: p.id, nombre: nombreDe(p), cat: p.cat, unidad: l.unidad, cant: 0, importe: 0, veces: 0, ult: null };
    x.cant += l.cant; x.importe += l.importe; if (x.ult !== t) { x.veces++; x.ult = t; } m.set(p.id, x);
  }
  return [...m.values()].map(({ ult, ...x }) => ({ ...x, importe: r2(x.importe), cant: Math.round(x.cant * 1000) / 1000 })).sort((a, b) => b.importe - a.importe);
}
export const PERIODOS = [['todo', 'Siempre'], ['anio', 'Año'], ['3m', '3 meses'], ['mes', 'Mes']];
export function desde(tickets, periodo_, hoy) {
  const d = aFecha(hoy); d.setDate(d.getDate() - 91);
  const ini = { anio: hoy.slice(0, 4) + '-01-01', mes: hoy.slice(0, 7) + '-01', '3m': iso(d) }[periodo_] || '';
  return tickets.filter(t => t.fecha >= ini);
}
/** porProducto() con la última compra y cada cuántos días se compra. Lo más comprado, primero. */
export function habitos(tickets, db) {
  const f = {}, ult = {};
  for (const t of [...tickets].sort((a, b) => a.fecha + (a.hora || '') < b.fecha + (b.hora || '') ? -1 : 1)) for (const l of t.lineas) { (f[l.prod] ||= new Set()).add(t.fecha); ult[l.prod] = l.precio; }
  return porProducto(tickets, db).map(x => {
    const fs = [...f[x.id]].sort(), dias = Math.round((aFecha(fs[fs.length - 1]) - aFecha(fs[0])) / 864e5);
    return { ...x, primera: fs[0], ultima: fs[fs.length - 1], precio: ult[x.id], cada: fs.length > 1 ? Math.floor(dias / (fs.length - 1) + 0.5) || null : null };
  }).sort((a, b) => b.veces - a.veces || b.cant - a.cant || sinTildes(a.nombre).localeCompare(sinTildes(b.nombre)));
}
export function porCategoria(tickets, db) {
  const m = {};
  for (const x of porProducto(tickets, db)) m[x.cat] = (m[x.cat] || 0) + x.importe;
  return Object.entries(m).map(([cat, v]) => ({ cat, importe: r2(v) })).sort((a, b) => b.importe - a.importe);
}
/** Precio pagado en cada compra, de más antiguo a más nuevo. */
export function historial(db, prod, tienda) {
  const h = [];
  for (const t of vivos(db.tickets)) if (!tienda || t.tienda === tienda) for (const l of t.lineas) if (l.prod === prod) h.push({ fecha: t.fecha, precio: l.precio, unidad: l.unidad, tienda: t.tienda, cant: l.cant });
  return h.sort((a, b) => a.fecha < b.fecha ? -1 : 1);
}
/** Subidas y bajadas: primer y último precio pagado de cada producto en la misma tienda. */
export function cambios(tickets, db) {
  const m = new Map();
  for (const t of [...tickets].sort((a, b) => a.fecha < b.fecha ? -1 : 1)) for (const l of t.lineas) {
    const k = t.tienda + '|' + l.prod, x = m.get(k);
    if (!x) m.set(k, { id: l.prod, tienda: t.tienda, unidad: l.unidad, de: l.precio, a: l.precio, f1: t.fecha, f2: t.fecha });
    else if (x.unidad === l.unidad) { x.a = l.precio; x.f2 = t.fecha; }
  }
  return [...m.values()].filter(x => x.de > 0 && x.f1 !== x.f2 && Math.abs(x.a - x.de) > 0.004)
    .map(x => ({ ...x, nombre: nombreDe(db.productos[x.id] || { nombre: x.id }), pct: (x.a / x.de - 1) * 100 })).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
}

// ---------------------------------------------------------------- precios de las tiendas
/** «100 ml» a 0,35 → 3,50 el litro. Devuelve el precio por kg, L o ud. */
export function normalizar(precioRef, formato) {
  const m = sinTildes(String(formato || '')).toLowerCase().trim().match(/^(\d+(?:[.,]\d+)?)?\s*(kilo|kgs?|grs?|g|litros?|lts?|l|ml|cl|docena|dc|uds?|unidad(?:es)?|u|lavados?|lav|lv|dosis|metros?|m)\b/);
  if (!(precioRef > 0) || !m) return { ref: null, base: null };
  const n = parseFloat((m[1] || '1').replace(',', '.')), u = m[2], v = precioRef / n;
  if (u.startsWith('k')) return { ref: v, base: 'kg' };
  if (u.startsWith('g')) return { ref: v * 1000, base: 'kg' };
  if (u === 'ml') return { ref: v * 1000, base: 'L' };
  if (u === 'cl') return { ref: v * 100, base: 'L' };
  if (u.startsWith('la') || u === 'lv' || u === 'dosis') return { ref: v, base: 'lavado' };
  if (u.startsWith('l')) return { ref: v, base: 'L' };
  if (u.startsWith('d')) return { ref: v / 12, base: 'ud' };
  if (u.startsWith('m')) return { ref: v, base: 'm' };
  return { ref: v, base: 'ud' };
}
export function deMercadona(j) {
  if (!Array.isArray(j?.hits)) throw new Error('formato');
  return j.hits.map(h => {
    const i = h.price_instructions || {}, precio = parseFloat(i.unit_price); // aquí el punto es decimal
    if (!(precio > 0)) return null;
    let n = normalizar(parseFloat(i.reference_price), i.reference_format);
    if (!n.ref) n = normalizar(parseFloat(i.bulk_price), i.reference_format);
    return { id: String(h.id ?? h.objectID), nombre: h.display_name || '', formato: h.packaging || '', precio, ...n, url: h.share_url || `https://tienda.mercadona.es/product/${h.id}`, img: h.thumbnail || '' };
  }).filter(Boolean);
}
export function deConsum(j) {
  const c = j?.catalog || j;
  if (!Array.isArray(c?.products)) throw new Error('formato');
  return c.products.map(p => {
    const d = p.productData || {}, pr = p.priceData?.prices || [], val = x => x?.value?.centAmount; // «centAmount» viene en euros
    const base = pr.find(x => x.id === 'PRICE') || pr[0], oferta = pr.find(x => x.id === 'OFFER_PRICE'), v = val(oferta) > 0 && val(oferta) < val(base) ? oferta : base;
    if (!(val(v) > 0)) return null;
    return { id: String(p.code ?? p.id), nombre: d.description || d.name || '', marca: d.brand?.name || '', formato: '', precio: val(v), oferta: v !== base,
      ...normalizar(v.value.centUnitAmount, p.priceData.unitPriceUnitType), url: d.url || '', img: p.media?.[0]?.url || '' };
  }).filter(Boolean);
}
const VACIAS = new Set(['de', 'la', 'el', 'con', 'sin', 'y', 'x', 'en', 'al', 'hacendado', 'consum', 'gr', 'g', 'kg', 'ml', 'l', 'ud', '0', '0%']);
/** Texto del ticket → lo que se escribe en el buscador de la tienda. */
export function consulta(p, tienda) {
  if (p.busca) return p.busca;
  const otro = tienda === 'consum' ? p.mercadona : p.consum;
  let t = p.alias || (otro?.ok && otro.nombre) || p.nombre;
  return palabras(t.replace(/\d+[.,']\d+/g, ' ').replace(/(\d+%)+/g, ' ')).map(w => w in ABREV ? ABREV[w] : w)
    .filter(w => w && !VACIAS.has(w) && w.length > 1 && !/^\d/.test(w)).slice(0, 5).join(' ') || t;
}
const parecida = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))));
export function puntuar(p, c, pedido, precioTicket, gemelo) {
  const q = palabras(pedido).filter(w => !VACIAS.has(w)), n = palabras(c.nombre).filter(w => !VACIAS.has(w));
  if (!q.length) return 0;
  const hay = q.filter(w => n.some(x => parecida(w, x))).length / q.length;
  let s = hay * 0.7 - Math.max(0, n.filter(w => !/^\d/.test(w)).length - q.length) * 0.03;
  const real = p.unidad === 'kg' ? (c.base === 'kg' ? c.ref : null) : c.precio;
  if (precioTicket && real) { const d = Math.abs(real - precioTicket) / precioTicket; s += d < 0.005 ? 0.35 : d < 0.12 ? 0.15 : d > 1 ? -0.15 : 0; }
  if (gemelo?.ref && c.ref) { if (gemelo.base !== c.base) s -= 0.2; else { const k = (c.precio / c.ref) / (gemelo.precio / gemelo.ref); if (k > 0.8 && k < 1.25) s += 0.1; if (c.ref / gemelo.ref > 3 || c.ref / gemelo.ref < 0.33) s -= 0.1; } }
  if (/^(consum|hacendado)$/i.test(c.marca || '') || /hacendado/i.test(c.nombre)) s += 0.05;
  return s;
}
export function elegir(p, cands, pedido, precioTicket, gemelo) {
  const o = cands.map(c => ({ ...c, punt: puntuar(p, c, pedido, precioTicket, gemelo) })).sort((a, b) => b.punt - a.punt);
  return { orden: o, mejor: o[0]?.punt >= 0.45 ? o[0] : null };
}

/** Precio que se usa en una tienda: el de la web y, si no hay, el del último ticket. */
export function precioEn(db, p, tienda) {
  const w = p[tienda];
  if (w?.precio > 0) return { precio: w.precio, ref: w.ref, base: w.base, fecha: w.fecha, de: w.manual ? 'a mano' : 'web', nombre: w.nombre, ok: w.ok };
  const h = historial(db, p.id, tienda).pop();
  if (!h) return null;
  return { precio: h.precio, ref: h.unidad === 'kg' ? h.precio : null, base: h.unidad === 'kg' ? 'kg' : null, fecha: h.fecha, de: 'ticket', nombre: p.nombre, ok: true };
}
/** Coste de «cant» de un producto en cada tienda, a igualdad de cantidad (por €/kg, €/L o €/ud). */
export function comparar(db, p, cant) {
  const m = precioEn(db, p, 'mercadona'), c = precioEn(db, p, 'consum'), s = { mercadona: null, consum: null, igual: true };
  const guia = m || c;
  if (!guia) return s;
  const peso = p.unidad === 'kg';
  const pide = peso ? { n: cant, base: 'kg' } : guia.ref ? { n: cant * guia.precio / guia.ref, base: guia.base } : null;
  for (const [k, x] of [['mercadona', m], ['consum', c]]) {
    if (!x) continue;
    if (x === guia && !peso) s[k] = { coste: r2(cant * x.precio), envases: cant, ...x };
    else if (pide && x.ref && x.base === pide.base) {
      const tam = x.precio / x.ref;
      s[k] = { coste: r2(pide.n * x.ref), envases: peso ? null : Math.max(1, Math.ceil(pide.n / tam - 0.1)), ...x };
    } else { s[k] = { coste: r2(cant * x.precio), envases: cant, ...x }; if (m && c) s.igual = false; }
  }
  if (s.mercadona && s.consum) s.mejor = Math.abs(s.mercadona.coste - s.consum.coste) < 0.005 ? 'igual' : s.mercadona.coste < s.consum.coste ? 'mercadona' : 'consum';
  return s;
}
export function resumenLista(db, items) {
  const r = { mercadona: 0, consum: 0, repartido: 0, comunes: 0, sin: 0, dudas: 0, distintos: 0, solo: 0, filas: [] };
  for (const it of items) {
    const p = db.productos[it.prod]; if (!p) continue;
    const c = comparar(db, p, it.cant); r.filas.push({ it, p, c }); if ((c.mercadona && !c.mercadona.ok) || (c.consum && !c.consum.ok)) r.dudas++;
    if (c.mercadona && c.consum) {
      r.comunes++; r.mercadona += c.mercadona.coste; r.consum += c.consum.coste; r.repartido += Math.min(c.mercadona.coste, c.consum.coste);
      if (!c.igual) r.distintos++;
    } else if (c.mercadona || c.consum) r.solo++; else r.sin++;
  }
  for (const k of ['mercadona', 'consum', 'repartido']) r[k] = r2(r[k]);
  return r;
}
