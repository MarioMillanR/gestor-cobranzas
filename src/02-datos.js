/* ============================================================================
   02 · DATOS — catálogos, modelo de datos y generador de datos ficticios
   El estado S replica las tablas que tendrá la base SQL (ver docs/modelo-de-datos.md):
   casas, usuarios, portafolios, titulares, obligaciones, asignaciones, gestiones,
   acuerdos, excepciones, campañas, movimientos, soportes, pagos, paz y salvos, cierres, auditoría.
   TODO es ficticio: empresas, bancos, personas y cifras. Determinista (semilla fija).
   ============================================================================ */
/* GC_API: ruta de la API de la Plataforma. null = modo local (localStorage), que es el de siempre.
   construir.py --api /api la fija para la versión en vivo. */
const GC_API = (typeof window !== 'undefined' && window.GC_API) || null;
const CONFIG = {
  producto: 'Gestor de Cobranzas',
  empresa: 'Zenit Recuperaciones S.A.S.',      // cliente ficticio de la demo (configurable)
  nitEmpresa: '901.000.000-0',
  LS_KEY: 'gc_demo_v2',
  SEMILLA: 'gestor-cobranzas-datamark360-v1',
};
/* fecha fija de la demo: 15 oct 2026. construir.py --hoy AAAA-MM-DD la cambia (prueba con la base disfrazada de la Dra.:
   su gestión llega al 30/11/2026, 2026-12-08). */
const HOY = (typeof window !== 'undefined' && /^\d{4}-\d{2}-\d{2}$/.test(window.GC_HOY || ''))
  ? new Date(+window.GC_HOY.slice(0,4), +window.GC_HOY.slice(5,7) - 1, +window.GC_HOY.slice(8,10), 23, 59)
  : GC_API ? (d => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59))(new Date())   // en línea: la fecha real (Mario 2026-12-12, a23: estaba anclada al 30/11)
  : new Date(2026, 9, 15, 10, 30);
const ahora = () => { const d = new Date(); return new Date(HOY.getFullYear(), HOY.getMonth(), HOY.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()).getTime(); };
const PER_ACTUAL = periodo(HOY);

/* ---------------------------------------------------------------- catálogos */
const ROLES = {
  direccion:   {nombre:'Dirección de cobranza', corto:'Dirección', ic:'diana'},
  coordinador: {nombre:'Coordinador de casa', corto:'Coordinador', ic:'comite'},
  asesor:      {nombre:'Asesor de cobranza', corto:'Asesor', ic:'telefono'},
  recaudo:     {nombre:'Back office de recaudo', corto:'Recaudo', ic:'recaudo'},
  admin:       {nombre:'Administrador', corto:'Admin', ic:'engranaje'},
};
const CUENTAS = [
  {id:'BC-AH', nombre:'Bancolombia Ahorros ****4821'},
  {id:'BC-CC', nombre:'Bancolombia Corriente ****1093'},
  {id:'BV-AH', nombre:'BBVA Ahorros ****7752'},
  {id:'PAS',   nombre:'Pasarela de pagos (recaudo en línea)'},
];
const FRANJAS = [
  {id:'F1', nombre:'181 a 360 días', min:181, max:360},
  {id:'F2', nombre:'361 a 720 días', min:361, max:720},
  {id:'F3', nombre:'721 a 1.080 días', min:721, max:1080},
  {id:'F4', nombre:'1.081 a 1.800 días', min:1081, max:1800},
  {id:'F5', nombre:'Más de 1.800 días', min:1801, max:1e9},
];
const ESPECIALES = {
  INSOLVENCIA: {nombre:'Ley de insolvencia', c:'azul'},
  LIQUIDACION: {nombre:'Liquidación patrimonial', c:'azul'},
  PQR:         {nombre:'PQR / Superintendencia', c:'fucsia'},
  RECOMPRA:    {nombre:'Recompra al banco', c:'gris'},
  SUSTITUCION: {nombre:'Sustitución del banco', c:'gris'},
  FALLECIDO:   {nombre:'Titular fallecido', c:'gris'},
};
/* Árbol de tipificación (orden de la directora de cobranza):
   1 · contactabilidad → 2 · resultado → 3 · detalle (motivo de no pago, promesa, tercero, nuevo dato…).
   ef = cuenta como contacto efectivo (las confirmaciones NO suman otra vez: el acuerdo ya contó).
   sub = grupo del resultado dentro de su contactabilidad. */
const TIPIF = {
  DIRECTO: {nombre:'Contacto directo', ayuda:'Habló con el titular', ic:'persona', items:{
    ACT:{n:'Acuerdo de pago total', ef:1, neg:'TOTAL', sub:'Negociación'}, ACC:{n:'Acuerdo de pago a cuotas', ef:1, neg:'CUOTAS', sub:'Negociación'},
    ABO:{n:'Abono', ef:1, neg:'ABONO', sub:'Negociación', oculto:1}, PRO:{n:'Promesa de pago', ef:1, agenda:1, sub:'Negociación'}, EXC:{n:'Trámite de excepción', ef:1, sub:'Negociación'},
    CPT:{n:'Confirma pago total', ef:0, conf:1, sub:'Confirmación de pago'}, CPC:{n:'Confirma pago de cuota', ef:0, conf:1, sub:'Confirmación de pago'}, CPA:{n:'Confirma abono', ef:0, conf:1, sub:'Confirmación de pago', oculto:1},
    CPP:{n:'Confirma promesa de pago', ef:0, conf:1, sub:'Confirmación de pago'}, PNR:{n:'Pago no registrado', ef:0, conf:1, pnr:1, sub:'Confirmación de pago'},
    PNE:{n:'Posible negociación', ef:0, agenda:1, sub:'Seguimiento'}, VPA:{n:'Voluntad de pago', ef:0, agenda:1, sub:'Seguimiento'},
    VLL:{n:'Volver a llamar', ef:0, agenda:1, sub:'Seguimiento'}, NEG:{n:'Negativa de pago', ef:0, sub:'Seguimiento'},
    RCL:{n:'Reclamación / PQR', ef:0, esp:'PQR', sub:'Novedad jurídica'}, INS:{n:'Ley de insolvencia', ef:0, esp:'INSOLVENCIA', sub:'Novedad jurídica'}, LIQ:{n:'Liquidación patrimonial', ef:0, esp:'LIQUIDACION', sub:'Novedad jurídica'} }},
  TERCERO: {nombre:'Contacto indirecto', ayuda:'Habló con un tercero', ic:'comite', items:{
    MST:{n:'Deja mensaje con el tercero', ef:0}, INF:{n:'Tercero da información del titular', ef:0}, TNC:{n:'Tercero no conoce al titular', ef:0}, TFA:{n:'Tercero informa fallecimiento', ef:0, esp:'FALLECIDO'} }},
  LOCALIZADO: {nombre:'Nuevos datos', ayuda:'Encontró un dato nuevo', ic:'buscar', items:{
    LOC:{n:'Nuevo teléfono', ef:0, dato:'Teléfono'}, LCO:{n:'Nuevo correo', ef:0, dato:'Correo'}, LDI:{n:'Nueva dirección', ef:0, dato:'Dirección'} }},
  BUZON: {nombre:'Mensaje en buzón', ayuda:'Dejó mensaje', ic:'sms', items:{
    BUZ:{n:'Mensaje en buzón de voz', ef:0}, MSJ:{n:'Mensaje por WhatsApp o SMS', ef:0} }},
  NO_CONTACTO: {nombre:'No contacto', ayuda:'No logró hablar', ic:'x', items:{
    NCT:{n:'No contesta', ef:0, agenda:1}, APA:{n:'Apagado / fuera de servicio', ef:0}, ERR:{n:'Número errado', ef:0}, NEX:{n:'Número no existe', ef:0} }},
};
/* Revisión de Mario 2026-12-13 (b20–b23): Abono y Confirma abono salen del árbol (abono = promesa); las gestiones viejas
   con esos códigos se siguen viendo (oculto:1). Confirmación de pago queda igual a la negociación (total, cuota, promesa)
   más "Pago no registrado" (PNR): un pago sin acuerdo previo, con su comprobante. "Localizado" se llama "Nuevos datos". */
/* Peso de cada tipificación (b11, propuesta de Claude por validar con Mario y la Dra.): 10 = lo más cerca del pago,
   1 = lo más lejos. Da la "mejor gestión" del cliente y el color del histórico: verde 7–10, amarillo 4–6, rojo 1–3. */
const PESO_TIP = {ACT:10, ACC:10, ABO:10, SMP:10, CPT:10, CPC:10, CPA:10, CPP:10, PRO:9, EXC:9, PNR:9, PNE:7, VPA:7, VLL:6, INF:6, MST:5,
  LOC:4, LCO:4, LDI:4, BUZ:3, MSJ:3, NEG:2, RCL:2, NCT:2, APA:1, ERR:1, NEX:1, TNC:1, TFA:1, INS:1, LIQ:1};
const pesoTip = c => PESO_TIP[c] ?? 3;
const nivelPeso = c => { const p = pesoTip(c); return p >= 7 ? 'alto' : p >= 4 ? 'medio' : 'bajo'; };
const COLOR_PESO = {alto:'var(--menta)', medio:'#C48A00', bajo:'var(--fucsia)'};
const TIP = Object.fromEntries(Object.entries(TIPIF).flatMap(([g,o])=>Object.entries(o.items).map(([k,v])=>[k,{...v, g}])));
TIP.SMP = {n:'Confirmación SMS promo', ef:0, g:'DIRECTO', restringida:1};
const PARENTESCOS = ['Cónyuge','Madre','Padre','Hijo(a)','Hermano(a)','Compañero(a) de trabajo','Vecino(a)','Otro familiar','Amigo(a)'];
const MOTIVOS_NP = ['Desempleo','Disminución de ingresos','Sobreendeudamiento','Enfermedad','No reconoce la deuda','Prioriza otras deudas','Viaje / fuera del país'];
const SOPORTES_EXC = ['Consulta ADRES (salud)','Certificado de no propiedad de vivienda','Certificado de no propiedad de vehículo','Carta del titular','Soporte de desempleo','Historia clínica'];

/* ---------------------------------------------------------------- estado */
let S = null;
/* Los campos del bloque 1 de la base son deterministas (se recalculan idénticos al arrancar): no se guardan, para no
   llenar el almacenamiento del navegador (con ellos pasaba de 3,8 a 4,5 millones de caracteres, cerca del límite). */
const B1_OB = new Set(['pagBase','centBase','judBase','dueno','lote','valorCompra','desembolso','fDesembolso','fUltPagoBanco','intCte','intMora','seguros','otros','numTarjeta','pagaduria','sector','subsector']);
const B1_TIT = new Set(['tipoDoc','genero','fNac','depto']);
function sinBloque1(k, v){ if(this && typeof this === 'object' && !Array.isArray(this) && !this.deCargue){ if('capital' in this && 'port' in this && B1_OB.has(k)) return undefined; if('tels' in this && 'ced' in this && B1_TIT.has(k)) return undefined; } return v; }
const guardar = () => {
  if(GC_API) return srvProgramar();   // modo servidor: el estado vive en la base compartida (ver SRV abajo)
  try{ localStorage.setItem(CONFIG.LS_KEY, JSON.stringify(S, sinBloque1)); }catch(e){ if(!guardar._aviso){ guardar._aviso = 1; toast('warn','Sin guardado local','Los cambios viven solo en esta pestaña.'); } } };
function cargarEstado(){
  try{ const t = localStorage.getItem(CONFIG.LS_KEY); if(t){ S = JSON.parse(t); if(S && S.version===1) return; } }catch(e){}
  S = construirEstado(); guardar();
}

