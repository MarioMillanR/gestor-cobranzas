/* ============================================================================
   08 · CONSOLA DE GESTIÓN DE COBRO — la pantalla donde el asesor pasa el día.
   Izquierda: su cartera priorizada (a quién llamar). Centro: el titular (saldo, teléfonos,
   obligaciones, historial). Derecha: registrar la gestión en tres pasos
   (¿con quién hablé? → ¿qué pasó? → detalles) y "Guardar y siguiente".
   ============================================================================ */
const RESULTADOS = {
  DIRECTO: [['Negociación', ['ACT','ACC','ABO','PRO','EXC']], ['Seguimiento', ['VLL','NEG','CPT','CPC','CPA']], ['Novedades del titular', ['RCL','INS']]],
  TERCERO: [['Resultado con el tercero', ['MST','INF','TFA']]],
  NO_CONTACTO: [['Resultado del intento', ['NCT','BUZ','APA','ERR','LOC']]],
};
const QUIEN = [['DIRECTO','Titular','persona','var(--menta)'], ['TERCERO','Un tercero','comite','var(--azul)'], ['NO_CONTACTO','Sin contacto','x','var(--suave)']];
const colTip = c => TIP[c]?.neg || c==='PRO' || c==='EXC' || c==='CPT' || c==='CPC' || c==='CPA' ? 'var(--menta)' : ['NEG','RCL','INS','TFA','ERR'].includes(c) ? 'var(--fucsia)' : 'var(--azul)';
const FRASES = {DIRECTO:['Titular atiende y escucha la propuesta','Pide tiempo para revisar','Se le explica el descuento vigente','Solicita el acuerdo por correo'],
  TERCERO:['El tercero queda de avisarle','No sabe cuándo llega','Da un número alterno'], NO_CONTACTO:['Se intenta en otro horario','Se deja mensaje de voz']};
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
  render();
}

/* ---------------------------------------------------------------- pantalla */
VISTAS.gestion = function(){
  const cola = colaConsola(), q = (R.colaQ||'').toLowerCase().trim();
  const lista = cola ? filtrarCola(cola) : resultadosBusqueda(q);
  if(!R.sel && lista.length) R.sel = lista[0].o.ced;
  if(G.ced !== R.sel) G = {ced:R.sel};
  if(R.sel) R.recientes = unico([R.sel, ...(R.recientes||[])]).slice(0, 8);
  const titulo = SES.rol==='asesor' ? 'Gestión de cobro' : SES.rol==='coordinador' ? 'Gestión de cobro · '+esc(casa(SES.casa).nombre) : 'Consultar titular';
  head(titulo, cola ? 'Elige a quién llamar, registra qué pasó y sigue con el próximo' : 'Busca por cédula, nombre u obligación');
  return `${cola ? jornada(cola) : ''}
  <div class="consola">
    <aside class="cola">
      <div class="cola-h"><h3>${cola ? (SES.rol==='asesor' ? 'Mi cartera' : 'Cartera de la casa') : 'Titulares'} <span>${cola ? num(cola.length)+' titulares' : ''}</span></h3>
        ${cola ? `<div class="cola-f">${FILTROS_COLA.map(([k,t,f])=>`<button class="${(R.colaF||'prioridad')===k?'on':''}" onclick="R.colaF='${k}';render()">${t}<em>${cola.filter(f).length}</em></button>`).join('')}</div>` : ''}
        <div class="buscador"><span>${svg('buscar')}</span><input class="inp" id="colaQ" placeholder="${cola?'Buscar en mi cartera':'Cédula, nombre u obligación'}" value="${esc(R.colaQ||'')}" oninput="buscarCola(this.value)"></div></div>
      <div class="cola-l" id="colaL">${itemsCola(lista)}</div>
    </aside>
    <section style="min-width:0">${R.sel ? fichaCentro(R.sel) : card('Sin titular', '', vacio('Elige un titular de la lista', cola ? '' : 'Escribe al menos 3 caracteres para buscar.'))}</section>
    ${R.sel ? panelGestion(R.sel) : ''}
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
    <div class="jor" style="--i:1;--c:var(--azul)">${svg('persona')}<div><b>${num(dir)}</b> <span>contactos con el titular · ${pct(gs.length?dir/gs.length*100:0,0)}</span></div></div>
    <div class="jor" style="--i:2">${svg('acuerdo')}<div><b>${num(acs.length)}</b> <span>acuerdos hoy · ${money(sum(acs,a=>a.valor))}</span></div></div>
    <div class="jor" style="--i:3">${svg('recaudo')}<div><b>${money(rec)}</b> <span>recaudo del mes · ${pct(metaMes?rec/metaMes*100:0,0)} de la meta</span></div></div>
    <div class="jor" style="--i:4;--c:var(--fucsia)">${svg('alerta')}<div><b>${num(pend)}</b> <span>prioridades sin gestionar hoy</span></div></div>
  </div>`;
}

