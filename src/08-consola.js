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
const FILTROS_COLA = [['prioridad','Prioridad', x=>x.prio>=70], ['agenda','Agenda y promesas', x=>x.prio>=80 && x.prio<100 && x.ic!=='calendario'], ['promo','SMS promo', x=>!!x.promo], ['todos','Todos', ()=>true]];
function filtrarCola(cola){
  const f = (FILTROS_COLA.find(x=>x[0]===(R.colaF||'prioridad')) || FILTROS_COLA[0])[2], q = (R.colaQ||'').toLowerCase().trim();
  return cola.filter(f).filter(x=>!q || x.o.ced.includes(q) || tit(x.o.ced).nombre.toLowerCase().includes(q));
}
function itemsCola(lista){
  if(!lista.length) return `<div class="vacio" style="padding:24px 10px">${svg('check',28)}<div><b>Nada pendiente aquí</b></div><div class="mini">Prueba con el filtro "Todos".</div></div>`;
  return lista.slice(0, 200).map((x,i)=>{ const t = tit(x.o.ced);
    return `<button class="cola-it ${R.sel===x.o.ced?'on':''} ${gestionadoHoy(x.o.ced)?'hecha':''}" style="--i:${i};--c:var(--${x.col==='gris'?'tenue':x.col})" onclick="selTitular('${x.o.ced}')" data-ced="${x.o.ced}">
      <div class="n"><span>${esc(t.nombre)}</span><b>${money(x.saldo)}</b></div>
      <div class="r"><i></i>${esc(x.razon)}${x.n>1?` · ${x.n} obligaciones`:''}</div></button>`; }).join('');
}
function resultadosBusqueda(q){
  const f = alcance();
  if(q.length < 3) return unico([R.sel, ...(R.recientes||[])].filter(Boolean)).map(c=>({o:(IX.obsDe[c]||[])[0], saldo:saldoTitular(c), razon:'Consultado recientemente', col:'gris', n:(IX.obsDe[c]||[]).length})).filter(x=>x.o);
  const ceds = unico(S.obligaciones.filter(o=>f(o) && (o.ced.includes(q) || o.id.toLowerCase()===q || tit(o.ced).nombre.toLowerCase().includes(q))).map(o=>o.ced)).slice(0, 60);
  return ceds.map(c=>({o:IX.obsDe[c][0], saldo:saldoTitular(c), razon:`${IX.obsDe[c].length} obligación(es) · ${tipoCartera(c)}`, col:'azul', n:IX.obsDe[c].length}));
}
function buscarCola(v){
  R.colaQ = v; const cola = colaConsola();
  $('#colaL').innerHTML = itemsCola(cola ? filtrarCola(cola) : resultadosBusqueda(v.toLowerCase().trim()));
}
function selTitular(ced){
  const sc = $('#colaL')?.scrollTop || 0;
  R.sel = ced; R.tab = null; G = {ced}; detenerLlamada();
  R.recientes = unico([ced, ...(R.recientes||[])]).slice(0, 8);
  R._post = () => { const l = $('#colaL'); if(l) l.scrollTop = sc; };
  render(); scrollTo({top:0, behavior:'instant'});
}

