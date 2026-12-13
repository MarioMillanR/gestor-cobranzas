/* ============================================================================
   08 · CONSOLA DE GESTIÓN DE COBRO — la pantalla donde el asesor pasa el día.
   Izquierda: su cartera priorizada (a quién llamar).
   Derecha: la ficha del cliente en bloques (identificación · saldo · contacto · obligaciones ·
   histórico). La gestión se ingresa en una VENTANA EMERGENTE (botón "Ingresar gestión") con el
   árbol estado → subestado → detalle (contactabilidad → resultado → detalle); al guardar se cierra
   y el histórico de la ficha ya muestra la gestión nueva. Decisión de Mario 2026-10-16.
   ============================================================================ */
const COL_CONT = {DIRECTO:'var(--menta)', TERCERO:'var(--azul)', LOCALIZADO:'var(--azul)', BUZON:'var(--suave)', NO_CONTACTO:'var(--fucsia)'};
const colTip = c => { const t = TIP[c]; if(!t) return 'var(--azul)'; if(t.neg || c==='PRO' || c==='EXC' || t.conf) return 'var(--menta)';
  if(['NEG','RCL','INS','LIQ','TFA','ERR','NEX','TNC'].includes(c)) return 'var(--fucsia)'; return 'var(--azul)'; };
const FRASES = {DIRECTO:['Titular atiende y escucha la propuesta','Pide tiempo para revisar','Se le explica el descuento vigente','Solicita el acuerdo por correo'],
  TERCERO:['El tercero queda de avisarle','No sabe cuándo llega','Da un número alterno'], LOCALIZADO:['Dato encontrado en referencia comercial','Dato confirmado por el titular'],
  BUZON:['Se deja mensaje para que devuelva la llamada'], NO_CONTACTO:['Se intenta en otro horario']};
let G = {};             // borrador de la gestión en curso
const CANALES = ['Llamada saliente','Llamada entrante','WhatsApp','SMS','Correo','Visita','Chat web','Videollamada'];   // fase 2
let LLAMADA = null;     // llamada en curso: {ced, tel, t0}
let _crono = null;

/* ---------------------------------------------------------------- cartera del día */
function colaConsola(){
  const pred = SES.rol==='asesor' ? o=>S.asig[o.id]?.asesor===SES.id : SES.rol==='coordinador' ? o=>S.asig[o.id]?.casa===SES.casa : null;
  if(!pred) return null;
  const m = new Map();                                    // por titular: queda el motivo más urgente y se suma el saldo
  colaPara(pred).forEach(x=>{ const c = m.get(x.o.ced); if(!c) m.set(x.o.ced, {...x, saldo:x.o.saldo, n:1}); else { c.saldo += x.o.saldo; c.n++; } });
  return [...m.values()];
}
const gestionadoHoy = ced => S.gestiones.some(g=>g.ced===ced && g.u===SES.id && iso(g.ts)===iso(HOY));
/* para el coordinador, un titular ya está gestionado hoy si lo gestionó él o cualquier asesor de su casa (fase 2) */
const gestionadoHoyCasa = ced => SES.rol!=='coordinador' ? gestionadoHoy(ced)
  : S.gestiones.some(g=>g.ced===ced && iso(g.ts)===iso(HOY) && (g.u===SES.id || usr(g.u)?.casa===SES.casa));
const FILTROS_COLA = [['prioridad','Prioridad', x=>x.prio>=70], ['agenda','Agenda y promesas', x=>x.prio>=80 && x.prio<100 && x.ic!=='calendario'], ['promo','SMS promo', x=>!!x.promo], ['todos','Todos', ()=>true]];
/* Buscador (corrección 2026-10-18, reporte de Mario): antes buscaba solo dentro del filtro marcado (Prioridad: 10 de
   73 titulares), sin tildes no encontraba y la cédula con puntos tampoco. Ahora busca en toda la cartera, por nombre
   (sin importar tildes ni mayúsculas), por cédula (con o sin puntos) o por número de obligación. */
const normTxt = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
function coincideBusqueda(ced, q){
  const n = normTxt(q).replace(/\s+/g,' '); if(!n) return true;
  if(!/[a-z0-9]/.test(n)) return false;                                  // solo signos: no es una búsqueda
  const dig = n.replace(/[.\s,-]/g,''), esNum = /^\d+$/.test(dig);
  if(esNum && dig.length >= 3 && (ced.includes(dig) || (IX.obsDe[ced]||[]).some(o=>String(o.numOrig||'').includes(dig)))) return true;
  if(!esNum && normTxt(tit(ced).nombre).replace(/\s+/g,' ').includes(n)) return true;
  return n.length >= 4 && (IX.obsDe[ced]||[]).some(o=>normTxt(o.id).includes(n.replace(/\s/g,'')));   // obligación: OB01344 u "ob013"
}
function filtrarCola(cola){
  const f = (FILTROS_COLA.find(x=>x[0]===(R.colaF||'prioridad')) || FILTROS_COLA[0])[2], q = (R.colaQ||'').trim();
  return q ? cola.filter(x=>coincideBusqueda(x.o.ced, q)) : cola.filter(f);   // con búsqueda: toda la cartera, sin filtro
}
function itemsCola(lista){
  if(!lista.length) return `<div class="vacio" style="padding:24px 10px">${svg('check',28)}<div><b>Nada pendiente aquí</b></div><div class="mini">Prueba con el filtro "Todos".</div></div>`;
  return lista.slice(0, 200).map((x,i)=>{ const t = tit(x.o.ced);
    return `<button class="cola-it ${R.sel===x.o.ced?'on':''} ${gestionadoHoy(x.o.ced)?'hecha':''}" style="--i:${i};--c:var(--${x.col==='gris'?'tenue':x.col})" onclick="selTitular('${jsq(x.o.ced)}')" data-ced="${esc(x.o.ced)}">
      <div class="n"><span>${esc(t.nombre)}</span><b>${money(x.saldo)}</b></div>
      <div class="r"><i></i>${esc(x.razon)}${x.n>1?` · ${x.n} obligaciones`:''}</div></button>`; }).join('');
}
function resultadosBusqueda(q){
  const f = alcance();
  if(q.length < 3) return unico([R.sel, ...(R.recientes||[])].filter(Boolean)).map(c=>({o:(IX.obsDe[c]||[])[0], saldo:saldoTitular(c), razon:'Consultado recientemente', col:'gris', n:(IX.obsDe[c]||[]).length})).filter(x=>x.o);
  const ceds = unico(S.obligaciones.filter(f).map(o=>o.ced)).filter(c=>coincideBusqueda(c, q)).slice(0, 60);
  if(GC_API && REAL.activo && q.length >= 3 && ceds.length < 5) realBuscar(q);   // en la base completa (dirección y quien no tiene cartera)
  return ceds.map(c=>({o:IX.obsDe[c][0], saldo:saldoTitular(c), razon:`${IX.obsDe[c].length} obligación(es) · ${tipoCartera(c)}`, col:'azul', n:IX.obsDe[c].length}));
}
function buscarCola(v){
  R.colaQ = v; const cola = colaConsola(), lista = cola ? filtrarCola(cola) : resultadosBusqueda(v.trim());
  for(const id of ['colaQ','colaQ2']){ const el = $('#'+id); if(el && el !== document.activeElement) el.value = v; }
  $('#colaL').innerHTML = itemsCola(lista);
  const h = $('#colaTit'); if(h) h.textContent = textoBusqueda(v, lista, !!cola);
  $$('.cola-f button').forEach(b=>b.classList.toggle('on', !v.trim() && b.dataset.k===(R.colaF||'prioridad')));
  abrirCola(true);   // los resultados salen en el panel; el campo de búsqueda conserva el cursor
}
/* Mi cartera como panel que se abre y se cierra sobre la ficha (opción B, decisión de Mario 2026-10-18): la ficha del
   cliente queda con todo el ancho. Se cierra al elegir un titular, con la X, con Escape o clic afuera. */
const textoBusqueda = (v, lista, enCartera) => { const q = v.trim(); if(!q) return '';
  if(!enCartera && q.length < 3) return 'Escribe al menos 3 caracteres (abajo, los consultados recientemente)';
  return !enCartera && lista.length >= 60 ? `Se muestran los primeros 60 resultados para "${q}": escribe más para afinar` : `${num(lista.length)} resultado(s) para "${q}"`; };
function abrirCola(abrir){
  R.colaAbierta = abrir; $('.cola')?.classList.toggle('on', abrir); $('.cola-velo')?.classList.toggle('on', abrir);
  if(!abrir) return;
  const b = $('.cola-barra'), sup = $('.superior')?.offsetHeight || 0;
  if(b){ const y = b.getBoundingClientRect().top + scrollY - sup - 8; if(Math.abs(scrollY - y) > 4) scrollTo({top:Math.max(0, y), behavior:'instant'}); }
  const c = $('.cola'); if(c) c.style.maxHeight = Math.max(260, innerHeight - (c.getBoundingClientRect().top) - 12) + 'px';
  requestAnimationFrame(()=>$('#colaL .cola-it.on')?.scrollIntoView({block:'nearest'}));
}
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && R.colaAbierta && !$('#modal.on')) abrirCola(false); }, true);
function selTitular(ced){
  if(bloqueoPorAlertas(ced)) return;
  const sc = $('#colaL')?.scrollTop || 0;
  R.sel = ced; R.tab = null; G = {ced}; detenerLlamada(); R.colaAbierta = false; R.colaQ = '';
  if(GC_API) realCargarTitular(ced);   // ficha completa desde la base (teléfonos, historial, pagos); repinta al llegar
  R.recientes = unico([ced, ...(R.recientes||[])]).slice(0, 8);
  R._post = () => { const l = $('#colaL'); if(l) l.scrollTop = sc; };
  render(); scrollTo({top:0, behavior:'instant'});
}

/* ---------------------------------------------------------------- INICIO DEL ASESOR (pedido de Mario 2026-10-21)
   Antes la consola abría de una vez un cliente. Ahora el asesor entra a "Mi cartera":
   - arriba, sus indicadores: cartera asignada, saldo, recaudo del mes (destacado), acuerdos y promesas del mes con
     cumplidos e incumplidos, promesas de hoy y clientes sin gestión. Cada uno se puede pulsar y filtra la tabla;
   - abajo, una tabla con toda su cartera, UNA FILA POR OBLIGACIÓN y cada dato en su columna (cliente, cédula,
     obligación, saldo, mora y franja, días sin gestión y su rango, última gestión, acuerdo, promesa, estado), para
     ordenar y filtrar por cualquiera de esas situaciones; al pulsar una fila se abre la ficha del cliente.
   Segunda versión (2026-10-21): Mario rechazó las tarjetas grandes; ahora son compactas, con ícono animado y título
   legible, y el recaudo se destaca por color y un halo animado, no por tamaño.
   Supuestos (por confirmar): acuerdos del mes = creados en el mes o con cuotas que vencen en el mes; promesas del mes =
   registradas en el mes por el asesor; todo sobre la cartera del asesor;
   días sin gestión = desde la última gestión de cualquier usuario sobre el cliente; alerta a los 30 días. */
const SIN_GESTION_ALERTA = 30, SIN_GESTION_AVISO = 15;
const SEMAFORO_GESTION = {verde:5, amarillo:SIN_GESTION_ALERTA};   // b03 · una sola escala para color, insignia y rango
const diasEntre = (a, b) => Math.round((aFecha(iso(b)) - aFecha(iso(a))) / DIA);
function carteraAsesor(){
  const mias = S.obligaciones.filter(o=>S.asig[o.id]?.asesor===SES.id), porTit = agrupar(mias, o=>o.ced);
  const hoy = iso(HOY), per = PER_ACTUAL, obs = [];
  const filas = Object.entries(porTit).map(([ced, os])=>{
    const t = tit(ced), ges = (IX.obsDe[ced]||os).flatMap(o=>gestionesDe(o.id)).sort((a,b)=>b.ts-a.ts), ug = ges[0];   // el cliente completo, aunque otra obligación la gestione otro asesor
    const activas = os.filter(o=>!obPagada(o) && o.estado!=='DEVUELTA'), esp = os.find(o=>o.esp);
    const proms = promesasDe(ced).filter(p=>os.some(o=>o.id===p.ob)), acs = os.flatMap(o=>acuerdosDe(o.id));
    const pagosMes = os.flatMap(o=>IX.pagDe[o.id]||[]).filter(p=>p.fecha.startsWith(per) && p.estado!=='EN_TRANSITO' && p.estado!=='RECHAZADO' && p.asesor===SES.id);   // auditoría 13/12: igual que el recaudo del mes
    const sinGes = ug ? diasEntre(ug.ts, HOY) : null;
    const rango = sinGes===null ? 'Nunca gestionado' : sinGes <= SEMAFORO_GESTION.verde ? `Al día (0 a ${SEMAFORO_GESTION.verde} días)` : sinGes <= SEMAFORO_GESTION.amarillo ? `${SEMAFORO_GESTION.verde+1} a ${SEMAFORO_GESTION.amarillo} días` : `Más de ${SEMAFORO_GESTION.amarillo} días`;   // auditoría 13/12: misma escala que el color
    /* una fila por obligación, cada dato en su columna */
    os.forEach(o=>{
      const a = acuerdosDe(o.id).slice().sort((x,y)=>x.ts-y.ts).pop(), pr = proms.filter(p=>p.ob===o.id).sort((x,y)=>x.g.ts-y.g.ts).pop();
      const pagada = obPagada(o), mora = pagada || o.estado==='DEVUELTA' ? 0 : diasMora(o);
      obs.push({ced, nombre:t.nombre, genero:t.genero || '', ob:o.id, numOrig:o.numOrig, producto:o.producto, banco:o.banco, saldo:o.saldo, mora,
        franja: pagada ? 'Pagada' : o.estado==='DEVUELTA' ? 'Devuelta' : !o.fMora ? 'Sin fecha de mora' : franjaDiasCliente(mora), sinGes, rango, alerta: !o.esp && !pagada && o.estado!=='DEVUELTA',
        ultima: ug ? (TIP[ug.tip]?.n || ug.tip) : 'Nunca gestionado', fUlt: ug ? ug.ts : 0,
        acuerdo: !a ? 'No tiene' : a.estado==='VIGENTE' ? (avanceAcuerdo(a).alDia ? 'Al día' : 'Con cuota vencida') : a.estado==='CUMPLIDO' ? 'Pagado completo' : a.estado==='INCUMPLIDO' ? 'Incumplido' : a.estado==='REEMPLAZADO' ? 'Renegociado' : a.estado,
        acuerdoTxt: a && a.estado==='VIGENTE' ? `${avanceAcuerdo(a).texto} cuotas` : a ? `${a.cuotas.length} ${a.cuotas.length===1 ? 'cuota' : 'cuotas'}` : '',
        promesa: !pr ? 'No tiene' : pr.estado==='vigente' ? (pr.fecha===hoy ? 'Paga hoy' : 'Por pagar') : pr.estado==='incumplida' ? 'No pagó' : pr.estado==='parcial' ? 'Pagó una parte' : pr.estado==='porconfirmar' ? 'Pendiente de confirmación' : 'Pagó',
        promesaF: pr ? pr.fecha : '',
        estado: o.esp ? (ESPECIALES[o.esp]?.nombre || o.esp) + ' · no se llama' : pagada ? 'Pagada' : o.estado==='DEVUELTA' ? 'Devuelta' : 'En gestión'});
    });
    return {ced, nombre:t.nombre, n:os.length, saldo:sum(os, o=>o.saldo), sinGes, esp:!!esp, activa:activas.length > 0, proms, acs, recMes:sum(pagosMes, p=>p.valor)};
  });
  /* b01 (Mario 13/12): orden de trabajo = primero lo nunca gestionado, luego de más a menos días sin gestión; lo que no se
     llama (especiales, pagadas, devueltas) al final. Lo que se gestiona baja solo y la lista se va "vaciando". */
  const llave = x => !x.alerta ? -2 : x.sinGes===null ? 1e9 : x.sinGes;
  obs.sort((a,b)=>llave(b)-llave(a) || b.saldo-a.saldo);
  /* indicadores: acuerdos que se trabajan en el mes (creados en el mes o con cuotas que vencen en el mes) y promesas
     registradas en el mes, sobre la cartera del asesor */
  const acsMes = filas.flatMap(f=>f.acs.filter(a=>cuentaComoLogrado(a) && iso(a.ts).startsWith(per) && a.u===SES.id).map(a=>({a, ced:f.ced})));   // auditoría 13/12 (2.3): los que el asesor logró en el mes, igual que Mi dashboard
  const promsMes = filas.flatMap(f=>f.proms.filter(p=>p.g.u===SES.id && iso(p.g.ts).startsWith(per)).map(p=>({p, ced:f.ced})));
  return {filas, obs, acsMes, promsMes, rec:recaudoPeriodo(per, p=>p.asesor===SES.id), meta:metaAsesor(SES.id).recaudo};
}
/* filtros que aplican los indicadores sobre la tabla: [clave, nombre, cédulas] */
function filtrosCartera(d){
  const ceds = l => new Set(l.map(x=>x.ced)), hoy = iso(HOY);
  return {
    pagoMes:['Con pagos este mes', new Set(d.filas.filter(f=>f.recMes > 0).map(f=>f.ced))],
    acTodos:['Acuerdos del mes', ceds(d.acsMes)],
    acCumplido:['Acuerdos cumplidos', ceds(d.acsMes.filter(x=>x.a.estado==='CUMPLIDO'))],
    acIncumplido:['Acuerdos incumplidos', ceds(d.acsMes.filter(x=>x.a.estado==='INCUMPLIDO'))],
    acVigente:['Acuerdos vigentes', ceds(d.acsMes.filter(x=>x.a.estado==='VIGENTE'))],
    proTodas:['Promesas del mes', ceds(d.promsMes)],
    proCumplida:['Promesas cumplidas', ceds(d.promsMes.filter(x=>x.p.estado==='cumplida' || x.p.estado==='parcial'))],
    proIncumplida:['Promesas incumplidas', ceds(d.promsMes.filter(x=>x.p.estado==='incumplida'))],
    proVigente:['Promesas por vencer', ceds(d.promsMes.filter(x=>x.p.estado==='vigente'))],
    proConfirmar:['Promesas pendientes de confirmación', ceds(d.promsMes.filter(x=>x.p.estado==='porconfirmar'))],
    proHoyTodas:['Promesas de hoy (para hoy o hechas hoy)', new Set(d.filas.filter(f=>f.proms.some(p=>(p.fecha===hoy && p.estado==='vigente') || (p.g.u===SES.id && iso(p.g.ts)===hoy))).map(f=>f.ced))],
    proHoy:['Promesas para hoy', new Set(d.filas.filter(f=>f.proms.some(p=>p.fecha===hoy && p.estado==='vigente')).map(f=>f.ced))],
    proHechaHoy:['Promesas hechas hoy', new Set(d.filas.filter(f=>f.proms.some(p=>p.g.u===SES.id && iso(p.g.ts)===hoy)).map(f=>f.ced))],
    sinGestion:[`Sin gestión hace más de ${SIN_GESTION_ALERTA} días`, new Set(d.obs.filter(x=>semaforoGestion(x)==='roja').map(x=>x.ced))],   // auditoría 13/12 (2.4): las mismas filas rojas
  };
}
function filtrarCartera(k){ R.cartF = R.cartF===k ? null : k; render(); requestAnimationFrame(()=>$('#cartTabla')?.scrollIntoView({behavior:'smooth', block:'start'})); }
function buscarCartera(v){ R.cartQ = v; const el = $('#cartTablaCuerpo'); if(el) el.innerHTML = tablaCartera(); }
/* carita del cliente según el género que trae la base (mujer u hombre; sin dato, neutra) */
const CARA = {
  Femenino:`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7.5 26V15.5C7.5 9.8 11.2 6 16 6s8.5 3.8 8.5 9.5V26z" fill="var(--c)" opacity=".9"/><circle cx="16" cy="15" r="5.6" fill="#F3D2BD"/><path d="M10.4 14.2c1.6-.2 4.6-1.4 6.2-4 .9 2.2 2.7 3.6 5 4" fill="none" stroke="var(--c)" stroke-width="2.2" stroke-linecap="round"/><path d="M8 30c.8-4.6 4-7 8-7s7.2 2.4 8 7" fill="var(--c)"/></svg>`,
  Masculino:`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="14.5" r="5.8" fill="#EBC6AE"/><path d="M10 13.6c0-4.4 2.6-6.8 6-6.8s6 2.4 6 6.8c-1.6-1.2-3.4-2.6-4.4-4-1.6 2.2-4.4 3.6-7.6 4z" fill="var(--c)"/><path d="M7.5 30c.8-4.8 4.2-7.4 8.5-7.4s7.7 2.6 8.5 7.4" fill="var(--c)"/></svg>`,
  '':`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="13.5" r="5.8" fill="var(--c)" opacity=".75"/><path d="M7.5 30c.8-4.8 4.2-7.4 8.5-7.4s7.7 2.6 8.5 7.4" fill="var(--c)"/></svg>`};