/* ---------------------------------------------------------------- MODO SERVIDOR (2026-11-26, demo en vivo)
   Solo cuando el archivo se construye con `construir.py --api /api` (GC_API no es null). Sin eso, todo sigue igual que
   siempre: localStorage. En modo servidor:
   · el ingreso lo hace la Plataforma (cookie de sesión); /api/yo dice quién es y su `referencia` = id en S.usuarios.
   · GET /api/estado/cobranzas al abrir; si la base está vacía, este navegador siembra la demo UNA vez (PUT versión 0).
   · cada guardar() programa un PUT del S completo (espera 1,5 s para juntar cambios), con el número de versión.
   · 409 = otra persona guardó antes: se toma el estado vigente, se repinta y se avisa. */
const SRV = {version: 0, listo: false, timer: null, enVuelo: false, sucio: false, yo: null};
async function srvPedir(ruta, opc = {}){
  const r = await fetch(GC_API + ruta, {credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, ...opc});
  if(r.status === 401){ location.href = '/ingreso?volver=' + encodeURIComponent(location.pathname); throw new Error('sin sesión'); }
  return r;
}
function srvProgramar(){
  if(!SRV.listo) return;              // durante el arranque y la siembra no se envía nada
  SRV.sucio = true; clearTimeout(SRV.timer); SRV.timer = setTimeout(srvEnviar, 1500);
}
async function srvEnviar(){
  SRV.timer = null;
  if(SRV.enVuelo){ SRV.sucio = true; return; }
  if(!SRV.sucio) return;
  SRV.enVuelo = true; SRV.sucio = false;
  try{
    const cuerpo = `{"version":${SRV.version},"estado":${JSON.stringify(paraGuardar(), sinBloque1)}}`;
    const r = await srvPedir('/estado/cobranzas', {method: 'PUT', body: cuerpo});
    if(r.ok){ SRV.version = (await r.json()).version; marcarGuardado(true); }
    else if(r.status === 409){
      const d = (await r.json()).detail || {};
      SRV.version = d.version; S = d.estado; srvRehidratar();
      toast('warn', 'Otra persona guardó antes', 'Se cargaron los datos más recientes. Si su último cambio no aparece, vuelva a hacerlo.');
      if(typeof render === 'function' && SES) render();
    } else { SRV.sucio = true; marcarGuardado(false); toast('err', 'No se pudo guardar', `El servidor respondió ${r.status}. Se reintenta en unos segundos.`); clearTimeout(SRV.timer); SRV.timer = setTimeout(srvEnviar, 8000); }
  }catch(e){ if(e.message !== 'sin sesión'){ SRV.sucio = true; marcarGuardado(false); clearTimeout(SRV.timer); SRV.timer = setTimeout(srvEnviar, 8000); } }
  finally{ SRV.enVuelo = false; if(SRV.sucio && !SRV.timer) srvProgramar(); }
}
function marcarGuardado(ok){ document.documentElement.dataset.guardado = ok ? 'ok' : 'pendiente'; }
/* El estado que llega del servidor no trae los campos deterministas del bloque 1: se recalculan, como en el arranque local. */
function srvRehidratar(){ const l = SRV.listo; SRV.listo = false; indexar(); completarBloque1Demo(); realReinyectar(); indexar(); SRV.listo = l; }

/* ---------------------------------------------------------------- CARTERA REAL (módulo 1, 2026-12-12)
   La cartera vive en las tablas cb_* de la Plataforma. /api/cobranzas/mi-cartera entrega la del usuario en la forma del
   estado S; se mezcla en memoria marcada _srv y NUNCA se guarda en el estado (paraGuardar la quita). Al abrir un
   titular se trae su ficha completa (/api/cobranzas/titular/{ced}). Si la ruta no existe, todo sigue como antes. */
const REAL = {activo: false, cartera: null, fichas: {}, cargando: {}, casaOrig: {}};
/* Lo que el usuario cambia sobre un registro real (saldo, estado, teléfonos, correos…) se guarda aparte en S.realCambios
   (id → campos cambiados) y se vuelve a poner encima cada vez que llega la copia de la base. Así no se pierde al recargar
   ni al abrir la ficha completa. Cuando exista la escritura en cb_*, estos cambios irán allá. */
const SIN_CAMBIO = new Set(['_srv','_parcial','_base']);
function baseDe(x){ const b = {}; for(const k in x) if(!SIN_CAMBIO.has(k)) b[k] = JSON.stringify(x[k]); return b; }
function cambiosDe(x){ if(!x?._base) return null; const c = {};
  for(const k in x) if(!SIN_CAMBIO.has(k) && JSON.stringify(x[k]) !== x._base[k]) c[k] = x[k];
  return Object.keys(c).length ? c : null; }
function guardarCambio(clave, x){ const c = cambiosDe(x); if(!c) return; S.realCambios ||= {}; S.realCambios[clave] = {...(S.realCambios[clave]||{}), ...c}; }
function ponerCambios(clave, x){ const c = S.realCambios?.[clave]; if(c) Object.assign(x, JSON.parse(JSON.stringify(c))); }
/* forma compacta del servidor: {cols, filas, fijos}; "fijos" son los valores iguales en todas las filas (y el valor por
   defecto donde la fila trae null), para que la cartera grande pese menos (13/12) */