/* ---------------------------------------------------------------- centro: el titular */
function fichaCentro(ced){
  const t = tit(ced), obs = IX.obsDe[ced] || [], f = alcance();
  if(!t || !obs.some(f)) return card('Sin acceso', '', vacio('Este titular no hace parte de tu cartera'));
  const saldo = sum(obs,o=>o.saldo), promInc = promesasIncumplidas(ced), promo = obs.map(o=>promoVigente(o.id)).find(Boolean);
  const esp = obs.find(o=>o.esp), a = S.asig[obs[0].id], acsV = obs.map(o=>acuerdoVigente(o.id)).filter(Boolean), tab = R.tab || 'historial';
  const tabs = [['historial','Historial'],['acuerdos',`Acuerdos (${obs.flatMap(o=>acuerdosDe(o.id)).length})`],['pagos',`Pagos (${obs.flatMap(o=>IX.pagDe[o.id]||[]).length})`],['contacto','Contacto y terceros']];
  const cuerpo = tab==='acuerdos' ? panelAcuerdos(obs) : tab==='pagos' ? panelPagos(ced, obs) : tab==='contacto' ? panelContacto(t) : panelHistorial(obs);
  return `<div class="card"><div class="card-b">
      <div class="fcab"><div class="ficha-av">${iniciales(t.nombre)}</div>
        <div style="flex:1;min-width:200px"><h2>${esc(t.nombre)}</h2><div class="mini" style="margin-top:4px">C.C. ${ced} · ${esc(t.ciudad)} · ${tipoCartera(ced)}${a?` · ${esc(casa(a.casa).nombre)} · ${esc(usr(a.asesor).nombre)}`:''}</div>
          <div class="fila" style="margin-top:8px;gap:6px">
            ${esp?`<span class="bdg bdg-azul">${svg('candado',11)} ${ESPECIALES[esp.esp].nombre} · no se llama</span>`:''}
            ${promo?`<span class="bdg bdg-menta vivo">SMS promo: paga ${money(promo.valor)} hasta el ${fechaCorta(promo.campana.hasta)}</span>`:''}
            ${acsV.length?`<span class="bdg bdg-menta">Acuerdo vigente</span>`:''}
            ${promInc?`<span class="bdg bdg-fucsia">${promInc} promesa(s) incumplida(s)</span>`:''}
          </div></div>
        <div class="fsaldo"><span class="ante">Saldo total</span><b>${cuenta(saldo)}</b><span class="mini">${obs.length} obligación(es) · mora máx. ${num(Math.max(...obs.map(diasMora)))} días</span></div></div>
      <div class="tels">${t.tels.map(x=>`<button class="tel ${LLAMADA?.ced===ced && LLAMADA.tel===x?'on':''}" onclick="llamar('${ced}','${x}')" title="Marcar">${svg('telefono')} ${x}</button>`).join('')}
        <span class="tel" style="cursor:default">${svg('correo')} ${esc(t.email)}</span></div>
    </div></div>
    <div class="card"><div class="card-h"><div><h2>Obligaciones</h2><p>Compradas a los bancos · saldo de capital al día</p></div></div><div class="card-b flush"><div class="tbl-wrap"><table class="t"><thead><tr><th>Obligación</th><th>Banco y producto</th><th class="num">Saldo</th><th class="num">Mora</th><th>Estado</th></tr></thead><tbody>
      ${obs.map((o,i)=>`<tr class="anim" style="--i:${i}"><td><b>${o.id}</b></td><td>${esc(o.banco)}<div class="mini">${esc(o.producto)}</div></td><td class="num"><b>${money(o.saldo)}</b></td><td class="num">${num(diasMora(o))} d</td>
        <td>${o.esp?`<span class="bdg bdg-azul">${ESPECIALES[o.esp].nombre}</span>`:`<span class="bdg ${o.estado==='PAGADA'?'bdg-menta':o.estado==='ACUERDO'?'bdg-azul':'bdg-gris'}">${estadoOb(o)}</span>`}</td></tr>`).join('')}</tbody></table></div></div></div>
    <div class="tabs">${tabs.map(([k,tt])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${k}';render()">${tt}</button>`).join('')}</div>
    ${cuerpo}`;
}

/* ---------------------------------------------------------------- llamada en curso */
function llamar(ced, tel){
  LLAMADA = {ced, tel, t0:Date.now()}; G.canal = 'Llamada saliente';
  $$('.tel').forEach(b=>b.classList.toggle('on', b.textContent.trim()===tel));
  pintarPanel(); toast('info', 'Marcando', `${tit(ced).nombre} · ${tel}`);
}
function detenerLlamada(){ LLAMADA = null; if(_crono){ clearInterval(_crono); _crono = null; } }
function tickCrono(){
  const el = $('#crono'); if(!el || !LLAMADA){ return; }
  const s = Math.floor((Date.now()-LLAMADA.t0)/1000); el.lastChild.textContent = ` En llamada ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
}