const caraDe = g => `<span class="cara cara-${g==='Femenino' ? 'f' : g==='Masculino' ? 'm' : 'n'}">${CARA[g] || CARA['']}</span>`;
const colorFranja = x => x.franja==='Pagada' ? 'menta' : x.franja==='Devuelta' ? 'gris' : x.mora > 1440 ? 'fucsia' : x.mora > 720 ? 'azul' : 'gris';
/* b03 (Mario 13/12, propuesta por validar): color de la fila según los días sin gestión. Verde 0 a 5, amarillo 6 a 30,
   rojo suave más de 30 o nunca. Lo que no se llama (especial, pagada, devuelta) va sin color. */
const semaforoGestion = x => !x.alerta ? 'neutra' : x.sinGes===null || x.sinGes > SEMAFORO_GESTION.amarillo ? 'roja' : x.sinGes > SEMAFORO_GESTION.verde ? 'amarilla' : 'verde';
const COLOR_ACUERDO = {'Pagado completo':'menta', 'Al día':'azul', 'Con cuota vencida':'fucsia', 'Incumplido':'fucsia', 'Renegociado':'gris'};
const COLOR_PROMESA = {'Pagó':'menta', 'Pagó una parte':'azul', 'Paga hoy':'marca', 'Por pagar':'azul', 'No pagó':'fucsia', 'Pendiente de confirmación':'marca'};
function tablaCartera(){
  const d = R._cart; if(!d) return '';
  const f = R.cartF && filtrosCartera(d)[R.cartF], q = (R.cartQ||'').trim();
  const filas = d.obs.filter(x=>(!f || f[1].has(x.ced)) && (!q || coincideBusqueda(x.ced, q)));
  const bdg = (txt, c) => c ? `<span class="bdg bdg-${c}">${esc(txt)}</span>` : `<span class="mini">${esc(txt)}</span>`;
  const colSinGes = x => ({roja:'fucsia', amarilla:'amarillo', verde:'menta', neutra:'gris'})[semaforoGestion(x)];
  const vac = v => v === '' || v === null || v === undefined ? '<span class="vacio-g">—</span>' : esc(v);   // vacío = guion
  return tablaX('carteraAse', [
    {k:'nombre', t:'Cliente', html:x=>`<span class="cli">${caraDe(x.genero)}<span>${esc(x.nombre)}</span></span>`},
    {k:'ced', t:'Cédula'},
    {k:'ob', t:'Obligación'},
    {k:'producto', t:'Producto', html:x=>vac(x.producto)},
    {k:'saldo', t:'Saldo capital', num:1, tipo:'money', html:x=>x.saldo > 0 ? money(x.saldo) : '<span class="vacio-g">$ 0</span>'},
    {k:'mora', t:'Días de mora', num:1, tipo:'num', html:x=>x.mora > 0 ? num(x.mora) : '<span class="vacio-g">—</span>'},
    {k:'franja', t:'Franja de mora', html:x=>`<span class="bdg bdg-${colorFranja(x)}">${esc(x.franja)}</span>`},
    {k:'sinGes', t:'Días sin gestión', num:1, tipo:'num', txt:x=>x.sinGes===null ? 'Nunca' : String(x.sinGes), val:x=>x.sinGes===null ? 99999 : x.sinGes,
      html:x=>`<span class="bdg bdg-${colSinGes(x)}">${x.sinGes===null ? 'Nunca' : num(x.sinGes)}</span>`, xl:x=>x.sinGes===null ? 'Nunca' : x.sinGes},
    {k:'rango', t:'Rango sin gestión'},
    {k:'ultima', t:'Última gestión', html:x=>x.fUlt ? esc(x.ultima) : '<span class="vacio-g">—</span>'},
    {k:'fUlt', t:'Fecha última gestión', tipo:'fecha', txt:x=>x.fUlt ? fecha(x.fUlt) : '', val:x=>x.fUlt || 0, xl:x=>x.fUlt ? iso(x.fUlt) : '', html:x=>x.fUlt ? fecha(x.fUlt) : '<span class="vacio-g">—</span>'},
    {k:'acuerdo', t:'Acuerdo (plan de cuotas)', html:x=>x.acuerdo==='No tiene' ? ayuda('<span class="vacio-g">No tiene</span>', 'acuerdo:No tiene') : ayuda(bdg(x.acuerdo, COLOR_ACUERDO[x.acuerdo]), 'acuerdo:'+x.acuerdo) + (x.acuerdoTxt ? ` <span class="sub-g">${esc(x.acuerdoTxt)}</span>` : '')},
    {k:'promesa', t:'Promesa (fecha de pago)', html:x=>x.promesa==='No tiene' ? ayuda('<span class="vacio-g">No tiene</span>', 'promesa:No tiene') : ayuda(bdg(x.promesa, COLOR_PROMESA[x.promesa]), 'promesa:'+x.promesa) + (x.promesaF ? ` <span class="sub-g">${fechaCorta(x.promesaF)}</span>` : '')},
    {k:'estado', t:'Estado', html:x=>`<span class="bdg bdg-${x.estado==='En gestión' ? 'azul' : x.estado==='Pagada' ? 'menta' : 'gris'}">${esc(x.estado)}</span>`},
  ], filas, {click:x=>`selTitular('${jsq(x.ced)}')`, alto:640, titulo:'Mi cartera', archivo:'mi_cartera', max:1000, barraExt:1, claseFila:x=>'fila-'+semaforoGestion(x)});
}
function inicioAsesor(){
  const d = carteraAsesor(); R._cart = d;
  const F = filtrosCartera(d), saldo = sum(d.filas, f=>f.saldo);
  const acs = d.acsMes, cum = acs.filter(x=>x.a.estado==='CUMPLIDO').length, inc = acs.filter(x=>x.a.estado==='INCUMPLIDO').length, vig = acs.filter(x=>x.a.estado==='VIGENTE').length;
  const ps = d.promsMes, pc = ps.filter(x=>['cumplida','parcial'].includes(x.p.estado)).length, pi = ps.filter(x=>x.p.estado==='incumplida').length, pv = ps.filter(x=>x.p.estado==='vigente').length, pcf = ps.filter(x=>x.p.estado==='porconfirmar').length;
  const on = k => (R.cartF ?? null)===k ? ' on' : '';   // sin filtro (undefined o null) = Cartera asignada
  const chip = (k, n, et, c) => `<button class="t-chip${on(k)}" style="--c:var(--${c})" onclick="event.stopPropagation();filtrarCartera('${jsq(k)}')"><b>${num(n)}</b> ${et}</button>`;
  /* tarjeta compacta: ícono animado + título legible + cifra + detalle */
  const tile = (i, o) => `<div class="tile ${o.clase||''}${o.k!==undefined ? on(o.k) : ''}" style="--i:${i};--c:var(--${o.c})" ${o.click ? `role="button" tabindex="0" onclick="${o.click}"` : ''} ${o.title ? `title="${o.title}"` : ''}>
      <span class="t-ic t-${o.anim}">${svg(o.ic, 19)}</span>
      <div class="t-cuerpo"><div class="t-tit">${o.tit}</div><div class="t-v">${o.v}</div>${o.s ? `<div class="t-s">${o.s}</div>` : ''}${o.chips ? `<div class="t-chips">${o.chips}</div>` : ''}</div></div>`;
  head('Mi cartera', 'Tus indicadores del mes y toda tu asignación. Pulsa un indicador para filtrar la tabla y una fila para gestionar al cliente');
  setTimeout(revisarAlertas, 400);
  return `${avisoComprobantes()}${avisoAlertas()}
  <div class="tiles">
    ${tile(0, {clase:'tile-destacado', k:'pagoMes', c:'marca', ic:'recaudo', anim:'moneda', tit:'Recaudo del mes', v:cuenta(d.rec), click:"filtrarCartera('pagoMes')", title:'Ver los clientes que pagaron este mes',
      s:`${d.meta ? pct(d.rec/d.meta*100,0)+' de tu meta' : 'Sin meta'} · ${num(F.pagoMes[1].size)} clientes con pago`})}
    ${tile(1, {k:null, c:'azul', ic:'cartera', anim:'flota', tit:'Cartera asignada', v:cuenta(saldo), s:`${num(d.filas.length)} clientes · ${num(d.obs.length)} obligaciones · saldo de capital`, title:'Ver toda la cartera, de mayor a menor saldo', click:"R.cartF=null;R.cartQ='';TX.carteraAse=Object.assign(TX.carteraAse||{filtros:{}},{orden:{k:'saldo',dir:-1}});render()"})}
    ${tile(3, {clase:'tile-alerta', k:'sinGestion', c:'fucsia', ic:'alerta', anim:'balanceo', tit:'Sin gestión', v:`${cuenta(F.sinGestion[1].size,'num')} <small>clientes</small>`, s:`Más de ${SIN_GESTION_ALERTA} días o nunca gestionados`, click:"filtrarCartera('sinGestion')"})}
    ${tile(4, {k:'proHoyTodas', c:'marca', ic:'reloj', anim:'gira', tit:'Promesas de hoy', v:`${cuenta(F.proHoyTodas[1].size,'num')}`, click:"filtrarCartera('proHoyTodas')", chips:chip('proHoy', F.proHoy[1].size, 'para hoy', 'marca') + chip('proHechaHoy', F.proHechaHoy[1].size, 'hechas hoy', 'menta')})}
    ${tile(5, {k:'acTodos', c:'menta', ic:'acuerdo', anim:'flota', tit:'Acuerdos de pago del mes', v:`${cuenta(acs.length,'num')} <small>${money(sum(acs, x=>valorLogrado(x.a)))}</small>`, click:"filtrarCartera('acTodos')",
      chips:chip('acCumplido', cum, 'cumplidos', 'menta') + chip('acIncumplido', inc, 'incumplidos', 'fucsia') + chip('acVigente', vig, 'vigentes', 'azul')})}
    ${tile(6, {k:'proTodas', c:'azul', ic:'calendario', anim:'late', tit:'Promesas de pago del mes', v:`${cuenta(ps.length,'num')} <small>${money(sum(ps, x=>x.p.prometido))}</small>`, click:"filtrarCartera('proTodas')",
      chips:chip('proCumplida', pc, 'cumplidas', 'menta') + chip('proIncumplida', pi, 'incumplidas', 'fucsia') + chip('proVigente', pv, 'por vencer', 'azul') + (pcf ? chip('proConfirmar', pcf, 'por confirmar', 'marca') : '')})}
  </div>
  <div class="card" id="cartTabla"><div class="cart-h">
    <h2>Toda mi cartera</h2>
    <div class="buscador busca-pro"><span>${svg('buscar')}</span><input class="inp" placeholder="Buscar por nombre, cédula u obligación" value="${esc(R.cartQ||'')}" oninput="buscarCartera(this.value)"></div>
    <div class="cart-barra" id="txb-carteraAse"></div></div>
    ${R.cartF ? `<div class="cart-filtro">Filtrado: <b>${esc(F[R.cartF]?.[0]||'')}</b> (${num(F[R.cartF]?.[1].size||0)} ${F[R.cartF]?.[1].size===1 ? 'cliente' : 'clientes'}) · <button class="btn-link" onclick="R.cartF=null;render()">quitar filtro</button></div>` : ''}
    <div class="semaforo-ley"><span class="sl sl-roja">Nunca o más de ${SEMAFORO_GESTION.amarillo} días sin gestión</span><span class="sl sl-amarilla">${SEMAFORO_GESTION.verde+1} a ${SEMAFORO_GESTION.amarillo} días</span><span class="sl sl-verde">0 a ${SEMAFORO_GESTION.verde} días</span></div>
    <div class="card-b flush" id="cartTablaCuerpo">${tablaCartera()}</div></div>`;
}

document.addEventListener('keydown', e=>{ const el = e.target; if((e.key==='Enter' || e.key===' ') && el?.matches?.('[role="button"][tabindex]')){ e.preventDefault(); el.click(); } });

/* ---------------------------------------------------------------- pantalla */
VISTAS.gestion = function(){
  const cola = colaConsola(), q = (R.colaQ||'').toLowerCase().trim();
  const lista = cola ? filtrarCola(cola) : resultadosBusqueda(q);
  if(!R.sel && SES.rol==='asesor'){ const venc = cfg().alertas.bloqueo ? alertasDelDia(SES.id) : []; if(venc.length) R.sel = venc[0].ced; else return inicioAsesor(); }
  if(!R.sel && lista.length) R.sel = lista[0].o.ced;
  if(G.ced !== R.sel) G = {ced:R.sel};
  if(R.sel) R.recientes = unico([R.sel, ...(R.recientes||[])]).slice(0, 8);
  const titulo = SES.rol==='asesor' ? 'Gestión de cobro' : SES.rol==='coordinador' ? 'Gestión de cobro · '+esc(casa(SES.casa).nombre) : 'Consultar titular';
  head(titulo, cola ? 'Elige a quién llamar en tu cartera y registra la gestión con "Ingresar gestión"' : 'Busca por cédula, nombre u obligación', '', R.sel && IX.obsDe[R.sel]?.length ? chipAsesor(IX.obsDe[R.sel]) : '');
  if(SES.rol==='asesor') setTimeout(revisarAlertas, 400);
  return `${cola ? jornada(cola) : ''}${SES.rol==='asesor' ? avisoAlertas() : ''}
  ${(()=>{ const nomC = cola ? (SES.rol==='asesor' ? 'Mi cartera' : 'Cartera de la casa') : 'Titulares', abierta = !!R.colaAbierta;
    const resumen = cola ? FILTROS_COLA.slice(0,3).map(([k,t,f])=>`${t.toLowerCase()} ${cola.filter(f).length}`).join(' · ') : 'consultados recientemente';
    return `<div class="cola-barra">
      ${SES.rol==='asesor' ? `<button class="btn cola-volver" onclick="R.sel=null;G={};detenerLlamada();render();scrollTo({top:0,behavior:'instant'})">${svg('atras')} Mi cartera</button>` : ''}
      <button class="btn btn-sec cola-btn" onclick="abrirCola(!R.colaAbierta)" aria-expanded="${abierta}">${svg('menu')} <b>${nomC}</b>${cola ? `<em>${num(cola.length)}</em>` : ''}<span class="mini">${resumen}</span></button>
      <div class="buscador busca-pro"><span>${svg('buscar')}</span><input class="inp" id="colaQ" placeholder="${cola ? 'Buscar en '+nomC.toLowerCase()+' por nombre, cédula u obligación' : 'Cédula, nombre u obligación'}" value="${esc(R.colaQ||'')}" oninput="buscarCola(this.value)" onfocus="if(this.value.trim()) abrirCola(true)"></div>
    </div>
  <div class="consola">
    <div class="cola-velo ${abierta?'on':''}" onclick="abrirCola(false)"></div>
    <aside class="cola ${abierta?'on':''}" aria-label="${nomC}">
      <div class="cola-h"><h3>${nomC} <span>${cola ? num(cola.length)+' titulares' : ''}</span><button class="btn-ic" onclick="abrirCola(false)" aria-label="Cerrar">${svg('x')}</button></h3>
        ${cola ? `<div class="cola-f">${FILTROS_COLA.map(([k,t,f])=>`<button data-k="${k}" class="${(R.colaF||'prioridad')===k && !(R.colaQ||'').trim()?'on':''}" onclick="R.colaF='${jsq(k)}';R.colaQ='';R.colaAbierta=true;render()">${t}<em>${cola.filter(f).length}</em></button>`).join('')}</div>` : ''}
        <div class="buscador cola-busca"><span>${svg('buscar')}</span><input class="inp" id="colaQ2" placeholder="Nombre, cédula u obligación" value="${esc(R.colaQ||'')}" oninput="buscarCola(this.value)" aria-label="Buscar en ${nomC.toLowerCase()}"></div>
        <div class="mini" id="colaTit">${esc(textoBusqueda(R.colaQ||'', lista, !!cola))}</div></div>
      <div class="cola-l" id="colaL">${itemsCola(lista)}</div>
    </aside>`; })()}
    <section style="min-width:0">${R.sel ? fichaCentro(R.sel) : card('Sin titular', '', vacio('Elige un titular de la lista', cola ? '' : 'Escribe al menos 3 caracteres para buscar.'))}</section>
  </div>`;
};
VISTAS.cliente = () => { R.vista = 'gestion'; return VISTAS.gestion(); };
VISTAS.bandeja = () => { R.vista = 'gestion'; return VISTAS.gestion(); };

function jornada(cola){
  const hoy = iso(HOY), ases = SES.rol==='asesor' ? [SES.id] : S.usuarios.filter(u=>u.rol==='asesor' && u.casa===SES.casa).map(u=>u.id);   // histórico: todos
  const gs = S.gestiones.filter(g=>ases.includes(g.u) && iso(g.ts)===hoy), dir = gs.filter(esContactoDirecto).length;
  /* metas configurables por asesor (fase 2): la jornada suma las de los asesores que muestra */
  const metaIds = SES.rol==='asesor' ? [SES.id] : asesoresDe(SES.casa).map(u=>u.id);   // metas: solo activos
  const acs = S.acuerdos.filter(a=>ases.includes(a.u) && iso(a.ts)===hoy && cuentaComoLogrado(a)), metaDia = Math.max(1, sum(metaIds, u=>metaAsesor(u).gestDia));
  const rec = recaudoPeriodo(PER_ACTUAL, p=>ases.includes(p.asesor)), metaMes = sum(metaIds, u=>metaAsesor(u).recaudo);
  const pend = cola.filter(x=>x.prio>=70 && !gestionadoHoyCasa(x.o.ced)).length;
  const proms = gs.filter(g=>g.tip==='PRO');                  // promesas de pago obtenidas hoy (fase de correcciones)
  const q = SES.rol==='asesor' ? SES.id : 'casa:'+SES.casa, clic = (t, r) => `role="button" tabindex="0" title="Ver el detalle" onclick="verIndicador('${jsq(t)}','${jsq(q)}','${jsq(r)}')"`;
  return `<div class="jornada">
    <div class="jor" style="--i:0" ${clic('gestiones','hoy')}>${svg('telefono')}<div><b>${num(gs.length)}</b> <span>de ${num(metaDia)} gestiones hoy</span>${barra(gs.length/metaDia*100,'var(--menta)',.3)}</div></div>
    <div class="jor" style="--i:1;--c:var(--azul)" ${clic('directos','hoy')}>${svg('persona')}<div><b>${num(dir)}</b> <span>contactos directos${gs.length ? ' · '+pct(dir/gs.length*100,0) : ''}</span></div></div>
    <div class="jor" style="--i:2" ${clic('acuerdos','hoy')}>${svg('acuerdo')}<div><b>${num(acs.length)}</b> <span>acuerdos hoy · ${money(sum(acs,valorLogrado))}</span></div></div>
    <div class="jor" style="--i:3" ${clic('recaudo','mes')}>${svg('recaudo')}<div><b>${money(rec)}</b> <span>recaudo del mes · ${metaMes ? pct(rec/metaMes*100,0)+' de la meta' : 'sin meta de recaudo'}</span></div></div>
    <div class="jor" style="--i:4;--c:var(--azul)" ${clic('promesas','hoy')}>${svg('calendario')}<div><b>${num(proms.length)}</b> <span>${proms.length===1?'promesa':'promesas'} hoy${sum(proms,g=>g.valor||0) ? ' · '+money(sum(proms,g=>g.valor||0)) : ''}</span></div></div>
    <div class="jor" style="--i:5;--c:var(--fucsia)" ${clic('pendientes','hoy')}>${svg('alerta')}<div><b>${num(pend)}</b> <span>prioridades sin gestionar hoy</span></div></div>
  </div>`;
}

