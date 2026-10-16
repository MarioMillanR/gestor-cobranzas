/* ============================================================================
   08 · CONSOLA DE GESTIÓN DE COBRO — la pantalla donde el asesor pasa el día.
   Izquierda: su cartera priorizada (a quién llamar).
   Derecha, de arriba abajo: el titular (saldo y teléfonos) → REGISTRAR GESTIÓN con el árbol
   de decisión en tres columnas (contactabilidad → resultado → detalle) → obligaciones → historial.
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
  head(titulo, cola ? '1. Elige a quién llamar · 2. Registra la gestión · 3. Sigue con el próximo' : 'Busca por cédula, nombre u obligación');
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

/* ---------------------------------------------------------------- el titular */
function fichaCentro(ced){
  const t = tit(ced), obs = IX.obsDe[ced] || [], f = alcance();
  if(!t || !obs.some(f)) return card('Sin acceso', '', vacio('Este titular no hace parte de tu cartera'));
  const saldo = sum(obs,o=>o.saldo), promInc = promesasIncumplidas(ced), promo = obs.map(o=>promoVigente(o.id)).find(Boolean);
  const esp = obs.find(o=>o.esp), a = S.asig[obs[0].id], acsV = obs.map(o=>acuerdoVigente(o.id)).filter(Boolean), tab = R.tab || 'historial';
  const tabs = [['historial','Historial de gestiones'],['acuerdos',`Acuerdos (${obs.flatMap(o=>acuerdosDe(o.id)).length})`],['pagos',`Pagos (${obs.flatMap(o=>IX.pagDe[o.id]||[]).length})`],['contacto','Contacto y terceros']];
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
      <div class="tels"><span class="ante" style="align-self:center;margin-right:4px">Llamar</span>${t.tels.map(x=>`<button class="tel ${LLAMADA?.ced===ced && LLAMADA.tel===x?'on':''}" onclick="llamar('${ced}','${x}')" title="Marcar este número">${svg('telefono')} ${x}</button>`).join('')}
        <span class="tel" style="cursor:default">${svg('correo')} ${esc(t.email)}</span></div>
    </div></div>
    ${tarjetaGestion(ced)}
    <div class="card"><div class="card-h"><div><h2>Obligaciones</h2><p>Compradas a los bancos · saldo de capital al día</p></div></div><div class="card-b flush"><div class="tbl-wrap"><table class="t"><thead><tr><th>Obligación</th><th>Banco y producto</th><th class="num">Capital comprado</th><th class="num">Saldo</th><th class="num">Mora</th><th>Estado</th></tr></thead><tbody>
      ${obs.map((o,i)=>`<tr class="anim" style="--i:${i}"><td><b>${o.id}</b><div class="mini">Nro. ${o.numOrig}</div></td><td>${esc(o.banco)}<div class="mini">${esc(o.producto)}</div></td><td class="num">${money(o.capital)}</td><td class="num"><b>${money(o.saldo)}</b></td><td class="num">${num(diasMora(o))} d</td>
        <td>${o.esp?`<span class="bdg bdg-azul">${ESPECIALES[o.esp].nombre}</span>`:`<span class="bdg ${o.estado==='PAGADA'?'bdg-menta':o.estado==='ACUERDO'?'bdg-azul':'bdg-gris'}">${estadoOb(o)}</span>`}</td></tr>`).join('')}</tbody></table></div></div></div>
    <div class="tabs">${tabs.map(([k,tt])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${k}';render()">${tt}</button>`).join('')}</div>
    ${cuerpo}`;
}

/* ---------------------------------------------------------------- llamada en curso */
function llamar(ced, tel){
  LLAMADA = {ced, tel, t0:Date.now()};
  $$('.tel').forEach(b=>b.classList.toggle('on', b.textContent.trim()===tel));
  pintarPanel(); toast('info', 'Marcando', `${tit(ced).nombre} · ${tel}`);
}
function detenerLlamada(){ LLAMADA = null; if(_crono){ clearInterval(_crono); _crono = null; } }
function tickCrono(){
  const el = $('#crono'); if(!el || !LLAMADA) return;
  const s = Math.floor((Date.now()-LLAMADA.t0)/1000); el.lastChild.textContent = ` En llamada ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
}

/* ---------------------------------------------------------------- REGISTRAR GESTIÓN (árbol de decisión) */
function tarjetaGestion(ced){
  const obs = IX.obsDe[ced] || [], puede = ['asesor','coordinador','direccion'].includes(SES.rol);
  const marco = (cuerpo, pie='') => `<div class="card gest" id="pgest"><div class="gest-h"><div class="fila" style="gap:10px">${svg('telefono',20)}<h2>Registrar gestión</h2></div>
    ${LLAMADA?.ced===ced ? `<span class="crono" id="crono"><i></i> En llamada 00:00</span>` : `<span class="mini">Marca un teléfono para contar la duración de la llamada</span>`}</div>${cuerpo}${pie}</div>`;
  if(!puede) return marco(`<div class="card-b">${vacio('Tu perfil consulta, no gestiona', 'Las gestiones las registran asesores y coordinadores.')}</div>`);
  const vivas = obs.filter(o=>!o.esp && o.estado!=='DEVUELTA' && o.estado!=='PAGADA');
  if(!vivas.length) return marco(`<div class="card-b"><div class="alerta al-azul" style="margin:0">${svg('candado')}<div><b>Fuera del marcador</b><p>Las obligaciones de este titular están pagadas, devueltas o en un proceso especial (insolvencia, PQR, fallecimiento). No se gestiona cobro.</p></div></div></div>`);
  if(!G.ob || !vivas.some(o=>o.id===G.ob)) G.ob = vivas[0].id;
  const t = G.tip && TIP[G.tip], neg = t?.neg || G.tip==='EXC', promo = promoVigente(G.ob);

  /* columna 1 · contactabilidad */
  const col1 = Object.entries(TIPIF).map(([k,g])=>`<button class="nodo ${G.contacto===k?'on':''}" style="--c:${COL_CONT[k]}" onclick="G.contacto='${k}';G.tip=null;pintarPanel()">
    <span class="nodo-ic">${svg(g.ic,16)}</span><span class="nodo-t"><b>${g.nombre}</b><small>${g.ayuda}</small></span>${G.contacto===k?svg('flecha',15):''}</button>`).join('');
  /* columna 2 · resultado */
  let col2 = `<div class="arbol-vacio">${svg('atras',18)}<span>Primero elige la contactabilidad</span></div>`;
  if(G.contacto){
    const items = Object.entries(TIPIF[G.contacto].items), grupos = unico(items.map(([,v])=>v.sub||''));
    col2 = grupos.map(gr=>`${gr?`<div class="res-g">${gr}</div>`:''}${items.filter(([,v])=>(v.sub||'')===gr).map(([c,v])=>`<button class="nodo nodo-s ${G.tip===c?'on':''}" style="--c:${colTip(c)}" onclick="G.tip='${c}';pintarPanel()"><span class="nodo-t"><b>${v.n}</b></span>${G.tip===c?svg('flecha',14):''}</button>`).join('')}`).join('');
  }
  /* columna 3 · detalle */
  let col3 = `<div class="arbol-vacio">${svg('atras',18)}<span>${G.contacto ? 'Ahora elige el resultado' : 'El detalle aparece al elegir el resultado'}</span></div>`;
  if(G.tip){
    const d = [];
    if(vivas.length > 1) d.push(`<div class="campo"><label>Obligación gestionada</label><select class="inp" id="gcOb" onchange="G.ob=this.value;pintarPanel()">${vivas.map(o=>`<option value="${o.id}" ${o.id===G.ob?'selected':''}>${o.id} · ${esc(o.banco)} · ${money(o.saldo)}</option>`).join('')}</select></div>`);
    if(G.contacto==='TERCERO') d.push(`<div class="campo"><label>Nombre del tercero *</label><input class="inp" id="gcTer" value="${esc(G.tercero||'')}" oninput="G.tercero=this.value" placeholder="Obligatorio"></div>
      <div class="campo"><label>Parentesco *</label><select class="inp" id="gcPar" onchange="G.paren=this.value"><option value="">Selecciona</option>${PARENTESCOS.map(p=>`<option ${G.paren===p?'selected':''}>${p}</option>`).join('')}</select></div>`);
    if(t.dato) d.push(`<div class="campo"><label>${t.dato} nuevo *</label><input class="inp" id="gcDato" value="${esc(G.dato||'')}" oninput="G.dato=this.value" placeholder="${t.dato==='Teléfono'?'3001234567':t.dato==='Correo'?'nombre@correo.com':'Calle, número y ciudad'}"></div>`);
    if(G.tip==='PRO') d.push(`<div class="campo"><label>Fecha de la promesa *</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),2)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Valor prometido *</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div>`);
    if(G.tip==='VLL') d.push(`<div class="campo"><label>Volver a llamar el</label><input class="inp" type="date" id="gcAg" value="${G.agenda||sumarHabiles(iso(HOY),1)}" onchange="G.agenda=this.value"></div>
      <div class="campo"><label>Hora</label><input class="inp" type="time" id="gcHora" value="${G.hora||'10:00'}" onchange="G.hora=this.value"></div>`);
    if(t.conf) d.push(`<div class="campo"><label>Valor que dice haber pagado</label><input class="inp num" id="gcVal" value="${G.valor?money(G.valor):''}" placeholder="$ 0" oninput="G.valor=soloNum(this.value)"></div>
      <p class="mini">Si pagó por fuera de la pasarela, carga el soporte en la pestaña Pagos para que recaudo lo cruce.</p>`);
    if(G.contacto==='DIRECTO' && !neg && !t.conf && !t.esp) d.push(`<div class="campo"><label>Motivo de no pago</label><select class="inp" id="gcMnp" onchange="G.mnp=this.value||null"><option value="">No lo informa</option>${MOTIVOS_NP.map(m=>`<option ${G.mnp===m?'selected':''}>${m}</option>`).join('')}</select></div>`);
    if(t.esp) d.push(`<div class="alerta al-azul" style="margin:0">${svg('candado')}<div><b>Sale del marcador</b><p>Al guardar, la obligación queda como "${ESPECIALES[t.esp].nombre}" y no se vuelve a llamar.</p></div></div>`);
    if(neg) d.push(`<div class="alerta al-menta" style="margin:0">${svg('acuerdo')}<div><b>${G.tip==='EXC'?'Trámite de excepción':'Negociación'}</b><p>El simulador calcula el valor con la política del mes y te dice si lo apruebas tú o va a comité.${promo?` SMS promo vigente: ${money(promo.valor)}.`:''}</p></div></div>`);
    col3 = d.length ? `<div style="display:flex;flex-direction:column;gap:11px">${d.join('')}</div>` : `<div class="arbol-vacio" style="color:var(--menta)">${svg('check',18)}<span>Sin datos adicionales. Escribe la observación y guarda.</span></div>`;
  }
  const obligNota = ['NEG','RCL','INS','LIQ'].includes(G.tip);
  const cuerpo = `<div class="arbol">
      <div class="arbol-col"><div class="arbol-h"><i>1</i>Contactabilidad</div>${col1}</div>
      <div class="arbol-col ${G.contacto?'':'apagada'}"><div class="arbol-h"><i>2</i>Resultado</div>${col2}</div>
      <div class="arbol-col ${G.tip?'':'apagada'}"><div class="arbol-h"><i>3</i>Detalle</div>${col3}</div>
    </div>
    ${G.tip && !neg ? `<div class="gest-obs"><div class="campo"><label>Observación${obligNota?' *':''}</label><textarea class="inp" id="gcNota" rows="2" oninput="G.nota=this.value" placeholder="Qué dijo, compromisos y próximos pasos">${esc(G.nota||'')}</textarea></div>
      <div class="chips" style="margin-top:6px">${(FRASES[G.contacto]||[]).map(fz=>`<button onclick="G.nota=((G.nota||'')+' ${fz}.').trim();pintarPanel()">+ ${fz}</button>`).join('')}</div></div>` : ''}`;
  const resumen = G.contacto ? `<span class="gest-ruta">${TIPIF[G.contacto].nombre}${G.tip?` ${svg('flecha',12)} ${TIP[G.tip].n}`:''}</span>` : `<span class="mini">Sigue los tres pasos de izquierda a derecha</span>`;
  const pie = `<div class="gest-f">${resumen}<div class="fila" style="gap:8px">${!G.tip ? `<button class="btn" disabled>${svg('check')} Guardar gestión</button>`
      : neg ? `<button class="btn" onclick="abrirNegociacion('${ced}')">${svg('acuerdo')} Abrir simulador de negociación</button>`
      : `<button class="btn btn-sec" onclick="guardarGestionConsola(false)">${svg('check')} Guardar</button><button class="btn" onclick="guardarGestionConsola(true)">Guardar y siguiente ${svg('flecha')}<span class="atajo">Ctrl+Enter</span></button>`}</div></div>`;
  return marco(cuerpo, pie);
}
function pintarPanel(){
  const el = $('#pgest'); if(!el || !R.sel) return;
  el.outerHTML = tarjetaGestion(R.sel);
  if(LLAMADA){ tickCrono(); if(!_crono) _crono = setInterval(tickCrono, 1000); }
}
function guardarGestionConsola(siguiente){
  const ced = R.sel, o = ob(G.ob), t = TIP[G.tip];
  if(!G.contacto || !G.tip) return toast('err','Falta el resultado','Elige la contactabilidad y el resultado.');
  if(G.contacto==='TERCERO' && (!(G.tercero||'').trim() || !G.paren)) return toast('err','Faltan los datos del tercero','Nombre y parentesco son obligatorios.');
  if(t.dato && !(G.dato||'').trim()) return toast('err', `Escribe el ${t.dato.toLowerCase()} nuevo`);
  if(G.tip==='PRO' && !(G.valor > 0)) return toast('err','Falta el valor prometido');
  if(['NEG','RCL','INS','LIQ'].includes(G.tip) && !(G.nota||'').trim()) return toast('err','Escribe la observación','Este resultado necesita el detalle de lo que dijo el titular.');
  const auto = G.tip==='PRO' ? `Promete pagar ${money(G.valor)} el ${fecha(G.agenda||sumarHabiles(iso(HOY),2))}.`
    : G.tip==='VLL' ? `Volver a llamar el ${fecha(G.agenda||sumarHabiles(iso(HOY),1))} a las ${G.hora||'10:00'}.`
    : t.dato ? `${t.dato} nuevo: ${G.dato.trim()}.` : t.conf && G.valor ? `Dice haber pagado ${money(G.valor)}.` : '';
  const g = {id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced, u:SES.id, ts:ahora(), contacto:G.contacto, tip:G.tip, nota:[auto, (G.nota||'').trim()].filter(Boolean).join(' '),
    canal:'Llamada saliente', duracion: LLAMADA ? Math.round((Date.now()-LLAMADA.t0)/1000) : null};
  if(G.contacto==='TERCERO'){ g.tercero = G.tercero.trim(); g.parentesco = G.paren; tit(ced).terceros.push({nombre:g.tercero, parentesco:g.parentesco, ts:g.ts}); }
  if(G.mnp){ g.mnp = G.mnp; o.mnp = G.mnp; }
  if(t.agenda) g.agenda = G.agenda || sumarHabiles(iso(HOY), G.tip==='PRO'?2:1);
  if(G.valor) g.valor = G.valor;
  if(t.dato){ const ti = tit(ced); if(t.dato==='Teléfono') ti.tels.push(G.dato.trim()); else if(t.dato==='Correo') ti.email = G.dato.trim(); else ti.direccion = G.dato.trim(); }
  if(t.esp){ o.esp = t.esp; auditar(SES.id, 'Estado especial', `${o.id} marcado como ${ESPECIALES[o.esp].nombre}: sale del marcador`); }
  S.gestiones.push(g); auditar(SES.id, 'Gestión', `${ced} · ${TIPIF[G.contacto].nombre} → ${t.n}`); indexar(); guardar();
  detenerLlamada(); toast('ok', 'Gestión guardada', `${tit(ced).nombre} · ${t.n}`);
  if(siguiente){
    const cola = colaConsola(), lista = cola ? filtrarCola(cola) : [];
    const i = lista.findIndex(x=>x.o.ced===ced), prox = lista.slice(i+1).find(x=>!gestionadoHoy(x.o.ced)) || lista.find(x=>!gestionadoHoy(x.o.ced) && x.o.ced!==ced);
    if(prox){ R.sel = prox.o.ced; R.tab = null; }
  }
  G = {ced:R.sel}; render(); if(siguiente) scrollTo({top:0, behavior:'instant'});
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