/* ---------------------------------------------------------------- derecha: registrar la gestión */
function panelGestion(ced){
  const obs = IX.obsDe[ced] || [], puede = ['asesor','coordinador','direccion'].includes(SES.rol);
  if(!puede) return `<aside class="pgest" id="pgest"><div class="pgest-h"><h3>Gestión</h3></div><div class="pgest-b">${vacio('Tu perfil consulta, no gestiona', 'Las gestiones las registran asesores y coordinadores.')}</div></aside>`;
  const vivas = obs.filter(o=>!o.esp && o.estado!=='DEVUELTA' && o.estado!=='PAGADA');
  if(!vivas.length) return `<aside class="pgest" id="pgest"><div class="pgest-h"><h3>Registrar gestión</h3></div><div class="pgest-b"><div class="alerta al-azul">${svg('candado')}<div><b>Fuera del marcador</b><p>Las obligaciones de este titular están pagadas, devueltas o en un proceso especial (insolvencia, PQR, fallecimiento). No se gestiona cobro.</p></div></div></div></aside>`;
  if(!G.ob || !vivas.some(o=>o.id===G.ob)) G.ob = vivas[0].id;
  const t = G.tip && TIP[G.tip], neg = t?.neg || G.tip==='EXC', promo = promoVigente(G.ob);
  const paso = (n, txt, html) => `<div class="paso"><div class="ante"><i>${n}</i>${txt}</div>${html}</div>`;
  let detalles = '';
  if(G.contacto){
    if(vivas.length > 1) detalles += `<div class="campo"><label>Obligación</label><select class="inp" id="gcOb" onchange="G.ob=this.value;pintarPanel()">${vivas.map(o=>`<option value="${o.id}" ${o.id===G.ob?'selected':''}>${o.id} · ${esc(o.banco)} · ${money(o.saldo)}</option>`).join('')}</select></div>`;
    if(G.contacto==='TERCERO') detalles += `<div class="campo"><label>Nombre del tercero *</label><input class="inp" id="gcTer" value="${esc(G.tercero||'')}" oninput="G.tercero=this.value" placeholder="Obligatorio"></div>
      <div class="campo"><label>Parentesco *</label><div class="chips">${PARENTESCOS.map(p=>`<button class="${G.paren===p?'on':''}" onclick="G.paren='${p}';pintarPanel()">${p}</button>`).join('')}</div></div>`;
    if(G.tip==='PRO') detalles += `<div class="form-g"><div class="campo"><label>Fecha de la promesa *</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),2)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Valor prometido *</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div></div>`;
    if(G.tip==='VLL') detalles += `<div class="form-g"><div class="campo"><label>Volver a llamar el</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),1)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Hora</label><input class="inp" type="time" id="gcHora" value="${G.hora||'10:00'}" onchange="G.hora=this.value"></div></div>`;
    if(G.contacto==='DIRECTO' && G.tip && !neg) detalles += `<div class="campo"><label>Motivo de no pago</label><div class="chips">${MOTIVOS_NP.map(m=>`<button class="${G.mnp===m?'on':''}" onclick="G.mnp=G.mnp==='${m}'?null:'${m}';pintarPanel()">${m}</button>`).join('')}</div></div>`;
    if(neg) detalles += `<div class="alerta al-menta" style="margin:0">${svg('acuerdo')}<div><b>${G.tip==='EXC'?'Trámite de excepción':'Negociación'}</b><p>El simulador calcula el valor con la política del mes y te dice si lo apruebas tú o va a comité.${promo?` Hay SMS promo vigente: ${money(promo.valor)}.`:''}</p></div></div>`;
    if(G.tip && !neg) detalles += `<div class="campo"><label>Observación${['NEG','RCL','INS'].includes(G.tip)?' *':''}</label><textarea class="inp" id="gcNota" oninput="G.nota=this.value" placeholder="Qué dijo, compromisos y próximos pasos">${esc(G.nota||'')}</textarea>
      <div class="chips" style="margin-top:6px">${(FRASES[G.contacto]||[]).map(fz=>`<button onclick="G.nota=((G.nota||'')+' ${fz}.').trim();pintarPanel()">+ ${fz}</button>`).join('')}</div></div>`;
  }
  const listo = G.contacto && G.tip;
  return `<aside class="pgest" id="pgest">
    <div class="pgest-h"><h3>Registrar gestión</h3>${LLAMADA?.ced===ced ? `<span class="crono" id="crono"><i></i> En llamada 00:00</span>` : `<span class="mini">${tit(ced).tels[0]}</span>`}</div>
    <div class="pgest-b">
      ${paso(1, '¿Con quién hablaste?', `<div class="quien">${QUIEN.map(([k,tt,ic,c])=>`<button class="${G.contacto===k?'on':''}" style="--c:${c}" onclick="G.contacto='${k}';G.tip=null;pintarPanel()">${svg(ic)}${tt}</button>`).join('')}</div>`)}
      ${G.contacto ? paso(2, '¿Qué pasó?', RESULTADOS[G.contacto].map(([g,cods])=>`<div class="res-g">${g}</div><div class="res">${cods.map(c=>`<button class="${G.tip===c?'on':''}" style="--c:${colTip(c)}" onclick="G.tip='${c}';pintarPanel()">${TIP[c].n}</button>`).join('')}</div>`).join('')) : ''}
      ${detalles ? paso(3, 'Detalles', `<div style="display:flex;flex-direction:column;gap:12px">${detalles}</div>`) : ''}
    </div>
    <div class="pgest-f">${!listo ? `<button class="btn" disabled>Elige con quién hablaste y qué pasó</button>`
      : neg ? `<button class="btn" onclick="abrirNegociacion('${ced}')">${svg('acuerdo')} Abrir simulador de negociación</button>`
      : `<button class="btn btn-sec" onclick="guardarGestionConsola(false)">Guardar</button><button class="btn" onclick="guardarGestionConsola(true)">Guardar y siguiente ${svg('flecha')}<span class="atajo">Ctrl+Enter</span></button>`}</div>
  </aside>`;
}
function pintarPanel(){
  const el = $('#pgest'); if(!el || !R.sel) return;
  const sc = $('.pgest-b', el)?.scrollTop || 0;
  el.outerHTML = panelGestion(R.sel);
  const nuevo = $('#pgest .pgest-b'); if(nuevo) nuevo.scrollTop = sc;
  if(LLAMADA){ tickCrono(); if(!_crono) _crono = setInterval(tickCrono, 1000); }
}
function guardarGestionConsola(siguiente){
  const ced = R.sel, o = ob(G.ob);
  if(!G.contacto || !G.tip) return toast('err','Falta el resultado','Elige con quién hablaste y qué pasó.');
  if(G.contacto==='TERCERO' && (!(G.tercero||'').trim() || !G.paren)) return toast('err','Faltan los datos del tercero','Nombre y parentesco son obligatorios.');
  if(G.tip==='PRO' && !(G.valor > 0)) return toast('err','Falta el valor prometido');
  if(['NEG','RCL','INS'].includes(G.tip) && !(G.nota||'').trim()) return toast('err','Escribe la observación','Este resultado necesita el detalle de lo que dijo el titular.');
  const auto = G.tip==='PRO' ? `Promete pagar ${money(G.valor)} el ${fecha(G.agenda||sumarHabiles(iso(HOY),2))}.` : G.tip==='VLL' ? `Volver a llamar el ${fecha(G.agenda||sumarHabiles(iso(HOY),1))} a las ${G.hora||'10:00'}.` : '';
  const g = {id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced, u:SES.id, ts:ahora(), contacto:G.contacto, tip:G.tip, nota:[auto, (G.nota||'').trim()].filter(Boolean).join(' '),
    canal: LLAMADA ? 'Llamada saliente' : 'Llamada saliente', duracion: LLAMADA ? Math.round((Date.now()-LLAMADA.t0)/1000) : null};
  if(G.contacto==='TERCERO'){ g.tercero = G.tercero.trim(); g.parentesco = G.paren; tit(ced).terceros.push({nombre:g.tercero, parentesco:g.parentesco, ts:g.ts}); }
  if(G.mnp){ g.mnp = G.mnp; o.mnp = G.mnp; }
  if(TIP[G.tip]?.agenda) g.agenda = G.agenda || sumarHabiles(iso(HOY), G.tip==='PRO'?2:1);
  if(G.tip==='PRO') g.valor = G.valor;
  if(TIP[G.tip]?.esp){ o.esp = TIP[G.tip].esp; auditar(SES.id, 'Estado especial', `${o.id} marcado como ${ESPECIALES[o.esp].nombre}: sale del marcador`); }
  S.gestiones.push(g); auditar(SES.id, 'Gestión', `${ced} · ${TIP[G.tip].n}`); indexar(); guardar();
  detenerLlamada(); toast('ok', 'Gestión guardada', `${tit(ced).nombre} · ${TIP[G.tip].n}`);
  if(siguiente){
    const cola = colaConsola(), lista = cola ? filtrarCola(cola) : [];
    const i = lista.findIndex(x=>x.o.ced===ced), prox = lista.slice(i+1).find(x=>!gestionadoHoy(x.o.ced)) || lista.find(x=>!gestionadoHoy(x.o.ced) && x.o.ced!==ced);
    if(prox){ R.sel = prox.o.ced; R.tab = null; }
  }
  G = {ced:R.sel}; render();
  requestAnimationFrame(()=>$('#colaL .cola-it.on')?.scrollIntoView({block:'nearest'}));
}
function abrirNegociacion(ced){
  R.neg = {ob:G.ob, modalidad: G.tip==='ACC' ? 'CUOTAS' : G.tip==='ABO' ? 'ABONO' : 'TOTAL'};
  modal(`<div class="modal-h"><div><h3>Negociación · ${esc(tit(ced).nombre)}</h3><p>Política del mes y atribución de tu cargo, en vivo. Al crear el acuerdo queda registrada la gestión.</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b">${panelNegociacion(ced, IX.obsDe[ced]||[])}</div>`, 'xl');
  if($('#ngOb')) calcNegociacion(true);
}
/* Ctrl+Enter: guardar y seguir con el próximo titular */
document.addEventListener('keydown', e=>{
  if(e.key==='Enter' && (e.ctrlKey || e.metaKey) && R.vista==='gestion' && !$('#modal').classList.contains('on') && G.contacto && G.tip && !(TIP[G.tip]?.neg || G.tip==='EXC')){ e.preventDefault(); guardarGestionConsola(true); }
});