/* ---------------------------------------------------------------- la ficha del cliente, en bloques */
const puedeGestionar = () => ['asesor','coordinador','direccion'].includes(SES.rol);
function fichaCentro(ced){
  const t = tit(ced), obs = IX.obsDe[ced] || [], f = alcance();
  if(!t || !obs.some(f)) return card('Sin acceso', '', vacio('Este titular no hace parte de tu cartera'));
  const saldo = sum(obs,o=>o.saldo), promInc = promesasIncumplidas(ced), promo = obs.map(o=>promoVigente(o.id)).find(Boolean);
  const esp = obs.find(o=>o.esp), a = S.asig[obs[0].id], acsV = obs.map(o=>acuerdoVigente(o.id)).filter(Boolean), tab = R.tab || 'historial';
  const ug = obs.flatMap(o=>gestionesDe(o.id)).sort((x,y)=>y.ts-x.ts)[0];
  const gestionable = obs.some(o=>!o.esp && o.estado!=='DEVUELTA' && o.estado!=='PAGADA');
  const tabs = [['historial',`Histórico de gestiones (${obs.flatMap(o=>gestionesDe(o.id)).length})`],['acuerdos',`Acuerdos (${obs.flatMap(o=>acuerdosDe(o.id)).length})`],['pagos',`Pagos (${obs.flatMap(o=>IX.pagDe[o.id]||[]).length})`],['contacto','Terceros'],['docs',`Documentos (${adjuntosDe(m=>m.ced===ced).length + S.pys.filter(p=>p.ced===ced).length})`],['pys',`Paz y salvo (${S.pys.filter(p=>p.ced===ced).length})`]];
  const cuerpo = tab==='acuerdos' ? panelAcuerdos(obs) : tab==='pagos' ? panelPagos(ced, obs) : tab==='contacto' ? panelContacto(t) : tab==='docs' ? panelDocumentos(ced, obs) : tab==='pys' ? panelPys(ced) : panelHistorial(obs);
  const bloque = (et, val, sub='') => `<div class="fb"><span class="fb-l">${et}</span><span class="fb-v">${val}</span>${sub?`<span class="fb-s">${sub}</span>`:''}</div>`;
  const verCapital = SES.rol !== 'asesor';   // a07: el asesor nunca ve el capital comprado (Mario 2026-12-12)
  const pagado = sum(obs,o=>o.pagadoAntes) + sum(obs.flatMap(o=>IX.pagDe[o.id]||[]), p=>p.valor);
  /* a06 (Mario 2026-12-12): dos bloques. Izquierda, fijo: el cliente (identificación, saldo, contacto, cuentas de pago)
     y "Ingresar gestión" al final, para que el asesor lea los datos antes de gestionar. Derecha: las obligaciones y el
     historial. Sin datos repetidos y sin botón "Llamar" (no hay marcador conectado, a09). */
  return `${detallePromo(obs)}${avisoReconsideradas(obs)}
  <div class="ficha2">
    <aside class="card fcli2"><div class="card-b">
      <div class="fcli2-top"><div class="ficha-av">${iniciales(t.nombre)}</div><div style="min-width:0"><h2 title="${esc(t.nombre)}">${esc(t.nombre)}</h2>
        <div class="mini">${esc(t.tipoDoc||'CC')} ${ced}${edadDe(t)!=null ? ' · '+edadDe(t)+' años' : ''}</div>${t.ciudad||t.depto ? `<div class="mini fcli2-ciudad">${svg('casa',12)} ${esc([t.ciudad, t.depto].filter(Boolean).join(' · '))}</div>` : ''}</div></div>
      <div class="fila fcli2-bdg">
        ${esp?`<span class="bdg bdg-azul">${svg('candado',11)} ${ESPECIALES[esp.esp].nombre} · no se llama</span>`:''}
        ${promo?`<span class="bdg bdg-menta vivo">SMS promo: paga ${money(promo.valor)} hasta el ${fechaCorta(promo.campana.hasta)}</span>`:''}
        ${acsV.length?`<span class="bdg bdg-menta">Acuerdo vigente</span>`:''}
        ${promInc?`<span class="bdg bdg-fucsia">${promInc} promesa(s) incumplida(s)</span>`:''}
        ${ug?`<span class="bdg bdg-gris">Última gestión: ${esc(TIP[ug.tip]?.n||'')} · ${fechaCorta(ug.ts)}</span>`:''}
      </div>
      <div class="fcli2-saldo"><span class="ante">Saldo total</span><b class="fsaldo-v">${cuenta(saldo)}</b>
        <div class="fcli2-mini"><span>Mora máxima <b class="dato">${num(Math.max(...obs.map(diasMora)))} días</b></span><span>Pagado <b class="dato pos">${money(pagado)}</b></span>${verCapital ? `<span>Capital comprado <b class="dato">${money(sum(obs,o=>o.capital))}</b></span>` : ''}</div>
        ${(()=>{ const pm = puedeGestionar() && SES.rol!=='direccion' ? pagoMinimoAtrib(obs, SES.rol) : null; return pm && pm.n ? `<div class="pago-min" title="Pago total más bajo que puedes aceptar sin pedir aprobación: descuento hasta tu atribución, sin pasar el máximo de la política${pm.promo ? '; incluye el valor del SMS promo vigente' : ''}">
          <span>Pago mínimo con tu atribución</span><b class="dato">${money(pm.total)}</b><small>pago total · hasta ${pct(pm.desc,0)} de descuento${pm.total !== pm.sol ? ` · solución ${money(pm.sol)}` : ''}</small></div>` : ''; })()}</div>
      <div class="fbloques fcli2-datos fcli2-uno">
        ${bloque('Tipo de cartera', tipoCartera(ced), `${obs.length} ${obs.length===1?'obligación':'obligaciones'}<br>${unico(obs.map(o=>o.banco)).length} ${unico(obs.map(o=>o.banco)).length===1?'banco':'bancos'}`)}
      </div>
      <div class="fcli2-sec"><span class="fcli2-tit">Contacto</span>${puedeGestionar() ? `<button class="btn-link" onclick="abrirConfirmarDatos('${jsq(ced)}')">${svg('check',12)} Confirmar datos</button>` : ''}</div>
      ${tarjetasContacto(t)}
      ${perfilEnFicha(t)}
      <button class="btn btn-sec btn-sm fcli2-cuentas" onclick="verCuentasPago('${jsq(ced)}')">${svg('recaudo')} Cuentas de pago</button>
      ${puedeGestionar() ? `<button class="btn btn-grande fcli2-gest" ${gestionable?'':'disabled'} onclick="abrirGestion()">${svg('mas')} Ingresar gestión</button>` : ''}
    </div></aside>

    <div class="ficha2-der">
  <div class="card"><div class="card-h"><div><h2>Obligaciones</h2><p>${obs.length > 1 ? `${obs.length} obligaciones: ` : '1 obligación, '}${resumenObligaciones(obs).map(x=>`<b class="${x.k==='acuerdo_al_dia'||x.k==='pagada'?'pos':x.k==='mora'||x.k==='acuerdo_caido'?'neg':''}">${obs.length > 1 ? x.n+' ' : ''}${x.t}</b>`).join(' · ')}</p></div></div><div class="card-b flush"><div class="tbl-wrap"><table class="t t-obl"><thead><tr><th>Obligación</th><th>Banco y producto</th>${verCapital ? '<th class="num">Capital comprado</th>' : ''}<th class="num">Cuota</th><th class="num">Saldo</th><th class="num">Días de mora</th><th>Estado</th></tr></thead><tbody>
    ${obs.map((o,i)=>{ const ac = acuerdoVigente(o.id), av = ac && avanceAcuerdo(ac), pc = ac && proximaCuota(ac);
      const aDoc = ac || acuerdosDe(o.id).slice().sort((x,y)=>y.ts-x.ts)[0];   // el documento del acuerdo vigente o del último
      return `<tr class="anim ${R.obDet===o.id?'ob-sel':''}" style="--i:${i}"><td><b>${o.id}</b><div class="mini">Nro. ${esc(o.numOrig ?? '—')}</div><button class="btn-link" onclick="abrirDetalleOb('${jsq(o.id)}')">Ver detalle</button></td><td>${esc(o.banco)}<div class="mini">${esc(o.producto)}</div></td>${verCapital ? `<td class="num">${money(o.capital)}</td>` : ''}
      <td class="num">${pc ? `<b>${money(pc.valor)}</b><div class="mini">acuerdo · ${av.texto}</div><div class="mini">orig. ${money(cuotaOriginal(o))}</div>` : ac ? `<b class="pos">Pagado</b><div class="mini">acuerdo · ${av.texto}</div><div class="mini">orig. ${money(cuotaOriginal(o))}</div>` : `${money(cuotaOriginal(o))}<div class="mini">original</div>`}</td>
      <td class="num"><b>${money(o.saldo)}</b></td><td class="num">${num(diasMora(o))}</td>
      <td>${pagareDe(o).codeudor ? `<div class="mini jud-m">${svg('persona',11)} Con codeudor</div>` : ''}${procesoJud(o) ? `<div class="mini jud-m">${svg('balanza',11)} ${esc(procesoJud(o).terminado ? 'Proceso terminado' : 'Proceso judicial')}</div>` : ''}${o.esp?`<span class="bdg bdg-azul">${ESPECIALES[o.esp].nombre}</span>`:ac?`<span class="bdg ${colEstadoAcuerdo(ac)}">${av.alDia ? 'Acuerdo al día' : `Acuerdo · ${av.vencidas} caída${av.vencidas>1?'s':''}`}</span>`:`<span class="bdg ${o.estado==='PAGADA'?'bdg-menta':'bdg-gris'}">${estadoOb(o)}</span>`}${aDoc ? `<div><button class="btn-link" onclick="verDocAcuerdo('${jsq(aDoc.id)}')">Ver acuerdo</button></div>` : ''}</td>
</tr>`; }).join('')}</tbody></table></div>
</div></div>

  <div class="tabs tabs-sobrias tabs-fila">${tabs.map(([k,tt])=>{ const m = /^(.*) \((\d+)\)$/.exec(tt), et = m ? m[1] : tt;
    return `<button class="tab ${tab===k?'on':''}" onclick="R.tab='${jsq(k)}';render()"><span class="tab-ic ic-vivo ic-${ICO_TAB[k]?.[1]||'flota'}">${svg(ICO_TAB[k]?.[0]||'info', 17)}</span>${et}${m ? `<span class="cnt">${m[2]}</span>` : ''}</button>`; }).join('')}</div>
  ${cuerpo}
    </div>
  </div>`;
}

/* asesor asignado: si alguna obligación es del usuario conectado dice "Tú"; si hay de otros asesores, lo avisa
   (retroalimentación 2026-10-17: confundían al asesor asignado con el usuario conectado) */
function bloqueAsesor(obs, bloque){
  const asig = obs.map(o=>S.asig[o.id]).filter(Boolean), mias = asig.filter(a=>a.asesor===SES.id).length;
  if(!asig.length) return bloque('Asesor asignado', '—');
  const otros = unico(asig.filter(a=>a.asesor!==SES.id).map(a=>a.asesor));
  if(mias) return bloque('Asesor asignado', `Tú · ${esc(usr(SES.id).nombre)}`, otros.length ? `y ${otros.length===1 ? esc(usr(otros[0]).nombre) : otros.length+' asesores más'} en otras obligaciones` : esc(casa(asig[0].casa).nombre));
  const a = asig[0];
  return bloque('Asesor asignado', esc(usr(a.asesor).nombre) + (otros.length > 1 ? ` y ${otros.length-1} más` : ''), esc(casa(a.casa).nombre) + (SES.rol==='asesor' ? ' · no es tu titular' : ''));
}

/* b13 (Mario 13/12): el asesor asignado va arriba, junto al buscador, con una carita animada (diseño propio, distinto al
   de Telemercadeo: anillo con audífono). Si hay obligaciones de otros asesores, lo dice. */
function chipAsesor(obs){
  const asig = obs.map(o=>S.asig[o.id]).filter(Boolean); if(!asig.length) return '';
  const mias = asig.some(a=>a.asesor===SES.id), otros = unico(asig.filter(a=>a.asesor!==SES.id).map(a=>a.asesor)), a = asig.find(x=>x.asesor===SES.id) || asig[0];
  const nombre = mias ? `Tú · ${usr(SES.id).nombre}` : usr(a.asesor).nombre;
  const sub = mias && otros.length ? `y ${otros.length===1 ? usr(otros[0]).nombre : otros.length+' asesores más'} en otras obligaciones` : casa(a.casa).nombre + (!mias && SES.rol==='asesor' ? ' · no es tu titular' : '');
  return `<div class="chip-asesor" title="Asesor asignado"><span class="ca-av">${svg('auricular',17)}<i></i></span><span class="ca-t"><small>Asesor asignado</small><b>${esc(nombre)}</b><em>${esc(sub)}</em></span></div>`;
}
/* b08 (Mario 13/12): contacto en tres tarjetas (teléfonos, correos, direcciones), letra más grande, con los dados de baja
   desplegables y "+ Agregar" en cada una. Agregar desde la ficha usa las mismas reglas que "Nuevos datos" en la gestión. */