/* ---------------------------------------------------------------- pantalla */
VISTAS.gestion = function(){
  const cola = colaConsola(), q = (R.colaQ||'').toLowerCase().trim();
  const lista = cola ? filtrarCola(cola) : resultadosBusqueda(q);
  if(!R.sel && lista.length) R.sel = lista[0].o.ced;
  if(G.ced !== R.sel) G = {ced:R.sel};
  if(R.sel) R.recientes = unico([R.sel, ...(R.recientes||[])]).slice(0, 8);
  const titulo = SES.rol==='asesor' ? 'Gestión de cobro' : SES.rol==='coordinador' ? 'Gestión de cobro · '+esc(casa(SES.casa).nombre) : 'Consultar titular';
  head(titulo, cola ? 'Elige a quién llamar en tu cartera y registra la gestión con "Ingresar gestión"' : 'Busca por cédula, nombre u obligación');
  return `${cola ? jornada(cola) : ''}
  <div class="consola">
    <aside class="cola">
      <div class="cola-h"><h3>${cola ? (SES.rol==='asesor' ? 'Mi cartera' : 'Cartera de la casa') : 'Titulares'} <span>${cola ? num(cola.length)+' titulares' : ''}</span></h3>
        ${cola ? `<div class="cola-f">${FILTROS_COLA.map(([k,t,f])=>`<button class="${(R.colaF||'prioridad')===k?'on':''}" onclick="R.colaF='${k}';render()">${t}<em>${cola.filter(f).length}</em></button>`).join('')}</div>` : ''}
        <div class="buscador"><span>${svg('buscar')}</span><input class="inp" id="colaQ" placeholder="${cola?'Buscar en mi cartera':'Cédula, nombre u obligación'}" value="${esc(R.colaQ||'')}" oninput="buscarCola(this.value)"></div></div>
      <div class="cola-l" id="colaL">${itemsCola(lista)}</div>
    </aside>
    <section style="min-width:0">${R.sel ? fichaCentro(R.sel) : card('Sin titular', '', vacio('Elige un titular de la lista', cola ? '' : 'Escribe al menos 3 caracteres para buscar.'))}</section>
  </div>`;
};
VISTAS.cliente = () => { R.vista = 'gestion'; return VISTAS.gestion(); };
VISTAS.bandeja = () => { R.vista = 'gestion'; return VISTAS.gestion(); };