const expandir = t => !t || !t.cols ? (t || []) : t.filas.map(f => { const o = Object.fromEntries(t.cols.map((k, i) => [k, f[i]]));
  /* auditoría 13/12 (1.1): un fijo que es lista u objeto se COPIA por fila; antes todos los titulares compartían el mismo
     arreglo de teléfonos y terceros, y un teléfono agregado a uno quedaba en todos */
  if(t.fijos) for(const k in t.fijos) if(o[k] == null){ const v = t.fijos[k]; o[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
  return o; });
function realMezclar(datos, completo){
  const yo = REAL.cartera?.yo, cambia = a => (a && yo && SES && a === yo) ? SES.id : a;
  const porId = (lista, nuevos, clave='id', pre='') => { const ix = new Map(lista.map((x, i) => [x[clave], i]));
    for(const n of nuevos){ n._base = baseDe(n); const i = ix.get(n[clave]);
      if(i === undefined){ ix.set(n[clave], lista.length); lista.push(n); }
      else if(completo || lista[i]._srv){ if(lista[i]._srv) guardarCambio(pre + n[clave], lista[i]); lista[i] = n; }
      else continue;
      ponerCambios(pre + n[clave], n); } };
  (datos.casas||[]).forEach(c => { if(!S.casas.some(x => x.id === c.id)) S.casas.push({id:c.id, nombre:c.nombre, tipo:'Externa', comision:0, enfoque:'', participacion:0, _srv:1}); });
  (datos.portafolios||[]).forEach(p => { if(!S.portafolios.some(x => x.id === p.id)) S.portafolios.push({...p, n:0, capital:0, precio:0, recaudoAntes:0, _srv:1}); });
  if(datos.titular) porId(S.titulares, [datos.titular], 'ced', 'T:'); else porId(S.titulares, expandir(datos.titulares), 'ced', 'T:');
  porId(S.obligaciones, expandir(datos.obligaciones));
  porId(S.gestiones, expandir(datos.gestiones).map(g => ({...g, u: cambia(g.u)})));
  S.pagos ||= []; porId(S.pagos, expandir(datos.pagos).map(p => ({...p, asesor: cambia(p.asesor)})));   // 1.5: el asesor de la obligación
  const asigs = datos.asig?.cols ? Object.fromEntries(expandir(datos.asig).map(({id, ...a}) => [id, a])) : (datos.asig || {});
  for(const [k, a] of Object.entries(asigs)) if(!S.asig[k] || S.asig[k]._srv) S.asig[k] = {...a, asesor: cambia(a.asesor), _srv:1};
  if(completo) S.gestiones.sort((a, b) => a.ts - b.ts);
}
function realReinyectar(){ if(!REAL.activo) return; REAL.casaOrig = {};
  if(SES) SES = S.usuarios.find(u => u.id === SES.id) || SES;                 // tras un 409 el estado es otro objeto
  realMezclar(REAL.cartera, false); Object.values(REAL.fichas).forEach(f => realMezclar(f, true)); realCasas(); }
async function realCargarCartera(){
  try{
    const r = await srvPedir('/cobranzas/mi-cartera'); if(!r.ok) return r.status === 404 ? null : aviso409(r);
    const d = await r.json(); if(d.modo !== 'cartera') { REAL.activo = true; REAL.cartera = d; return d; }
    REAL.activo = true; REAL.cartera = d;
    realCasas();
    realMezclar(d, false); indexar(); return d;
  }catch(e){ return null; }
}
/* casa real de los usuarios: solo en memoria (paraGuardar devuelve la casa original) */
function realCasas(){ const d = REAL.cartera; if(!d?.casa) return;
  const poner = (u, c) => { if(!u) return; if(!(u.id in REAL.casaOrig)) REAL.casaOrig[u.id] = u.casa; u.casa = c; };
  if(SES && ['asesor','coordinador'].includes(SES.rol)) poner(SES, d.casa.id);
  (d.asesores||[]).forEach(a => poner(S.usuarios.find(x => x.id === a.referencia), a.casa)); }
async function aviso409(r){ try{ const d = await r.json(); toast('warn', 'Cartera no disponible', d.detail || ('Error ' + r.status)); }catch(e){} return null; }
async function realCargarTitular(ced){
  if(!REAL.activo || REAL.fichas[ced] || REAL.cargando[ced]) return;
  REAL.cargando[ced] = true;
  try{ const r = await srvPedir('/cobranzas/titular/' + encodeURIComponent(ced)); if(r.ok){ const d = await r.json(); REAL.fichas[ced] = d; realMezclar(d, true); indexar(); if(R.sel === ced) render(); } }
  catch(e){} finally{ delete REAL.cargando[ced]; }
}
/* búsqueda en la base completa: trae titulares y obligaciones livianos y repinta la lista */
let _realBuscarT = null, _realBuscado = {};
function realBuscar(q){ clearTimeout(_realBuscarT); const k = q.toLowerCase();
  if(_realBuscado[k]) return; _realBuscarT = setTimeout(async () => { _realBuscado[k] = true;
    try{ const r = await srvPedir('/cobranzas/buscar?q=' + encodeURIComponent(q)); if(!r.ok) return; const d = await r.json();
      if(d.titulares?.length){ realMezclar(d, false); indexar(); if((R.colaQ||'').trim().toLowerCase() === k) buscarCola(R.colaQ); } }catch(e){} }, 450); }
/* lo que se guarda en el estado: sin la cartera real (vive en cb_*) */
function paraGuardar(){
  if(!REAL.activo) return S;
  const fuera = x => !x?._srv;
  S.obligaciones.forEach(o => { if(o._srv) guardarCambio(o.id, o); });
  S.titulares.forEach(t => { if(t._srv) guardarCambio('T:' + t.ced, t); });
  return {...S, usuarios:S.usuarios.map(u => u.id in REAL.casaOrig ? {...u, casa: REAL.casaOrig[u.id]} : u), titulares:S.titulares.filter(fuera), obligaciones:S.obligaciones.filter(fuera), gestiones:S.gestiones.filter(fuera),
    pagos:(S.pagos||[]).filter(fuera), casas:S.casas.filter(fuera), portafolios:S.portafolios.filter(fuera),
    asig:Object.fromEntries(Object.entries(S.asig||{}).filter(([, a]) => fuera(a)))};
}
/* Arranque en modo servidor: devuelve true si hay sesión y estado. */
async function srvCargar(){
  const ry = await srvPedir('/yo'); if(!ry.ok) throw new Error('yo ' + ry.status);
  SRV.yo = await ry.json();
  /* el nombre de la empresa sale de la Plataforma, no de la demo (Mario 2026-12-12: "ya no quiero ver Zenit") */
  if(SRV.yo.empresa) CONFIG.empresa = String(SRV.yo.empresa).replace(/\s*\(ficticia\)\s*$/i, '');
  const re = await srvPedir('/estado/cobranzas'); if(!re.ok) throw new Error('estado ' + re.status);
  const d = await re.json();
  SRV.version = d.version;
  if(d.estado){ S = d.estado; return false; }       // false = ya estaba sembrado
  S = construirEstado(); return true;                // true = la base estaba vacía: este navegador siembra
}
window.addEventListener('beforeunload', e => { if(GC_API && (SRV.sucio || SRV.enVuelo)){ e.preventDefault(); e.returnValue = ''; } });

function reiniciarDatos(){ if(GC_API) return toast('warn','No disponible en la versión en línea','Los datos son compartidos por todos los usuarios.'); try{ localStorage.removeItem(CONFIG.LS_KEY); }catch(e){} S = construirEstado(); guardar(); indexar(); completarPromesasDemo(); completarGestionesDemo(); completarNotasDemo(); completarDocUsuariosDemo(); completarAcuerdosDemo(); completarBloque1Demo(); completarBloque2Demo(); completarBloque3Demo(); completarBloque4Demo(); completarBloque5Demo(); completarAplicacionAutoDemo(); completarPistasDemo(); revisarVigencias(); emitirPysVencidos(); toast('ok','Datos de demostración reiniciados'); R.vista = inicioDe(SES.rol); render(); }

/* índices en memoria (no se guardan) */
let IX = {};
function indexar(){
  IX = {
    tit: Object.fromEntries(S.titulares.map(t=>[t.ced,t])),
    ob: Object.fromEntries(S.obligaciones.map(o=>[o.id,o])),
    obsDe: agrupar(S.obligaciones, o=>o.ced),
    usr: Object.fromEntries(S.usuarios.map(u=>[u.id,u])),
    casa: Object.fromEntries(S.casas.map(c=>[c.id,c])),
    port: Object.fromEntries(S.portafolios.map(p=>[p.id,p])),
    gesDe: agrupar(S.gestiones, g=>g.ob),
    acDe: agrupar(S.acuerdos, a=>a.ob),
    pagDe: agrupar(S.pagos, p=>p.ob),
    excDe: agrupar(S.excepciones, e=>e.ob),
  };
}
const tit = ced => IX.tit[ced];
const ob = id => IX.ob[id];
const usr = id => IX.usr[id] || (id==='SISTEMA' ? {nombre:'Sistema (regla automática)'} : {nombre:'—'});
const casa = id => IX.casa[id] || {nombre:'Sin asignar', id:'—'};

/* ================================================================ GENERADOR */
function construirEstado(){
  const rnd = mulberry32(semilla(CONFIG.SEMILLA));
  const r = (a,b) => a + rnd()*(b-a), ri = (a,b) => Math.floor(r(a,b+1)), pick = a => a[Math.floor(rnd()*a.length)];
  const pickW = (pares) => { const t = sum(pares, p=>p[1]); let x = rnd()*t; for(const [v,w] of pares){ if((x-=w) <= 0) return v; } return pares[0][0]; };
  const red = (v, m=1000) => Math.round(v/m)*m;
  const NOM_F = ['Ana','Luisa','Carolina','Diana','Paula','Marcela','Sandra','Natalia','Claudia','Juliana','Andrea','Viviana','Lorena','Adriana','Mónica','Patricia','Gloria','Liliana','Yolanda','Daniela','Camila','Valentina','Esperanza','Rocío','Martha'];
  const NOM_M = ['Carlos','Andrés','Jorge','Luis','Juan','Diego','Felipe','Óscar','Javier','Hernán','Fabio','Mauricio','Ricardo','Sergio','Iván','Wilson','Fernando','Alejandro','Camilo','Julián','Edwin','Héctor','Nelson','Gustavo','Álvaro'];
  const APE = ['Gómez','Rodríguez','Martínez','López','García','Hernández','Pérez','Sánchez','Ramírez','Torres','Díaz','Vargas','Moreno','Rojas','Jiménez','Castro','Ruiz','Ortiz','Suárez','Mejía','Cárdenas','Velásquez','Ospina','Quintero','Bermúdez','Salazar','Arango','Cifuentes','Patiño','Restrepo','Gutiérrez','Medina','Guzmán','Pardo','Acosta','Peña','Cortés','Ríos','Valencia','Montoya'];
  const nombre = () => `${rnd()<.5?pick(NOM_F):pick(NOM_M)} ${pick(APE)} ${pick(APE)}`;
  const CIUDADES = [['Bogotá',30],['Medellín',13],['Cali',11],['Barranquilla',8],['Bucaramanga',6],['Cartagena',5],['Pereira',4],['Manizales',3],['Ibagué',4],['Villavicencio',4],['Cúcuta',5],['Neiva',3],['Pasto',2],['Santa Marta',2]];
  const PRODUCTOS = [['Tarjeta de crédito',38],['Libre inversión',28],['Crédito rotativo',14],['Libranza',8],['Vehículo',5],['Microcrédito',7]];

  /* casas y usuarios */
  const casas = [
    {id:'INT', nombre:'Equipo interno', tipo:'Interna', comision:0, enfoque:'Cartera enfoque y saldos altos', participacion:0},
    {id:'ATL', nombre:'Gestión Atlas', tipo:'Externa', comision:30, enfoque:'Call center masivo', participacion:30},
    {id:'PRI', nombre:'Recaudo Prisma', tipo:'Externa', comision:28, enfoque:'Call center y campo', participacion:25},
    {id:'DEL', nombre:'Contacto Delta', tipo:'Externa', comision:25, enfoque:'Mensajería y call center', participacion:20},
    {id:'VER', nombre:'Vértice Cobranzas', tipo:'Externa', comision:27, enfoque:'Call center', participacion:25},
    {id:'ORI', nombre:'Jurídica Orión', tipo:'Externa', comision:20, enfoque:'Jurídica e insolvencias', participacion:0},
  ];
  const usuarios = [
    {id:'U01', usuario:'direccion', clave:'DIR1234', nombre:'Andrea Restrepo Mejía', rol:'direccion', casa:'INT', cargo:'Directora de cobranza'},
    {id:'U02', usuario:'recaudo', clave:'REC1234', nombre:'Camila Duarte Ríos', rol:'recaudo', casa:'INT', cargo:'Analista de recaudo y aplicación'},
    {id:'U03', usuario:'admin', clave:'ADM1234', nombre:'Administrador de la plataforma', rol:'admin', casa:'INT', cargo:'Administración'},
  ];
  const nAse = {INT:4, ATL:3, PRI:3, DEL:2, VER:2, ORI:2};
  let un = 4;
  casas.forEach(c=>{
    if(c.id!=='INT') usuarios.push({id:'U'+String(un++).padStart(2,'0'), usuario: c.id==='ATL' ? 'coordinador' : 'coord.'+c.id.toLowerCase(), clave: c.id==='ATL' ? 'COO1234' : 'COO1234', nombre:nombre(), rol:'coordinador', casa:c.id, cargo:'Coordinador de '+c.nombre});
    for(let k=0;k<nAse[c.id];k++){
      const primero = c.id==='INT' && k===0;
      usuarios.push({id:'U'+String(un++).padStart(2,'0'), usuario: primero ? 'asesor' : `ase.${c.id.toLowerCase()}${k+1}`, clave:'ASE1234', nombre:nombre(), rol:'asesor', casa:c.id, cargo: c.id==='ORI' ? 'Abogado(a) de cobranza' : 'Asesor(a) de cobranza'});
    }
  });
  const asesoresDe = id => usuarios.filter(u=>u.rol==='asesor' && u.casa===id);

  /* portafolios comprados */
  const portafolios = [
    {id:'P01', banco:'Banco Altavista', compra:'2023-03-15', precioPct:8.5, n:700},
    {id:'P02', banco:'Banco Meridiano', compra:'2024-02-20', precioPct:7.2, n:640},
    {id:'P03', banco:'Financiera Nogal', compra:'2024-11-08', precioPct:9.4, n:520},
    {id:'P04', banco:'Banco Cumbre', compra:'2025-08-25', precioPct:10.6, n:460},
  ];

  /* titulares y obligaciones */
  const titulares = [], obligaciones = [];
  let nOb = 1;
  const nuevoTitular = () => {
    let ced; do{ ced = String(ri(10000000, 1099999999)); }while(titulares.some(t=>t.ced===ced) && false);
    const n = nombre(), base = n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').split(' ');
    const t = {ced, nombre:n, ciudad:pickW(CIUDADES), tels:[`3${ri(0,2)}${ri(0,9)}${ri(1000000,9999999)}`], email:`${base[0]}.${base[1]}${ri(1,99)}@correo-demo.co`,
      direccion:`${pick(['Calle','Carrera','Avenida','Transversal','Diagonal'])} ${ri(1,140)} # ${ri(1,99)}-${ri(1,99)}`, terceros:[]};
    if(rnd()<.55) t.tels.push(`3${ri(0,2)}${ri(0,9)}${ri(1000000,9999999)}`);
    if(rnd()<.3) t.tels.push(`60${ri(1,8)}${ri(2000000,7999999)}`);
    titulares.push(t); return t;
  };
  portafolios.forEach(p=>{
    const compra = aFecha(p.compra);
    for(let i=0;i<p.n;i++){
      /* 12 % de las obligaciones son de un titular que ya existe (multiproducto / multibanco) */
      const t = titulares.length > 60 && rnd() < .12 ? titulares[Math.floor(rnd()*titulares.length)] : nuevoTitular();
      const cap = red(Math.exp(r(Math.log(900000), Math.log(62000000))) * (rnd()<.08 ? 1.8 : 1), 1000);
      const diasMoraCompra = ri(185, 1500);
      const fMora = new Date(compra.getTime() - diasMoraCompra*DIA);
      const antig = (HOY - compra) / (365*DIA);                          // años desde la compra
      const pagadoAntes = rnd() < .38 ? red(cap * r(.02, Math.min(.45, .12 + antig*.12)), 1000) : 0;
      obligaciones.push({id:'OB'+String(nOb++).padStart(5,'0'), port:p.id, ced:t.ced, banco:p.banco, producto:pickW(PRODUCTOS),
        numOrig:String(ri(1e9, 9.9e9)).slice(0,10), capital:cap, pagadoAntes, fMora:iso(fMora), saldo:cap - pagadoAntes, condonado:0,
        estado:'ACTIVA', esp:null, mnp:rnd()<.7 ? pickW(MOTIVOS_NP.map((m,k)=>[m,[22,26,24,10,6,8,2,2][k]])) : null, saldoADA:null});
    }
    p.capital = sum(obligaciones.filter(o=>o.port===p.id), o=>o.capital);
    p.precio = red(p.capital * p.precioPct/100, 1000);
    p.recaudoAntes = sum(obligaciones.filter(o=>o.port===p.id), o=>o.pagadoAntes);
  });
  /* estados especiales (excluidos del marcador) */
  obligaciones.forEach(o=>{
    const x = rnd();
    o.esp = x < .028 ? 'INSOLVENCIA' : x < .036 ? 'LIQUIDACION' : x < .045 ? 'PQR' : x < .049 ? 'RECOMPRA' : x < .052 ? 'SUSTITUCION' : x < .056 ? 'FALLECIDO' : null;
    if(o.esp==='RECOMPRA' || o.esp==='SUSTITUCION'){ o.estado = 'DEVUELTA'; }
  });

  /* ------------------------------------------------ asignación (reparto de octubre) */
  const asig = {}, asigHist = [];
  const repartir = (o) => {
    if(o.esp==='INSOLVENCIA' || o.esp==='LIQUIDACION') return 'ORI';
    if(o.saldo > 30000000) return 'INT';
    return pickW([['ATL',30],['PRI',25],['DEL',20],['VER',25]]);
  };
  const cargaAse = {};
  obligaciones.forEach(o=>{
    if(o.estado==='DEVUELTA') return;
    const c = repartir(o), ases = asesoresDe(c);
    const a = ases.reduce((m,u)=>(cargaAse[u.id]||0) < (cargaAse[m.id]||0) ? u : m, ases[0]);
    cargaAse[a.id] = (cargaAse[a.id]||0) + 1;
    asig[o.id] = {casa:c, asesor:a.id, desde:'2026-10-01'};
    /* el historial guarda solo los cambios; la asignación de apertura vive en asig (desde 2026-10-01) */
  });

  /* ------------------------------------------------ pagos históricos (abr–sep) y de octubre */
  const pagos = [], acuerdos = [], pys = [];
  let nPago = 1, nAc = 1, nPys = 1;
  const pesoDia = (d, ultimo) => (d===15||d===16 ? 2.3 : d>=ultimo-2 ? 2.1 : d<=5 ? 1.5 : 1) ;
  const diaPonderado = (y, m, hasta) => { const ult = new Date(y, m+1, 0).getDate(), top = Math.min(hasta||ult, ult);
    const pares = []; for(let d=1; d<=top; d++){ const dw = new Date(y,m,d).getDay(); pares.push([d, pesoDia(d,ult) * (dw===0 ? .25 : dw===6 ? .6 : 1)]); } return pickW(pares); };
  const canalDe = () => pickW([['Pasarela',60],['Consignación',29],['Transferencia',11]]);
  const cuentaDe = canal => canal==='Pasarela' ? 'PAS' : pickW([['BC-AH',55],['BC-CC',25],['BV-AH',20]]);
  const vivas = () => obligaciones.filter(o=>o.estado==='ACTIVA' && !o.esp && o.saldo > 200000);
  const METAS_HIST = {'2026-04':588e6,'2026-05':612e6,'2026-06':640e6,'2026-07':603e6,'2026-08':655e6,'2026-09':631e6};
  const nuevoAcuerdo = (o, modalidad, descPct, cuotas, f0, origen, u) => {
    const base = o.saldo, valor = red(base*(1-descPct/100), 1000), plan = [];
    const nC = modalidad==='CUOTAS' ? cuotas : 1;
    for(let k=0;k<nC;k++){ const fc = new Date(aFecha(f0).getTime() + k*30*DIA); plan.push({n:k+1, fecha:iso(fc), valor: k===nC-1 ? valor - red(valor/nC,1000)*(nC-1) : red(valor/nC,1000), pagado:0}); }
    const ac = {id:`AC-${aFecha(f0).getFullYear()}-${String(nAc).padStart(6,'0')}`, ref:'REF'+String(700000+nAc*7), ob:o.id, ced:o.ced, ts:aFecha(f0).getTime() - ri(1,6)*DIA, u,
      casa:asig[o.id]?.casa, modalidad, saldoBase:base, descPct, valor, cuotas:plan, estado:'VIGENTE', origen, aprobadoPor:u, correo:true};
    nAc++; acuerdos.push(ac); return ac;
  };
  const registrarPago = (o, fechaP, valor, extra={}) => {
    const canal = extra.canal || canalDe(), a = asig[o.id];
    const p = {id:'PG'+String(nPago++).padStart(6,'0'), ob:o.id, ced:o.ced, fecha:fechaP, valor, canal, cuenta:cuentaDe(canal),
      origen: canal==='Pasarela' ? 'PASARELA' : 'SOPORTE', estado:'APLICADO', casa:a?.casa||'INT', asesor:a?.asesor||null, acuerdo:extra.acuerdo||null, tipo:extra.tipo||'Abono', aplicadoTs:aFecha(fechaP).getTime()+DIA};
    pagos.push(p); return p;
  };
  Object.entries(METAS_HIST).forEach(([per, meta])=>{
    const [y, m] = per.split('-').map(Number), objetivo = meta * r(.9, 1.06);
    let acum = 0, guard = 0;
    while(acum < objetivo && guard++ < 4000){
      const pool = vivas(), o = pool[Math.floor(rnd()*pool.length)]; if(!o) break;
      const d = diaPonderado(y, m-1), f = iso(new Date(y, m-1, d)), x = rnd();
      if(x < .14){                                                     // pago total con descuento
        const desc = ri(25, 62), ac = nuevoAcuerdo(o, 'TOTAL', desc, 1, f, rnd()<.18?'SMS_PROMO':rnd()<.3?'EXCEPCION':'POLITICA', asig[o.id]?.asesor);
        const p = registrarPago(o, f, ac.valor, {acuerdo:ac.id, tipo:'Pago total'});
        ac.cuotas[0].pagado = ac.valor; ac.cuotas[0].pagoId = p.id; ac.estado = 'CUMPLIDO';
        o.condonado = o.saldo - ac.valor; o.saldo = 0; o.estado = 'PAGADA'; acum += ac.valor;
        pys.push({id:'PYS'+String(nPys++).padStart(5,'0'), ob:o.id, ced:o.ced, fechaPago:f, emision:iso(new Date(aFecha(f).getTime()+4*DIA)), estado:'EMITIDO', validaciones:['Pago igual al valor acordado','Acuerdo de pago total vigente','Pago dentro de la vigencia']});
      }else{
        const v = red(Math.max(150000, o.saldo * (x < .75 ? r(.03,.09) : r(.015,.05))), 1000);
        const val = Math.min(v, o.saldo); registrarPago(o, f, val, {tipo: x < .75 ? 'Cuota de acuerdo' : 'Abono'});
        o.saldo -= val; acum += val;
      }
    }
  });

  /* acuerdos vigentes a cuotas (plan en curso, algunos con cuotas ya pagadas en septiembre/octubre) */
  vivas().filter(()=>rnd() < .12).slice(0, 270).forEach(o=>{
    const nC = pick([3,4,6,6,8,10,12]), desc = ri(8, 32), f0 = iso(new Date(2026, pick([6,7,8,9]), ri(1,28)));
    const ac = nuevoAcuerdo(o, 'CUOTAS', desc, nC, f0, rnd()<.15?'EXCEPCION':'POLITICA', asig[o.id]?.asesor);
    ac.cuotas.forEach(c=>{
      const fc = aFecha(c.fecha);
      if(fc < HOY && fc >= new Date(2026,3,1)){
        if(rnd() < .78){
          const dPago = new Date(Math.min(fc.getTime() + ri(-2,4)*DIA, HOY.getTime() - DIA));
          const p = registrarPago(o, iso(dPago), c.valor, {acuerdo:ac.id, tipo:'Cuota de acuerdo'}); c.pagado = c.valor; c.pagoId = p.id; o.saldo -= c.valor;
        }
      }
    });
    const vencidasSinPago = ac.cuotas.filter(c=>aFecha(c.fecha) < new Date(HOY.getTime()-5*DIA) && !c.pagado).length;
    if(vencidasSinPago >= 2) ac.estado = 'INCUMPLIDO';
    if(o.saldo <= 0){ o.saldo = 0; o.estado='PAGADA'; ac.estado='CUMPLIDO'; }
    else if(ac.estado==='VIGENTE') o.estado = 'ACUERDO';
  });

  /* pagos totales de octubre con acuerdo: cierran la obligación y disparan el paz y salvo;
     los tres últimos quedan con acuerdo vigente y su pago llega hoy por la pasarela */
  const totalesHoy = [];
  vivas().filter(o=>!acuerdos.some(a=>a.ob===o.id && a.estado==='VIGENTE')).slice(40, 52).forEach((o,k)=>{
    const f = iso(new Date(2026, 9, 3 + k)), ac = nuevoAcuerdo(o, 'TOTAL', ri(30,55), 1, f, k%4===0 ? 'SMS_PROMO' : 'POLITICA', asig[o.id]?.asesor);
    if(k < 9){ const p = registrarPago(o, f, ac.valor, {acuerdo:ac.id, tipo:'Pago total', canal:'Pasarela'}); ac.cuotas[0].pagado = ac.valor; ac.cuotas[0].pagoId = p.id; ac.estado = 'CUMPLIDO'; o.condonado = o.saldo - ac.valor; o.saldo = 0; o.estado = 'PAGADA'; }
    else { ac.cuotas[0].fecha = '2026-10-15'; o.estado = 'ACUERDO'; totalesHoy.push(ac); }
  });

  /* octubre: el mes en curso (recaudo flojo frente a la meta, para que la proyección hable) */
  const octubre = [];
  for(let guard=0, acum=0; acum < 120e6 && guard < 1500; guard++){
    const pool = vivas(), o = pool[Math.floor(rnd()*pool.length)]; if(!o) break;
    const d = diaPonderado(2026, 9, 14), f = iso(new Date(2026, 9, d));
    const x = rnd(), v = x < .08 ? red(o.saldo*r(.4,.7),1000) : red(Math.max(150000, o.saldo*r(.02,.07)),1000), val = Math.min(v, o.saldo);
    const p = registrarPago(o, f, val, {tipo: x < .08 ? 'Pago total' : x < .7 ? 'Cuota de acuerdo' : 'Abono'});
    if(x < .08){ o.condonado = o.saldo - val; o.saldo = 0; o.estado = 'PAGADA'; }
    else o.saldo -= val;
    acum += val; octubre.push(p);
  }
  /* los pagos de los últimos dos días quedan identificados pero sin aplicar (los aplica back office) */
  pagos.filter(p=>p.fecha >= '2026-10-13').forEach(p=>{ p.estado = 'IDENTIFICADO'; p.aplicadoTs = null;
    const o = obligaciones.find(x=>x.id===p.ob); if(!o) return;
    o.saldo += p.valor; if(o.estado==='PAGADA'){ o.estado='ACTIVA'; o.saldo += o.condonado; o.condonado = 0; }
    const ac = p.acuerdo && acuerdos.find(a=>a.id===p.acuerdo);
    if(ac){ ac.cuotas.forEach(c=>{ if(c.pagoId===p.id){ c.pagado = 0; c.pagoId = null; } }); if(ac.estado==='CUMPLIDO') ac.estado = 'VIGENTE'; if(ac.estado==='VIGENTE') o.estado = 'ACUERDO'; } });

  /* ------------------------------------------------ extracto bancario de octubre y soportes */
  const movimientos = [], soportes = [];
  let nMov = 1, nSop = 1;
  const DESC_BANCO = ['CONSIGNACION EFECTIVO','TRANSF RECIBIDA','PAGO PSE','CONSIG CORRESPONSAL','ABONO TRANSF ACH'];
  pagos.filter(p=>p.fecha >= '2026-10-01').forEach(p=>{
    const mv = {id:'MV'+String(nMov++).padStart(6,'0'), cuenta:p.cuenta, fecha:p.fecha, valor:p.valor, desc: p.canal==='Pasarela' ? `PASARELA ${p.acuerdo ? IXref(p.acuerdo) : 'PAGO EN LINEA'}` : pick(DESC_BANCO)+' '+ri(100000,999999),
      estado:'CONCILIADO', pago:p.id};
    p.mov = mv.id; movimientos.push(mv);
    if(p.origen==='SOPORTE') soportes.push({id:'SP'+String(nSop++).padStart(6,'0'), ob:p.ob, ced:p.ced, valor:p.valor, fecha:p.fecha, cuenta:p.cuenta, u:p.asesor, casa:p.casa, estado:'CONCILIADO', mov:mv.id, ts:aFecha(p.fecha).getTime()+ri(2,20)*3600000, archivo:`soporte_${p.ced}_${p.fecha}.jpg`});
  });
  function IXref(acId){ const a = acuerdos.find(x=>x.id===acId); return a ? a.ref : 'PAGO EN LINEA'; }
  /* pendientes del día: soportes cargados que esperan su movimiento, y movimientos que nadie reclama */
  const candidatos = vivas().slice(0);
  for(let k=0;k<16;k++){
    const o = candidatos[Math.floor(rnd()*candidatos.length)], a = asig[o.id], v = red(Math.max(150000, o.saldo*r(.03,.08)),1000), f = pick(['2026-10-14','2026-10-15','2026-10-13']), cta = pickW([['BC-AH',60],['BC-CC',25],['BV-AH',15]]);
    soportes.push({id:'SP'+String(nSop++).padStart(6,'0'), ob:o.id, ced:o.ced, valor:v, fecha:f, cuenta:cta, u:a?.asesor, casa:a?.casa, estado:'PENDIENTE', mov:null, ts:aFecha(f).getTime()+ri(8,17)*3600000, archivo:`soporte_${o.ced}_${f}.jpg`});
    if(k < 11) movimientos.push({id:'MV'+String(nMov++).padStart(6,'0'), cuenta:cta, fecha: k%3===0 ? f : iso(new Date(aFecha(f).getTime()+DIA*(f==='2026-10-15'?0:1))), valor:v, desc:pick(DESC_BANCO)+' '+ri(100000,999999), estado:'PENDIENTE', pago:null});
  }
  for(let k=0;k<23;k++){                                               // consignaciones sin identificar
    const f = iso(new Date(2026, 9, ri(1,15))), cta = pickW([['BC-AH',55],['BC-CC',30],['BV-AH',15]]);
    movimientos.push({id:'MV'+String(nMov++).padStart(6,'0'), cuenta:cta, fecha:f, valor:red(r(90000, 2400000),100), desc:pick(DESC_BANCO)+' '+ri(100000,999999), estado: f >= '2026-10-14' ? 'PENDIENTE' : 'SIN_IDENTIFICAR', pago:null});
  }
  /* pasarela de hoy: llegan con la referencia del acuerdo y se identifican solas */
  [...totalesHoy, ...acuerdos.filter(a=>a.estado==='VIGENTE' && a.modalidad==='CUOTAS').slice(0,5)].forEach(a=>{
    const c = a.cuotas.find(x=>!x.pagado); if(!c) return;
    movimientos.push({id:'MV'+String(nMov++).padStart(6,'0'), cuenta:'PAS', fecha:'2026-10-15', valor:c.valor, desc:`PASARELA ${a.ref}`, estado:'PENDIENTE', pago:null});
  });

  /* ------------------------------------------------ auditoría de saldos (conciliación inicial)
     Saldo ADA = lo que dice la base maestra de la empresa. Debería ser capital − pagos − condonado.
     Se siembran diferencias para que la auditoría las encuentre (incluido el caso grave:
     saldo en cero sin recaudo que lo respalde). */
  obligaciones.forEach(o=>{ o.saldoADA = o.saldo; });
  const conSaldo = obligaciones.filter(o=>o.saldo > 1500000 && o.estado!=='DEVUELTA');
  for(let k=0;k<38;k++){
    const o = conSaldo[Math.floor(rnd()*conSaldo.length)], t = rnd();
    if(t < .32) o.saldoADA = 0, o.difTipo = 'Saldo en cero sin recaudo que lo respalde';
    else if(t < .62) o.saldoADA = red(o.saldo - r(.05,.3)*o.saldo, 1000), o.difTipo = 'Rebaja de saldo sin pago identificado';
    else if(t < .85) o.saldoADA = red(o.saldo + r(.02,.15)*o.saldo, 1000), o.difTipo = 'Pago no aplicado en la base';
    else o.saldoADA = o.saldo + pick([10000, -10000, 100000, -100000, 1000000]), o.difTipo = 'Posible error de digitación';
  }

  /* ------------------------------------------------ gestiones de octubre (y la segunda quincena de septiembre) */
  const gestiones = [], ases = usuarios.filter(u=>u.rol==='asesor');
  const porAse = agrupar(Object.entries(asig).map(([ob,a])=>({ob, ...a})), x=>x.asesor);
  const NOTAS = {
    ACT:['Titular acepta pago total con el descuento autorizado. Se envía acuerdo al correo.','Cliente cancela el total en una sola consignación; se envía referencia.'],
    ACC:['Se pacta plan de cuotas mensuales; titular confirma fecha de pago.','Acuerdo a cuotas según capacidad informada por el titular.'],
    ABO:['Titular realizará abono esta semana mientras consigue el resto.'],
    PRO:['Promete pagar el viernes después de recibir su sueldo.','Indica que pagará en la quincena.'],
    VLL:['Pide que lo llamen después de las 5 p.m.','Está ocupado, solicita volver a llamar mañana.'],
    NEG:['Manifiesta que no tiene cómo pagar en este momento.','No reconoce la obligación; pide soporte de la compra de cartera.'],
    EXC:['Solicita descuento mayor por desempleo; se radica trámite de excepción con soportes.'],
    MST:['Se deja mensaje con el tercero para que el titular devuelva la llamada.'],
    INF:['El tercero informa nuevo número del titular.'],
    NCT:['Timbra sin respuesta.'], BUZ:['Entra a buzón de voz.'], ERR:['El número no corresponde al titular.'], APA:['Teléfono apagado.'],
    LOC:['Se localiza nuevo correo del titular por referencia comercial.'],
    CPC:['Titular confirma pago de la cuota; envía soporte.'], CPT:['Confirma pago total; queda pendiente cruce.'], CPA:['Confirma abono por transferencia.'],
  };
  const DIAS_HAB = []; for(let d=16; d<=30; d++){ const f = new Date(2026,8,d); if(f.getDay()!==0) DIAS_HAB.push(f); } for(let d=1; d<=15; d++){ const f = new Date(2026,9,d); if(f.getDay()!==0) DIAS_HAB.push(f); }
  let nG = 1;
  ases.forEach(u=>{
    const mis = (porAse[u.id]||[]).map(x=>x.ob).filter(id=>{ const o = obligaciones.find(z=>z.id===id); return o && !o.esp && o.estado!=='PAGADA'; });
    if(!mis.length) return;
    const ritmo = u.casa==='INT' ? 26 : u.casa==='ORI' ? 8 : ri(14, 22);
    DIAS_HAB.forEach(f=>{
      const n = Math.round(ritmo * (f.getDay()===6 ? .45 : r(.75, 1.15)) * (f.getMonth()===9 && f.getDate()===15 ? .45 : 1));
      for(let k=0;k<n;k++){
        const obId = mis[Math.floor(rnd()*mis.length)], o = obligaciones.find(z=>z.id===obId);
        const g = pickW([['NO_CONTACTO',52],['DIRECTO',34],['TERCERO',14]]);
        const tip = g==='NO_CONTACTO' ? pickW([['NCT',45],['BUZ',28],['ERR',10],['APA',12],['LOC',5]])
          : g==='TERCERO' ? pickW([['MST',70],['INF',30]])
          : pickW([['PRO',24],['VLL',22],['NEG',18],['ACC',9],['ACT',4],['ABO',7],['EXC',4],['CPC',8],['CPA',3],['CPT',1]]);
        const ts = new Date(f.getFullYear(), f.getMonth(), f.getDate(), ri(8,17), ri(0,59)).getTime();
        const ge = {id:'G'+String(nG++).padStart(6,'0'), ob:obId, ced:o.ced, u:u.id, ts, contacto:TIP[tip].g, tip, nota: g==='NO_CONTACTO' ? pick(NOTAS_SIN_CONTACTO[tip] || NOTAS_SIN_CONTACTO._) : pick(NOTAS[tip]||['Gestión registrada.'])};
        if(g==='TERCERO'){ ge.tercero = nombre(); ge.parentesco = pick(PARENTESCOS); }
        if(g==='DIRECTO' && o.mnp) ge.mnp = o.mnp;
        if(TIP[tip]?.agenda) ge.agenda = iso(new Date(ts + ri(1,6)*DIA));
        gestiones.push(ge);
      }
    });
  });
  gestiones.sort((a,b)=>a.ts-b.ts);

  /* ------------------------------------------------ productividad de meses anteriores (agregada) */
  const prodHist = {};
  ['2026-04','2026-05','2026-06','2026-07','2026-08','2026-09'].forEach(per=>{
    prodHist[per] = {};
    ases.forEach(u=>{ const base = u.casa==='INT' ? 560 : u.casa==='ORI' ? 160 : ri(300,460);
      const g = Math.round(base*r(.85,1.12)), cd = Math.round(g*r(.28,.4)); prodHist[per][u.id] = {gestiones:g, directos:cd, acuerdos:Math.round(cd*r(.1,.2))}; });
  });

  /* ------------------------------------------------ campañas SMS promo */
  const campanas = [];
  const enCamp = vivas().filter(o=>o.saldo > 800000 && rnd() < .07).slice(0, 130);
  campanas.push({id:'CMP-2026-10', nombre:'Promo quincena de octubre: pague hoy y quede a paz y salvo', desde:'2026-10-08', hasta:'2026-10-20', descPct:55, u:'U01', ts:new Date(2026,9,7,16,10).getTime(),
    items:enCamp.map(o=>({ob:o.id, valor:red(o.saldo*.45, 1000)})), mensaje:'Zenit Recuperaciones: paga solo {VALOR} y cancela tu obligación con {BANCO}. Válido hasta el 20/10. Ref. {REF}'});
  campanas.push({id:'CMP-2026-09', nombre:'Cierre de septiembre: descuento especial', desde:'2026-09-20', hasta:'2026-09-30', descPct:50, u:'U01', ts:new Date(2026,8,19,9,0).getTime(),
    items:obligaciones.filter(o=>o.estado==='PAGADA').slice(0,90).map(o=>({ob:o.id, valor:red((o.condonado+o.saldo)*.5 || 500000, 1000)})), mensaje:'Paga con 50 % de descuento hasta el 30/09.'});

  /* ------------------------------------------------ excepciones (comité) */
  const excepciones = [];
  let nE = 1;
  const candExc = vivas().filter(o=>o.saldo > 1200000);
  for(let k=0;k<74;k++){
    const o = candExc[Math.floor(rnd()*candExc.length)], a = asig[o.id]; if(!a) continue;
    const desc = ri(38, 78), mod = rnd() < .62 ? 'TOTAL' : 'CUOTAS', nC = mod==='TOTAL' ? 1 : pick([3,4,6]);
    const pendiente = k < 24, nivel = desc > 35 || k%3===0 ? 'direccion' : 'coordinador';
    const ts = pendiente ? new Date(2026, 9, ri(9,15), ri(8,17), ri(0,59)).getTime() : new Date(2026, pick([7,8,9]), ri(1,28), ri(8,17)).getTime();
    const e = {id:'EXC-'+String(nE++).padStart(5,'0'), ob:o.id, ced:o.ced, u:a.asesor, casa:a.casa, ts, nivel: pendiente && k < 7 && a.casa==='ATL' ? 'coordinador' : nivel,
      propuesta:{modalidad:mod, cuotas:nC, descPct:desc, valor:red(o.saldo*(1-desc/100),1000), saldo:o.saldo},
      motivo:pick(['Titular desempleado hace 8 meses; ofrece pago único con ayuda familiar.','Adulto mayor sin ingresos fijos; la familia reúne el dinero.','Enfermedad grave del titular; soporta con historia clínica.','Titular reportado en otras centrales; ofrece lo que puede pagar hoy.','Cliente pide condonación mayor para cerrar obligaciones con dos bancos.']),
      soportes:SOPORTES_EXC.filter(()=>rnd()<.4).slice(0,3), estado:'EN_ESTUDIO', decisiones:[]};
    if(!pendiente){
      const ok = rnd() < .66, est = ok ? 'APROBADO' : (rnd()<.7 ? 'NEGADO' : 'RECONSIDERADO');
      e.estado = est; e.decisiones.push({ts:ts + ri(2,30)*3600000, u: e.nivel==='direccion' ? 'U01' : usuarios.find(x=>x.rol==='coordinador' && x.casa===a.casa)?.id || 'U01', estado:est,
        nota: ok ? 'Se aprueba por soportes completos y capacidad demostrada.' : est==='NEGADO' ? 'No se aprueba: el titular tiene capacidad según consulta.' : 'Reconsiderar con un descuento menor (máximo 45 %).'});
    }
    excepciones.push(e);
  }

  /* ------------------------------------------------ paz y salvos programados y retenidos (de octubre) */
  obligaciones.filter(o=>o.estado==='PAGADA' && pagos.some(p=>p.ob===o.id && p.fecha >= '2026-10-01')).forEach((o,k)=>{
    const p = pagos.filter(x=>x.ob===o.id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
    const ret = k % 5 === 3;
    pys.push({id:'PYS'+String(nPys++).padStart(5,'0'), ob:o.id, ced:o.ced, fechaPago:p.fecha, emision:sumarHabiles(p.fecha, 3),
      estado: ret ? 'RETENIDO' : (sumarHabiles(p.fecha,3) <= iso(HOY) ? 'EMITIDO' : 'PROGRAMADO'),
      validaciones: ret ? ['Pago registrado','La tipificación no corresponde a acuerdo de pago total'] : ['Pago igual al valor acordado','Acuerdo de pago total vigente','Pago dentro de la vigencia'],
      motivo: ret ? 'La última tipificación del asesor es "Abono", no "Acuerdo de pago total". Revisar antes de emitir.' : null});
  });

  /* ------------------------------------------------ metas: calibradas con el recaudo real de cada mes
     (cumplimientos entre 93 % y 108 %); la de octubre sube 6 % sobre el promedio del trimestre */
  const recMes = per => sum(pagos.filter(p=>p.fecha.startsWith(per)), p=>p.valor);
  Object.keys(METAS_HIST).forEach(per=>{ METAS_HIST[per] = red(recMes(per) / r(.93, 1.08), 1000000); });
  const metaOct = red((recMes('2026-07')+recMes('2026-08')+recMes('2026-09'))/3*1.06, 1000000);

  /* ------------------------------------------------ cierres mensuales */
  const cierres = Object.keys(METAS_HIST).map(per=>{
    const ps = pagos.filter(p=>p.fecha.startsWith(per)), [y,m] = per.split('-').map(Number);
    return {periodo:per, meta:METAS_HIST[per], recaudo:sum(ps,p=>p.valor), pagos:ps.length, fechaCierre:sumarHabiles(iso(new Date(y, m, 0)), 3), u:'U02', sinIdentificar:0};
  });

  const S0 = {version:1, creado:Date.now(), config:{...CONFIG}, casas, usuarios, portafolios, titulares, obligaciones, asig, asigHist,
    pagos, acuerdos, excepciones, campanas, movimientos, soportes, pys, cierres, gestiones, prodHist,
    metas:{'2026-10':metaOct, ...METAS_HIST},
    politica:{activa:true, tramosCap:[5000000, 20000000],
      matriz:[[10,12,15],[20,25,30],[35,40,45],[45,50,55],[55,60,70]],
      factor:{TOTAL:1, C6:.7, C12:.5, C24:.3, ABONO:0}, cuotaMin:150000, plazoMax:24, cuotaInicialPct:10},
    atrib:{asesor:15, coordinador:35, direccion:100},
    audit:[{ts:new Date(2026,9,1,7,30).getTime(), u:'U01', accion:'Reparto de apertura', det:'Reparto de octubre aplicado: '+Object.keys(asig).length+' obligaciones'},
           {ts:new Date(2026,9,5,11,0).getTime(), u:'U02', accion:'Cierre de mes', det:'Cierre de septiembre con 100 % del recaudo aplicado'},
           {ts:new Date(2026,9,7,16,10).getTime(), u:'U01', accion:'Campaña SMS', det:'Campaña CMP-2026-10 cargada con 130 obligaciones'}],
    seq:{pago:nPago, ac:nAc, mov:nMov, sop:nSop, pys:nPys, exc:nE, g:nG},
  };
  return S0;
}
/** Suma días hábiles (lunes a viernes) a una fecha ISO. */
/* Auditoría 13/12 (2.12): los días hábiles saltan los festivos de Colombia (Ley 51 de 1983 "Ley Emiliani": los que caen
   entre semana y se trasladan al lunes, más los de Semana Santa). Antes el paz y salvo salía un día hábil antes. */
const _FEST = {};
function festivosCO(y){
  if(_FEST[y]) return _FEST[y];
  const f = new Set(), d = (m, dd) => new Date(y, m-1, dd, 12), add = x => f.add(iso(x));
  const lunes = x => { const k = (8 - x.getDay()) % 7; return new Date(x.getTime() + k*DIA); };   // se traslada al lunes siguiente (o queda si ya es lunes)
  const a = y%19, b = Math.floor(y/100), c = y%100, dd = Math.floor(b/4), e = b%4, g = Math.floor((8*b+13)/25), h = (19*a+b-dd-g+15)%30,
        i = Math.floor(c/4), k = c%4, l = (32+2*e+2*i-h-k)%7, m = Math.floor((a+11*h+19*l)/433), mes = Math.floor((h+l-7*m+90)/25), dia = (h+l-7*m+33*mes+19)%32;
  const pascua = new Date(y, mes-1, dia, 12), mas = n => new Date(pascua.getTime() + n*DIA);
  [d(1,1), d(5,1), d(7,20), d(8,7), d(12,8), d(12,25), mas(-3), mas(-2)].forEach(add);
  [d(1,6), d(3,19), d(6,29), d(8,15), d(10,12), d(11,1), d(11,11), mas(43), mas(64), mas(71)].map(lunes).forEach(add);
  return _FEST[y] = f;
}
const esHabil = d => d.getDay()!==0 && d.getDay()!==6 && !festivosCO(d.getFullYear()).has(iso(d));
function sumarHabiles(f, n){ let d = aFecha(f), k = 0; const paso = n < 0 ? -1 : 1; while(k < Math.abs(n)){ d = new Date(d.getTime()+paso*DIA); if(esHabil(d)) k++; } return iso(d); }

/* Promesas de los datos de prueba sin valor prometido (decisión de Mario 2026-10-18): se les pone un valor calculado,
   sin tocar el generador (la secuencia aleatoria queda igual). Si entró un pago en la ventana de la promesa (misma regla
   de promesasDe), el valor es lo pagado: así ninguna promesa cambia de estado. Si no, la cuota estimada de la
   obligación, sin pasar del saldo. Corre al arrancar y al reiniciar; solo toca promesas sin valor y las marca. */
function completarPromesasDemo(){
  if(S.demoPromesas) return 0;
  let n = 0;
  for(const g of S.gestiones){
    if(g.tip!=='PRO' || g.valor > 0 || !g.agenda) continue;
    const o = ob(g.ob); if(!o) continue;
    const pagado = sum((IX.pagDe[o.id]||[]).filter(p=>p.fecha >= iso(g.ts) && p.fecha <= sumarHabiles(g.agenda, 2)), p=>p.valor);
    g.valor = pagado > 0 ? pagado : Math.max(1000, Math.min(cuotaOriginal(o), o.saldo > 0 ? Math.round(o.saldo/1000)*1000 : cuotaOriginal(o)));
    g.valorDemo = true; n++;
  }
  S.demoPromesas = true; guardar();
  return n;
}

/* Canal y teléfono de las gestiones de los datos de prueba (corrección 2026-10-18, reporte de Mario: las columnas salían
   vacías porque esos campos existen desde la fase 1). Sin tocar el generador: "Mensaje por WhatsApp o SMS" va por
   WhatsApp y el resto es llamada saliente a uno de los teléfonos del titular (elegido por el número de la gestión,
   siempre el mismo). Solo toca gestiones sin canal y las marca. */
/* OBSERVACIÓN OBLIGATORIA (Mario 2026-10-22): las gestiones de prueba sin contacto quedaron sin observación. Se llenan
   una sola vez con una observación según el resultado (la misma siempre para la misma gestión). */
const NOTAS_SIN_CONTACTO = {
  NCT:['Timbra y no contesta.', 'No contesta; se intenta en otra franja.', 'Llamada sin respuesta.'],
  APA:['Teléfono apagado.', 'Fuera de servicio.'],
  ERR:['Número errado: contesta otra persona que no conoce al titular.'],
  NEX:['El operador indica que el número no existe.'],
  BUZ:['Entra a buzón de voz; se deja mensaje.'],
  LOC:['Se ubica un número nuevo para volver a llamar.'],
  _:['Gestión sin contacto.']};
/* CÉDULA DE LOS ASESORES (Mario 2026-10-22: el cargue de asignación los identifica por cédula). Los de prueba reciben
   una cédula ficticia, la misma siempre para el mismo usuario. */
function completarDocUsuariosDemo(){
  if(S.demoDocUsuarios) return 0;
  let n = 0;
  for(const u of S.usuarios){ if(u.rol !== 'asesor' || u.doc) continue; const g = mulberry32(semilla('doc:' + u.id)); u.doc = String(1000000000 + Math.floor(g() * 99999999)); n++; }
  S.demoDocUsuarios = true; if(n) guardar();
  return n;
}
/* PISTAS DE PLATA SIN DUEÑO (Mario 2026-10-23): los valores sembrados nunca coinciden con una cuota o una promesa, así
   que "posibles dueños" no salía en la demo. Una sola vez (S.demoPistas) se agregan 3 consignaciones sin dueño: la cuota
   próxima de un acuerdo de un cliente del asesor de la demo (U04), la de otro asesor y una promesa. No toca saldos. */
function completarPistasDemo(){
  if(S.demoPistas) return 0;
  S.demoPistas = true; indexar();
  const hoy = iso(HOY), tope = '2026-10-13', ctas = ['BC-AH','BV-AH','BC-CC'], nuevos = [], usadas = new Set();
  let n = Math.max(0, ...S.movimientos.map(m=>+String(m.id).replace(/\D/g,'') || 0));
  const poner = (ob, fecha, valor, desc) => { usadas.add(ob); nuevos.push({id:'MV'+String(++n).padStart(6,'0'), cuenta:ctas[nuevos.length % ctas.length], fecha, valor, desc, estado:'SIN_IDENTIFICAR', pago:null}); };
  const cuotaUtil = a => { const c = proximaCuota(a); return c && !c.pagado && c.valor > 0 && c.fecha >= '2026-10-06' && c.fecha <= hoy ? c : null; };
  const acs = S.acuerdos.filter(a=>a.estado==='VIGENTE' && cuotaUtil(a)).sort((a,b)=>a.id.localeCompare(b.id));
  const delAsesor = acs.find(a=>S.asig[a.ob]?.asesor==='U04'), otro = acs.find(a=>a !== delAsesor && S.asig[a.ob]?.asesor && S.asig[a.ob].asesor !== 'U04');
  [delAsesor, otro].filter(Boolean).forEach((a,i)=>{ const c = cuotaUtil(a); poner(a.ob, c.fecha < tope ? c.fecha : tope, c.valor - c.pagado, i ? 'CONSIGNACION NAL EFECTIVO 518204' : 'TRANSFERENCIA DE TERCERO 640917'); });
  const pro = S.gestiones.filter(g=>g.tip==='PRO' && g.valor > 0 && g.agenda >= '2026-10-08' && g.agenda <= hoy && !usadas.has(g.ob)).sort((a,b)=>a.id.localeCompare(b.id))
    .find(g=>promesasDe(g.ced).some(p=>p.g===g && (p.estado==='vigente' || p.estado==='incumplida')));
  if(pro) poner(pro.ob, pro.agenda < tope ? pro.agenda : tope, pro.valor, 'CONSIG CORRESPONSAL 772031');
  S.movimientos.push(...nuevos); guardar(); return nuevos.length;
}
/* TRES ESTADOS DEL PAGO (Mario 2026-10-22, opción A): ya no existe "identificado sin aplicar"; lo confirmado en el
   extracto se aplica solo. Los pagos de prueba que quedaron identificados se aplican una sola vez, como lo haría el cruce. */
function completarAplicacionAutoDemo(){
  if(S.demoAplicaAuto) return 0;
  const ids = S.pagos.filter(p=>p.estado==='IDENTIFICADO').map(p=>p.id);
  S.demoAplicaAuto = true;
  if(!ids.length){ guardar(); return 0; }
  return aplicarPagos(ids, 'SISTEMA').n;   // aplicarPagos indexa y guarda
}
function completarNotasDemo(){
  if(S.demoNotas) return 0;
  let n = 0;
  for(const g of S.gestiones){ if((g.nota||'').trim()) continue;
    /* con contacto nunca una frase de "sin contacto" */
    const l = NOTAS_SIN_CONTACTO[g.tip] || (TIP[g.tip]?.g === 'NO_CONTACTO' ? NOTAS_SIN_CONTACTO._ : NOTAS[g.tip] || ['Gestión registrada.']); g.nota = l[(parseInt(String(g.id).replace(/\D/g,''),10) || 0) % l.length]; n++; }
  S.demoNotas = true; if(n) guardar();
  return n;
}
function completarGestionesDemo(){
  if(S.demoCanal) return 0;   // una sola vez: las gestiones nuevas guardan su propio canal
  let n = 0;
  for(const g of S.gestiones){
    if(g.canal) continue;
    const t = tit(g.ced); g.canal = g.tip==='MSJ' ? 'WhatsApp' : 'Llamada saliente';
    const tels = [...(t?.tels||[]), ...((t?.telsBaja||[]).map(b=>b.v))];
    if(!g.tel && tels.length) g.tel = tels[(parseInt(String(g.id).replace(/\D/g,''),10) || 0) % tels.length];
    g.canalDemo = true; n++;
  }
  S.demoCanal = true; guardar();
  return n;
}

/* ACUERDOS QUE FALTABAN EN LOS DATOS DE PRUEBA (2026-10-22, opción A aprobada por Mario).
   El generador sembró gestiones "Acuerdo de pago total", "a cuotas" y "Abono" sin crear el acuerdo (404 de 408): la
   ficha decía "acuerdo" y la pestaña Acuerdos salía vacía. Aquí se crea, una sola vez (S.demoAcuerdos, se guarda),
   el acuerdo de la última de esas gestiones de prueba por obligación:
   - modalidad según la gestión; plan desde la fecha de la gestión; descuento y cuotas como el generador original;
   - los pagos que el cliente ya hizo después de esa fecha se asignan a las cuotas (no se toca ningún saldo ni pago);
   - el estado sale de esos pagos y de la regla de vigencia de siempre (revisarVigencias).
   No se crea si la obligación está pagada antes de la gestión, devuelta, en estado especial, o ya tiene un acuerdo
   desde esa fecha. Solo toca gestiones de prueba (g.canalDemo): las de un usuario ya crean su acuerdo al guardarse. */
function completarAcuerdosDemo(){
  /* Versión 2 (verificación independiente 2026-10-22): la primera contaba en las cuotas pagos identificados que aún no
     se aplican (al aplicarlos se contaban dos veces), dejaba un abono mayor que el saldo y cuotas por debajo de la
     mínima. Si un navegador ya tiene los de la primera versión, se quitan y se vuelven a crear (no se toca ningún
     saldo ni pago: solo se suelta el enlace p.acuerdo que puso la primera versión, que antes estaba vacío). */
  if(S.demoAcuerdos && !S.demoAcuerdosV2){
    const ids = new Set(S.acuerdos.filter(a=>a.demo).map(a=>a.id));
    S.pagos.forEach(p=>{ if(ids.has(p.acuerdo)) p.acuerdo = null; });
    S.acuerdos = S.acuerdos.filter(a=>!a.demo);
    S.obligaciones.forEach(o=>{ if(o.estado==='ACUERDO' && !S.acuerdos.some(a=>a.ob===o.id && a.estado==='VIGENTE')) o.estado = 'ACTIVA'; });
    delete S.demoAcuerdos; indexar();
  }
  if(S.demoAcuerdos) return 0;
  const MOD = {ACT:'TOTAL', ACC:'CUOTAS', ABO:'ABONO'}, red = (v, m=1000) => Math.round(v/m)*m;
  const porOb = {};
  for(const g of S.gestiones){ if(!MOD[g.tip] || !g.canalDemo) continue; if(!porOb[g.ob] || g.ts > porOb[g.ob].ts) porOb[g.ob] = g; }
  let n = 0;
  for(const [obId, g] of Object.entries(porOb)){
    const o = ob(obId); if(!o || o.esp || o.estado==='DEVUELTA') continue;
    if(acuerdosDe(obId).some(a=>a.ts >= g.ts - 3*DIA || a.estado==='VIGENTE')) continue;
    const x = mulberry32(semilla('ac:' + obId)), ri = (a,b) => a + Math.floor(x()*(b-a+1)), f0 = iso(g.ts);
    const pagos = (IX.pagDe[obId]||[]).filter(p=>p.fecha >= f0 && p.estado!=='EN_TRANSITO' && p.estado!=='RECHAZADO').sort((a,b)=>a.fecha.localeCompare(b.fecha));
    /* solo los pagos APLICADOS llenan las cuotas: los identificados se suman a la cuota cuando recaudo los aplique
       (aplicarPago), y mientras tanto cuotasQueRompen los cuenta como plata en camino */
    const apl = pagos.filter(p=>p.estado==='APLICADO'), aplicados = sum(apl, p=>p.valor);
    if(obPagada(o) && !apl.length) continue;                                    // ya estaba pagada antes de la gestión
    const mod = MOD[g.tip], base = obPagada(o) ? aplicados + (o.condonado||0) : o.saldo + aplicados;
    if(!(base > 0)) continue;
    const cuotaMin = S.politica?.cuotaMin || 150000;
    let desc = 0, valor, nC = 1;
    if(mod==='TOTAL'){ desc = ri(20, 45); valor = red(base*(1-desc/100)); }
    else if(mod==='CUOTAS'){ desc = ri(8, 30); nC = [3,4,6,6,8,10,12][ri(0,6)]; valor = red(base*(1-desc/100)); }
    else { valor = Math.min(base, apl.length ? apl[0].valor : red(Math.max(cuotaMin, base*(.03 + x()*.07)))); }   // un abono nunca supera el saldo
    if(obPagada(o)){ valor = aplicados; desc = Math.max(0, Math.round((1 - aplicados/base)*100)); nC = mod==='CUOTAS' ? Math.max(1, apl.length) : 1; }
    else if(mod!=='ABONO'){ valor = Math.min(Math.max(valor, aplicados + red(base*.05)), base);   // con saldo pendiente no queda cumplido; nunca más que el saldo
      if(mod==='CUOTAS') nC = Math.max(1, Math.min(nC, Math.floor(valor / cuotaMin))); }        // ninguna cuota por debajo de la mínima de la política
    const f1 = new Date(aFecha(f0).getTime() + ri(3, 10)*DIA), plan = [];
    for(let k=0; k<nC; k++) plan.push({n:k+1, fecha:iso(new Date(f1.getTime() + k*30*DIA)), valor: k===nC-1 ? valor - red(valor/nC)*(nC-1) : red(valor/nC), pagado:0});
    const restos = apl.map(p=>({id:p.id, v:p.valor}));                         // los pagos aplicados llenan las cuotas en orden
    for(const c of plan){ while(c.pagado < c.valor && restos.length){ const r0 = restos[0], v = Math.min(r0.v, c.valor - c.pagado); c.pagado += v; c.pagoId = r0.id; r0.v -= v; if(r0.v <= 0) restos.shift(); } }
    const {id, ref} = nuevoIdAcuerdo(), a = S.asig[obId];
    const ac = {id, ref, ob:obId, ced:o.ced, ts:g.ts, u:g.u, casa:a?.casa, modalidad:mod, saldoBase:base, descPct:desc, valor, cuotas:plan,
      estado: plan.every(c=>c.pagado >= c.valor) ? 'CUMPLIDO' : 'VIGENTE', origen:'POLITICA', aprobadoPor:g.u, correo:!!tit(o.ced)?.email, cuotasRompe:cfg().acuerdos.cuotasRompe, demo:true};
    S.acuerdos.push(ac); pagos.forEach(p=>{ if(!p.acuerdo) p.acuerdo = id; });
    if(ac.estado==='VIGENTE' && o.estado==='ACTIVA') o.estado = 'ACUERDO';
    n++;
  }
  S.demoAcuerdos = true; S.demoAcuerdosV2 = true; indexar();
  if(n) revisarVigencias();                                                    // el estado final antes de los bloques que dependen del acuerdo
  guardar();
  return n;
}

/* BLOQUE 1 de la base del cliente (2026-10-21, ver docs/base-maestra-estructura-2026-10-21.md): datos de la obligación
   y del titular que el cliente mira. Datos 100 % ficticios. No toca el generador: cada registro usa su propio
   generador aleatorio sembrado con su identificador (siempre el mismo valor), y corre una sola vez. */
const DUENOS_DEMO = [['__empresa__',82],['Fondo Andino de Cartera',11],['Inversiones Cóndor S.A.S.',7]];   // dueño de la cartera (ficticios)
const PAGADURIAS_DEMO = [['Colpensiones','Pensionados','Colpensiones',34],['Fopep','Pensionados','Consorcio Fopep',22],['Caja de Retiro de las FF.MM.','Pensionados','Caja de Retiro',12],
  ['Casur','Pensionados','Casur',8],['Secretaría de Educación','Sector público','Docentes',14],['Policía Nacional','Sector público','Activos',10]];
const DEPTO_DE = {'Bogotá':'Cundinamarca','Medellín':'Antioquia','Cali':'Valle del Cauca','Barranquilla':'Atlántico','Bucaramanga':'Santander','Cartagena':'Bolívar',
  'Pereira':'Risaralda','Manizales':'Caldas','Ibagué':'Tolima','Villavicencio':'Meta','Cúcuta':'Norte de Santander','Neiva':'Huila','Pasto':'Nariño','Santa Marta':'Magdalena'};
const NOMBRES_F_DEMO = ['Ana','Luisa','Carolina','Diana','Paula','Marcela','Sandra','Natalia','Claudia','Juliana','Andrea','Viviana','Lorena','Adriana','Mónica','Patricia','Gloria','Liliana','Yolanda','Daniela','Camila','Valentina','Esperanza','Rocío','Martha'];
function completarBloque1Demo(){   // corre en cada arranque: estos campos no se guardan (ver guardar)
  const gen = id => { const g = mulberry32(semilla('b1:' + id)); const r = (a,b) => a + g()*(b-a);
    return {g, r, ri:(a,b)=>Math.floor(r(a,b+1)), pickW:(pares,k=1)=>{ const t = pares.reduce((s,p)=>s+p[p.length-1],0); let x = g()*t; for(const p of pares){ if((x -= p[p.length-1]) <= 0) return p; } return pares[0]; }}; };
  const red = (v, m=1) => Math.round(v/m)*m, isoD = d => iso(d), DIA_MS = 864e5;
  const nPort = Object.fromEntries(S.portafolios.map((p,i)=>[p.id, i+1]));
  let n = 0;
  for(const o of S.obligaciones){
    if(o.dueno) continue;
    const {g, r, ri, pickW} = gen(o.id), p = S.portafolios.find(x=>x.id===o.port);
    const d = pickW(DUENOS_DEMO)[0]; o.dueno = d === '__empresa__' ? CONFIG.empresa : d;
    o.lote = `${o.banco} ${nPort[o.port] || 1}`;                                   // "Compra" de la base: banco + número del lote
    o.valorCompra = red(o.capital * (p?.precioPct || 8) / 100);                     // precio pagado por esta obligación
    o.desembolso = red(o.capital / r(.58, 1.03), 100000);   // como la base real: el saldo es 58 % a 103 % de lo desembolsado
    const fMora = aFecha(o.fMora);
    o.fDesembolso = isoD(new Date(fMora.getTime() - ri(400, 2400) * DIA_MS));
    if(g() < .6) o.fUltPagoBanco = isoD(new Date(fMora.getTime() - ri(30, 200) * DIA_MS));
    o.intCte = g() < .75 ? red(o.capital * r(.005, .06)) : 0;                         // desglose de la deuda (como lo trae el banco)
    o.intMora = g() < .35 ? red(o.capital * r(.002, .04)) : 0;
    o.seguros = g() < .3 ? red(o.capital * r(.001, .012)) : 0;
    o.otros = g() < .55 ? red(o.capital * r(.0005, .006)) : 0;
    if(/tarjeta/i.test(o.producto)) o.numTarjeta = '**** ' + String(ri(1000, 9999));
    if(o.producto === 'Libranza'){ const pg = pickW(PAGADURIAS_DEMO); o.pagaduria = pg[0]; o.sector = pg[1]; o.subsector = pg[2]; }
    n++;
  }
  for(const t of S.titulares){
    if(t.tipoDoc) continue;
    const {g, ri, pickW} = gen(t.ced);
    t.tipoDoc = pickW([['CC',95],['CE',4],['PA',1]])[0];
    t.genero = NOMBRES_F_DEMO.includes(t.nombre.split(' ')[0]) ? 'Femenino' : 'Masculino';
    const libs = (IX.obsDe[t.ced]||[]).filter(o=>o.producto==='Libranza' && !o.deCargue),   // lo cargado por archivo no cambia los datos de prueba del titular
          pens = libs.some(o=>o.sector==='Pensionados');
    t.fNac = iso(new Date(HOY.getFullYear() - (pens ? ri(53, 82) : libs.length ? ri(28, 60) : ri(24, 70)), ri(0, 11), ri(1, 28)));
    t.depto = DEPTO_DE[t.ciudad] || '';
  }
  return n;
}

/* BLOQUE 2 (2026-10-21): correos y direcciones adicionales activos en los datos de prueba, como la base del cliente.
   Generador aparte por titular (semilla 'b2:'+cédula), una sola vez (S.demoBloque2). Sí se guardan: el asesor los
   cambia (baja, principal). Ficticios: dominios terminados en "-demo". */
function principalesBloque2(){   // si el principal quedó vacío y hay adicionales, sube el primero (estados viejos)
  for(const t of S.titulares) for(const [c, a] of [['email','emailsAdic'],['direccion','direccionesAdic']])
    if(!t[c] && t[a]?.length){ const x = t[a].shift(); t[c] = x.v; t[c+'Tipo'] = x.tipo || null; }
}
function completarBloque2Demo(){
  if(S.demoBloque2){ principalesBloque2(); return 0; }
  const DOM = ['correo-demo.co','mail-demo.com','empresa-demo.com.co','net-demo.co'];
  const VIAS = ['Calle','Carrera','Avenida','Transversal','Diagonal'];
  let n = 0;
  for(const t of S.titulares){
    if(t.emailsAdic || t.direccionesAdic) continue;
    const g = mulberry32(semilla('b2:' + t.ced)), ri = (a,b) => a + Math.floor(g()*(b-a+1));
    const base = t.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(' ');
    const x = g(), nE = x < .55 ? 0 : x < .85 ? 1 : x < .97 ? 2 : 3, y = g(), nD = y < .65 ? 0 : y < .93 ? 1 : 2;
    const emails = [];
    for(let k=0; k<nE; k++){ const v = `${base[0][0]}${base[1]}${k ? base[2]?.[0]||'' : ''}${ri(1,99)}@${DOM[ri(0, DOM.length-1)]}`;
      if(v !== t.email && !emails.some(e=>e.v===v)) emails.push({v, tipo:['Laboral','Personal','Personal'][k % 3], desde:null, u:null}); }
    const dirs = [];
    for(let k=0; k<nD; k++) dirs.push({v:`${VIAS[ri(0,4)]} ${ri(1,140)} # ${ri(1,99)}-${ri(1,99)}`, tipo:['Oficina','Microempresa','Familiar'][ri(0,2)], desde:null, u:null});
    if(emails.length){ t.emailsAdic = emails; n++; }
    if(dirs.length) t.direccionesAdic = dirs;
  }
  principalesBloque2(); S.demoBloque2 = true; guardar();
  return n;
}

/* BLOQUE 3 (2026-10-21): proceso judicial de prueba. Judicializadas: una parte de las de saldo alto y unas pocas más
   (en la muestra del cliente todas lo estaban). Nunca las que tienen estado especial (insolvencia, PQR, fallecido…),
   que van por su propio trámite. Generador por obligación ('b3:'+id) con TODAS las tomas en orden fijo, para que pagar
   o reasignar una obligación no cambie su radicado ni su abogado. Como en la base real, la demanda se presenta ANTES
   del castigo. Se recalcula en cada arranque (no se guarda). Abogados ficticios; juzgado por cuantía (supuesto). */
const ABOGADOS_DEMO = [['Laura Camila Rincón','Jurídica Orión'],['Andrés Felipe Ocampo','Jurídica Orión'],['María José Salcedo','Salcedo & Asociados'],['Julián David Peña','Peña Abogados']];
function completarBloque3Demo(){
  const DIA_MS = 864e5, hoy = iso(HOY);
  let n = 0;
  for(const o of S.obligaciones){
    if(o.judBase !== undefined) continue;
    const g = mulberry32(semilla('b3:' + o.id)), x = Array.from({length:12}, () => g());   // tomas fijas
    const ri = (k, a, b) => a + Math.floor(x[k]*(b-a+1));
    const elegida = o.capital > 25e6 ? x[0] < .35 : x[0] < .04;
    if(!elegida || o.esp){ o.judBase = null; continue; }
    const t = tit(o.ced), ab = ABOGADOS_DEMO[ri(1, 0, ABOGADOS_DEMO.length-1)];
    const fCast = aFecha(o.fMora), fDes = aFecha(o.fDesembolso || o.fMora);
    const fDem = new Date(Math.max(fDes.getTime() + 120*DIA_MS, fCast.getTime() - ri(2, 30, 700)*DIA_MS));   // antes del castigo, después del desembolso
    const dias = Math.max(30, Math.round((HOY - fDem)/DIA_MS)), fUlt = new Date(Math.min(fDem.getTime() + ri(3, 20, dias-10)*DIA_MS, HOY.getTime()));
    const avance = Math.min(7, Math.floor(dias / 180) + ri(4, 0, 1));          // más antiguo, más avanzado; tope: liquidación aprobada (como la muestra)
    let etapa = ETAPAS_JUD[Math.max(0, avance)];
    if(avance === 7 && x[5] < .12) etapa = 'Remate';
    if(o.estado === 'PAGADA') etapa = 'Terminado por pago';
    else if(!acuerdoVigente(o.id)){ if(x[6] < .05) etapa = 'Terminado por desistimiento tácito'; else if(x[6] < .07) etapa = 'Terminado'; }
    const slug = ab[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(' ');
    o.judBase = {tipo: /veh/i.test(o.producto) ? 'Ejecutivo con garantía real' : 'Ejecutivo singular', etapa,
      radicado: `${fDem.getFullYear()}-${String(ri(7, 100, 99999)).padStart(5,'0')}`, juzgadoNum: String(ri(8, 1, 38)).padStart(3,'0'),
      juzgadoTipo: o.capital <= 50e6 ? 'Civil Municipal de Pequeñas Causas' : o.capital <= 200e6 ? 'Civil Municipal' : 'Civil del Circuito', juzgadoCiudad: t?.ciudad || 'Bogotá',
      abogado: ab[0], firma: ab[1], abogadoTel: '3' + String(ri(9, 100000000, 199999999)).slice(0,9), abogadoCorreo: `${slug[0]}.${slug[slug.length-1]}@juridica-demo.co`,
      fDemanda: iso(fDem), fUltAct: iso(fUlt) > hoy ? hoy : iso(fUlt)};
    n++;
  }
  return n;
}

/* BLOQUE 4 (2026-10-21): cesión y centrales de prueba, con las proporciones de la muestra del cliente. Generador por
   obligación ('b4:'+id) con tomas fijas; se recalcula en cada arranque (no se guarda). Como en la muestra, la
   autorización de reporte va con el pagaré recibido, y "Ninguna" central cuando no hay reporte. */
function completarBloque4Demo(){
  let n = 0;
  for(const o of S.obligaciones){
    if(o.centBase !== undefined) continue;
    const g = mulberry32(semilla('b4:' + o.id)), x = Array.from({length:8}, () => g());
    const pagare = x[0] < .4, reportado = x[1] < .65, central = !reportado ? 'Ninguna' : x[2] < .85 ? 'Datacrédito' : x[2] < .95 ? 'TransUnion' : 'Ambas';
    const cod = String(o.numOrig || '').padEnd(18, '0');
    const notificado = x[3] < .75;   // en la base real la notificación previa coincide con la cesión notificada (9 de 9 filas)
    o.centBase = {notifCesion: notificado ? 'Notificado' : 'No notificado', autCentrales: x[4] < .97, reportado, central,
      codDatacredito: central==='Datacrédito' || central==='Ambas' ? cod : '', codTransunion: central==='TransUnion' || central==='Ambas' ? cod : '',
      pagareRecibido: pagare, autReporte: pagare, notifPrevia: notificado};
    n++;
  }
  return n;
}

/* BLOQUE 5 (2026-10-21): pagaré y garantías de prueba. Con pagaré (dato del bloque 4): físico con código de 2 letras y
   9 números y custodio el banco de origen, como la muestra; una parte desmaterializado (custodio Deceval). Carta de
   instrucciones, endoso y codeudor vienen vacíos en la muestra: aquí se ponen en una parte para ver la pantalla
   (ficticios). Vehículo → prenda. Tomas fijas por obligación ('b5:'+id); se recalcula en cada arranque. */
const CODEUDORES_F = ['Martha','Claudia','Rosa','Gloria','Diana','Liliana'], CODEUDORES_M = ['Jorge','Luis','Carlos','Hernán','Fabio','Iván'];
function completarBloque5Demo(){
  const APE = ['Gómez','Rojas','Díaz','Moreno','Ruiz','Castro','Ortiz','Suárez'];
  for(const o of S.obligaciones){
    if(o.pagBase !== undefined) continue;
    const g = mulberry32(semilla('b5:' + o.id)), x = Array.from({length:14}, () => g()), ri = (k, a, b) => a + Math.floor(x[k]*(b-a+1));
    const b = {}, tienePag = !!o.centBase?.pagareRecibido;            // sin pagaré (bloque 4): sin datos de pagaré ni codeudor
    b.otraGarantia = /veh/i.test(o.producto) ? 'Prenda sobre el vehículo' : '';
    if(!tienePag){ o.pagBase = b; continue; }
    const desm = x[0] < .3;
    b.tipo = desm ? 'Desmaterializado' : 'Físico';
    if(desm){ b.codigoDesm = String(ri(1, 1000000000, 9999999999)); b.custodioDesm = 'Deceval'; }
    else { b.codigoFisico = 'PG' + String(ri(1, 100000000, 999999999)); b.custodioFisico = o.banco; }
    b.carta = x[2] < .8; b.endoso = x[3] < .6; if(b.endoso && !desm) b.codEndoso = 'END-' + String(ri(4, 10000, 99999));
    if(x[5] < .35){ const f = x[6] < .5, n = (f ? CODEUDORES_F : CODEUDORES_M)[ri(7, 0, 5)], a1 = APE[ri(8, 0, 7)], a2 = APE[ri(9, 0, 7)];
      b.codeudor = {tipoDoc:'CC', ced:String(ri(10, 10000000, 1099999999)), nombre:`${n} ${a1} ${a2}`, tel:'3' + String(ri(11, 100000000, 299999999)).slice(0,9),
        correo:`${`${n}.${a1}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}${ri(12, 1, 99)}@correo-demo.co`}; }   // sin tildes en el nombre ni en el apellido
    o.pagBase = b;
  }
}