function tarjetasContacto(t){
  const ced = t.ced, puede = puedeGestionar();
  const tarjeta = (campo, ic, tit, n, cuerpo, bajas) => `<div class="ct-card"><div class="ct-h"><span class="ct-ic ic-vivo ic-late">${svg(ic,17)}</span><b>${tit}</b><em>${n}</em>${puede ? `<button class="ct-mas" onclick="abrirAgregarDato('${jsq(ced)}','${jsq(campo)}')" title="Agregar ${tit.toLowerCase()}">${svg('mas',13)} Agregar</button>` : ''}</div><div class="ct-b">${cuerpo}</div>${bajas||''}</div>`;
  const tels = t.tels.length ? t.tels.map(x=>`<div class="ct-it"><span class="ct-v">${esc(x)}</span><small class="tel-tipo">${esc(tipoTel(t,x))}</small>${confirmadoTxt(t,'tel',x)}${puede ? `<button class="dato-baja" onclick="abrirBajaTel('${jsq(ced)}','${jsq(x)}')" title="Dar de baja este número" aria-label="Dar de baja ${esc(x)}">${svg('x',12)}</button>` : ''}</div>`).join('')
    : `<div class="ct-vacio">Sin teléfonos activos</div>`;
  return `<div class="ct-lista">
    ${tarjeta('tel', 'telefono', 'Teléfonos', t.tels.length, tels, bajasTel(t))}
    ${tarjeta('email', 'correo', 'Correos', datosActivos(t,'email').length, filasDato(t, 'email'), anteriores(t.emailsAnt, 'correo'))}
    ${tarjeta('direccion', 'casa', 'Direcciones', datosActivos(t,'direccion').length, filasDato(t, 'direccion'), anteriores(t.direccionesAnt, 'dirección'))}
  </div>`;
}
function abrirAgregarDato(ced, campo){
  if(!puedeGestionar()) return toast('err','Sin permiso','Tu perfil solo consulta.');
  const t = tit(ced), nombre = {tel:'teléfono', email:'correo', direccion:'dirección'}[campo], n = campo==='tel' ? t.tels.length : datosActivos(t, campo).length;
  const tipos = campo==='tel' ? TIPOS_TEL : campo==='email' ? TIPOS_CORREO : TIPOS_DIR;
  modal(`<div class="modal-h"><div><h3>Agregar ${nombre}</h3><p>${esc(t.nombre)} · ${docCorto(ced)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo span2"><label>${nombre[0].toUpperCase()+nombre.slice(1)} nuevo *</label><input class="inp" id="adV" placeholder="${campo==='tel'?'3001234567':campo==='email'?'nombre@correo.com':'Calle, número y ciudad'}" autofocus></div>
      <div class="campo"><label>Tipo</label><select class="inp" id="adT">${tipos.map(x=>`<option>${x}</option>`).join('')}</select></div>
      ${campo==='tel' ? '' : `<div class="campo"><label>Cómo queda</label><select class="inp" id="adR"><option value="principal">Principal${n ? ' (el actual pasa a adicional)' : ''}</option><option value="adicional" ${n?'':'disabled'}>Adicional</option></select><span class="mini">${n} de ${MAX_DATO[campo]} activos</span></div>`}
    </div><p class="mini" style="margin-top:10px">Queda en el historial del cliente. No cuenta como gestión de cobro: si salió de una llamada, regístralo en "Ingresar gestión → Nuevos datos".</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarAgregarDato('${jsq(ced)}','${jsq(campo)}')">${svg('check')} Agregar</button></div>`);
}
function guardarAgregarDato(ced, campo){
  if(!puedeGestionar()) return cerrarModal();
  const t = tit(ced), v = ($('#adV')?.value||'').trim(), tipo = $('#adT')?.value, ts = ahora();
  if(!v) return toast('err','Escribe el dato nuevo');
  let txt;
  if(campo==='tel'){
    const d = v.replace(/\D/g,''); if(!/^\d{7,10}$/.test(d)) return toast('err','Teléfono no válido','Escribe de 7 a 10 dígitos.');
    if(t.tels.some(x=>x.replace(/\D/g,'')===d)) return toast('info','Ese teléfono ya está activo');
    t.tels.push(d); (t.telInfo ||= {})[d] = {tipo: TIPOS_TEL.includes(tipo) ? tipo : 'Celular', desde:ts, u:SES.id};
    (t.telsBaja||[]).forEach(b=>{ if(b.v===d && !b.reactivado){ b.reactivado = ts; b.uReact = SES.id; } }); txt = `Teléfono ${d}`;
  } else {
    if(campo==='email' && !/^[^\s@'"<>`]+@[^\s@'"<>`]+\.[^\s@'"<>`]{2,}$/.test(v)) return toast('err','Correo no válido','Revisa el formato nombre@dominio.com (sin comillas ni espacios).');
    const r = agregarDato(t, campo, v, tipo, $('#adR')?.value==='adicional' ? 'adicional' : 'principal', ts, SES.id);
    if(r.res==='tope') return toast('err', `Ya hay ${MAX_DATO[campo]} ${campo==='email'?'correos activos':'direcciones activas'}`, 'Da de baja uno antes de agregar otro.');
    if(r.res==='ya') return toast('info', 'Ese dato ya está activo');
    txt = `${campo==='email'?'Correo':'Dirección'} ${r.v} (${r.rol})`;
  }
  (t.altas ||= []).unshift({campo, v:txt, ts, u:SES.id});
  auditar(SES.id, 'Dato de contacto agregado', `${ced} · ${txt} · desde la ficha`); guardar(); cerrarModal(); render();
  toast('ok','Dato agregado', txt);
}

/* datos de contacto reemplazados: no se borran, quedan como histórico (retroalimentación 2026-10-17) */
function anteriores(lista, que){
  if(!lista?.length) return '';
  const pl = lista.length > 1, nombre = pl ? ({correo:'correos', 'dirección':'direcciones'})[que] : que;
  return `<details class="ant"><summary>${lista.length} ${nombre} anterior${pl?'es':''}</summary>
    ${lista.map(x=>`<div class="mini">${esc(x.v)}${x.tipo?` · ${esc(x.tipo)}`:''} · ${x.motivo ? `${que==='correo'?'dado':'dada'} de baja: ${esc(x.motivo)}${x.nota?` (${esc(x.nota)})`:''}` : (que==='correo'?'reemplazado':'reemplazada')} el ${fechaHora(x.hasta)} por ${esc(nombreU(x.u))}</div>`).join('')}</details>`;
}
const nombreU = id => id===SES.id ? 'ti' : usr(id).nombre;

/* ---------------------------------------------------------------- llamada en curso */
function llamar(ced, tel){
  LLAMADA = {ced, tel, t0:Date.now()};
  render(); if(!_crono) _crono = setInterval(tickCrono, 1000);
  toast('info', 'Marcando', `${tit(ced).nombre} · ${tel}`);
}
function detenerLlamada(){ LLAMADA = null; if(_crono){ clearInterval(_crono); _crono = null; } }
function tickCrono(){
  if(!LLAMADA) return;
  const s = Math.floor((Date.now()-LLAMADA.t0)/1000), txt = `En llamada ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  $$('.crono-v').forEach(el=>el.textContent = txt);
}

/* ---------------------------------------------------------------- INGRESAR GESTIÓN (ventana emergente) */
function abrirGestion(){
  if(!R.sel) return;
  G = {ced:R.sel, tel: LLAMADA?.ced===R.sel ? LLAMADA.tel : ''};   // el teléfono de la llamada en curso queda elegido
  modal(contenidoGestion(R.sel), 'xl gestm');
  tickCrono();
}
function contenidoGestion(ced){
  const obs = IX.obsDe[ced] || [], t0 = tit(ced);
  const vivas = obs.filter(o=>!o.esp && o.estado!=='DEVUELTA' && o.estado!=='PAGADA');
  if(!G.ob || !vivas.some(o=>o.id===G.ob)) G.ob = (vivas.find(o=>S.asig[o.id]?.asesor===SES.id) || vivas[0])?.id;
  const deOtro = o => SES.rol==='asesor' && S.asig[o.id] && S.asig[o.id].asesor!==SES.id;
  const t = G.tip && TIP[G.tip], neg = t?.neg || G.tip==='EXC', promo = G.ob && promoVigente(G.ob);

  /* 1 · estado (contactabilidad) */
  const col1 = Object.entries(TIPIF).map(([k,g])=>`<button class="nodo ${G.contacto===k?'on':''}" style="--c:${COL_CONT[k]}" onclick="if(G.contacto!=='${jsq(k)}'){G.contacto='${jsq(k)}';G.tip=null;delete G.grupo;limpiarDetalle();}pintarPanel()">
    <span class="nodo-ic">${svg(g.ic,16)}</span><span class="nodo-t"><b>${g.nombre}</b><small>${g.ayuda}</small></span>${G.contacto===k?svg('flecha',15):''}</button>`).join('');
  /* 2 · subestado (resultado) */
  let col2 = `<div class="arbol-vacio">${svg('atras',18)}<span>Primero elige el estado</span></div>`;
  if(G.contacto){
    const items = Object.entries(TIPIF[G.contacto].items).filter(([c,v])=>!v.oculto && confDisponible(c, G.ob, ced)), grupos = unico(items.map(([,v])=>v.sub||''));
    const boton = ([c,v]) => `<button class="nodo nodo-s ${G.tip===c?'on':''}" style="--c:${colTip(c)}" onclick="if(G.tip!=='${jsq(c)}'){G.tip='${jsq(c)}';limpiarDetalle();}pintarPanel()"><span class="nodo-t"><b>${v.n}</b></span>${G.tip===c?svg('flecha',14):''}</button>`;
    /* grupos que se expanden y contraen (pedido de Mario 2026-10-17: la lista era demasiado larga). Uno abierto a la vez;
       de entrada todos cerrados, salvo el grupo del subestado ya elegido. G.grupo = '' significa "todos cerrados". */
    const abierto = G.grupo !== undefined ? G.grupo : (G.tip ? TIP[G.tip].sub || '' : '');
    col2 = grupos.length === 1 && !grupos[0] ? items.map(boton).join('')
      : grupos.map(gr=>{ const its = items.filter(([,v])=>(v.sub||'')===gr), on = abierto===gr, elegido = its.find(([c])=>c===G.tip);
          return `<div class="acc ${on?'on':''} ${elegido?'con-sel':''}">
            <button class="acc-h" aria-expanded="${on}" onclick="G.grupo=${on?"''":`'${jsq(gr)}'`};pintarPanel()"><span>${gr}</span><em>${elegido && !on ? esc(elegido[1].n) : its.length}</em>${svg('flecha',13)}</button>
            ${on ? `<div class="acc-b">${its.map(boton).join('')}</div>` : ''}</div>`; }).join('');
  }
  /* 3 · detalle */
  let col3 = `<div class="arbol-vacio">${svg('atras',18)}<span>${G.contacto ? 'Ahora elige el subestado' : 'El detalle aparece al elegir el subestado'}</span></div>`;
  if(G.tip){
    const d = [];
    if(G.contacto==='TERCERO') d.push(`<div class="campo"><label>Nombre del tercero *</label><input class="inp" id="gcTer" value="${esc(G.tercero||'')}" oninput="G.tercero=this.value" placeholder="Obligatorio"></div>
      <div class="campo"><label>Parentesco *</label><select class="inp" id="gcPar" onchange="G.paren=this.value"><option value="">Selecciona</option>${PARENTESCOS.map(p=>`<option ${G.paren===p?'selected':''}>${p}</option>`).join('')}</select></div>`);
    if(t.dato==='Correo' || t.dato==='Dirección'){ const cp = t.dato==='Correo' ? 'email' : 'direccion', n = datosActivos(tit(ced), cp).length;
      d.push(`<div class="campo"><label>Tipo de ${t.dato.toLowerCase()}</label><select class="inp" id="gcDatoTipo" onchange="G.datoTipo=this.value">${(t.dato==='Correo'?TIPOS_CORREO:TIPOS_DIR).map(x=>`<option ${G.datoTipo===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="campo"><label>Cómo queda</label><select class="inp" id="gcDatoRol" onchange="G.datoRol=this.value"><option value="principal" ${(G.datoRol||'principal')==='principal'?'selected':''}>Principal (${n ? 'el actual pasa a adicional, sigue activo' : 'es el primero'})</option><option value="adicional" ${G.datoRol==='adicional'?'selected':''} ${n ? '' : 'disabled'}>Adicional (el principal no cambia)</option></select><span class="mini">${n} de ${MAX_DATO[cp]} activos</span></div>`); }
    if(t.dato==='Teléfono') d.push(`<div class="campo"><label>Tipo de teléfono</label><select class="inp" id="gcTelTipo" onchange="G.telTipo=this.value">${TIPOS_TEL.map(x=>`<option ${(G.telTipo||'Celular')===x?'selected':''}>${x}</option>`).join('')}</select></div>`);
    if(t.dato) d.push(`<div class="campo"><label>${t.dato} nuevo *</label><input class="inp" id="gcDato" value="${esc(G.dato||'')}" oninput="G.dato=this.value" placeholder="${t.dato==='Teléfono'?'3001234567':t.dato==='Correo'?'nombre@correo.com':'Calle, número y ciudad'}"></div>`);
    if(G.tip==='PRO') d.push(`<div class="campo"><label>Fecha de la promesa *</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),2)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Valor prometido *</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div>`);
    if(t.agenda && G.tip!=='PRO') d.push(`<div class="campo"><label>Próximo contacto *</label><input class="inp" type="date" id="gcAg" value="${G.agenda||''}" min="${iso(HOY)}" onchange="G.agenda=this.value"><span class="mini">Obligatorio: vuelve a tu cartera ese día</span></div>
      <div class="campo"><label>Hora</label><input class="inp" type="time" id="gcHora" value="${G.hora||'10:00'}" onchange="G.hora=this.value"></div>`);
    if(t.conf){
      G.sp = true;   // b26 (Mario 13/12): toda confirmación lleva el comprobante, que llega a quien aplica los pagos y queda en "Mis solicitudes"
      const previo = confPrevio(G.tip, G.ob, ced);
      d.push(`${previo ? `<div class="conf-previo">${svg('acuerdo',14)} <span>Confirma: <b>${esc(previo)}</b></span></div>` : t.pnr ? `<div class="conf-previo">${svg('info',14)} <span>Pago sin acuerdo ni promesa previos: el comprobante va a quien aplica los pagos.</span></div>` : ''}
      <div class="campo"><label>Valor que dice haber pagado *</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div>
      ${G.sp ? `<div class="campo"><label>Fecha del pago</label><input class="inp" type="date" id="gcSpF" value="${G.spF||iso(HOY)}" max="${iso(HOY)}" onchange="G.spF=this.value"></div>
      <div class="campo"><label>Cuenta donde consignó</label><select class="inp" id="gcSpC" onchange="G.spC=this.value">${cuentasBanco().map(c=>`<option value="${c.id}" ${G.spC===c.id?'selected':''}>${esc(nombreCuenta(c))}</option>`).join('')}</select></div>
      <div class="campo"><label>Comprobante *</label><input class="inp" type="file" id="gcSpA" accept="image/*,application/pdf" onchange="G.spA=this.files[0]?.name||''; G.spFile=this.files[0]||null">${G.spA?`<span class="mini">Adjunto: ${esc(G.spA)}</span>`:''}</div>` : ''}`);
    }
    if(G.contacto==='DIRECTO' && !neg && !t.conf && !t.esp) d.push(`<div class="campo"><label>Motivo de no pago</label><select class="inp" id="gcMnp" onchange="G.mnp=this.value||null"><option value="">No lo informa</option>${motivosNP().map(m=>`<option ${G.mnp===m?'selected':''}>${esc(m)}</option>`).join('')}</select></div>`);
    if(t.esp) d.push(`<div class="alerta al-azul" style="margin:0">${svg('candado')}<div><b>Sale del marcador</b><p>Al guardar, la obligación queda como "${ESPECIALES[t.esp].nombre}" y no se vuelve a llamar.</p></div></div>`);
    if(neg || G.tip==='PRO') d.push(listaCierre(ced));
    if(neg) d.push(`<div class="alerta al-menta" style="margin:0">${svg('acuerdo')}<div><b>${G.tip==='EXC'?'Trámite de excepción':'Negociación'}</b><p>El simulador calcula el valor con la política del mes y te dice si lo apruebas tú o va a comité.${promo?` SMS promo vigente: ${money(promo.valor)}.`:''}</p></div></div>`);
    col3 = d.length ? `<div style="display:flex;flex-direction:column;gap:11px">${d.join('')}</div>` : `<div class="arbol-vacio" style="color:var(--menta)">${svg('check',18)}<span>Sin datos adicionales. Escribe la observación y guarda.</span></div>`;
  }
  const obligNota = true;   // observación obligatoria en toda gestión (Mario 2026-10-22; antes solo en NEG, RCL, INS y LIQ)
  const recientes = obs.flatMap(o=>gestionesDe(o.id)).sort((a,b)=>b.ts-a.ts).slice(0,4);
  const ruta = G.contacto ? `<span class="gest-ruta">${TIPIF[G.contacto].nombre}${G.tip?` ${svg('flecha',12)} ${TIP[G.tip].n}`:''}</span>` : `<span class="mini">Estado → subestado → detalle</span>`;
  return `<div class="modal-h"><div><h3>Ingresar gestión</h3><p>${esc(t0.nombre)} · ${docCorto(ced)} · saldo ${money(sum(obs,o=>o.saldo))}</p></div>
      <div class="fila" style="gap:8px">${LLAMADA?.ced===ced ? `<span class="crono"><i></i><span class="crono-v">En llamada 00:00</span></span>` : ''}<button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div></div>
    <div class="modal-b gestm-b">
      <div class="gest-top">
        <div class="campo"><label>Obligación que gestionas</label>${vivas.length > 1
          ? `<select class="inp" id="gcOb" onchange="G.ob=this.value;pintarPanel()">${vivas.map(o=>`<option value="${o.id}" ${o.id===G.ob?'selected':''}>${o.id} · ${esc(o.banco)} · ${esc(o.producto)} · ${money(o.saldo)}${deOtro(o)?` · de ${esc(usr(S.asig[o.id].asesor).nombre)}`:''}</option>`).join('')}</select>`
          : `<div class="gest-fija">${G.ob ? `${G.ob} · ${esc(ob(G.ob).banco)} · ${esc(ob(G.ob).producto)} · ${money(ob(G.ob).saldo)}${deOtro(ob(G.ob)) ? ` · <span class="neg">asignada a ${esc(usr(S.asig[G.ob].asesor).nombre)}</span>` : ''}` : '—'}</div>`}</div>
        <div class="campo"><label>Canal</label><select class="inp" id="gcCanal" onchange="G.canal=this.value">${CANALES.map(c=>`<option ${(G.canal||CANALES[0])===c?'selected':''}>${c}</option>`).join('')}</select></div>
        <div class="campo"><label>Teléfono marcado</label><select class="inp" id="gcTel" onchange="G.tel=this.value"><option value="">Sin llamada (otro canal)</option>${t0.tels.map(x=>`<option value="${esc(x)}" ${G.tel===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
      </div>
      ${bloqueGuion(ced)}
      <div class="arbol-box"><div class="arbol">
        <div class="arbol-col"><div class="arbol-h"><i>1</i>Estado <small>contactabilidad</small></div>${col1}</div>
        <div class="arbol-col ${G.contacto?'':'apagada'}"><div class="arbol-h"><i>2</i>Subestado <small>resultado</small></div>${col2}</div>
        <div class="arbol-col ${G.tip?'':'apagada'}"><div class="arbol-h"><i>3</i>Detalle</div>${col3}</div>
      </div></div>
      ${G.tip && !neg ? `<div class="campo" style="margin-top:14px"><label>Observación${obligNota?' *':''}</label><textarea class="inp" id="gcNota" rows="2" oninput="G.nota=this.value" placeholder="Qué dijo, compromisos y próximos pasos">${esc(G.nota||'')}</textarea>
        <div class="chips" style="margin-top:6px">${(FRASES[G.contacto]||[]).map(fz=>`<button onclick="G.nota=((G.nota||'')+' ${fz}.').trim();pintarPanel()">+ ${fz}</button>`).join('')}</div></div>` : ''}
      ${G.contacto==='DIRECTO' && G.tip && !t.conf ? perfilEnGestion(ced) : ''}
      <div class="gestm-hist"><div class="ante" style="margin-bottom:8px">Histórico reciente</div>
        ${recientes.length ? `<div class="tl">${recientes.map(evGestion).map(tlItem).join('')}</div>` : '<span class="mini">Sin gestiones anteriores</span>'}
      </div>
    </div>
    <div class="modal-f gestm-f">${ruta}<div class="fila" style="gap:8px"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button>${!G.tip ? `<button class="btn" disabled title="Elige primero el estado y el subestado">${svg('candado')} Elige estado y subestado</button>`
      : neg ? `<button class="btn" onclick="abrirNegociacion('${jsq(ced)}')">${svg('acuerdo')} Abrir simulador de negociación</button>`
      : `<button class="btn btn-sec" onclick="guardarGestionConsola(true)">Guardar y siguiente cliente ${svg('flecha')}</button><button class="btn" onclick="guardarGestionConsola(false)">${svg('check')} Guardar gestión</button>`}</div></div>`;
}
/* b21 (Mario 13/12): una confirmación solo existe si antes hubo el acuerdo o la promesa de ese tipo sobre la obligación.
   "Pago no registrado" (PNR) es justamente el caso sin nada previo. Una excepción aprobada ya es un acuerdo total o a cuotas. */
function confPrevio(c, obId, ced){
  const ac = obId && acuerdoVigente(obId);
  if(c==='CPT') return ac && ac.modalidad==='TOTAL' ? `Acuerdo ${ac.id} · pago total de ${money(ac.valor)}` : null;
  if(c==='CPC'){ const pc = ac && ac.modalidad==='CUOTAS' && proximaCuota(ac); return ac && ac.modalidad==='CUOTAS' ? `Acuerdo ${ac.id} · ${avanceAcuerdo(ac).texto} cuotas${pc ? ` · próxima ${money(pc.valor)} el ${fechaCorta(pc.fecha)}` : ''}` : null; }
  if(c==='CPP'){ const pr = promesasDe(ced).find(p=>p.ob===obId && ['vigente','porconfirmar'].includes(p.estado) && !gestionesDe(obId).some(g=>g.tip==='CPP' && g.ts > p.g.ts)); return pr ? `Promesa de ${money(pr.prometido)} para el ${fechaCorta(pr.fecha)} (${({vigente:'por pagar', porconfirmar:'por confirmar', incumplida:'vencida', parcial:'pagó una parte'})[pr.estado]||pr.estado})` : null; }
  return '';
}
const confDisponible = (c, obId, ced) => !['CPT','CPC','CPP'].includes(c) || !!confPrevio(c, obId, ced);
/* datos del paso Detalle que dependen del subestado: se limpian al cambiarlo */
function limpiarDetalle(){ ['valor','agenda','hora','sp','spF','spC','spA','spFile','dato','telTipo','datoTipo','datoRol','chk'].forEach(k=>delete G[k]); }   // el perfil (G.pf) se conserva
function pintarPanel(){
  const m = $('#modal .modal.gestm'); if(!m || !R.sel) return;
  const sc = $('.gestm-b', m)?.scrollTop || 0;
  m.innerHTML = contenidoGestion(R.sel);
  const b = $('.gestm-b', m); if(b) b.scrollTop = sc;
  tickCrono();
}
function guardarGestionConsola(siguiente){
  const ced = R.sel, o = ob(G.ob), t = TIP[G.tip];
  if(!G.contacto || !G.tip) return toast('err','Falta el subestado','Elige el estado y el subestado de la gestión.');
  if(G.contacto==='TERCERO' && (!(G.tercero||'').trim() || !G.paren)) return toast('err','Faltan los datos del tercero','Nombre y parentesco son obligatorios.');
  if(t.dato && !(G.dato||'').trim()) return toast('err', `Escribe el ${t.dato.toLowerCase()} nuevo`);
  if(t.dato==='Teléfono' && !/^\d{7,10}$/.test(G.dato.replace(/\D/g,''))) return toast('err','Teléfono no válido','Escribe de 7 a 10 dígitos.');
  if(t.dato==='Correo' && !/^[^\s@'"<>`]+@[^\s@'"<>`]+\.[^\s@'"<>`]{2,}$/.test(G.dato.trim())) return toast('err','Correo no válido','Revisa el formato nombre@dominio.com (sin comillas ni espacios).');
  if(t.dato==='Correo' || t.dato==='Dirección'){ const cp = t.dato==='Correo' ? 'email' : 'direccion', act = datosActivos(tit(ced), cp);   // validar ANTES de guardar la gestión
    if(act.length >= MAX_DATO[cp] && !act.some(x=>mismoDato(cp, x.v, G.dato))) return toast('err', `Ya hay ${MAX_DATO[cp]} ${cp==='email'?'correos activos':'direcciones activas'}`, 'Da de baja uno en la ficha antes de agregar otro.'); }
  if(G.tip==='PRO' && !(G.valor > 0)) return toast('err','Falta el valor prometido');
  if(t.agenda && G.tip!=='PRO' && !G.agenda) return toast('err','Falta el próximo contacto','Elige la fecha en que vuelves a llamar al cliente.');
  if(t.agenda && G.tip!=='PRO' && G.agenda < iso(HOY)) return toast('err','El próximo contacto no puede ser en el pasado');
  if(t.conf && G.sp && !(G.valor > 0)) return toast('err','Escribe el valor pagado','Recaudo lo necesita para cruzar el soporte con el extracto.');
  if(t.conf && G.sp && (G.spF||iso(HOY)) > iso(HOY)) return toast('err','La fecha del pago no puede ser futura');
  if(t.conf && G.sp && adjInvalido(G.spFile)) return toast('err','Comprobante no válido', adjInvalido(G.spFile));
  if(t.conf && !G.spFile) return toast('err','Falta el comprobante','Toda confirmación de pago lleva el comprobante: así le llega a quien aplica los pagos.');   // a18 · b26
  if(t.conf && soporteRepetido(o.id, G.valor, G.spF||iso(HOY))) return toast('err','Ese comprobante ya está cargado', 'Hay un comprobante pendiente de la misma obligación, por el mismo valor y en fechas cercanas: es el mismo pago.');
  if(['CPT','CPC','CPP'].includes(G.tip) && !confPrevio(G.tip, o.id, ced)) return toast('err','No hay qué confirmar','Esa obligación no tiene el acuerdo o la promesa de ese tipo. Usa "Pago no registrado".');
  if(!(G.nota||'').trim()) return toast('err','Escribe la observación','Toda gestión lleva el detalle de lo que pasó (qué dijo, compromisos o por qué no hubo contacto).');
  const auto = G.tip==='PRO' ? `Promete pagar ${money(G.valor)} el ${fecha(G.agenda||sumarHabiles(iso(HOY),2))}.`
    : t.agenda ? `${G.tip==='VLL' ? 'Volver a llamar' : t.n+': volver a llamar'} el ${fecha(G.agenda||sumarHabiles(iso(HOY),1))} a las ${G.hora||'10:00'}.`
    : t.dato ? `${t.dato==='Dirección' ? 'Dirección nueva' : t.dato+' nuevo'}: ${G.dato.trim()}.` : t.conf && G.valor ? `Dice haber pagado ${money(G.valor)}.` : '';
  const g = {id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced, u:SES.id, ts:ahora(), contacto:G.contacto, tip:G.tip, nota:[auto, (G.nota||'').trim()].filter(Boolean).join(' '),
    canal: CANALES.includes(G.canal) ? G.canal : 'Llamada saliente', duracion: LLAMADA ? Math.round((Date.now()-LLAMADA.t0)/1000) : null, tel: G.tel || null};
  if(G.contacto==='TERCERO'){ g.tercero = G.tercero.trim(); g.parentesco = G.paren; tit(ced).terceros.push({nombre:g.tercero, parentesco:g.parentesco, ts:g.ts}); }
  if(G.mnp){ g.mnp = G.mnp; o.mnp = G.mnp; }
  if(G.tip==='PRO' && G.chk) g.cierre = cierreDe(ced);   // fase 3.5: lista de cierre del guion
  if(G.contacto==='DIRECTO' && G.pf && Object.values(G.pf).some(v=>v!=='' && v!=null)){   // perfil de pago (fase 5.11): solo si cambió
    const pf = {...G.pf}, prev = tit(ced).perfil || {}, k = ['act','ing','cap','adi','ayu'];
    if(k.some(x=>String(pf[x]??'') !== String(prev[x]??''))){ tit(ced).perfil = {...pf, ts:g.ts, u:SES.id}; g.perfil = pf; } }
  if(t.agenda) g.agenda = G.agenda || sumarHabiles(iso(HOY), G.tip==='PRO'?2:1);
  if(t.agenda && G.tip!=='PRO') g.hora = G.hora || '10:00';
  if(G.valor) g.valor = G.valor;
  if(t.dato){                                             // el dato anterior no se borra: queda en el histórico
    const ti = tit(ced), v = G.dato.trim();
    if(t.dato==='Teléfono'){ const d = v.replace(/\D/g,''); if(!ti.tels.some(x=>x.replace(/\D/g,'')===d)) ti.tels.push(d);
      (ti.telInfo ||= {})[d] = {tipo: TIPOS_TEL.includes(G.telTipo) ? G.telTipo : 'Celular', desde:g.ts, u:SES.id};
      (ti.telsBaja||[]).forEach(b=>{ if(b.v===d && !b.reactivado){ b.reactivado = g.ts; b.uReact = SES.id; } }); }
    else { const campo = t.dato==='Correo' ? 'email' : 'direccion', lista = t.dato==='Correo' ? TIPOS_CORREO : TIPOS_DIR;   // bloque 2: varios activos
      const r = agregarDato(ti, campo, v, lista.includes(G.datoTipo) ? G.datoTipo : lista[0], G.datoRol==='adicional' ? 'adicional' : 'principal', g.ts, SES.id);
      g.datoRol = r.rol;                                                            // lo que de verdad quedó
      const nom = t.dato==='Correo' ? 'correo' : 'dirección', viejo = `${t.dato==='Dirección' ? 'Dirección nueva' : t.dato+' nuevo'}: ${v}.`;
      const nuevo = r.res==='promovido' ? `${t.dato} ya registrad${nom==='correo'?'o':'a'}: ${r.v}. Pasa a principal.` : r.res==='ya' ? `${t.dato} ya registrad${nom==='correo'?'o':'a'}: ${r.v} (${r.rol}).` : `${viejo.slice(0,-1)} (${r.rol}).`;
      g.nota = g.nota.replace(viejo, nuevo);
      if(r.res==='promovido' || (r.res==='agregado' && r.rol==='principal')) auditar(SES.id, campo==='email' ? 'Correo principal' : 'Dirección principal', `${ced} · ${r.v} · desde la gestión`); }
  }
  if(t.conf && G.sp && G.valor > 0){                       // soporte del pago cargado desde la gestión: recaudo lo cruza
    const a = S.asig[o.id], sp = {id:'SP'+String(S.seq.sop++).padStart(6,'0'), ob:o.id, ced, valor:G.valor, fecha:G.spF||iso(HOY),
      cuenta:G.spC || cuentasBanco()[0]?.id, u:SES.id, casa:a?.casa||SES.casa, estado:'PENDIENTE', mov:null, ts:g.ts,
      archivo:G.spA || `soporte_${ced}.jpg`, gestion:g.id};
    S.soportes.push(sp); g.soporte = sp.id; auditar(SES.id, 'Soporte cargado', `${ced} · ${money(G.valor)} · desde la gestión`);
    if(G.spFile) guardarAdjuntos([G.spFile], {tipo:'soporte', id:sp.id}, ced, 'Comprobante de pago').then(()=>guardar());
  }
  if(t.esp){ o.esp = t.esp; auditar(SES.id, 'Estado especial', `${o.id} marcado como ${ESPECIALES[o.esp].nombre}: sale del marcador`); }
  S.gestiones.push(g); auditar(SES.id, 'Gestión', `${ced} · ${TIPIF[G.contacto].nombre} → ${t.n}`); indexar(); guardar();
  detenerLlamada(); cerrarModal(); toast('ok', 'Gestión guardada', `${tit(ced).nombre} · ${t.n}${g.soporte ? ' · el comprobante quedó en Mis solicitudes para aplicar' : ''}`);
  if(siguiente){
    const cola = colaConsola(), lista = cola ? filtrarCola(cola) : [];
    const i = lista.findIndex(x=>x.o.ced===ced), prox = lista.slice(i+1).find(x=>!gestionadoHoy(x.o.ced)) || lista.find(x=>!gestionadoHoy(x.o.ced) && x.o.ced!==ced);
    const venc = cfg().alertas.bloqueo && SES.rol==='asesor' ? alertasDelDia(SES.id) : [];
    if(venc.length) R.sel = venc[0].ced; else if(prox){ R.sel = prox.o.ced; }
  }
  R.tab = 'historial'; G = {ced:R.sel}; render(); scrollTo({top:0, behavior:'instant'});
  requestAnimationFrame(()=>$('#colaL .cola-it.on')?.scrollIntoView({block:'nearest'}));
}
function abrirNegociacion(ced){
  const av = acuerdoVigente(G.ob); if(av && R.reemplazo?.ob !== G.ob) return modalAcuerdoVigente(av.id);   // ya tiene acuerdo vigente: se avisa (Mario 2026-10-22)
  R._negArch = null; R.neg = {ob:G.ob, modalidad: G.tip==='ACC' ? 'CUOTAS' : 'TOTAL', mods: R.reemplazo?.ob===G.ob ? ['TOTAL','CUOTAS'] : G.tip==='ACT' ? ['TOTAL'] : G.tip==='ACC' ? ['CUOTAS'] : ['TOTAL','CUOTAS'], exc: G.tip==='EXC' && R.reemplazo?.ob!==G.ob};   // auditoría 13/12: el cambio de acuerdo deja las dos modalidades
  modal(`<div class="modal-h"><div><h3>Negociación · ${esc(tit(ced).nombre)}</h3><p>Política del mes y atribución de tu cargo, en vivo. Al crear el acuerdo queda registrada la gestión.</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b">${panelNegociacion(ced, IX.obsDe[ced]||[])}</div>`, 'xl');
  if($('#ngOb')) calcNegociacion(true);
}
/* Ctrl+Enter dentro de la ventana de gestión: guardar */
document.addEventListener('keydown', e=>{
  if(e.key==='Enter' && (e.ctrlKey || e.metaKey) && $('#modal .modal.gestm') && G.contacto && G.tip && !(TIP[G.tip]?.neg || G.tip==='EXC')){ e.preventDefault(); guardarGestionConsola(false); }
});

/* ---------------------------------------------------------------- INDICADORES QUE SE ABREN (fase 2, 2026-10-17)
   Cada número de la jornada y de productividad abre la lista que lo forma; clic en una fila abre el titular.
   quien = id de asesor | 'casa:ID' | 'todos' · rango = 'hoy' | 'mes'. Las listas usan las mismas reglas que los números. */
function idsIndicador(quien){
  if(quien==='todos') return S.usuarios.filter(u=>u.rol==='asesor').map(u=>u.id);
  if(quien.startsWith('casa:')) return S.usuarios.filter(u=>u.rol==='asesor' && u.casa===quien.slice(5)).map(u=>u.id);   // histórico: todos, también desactivados
  return [quien];
}
function verIndicador(tipo, quien, rango){
  const ids = idsIndicador(quien), hoy = iso(HOY), enRango = f => rango==='hoy' ? f===hoy : f.startsWith(PER_ACTUAL);
  const quienTxt = quien==='todos' ? 'todas las casas' : quien.startsWith('casa:') ? casa(quien.slice(5)).nombre : quien===SES.id ? 'tú' : usr(quien).nombre;
  const titular = {k:'nombre', t:'Titular', html:f=>`<b>${esc(f.nombre)}</b><div class="mini">${f.ced}</div>`};
  let titulo, cols, filas, tot = [];
  if(tipo==='gestiones' || tipo==='directos'){
    titulo = tipo==='gestiones' ? 'Gestiones' : 'Contactos directos';
    filas = S.gestiones.filter(g=>ids.includes(g.u) && enRango(iso(g.ts)) && (tipo==='gestiones' || esContactoDirecto(g)))
      .map(g=>({ts:g.ts, ced:g.ced, nombre:tit(g.ced).nombre, ob:g.ob, res:`${TIPIF[g.contacto]?.nombre||''} → ${TIP[g.tip]?.n||g.tip}`, canal:g.canal||'—', tel:g.tel||'—', asesor:usr(g.u).nombre, origen:origenGestion(g), nota:g.nota||''}))
      .sort((a,b)=>b.ts-a.ts);
    cols = [{k:'ts', t:'Fecha y hora', tipo:'fechahora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, titular, {k:'ob', t:'Obligación'}, {k:'res', t:'Resultado'}, {k:'canal', t:'Canal'}, {k:'tel', t:'Teléfono'}, {k:'asesor', t:'Asesor'}, {k:'origen', t:'Origen'}, {k:'nota', t:'Observación'}];
  } else if(tipo==='promesas'){
    titulo = 'Promesas de pago';
    filas = S.gestiones.filter(g=>ids.includes(g.u) && enRango(iso(g.ts)) && g.tip==='PRO')
      .map(g=>({ts:g.ts, ced:g.ced, nombre:tit(g.ced).nombre, ob:g.ob, valor:g.valor||0, fecha:g.agenda||'', asesor:usr(g.u).nombre})).sort((a,b)=>b.ts-a.ts);
    cols = [{k:'ts', t:'Registrada', tipo:'fechahora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, titular, {k:'ob', t:'Obligación'}, {k:'valor', t:'Valor prometido', num:1, tipo:'money'}, {k:'fecha', t:'Fecha prometida', tipo:'fecha'}, {k:'asesor', t:'Asesor'}];
    tot = ['valor'];
  } else if(tipo==='acuerdos'){
    titulo = 'Acuerdos';
    filas = S.acuerdos.filter(a=>ids.includes(a.u) && enRango(iso(a.ts)) && cuentaComoLogrado(a)).map(a=>{ const av = avanceAcuerdo(a);
      return {ts:a.ts, id:a.id, ced:a.ced, nombre:tit(a.ced).nombre, ob:a.ob, modalidad:{TOTAL:'Pago total',CUOTAS:a.cuotas.length+' cuotas',ABONO:'Abono'}[a.modalidad], valor:a.valor, vSuma:valorLogrado(a), avance:av.texto, estado:estadoAcuerdoTxt(a), asesor:usr(a.u).nombre}; })
      .sort((a,b)=>b.ts-a.ts);
    cols = [{k:'id', t:'Acuerdo'}, {k:'ts', t:'Fecha', tipo:'fechahora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, titular, {k:'ob', t:'Obligación'}, {k:'modalidad', t:'Modalidad'}, {k:'valor', t:'Valor acordado', num:1, tipo:'money'}, {k:'vSuma', t:'Solución (suma al logro)', num:1, tipo:'money'}, {k:'avance', t:'Cuotas pagas'}, {k:'estado', t:'Estado'}, {k:'asesor', t:'Asesor'}];
    tot = ['valor','vSuma'];
  } else if(tipo==='recaudo'){
    titulo = 'Recaudo';
    filas = S.pagos.filter(p=>ids.includes(p.asesor) && enRango(p.fecha) && p.estado!=='EN_TRANSITO' && p.estado!=='RECHAZADO')   // auditoría 13/12 (2.1): igual que recaudoPeriodo
      .map(p=>({fecha:p.fecha, ced:p.ced, nombre:tit(p.ced).nombre, ob:p.ob, valor:p.valor, canal:p.canal, tipo:p.tipo, estado:estadoPago(p), asesor:usr(p.asesor).nombre}))
      .sort((a,b)=>b.fecha.localeCompare(a.fecha));
    cols = [{k:'fecha', t:'Fecha', tipo:'fecha'}, titular, {k:'ob', t:'Obligación'}, {k:'valor', t:'Valor', num:1, tipo:'money'}, {k:'tipo', t:'Tipo'}, {k:'canal', t:'Canal'}, {k:'estado', t:'Estado'}, {k:'asesor', t:'Asesor'}];
    tot = ['valor'];
  } else {   // pendientes: prioridades de la cartera que nadie ha gestionado hoy (los clientes que faltan)
    titulo = 'Prioridades sin gestionar hoy';
    const cola = colaConsola() || [];
    filas = cola.filter(x=>x.prio>=70 && !gestionadoHoyCasa(x.o.ced)).sort((a,b)=>b.prio-a.prio)
      .map(x=>({ced:x.o.ced, nombre:tit(x.o.ced).nombre, razon:x.razon, saldo:x.saldo, n:x.n, asesor:usr(S.asig[x.o.id]?.asesor)?.nombre||'—'}));
    cols = [titular, {k:'razon', t:'Por qué es prioridad'}, {k:'n', t:'Obligaciones', num:1, tipo:'num'}, {k:'saldo', t:'Saldo', num:1, tipo:'money'}, {k:'asesor', t:'Asesor'}];
    tot = ['saldo'];
  }
  const cuando = tipo==='pendientes' ? 'hoy' : rango==='hoy' ? 'hoy' : mesNombre(PER_ACTUAL);
  modal(`<div class="modal-h"><div><h3>${titulo} · ${esc(quienTxt)} · ${cuando}</h3><p>${filas.length ? `${num(filas.length)} ${filas.length===1?'registro':'registros'} · clic en una fila para abrir el titular` : 'Sin registros'}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${filas.length ? tablaX('ind-'+tipo, cols, filas, {click:f=>`abrirDesdeIndicador('${jsq(f.ced)}')`, titulo, totales:tot.length?tot:null, alto:520, ...{}}) : vacio('No hay registros', 'Cuando los haya, aparecerán aquí.')}</div>`, 'xl');
}
function abrirDesdeIndicador(ced){
  cerrarModal();
  if(R.vista==='gestion') selTitular(ced); else verTitular(ced);
}

/* ---------------------------------------------------------------- ALERTAS DE PROMESAS Y AGENDAS (fase 2, 2026-10-17)
   Cuando llega la hora de una promesa o de un "volver a llamar", la consola lo avisa y abre una ventana una vez.
   Si la dirección activa el bloqueo (Políticas), el asesor no pasa a otro titular hasta gestionar lo vencido. */
let _alertasVistas = new Set();
function avisoAlertas(){
  const al = alertasDelDia(SES.id); if(!al.length) return '';
  const bloq = cfg().alertas.bloqueo;
  return `<div class="alerta ${bloq?'al-fucsia':'al-azul'} aviso-al" role="status">${svg('reloj')}<div style="flex:1"><b>${textoAlertas(al)} para atender ahora</b>
    <p>${bloq ? 'Política activa: gestiónalas antes de pasar a otro cliente.' : 'Ya llegó su hora. Gestiónalas para no perder el compromiso.'}</p></div>
    <button class="btn btn-sm" onclick="abrirAlertas()">${svg('flecha')} Ver</button></div>`;
}
function textoAlertas(al){
  const p = al.filter(x=>x.g.tip==='PRO').length, a = al.length - p, s = (n, u, v) => `${n} ${n===1?u:v}`;
  return [p ? s(p,'promesa','promesas') : '', a ? s(a,'agenda','agendas') : ''].filter(Boolean).join(' y ');
}
function revisarAlertas(){
  if(!SES || SES.rol!=='asesor' || R.vista!=='gestion' || document.querySelector('#modal .modal')) return;
  const nuevas = alertasDelDia(SES.id).filter(x=>!_alertasVistas.has(x.g.id));
  if(nuevas.length) abrirAlertas();
}
setInterval(()=>{ if(SES?.rol==='asesor' && R.vista==='gestion'){ const a = $('.aviso-al'), html = avisoAlertas();
  if(a) a.outerHTML = html || ''; else if(html) ($('.cola-barra') || $('.consola') || $('.ini-grid'))?.insertAdjacentHTML('beforebegin', html);
  revisarAlertas(); } }, 60000);
function abrirAlertas(){
  const al = alertasDelDia(SES.id); al.forEach(x=>_alertasVistas.add(x.g.id));
  if(!al.length) return toast('ok','Sin pendientes','No hay promesas ni agendas vencidas.');
  modal(`<div class="modal-h"><div><h3>Promesas y agendas para atender</h3><p>${textoAlertas(al)} · ${cfg().alertas.bloqueo ? `la política exige ${al.length===1?'gestionarla':'gestionarlas'} antes de seguir` : 'ya llegó la hora del compromiso'}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${al.map((x,i)=>`<div class="item" style="--i:${i}"><div class="item-ic" style="--c:${x.g.tip==='PRO'?'var(--menta)':'var(--azul)'}">${svg(x.g.tip==='PRO'?'acuerdo':'reloj')}</div>
      <div class="item-b"><b>${esc(tit(x.ced).nombre)}</b><p>${esc(x.que)} · registrado el ${fechaHora(x.g.ts)} por ${esc(x.g.u===SES.id?'ti':usr(x.g.u).nombre)}</p></div>
      <button class="btn btn-sm" onclick="cerrarModal();irAlerta('${jsq(x.ced)}')">Gestionar</button></div>`).join('')}</div>`, 'lg');
}
function irAlerta(ced){ if(R.vista!=='gestion'){ verTitular(ced); return; } const sc = $('#colaL')?.scrollTop || 0; R.colaAbierta = false; R.colaQ = ''; R.sel = ced; R.tab = null; G = {ced}; detenerLlamada(); render(); scrollTo({top:0, behavior:'instant'}); const l = $('#colaL'); if(l) l.scrollTop = sc; }
/** true si la política de bloqueo impide abrir ese titular (y avisa). */
function bloqueoPorAlertas(ced){
  if(!SES || SES.rol!=='asesor' || !cfg().alertas.bloqueo) return false;
  const al = alertasDelDia(SES.id);
  if(!al.length || al.some(x=>x.ced===ced)) return false;
  toast('err','Primero lo vencido', `Tienes ${al.length} promesa(s) o agenda(s) por atender. La política no deja pasar a otro cliente.`);
  abrirAlertas(); return true;
}

/* ---------------------------------------------------------------- SMS PROMO EN DETALLE (fase 2, 2026-10-17)
   Qué se le ofreció al titular por SMS y, aparte, hasta dónde puede ofrecer el usuario según su cargo y la política. */
function detallePromo(obs){
  const ps = obs.map(o=>({o, p:promoVigente(o.id)})).filter(x=>x.p); if(!ps.length) return '';
  const atr = S.atrib[SES.rol];
  return ps.map(({o,p})=>{ const desc = o.saldo ? (1 - p.valor/o.saldo)*100 : 0, msj = (p.campana.mensaje||'').replace('{VALOR}', money(p.valor)).replace('{BANCO}', o.banco).replace('{REF}', o.id);
    const topePol = descuentoMaxPolitica(o,'TOTAL',1), tope = atr == null ? null : Math.min(atr, topePol);
    return `<div class="alerta al-menta promo-d">${svg('sms')}<div style="flex:1;min-width:0"><b>Oferta SMS enviada · ${esc(p.campana.nombre)}</b>
      <p>Pagar <b>${money(p.valor)}</b> por ${o.id} (${esc(o.banco)}) hasta el ${fecha(p.campana.hasta)} · saldo ${money(o.saldo)} · descuento ${pct(desc,0)}. Si paga ese valor exacto, el acuerdo pasa directo sin escalar.</p>
      ${msj ? `<p class="mini" style="margin-top:4px">Mensaje enviado: “${esc(msj)}”</p>` : ''}
      ${tope != null ? `<p class="mini" style="margin-top:4px">Sin la promoción, ${SES.rol==='direccion' ? 'puedes aprobar hasta' : 'tu cargo puede ofrecer hasta'} <b>${pct(tope,0)}</b> de descuento (${money(Math.round(o.saldo*(1-tope/100)/1000)*1000)}) según la política del mes; ${SES.rol==='direccion' ? 'más que eso queda por fuera de la política y es decisión de comité' : 'más que eso necesita aprobación'}.</p>` : ''}
    </div></div>`; }).join('');
}

/* ---------------------------------------------------------------- CUENTAS DE PAGO PARA EL CLIENTE (fase 2, 2026-10-17) */
function verCuentasPago(ced){
  const t = tit(ced), obs = IX.obsDe[ced] || [], acs = obs.map(o=>acuerdoVigente(o.id)).filter(Boolean), ac = acs[0];
  const ref = acs.length ? acs.map(a=>a.ref).join(' / ') : ced, cuentas = cuentasBanco().map(c=>({...c, nombre:nombreCuenta(c)}));
  const texto = `${t.nombre}, puede realizar su pago en:\n${cuentas.map(c=>'• '+c.nombre).join('\n')}\n• Pago en línea por la pasarela de pagos\nReferencia de pago: ${ref}\nCuando pague, envíenos el comprobante para aplicarlo de inmediato.`;
  modal(`<div class="modal-h"><div><h3>Cuentas de pago</h3><p>${esc(t.nombre)} · referencia ${esc(ref)}${acs.length ? ` (acuerdo${acs.length>1?'s':''} ${esc(acs.map(a=>a.id).join(', '))})` : ' (cédula: sin acuerdo vigente, el pago se identifica con el comprobante)'}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${cuentas.map((c,i)=>`<div class="item" style="--i:${i}"><div class="item-ic">${svg('recaudo')}</div><div class="item-b"><b>${esc(c.nombre)}</b><p>Consignación o transferencia</p></div></div>`).join('')}
      <div class="item" style="--i:${cuentas.length}"><div class="item-ic" style="--c:var(--azul)">${svg('banco')}</div><div class="item-b"><b>Pasarela de pagos</b><p>Pago en línea con la referencia ${esc(ref)}</p></div></div>
      <div class="campo" style="margin-top:14px"><label>Texto para enviar al cliente</label><textarea class="inp" id="ctTexto" rows="7" readonly>${esc(texto)}</textarea></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button><button class="btn" onclick="copiarCuentas()">${svg('documento')} Copiar texto</button></div>`, 'lg');
}
async function copiarCuentas(){
  const a = $('#ctTexto'); if(!a) return;
  try{ await navigator.clipboard.writeText(a.value); toast('ok','Texto copiado','Pégalo en WhatsApp, SMS o correo'); }
  catch(e){ a.focus(); a.select(); toast('info','Texto seleccionado','Cópialo con Ctrl+C'); }
}

/* ---------------------------------------------------------------- TELÉFONOS: TIPO Y BAJA (fase 2, 2026-10-17)
   Cada teléfono tiene tipo. "Ya no pertenece" lo saca de la lista para llamar, pero queda en el histórico (nunca se
   borra), con motivo, fecha y quién lo dio de baja. Datos: t.telInfo[numero] = {tipo, desde, u} · t.telsBaja = [...]. */
const TIPOS_TEL = ['Celular','Fijo','Oficina','Referencia'];
const MOTIVOS_BAJA_TEL = ['No pertenece al titular','Número errado','Fuera de servicio'];   // sin "Otro" (Mario 2026-12-12): los tres se explican solos, el detalle es opcional
const tipoTel = (t, x) => t.telInfo?.[x]?.tipo || (String(x).startsWith('3') ? 'Celular' : 'Fijo');
function bajasTel(t){
  if(!t.telsBaja?.length) return '';
  const n = t.telsBaja.length;
  return `<details class="ant" style="width:100%;margin-left:0"><summary>${n} teléfono${n>1?'s':''} dado${n>1?'s':''} de baja</summary>
    ${t.telsBaja.map(b=>`<div class="mini">${esc(b.v)} · ${esc(b.tipo)} · ${esc(b.motivo)}${b.nota?` (${esc(b.nota)})`:''} · ${fechaHora(b.hasta)} por ${esc(nombreU(b.u))}${b.reactivado?` · <b class="pos">reactivado el ${fechaHora(b.reactivado)}</b>`:''}</div>`).join('')}</details>`;
}
function abrirBajaTel(ced, x){
  const t = tit(ced);
  modal(`<div class="modal-h"><div><h3>Dar de baja el teléfono</h3><p>${esc(x)} · ${esc(tipoTel(t,x))} · ${esc(t.nombre)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><p class="mini" style="margin-bottom:12px">Sale de la lista para llamar, pero queda en el histórico del titular con el motivo.</p>
      <div class="campo"><label>Motivo *</label><select class="inp" id="btMot">${MOTIVOS_BAJA_TEL.map(m=>`<option>${m}</option>`).join('')}</select></div>
      <div class="campo" style="margin-top:10px"><label>Detalle</label><input class="inp" id="btNota" placeholder="Ej.: contestó otra persona, lo compró hace un mes"></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="darBajaTel('${jsq(ced)}','${jsq(x)}')">${svg('check')} Dar de baja</button></div>`);
}
function darBajaTel(ced, x){
  const t = tit(ced); if(!t.tels.includes(x)) return cerrarModal();
  const motivo = $('#btMot')?.value || MOTIVOS_BAJA_TEL[0], nota = ($('#btNota')?.value||'').trim();
  if(!puedeGestionar()) return cerrarModal();
  (t.telsBaja ||= []).unshift({v:x, tipo:tipoTel(t,x), motivo, nota, hasta:ahora(), u:SES.id});
  t.tels = t.tels.filter(y=>y!==x);
  if(LLAMADA?.ced===ced && LLAMADA.tel===x) detenerLlamada();
  auditar(SES.id, 'Teléfono dado de baja', `${ced} · ${x} · ${motivo}`); guardar(); cerrarModal(); render();
  toast('ok','Teléfono dado de baja', `${x} queda en el histórico del titular`);
}

/* ---------------------------------------------------------------- CORREO Y DIRECCIÓN: TIPO Y BAJA (corrección 2026-10-18)
   Igual que los teléfonos: tipo, y "ya no sirve" con motivo; el dato pasa al histórico y nunca se borra. */
const TIPOS_CORREO = ['Personal','Laboral'];
const TIPOS_DIR = ['Residencia','Oficina','Microempresa','Familiar'];
/* BLOQUE 2 de la base (2026-10-21): varios correos y direcciones ACTIVOS a la vez, como la base del cliente (hasta 5
   correos y 3 direcciones). El principal sigue en t.email / t.direccion (lo usan el acuerdo, el paz y salvo y los
   envíos); los adicionales en t.emailsAdic / t.direccionesAdic = [{v, tipo, desde, u}]. Nada se borra: la baja pasa
   el dato al histórico (emailsAnt / direccionesAnt). */
const MAX_DATO = {email:5, direccion:3};
const ADIC = {email:'emailsAdic', direccion:'direccionesAdic'}, HIST = {email:'emailsAnt', direccion:'direccionesAnt'};
function datosActivos(t, campo){
  const out = []; if(t[campo]) out.push({v:t[campo], tipo:t[campo+'Tipo'] || (campo==='email' ? 'Personal' : 'Residencia'), principal:true, idx:-1});
  (t[ADIC[campo]]||[]).forEach((x,i)=>out.push({...x, principal:false, idx:i}));
  return out;
}
const mismoDato = (campo, a, b) => campo==='email' ? a.trim().toLowerCase()===b.trim().toLowerCase() : normTxt(a).replace(/[^a-z0-9]/g,'')===normTxt(b).replace(/[^a-z0-9]/g,'');   // dirección: sin tildes, espacios ni puntuación
const TIPO_DEF = {email:'Personal', direccion:'Residencia'};
/** Registra un dato nuevo como principal (el anterior pasa a adicional, sigue activo) o como adicional.
    Devuelve {res, rol, v}: res = 'agregado' | 'ya' (ya estaba activo) | 'promovido' (ya estaba y pasó a principal) | 'tope'. */
function agregarDato(t, campo, v, tipo, rol, ts, u){
  const act = datosActivos(t, campo);
  const ya = act.find(x=>mismoDato(campo, x.v, v));
  if(ya){ if(rol==='principal' && !ya.principal){ hacerPrincipalDato(t, campo, ya.idx, ts, u); return {res:'promovido', rol:'principal', v:ya.v}; }
    return {res:'ya', rol: ya.principal ? 'principal' : 'adicional', v:ya.v}; }
  if(act.length >= MAX_DATO[campo]) return {res:'tope', rol, v};
  if(rol==='adicional' && t[campo]){ (t[ADIC[campo]] ||= []).push({v, tipo, desde:ts, u}); return {res:'agregado', rol:'adicional', v}; }
  if(t[campo]) (t[ADIC[campo]] ||= []).unshift({v:t[campo], tipo:t[campo+'Tipo'] || TIPO_DEF[campo], desde:ts, u});
  t[campo] = v; t[campo+'Tipo'] = tipo; return {res:'agregado', rol:'principal', v};
}
function hacerPrincipalDato(t, campo, idx, ts, u){
  const l = t[ADIC[campo]] || [], x = l[idx]; if(!x) return;
  l.splice(idx, 1); if(t[campo]) l.unshift({v:t[campo], tipo:t[campo+'Tipo'] || TIPO_DEF[campo], desde:ts, u});
  t[campo] = x.v; t[campo+'Tipo'] = x.tipo || (campo==='email' ? 'Personal' : 'Residencia'); t[ADIC[campo]] = l;
}
function hacerPrincipal(ced, campo, idx){
  if(!puedeGestionar()) return toast('err','Sin permiso');
  const t = tit(ced), x = (t[ADIC[campo]]||[])[idx]; if(!x) return;
  hacerPrincipalDato(t, campo, idx, ahora(), SES.id);
  auditar(SES.id, campo==='email' ? 'Correo principal' : 'Dirección principal', `${ced} · ${x.v}`); guardar(); render();
  toast('ok', campo==='email' ? 'Correo principal cambiado' : 'Dirección principal cambiada', 'Los acuerdos y avisos se envían ahora a este dato');
}
const MOTIVOS_BAJA_DATO = ['No pertenece al titular','Dato errado','Desactualizado'];
function abrirBajaDato(ced, campo, idx=-1){
  const t = tit(ced), nombre = campo==='email' ? 'correo' : 'dirección', d = idx < 0 ? t[campo] : (t[ADIC[campo]]||[])[idx]?.v;
  modal(`<div class="modal-h"><div><h3>Dar de baja ${campo==='email'?'el correo':'la dirección'}</h3><p>${esc(d||'')} · ${esc(t.nombre)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><p class="mini" style="margin-bottom:12px">Queda en el histórico del titular con el motivo. Registra ${campo==='email'?'uno nuevo':'una nueva'} con "+ Agregar" o con "Nuevos datos" en la gestión.</p>
      <div class="campo"><label>Motivo *</label><select class="inp" id="bdMot">${MOTIVOS_BAJA_DATO.map(m=>`<option>${m}</option>`).join('')}</select></div>
      <div class="campo" style="margin-top:10px"><label>Detalle</label><input class="inp" id="bdNota" placeholder="Ej.: el titular dice que ya no lo usa"></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="darBajaDato('${jsq(ced)}','${jsq(campo)}',${idx})">${svg('check')} Dar de baja</button></div>`);
}
function darBajaDato(ced, campo, idx=-1){
  const t = tit(ced); if(!puedeGestionar()) return cerrarModal();
  const motivo = $('#bdMot')?.value || MOTIVOS_BAJA_DATO[0], nota = ($('#bdNota')?.value||'').trim(), ts = ahora();
  let dato, tipo, promovido = '';
  if(idx < 0){ if(!t[campo]) return cerrarModal(); dato = t[campo]; tipo = t[campo+'Tipo']||null;
    const l = t[ADIC[campo]] || [];
    if(l.length){ const x = l.shift(); t[campo] = x.v; t[campo+'Tipo'] = x.tipo || null; promovido = x.v; } else { t[campo] = ''; delete t[campo+'Tipo']; } }   // el primer adicional pasa a principal
  else { const l = t[ADIC[campo]] || [], x = l[idx]; if(!x) return cerrarModal(); dato = x.v; tipo = x.tipo || null; l.splice(idx, 1); }
  (t[HIST[campo]] ||= []).unshift({v:dato, tipo, hasta:ts, u:SES.id, motivo, nota});
  if(t.confirm?.[campo]) delete t.confirm[campo][dato];   // si se vuelve a registrar, hay que confirmarlo de nuevo
  auditar(SES.id, campo==='email' ? 'Correo dado de baja' : 'Dirección dada de baja', `${ced} · ${dato} · ${motivo}${promovido ? ' · nuevo principal: '+promovido : ''}`);
  guardar(); cerrarModal(); render();
  toast('ok', campo==='email' ? 'Correo dado de baja' : 'Dirección dada de baja', promovido ? `Queda en el histórico. Ahora el principal es ${promovido}` : 'Queda en el histórico del titular');
}

/* ---------------------------------------------------------------- PERFIL DE PAGO (fase 5.11, 2026-10-18)
   La asesora experta (p13-14, p24): "no es ofrecer por ofrecer": antes de negociar se perfila al cliente (actividad,
   ingresos, capacidad de pago, ayudas). Opcional; queda en el titular con fecha y quién lo tomó, y en la gestión. */
const ACTIVIDADES = ['Empleado','Independiente','Pensionado','Desempleado','Hogar'];
/* b17 (Mario 13/12): ingresos adicionales como lista de opciones (se pueden marcar varias). Se guardan como texto
   separado por comas, igual que antes, para no romper los perfiles ya registrados. */
const INGRESOS_ADIC = ['Arriendos','Prima','Pensión','Pensión del cónyuge','Aporte de familiares','Trabajo independiente o rebusque','Horas extra o bonificaciones','Comisiones','Cesantías','Subsidio del Estado','Venta de bienes','Remesas del exterior','Cuota alimentaria','Intereses o rendimientos','Ingresos ocasionales'];
const adicLista = v => String(v||'').split(',').map(x=>x.trim()).filter(Boolean);
function aplicarAdic(l){ G.pf.adi = l.join(', '); pintarPanel(); }
function alternarAdic(x){ const l = adicLista(G.pf.adi); G.pf.adi = (l.includes(x) ? l.filter(y=>y!==x) : [...l, x]).join(', '); pintarPanel(); }
function perfilEnGestion(ced){
  const prev = tit(ced).perfil || {}; G.pf ||= {act:prev.act||'', ing:prev.ing||'', cap:prev.cap||'', adi:prev.adi||'', ayu:prev.ayu||''};
  const f = G.pf, resumen = [prev.act, prev.ing ? 'ingresos '+money(prev.ing) : '', prev.cap ? 'puede pagar '+money(prev.cap) : ''].filter(Boolean).join(' · ');
  /* b16: el perfil se pide una sola vez; después sale cerrado con los datos guardados y se abre solo para actualizarlo */
  return `<details class="perfil-g" ${prev.ts?'':'open'}><summary>Perfil de pago del cliente <span class="mini">${prev.ts ? `· ya registrado (${fechaHora(prev.ts)} por ${esc(nombreU(prev.u))})${resumen ? ': '+esc(resumen) : ''} · ábrelo solo si cambió` : '· opcional, ayuda a ofrecer lo que puede pagar'}</span></summary>
    <div class="form-g" style="margin-top:10px">
      <div class="campo"><label>Actividad económica</label><select class="inp" onchange="G.pf.act=this.value"><option value="">Sin dato</option>${ACTIVIDADES.map(a=>`<option ${f.act===a?'selected':''}>${a}</option>`).join('')}</select></div>
      <div class="campo"><label>Ingresos mensuales aproximados</label><input class="inp num" value="${f.ing?money(f.ing):''}" placeholder="$ 0" oninput="G.pf.ing=soloNum(this.value)||''"></div>
      <div class="campo"><label>Capacidad de pago mensual</label><input class="inp num" value="${f.cap?money(f.cap):''}" placeholder="$ 0" oninput="G.pf.cap=soloNum(this.value)||''"></div>
      <div class="campo"><label>Ingresos adicionales</label>${filtroPill('pfAdi', 'Ingresos adicionales', [...INGRESOS_ADIC, ...adicLista(f.adi).filter(x=>!INGRESOS_ADIC.includes(x))].map(x=>({v:x, t:x})), adicLista(f.adi), 'aplicarAdic', {ic:'recaudo', todos:'Ninguno', pista:'Marca todos los que tenga', sinRotulo:1})}</div>
    </div></details>`;
}
function perfilEnFicha(t){
  const p = t.perfil; if(!p) return '';
  const partes = [p.act, p.ing ? `ingresos ${money(p.ing)}` : '', p.cap ? `puede pagar ${money(p.cap)} al mes` : '', p.adi ? `adicionales: ${p.adi}` : '', p.ayu ? `ayudas: ${p.ayu}` : ''].filter(Boolean);
  return `<div class="perfil-f">${svg('persona',14)} <span><b>Perfil de pago:</b> ${partes.map(x=>esc(x)).join(' · ')} <span class="mini">· ${fechaHora(p.ts)}</span></span></div>`;
}

/* ---------------------------------------------------------------- CONFIRMAR DATOS CON EL CLIENTE (fase 5.12)
   La asesora experta (p6): "su correo es tal, su teléfono es tal, ¿está correcta la información?". Cada dato queda
   marcado como confirmado con fecha y quién; si el dato cambia, la confirmación anterior ya no aplica. */
function confirmadoTxt(t, tipo, v){
  const c = t.confirm?.[tipo]?.[v]; return c ? ` <small class="conf-ok" title="Confirmado por el titular">✓ ${fechaCorta(c.ts)}</small>` : '';
}
function abrirConfirmarDatos(ced){
  if(!puedeGestionar()) return toast('err','Sin permiso','Tu perfil solo consulta.');
  const t = tit(ced), it = [...t.tels.map(x=>['tel',x,`Teléfono ${x}`]), ...datosActivos(t,'email').map(x=>['email',x.v,`Correo ${x.v}`]), ...datosActivos(t,'direccion').map(x=>['direccion',x.v,`Dirección ${x.v}`])];
  if(!it.length) return toast('err','Sin datos activos','Registra primero un dato con "+ Agregar".');
  modal(`<div class="modal-h"><div><h3>Confirmar datos con el cliente</h3><p>${esc(t.nombre)} · marca lo que el titular confirmó en esta llamada</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${it.map(([k,v,txt],i)=>`<label class="tx-chk" style="display:flex;margin-bottom:8px"><input type="checkbox" class="cdChk" data-k="${k}" data-v="${esc(v)}" ${t.confirm?.[k]?.[v]?'checked':''}> ${esc(txt)}${confirmadoTxt(t,k,v)}</label>`).join('')}</div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarConfirmacion('${jsq(ced)}')">${svg('check')} Guardar</button></div>`);
}
function guardarConfirmacion(ced){
  if(!puedeGestionar()) return toast('err','Sin permiso');
  const t = tit(ced), ts = ahora(); t.confirm ||= {}; let n = 0;
  $$('.cdChk').forEach(c=>{ const k = c.dataset.k, v = c.dataset.v; if(c.checked){ (t.confirm[k] ||= {})[v] = {ts, u:SES.id}; n++; } else if(t.confirm[k]) delete t.confirm[k][v]; });   // confirmar de nuevo renueva la fecha
  auditar(SES.id, 'Datos confirmados', `${ced} · ${n} dato(s) confirmados por el titular`); guardar(); cerrarModal(); render();
  toast('ok','Datos confirmados', `${n} dato(s) marcados como confirmados`);
}

/* ---------------------------------------------------------------- DOCUMENTOS DEL TITULAR (fase 3.1)
   "En cada caso, sí o sí, cargar los documentos que se requieran" (asesora independiente). Todo documento del titular,
   asociado al titular, a una obligación, a un acuerdo o a una excepción. */
const CATEGORIAS_DOC = ['Comprobante de pago','Acuerdo firmado','Carta del titular','Documento jurídico','Soporte de excepción','Certificado','Paz y salvo'];
/** Pestaña "Paz y salvo" de la ficha: si hay uno, el cliente pagó toda esa obligación; se ve y se reenvía desde aquí. */
function panelPys(ced){
  const l = S.pys.filter(p=>p.ced===ced).sort((a,b)=>b.fechaPago.localeCompare(a.fechaPago));
  if(!l.length) return card('Paz y salvo', '', vacio('Este cliente no tiene paz y salvo', 'Se genera solo cuando una obligación queda en cero.'));
  const puede = puedeEnviarCliente(ced, 'pys');
  return card('Paz y salvo', `${l.length} documento(s) · se envían solos a los 3 días hábiles del pago total al correo del acuerdo`, tablaX('pysTit', [
      {k:'id', t:'Paz y salvo'}, {k:'ob', t:'Obligación'}, {k:'fechaPago', t:'Pago total', tipo:'fecha'},
      {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${f.estado==='EMITIDO'?'bdg-menta':f.estado==='RETENIDO'?'bdg-fucsia':'bdg-azul'}">${f.estadoN}</span>`},
      {k:'envio', t:'Envío'}, {k:'acc', t:'', noXl:1, html:f=>`<div class="fila" style="gap:6px;flex-wrap:nowrap" onclick="event.stopPropagation()"><button class="btn btn-sec btn-xs" onclick="verPys('${jsq(f.id)}')">${svg('ojo')} Ver</button>${f.estado==='EMITIDO' && puede ? `<button class="btn btn-xs" onclick="elegirCorreo('${jsq(ced)}','pys','${jsq(f.id)}')">${svg('correo')} Reenviar</button>` : ''}</div>`}],
    l.map(p=>({id:p.id, ced:p.ced, ob:p.ob, fechaPago:p.fechaPago, estado:p.estado, estadoN:({PROGRAMADO:'Programado', RETENIDO:'Retenido', EMITIDO:'Enviado'})[p.estado] || p.estado,
      envio: p.estado==='EMITIDO' ? (p.enviadoA || p.correo || tit(p.ced)?.email ? `${p.envios?.length ? fechaHora(p.envios.at(-1).ts) + ' · ' : ''}${p.enviadoA || p.correo || tit(p.ced)?.email}` : 'Sin correo: no se pudo enviar')
        : p.estado==='RETENIDO' ? `Retenido: ${p.motivo || 'revisar'}` : `Se envía el ${fecha(p.emision)} a ${p.correo || tit(p.ced)?.email || 'sin correo'}`, acc:''})),
    {click:f=>`verPys('${jsq(f.id)}')`}), {flush:true});
}
function panelDocumentos(ced, obs){
  const docs = adjuntosDe(m=>m.ced===ced).sort((a,b)=>b.ts-a.ts), acs = obs.flatMap(o=>acuerdosDe(o.id)), exs = obs.flatMap(o=>IX.excDe[o.id]||[]);
  const refTxt = m => m.ref.tipo==='titular' ? 'Titular' : m.ref.tipo==='obligacion' ? 'Obligación '+m.ref.id : m.ref.tipo==='acuerdo' ? 'Acuerdo '+m.ref.id : m.ref.tipo==='excepcion' ? 'Excepción '+m.ref.id : m.ref.tipo==='reclamo' ? 'Solicitud de pago '+m.ref.id : m.ref.tipo==='aplicacion' ? 'Aplicación de pago '+m.ref.id : 'Soporte '+m.ref.id;
  const pysDoc = S.pys.filter(p=>p.ced===ced);
  return `${pysDoc.length ? card('Documentos generados por el sistema', 'Paz y salvo cliente', pysDoc.map(p=>`<div class="fila-sp" style="padding:6px 0"><span>${svg('pazysalvo',14)} <b>Paz y salvo cliente</b> · ${esc(p.id)} · ${esc(p.ob)} · ${({PROGRAMADO:'programado', RETENIDO:'retenido', EMITIDO:'enviado'})[p.estado]||''}</span><button class="btn btn-sec btn-xs" onclick="verPys('${jsq(p.id)}')">${svg('ojo')} Ver</button></div>`).join('')) : ''}<div class="g-21">${card('Documentos del titular', `${docs.length} documento(s) · se guardan en este equipo (en producción, en la nube)`, docs.length ? `<div class="tl">${docs.map((m,i)=>`<div class="tl-it" style="--i:${Math.min(i,12)};--c:var(--azul)"><b>${esc(m.nombre)}</b><div class="mini">${esc(m.categoria)} · ${refTxt(m)} · ${tamTxt(m.tam)} · ${fechaHora(m.ts)} · ${esc(usr(m.u).nombre)}</div>
      <div style="margin-top:4px">${m.guardado ? `<button class="btn btn-sec btn-xs" onclick="verAdjunto('${jsq(m.id)}')">${svg('ojo')} Ver</button> <button class="btn btn-sec btn-xs" onclick="bajarAdjunto('${jsq(m.id)}')">${svg('descargar')} Descargar</button>` : '<span class="mini">(solo se guardó el nombre)</span>'}</div></div>`).join('')}</div>` : vacio('Sin documentos', 'Adjunta comprobantes, acuerdos firmados, cartas o documentos jurídicos.'))}
    ${puedeGestionar() || SES.rol==='recaudo' ? card('Adjuntar documento', 'PDF o imagen, máximo 5 MB por archivo', `<div class="form-g">
      <div class="campo"><label>Tipo de documento</label><select class="inp" id="dcCat">${CATEGORIAS_DOC.map(c=>`<option>${c}</option>`).join('')}</select></div>
      <div class="campo"><label>Asociar a</label><select class="inp" id="dcRef"><option value="titular|${ced}">Titular</option>${obs.map(o=>`<option value="obligacion|${o.id}">Obligación ${o.id}</option>`).join('')}${acs.map(a=>`<option value="acuerdo|${a.id}">Acuerdo ${a.id}</option>`).join('')}${exs.map(e=>`<option value="excepcion|${e.id}">Excepción ${e.id}</option>`).join('')}</select></div>
      <div class="campo span2"><label>Archivos *</label><input class="inp" type="file" id="dcArch" multiple accept="image/*,application/pdf"></div></div>
      <button class="btn btn-bloque" style="margin-top:12px" onclick="adjuntarDocumento('${jsq(ced)}')">${svg('subir')} Adjuntar</button>`) : ''}</div>`;
}
async function adjuntarDocumento(ced){
  const f = $('#dcArch')?.files; if(!f?.length) return toast('err','Elige al menos un archivo');
  const [tipo, id] = $('#dcRef').value.split('|');
  const n = await guardarAdjuntos(f, {tipo, id}, ced, $('#dcCat').value);
  guardar(); render(); const ok = n.filter(m=>m.guardado).length; if(ok) toast('ok','Documentos adjuntos', `${ok} archivo(s) guardado(s)`);
}

/* ---------------------------------------------------------------- GUION Y LISTA DE CIERRE EN LA GESTIÓN (fase 3.5)
   El guion va plegado arriba del árbol (no estorba al asesor experto). La lista de cierre sale en promesas y negociaciones;
   no bloquea el guardado (la asesora independiente pidió que no se vuelva desgastante): queda registrado "3 de 5". */
function bloqueGuion(ced){
  const gs = cfg().guiones; if(!gs.length) return '';
  const g = gs.find(x=>x.id===G.guion) || guionPara(ced); if(!g) return '';
  return `<details class="guion" ${G.guionAbierto?'open':''} ontoggle="G.guionAbierto=this.open"><summary>${svg('documento',14)} <b>Guion de llamada:</b> ${esc(g.nombre)} <span class="mini">· ${esc(APLICA_GUION[g.aplica]||'')}</span></summary>
    <div class="guion-b">
      ${gs.length > 1 ? `<div class="campo" style="max-width:340px"><label>Usar otro guion</label><select class="inp" onchange="G.guion=this.value;G.guionAbierto=true;G.chk=[];pintarPanel()">${gs.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></div>` : ''}
      <div class="guion-g">
        <div><div class="ante">1 · Apertura</div><p>${esc(g.apertura)}</p></div>
        <div><div class="ante">2 · Perfilamiento</div><ul>${g.perfil.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="span2"><div class="ante">3 · Objeciones</div>${g.objeciones.map(x=>`<details class="obj"><summary>“${esc(x.o)}”</summary><p>${esc(x.r)}</p></details>`).join('') || '<span class="mini">Sin objeciones cargadas</span>'}</div>
      </div></div></details>`;
}
const guionActual = ced => cfg().guiones.find(x=>x.id===G.guion) || guionPara(ced);
function listaCierre(ced){
  const g = guionActual(ced); if(!g?.cierre?.length) return '';
  G.chk = (G.chk||[]).filter(i=>i < g.cierre.length);
  return `<div class="cierre"><div class="ante">Antes de colgar · ${esc(g.nombre)}</div>${g.cierre.map((x,i)=>`<label class="tx-chk"><input type="checkbox" ${G.chk.includes(i)?'checked':''} onchange="G.chk=this.checked?[...new Set([...G.chk,${i}])]:G.chk.filter(k=>k!==${i});pintarPanel()"> ${esc(x)}</label>`).join('')}
    <span class="mini">${G.chk.length} de ${g.cierre.length} confirmados</span></div>`;
}
function cierreDe(ced){
  const g = guionActual(ced); if(!g?.cierre?.length) return null;
  const ok = (G.chk||[]).filter(i=>i < g.cierre.length);
  return {guion:g.id, hechos:ok.length, total:g.cierre.length, faltan:g.cierre.filter((x,i)=>!ok.includes(i))};
}

/* íconos animados de las pestañas de la ficha (2026-10-22) */
const ICO_TAB = {historial:['reloj','gira'], acuerdos:['acuerdo','flota'], pagos:['recaudo','moneda'], contacto:['comite','late'], docs:['documento','flota'], pys:['pazysalvo','late']};
/* ventana emergente con el detalle de una obligación (2026-10-22) */
const ICO_GRUPO = {'Compra':['cartera','flota','mod-cartera'], 'Crédito original':['banco','late','azul'], 'Deuda':['recaudo','moneda','marca'], 'Mora':['reloj','gira','fucsia'],
  'Proceso judicial':['balanza','balanceo','azul'], 'Cesión y centrales de riesgo':['escudo','late','menta'], 'Pagaré y garantías':['documento','flota','marca'], 'Pagaduría (libranza)':['casa','flota','mod-cartera']};
function abrirDetalleOb(obId){
  const o = ob(obId); if(!o || !alcance()(o)) return toast('err','Sin acceso','La obligación no está en tu cartera.');
  modal(`<div class="modal-h"><div><h3>Detalle de la obligación ${esc(o.id)}</h3><p>${esc(tit(o.ced)?.nombre||'')} · ${esc(o.banco)} · ${esc(o.producto)} · Nro. ${esc(o.numOrig)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${detalleObligacion(o)}</div>
    <div class="modal-f"><button class="btn" onclick="cerrarModal()">Cerrar</button></div>`, 'xl');
}

/* ---------------------------------------------------------------- DETALLE DE LA OBLIGACIÓN (bloque 1 de la base, 2026-10-21)
   Lo que el cliente mira de cada obligación: compra, crédito original, desglose de la deuda, mora con sus franjas y,
   solo en libranzas, la pagaduría. */
function detalleObligacion(o){
  const d = diasMora(o), fila = (et, v) => `<div class="od-f"><span>${et}</span><b>${v}</b></div>`;
  const grupo = (tit, filas) => { const [ic, anim, c] = ICO_GRUPO[tit] || ['info','late','azul'];
    return `<div class="od-g" style="--c:var(--${c})"><div class="od-tit"><span class="t-ic t-${anim}">${svg(ic, 17)}</span>${tit}</div>${filas.filter(Boolean).join('')}</div>`; };
  return `<div class="od">
    ${grupo('Compra', [fila('Dueño de la cartera', esc(o.dueno||CONFIG.empresa)), fila('Banco de origen', esc(o.banco)), fila('Lote de compra', esc(o.lote||'—')),
      veCompra() ? fila('Valor de compra', `<span class="dato">${money(o.valorCompra||0)}</span>`) : '', veCompra() && o.capital ? fila('% sobre el capital', pct((o.valorCompra||0)/o.capital*100, 2)) : '']) }
    ${grupo('Crédito original', [fila('Producto', esc(o.producto)), o.numTarjeta ? fila('Número de tarjeta', esc(o.numTarjeta)) : '', fila('Número de operación', esc(o.numOrig)),
      fila('Valor desembolsado', `<span class="dato">${money(o.desembolso||0)}</span>`), fila('Fecha de desembolso', o.fDesembolso ? fecha(o.fDesembolso) : '—'),
      fila('Último pago al banco', o.fUltPagoBanco ? fecha(o.fUltPagoBanco) : 'Sin registro'), fila('Castigo (desde aquí cuenta la mora)', !o.fMora ? 'Sin fecha en la base' : fecha(o.fMora))])}
    ${(()=>{ const dd = deudaDe(o); return grupo('Deuda', [fila('Saldo de capital', `<span class="dato">${money(dd.cap)}</span>`), fila('Intereses corrientes', `<span class="dato">${money(dd.intCte)}</span>`),
      fila('Intereses de mora', `<span class="dato">${money(dd.intMora)}</span>`), fila('Seguros', `<span class="dato">${money(dd.seguros)}</span>`),
      fila('Otros conceptos', `<span class="dato">${money(dd.otros)}</span>`), `<div class="od-f od-tot"><span>Total de la obligación</span><b class="dato">${money(deudaTotal(o))}</b></div>`,
      obPagada(o) ? '<div class="mini" style="margin-top:4px">Obligación pagada: no queda deuda pendiente.</div>' : '']); })()}
    ${grupo('Mora', [fila('Días de mora', num(d)), fila('Franja de días', esc(franjaDiasCliente(d))), fila('Años de mora', String(aniosMora(d)).replace('.',',')),
      fila('Franja de años', esc(franjaAniosCliente(d))), fila('Franja de saldo', esc(franjaSaldoCliente(o.saldo)))])}
    ${grupoJudicial(o, grupo, fila)}
    ${grupoCentrales(o, grupo, fila)}
    ${grupoPagare(o, grupo, fila)}
    ${o.pagaduria ? grupo('Pagaduría (libranza)', [fila('Pagaduría', esc(o.pagaduria)), fila('Sector', esc(o.sector||'')), fila('Subsector', esc(o.subsector||''))]) : ''}
  </div>
  <p class="mini" style="margin-top:8px">Los pagos se aplican a capital mientras la directora define la regla de intereses. Los cortes de las franjas más bajas son supuesto, por confirmar.</p>`;
}

/* filas de correos o direcciones activos en la ficha (bloque 2) */
function filasDato(t, campo){
  const act = datosActivos(t, campo), ic = campo==='email' ? 'correo' : 'casa', ced = t.ced;
  if(!act.length) return `<div class="contacto-f">${svg(ic,15)} <span class="neg">${campo==='email' ? 'Sin correo activo' : 'Sin dirección activa'}</span>${campo==='direccion' ? ` · ${esc(t.ciudad)}` : ''}</div>`;
  return act.map(x=>`<div class="contacto-f ${x.principal ? '' : 'dato-adic'}">${svg(ic,15)} <span>${esc(x.v)}${campo==='direccion' && x.principal ? ` · ${esc(t.ciudad)}` : ''} <small class="tel-tipo">${esc(x.tipo || '')}</small>${x.principal && act.length > 1 ? ' <small class="bdg bdg-gris">Principal</small>' : ''}${confirmadoTxt(t, campo, x.v)}</span>
    ${puedeGestionar() ? `${!x.principal ? `<button class="btn-link dato-pp" onclick="hacerPrincipal('${jsq(ced)}','${jsq(campo)}',${x.idx})">Hacer principal</button>` : ''}<button class="dato-baja" onclick="abrirBajaDato('${jsq(ced)}','${jsq(campo)}',${x.idx})" title="Ya no sirve" aria-label="Dar de baja">${svg('x',12)}</button>` : ''}</div>`).join('');
}

/* ---------------------------------------------------------------- PROCESO JUDICIAL EN LA FICHA (bloque 3, 2026-10-21) */
function grupoJudicial(o, grupo, fila){
  const pj = procesoJud(o), puede = puedeGestionar();
  if(!pj) return grupo('Proceso judicial', [fila('Judicialización', 'No'), puede && enMarcador(o) && !o.esp && alcance()(o) ? `<button class="btn btn-sec btn-xs" style="margin-top:6px" onclick="abrirProcesoJud('${jsq(o.id)}')">${svg('balanza')} Registrar proceso judicial</button>` : '']);
  return grupo('Proceso judicial', [fila('Judicialización', 'Sí'), fila('Tipo de proceso', esc(pj.tipo)), fila('Etapa', `<span class="${pj.terminado ? 'mini' : ''}">${esc(pj.etapa)}</span>`),
    fila('Radicado', pj.radicado ? `<span class="dato">${esc(pj.radicado)}</span>` : '—'), fila('Juzgado', esc(`${pj.juzgadoNum||''} ${pj.juzgadoTipo}`.trim())), fila('Ciudad del juzgado', esc(pj.juzgadoCiudad||'—')),
    fila('Abogado apoderado', pj.abogado ? esc(pj.abogado) + (pj.firma ? `<div class="mini">${esc(pj.firma)}</div>` : '') : 'Sin registrar'), fila('Contacto del abogado', `${esc(pj.abogadoTel||'')}<div class="mini">${esc(pj.abogadoCorreo||'')}</div>`),
    fila('Presentación de la demanda', pj.fDemanda ? fecha(pj.fDemanda) : '—'), fila('Última actuación', pj.fUltAct ? fecha(pj.fUltAct) : '—'),
    pj.acts.length ? `<div class="mini" style="margin-top:4px">${pj.acts.length} actuación(es) registrada(s): ${pj.acts.slice(-3).reverse().map(a=>`${fecha(a.fecha)} · ${esc(a.etapa)}`).join(' · ')}</div>` : '',
    puede && !pj.terminado && alcance()(o) ? `<button class="btn btn-sec btn-xs" style="margin-top:6px" onclick="abrirActuacion('${jsq(o.id)}')">${svg('mas')} Registrar actuación</button>` : pj.terminado ? '<div class="mini" style="margin-top:4px">Proceso terminado: no admite más actuaciones.</div>' : '']);
}
function abrirActuacion(obId){
  if(!puedeGestionar()) return toast('err','Sin permiso','Tu perfil solo consulta.');
  const o = ob(obId), pj = procesoJud(o); if(!pj) return;
  modal(`<div class="modal-h"><div><h3>Registrar actuación judicial</h3><p>${o.id} · radicado ${esc(pj.radicado||'sin registrar')} · etapa actual: ${esc(pj.etapa)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo"><label>Nueva etapa *</label><select class="inp" id="jaEt">${ETAPAS_JUD.map(e=>`<option ${e===pj.etapa?'selected':''}>${esc(e)}</option>`).join('')}</select></div>
      <div class="campo"><label>Fecha de la actuación *</label><input class="inp" type="date" id="jaF" value="${iso(HOY)}" max="${iso(HOY)}" min="${pj.fDemanda||''}"></div>
      <div class="campo span2"><label>Detalle *</label><textarea class="inp" id="jaN" rows="2" placeholder="Ej.: el juzgado aprobó la liquidación del crédito"></textarea></div></div>
      <p class="mini" style="margin-top:8px">El catálogo de etapas es un supuesto por confirmar con la directora.</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarActuacion('${jsq(obId)}')">${svg('check')} Guardar actuación</button></div>`);
}
function guardarActuacion(obId){
  if(!puedeGestionar()) return toast('err','Sin permiso');
  const o = ob(obId), pj = procesoJud(o); if(!pj) return cerrarModal();
  if(!alcance()(o)) return toast('err','Sin permiso','La obligación no está en tu cartera.');
  if(pj.terminado) return toast('err','Proceso terminado','No admite más actuaciones.');
  const etapa = $('#jaEt').value, f = $('#jaF').value, nota = $('#jaN').value.trim();
  if(!ETAPAS_JUD.includes(etapa)) return toast('err','Etapa no válida');
  if(!f) return toast('err','Escribe la fecha de la actuación');
  if(f > iso(HOY)) return toast('err','Fecha no válida','No puede ser futura.');
  if(pj.fDemanda && f < pj.fDemanda) return toast('err','Fecha no válida','No puede ser anterior a la presentación de la demanda.');
  if(!nota) return toast('err','Escribe el detalle de la actuación');
  (o.judAct ||= []).push({etapa, fecha:f, nota, ts:ahora(), u:SES.id});
  auditar(SES.id, 'Actuación judicial', `${o.id} · ${pj.radicado} · ${etapa} · ${f}`); guardar(); cerrarModal(); render();   // no es una gestión de cobro: va al historial como evento jurídico
  toast('ok','Actuación registrada', `${etapa} · ${fecha(f)}`);
}
function abrirProcesoJud(obId){
  if(!puedeGestionar()) return toast('err','Sin permiso','Tu perfil solo consulta.');
  const o = ob(obId), t = tit(o.ced);
  modal(`<div class="modal-h"><div><h3>Registrar proceso judicial</h3><p>${o.id} · ${esc(o.banco)} · saldo ${money(o.saldo)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo"><label>Tipo de proceso *</label><select class="inp" id="jpTipo">${TIPOS_PROCESO.map(x=>`<option>${x}</option>`).join('')}</select></div>
      <div class="campo"><label>Etapa *</label><select class="inp" id="jpEt">${ETAPAS_JUD.slice(0, -3).map(x=>`<option>${x}</option>`).join('')}</select></div>
      <div class="campo"><label>Número de radicado</label><input class="inp" id="jpRad" placeholder="2026-00123"></div>
      <div class="campo"><label>Fecha de presentación de la demanda</label><input class="inp" type="date" id="jpFD" max="${iso(HOY)}" min="${o.fDesembolso||''}"></div>
      <div class="campo"><label>Número del juzgado</label><input class="inp" id="jpJN" placeholder="006"></div>
      <div class="campo"><label>Tipo de juzgado *</label><select class="inp" id="jpJT">${TIPOS_JUZGADO.map(x=>`<option>${x}</option>`).join('')}</select></div>
      <div class="campo"><label>Ciudad del juzgado</label><input class="inp" id="jpJC" value="${esc(t?.ciudad||'')}"></div>
      <div class="campo"><label>Abogado apoderado</label><input class="inp" id="jpAb"></div>
      <div class="campo"><label>Teléfono del abogado</label><input class="inp" id="jpAT" placeholder="3001234567"></div>
      <div class="campo"><label>Correo del abogado</label><input class="inp" id="jpAC" placeholder="abogado@firma.com"></div></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarProcesoJud('${jsq(obId)}')">${svg('check')} Registrar</button></div>`, 'lg');
}
function guardarProcesoJud(obId){
  if(!puedeGestionar()) return toast('err','Sin permiso');
  const o = ob(obId); if(procesoJud(o)) return cerrarModal();
  if(!enMarcador(o) || o.esp) return toast('err','No se puede registrar','La obligación está pagada, devuelta o en un estado especial.');
  if(!alcance()(o)) return toast('err','Sin permiso','La obligación no está en tu cartera.');
  const v = id => ($('#'+id)?.value||'').trim(), telRaw = v('jpAT'), d = {tipo:v('jpTipo'), etapa:v('jpEt'), radicado:v('jpRad'), fDemanda:v('jpFD'), juzgadoNum:v('jpJN'), juzgadoTipo:v('jpJT'), juzgadoCiudad:v('jpJC'),
    abogado:v('jpAb'), abogadoTel:telRaw.replace(/[\s.-]/g,''), abogadoCorreo:v('jpAC'), firma:''};
  if(!TIPOS_PROCESO.includes(d.tipo) || !ETAPAS_JUD.includes(d.etapa) || !TIPOS_JUZGADO.includes(d.juzgadoTipo)) return toast('err','Dato no válido');
  if(d.radicado && !/^\d{4}-\d{2,6}(-\d{1,3})?$/.test(d.radicado)) return toast('err','Radicado no válido','Formato: año y número, por ejemplo 2026-00123 o 2019-00174-01.');
  if(d.juzgadoNum && !/^\d{1,3}$/.test(d.juzgadoNum)) return toast('err','Número de juzgado no válido','De 1 a 3 dígitos.');
  if(d.fDemanda && d.fDemanda > iso(HOY)) return toast('err','Fecha no válida','La demanda no puede tener fecha futura.');
  if(d.fDemanda && o.fDesembolso && d.fDemanda < o.fDesembolso) return toast('err','Fecha no válida','La demanda no puede ser anterior al desembolso del crédito.');
  if(d.abogadoTel && !/^\d{7,10}$/.test(d.abogadoTel)) return toast('err','Teléfono del abogado no válido','De 7 a 10 dígitos, sin letras.');
  if(d.abogadoCorreo && !/^[^\s@'"<>`]+@[^\s@'"<>`]+\.[^\s@'"<>`]{2,}$/.test(d.abogadoCorreo)) return toast('err','Correo del abogado no válido');
  d.fUltAct = d.fDemanda || iso(HOY); d.registradoPor = SES.id; d.ts = ahora(); o.judManual = d;
  auditar(SES.id, 'Proceso judicial', `${o.id} · ${d.radicado} · ${d.etapa}`); guardar(); cerrarModal(); render();
  toast('ok','Proceso judicial registrado', d.radicado);
}

/* ---------------------------------------------------------------- CESIÓN Y CENTRALES EN LA FICHA (bloque 4, 2026-10-21)
   Editan la dirección y el coordinador (SUPUESTO: el reporte a centrales es delicado; por confirmar con la directora). */
const puedeCentrales = () => ['direccion','coordinador'].includes(SES?.rol);
function grupoCentrales(o, grupo, fila){
  const c = centralesDe(o), si = v => v ? 'Sí' : 'No';
  return grupo('Cesión y centrales de riesgo', [fila('Notificación de la cesión', esc(c.notifCesion||'—')), fila('Autorización de centrales', si(c.autCentrales)),
    fila('Pagaré recibido', si(c.pagareRecibido)), fila('Autorización de reporte', si(c.autReporte)), fila('Notificación previa al reporte', si(c.notifPrevia)),
    fila('Altura de mora', esc(c.alturaMora)), `<div class="od-f od-tot"><span>¿Se puede reportar?</span><b class="${c.sePuedeReportar ? 'pos' : ''}">${si(c.sePuedeReportar)}</b></div>`,
    fila('Reportado en centrales', si(c.reportado)), fila('Central de riesgo', esc(c.central||'Ninguna')),
    c.codDatacredito ? fila('Código Datacrédito', `<span class="dato">${esc(c.codDatacredito)}</span>`) : '', c.codTransunion ? fila('Código TransUnion', `<span class="dato">${esc(c.codTransunion)}</span>`) : '',
    c.alertas.length ? `<div class="cent-al">${c.alertas.map(a=>`<div>${svg('alerta',12)} ${esc(a)}</div>`).join('')}</div>` : '',
    puedeCentrales() && alcance()(o) ? `<button class="btn btn-sec btn-xs" style="margin-top:6px" onclick="abrirCentrales('${jsq(o.id)}')">${svg('engranaje')} Actualizar cesión y centrales</button>` : '',
    (o.centHist||[]).length ? `<div class="mini" style="margin-top:4px">${o.centHist.length} cambio(s) registrado(s); el último: ${fechaHora(o.centHist[o.centHist.length-1].ts)}</div>` : '']);
}
const CAMPOS_CENT = [['notifCesion','Notificación de la cesión'],['autCentrales','Autorización de centrales'],['pagareRecibido','Pagaré recibido'],['autReporte','Autorización de reporte'],
  ['notifPrevia','Notificación previa al reporte'],['reportado','Reportado en centrales'],['central','Central de riesgo'],['codDatacredito','Código Datacrédito'],['codTransunion','Código TransUnion']];
function abrirCentrales(obId){
  if(!puedeCentrales()) return toast('err','Sin permiso','Solo la dirección y el coordinador actualizan centrales.');
  if(!alcance()(ob(obId))) return toast('err','Sin permiso','La obligación no está en tu cartera.');
  const o = ob(obId), c = centralesDe(o), sn = (id, v) => `<select class="inp" id="${id}"><option value="1" ${v?'selected':''}>Sí</option><option value="0" ${v?'':'selected'}>No</option></select>`;
  modal(`<div class="modal-h"><div><h3>Cesión y centrales de riesgo</h3><p>${o.id} · ${esc(o.banco)} · ${esc(c.alturaMora)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo"><label>Notificación de la cesión</label><select class="inp" id="ceNC">${['Notificado','No notificado'].map(x=>`<option ${c.notifCesion===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="campo"><label>Autorización de centrales</label>${sn('ceAC', c.autCentrales)}</div>
      <div class="campo"><label>Pagaré recibido</label>${sn('cePR', c.pagareRecibido)}</div>
      <div class="campo"><label>Autorización de reporte</label>${sn('ceAR', c.autReporte)}</div>
      <div class="campo"><label>Notificación previa al reporte</label>${sn('ceNP', c.notifPrevia)}</div>
      <div class="campo"><label>Reportado en centrales</label>${sn('ceRE', c.reportado)}</div>
      <div class="campo"><label>Central de riesgo</label><select class="inp" id="ceCE">${CENTRALES.map(x=>`<option ${c.central===x?'selected':''}>${x}</option>`).join('')}</select></div>
      <div class="campo"><label>Código Datacrédito</label><input class="inp" id="ceCD" value="${esc(c.codDatacredito||'')}"></div>
      <div class="campo"><label>Código TransUnion</label><input class="inp" id="ceCT" value="${esc(c.codTransunion||'')}"></div></div>
      <p class="mini" style="margin-top:8px">Regla para reportar (supuesto por confirmar): autorización de reporte + notificación previa + mora de menos de 8 años.</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarCentrales('${jsq(obId)}')">${svg('check')} Guardar</button></div>`, 'lg');
}
function guardarCentrales(obId){
  if(!puedeCentrales()) return toast('err','Sin permiso');
  const o = ob(obId); if(!alcance()(o)) return toast('err','Sin permiso','La obligación no está en tu cartera.');
  const antes = centralesDe(o), b = id => $('#'+id).value === '1';
  const d = {notifCesion:$('#ceNC').value, autCentrales:b('ceAC'), pagareRecibido:b('cePR'), autReporte:b('ceAR'), notifPrevia:b('ceNP'), reportado:b('ceRE'), central:$('#ceCE').value,
    codDatacredito:$('#ceCD').value.trim(), codTransunion:$('#ceCT').value.trim()};
  if(!['Notificado','No notificado'].includes(d.notifCesion) || !CENTRALES.includes(d.central)) return toast('err','Dato no válido');
  if(d.reportado && d.central === 'Ninguna') return toast('err','Falta la central','Si está reportado, elige en qué central.');
  if(!d.reportado && d.central !== 'Ninguna') return toast('err','Revisa la central','Si no está reportado, la central debe ser "Ninguna".');
  const usaDC = ['Datacrédito','Ambas'].includes(d.central), usaTU = ['TransUnion','Ambas'].includes(d.central);
  if(!usaDC) d.codDatacredito = ''; if(!usaTU) d.codTransunion = '';      // el código solo existe si está reportado en esa central
  for(const k of ['codDatacredito','codTransunion']) if(d[k] && !/^\d{6,24}$/.test(d[k])) return toast('err','Código no válido','Solo dígitos, de 6 a 24.');
  if((usaDC && !d.codDatacredito) || (usaTU && !d.codTransunion)) return toast('err','Falta el código', `Escribe el código de ${usaDC && !d.codDatacredito ? 'Datacrédito' : 'TransUnion'}.`);
  const cuenta = c => c==='Ambas' ? 2 : c==='Ninguna' ? 0 : 1, amplia = d.reportado && (!antes.reportado || cuenta(d.central) > cuenta(antes.central) || (cuenta(d.central)===1 && d.central!==antes.central));
  if(amplia){ const sim = centralesDe({...o, centManual:{...(o.centManual||{}), ...d}});   // reporte nuevo o en otra central: con requisitos
    if(!sim.sePuedeReportar) return toast('err','No se puede reportar', enMarcador(o) ? 'Faltan requisitos: autorización de reporte, notificación previa y mora de menos de 8 años.' : 'La obligación está pagada, devuelta o en un estado especial.'); }
  const ts = ahora(), cambios = CAMPOS_CENT.filter(([k])=>String(antes[k]??'') !== String(d[k]??''));
  if(!cambios.length) return cerrarModal();
  const base = o.centBase || {}, man = {...(o.centManual||{})};          // se guarda solo lo que difiere del dato de base (ahorra espacio)
  for(const [k] of CAMPOS_CENT){ if(String(base[k]??'') === String(d[k]??'')) delete man[k]; else man[k] = d[k]; }
  o.centManual = man;
  (o.centHist ||= []).push(...cambios.map(([k, nom])=>({campo:nom, antes:antes[k], despues:d[k], ts, u:SES.id})));
  auditar(SES.id, 'Cesión y centrales', `${o.id} · ${cambios.map(([,n])=>n).join(', ')}`); guardar(); cerrarModal(); render();
  toast('ok','Cesión y centrales actualizadas', `${cambios.length} cambio(s)`);
}

/* ---------------------------------------------------------------- PAGARÉ Y GARANTÍAS EN LA FICHA (bloque 5, 2026-10-21)
   Editan la dirección y el coordinador, como cesión y centrales (supuesto). */
function grupoPagare(o, grupo, fila){
  const p = pagareDe(o), si = v => v ? 'Sí' : 'No', cd = p.codeudor;
  return grupo('Pagaré y garantías', [fila('Pagaré', si(p.tiene)),
    p.tiene ? fila('Tipo de pagaré', esc(p.tipo||'—')) : '',
    p.tiene && p.tipo === 'Físico' ? fila('Código del pagaré', `<span class="dato">${esc(p.codigoFisico||'—')}</span>`) : '', p.tiene && p.tipo === 'Físico' ? fila('Custodio', esc(p.custodioFisico||'—')) : '',
    p.tiene && p.tipo === 'Desmaterializado' ? fila('Código desmaterializado', `<span class="dato">${esc(p.codigoDesm||'—')}</span>`) : '', p.tiene && p.tipo === 'Desmaterializado' ? fila('Custodio', esc(p.custodioDesm||'—')) : '',
    p.tiene ? fila('Carta de instrucciones', si(p.carta)) : '', p.tiene ? fila('Endoso', si(p.endoso) + (p.codEndoso ? ` · <span class="dato">${esc(p.codEndoso)}</span>` : '')) : '',
    fila('Codeudor', cd ? `${esc(cd.nombre)}<div class="mini">${esc(cd.tipoDoc||'CC')} ${esc(cd.ced)}</div>` : 'No'),
    cd ? fila('Contacto del codeudor', `${esc(cd.tel||'—')}<div class="mini">${esc(cd.correo||'')}</div>`) : '',
    fila('Otra garantía', esc(p.otraGarantia || 'No')),
    puedeCentrales() && alcance()(o) ? `<button class="btn btn-sec btn-xs" style="margin-top:6px" onclick="abrirPagare('${jsq(o.id)}')">${svg('engranaje')} Actualizar pagaré y garantías</button>` : '',
    (o.pagHist||[]).length ? `<div class="mini" style="margin-top:4px">${o.pagHist.length} cambio(s) registrado(s); el último: ${fechaHora(o.pagHist[o.pagHist.length-1].ts)}</div>` : '']);
}
function abrirPagare(obId){
  if(!puedeCentrales()) return toast('err','Sin permiso','Solo la dirección y el coordinador actualizan el pagaré.');
  const o = ob(obId); if(!alcance()(o)) return toast('err','Sin permiso','La obligación no está en tu cartera.');
  const p = pagareDe(o), raw = {...(o.pagBase||{}), ...(o.pagManual||{})}, cd = p.codeudor || {}, sn = (id, v) => `<select class="inp" id="${id}"><option value="1" ${v?'selected':''}>Sí</option><option value="0" ${v?'':'selected'}>No</option></select>`;
  modal(`<div class="modal-h"><div><h3>Pagaré y garantías</h3><p>${o.id} · ${esc(o.banco)} · ${esc(o.producto)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo"><label>Pagaré recibido</label>${sn('pgTiene', p.tiene)}<span class="mini">Es el mismo dato de cesión y centrales. Con "No" se conservan los datos de abajo, pero no se muestran.</span></div>
      <div class="campo"><label>Tipo de pagaré</label><select class="inp" id="pgTipo">${TIPOS_PAGARE.map(x=>`<option ${(raw.tipo||'Físico')===x?'selected':''}>${x}</option>`).join('')}</select><span class="mini">Si cambias el tipo, escribe el código y el custodio del tipo nuevo.</span></div>
      <div class="campo"><label>Código del pagaré</label><input class="inp" id="pgCod" value="${esc((raw.tipo==='Desmaterializado' ? raw.codigoDesm : raw.codigoFisico) || '')}"></div>
      <div class="campo"><label>Custodio</label><input class="inp" id="pgCus" value="${esc((raw.tipo==='Desmaterializado' ? raw.custodioDesm : raw.custodioFisico) || '')}"></div>
      <div class="campo"><label>Carta de instrucciones</label>${sn('pgCarta', raw.carta)}</div>
      <div class="campo"><label>Endoso</label>${sn('pgEnd', raw.endoso)}</div>
      <div class="campo"><label>Código del endoso (solo pagaré físico)</label><input class="inp" id="pgCodEnd" value="${esc(raw.codEndoso||'')}"></div>
      <div class="campo"><label>Otra garantía</label><input class="inp" id="pgOtra" value="${esc(p.otraGarantia||'')}" placeholder="Ej.: prenda sobre el vehículo"></div>
      <div class="campo span2"><label>Codeudor</label><div class="mini">Déjalo vacío si no hay codeudor.</div></div>
      <div class="campo"><label>Documento del codeudor</label><div class="fila" style="gap:6px;flex-wrap:nowrap"><select class="inp" id="pgCdTd" style="max-width:80px">${['CC','CE','PA'].map(x=>`<option ${(cd.tipoDoc||'CC')===x?'selected':''}>${x}</option>`).join('')}</select><input class="inp" id="pgCdCed" value="${esc(cd.ced||'')}"></div></div>
      <div class="campo"><label>Nombre del codeudor</label><input class="inp" id="pgCdNom" value="${esc(cd.nombre||'')}"></div>
      <div class="campo"><label>Teléfono del codeudor</label><input class="inp" id="pgCdTel" value="${esc(cd.tel||'')}"></div>
      <div class="campo"><label>Correo del codeudor</label><input class="inp" id="pgCdCor" value="${esc(cd.correo||'')}"></div></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarPagare('${jsq(obId)}')">${svg('check')} Guardar</button></div>`, 'lg');
}
function guardarPagare(obId){
  if(!puedeCentrales()) return toast('err','Sin permiso');
  const o = ob(obId); if(!alcance()(o)) return toast('err','Sin permiso','La obligación no está en tu cartera.');
  const v = id => ($('#'+id)?.value||'').trim(), b = id => $('#'+id).value === '1', antes = pagareDe(o);
  const tiene = b('pgTiene'), tipo = v('pgTipo'), cod = v('pgCod'), cus = v('pgCus');
  if(!TIPOS_PAGARE.includes(tipo)) return toast('err','Tipo de pagaré no válido');
  if(tiene && cod && !/^[A-Za-z0-9-]{4,24}$/.test(cod)) return toast('err','Código del pagaré no válido','Letras, números y guiones, de 4 a 24.');
  const codEnd = b('pgEnd') && tipo === 'Físico' ? v('pgCodEnd') : '';          // endoso en No o desmaterializado: sin código de endoso físico
  if(codEnd && !/^[A-Za-z0-9-]{3,24}$/.test(codEnd)) return toast('err','Código del endoso no válido');
  const raw = {...(o.pagBase||{}), ...(o.pagManual||{})}, tipoAntes = raw.tipo || 'Físico';
  let codN = cod, cusN = cus;
  if(tipo !== tipoAntes){ const codViejo = tipoAntes==='Desmaterializado' ? raw.codigoDesm : raw.codigoFisico, cusViejo = tipoAntes==='Desmaterializado' ? raw.custodioDesm : raw.custodioFisico;
    if(cod && cod === codViejo) codN = ''; if(cus && cus === cusViejo) cusN = ''; }   // el código y el custodio del tipo anterior no pasan al nuevo
  const ced = v('pgCdCed').replace(/[.\s]/g,''), nom = v('pgCdNom'), tel = v('pgCdTel').replace(/[\s.-]/g,''), cor = v('pgCdCor');
  let codeudor = null;
  if(ced || nom || tel || cor){
    if(!/^\d{5,12}$/.test(ced)) return toast('err','Cédula del codeudor no válida','De 5 a 12 dígitos.');
    if(!nom) return toast('err','Falta el nombre del codeudor');
    if(ced === o.ced) return toast('err','El codeudor no puede ser el mismo titular');
    if(IX.tit[ced]) toast('warn','Atención', 'El codeudor también es titular en la cartera.');   // puede pasar (p. ej., cónyuges): se avisa, no se bloquea
    if(tel && !/^\d{7,10}$/.test(tel)) return toast('err','Teléfono del codeudor no válido','De 7 a 10 dígitos, sin letras.');
    if(cor && !/^[^\s@'"<>`]+@[^\s@'"<>`]+\.[^\s@'"<>`]{2,}$/.test(cor)) return toast('err','Correo del codeudor no válido');
    codeudor = {tipoDoc: ['CC','CE','PA'].includes(v('pgCdTd')) ? v('pgCdTd') : 'CC', ced, nombre:nom, tel, correo:cor};
  }
  const d = {tipo, carta: b('pgCarta'), endoso: b('pgEnd'), codEndoso: codEnd, otraGarantia: v('pgOtra'), codeudor,
    codigoFisico: tipo==='Físico' ? codN : '', custodioFisico: tipo==='Físico' ? cusN : '', codigoDesm: tipo==='Desmaterializado' ? codN : '', custodioDesm: tipo==='Desmaterializado' ? cusN : ''};
  const ts = ahora(), cambios = [];
  if(antes.tiene !== tiene){                                                    // el pagaré recibido es el dato de cesión y centrales
    const base = o.centBase || {}, man = {...(o.centManual||{})};
    if(!!base.pagareRecibido === tiene) delete man.pagareRecibido; else man.pagareRecibido = tiene; o.centManual = man;
    (o.centHist ||= []).push({campo:'Pagaré recibido', antes:antes.tiene, despues:tiene, ts, u:SES.id}); cambios.push(['Pagaré recibido', antes.tiene ? 'Sí' : 'No', tiene ? 'Sí' : 'No']); }
  const nombres = {tipo:'Tipo de pagaré', codigoFisico:'Código del pagaré', custodioFisico:'Custodio', codigoDesm:'Código desmaterializado', custodioDesm:'Custodio desmaterializado',
    carta:'Carta de instrucciones', endoso:'Endoso', codEndoso:'Código del endoso', otraGarantia:'Otra garantía', codeudor:'Codeudor'};
  const txt = x => x && typeof x === 'object' ? `${x.nombre} (${x.ced})` : x === true ? 'Sí' : x === false ? 'No' : (x || '—');
  const actual = {...(o.pagBase||{}), ...(o.pagManual||{})}, base = o.pagBase || {}, man = {...(o.pagManual||{})};
  const norm = x => x === undefined || x === null || x === '' || x === false ? null : x;           // vacío, nulo y "no" valen lo mismo
  const igual = (a, z) => JSON.stringify(norm(a)) === JSON.stringify(norm(z));
  for(const k of Object.keys(nombres)){
    if(!tiene && ['tipo','codigoFisico','custodioFisico','codigoDesm','custodioDesm','carta','endoso','codEndoso'].includes(k)) continue;   // con pagaré en No se conservan sus datos
    const nuevo = d[k], viejo = actual[k];
    if(!igual(viejo, nuevo)) cambios.push([nombres[k], txt(viejo), txt(nuevo)]);
    if(igual(base[k], nuevo)) delete man[k]; else man[k] = nuevo;
  }
  if(!cambios.length) return cerrarModal();
  o.pagManual = man;
  (o.pagHist ||= []).push(...cambios.map(([campo, a, z])=>({campo, antes:a, despues:z, ts, u:SES.id})));   // incluye "Pagaré recibido" (también queda en centrales)
  auditar(SES.id, 'Pagaré y garantías', `${o.id} · ${cambios.map(c=>c[0]).join(', ')}`); guardar(); cerrarModal(); render();
  toast('ok','Pagaré y garantías actualizados', `${cambios.length} cambio(s)`);
}