function jornada(cola){
  const hoy = iso(HOY), ases = SES.rol==='asesor' ? [SES.id] : S.usuarios.filter(u=>u.rol==='asesor' && u.casa===SES.casa).map(u=>u.id);
  const gs = S.gestiones.filter(g=>ases.includes(g.u) && iso(g.ts)===hoy), dir = gs.filter(esContactoDirecto).length;
  const acs = S.acuerdos.filter(a=>ases.includes(a.u) && iso(a.ts)===hoy), metaDia = 40*ases.length;
  const rec = recaudoPeriodo(PER_ACTUAL, p=>ases.includes(p.asesor)), metaMes = SES.rol==='asesor' ? metaDe(PER_ACTUAL, SES.casa)/Math.max(1, S.usuarios.filter(u=>u.rol==='asesor' && u.casa===SES.casa).length) : metaDe(PER_ACTUAL, SES.casa);
  const pend = cola.filter(x=>x.prio>=70 && !gestionadoHoy(x.o.ced)).length;
  return `<div class="jornada">
    <div class="jor" style="--i:0">${svg('telefono')}<div><b>${num(gs.length)}</b> <span>de ${num(metaDia)} gestiones hoy</span>${barra(gs.length/metaDia*100,'var(--menta)',.3)}</div></div>
    <div class="jor" style="--i:1;--c:var(--azul)">${svg('persona')}<div><b>${num(dir)}</b> <span>contactos directos · ${pct(gs.length?dir/gs.length*100:0,0)}</span></div></div>
    <div class="jor" style="--i:2">${svg('acuerdo')}<div><b>${num(acs.length)}</b> <span>acuerdos hoy · ${money(sum(acs,a=>a.valor))}</span></div></div>
    <div class="jor" style="--i:3">${svg('recaudo')}<div><b>${money(rec)}</b> <span>recaudo del mes · ${pct(metaMes?rec/metaMes*100:0,0)} de la meta</span></div></div>
    <div class="jor" style="--i:4;--c:var(--fucsia)">${svg('alerta')}<div><b>${num(pend)}</b> <span>prioridades sin gestionar hoy</span></div></div>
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
  const tabs = [['historial',`Histórico de gestiones (${obs.flatMap(o=>gestionesDe(o.id)).length})`],['acuerdos',`Acuerdos (${obs.flatMap(o=>acuerdosDe(o.id)).length})`],['pagos',`Pagos (${obs.flatMap(o=>IX.pagDe[o.id]||[]).length})`],['contacto','Terceros']];
  const cuerpo = tab==='acuerdos' ? panelAcuerdos(obs) : tab==='pagos' ? panelPagos(ced, obs) : tab==='contacto' ? panelContacto(t) : panelHistorial(obs);
  const bloque = (et, val, sub='') => `<div class="fb"><span class="fb-l">${et}</span><span class="fb-v">${val}</span>${sub?`<span class="fb-s">${sub}</span>`:''}</div>`;
  return `
  <div class="card fcli"><div class="card-b">
    <div class="fcli-top">
      <div class="ficha-av">${iniciales(t.nombre)}</div>
      <div style="flex:1;min-width:0"><h2>${esc(t.nombre)}</h2>
        <div class="fila" style="margin-top:8px;gap:6px">
          ${esp?`<span class="bdg bdg-azul">${svg('candado',11)} ${ESPECIALES[esp.esp].nombre} · no se llama</span>`:''}
          ${promo?`<span class="bdg bdg-menta vivo">SMS promo: paga ${money(promo.valor)} hasta el ${fechaCorta(promo.campana.hasta)}</span>`:''}
          ${acsV.length?`<span class="bdg bdg-menta">Acuerdo vigente</span>`:''}
          ${promInc?`<span class="bdg bdg-fucsia">${promInc} promesa(s) incumplida(s)</span>`:''}
          ${ug?`<span class="bdg bdg-gris">Última gestión: ${esc(TIP[ug.tip]?.n||'')} · ${fechaCorta(ug.ts)}</span>`:''}
        </div></div>
      ${puedeGestionar() ? `<button class="btn btn-grande" ${gestionable?'':'disabled'} onclick="abrirGestion()">${svg('mas')} Ingresar gestión</button>` : ''}
    </div>
    <div class="fbloques">
      ${bloque('Cédula', ced)}
      ${bloque('Ciudad', esc(t.ciudad))}
      ${bloque('Tipo de cartera', tipoCartera(ced), `${obs.length} obligación(es) · ${unico(obs.map(o=>o.banco)).length} banco(s)`)}
      ${bloqueAsesor(obs, bloque)}
    </div>
  </div></div>

  <div class="fgrid">
    <div class="card fsaldo-c"><div class="card-b">
      <span class="ante">Saldo total del cliente</span>
      <b class="fsaldo-v">${cuenta(saldo)}</b>
      <div class="fsaldo-d">
        <div><span class="mini">Capital comprado</span><b class="dato">${money(sum(obs,o=>o.capital))}</b></div>
        <div><span class="mini">Mora máxima</span><b class="dato">${num(Math.max(...obs.map(diasMora)))} días</b></div>
        <div><span class="mini">Pagado a la fecha</span><b class="dato pos">${money(sum(obs,o=>o.pagadoAntes) + sum(obs.flatMap(o=>IX.pagDe[o.id]||[]), p=>p.valor))}</b></div>
      </div>
    </div></div>
    <div class="card"><div class="card-h"><div><h2>Datos de contacto</h2><p>Usa "Llamar" para marcar y medir la duración de la llamada</p></div></div><div class="card-b">
      <div class="contacto-l">
        ${t.tels.map(x=>`<button class="tel ${LLAMADA?.ced===ced && LLAMADA.tel===x?'on':''}" onclick="llamar('${ced}','${esc(x)}')" title="Llamar a este número">${svg('telefono')} <em>${LLAMADA?.ced===ced && LLAMADA.tel===x?'En llamada':'Llamar'}</em> ${esc(x)}</button>`).join('')}
        <div class="contacto-f">${svg('correo',15)} <span>${esc(t.email)}</span></div>${anteriores(t.emailsAnt, 'correo')}
        <div class="contacto-f">${svg('casa',15)} <span>${esc(t.direccion)} · ${esc(t.ciudad)}</span></div>${anteriores(t.direccionesAnt, 'dirección')}
      </div>
      ${LLAMADA?.ced===ced ? `<div style="margin-top:10px"><span class="crono"><i></i><span class="crono-v">En llamada 00:00</span></span></div>` : ''}
    </div></div>
  </div>

  <div class="card"><div class="card-h"><div><h2>Obligaciones del cliente</h2><p>${obs.length > 1 ? `Tiene ${obs.length} obligaciones: ` : '1 obligación, '}${resumenObligaciones(obs).map(x=>`<b class="${x.k==='acuerdo_al_dia'||x.k==='pagada'?'pos':x.k==='mora'||x.k==='acuerdo_caido'?'neg':''}">${obs.length > 1 ? x.n+' ' : ''}${x.t}</b>`).join(' · ')}</p></div></div><div class="card-b flush"><div class="tbl-wrap"><table class="t t-obl"><thead><tr><th>Obligación</th><th>Banco y producto</th><th class="num">Capital comprado</th><th class="num">Cuota</th><th class="num">Saldo</th><th class="num">Días de mora</th><th>Estado</th></tr></thead><tbody>
    ${obs.map((o,i)=>{ const ac = acuerdoVigente(o.id), av = ac && avanceAcuerdo(ac), pc = ac && proximaCuota(ac);
      return `<tr class="anim" style="--i:${i}"><td><b>${o.id}</b><div class="mini">Nro. ${o.numOrig}</div></td><td>${esc(o.banco)}<div class="mini">${esc(o.producto)}</div></td><td class="num">${money(o.capital)}</td>
      <td class="num">${pc ? `<b>${money(pc.valor)}</b><div class="mini">acuerdo · ${av.texto}</div><div class="mini">orig. ${money(cuotaOriginal(o))}</div>` : ac ? `<b class="pos">Pagado</b><div class="mini">acuerdo · ${av.texto}</div><div class="mini">orig. ${money(cuotaOriginal(o))}</div>` : `${money(cuotaOriginal(o))}<div class="mini">original</div>`}</td>
      <td class="num"><b>${money(o.saldo)}</b></td><td class="num">${num(diasMora(o))}</td>
      <td>${o.esp?`<span class="bdg bdg-azul">${ESPECIALES[o.esp].nombre}</span>`:ac?`<span class="bdg ${colEstadoAcuerdo(ac)}">${av.alDia ? 'Acuerdo al día' : `Acuerdo · ${av.vencidas} caída${av.vencidas>1?'s':''}`}</span>`:`<span class="bdg ${o.estado==='PAGADA'?'bdg-menta':'bdg-gris'}">${estadoOb(o)}</span>`}</td></tr>`; }).join('')}</tbody></table></div></div></div>

  <div class="tabs">${tabs.map(([k,tt])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${k}';render()">${tt}</button>`).join('')}</div>
  ${cuerpo}`;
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

/* datos de contacto reemplazados: no se borran, quedan como histórico (retroalimentación 2026-10-17) */
function anteriores(lista, que){
  if(!lista?.length) return '';
  const pl = lista.length > 1, nombre = pl ? ({correo:'correos', 'dirección':'direcciones'})[que] : que;
  return `<details class="ant"><summary>${lista.length} ${nombre} anterior${pl?'es':''}</summary>
    ${lista.map(x=>`<div class="mini">${esc(x.v)} · ${que==='correo'?'reemplazado':'reemplazada'} el ${fechaHora(x.hasta)} por ${esc(nombreU(x.u))}</div>`).join('')}</details>`;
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
  const col1 = Object.entries(TIPIF).map(([k,g])=>`<button class="nodo ${G.contacto===k?'on':''}" style="--c:${COL_CONT[k]}" onclick="if(G.contacto!=='${k}'){G.contacto='${k}';G.tip=null;delete G.grupo;limpiarDetalle();}pintarPanel()">
    <span class="nodo-ic">${svg(g.ic,16)}</span><span class="nodo-t"><b>${g.nombre}</b><small>${g.ayuda}</small></span>${G.contacto===k?svg('flecha',15):''}</button>`).join('');
  /* 2 · subestado (resultado) */
  let col2 = `<div class="arbol-vacio">${svg('atras',18)}<span>Primero elige el estado</span></div>`;
  if(G.contacto){
    const items = Object.entries(TIPIF[G.contacto].items), grupos = unico(items.map(([,v])=>v.sub||''));
    const boton = ([c,v]) => `<button class="nodo nodo-s ${G.tip===c?'on':''}" style="--c:${colTip(c)}" onclick="if(G.tip!=='${c}'){G.tip='${c}';limpiarDetalle();}pintarPanel()"><span class="nodo-t"><b>${v.n}</b></span>${G.tip===c?svg('flecha',14):''}</button>`;
    /* grupos que se expanden y contraen (pedido de Mario 2026-10-17: la lista era demasiado larga). Uno abierto a la vez;
       de entrada todos cerrados, salvo el grupo del subestado ya elegido. G.grupo = '' significa "todos cerrados". */
    const abierto = G.grupo !== undefined ? G.grupo : (G.tip ? TIP[G.tip].sub || '' : '');
    col2 = grupos.length === 1 && !grupos[0] ? items.map(boton).join('')
      : grupos.map(gr=>{ const its = items.filter(([,v])=>(v.sub||'')===gr), on = abierto===gr, elegido = its.find(([c])=>c===G.tip);
          return `<div class="acc ${on?'on':''} ${elegido?'con-sel':''}">
            <button class="acc-h" aria-expanded="${on}" onclick="G.grupo=${on?"''":`'${gr}'`};pintarPanel()"><span>${gr}</span><em>${elegido && !on ? esc(elegido[1].n) : its.length}</em>${svg('flecha',13)}</button>
            ${on ? `<div class="acc-b">${its.map(boton).join('')}</div>` : ''}</div>`; }).join('');
  }
  /* 3 · detalle */
  let col3 = `<div class="arbol-vacio">${svg('atras',18)}<span>${G.contacto ? 'Ahora elige el subestado' : 'El detalle aparece al elegir el subestado'}</span></div>`;
  if(G.tip){
    const d = [];
    if(G.contacto==='TERCERO') d.push(`<div class="campo"><label>Nombre del tercero *</label><input class="inp" id="gcTer" value="${esc(G.tercero||'')}" oninput="G.tercero=this.value" placeholder="Obligatorio"></div>
      <div class="campo"><label>Parentesco *</label><select class="inp" id="gcPar" onchange="G.paren=this.value"><option value="">Selecciona</option>${PARENTESCOS.map(p=>`<option ${G.paren===p?'selected':''}>${p}</option>`).join('')}</select></div>`);
    if(t.dato) d.push(`<div class="campo"><label>${t.dato} nuevo *</label><input class="inp" id="gcDato" value="${esc(G.dato||'')}" oninput="G.dato=this.value" placeholder="${t.dato==='Teléfono'?'3001234567':t.dato==='Correo'?'nombre@correo.com':'Calle, número y ciudad'}"></div>`);
    if(G.tip==='PRO') d.push(`<div class="campo"><label>Fecha de la promesa *</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),2)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Valor prometido *</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div>`);
    if(t.agenda && G.tip!=='PRO') d.push(`<div class="campo"><label>Volver a llamar el</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),1)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Hora</label><input class="inp" type="time" id="gcHora" value="${G.hora||'10:00'}" onchange="G.hora=this.value"></div>`);
    if(t.conf){
      if(G.sp===undefined) G.sp = true;   // soporte del pago desde la misma ventana (retroalimentación 2026-10-17)
      d.push(`<div class="campo"><label>Valor que dice haber pagado${G.sp?' *':''}</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div>
      <label class="tx-chk"><input type="checkbox" id="gcSp" ${G.sp?'checked':''} onchange="G.sp=this.checked;pintarPanel()"> Cargar el soporte del pago para que recaudo lo cruce con el extracto</label>
      ${G.sp ? `<div class="campo"><label>Fecha del pago</label><input class="inp" type="date" id="gcSpF" value="${G.spF||iso(HOY)}" max="${iso(HOY)}" onchange="G.spF=this.value"></div>
      <div class="campo"><label>Cuenta donde consignó</label><select class="inp" id="gcSpC" onchange="G.spC=this.value">${CUENTAS.filter(c=>c.id!=='PAS').map(c=>`<option value="${c.id}" ${G.spC===c.id?'selected':''}>${c.nombre}</option>`).join('')}</select></div>
      <div class="campo"><label>Comprobante</label><input class="inp" type="file" id="gcSpA" accept="image/*,application/pdf" onchange="G.spA=this.files[0]?.name||''">${G.spA?`<span class="mini">Adjunto: ${esc(G.spA)}</span>`:''}</div>` : ''}`);
    }
    if(G.contacto==='DIRECTO' && !neg && !t.conf && !t.esp) d.push(`<div class="campo"><label>Motivo de no pago</label><select class="inp" id="gcMnp" onchange="G.mnp=this.value||null"><option value="">No lo informa</option>${MOTIVOS_NP.map(m=>`<option ${G.mnp===m?'selected':''}>${m}</option>`).join('')}</select></div>`);
    if(t.esp) d.push(`<div class="alerta al-azul" style="margin:0">${svg('candado')}<div><b>Sale del marcador</b><p>Al guardar, la obligación queda como "${ESPECIALES[t.esp].nombre}" y no se vuelve a llamar.</p></div></div>`);
    if(neg) d.push(`<div class="alerta al-menta" style="margin:0">${svg('acuerdo')}<div><b>${G.tip==='EXC'?'Trámite de excepción':'Negociación'}</b><p>El simulador calcula el valor con la política del mes y te dice si lo apruebas tú o va a comité.${promo?` SMS promo vigente: ${money(promo.valor)}.`:''}</p></div></div>`);
    col3 = d.length ? `<div style="display:flex;flex-direction:column;gap:11px">${d.join('')}</div>` : `<div class="arbol-vacio" style="color:var(--menta)">${svg('check',18)}<span>Sin datos adicionales. Escribe la observación y guarda.</span></div>`;
  }
  const obligNota = ['NEG','RCL','INS','LIQ'].includes(G.tip);
  const recientes = obs.flatMap(o=>gestionesDe(o.id)).sort((a,b)=>b.ts-a.ts).slice(0,4);
  const ruta = G.contacto ? `<span class="gest-ruta">${TIPIF[G.contacto].nombre}${G.tip?` ${svg('flecha',12)} ${TIP[G.tip].n}`:''}</span>` : `<span class="mini">Estado → subestado → detalle</span>`;
  return `<div class="modal-h"><div><h3>Ingresar gestión</h3><p>${esc(t0.nombre)} · C.C. ${ced} · saldo ${money(sum(obs,o=>o.saldo))}</p></div>
      <div class="fila" style="gap:8px">${LLAMADA?.ced===ced ? `<span class="crono"><i></i><span class="crono-v">En llamada 00:00</span></span>` : ''}<button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div></div>
    <div class="modal-b gestm-b">
      <div class="gest-top">
        <div class="campo"><label>Obligación que gestionas</label>${vivas.length > 1
          ? `<select class="inp" id="gcOb" onchange="G.ob=this.value;pintarPanel()">${vivas.map(o=>`<option value="${o.id}" ${o.id===G.ob?'selected':''}>${o.id} · ${esc(o.banco)} · ${esc(o.producto)} · ${money(o.saldo)}${deOtro(o)?` · de ${esc(usr(S.asig[o.id].asesor).nombre)}`:''}</option>`).join('')}</select>`
          : `<div class="gest-fija">${G.ob ? `${G.ob} · ${esc(ob(G.ob).banco)} · ${esc(ob(G.ob).producto)} · ${money(ob(G.ob).saldo)}${deOtro(ob(G.ob)) ? ` · <span class="neg">asignada a ${esc(usr(S.asig[G.ob].asesor).nombre)}</span>` : ''}` : '—'}</div>`}</div>
        <div class="campo"><label>Teléfono marcado</label><select class="inp" id="gcTel" onchange="G.tel=this.value"><option value="">Sin llamada (otro canal)</option>${t0.tels.map(x=>`<option value="${esc(x)}" ${G.tel===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
      </div>
      <div class="arbol-box"><div class="arbol">
        <div class="arbol-col"><div class="arbol-h"><i>1</i>Estado <small>contactabilidad</small></div>${col1}</div>
        <div class="arbol-col ${G.contacto?'':'apagada'}"><div class="arbol-h"><i>2</i>Subestado <small>resultado</small></div>${col2}</div>
        <div class="arbol-col ${G.tip?'':'apagada'}"><div class="arbol-h"><i>3</i>Detalle</div>${col3}</div>
      </div></div>
      ${G.tip && !neg ? `<div class="campo" style="margin-top:14px"><label>Observación${obligNota?' *':''}</label><textarea class="inp" id="gcNota" rows="2" oninput="G.nota=this.value" placeholder="Qué dijo, compromisos y próximos pasos">${esc(G.nota||'')}</textarea>
        <div class="chips" style="margin-top:6px">${(FRASES[G.contacto]||[]).map(fz=>`<button onclick="G.nota=((G.nota||'')+' ${fz}.').trim();pintarPanel()">+ ${fz}</button>`).join('')}</div></div>` : ''}
      <div class="gestm-hist"><div class="ante" style="margin-bottom:8px">Histórico reciente</div>
        ${recientes.length ? recientes.map(g=>`<div class="gh"><span class="punto" style="--c:${COL_CONT[g.contacto]||'var(--tenue)'}"></span><b>${esc(TIPIF[g.contacto]?.nombre||'')} → ${esc(TIP[g.tip]?.n||g.tip)}</b><span class="mini">${fechaHora(g.ts)} · ${esc(g.u===SES.id?'Tú':usr(g.u).nombre)}${g.tel?` · tel. ${esc(g.tel)}`:''}</span>${g.nota?`<span class="gh-n">${esc(g.nota)}</span>`:''}</div>`).join('') : '<span class="mini">Sin gestiones anteriores</span>'}
      </div>
    </div>
    <div class="modal-f gestm-f">${ruta}<div class="fila" style="gap:8px"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button>${!G.tip ? `<button class="btn" disabled title="Elige primero el estado y el subestado">${svg('candado')} Elige estado y subestado</button>`
      : neg ? `<button class="btn" onclick="abrirNegociacion('${ced}')">${svg('acuerdo')} Abrir simulador de negociación</button>`
      : `<button class="btn btn-sec" onclick="guardarGestionConsola(true)">Guardar y siguiente cliente ${svg('flecha')}</button><button class="btn" onclick="guardarGestionConsola(false)">${svg('check')} Guardar gestión</button>`}</div></div>`;
}
/* datos del paso Detalle que dependen del subestado: se limpian al cambiarlo */
function limpiarDetalle(){ ['valor','agenda','hora','sp','spF','spC','spA','dato'].forEach(k=>delete G[k]); }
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
  if(G.tip==='PRO' && !(G.valor > 0)) return toast('err','Falta el valor prometido');
  if(t.conf && G.sp && !(G.valor > 0)) return toast('err','Escribe el valor pagado','Recaudo lo necesita para cruzar el soporte con el extracto.');
  if(t.conf && G.sp && (G.spF||iso(HOY)) > iso(HOY)) return toast('err','La fecha del pago no puede ser futura');
  if(['NEG','RCL','INS','LIQ'].includes(G.tip) && !(G.nota||'').trim()) return toast('err','Escribe la observación','Este resultado necesita el detalle de lo que dijo el titular.');
  const auto = G.tip==='PRO' ? `Promete pagar ${money(G.valor)} el ${fecha(G.agenda||sumarHabiles(iso(HOY),2))}.`
    : t.agenda ? `${G.tip==='VLL' ? 'Volver a llamar' : t.n+': volver a llamar'} el ${fecha(G.agenda||sumarHabiles(iso(HOY),1))} a las ${G.hora||'10:00'}.`
    : t.dato ? `${t.dato} nuevo: ${G.dato.trim()}.` : t.conf && G.valor ? `Dice haber pagado ${money(G.valor)}.` : '';
  const g = {id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced, u:SES.id, ts:ahora(), contacto:G.contacto, tip:G.tip, nota:[auto, (G.nota||'').trim()].filter(Boolean).join(' '),
    canal:'Llamada saliente', duracion: LLAMADA ? Math.round((Date.now()-LLAMADA.t0)/1000) : null, tel: G.tel || null};
  if(G.contacto==='TERCERO'){ g.tercero = G.tercero.trim(); g.parentesco = G.paren; tit(ced).terceros.push({nombre:g.tercero, parentesco:g.parentesco, ts:g.ts}); }
  if(G.mnp){ g.mnp = G.mnp; o.mnp = G.mnp; }
  if(t.agenda) g.agenda = G.agenda || sumarHabiles(iso(HOY), G.tip==='PRO'?2:1);
  if(t.agenda && G.tip!=='PRO') g.hora = G.hora || '10:00';
  if(G.valor) g.valor = G.valor;
  if(t.dato){                                             // el dato anterior no se borra: queda en el histórico
    const ti = tit(ced), v = G.dato.trim();
    if(t.dato==='Teléfono'){ const d = v.replace(/\D/g,''); if(!ti.tels.some(x=>x.replace(/\D/g,'')===d)) ti.tels.push(d); }
    else { const campo = t.dato==='Correo' ? 'email' : 'direccion', hist = t.dato==='Correo' ? 'emailsAnt' : 'direccionesAnt';
      if(ti[campo] && ti[campo]!==v) (ti[hist] ||= []).unshift({v:ti[campo], hasta:g.ts, u:SES.id});
      ti[campo] = v; }
  }
  if(t.conf && G.sp && G.valor > 0){                       // soporte del pago cargado desde la gestión: recaudo lo cruza
    const a = S.asig[o.id], sp = {id:'SP'+String(S.seq.sop++).padStart(6,'0'), ob:o.id, ced, valor:G.valor, fecha:G.spF||iso(HOY),
      cuenta:G.spC || CUENTAS.find(c=>c.id!=='PAS').id, u:SES.id, casa:a?.casa||SES.casa, estado:'PENDIENTE', mov:null, ts:g.ts,
      archivo:G.spA || `soporte_${ced}.jpg`, gestion:g.id};
    S.soportes.push(sp); g.soporte = sp.id; auditar(SES.id, 'Soporte cargado', `${ced} · ${money(G.valor)} · desde la gestión`);
  }
  if(t.esp){ o.esp = t.esp; auditar(SES.id, 'Estado especial', `${o.id} marcado como ${ESPECIALES[o.esp].nombre}: sale del marcador`); }
  S.gestiones.push(g); auditar(SES.id, 'Gestión', `${ced} · ${TIPIF[G.contacto].nombre} → ${t.n}`); indexar(); guardar();
  detenerLlamada(); cerrarModal(); toast('ok', 'Gestión guardada', `${tit(ced).nombre} · ${t.n}${g.soporte ? ' · soporte enviado a recaudo' : ''}`);
  if(siguiente){
    const cola = colaConsola(), lista = cola ? filtrarCola(cola) : [];
    const i = lista.findIndex(x=>x.o.ced===ced), prox = lista.slice(i+1).find(x=>!gestionadoHoy(x.o.ced)) || lista.find(x=>!gestionadoHoy(x.o.ced) && x.o.ced!==ced);
    if(prox){ R.sel = prox.o.ced; }
  }
  R.tab = 'historial'; G = {ced:R.sel}; render(); scrollTo({top:0, behavior:'instant'});
  requestAnimationFrame(()=>$('#colaL .cola-it.on')?.scrollIntoView({block:'nearest'}));
}
function abrirNegociacion(ced){
  R.neg = {ob:G.ob, modalidad: G.tip==='ACC' ? 'CUOTAS' : G.tip==='ABO' ? 'ABONO' : 'TOTAL'};
  modal(`<div class="modal-h"><div><h3>Negociación · ${esc(tit(ced).nombre)}</h3><p>Política del mes y atribución de tu cargo, en vivo. Al crear el acuerdo queda registrada la gestión.</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b">${panelNegociacion(ced, IX.obsDe[ced]||[])}</div>`, 'xl');
  if($('#ngOb')) calcNegociacion(true);
}
/* Ctrl+Enter dentro de la ventana de gestión: guardar */
document.addEventListener('keydown', e=>{
  if(e.key==='Enter' && (e.ctrlKey || e.metaKey) && $('#modal .modal.gestm') && G.contacto && G.tip && !(TIP[G.tip]?.neg || G.tip==='EXC')){ e.preventDefault(); guardarGestionConsola(false); }
});
