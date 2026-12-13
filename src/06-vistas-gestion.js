/* ============================================================================
   06 · VISTAS DE GESTIÓN — bandeja del asesor, búsqueda, ficha del titular (gestión,
   negociación, acuerdos, pagos, historial), acuerdos de pago y comité de excepciones.
   ============================================================================ */

/* ================================================================ BANDEJA DEL ASESOR */
VISTAS.bandeja = function(){
  const cola = colaAsesor(SES.id), p = productividad(SES.id), hoy = iso(HOY);
  const gHoy = S.gestiones.filter(g=>g.u===SES.id && iso(g.ts)===hoy);
  const meta = metaDe(PER_ACTUAL, SES.casa) / Math.max(1, S.usuarios.filter(u=>u.rol==='asesor' && u.casa===SES.casa).length);
  const filtro = R.tab || 'prioridad';
  const lista = filtro==='prioridad' ? cola.filter(x=>x.prio>=70) : filtro==='promo' ? cola.filter(x=>x.promo) : filtro==='sin' ? cola.filter(x=>!x.ug || (HOY-x.ug.ts)>10*DIA) : cola;
  head('Mi bandeja', `${esc(casa(SES.casa).nombre)} · ${num(cola.length)} obligaciones asignadas en el marcador`);
  return `<div class="kpis k4">
    ${kpi(0,'Gestiones de hoy', cuenta(gHoy.length,'num'), `${gHoy.filter(esContactoDirecto).length} con contacto directo`, {ic:'telefono'})}
    ${kpi(1,'Prioridades', cuenta(cola.filter(x=>x.prio>=70).length,'num'), 'cuotas, promesas y agendados', {ic:'alerta', c:'var(--fucsia)'})}
    ${kpi(2,'Acuerdos del mes', cuenta(p.acuerdos,'num'), money(p.valorAcuerdos), {ic:'acuerdo', c:'var(--azul)'})}
    ${kpi(3,'Recaudo de mi cartera', cuenta(p.recaudo), `${pct(p.recaudo/meta*100)} de mi meta de ${money(meta)}`, {ic:'recaudo', w:clamp(p.recaudo/meta*100,0,100)})}
  </div>
  <div class="fila-sp" style="margin-bottom:14px;flex-wrap:wrap">
    <div class="seg">${[['prioridad','Prioridades'],['promo','SMS promo'],['sin','Sin gestión reciente'],['todas','Toda mi cartera']].map(([k,t])=>`<button class="${filtro===k?'on':''}" onclick="R.tab='${jsq(k)}';render()">${t}</button>`).join('')}</div>
    <div class="buscador" style="min-width:260px"><span>${svg('buscar')}</span><input class="inp" placeholder="Buscar por cédula o nombre" oninput="filtrarBandeja(this.value)"></div>
  </div>
  <div id="bandejaLista">${pintarBandeja(lista)}</div>`;
};
function pintarBandeja(lista){
  if(!lista.length) return card('Sin pendientes', '', vacio('No hay obligaciones en este filtro', 'Prueba con "Toda mi cartera".'));
  return lista.slice(0, 120).map((x,i)=>{ const t = tit(x.o.ced);
    return `<div class="item click" style="--i:${i};--c:var(--${x.col==='gris'?'suave':x.col})" onclick="verTitular('${jsq(x.o.ced)}')" data-b="${esc((t.nombre+' '+t.ced).toLowerCase())}">
      <div class="item-ic">${svg(x.ic)}</div>
      <div class="item-b"><b>${esc(t.nombre)}</b><p>${t.ced} · ${esc(x.o.banco)} · ${esc(x.o.producto)} · ${franjaDe(x.o).nombre}</p></div>
      <div style="flex:none;text-align:right;margin-right:8px" class="mini">${x.razon}${x.ug?`<div class="tenue">Última: ${TIP[x.ug.tip]?.n||''}</div>`:''}</div>
      <div class="item-v"><b>${money(x.o.saldo)}</b><span>saldo</span></div></div>`; }).join('') + (lista.length>120 ? `<p class="mini" style="text-align:center;margin-top:10px">Se muestran 120 de ${num(lista.length)}. Usa el buscador para encontrar una en particular.</p>` : '');
}
function filtrarBandeja(q){ q = q.toLowerCase().trim(); $$('#bandejaLista .item').forEach(el=>el.style.display = !q || el.dataset.b.includes(q) ? '' : 'none'); }

/* ================================================================ BUSCAR TITULAR */
VISTAS.buscar = function(){
  head('Buscar titular', 'Por cédula, nombre, número de obligación o referencia de pago');
  R._post = () => { const i = $('#bq'); if(i){ i.focus(); if(R.sel) buscarTitular(R.sel); } };
  return card('Búsqueda', SES.rol==='asesor' ? 'Solo verás titulares de tu cartera asignada' : SES.rol==='coordinador' ? 'Cartera de tu casa' : 'Toda la cartera',
    `<div class="buscador"><span>${svg('buscar')}</span><input class="inp" id="bq" placeholder="Ej.: 1032456789, Gómez, OB00123 o REF700014" value="${esc(R.sel||'')}" oninput="R.sel=this.value;buscarTitular(this.value)"></div><div id="bres" style="margin-top:14px">${vacio('Escribe al menos 3 caracteres')}</div>`);
};
function buscarTitular(q){
  q = (q||'').toLowerCase().trim(); const out = $('#bres'); if(!out) return;
  if(q.length < 3){ out.innerHTML = vacio('Escribe al menos 3 caracteres'); return; }
  const f = alcance(), ref = S.acuerdos.find(a=>a.ref.toLowerCase()===q);
  const ceds = unico(S.obligaciones.filter(o=>f(o) && (o.ced.includes(q) || o.id.toLowerCase()===q || (ref && ref.ob===o.id) || tit(o.ced).nombre.toLowerCase().includes(q))).map(o=>o.ced)).slice(0, 40);
  out.innerHTML = ceds.length ? ceds.map((c,i)=>{ const t = tit(c), obs = IX.obsDe[c]; return `<div class="item click" style="--i:${i}" onclick="verTitular('${jsq(c)}')"><div class="item-ic"><span class="tit" style="font-size:16px">${iniciales(t.nombre)}</span></div>
    <div class="item-b"><b>${esc(t.nombre)}</b><p>${c} · ${esc(t.ciudad)} · ${obs.length} obligación(es) · ${tipoCartera(c)}</p></div><div class="item-v"><b>${money(saldoTitular(c))}</b><span>saldo total</span></div></div>`; }).join('')
    : vacio('Sin resultados en tu alcance');
}

/* ================================================================ FICHA DEL TITULAR */
VISTAS.cliente = function(){
  const ced = R.sel, t = tit(ced); if(!t){ head('Titular'); return vacio('Titular no encontrado'); }
  const f = alcance(), obs = (IX.obsDe[ced]||[]);
  if(!obs.some(f)){ head('Titular'); return card('Sin acceso', '', vacio('Este titular no hace parte de tu cartera asignada')); }
  const tab = R.tab || 'gestionar', saldo = sum(obs,o=>o.saldo);
  const promInc = promesasIncumplidas(ced), excPrev = obs.flatMap(o=>IX.excDe[o.id]||[]);
  const promo = obs.map(o=>promoVigente(o.id)).find(Boolean), a = S.asig[obs[0].id];
  const esp = obs.find(o=>o.esp);
  const acsV = obs.map(o=>acuerdoVigente(o.id)).filter(Boolean);
  head(esc(t.nombre), `${docCorto(ced)} · ${esc(t.ciudad)} · ${tipoCartera(ced)}`, `<button class="btn btn-sec btn-sm" onclick="volver()">${svg('atras')} Volver</button>`);
  const tabs = [['gestionar','Gestionar'],['negociar','Negociar'],['acuerdos',`Acuerdos<span class="cnt">${obs.flatMap(o=>acuerdosDe(o.id)).length}</span>`],['pagos',`Pagos<span class="cnt">${obs.flatMap(o=>IX.pagDe[o.id]||[]).length}</span>`],['historial',`Historial<span class="cnt">${obs.flatMap(o=>gestionesDe(o.id)).length}</span>`],['contacto','Datos de contacto']];
  let cuerpo = '';
  if(tab==='gestionar') cuerpo = formGestion(ced, obs);
  else if(tab==='negociar') cuerpo = panelNegociacion(ced, obs);
  else if(tab==='acuerdos') cuerpo = panelAcuerdos(obs);
  else if(tab==='pagos') cuerpo = panelPagos(ced, obs);
  else if(tab==='historial') cuerpo = panelHistorial(obs);
  else cuerpo = panelContacto(t);
  return `
  <div class="card"><div class="card-b"><div class="ficha-h">
    <div class="ficha-av">${iniciales(t.nombre)}</div>
    <div style="flex:1;min-width:220px"><h2>${esc(t.nombre)}</h2>
      <div class="fila" style="margin-top:8px;gap:6px">
        <span class="bdg bdg-blanco">${tipoCartera(ced)}</span>
        ${a?`<span class="bdg bdg-azul">${esc(casa(a.casa).nombre)} · ${esc(usr(a.asesor).nombre)}</span>`:''}
        ${esp?`<span class="bdg bdg-${ESPECIALES[esp.esp].c==='fucsia'?'fucsia':'azul'}">${svg('candado',11)} ${ESPECIALES[esp.esp].nombre} · fuera del marcador</span>`:''}
        ${promo?`<span class="bdg bdg-menta vivo">SMS promo hasta el ${fechaCorta(promo.campana.hasta)}: ${money(promo.valor)}</span>`:''}
        ${acsV.length?`<span class="bdg bdg-menta">${acsV.length} acuerdo(s) vigente(s)</span>`:''}
        ${promInc?`<span class="bdg bdg-fucsia">${promInc} promesa(s) incumplida(s)</span>`:''}
        ${excPrev.length?`<span class="bdg bdg-gris">${excPrev.length} excepción(es) previas</span>`:''}
      </div></div>
    <div class="dl" style="flex:1;min-width:300px;grid-template-columns:repeat(3,1fr)">
      <div class="dt"><div class="dt-l">Saldo total</div><div class="dt-v">${cuenta(saldo)}</div></div>
      <div class="dt"><div class="dt-l">Obligaciones</div><div class="dt-v">${obs.length}</div><div class="dt-s">${unico(obs.map(o=>o.banco)).length} banco(s)</div></div>
      <div class="dt"><div class="dt-l">Mora máxima</div><div class="dt-v">${num(Math.max(...obs.map(diasMora)))} d</div><div class="dt-s">${franjaDe(obs.reduce((m,o)=>diasMora(o)>diasMora(m)?o:m)).nombre}</div></div>
    </div></div></div></div>
  ${card('Obligaciones del titular', 'Compradas a los bancos · saldo de capital al día', `<div class="tbl-wrap"><table class="t"><thead><tr><th>Obligación</th><th>Banco / portafolio</th><th>Producto</th><th class="num">Capital comprado</th><th class="num">Saldo</th><th class="num">Días de mora</th><th>Estado</th></tr></thead><tbody>
    ${obs.map((o,i)=>`<tr class="anim" style="--i:${i}"><td><b>${o.id}</b><div class="mini">Nro. banco ${o.numOrig}</div></td><td>${esc(o.banco)}<div class="mini">${o.port} · compra ${fecha(IX.port[o.port].compra)}</div></td><td>${esc(o.producto)}</td>
      <td class="num">${money(o.capital)}</td><td class="num"><b>${money(o.saldo)}</b>${o.condonado?`<div class="mini">condonado ${money(o.condonado)}</div>`:''}</td><td class="num">${num(diasMora(o))}</td>
      <td>${o.esp?`<span class="bdg bdg-azul">${ESPECIALES[o.esp].nombre}</span>`:`<span class="bdg ${o.estado==='PAGADA'?'bdg-menta':o.estado==='ACUERDO'?'bdg-azul':'bdg-gris'}">${estadoOb(o)}</span>`}</td></tr>`).join('')}</tbody></table></div>`, {flush:true})}
  <div class="tabs">${tabs.map(([k,t])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${jsq(k)}';render()">${t}</button>`).join('')}</div>
  ${cuerpo}`;
};

/* ---------------------------------------------------------------- gestionar */
function formGestion(ced, obs){
  const vivas = obs.filter(enMarcador), esp = obs.find(o=>o.esp);
  const ug = obs.flatMap(o=>gestionesDe(o.id)).sort((a,b)=>b.ts-a.ts).slice(0,4);
  if(SES.rol==='recaudo' || SES.rol==='admin') return card('Gestión', '', vacio('Tu perfil consulta, no gestiona', 'La gestión la registran asesores y coordinadores.'));
  return `<div class="g-21">${card('Registrar gestión', 'El árbol cambia según el tipo de contacto', `
    ${esp?`<div class="alerta al-azul">${svg('candado')}<div><b>${ESPECIALES[esp.esp].nombre}</b><p>Esta obligación está excluida del marcador. Solo se registran novedades del proceso; no se negocia.</p></div></div>`:''}
    <div class="form-g">
      <div class="campo"><label>Obligación</label><select class="inp" id="gOb">${obs.map(o=>`<option value="${o.id}" ${!enMarcador(o)?'':''}>${o.id} · ${esc(o.banco)} · ${money(o.saldo)}</option>`).join('')}</select></div>
      <div class="campo"><label>Canal</label><select class="inp" id="gCanal"><option>Llamada saliente</option><option>Llamada entrante</option><option>WhatsApp</option><option>SMS</option><option>Correo</option><option>Visita</option></select></div>
      <div class="campo span2"><label>Tipo de contacto</label><div class="seg" id="gCont">${Object.entries(TIPIF).map(([k,g],i)=>`<button type="button" class="${i===0?'on':''}" data-k="${k}" onclick="elegirContacto('${jsq(k)}')">${g.nombre}</button>`).join('')}</div></div>
      <div class="campo span2"><label>Resultado</label><select class="inp" id="gTip" onchange="cambioTip()"></select></div>
      <div class="campo" id="gTerc1" style="display:none"><label>Nombre del tercero</label><input class="inp" id="gTercero" placeholder="Obligatorio"></div>
      <div class="campo" id="gTerc2" style="display:none"><label>Parentesco</label><select class="inp" id="gParen"><option value="">Selecciona</option>${PARENTESCOS.map(p=>`<option>${p}</option>`).join('')}</select></div>
      <div class="campo" id="gMnpC"><label>Motivo de no pago</label><select class="inp" id="gMnp"><option value="">No informa</option>${motivosNP().map(m=>`<option ${obs[0].mnp===m?'selected':''}>${m}</option>`).join('')}</select></div>
      <div class="campo" id="gAgC"><label>Próximo contacto / fecha de promesa</label><input class="inp" id="gAg" type="date" value="${sumarHabiles(iso(HOY),2)}"></div>
      <div class="campo span2"><label>Observación</label><textarea class="inp" id="gNota" placeholder="Qué dijo el titular, compromisos y próximos pasos"></textarea></div>
    </div>
    <div class="fila" style="margin-top:14px;justify-content:flex-end"><button class="btn" onclick="guardarGestion('${jsq(ced)}')">${svg('check')} Guardar gestión</button></div>`)}
    ${card('Últimas gestiones', 'Quién tocó al titular y qué pasó', ug.length ? `<div class="tl">${ug.map((g,i)=>`<div class="tl-it" style="--i:${i};--c:${esContactoDirecto(g)?'var(--menta)':g.contacto==='TERCERO'?'var(--azul)':'var(--tenue)'}"><b>${TIP[g.tip]?.n||g.tip}</b><div class="mini">${fechaHora(g.ts)} · ${esc(autorGestion(g))}</div>${g.tipCliente?`<div class="mini">Tipificación de la casa: ${esc(g.tipCliente)}</div>`:''}<p>${esc(g.nota||'')}</p></div>`).join('')}</div>` : vacio('Sin gestiones previas'))}
  </div>`;
}
function elegirContacto(k){
  $$('#gCont button').forEach(b=>b.classList.toggle('on', b.dataset.k===k));
  const items = Object.entries(TIPIF[k].items);
  $('#gTip').innerHTML = items.map(([c,t])=>`<option value="${c}">${t.n}</option>`).join('');
  $('#gTerc1').style.display = $('#gTerc2').style.display = k==='TERCERO' ? '' : 'none';
  $('#gMnpC').style.display = k==='DIRECTO' ? '' : 'none';
  cambioTip();
}
function cambioTip(){ const t = TIP[$('#gTip')?.value]; if($('#gAgC')) $('#gAgC').style.opacity = t?.agenda ? 1 : .55; }
VISTAS.cliente._post = null;
function guardarGestion(ced){
  const k = $('#gCont button.on').dataset.k, tip = $('#gTip').value, nota = $('#gNota').value.trim(), obId = $('#gOb').value;
  if(k==='TERCERO' && (!$('#gTercero').value.trim() || !$('#gParen').value)) return toast('err','Falta el tercero','Con contacto de tercero son obligatorios el nombre y el parentesco.');
  if(!nota) return toast('err','Escribe la observación');
  const g = {id:'G'+String(S.seq.g++).padStart(6,'0'), ob:obId, ced, u:SES.id, ts:ahora(), contacto:k, tip, nota, canal:$('#gCanal').value};
  if(k==='TERCERO'){ g.tercero = $('#gTercero').value.trim(); g.parentesco = $('#gParen').value; tit(ced).terceros.push({nombre:g.tercero, parentesco:g.parentesco, ts:g.ts}); }
  if(k==='DIRECTO' && $('#gMnp').value){ g.mnp = $('#gMnp').value; ob(obId).mnp = g.mnp; }
  if(TIP[tip]?.agenda) g.agenda = $('#gAg').value;
  if(TIP[tip]?.esp){ const o = ob(obId); o.esp = TIP[tip].esp; auditar(SES.id, 'Estado especial', `${obId} marcado como ${ESPECIALES[o.esp].nombre}: sale del marcador`); }
  S.gestiones.push(g); auditar(SES.id, 'Gestión', `${ced} · ${TIP[tip].n}`); indexar(); guardar();
  toast('ok','Gestión guardada', TIP[tip].n);
  if(TIP[tip]?.neg){ R.tab = 'negociar'; R.neg = {ob:obId, modalidad:TIP[tip].neg}; R._negArch = null; } render();
  if(TIP[tip]?.esp) toast('info','Fuera del marcador', 'La obligación ya no aparecerá en la bandeja.');
}
/* inicializa el árbol de tipificación al pintar la pestaña */
const _renderBase = render;
render = function(){ _renderBase(); if(R.vista==='cliente' && (R.tab||'gestionar')==='gestionar' && $('#gTip')) elegirContacto('DIRECTO'); if(R.vista==='cliente' && R.tab==='negociar' && $('#ngOb')) calcNegociacion(true); };

/* ---------------------------------------------------------------- negociar */
function panelNegociacion(ced, obs){
  const rp = R.reemplazo && obs.some(o=>o.id===R.reemplazo.ob) && acuerdoVigente(R.reemplazo.ob)?.id === R.reemplazo.ac ? R.reemplazo : null;   // cambio de acuerdo en curso (de este cliente)
  const vivas = obs.filter(o=>enMarcador(o) && (!acuerdoVigente(o.id) || rp?.ob === o.id)), conAc = obs.filter(o=>enMarcador(o) && acuerdoVigente(o.id) && rp?.ob !== o.id);
  if(SES.rol==='recaudo' || SES.rol==='admin') return card('Negociación', '', vacio('Tu perfil no negocia'));
  if(!vivas.length) return conAc.length ? conAc.map(o=>card('Negociación', '', avisoAcuerdoVigente(acuerdoVigente(o.id)))).join('') : card('Negociación', '', vacio('No hay obligaciones disponibles para negociar', 'Todas están pagadas o fuera del marcador.'));
  /* b19/b20 (Mario 13/12): el simulador muestra solo la modalidad que se eligió en el árbol (pago total o cuotas); la
     excepción, pago total o cuotas. El abono ya no se negocia (es una promesa). */
  const mods = R.neg?.mods || ['TOTAL','CUOTAS'];
  const sel = rp ? rp.ob : R.neg?.ob && vivas.some(o=>o.id===R.neg.ob) ? R.neg.ob : vivas[0].id, mod = mods.includes(R.neg?.modalidad) ? R.neg.modalidad : mods[0];
  const avisos = (rp ? `<div class="alerta al-azul">${svg('reiniciar')}<div style="flex:1"><b>Estás cambiando el acuerdo ${esc(rp.ac)}</b><p>El nuevo acuerdo parte del saldo de hoy (${money(ob(rp.ob).saldo)}): lo pagado ya bajó la deuda. Al crearlo, el anterior queda ${cuotaCompletaPagada(S.acuerdos.find(x=>x.id===rp.ac)) ? '"Renegociado"' : '"Incumplido" (no pagó ninguna cuota completa)'}. Motivo: ${esc(rp.motivo)}</p></div><button class="btn btn-sec btn-sm" onclick="R.reemplazo=null;cerrarModal();render()">Cancelar el cambio</button></div>` : '')
    + (conAc.length ? `<div class="alerta al-azul">${svg('info')}<div style="flex:1"><b>${conAc.length === 1 ? `La obligación ${conAc[0].id} tiene` : `${conAc.length} obligaciones tienen`} un acuerdo vigente</b><p>No se puede ingresar otro acuerdo sobre ${conAc.length === 1 ? 'ella' : 'ellas'}; si el cliente quiere cambiarlo, usa "Cambiar el acuerdo".</p></div>${conAc.map(o=>`<button class="btn btn-sec btn-sm" onclick="modalAcuerdoVigente('${jsq(acuerdoVigente(o.id).id)}')">${esc(o.id)}</button>`).join('')}</div>` : '');
  return avisos + `<div class="g-21">
    ${card('Simulador de negociación', 'Política del mes + atribución de tu cargo, en vivo', `<div class="form-g">
      <div class="campo span2"><label>Obligación</label><select class="inp" id="ngOb" onchange="calcNegociacion(true)">${vivas.map(o=>`<option value="${o.id}" ${o.id===sel?'selected':''}>${o.id} · ${esc(o.banco)} · ${esc(o.producto)} · saldo ${money(o.saldo)} · ${num(diasMora(o))} días</option>`).join('')}</select></div>
      <div class="campo span2"><label>Modalidad${mods.length===1 ? ' <span class="mini">· la que elegiste al ingresar la gestión</span>' : ''}</label><div class="seg" id="ngMod">${[['TOTAL','Pago total'],['CUOTAS','Acuerdo a cuotas'],['ABONO','Abono']].filter(([k])=>mods.includes(k)).map(([k,t])=>`<button type="button" class="${k===mod?'on':''}" data-k="${k}" onclick="$$('#ngMod button').forEach(b=>b.classList.toggle('on',b.dataset.k==='${jsq(k)}'));calcNegociacion(true)">${t}</button>`).join('')}</div></div>
      <div class="campo" id="ngCuoC"><label>Número de cuotas</label><select class="inp" id="ngCuo" onchange="calcNegociacion()">${[2,3,4,5,6,8,10,12,18,24].map(n=>`<option ${n===6?'selected':''}>${n}</option>`).join('')}</select></div>
      <div class="campo"><label>Fecha del primer pago</label><input class="inp" type="date" id="ngF" min="${iso(HOY)}" value="${sumarHabiles(iso(HOY),2)}" onchange="calcNegociacion()"></div>
      <div class="campo span2" id="ngAboC" style="display:none"><label>Valor del abono</label><input class="inp num" id="ngAbo" value="500000" oninput="calcNegociacion()"></div>
      <div class="campo span2" id="ngDescC"><label>Descuento sobre el saldo: <b class="dato" id="ngDv" style="color:var(--txt)">0 %</b></label><div class="desc-ctl"><button type="button" class="btn-ic desc-pm" onclick="ajustarDesc(-1)" aria-label="Bajar 1 %">−</button><input type="range" class="rango" id="ngD" min="0" max="90" step="1" value="0" oninput="calcNegociacion()"><button type="button" class="btn-ic desc-pm" onclick="ajustarDesc(1)" aria-label="Subir 1 %">+</button><span class="desc-num"><input class="inp num" id="ngDn" inputmode="numeric" value="0" oninput="escribirDesc(this.value)" aria-label="Descuento en %"> %</span></div><div class="fila-sp mini"><span>0 %</span><span id="ngMaxTxt"></span><span>90 %</span></div></div>
    </div><div id="ngSug" style="margin-top:14px"></div>`)}
    <div>${card('Resultado', '', `<div id="ngRes"></div>`)}</div>
  </div>`;
}
function calcNegociacion(reset){
  if(!$('#ngMod button.on')) $('#ngMod button')?.classList.add('on');   // nunca queda sin modalidad marcada
  const o = ob($('#ngOb').value), mod = $('#ngMod button.on').dataset.k, n = mod==='CUOTAS' ? +$('#ngCuo').value : 1;
  $('#ngCuoC').style.display = mod==='CUOTAS' ? '' : 'none'; $('#ngAboC').style.display = mod==='ABONO' ? '' : 'none'; $('#ngDescC').style.display = mod==='ABONO' ? 'none' : '';
  const max = descuentoMaxPolitica(o, mod, n), promo = promoVigente(o.id);
  if($('#ngSug')) $('#ngSug').innerHTML = cajaSugerencia(o, promo);
  /* b18: en el trámite de excepción el descuento arranca donde se acaba la atribución propia (asesor 15 % → desde 16 %) */
  const atribPropia = S.atrib[SES.rol==='coordinador'?'coordinador':'asesor'], minExc = R.neg?.exc ? Math.min(90, Math.floor(atribPropia) + 1) : 0;
  $('#ngD').min = minExc; if(+$('#ngD').value < minExc) $('#ngD').value = minExc;
  if(reset){ $('#ngD').value = R.neg?.exc ? Math.max(minExc, Math.min(max, minExc)) : mod==='TOTAL' && promo ? Math.round((1-promo.valor/o.saldo)*100) : Math.min(max, atribPropia); }
  const d = mod==='ABONO' ? 0 : +$('#ngD').value;
  $('#ngDv').textContent = pct(d,0); const dn = $('#ngDn'); if(dn && document.activeElement !== dn) dn.value = d; $('#ngMaxTxt').innerHTML = `${R.neg?.exc ? `excepción desde <b style="color:var(--fucsia)">${pct(minExc,0)}</b> · ` : ''}máx. política <b style="color:var(--azul)">${pct(max,1)}</b>`;
  let valor = mod==='ABONO' ? Math.min(o.saldo, soloNum($('#ngAbo').value)) : valorConDescuento(o.saldo, d);
  /* el deslizador va en % enteros y no siempre cae exacto en el valor del SMS: si está en el % de la promoción, el valor es el de la promoción (Mario 2026-12-02) */
  if(promo && mod==='TOTAL' && (Math.abs(valor - promo.valor) < 1000 || d === Math.round((1-promo.valor/o.saldo)*100))) valor = promo.valor;
  const nv = nivelAprobacion(o, mod, n, d, SES.rol, valor); let {dz, plan} = planDesagregado(valor, mod, n, $('#ngF').value, S.asig[o.id]?.casa || SES.casa);
  if(promo && mod==='TOTAL' && valor === promo.valor){   // el SMS dice "pague $X": ese es lo que paga el titular; honorarios e IVA salen de ahí
    dz = desglosarBruto(promo.valor, honDeCasa(S.asig[o.id]?.casa || SES.casa)); plan = [{n:1, fecha:$('#ngF').value, valor:promo.valor, pagado:0}]; valor = dz.sol; }
  const cuotaBaja = mod==='CUOTAS' && planCuotas(valor, n, $('#ngF').value)[0].valor < S.politica.cuotaMin;   // la cuota mínima es de la solución (sin honorarios ni IVA)
  const colN = {asesor:'var(--menta)', coordinador:'var(--azul)', direccion:'var(--fucsia)'};
  $('#ngRes').innerHTML = `<div class="sim-res">
      <span class="ante">${mod==='TOTAL'?'El titular paga':mod==='CUOTAS'?`El titular paga en ${n} cuotas`:'El titular abona'}</span>
      <div class="grande" style="color:var(--menta)">${money(dz.total)}</div>
      <div class="fila" style="margin-top:8px;gap:14px"><span class="mini">Saldo ${money(o.saldo)}</span>${mod!=='ABONO'?`<span class="mini">Condonación <b class="neg dato">${money(o.saldo-valor)}</b></span>`:''}</div>
      ${cajaDesglose(dz, mod==='ABONO' ? 'Abono a capital' : 'Solución para la empresa')}
      <div class="ante" style="margin-top:16px">Quién aprueba</div>
      <div class="nivel">${['asesor','coordinador','direccion'].map(k=>`<span class="${nv.nivel===k?'on':''}" style="--c:${colN[k]}">${{asesor:'Asesor (en línea)',coordinador:'Coordinador',direccion:'Comité de dirección'}[k]}</span>`).join('')}</div>
      <div class="alerta ${nv.promo?'al-menta':nv.enLinea?'al-menta':nv.fueraPolitica?'al-fucsia':'al-azul'}" style="margin:12px 0 0">${svg(nv.enLinea?'check':'comite')}<div><b>${nv.promo?'SMS promo vigente':nv.enLinea?'Aprobación en línea':'Requiere aprobación'}</b><p>${nv.motivo}</p></div></div>
      ${cuotaBaja?`<div class="alerta al-fucsia" style="margin:10px 0 0">${svg('alerta')}<div><b>Cuota por debajo del mínimo</b><p>La cuota mínima es ${money(S.politica.cuotaMin)}.</p></div></div>`:''}
      ${mod==='CUOTAS'?`<table class="t" style="margin-top:12px"><thead><tr><th>Cuota</th><th>Fecha</th><th class="num">El titular paga</th></tr></thead><tbody>${plan.map((c,i)=>`<tr class="anim" style="--i:${i}"><td>${c.n}</td><td>${fecha(c.fecha)}</td><td class="num">${money(c.valor)}</td></tr>`).join('')}</tbody></table>`:''}
      ${!nv.enLinea?`<div class="campo" style="margin-top:12px"><label>Soportes que acompañan la excepción</label><div style="display:grid;gap:4px">${SOPORTES_EXC.map(s=>`<label class="tx-chk"><input type="checkbox" class="ngSop" value="${esc(s)}"> ${esc(s)}</label>`).join('')}</div></div>
        <div class="campo" style="margin-top:10px"><label>Adjuntar los soportes (PDF o imagen, máx. 5 MB c/u)</label><input class="inp" type="file" id="ngArch" multiple accept="image/*,application/pdf" onchange="R._negArch=[...this.files]">${R._negArch?.length?`<span class="mini">Elegidos: ${R._negArch.map(f=>esc(f.name)).join(', ')}</span>`:''}</div>
        <div class="campo" style="margin-top:10px"><label>Justificación</label><textarea class="inp" id="ngJus" placeholder="Por qué se pide este descuento"></textarea></div>`:''}
      <button class="btn btn-bloque ${nv.enLinea?'':'btn-az'}" style="margin-top:14px" ${cuotaBaja||valor<=0?'disabled':''} onclick="confirmarNegociacion()">${nv.enLinea ? svg('acuerdo')+' Crear acuerdo y enviar al correo' : svg('comite')+' Enviar a '+(nv.nivel==='coordinador'?'coordinador':'comité de dirección')}</button>
    </div>`;
  R._negCalc = {o, mod, n, d, valor, plan, nv, dz};
}
/** Pago desagregado: solución + honorarios de la casa + IVA = lo que paga el titular (la directora, 07/11). */
function cajaDesglose(dz, etiqueta='Solución para la empresa'){
  if(!dz?.hon) return `<div class="mini" style="margin-top:8px">Sin honorarios de casa: todo lo que paga el titular es ${etiqueta.toLowerCase()}.</div>`;
  const f = (t, v, c) => `<div class="fila-sp" style="padding:5px 0;border-bottom:1px solid var(--linea)"><span>${t}</span><b class="dato" ${c?`style="color:${c}"`:''}>${money(v)}</b></div>`;
  return `<div class="desg" style="margin-top:12px;font-size:13px">${f(etiqueta, dz.sol, 'var(--menta)')}${f(`Honorarios de la casa (${pct(dz.pctHon,0)})`, dz.hon)}${f(`IVA (${pct(dz.pctIva,0)} de los honorarios)`, dz.iva)}
    <div class="fila-sp" style="padding:6px 0 0"><b>El titular paga</b><b class="dato">${money(dz.total)}</b></div>
    <p class="mini" style="margin-top:4px">La política y la condonación se calculan sobre la solución; al saldo solo se aplica la solución.</p></div>`;
}
/** Caja "Sugerencia de oferta" del simulador (fase 3.4). Es un supuesto: lo dice en pantalla. */
function cajaSugerencia(o, promo){
  if(promo) return `<div class="sug"><b>${svg('sms',14)} SMS promo vigente</b><p>Ofrece primero el valor de la promoción: ${money(promo.valor)}.</p></div>`;
  const s = sugerenciaOferta(o);
  const cuerpo = s.enf==='VALIDAR' ? '<p><b>No ofrecer todavía.</b></p>'
    : s.mod==='ABONO' ? `<p><b>Abono de ${money(s.abono)}</b> para mantener el contacto.</p>`
    : `<p><b>${s.mod==='TOTAL' ? 'Pago total' : s.n+' cuotas'}</b> · ofrecer desde <b class="dato">${money(s.vMax)}</b> (${pct(s.dMin,0)}) hasta <b class="dato">${money(s.vMin)}</b> (${pct(s.dMax,1)})${s.mod==='CUOTAS' ? ` · cuota de hasta ${money(s.cuota)} (con el mínimo descuento) a ${money(s.cuotaMin)}` : ''}</p>`;
  return `<div class="sug"><div class="fila-sp"><b>${svg('info',14)} Sugerencia de oferta</b><span class="bdg bdg-gris" title="Regla del prototipo por validar con la directora; se edita en Políticas">Supuesto</span></div>${cuerpo}
    <ul>${s.razones.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
    ${s.enf!=='VALIDAR' ? `<button type="button" class="btn btn-sec btn-xs" onclick="aplicarSugerencia()">${svg('check')} Aplicar sugerencia (empieza por el mínimo descuento)</button>` : ''}</div>`;
}
function aplicarSugerencia(){
  const o = ob($('#ngOb').value), s = sugerenciaOferta(o); if(s.enf==='VALIDAR') return;
  /* auditoría 13/12 (1.9): si la sugerencia es de una modalidad que el simulador no muestra, no se cambia la modalidad
     (eso dejaba el simulador trabado): se aplica solo el descuento mínimo sugerido */
  if(!$(`#ngMod button[data-k="${s.mod}"]`)){
    calcNegociacion(true); if(s.mod!=='ABONO'){ $('#ngD').value = Math.max(+$('#ngD').min||0, s.dMin); calcNegociacion(); }
    return toast('info','Sugerencia de otra modalidad', `La sugerencia es ${s.mod==='TOTAL'?'pago total':s.mod==='CUOTAS'?'a cuotas':'un abono'}; aquí se aplicó solo el descuento mínimo (${pct(s.dMin,0)}).`); }
  $$('#ngMod button').forEach(b=>b.classList.toggle('on', b.dataset.k===s.mod));
  if(s.mod==='CUOTAS') $('#ngCuo').value = s.n;
  if(s.mod==='ABONO') $('#ngAbo').value = money(s.abono);
  calcNegociacion(true);
  if(s.mod!=='ABONO'){ $('#ngD').value = s.dMin; calcNegociacion(); }
  toast('info','Sugerencia aplicada', s.mod==='ABONO' ? `Abono de ${money(s.abono)}` : `Empieza por ${pct(s.dMin,0)}; puedes subir hasta ${pct(s.dMax,1)}`);
}
function confirmarNegociacion(){
  const {o, mod, n, d, valor, plan, nv, dz} = R._negCalc, rp = R.reemplazo?.ob === o.id ? R.reemplazo : null;
  const f0 = $('#ngF')?.value || '';   // auditoría 13/12: sin fecha válida el plan salía con fechas NaN
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f0) || plan.some(c=>!/^\d{4}-\d{2}-\d{2}$/.test(c.fecha))) return toast('err','Falta la fecha del primer pago','Elige la fecha en que el titular hace el primer pago.');
  if(f0 < iso(HOY)) return toast('err','La fecha del primer pago ya pasó','Elige hoy o una fecha futura.');
  if(nv.enLinea){ R._crear = {o, mod, d, valor, plan, dz, origen: nv.promo ? 'SMS_PROMO' : 'POLITICA'}; return elegirCorreo(o.ced, 'crear'); }   // antes de enviar: confirmar el correo con el cliente
  const sop = $$('.ngSop').filter(x=>x.checked).map(x=>x.value), jus = $('#ngJus').value.trim(), archivos = $('#ngArch')?.files?.length ? $('#ngArch').files : R._negArch;
  if(!jus) return toast('err','Escribe la justificación','El comité decide con base en ella y los soportes.');
  const a = S.asig[o.id];
  const e = {id:'EXC-'+String(S.seq.exc++).padStart(5,'0'), ob:o.id, ced:o.ced, u:SES.id, casa:a?.casa||SES.casa, ts:ahora(), nivel:nv.nivel,
    propuesta:{modalidad:mod, cuotas:n, descPct:d, valor, saldo:o.saldo, f0, desg:desgGuardado(dz)}, motivo:jus, soportes:sop, estado:'EN_ESTUDIO', decisiones:[],
    ...(rp ? {reemplaza:rp.ac, reemplazoMotivo:rp.motivo} : {})};   // cambio de acuerdo: el anterior sigue vigente hasta que se apruebe
  S.excepciones.push(e); R.reemplazo = null;
  if(archivos?.length) guardarAdjuntos(archivos, {tipo:'excepcion', id:e.id}, o.ced, 'Soporte de excepción').then(()=>{ guardar(); if(R.vista==='comite') render(); });
  S.gestiones.push({id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced:o.ced, u:SES.id, ts:ahora(), contacto:'DIRECTO', tip:'EXC', canal: CANALES.includes(G.canal) ? G.canal : 'Llamada saliente', tel: G.tel || null, nota:`Trámite de excepción ${e.id}: ${pct(d,0)} de descuento (solución ${money(valor)}${dz.total !== valor ? `; el titular paga ${money(dz.total)}` : ''}). ${jus}`});
  auditar(SES.id, 'Excepción radicada', `${e.id} · ${o.id} · ${pct(d,0)} · nivel ${nv.nivel}`); indexar(); guardar();
  R.neg = null; R._negArch = null; R.tab = 'historial'; G = {}; cerrarModal(); render(); toast('ok','Excepción enviada', `${e.id} queda en estudio`);
}
function crearAcuerdo(o, mod, d, valor, plan, origen, aprobador, correoEnvio, dz){
  const {id, ref} = nuevoIdAcuerdo(), a = S.asig[o.id];
  dz ||= desglosar(valor, 0);   // valor = solución; el acuerdo vale lo que paga el titular (suma de las cuotas)
  const ac = {id, ref, ob:o.id, ced:o.ced, ts:ahora(), u:a?.asesor || SES.id, casa:a?.casa || SES.casa, modalidad:mod, saldoBase:o.saldo, descPct: o.saldo > 0 ? Math.round((1 - dz.sol/o.saldo)*1000)/10 : d, valor:dz.total, desg:desgGuardado(dz), cuotas:plan.map(c=>({...c, pagado:0})), estado:'VIGENTE', origen, aprobadoPor:aprobador, correo:!!correoEnvio, correoEnvio:correoEnvio || '', cuotasRompe:cfg().acuerdos.cuotasRompe};
  S.acuerdos.push(ac); o.estado = 'ACUERDO';
  if(R.reemplazo?.ob === o.id){ reemplazarAcuerdo(R.reemplazo.ac, id, R.reemplazo.motivo, SES.id); R.reemplazo = null; }   // cambio de acuerdo
  const cierre = G.chk && typeof cierreDe==='function' ? cierreDe(o.ced) : null;   // fase 3.5
  S.gestiones.push({id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced:o.ced, u:SES.id, ts:ahora(), contacto:'DIRECTO', canal: CANALES.includes(G.canal) ? G.canal : 'Llamada saliente', tel: G.tel || null, ...(cierre?{cierre}:{}), tip: mod==='TOTAL' ? (origen==='SMS_PROMO'?'SMP':'ACT') : mod==='CUOTAS' ? 'ACC' : 'ABO', nota:`Acuerdo ${id} (${mod==='TOTAL'?'pago total':mod==='CUOTAS'?plan.length+' cuotas':'abono'}) por ${money(dz.total)}${dz.hon ? ` (solución ${money(dz.sol)} + honorarios ${money(dz.hon)} + IVA ${money(dz.iva)})` : ''}. Referencia de pago ${ref}. ${correoEnvio ? "Enviado a "+correoEnvio+" (correo confirmado con el cliente)." : "No se envió por correo."}`});
  auditar(SES.id, 'Acuerdo creado', `${id} · ${o.id} · ${money(dz.total)} (solución ${money(dz.sol)}) · origen ${origen}`); indexar(); guardar();
  R.neg = null; R._negArch = null; R.tab = 'acuerdos'; G = {}; render();
  if(correoEnvio) enviarAcuerdoCorreo(ac, correoEnvio).then(()=>verDocAcuerdo(id, true)); else verDocAcuerdo(id, true);
}

/* ---------------------------------------------------------------- acuerdos del titular */
function panelAcuerdos(obs){
  const acs = obs.flatMap(o=>acuerdosDe(o.id)).sort((a,b)=>b.ts-a.ts);
  if(!acs.length) return card('Acuerdos', '', vacio('Sin acuerdos de pago', 'Se crean desde la pestaña Negociar.'));
  return acs.map((a,i)=>{ const pag = sum(a.cuotas,c=>c.pagado), p = pag/a.valor*100, av = avanceAcuerdo(a);
    return card(`${a.id} · ${a.ob} · ${a.modalidad==='TOTAL'?'Pago total':a.modalidad==='CUOTAS'?a.cuotas.length+' cuotas de '+money(a.cuotas[0].valor):'Abono'}`, `${fechaHora(a.ts)} · ${esc(usr(a.u).nombre)} · origen ${({POLITICA:'política',EXCEPCION:'excepción aprobada',SMS_PROMO:'SMS promo'})[a.origen]} · referencia ${a.ref}`, `
      <div class="dl"><div class="dt"><div class="dt-l">Saldo base</div><div class="dt-v">${money(a.saldoBase)}</div></div><div class="dt"><div class="dt-l">Descuento</div><div class="dt-v">${pct(a.descPct,0)}</div></div>
        <div class="dt"><div class="dt-l">Valor acordado</div><div class="dt-v pos">${money(a.valor)}</div>${a.desg?.hon ? `<div class="dt-s">solución ${money(a.desg.sol)} + honorarios ${money(a.desg.hon)} + IVA ${money(a.desg.iva)}</div>` : ''}</div><div class="dt"><div class="dt-l">Pagado</div><div class="dt-v">${money(pag)}</div><div class="dt-s">${pct(p)}</div></div>
        <div class="dt"><div class="dt-l">Cuotas pagas</div><div class="dt-v">${av.texto}</div><div class="dt-s ${av.vencidas?'neg':''}">${av.vencidas ? `${av.vencidas} vencida${av.vencidas>1?'s':''} sin pago` : 'sin cuotas vencidas'}</div></div></div>
      <div style="margin:14px 0 6px">${barra(p, a.estado==='INCUMPLIDO'?'var(--fucsia)':'var(--menta)', .2+i*.1)}</div>
      <table class="t"><thead><tr><th>Cuota</th><th>Fecha</th><th class="num">Valor</th><th class="num">Pagado</th><th>Estado</th></tr></thead><tbody>${a.cuotas.map(c=>{ const est = c.pagado>=c.valor ? ['Pagada','menta'] : c.fecha < iso(HOY) ? ['Vencida','fucsia'] : ['Pendiente','gris'];
        return `<tr><td>${c.n}</td><td>${fecha(c.fecha)}</td><td class="num">${money(c.valor)}</td><td class="num">${money(c.pagado)}</td><td><span class="bdg bdg-${est[1]}">${est[0]}</span></td></tr>`; }).join('')}</tbody></table>`,
      {acc:`<span class="bdg ${colEstadoAcuerdo(a)}">${ayuda(estadoAcuerdoTxt(a), a.estado==='REEMPLAZADO' ? 'acuerdo:Renegociado' : '')}</span>${a.estado==='VIGENTE' && puedeCambiarAcuerdo(a) ? `<button class="btn btn-sec btn-xs" onclick="modalCambiarAcuerdo('${jsq(a.id)}')">${svg('reiniciar')} Cambiar el acuerdo</button>` : ''}<button class="btn btn-sec btn-xs" onclick="verDocAcuerdo('${jsq(a.id)}')">${svg('documento')} Ver acuerdo</button>`})
      .replace('<div class="dl">', () => (a.reemplazadoPor ? `<div class="alerta ${a.estado==='INCUMPLIDO' ? 'al-fucsia' : 'al-azul'}" style="margin:0 0 12px">${svg('reiniciar')}<div><b>${a.estado==='INCUMPLIDO' ? `Incumplido: se cambió sin pagar ninguna cuota completa · nuevo acuerdo ${esc(a.reemplazadoPor)}` : `Renegociado · nuevo acuerdo ${esc(a.reemplazadoPor)}`}</b><p>${fechaHora(a.reemplazoTs)} · ${esc(usr(a.reemplazoU).nombre)} · ${esc(a.reemplazoMotivo || '')}</p></div></div>` : '')
        + (a.reemplazaA ? `<div class="alerta al-azul" style="margin:0 0 12px">${svg('reiniciar')}<div><b>Viene del acuerdo ${esc(a.reemplazaA)}</b><p>Parte del saldo que quedaba en ese momento (${money(a.saldoBase)}).</p></div></div>` : '') + '<div class="dl">'); }).join('');
}
const puedeNegociar = () => ['asesor','coordinador','direccion'].includes(SES.rol);
/** Cambiar un acuerdo: el asesor solo los de su cartera, el coordinador los de su casa, la dirección todos. */
const puedeCambiarAcuerdo = a => { const as = S.asig[a.ob]; return SES.rol==='direccion' || (SES.rol==='coordinador' && as?.casa===SES.casa) || (SES.rol==='asesor' && as?.asesor===SES.id); };
const cambioPendiente = a => S.excepciones.find(e=>e.reemplaza===a.id && (e.estado==='EN_ESTUDIO' || e.estado==='RECONSIDERADO'));
/** Contenido de la ventana: la obligación ya tiene un acuerdo vigente (no se puede ingresar otro). */
function avisoAcuerdoVigente(a){
  const av = avanceAcuerdo(a), pag = sum(a.cuotas, c=>c.pagado), o = ob(a.ob);
  return `<div class="alerta al-fucsia" style="margin:0 0 14px">${svg('alerta')}<div><b>Este cliente tiene un acuerdo de pago vigente en la obligación ${esc(a.ob)}</b><p>No puede ingresar un nuevo acuerdo. Si el cliente quiere otras condiciones, cambia el acuerdo: el nuevo parte del saldo de hoy. ${cuotaCompletaPagada(a) ? 'Como ya pagó al menos una cuota completa, el actual quedará <b>renegociado</b>.' : 'Como no ha pagado ninguna cuota completa, el actual quedará <b>incumplido</b> en el registro del cliente.'}</p></div></div>
    <div class="dl"><div class="dt"><div class="dt-l">Acuerdo</div><div class="dt-v" style="font-size:14px">${esc(a.id)}</div><div class="dt-s">${a.modalidad==='TOTAL' ? 'Pago total' : a.modalidad==='CUOTAS' ? a.cuotas.length+' cuotas' : 'Abono'} · ${fecha(a.ts)}</div></div>
      <div class="dt"><div class="dt-l">Valor acordado</div><div class="dt-v">${money(a.valor)}</div><div class="dt-s">descuento ${pct(a.descPct,0)}</div></div>
      <div class="dt"><div class="dt-l">Cuotas pagas</div><div class="dt-v">${av.texto}</div><div class="dt-s ${av.vencidas?'neg':''}">${av.vencidas ? `${av.vencidas} vencida${av.vencidas>1?'s':''}` : 'al día'}</div></div>
      <div class="dt"><div class="dt-l">Pagado</div><div class="dt-v pos">${money(pag)}</div><div class="dt-s">saldo de hoy ${money(o.saldo)}</div></div></div>
    ${cambioPendiente(a) ? `<div class="alerta al-azul" style="margin:14px 0 0">${svg('comite')}<div><b>Ya hay un cambio de este acuerdo en estudio (${esc(cambioPendiente(a).id)})</b><p>Espera la decisión antes de pedir otro.</p></div></div>` : ''}
    ${puedeCambiarAcuerdo(a) && !cambioPendiente(a) ? `<div class="fila" style="justify-content:flex-end;margin-top:14px"><button class="btn" onclick="modalCambiarAcuerdo('${jsq(a.id)}')">${svg('reiniciar')} Cambiar el acuerdo</button></div>` : ''}`;
}
function modalAcuerdoVigente(acId){
  const a = S.acuerdos.find(x=>x.id===acId); if(!a) return;
  modal(`<div class="modal-h"><div><h3>Ya tiene un acuerdo de pago vigente</h3><p>${esc(tit(a.ced)?.nombre || '')} · ${docCorto(a.ced)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${avisoAcuerdoVigente(a)}</div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button><button class="btn btn-sec" onclick="verDocAcuerdo('${jsq(a.id)}')">${svg('documento')} Ver el acuerdo actual</button></div>`, 'ancho');
}
function modalCambiarAcuerdo(acId){
  const a = S.acuerdos.find(x=>x.id===acId); if(!a || a.estado!=='VIGENTE') return toast('err','Ese acuerdo ya no está vigente');
  if(!puedeCambiarAcuerdo(a)) return toast('err','Sin permiso','Solo puedes cambiar acuerdos de tu cartera.');
  if(cambioPendiente(a)) return toast('err','Ya hay un cambio en estudio', `${cambioPendiente(a).id}: espera la decisión antes de pedir otro.`);
  const pag = sum(a.cuotas, c=>c.pagado), o = ob(a.ob);
  modal(`<div class="modal-h"><div><h3>Cambiar el acuerdo ${esc(a.id)}</h3><p>${esc(tit(a.ced)?.nombre || '')} · ${esc(a.ob)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="alerta al-azul" style="margin:0 0 14px">${svg('info')}<div><b>Así funciona</b><p>Lo pagado (${money(pag)}) ya bajó la deuda y no se pierde. El nuevo acuerdo se arma sobre el saldo de hoy (${money(o.saldo)}), con la política y tu atribución. ${cuotaCompletaPagada(a) ? 'Ya pagó al menos una cuota completa: el actual quedará <b>Renegociado</b> y solo contará el nuevo.' : 'No ha pagado ninguna cuota completa: el actual quedará <b>Incumplido</b> en el registro del cliente, y cuentan los dos.'} Pasa cuando el nuevo se cree (si necesita aprobación, el actual sigue vigente hasta que se apruebe).</p></div></div>
      <div class="campo"><label>Motivo del cambio *</label><textarea class="inp" id="caMot" rows="3" placeholder="Ej.: el cliente pide pasar de 6 a 12 cuotas por disminución de ingresos"></textarea></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="iniciarCambioAcuerdo('${jsq(a.id)}')">${svg('reiniciar')} Armar el nuevo acuerdo</button></div>`, 'ancho');
}
function iniciarCambioAcuerdo(acId){
  const a = S.acuerdos.find(x=>x.id===acId); if(!a || a.estado!=='VIGENTE') return toast('err','Ese acuerdo ya no está vigente');
  if(!puedeCambiarAcuerdo(a) || cambioPendiente(a)) return toast('err','No se puede cambiar este acuerdo');
  const motivo = ($('#caMot').value || '').trim(); if(motivo.length < 10) return toast('err','Escribe el motivo del cambio','Queda en el historial y en la auditoría.');
  R.reemplazo = {ac:a.id, ob:a.ob, motivo};
  G = {...(typeof G === 'object' && G ? G : {}), ob:a.ob, tip: G?.tip && TIP[G.tip]?.neg ? G.tip : 'ACC', contacto:'DIRECTO'};
  cerrarModal(); R.reemplazo = {ac:a.id, ob:a.ob, motivo};   // cerrarModal lo limpia: se vuelve a poner para el simulador
  abrirNegociacion(a.ced);
}
function verDocAcuerdo(id, recien){
  const a = S.acuerdos.find(x=>x.id===id), o = ob(a.ob), t = tit(a.ced);
  modal(`<div class="modal-h"><div><h3>${recien ? (envioOk(a) ? 'Acuerdo creado y enviado' : 'Acuerdo creado') : 'Acuerdo de pago'}</h3><p>${recien ? (envioOk(a) ? `Se envió a ${esc(a.correoEnvio)} con la referencia de pago` : a.ultEnvio ? `El correo a ${esc(a.ultEnvio.correo)} no se envió` : 'Creado sin enviar por correo') : `${esc(a.id)}${envioOk(a) ? ` · enviado a ${esc(a.ultEnvio?.correo || a.correoEnvio)}` : ''}`}</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b">${recien && a.ultEnvio ? avisoEnvio(a.ultEnvio) : ''}
    <div style="background:#F6F7F9;color:#39424F;border-radius:12px;padding:24px;font-size:12.5px">
      <div class="fila-sp"><div><b style="font-family:var(--f-tit);font-size:20px;color:#0B0E15">${esc(CONFIG.empresa)}</b><div>NIT ${CONFIG.nitEmpresa}</div></div><div style="text-align:right"><b style="font-family:var(--f-tit);font-size:18px;color:#0B0E15">${excepcionDeAcuerdo(a) ? 'ACUERDO DE PAGO POR EXCEPCIÓN' : 'ACUERDO DE PAGO'}</b><div class="dato">${a.id}</div><div>${fecha(a.ts)}</div></div></div>
      <hr style="border:0;border-top:1px solid #D5D9E0;margin:14px 0">
      <p><b>Titular:</b> ${esc(t.nombre)} · ${docCorto(t.ced)}</p><p><b>Obligación:</b> ${o.id} (Nro. ${esc(o.numOrig ?? '—')}) adquirida a ${esc(o.banco)}</p>${excepcionDeAcuerdo(a) ? `<p><b>Acuerdo por excepción:</b> ${esc(excepcionDeAcuerdo(a))}</p>` : ''}
      <p style="margin-top:10px">El titular se compromete a pagar <b>${money(a.valor)}</b> ${a.modalidad==='TOTAL'?'en un solo pago':a.modalidad==='CUOTAS'?`en ${a.cuotas.length} cuotas mensuales`:'como abono a capital'}, sobre un saldo de capital de ${money(a.saldoBase)}${a.descPct?` con un descuento del ${pct(a.descPct,0)}`:''}.</p>
      ${a.desg?.hon ? `<p>Este valor se compone de <b>${money(a.desg.sol)}</b> de solución de la obligación, <b>${money(a.desg.hon)}</b> de honorarios de cobranza (${pct(a.desg.pctHon,0)}) y <b>${money(a.desg.iva)}</b> de IVA sobre los honorarios (${pct(a.desg.pctIva,0)}).</p>` : ''}
      <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:12px"><tr style="background:#0B0E15;color:#F0559E"><th style="text-align:left;padding:6px">Cuota</th><th style="text-align:left;padding:6px">Fecha límite</th><th style="text-align:right;padding:6px">Valor</th></tr>${a.cuotas.map(c=>`<tr><td style="padding:6px;border-bottom:1px solid #E1E4EA">${c.n}</td><td style="padding:6px;border-bottom:1px solid #E1E4EA">${fecha(c.fecha)}</td><td style="padding:6px;border-bottom:1px solid #E1E4EA;text-align:right" class="dato">${money(c.valor)}</td></tr>`).join('')}</table>
      <p><b>Referencia de pago:</b> <span class="dato" style="font-size:14px;color:#0B0E15">${a.ref}</span> · pague en línea en el portal de pagos con su cédula o consigne citando la referencia.</p>
      <p style="margin-top:8px">${a.modalidad==='TOTAL'?'Cumplido el pago, la obligación queda cancelada y el paz y salvo se emite en un máximo de 3 días hábiles.':clausulaVigencia(a)}</p>
      <p style="margin-top:14px;font-size:10.5px;color:#79828F">DOCUMENTO DE DEMOSTRACIÓN · datos ficticios · generado por ${esc(CONFIG.producto)} · DATAMARK360</p>
    </div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button><button class="btn btn-sec" onclick="pdfAcuerdo('${jsq(a.id)}')">${svg('descargar')} Descargar PDF</button>${puedeEnviarCliente(a.ced) ? `<button class="btn" onclick="elegirCorreo('${jsq(a.ced)}','acuerdo','${jsq(a.id)}')">${svg('correo')} Reenviar al correo</button>` : ''}</div>`, 'ancho');
}

const envioOk = a => a.ultEnvio ? ['enviado','simulado'].includes(a.ultEnvio.estado) : !!a.correoEnvio && !GC_API;   // acuerdos viejos de la demo
const avisoEnvio = e => e.estado==='enviado' ? `<div class="alerta al-menta">${svg('correo')}<div><b>Correo enviado a ${esc(e.correo)}</b><p>Lleva el acuerdo en PDF, el plan de pagos y la referencia para pagar.</p></div></div>`
  : e.estado==='simulado' ? `<div class="alerta al-azul">${svg('correo')}<div><b>Envío simulado (demo sin servidor)</b><p>En la versión en línea el correo sale de verdad con el PDF.</p></div></div>`
  : `<div class="alerta al-fucsia">${svg('alerta')}<div><b>El correo NO se envió</b><p>${esc(e.motivo || '')}. Descarga el PDF y envíalo, o reintenta con "Reenviar al correo".</p></div></div>`;
const clausulaVigencia = a => { const n = a.cuotasRompe ?? cfg().acuerdos.cuotasRompe;
  if(a.modalidad==='ABONO') return 'Es un abono a capital: baja el saldo y el valor restante sigue en gestión de cobro.';
  return a.modalidad==='TOTAL' ? 'Cumplido el pago, la obligación queda cancelada y el paz y salvo se emite en un máximo de 3 días hábiles.'
    : `Si queda con ${n} cuota${n>1?'s':''} vencida${n>1?'s':''} sin pago, el acuerdo queda incumplido y el saldo vuelve a su valor original menos lo pagado.`; };
/** Texto de la excepción de la que nace un acuerdo (o '' si no viene de una). */
function excepcionDeAcuerdo(a){
  if(a.origen!=='EXCEPCION') return '';
  const e = S.excepciones.find(x=>x.acuerdo===a.id), d = e?.decisiones.filter(x=>x.estado==='APROBADO').pop();
  if(e) return `aprobado en la excepción ${e.id}${d ? ` el ${fecha(d.ts)} por ${usr(d.u).nombre}` : ''}`;
  const ap = S.usuarios.find(u=>u.id===a.aprobadoPor);
  return ap && ['direccion','coordinador'].includes(ap.rol) ? `aprobado por ${ap.nombre}` : 'aprobado por el comité de excepciones';
}

/* ---------------------------------------------------------------- PDF del acuerdo (fase 3.2, decisión de Mario 2026-10-18)
   PDF real con jsPDF incrustado (src/vendor, sin internet): fuente estándar Helvetica, colores DATAMARK360 y el logo
   dibujado en vectores. Sirve para todo acuerdo; si viene de una excepción aprobada, lo dice y cita la excepción. */
/* Helvetica estándar solo escribe Latin-1 (WinAnsi): las letras de otros alfabetos se pasan a su base sin tilde y lo
   demás a "?" para que el PDF nunca salga ilegible (verificación fase 3). */
const WINANSI_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const PDF_BASE = {'Ł':'L','ł':'l','Đ':'D','đ':'d','Ħ':'H','ħ':'h','ı':'i','Œ':'OE','œ':'oe'};
const pdfTxt = s => Array.from(String(s ?? '')).map(ch => ch.charCodeAt(0) <= 0xFF || WINANSI_EXTRA.includes(ch) ? ch : PDF_BASE[ch] || (ch.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x00-\xFF]/g,'') || '?')).join('');
/* a20 (Mario 2026-12-12): el deslizador era difícil de dejar en un % exacto; ahora también − / + y el % escrito */
function ajustarDesc(p){ const r = $('#ngD'); if(!r) return; r.value = Math.max(+r.min, Math.min(+r.max, +r.value + p)); calcNegociacion(); }
function escribirDesc(v){ const r = $('#ngD'); if(!r) return; const n = soloNum(v); r.value = Math.max(+r.min, Math.min(+r.max, n)); calcNegociacion(); }
function pdfAcuerdo(id, soloBytes){
  const a = S.acuerdos.find(x=>x.id===id); if(!a) return;
  if(!window.jspdf?.jsPDF) return toast('err','No se pudo generar el PDF','Falta la librería de PDF en este archivo.');
  const o = ob(a.ob), t = tit(a.ced), exc = excepcionDeAcuerdo(a);
  const doc = new window.jspdf.jsPDF({unit:'mm', format:'letter', compress:true}), W = 215.9, M = 18, ancho = W - 2*M;
  const _text = doc.text.bind(doc); doc.text = (s, ...r) => _text(Array.isArray(s) ? s.map(pdfTxt) : pdfTxt(s), ...r);
  const _split = doc.splitTextToSize.bind(doc); doc.splitTextToSize = (s, ...r) => _split(pdfTxt(s), ...r);
  const TXT = [57,66,79], OSC = [11,14,21], MENTA = [163,17,88], LINEA = [213,217,224], TENUE = [121,130,143];
  let y = 0;
  const salto = h => { if(y + h > 262){ doc.addPage(); y = 20; } };
  const parrafo = (txt, tam=10, color=TXT, estilo='normal') => { doc.setFont('helvetica', estilo); doc.setFontSize(tam); doc.setTextColor(...color);
    const l = doc.splitTextToSize(txt, ancho); salto(l.length*tam*0.42 + 2); doc.text(l, M, y); y += l.length*tam*0.42 + 2.5; };
  // encabezado: franja oscura con el logo y el nombre de la empresa
  doc.setFillColor(...OSC); doc.rect(0, 0, W, 30, 'F');
  doc.setFillColor(244,130,7); doc.rect(M, 17, 3, 6, 'F'); doc.setFillColor(5,141,164); doc.rect(M+4, 13, 3, 10, 'F'); doc.setFillColor(163,17,88); doc.rect(M+8, 9, 3, 14, 'F');   // colores del cliente
  doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.setTextColor(255,255,255); doc.text(CONFIG.empresa, M+15, 16);
  doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(190,198,210); doc.text('NIT ' + CONFIG.nitEmpresa, M+15, 22);
  doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(240,85,158); doc.text(exc ? 'ACUERDO DE PAGO POR EXCEPCIÓN' : 'ACUERDO DE PAGO', W-M, 15, {align:'right'});
  doc.setFont('courier','bold'); doc.setFontSize(10); doc.setTextColor(255,255,255); doc.text(`${a.id} · ${fecha(a.ts)}`, W-M, 22, {align:'right'});
  y = 42;
  parrafo(`Titular: ${t.nombre} · ${docCorto(t.ced)}`, 10.5, OSC, 'bold');
  parrafo(`Obligación: ${o.id} (Nro. ${o.numOrig ?? '—'}) adquirida a ${o.banco}`);
  if(exc) parrafo(`Acuerdo por excepción: ${exc}.`, 10, MENTA, 'bold');
  y += 2;
  parrafo(`El titular se compromete a pagar ${money(a.valor)} ${a.modalidad==='TOTAL'?'en un solo pago':a.modalidad==='CUOTAS'?`en ${a.cuotas.length} cuotas mensuales`:'como abono a capital'}, sobre un saldo de capital de ${money(a.saldoBase)}${a.descPct?` con un descuento del ${pct(a.descPct,0)}`:''}.`);
  if(a.desg?.hon) parrafo(`Este valor se compone de ${money(a.desg.sol)} de solución de la obligación, ${money(a.desg.hon)} de honorarios de cobranza (${pct(a.desg.pctHon,0)}) y ${money(a.desg.iva)} de IVA sobre los honorarios (${pct(a.desg.pctIva,0)}).`);
  // plan de pagos
  y += 2; salto(10);
  doc.setFillColor(...OSC); doc.rect(M, y, ancho, 8, 'F'); doc.setFont('helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor(240,85,158);
  doc.text('Cuota', M+3, y+5.4); doc.text('Fecha límite', M+30, y+5.4); doc.text('Valor', W-M-3, y+5.4, {align:'right'}); y += 8;
  doc.setFont('helvetica','normal'); doc.setTextColor(...TXT);
  for(const c of a.cuotas){ salto(7); doc.text(String(c.n), M+3, y+5); doc.text(fecha(c.fecha), M+30, y+5); doc.setFont('courier','bold'); doc.text(money(c.valor), W-M-3, y+5, {align:'right'}); doc.setFont('helvetica','normal');
    doc.setDrawColor(...LINEA); doc.line(M, y+7, W-M, y+7); y += 7; }
  doc.setFont('helvetica','bold'); salto(8); doc.text('Total', M+3, y+5.5); doc.setFont('courier','bold'); doc.text(money(sum(a.cuotas, c=>c.valor)), W-M-3, y+5.5, {align:'right'}); y += 12;
  parrafo(`Referencia de pago: ${a.ref}. Pague en línea en el portal de pagos con su cédula o consigne citando la referencia.`, 10, OSC, 'bold');
  parrafo(clausulaVigencia(a));
  // firmas
  y += 18; salto(20); doc.setDrawColor(...TXT);
  doc.line(M, y, M+70, y); doc.line(W-M-70, y, W-M, y);
  doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(...TXT);
  doc.text(t.nombre, M, y+5); doc.text(docCorto(t.ced), M, y+9.5);
  doc.text(CONFIG.empresa, W-M-70, y+5); doc.text('Gestionó: ' + usr(a.u).nombre, W-M-70, y+9.5);
  // pie en todas las páginas
  const n = doc.getNumberOfPages();
  for(let i=1; i<=n; i++){ doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(...TENUE); doc.setFont('helvetica','normal');
    doc.text(`DOCUMENTO DE DEMOSTRACIÓN · datos ficticios · generado por ${CONFIG.producto} · DATAMARK360 · ${fechaHora(ahora())}`, M, 272); doc.text(`${i} de ${n}`, W-M, 272, {align:'right'}); }
  if(soloBytes) return new Uint8Array(doc.output('arraybuffer'));
  auditar(SES.id, 'PDF del acuerdo', `${a.id} · ${a.ced}`); guardar();
  descargar(`Acuerdo_${a.id}_${a.ced}.pdf`, new Uint8Array(doc.output('arraybuffer')), 'application/pdf');
}
/* ---------------------------------------------------------------- ENVÍO REAL DEL ACUERDO POR CORREO (Mario 2026-12-12, a21)
   Antes decía "enviado (simulado)" y no salía nada. En el servidor se envía por la ruta de correo de la Plataforma
   (POST /api/correo/cobranzas, pedida a Infraestructura) con el PDF adjunto. Si la ruta no existe o falla, el
   aplicativo dice claro que NO se envió; nunca lo da por enviado. Sin servidor (demo local) queda como simulado. */
const b64 = u8 => { let s = ''; for(let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function enviarAcuerdoCorreo(a, correo){
  const reg = {ts:ahora(), correo, u:SES.id, estado:'simulado'};
  if(GC_API){
    reg.estado = 'no_enviado';
    try{
      const pdf = pdfAcuerdo(a.id, true), t = tit(a.ced);
      const html = `<p>Hola ${esc(t.nombre)},</p><p>Adjuntamos su acuerdo de pago <b>${esc(a.id)}</b> por <b>${money(a.valor)}</b>.</p><p>Referencia de pago: <b>${esc(a.ref)}</b>.</p><p>${esc(CONFIG.empresa)}</p>`;
      const r = await fetch(`${GC_API}/correo/cobranzas`, {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({para:correo, asunto:`${CONFIG.empresa} · Acuerdo de pago ${a.id}`, html, texto:`Acuerdo de pago ${a.id} por ${money(a.valor)}. Referencia de pago: ${a.ref}. ${CONFIG.empresa}`, adjuntos: pdf ? [{nombre:`Acuerdo_${a.id}.pdf`, tipo:'application/pdf', base64:b64(pdf)}] : []})});
      if(r.ok){ reg.estado = 'enviado'; try{ reg.id = (await r.json()).id || null; }catch(_){} }
      else reg.motivo = ({404:'El servicio de correo de la plataforma todavía no está activo', 503:'Esta instancia no tiene el correo configurado',
        502:'El servicio de correo rechazó el envío', 429:'Llegaste al tope de correos por hora', 413:'El PDF es demasiado grande para el correo',
        422:'Datos del correo no válidos', 403:'Tu usuario no puede enviar correos de este aplicativo'})[r.status] || `El servidor respondió ${r.status}`;   // contrato D18 de la Plataforma
      if(!r.ok && r.status !== 404){ try{ const det = (await r.json()).detail; if(typeof det === 'string' && det) reg.motivo += ` (${det})`; }catch(_){} }
    }catch(e){ reg.motivo = 'No hubo conexión con el servidor'; }
  }
  (a.envios ||= []).push(reg); a.ultEnvio = reg;
  auditar(SES.id, reg.estado==='enviado' ? 'Acuerdo enviado por correo' : reg.estado==='simulado' ? 'Acuerdo enviado (demo)' : 'Correo del acuerdo NO enviado', `${a.id} · ${correo}${reg.motivo ? ' · '+reg.motivo : ''}`);
  guardar();
  if(reg.estado==='no_enviado') toast('err','El correo NO se envió', `${reg.motivo}. Descarga el PDF y envíalo, o reintenta con "Reenviar al correo".`);
  return reg;
}

/* el correo se lee al pulsar (nunca va escrito dentro del onclick: un correo con comilla rompía el atributo) */
function reenviarAcuerdo(ced){
  const a = (IX.obsDe[ced]||[]).flatMap(o=>acuerdosDe(o.id)).sort((x,y)=>(x.estado==='VIGENTE'?0:1)-(y.estado==='VIGENTE'?0:1) || y.ts-x.ts)[0];
  if(!a) return toast('err','El cliente no tiene acuerdos');
  elegirCorreo(ced, 'acuerdo', a.id);
}
/* ---------------------------------------------------------------- CONFIRMAR EL CORREO ANTES DE ENVIAR (Mario 2026-10-22)
   Como la lista de teléfonos para llamar: los correos activos del cliente para escoger el que confirma, o uno nuevo
   (queda guardado en la ficha). Sirve para el acuerdo nuevo, el reenvío del acuerdo y el reenvío del paz y salvo. */
/** Quién envía al cliente: el asesor de sus obligaciones, el coordinador de su casa, la dirección; el paz y salvo también recaudo. */
const puedeEnviarCliente = (ced, accion) => { const as = (IX.obsDe[ced]||[]).map(o=>S.asig[o.id]).filter(Boolean);
  return SES.rol==='direccion' || (accion==='pys' && SES.rol==='recaudo') || (SES.rol==='coordinador' && as.some(a=>a.casa===SES.casa)) || (SES.rol==='asesor' && as.some(a=>a.asesor===SES.id)); };
function elegirCorreo(ced, accion, id){
  if(!puedeEnviarCliente(ced, accion)) return toast('err','Sin permiso','Este cliente no es de tu cartera.');
  const t = tit(ced), lista = datosActivos(t, 'email');
  const pre = accion==='acuerdo' ? S.acuerdos.find(a=>a.id===id)?.correoEnvio : accion==='pys' ? (S.pys.find(p=>p.id===id)?.enviadoA || S.pys.find(p=>p.id===id)?.correo) : '';
  const sel = lista.some(x=>x.v===pre) ? pre : lista[0]?.v || '';
  R._correo = {ced, accion, id};
  const titulo = accion==='crear' ? 'Confirma el correo para enviar el acuerdo' : accion==='acuerdo' ? 'Reenviar el acuerdo de pago' : 'Reenviar el paz y salvo';
  modal(`<div class="modal-h"><div><h3>${titulo}</h3><p>${esc(t.nombre)} · pregúntale al cliente: "confírmeme su correo"</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${lista.length ? `<div class="ante" style="margin-bottom:8px">Correos registrados</div>${lista.map((x,i)=>`<label class="tx-chk" style="display:flex;margin-bottom:8px;gap:8px;align-items:center"><input type="radio" name="ecSel" value="${esc(x.v)}" ${x.v===sel?'checked':''}> <b>${esc(x.v)}</b> <span class="mini">${x.principal ? 'principal' : esc(x.tipo || 'adicional')}</span></label>`).join('')}`
      : `<div class="alerta al-azul">${svg('info')}<div><b>El cliente no tiene correo registrado</b><p>Escribe el que te confirme.</p></div></div>`}
      <label class="tx-chk" style="display:flex;margin:10px 0 6px;gap:8px;align-items:center"><input type="radio" name="ecSel" value="__nuevo" ${lista.length ? '' : 'checked'}> Otro correo</label>
      <input class="inp" id="ecNuevo" placeholder="nombre@dominio.com" oninput="document.querySelector('input[name=ecSel][value=__nuevo]').checked=true"></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button>${accion==='crear' ? `<button class="btn btn-sec" onclick="confirmarCorreo(true)">Crear sin enviar</button>` : ''}<button class="btn" onclick="confirmarCorreo()">${svg('correo')} ${accion==='crear' ? 'Crear y enviar' : 'Enviar'}</button></div>`, 'ancho');
}
function confirmarCorreo(sinEnviar){
  const c = R._correo; if(!c) return cerrarModal();
  if(!puedeEnviarCliente(c.ced, c.accion)) return toast('err','Sin permiso');
  let correo = '';
  if(!sinEnviar){
    const v = document.querySelector('input[name=ecSel]:checked')?.value;
    if(v === '__nuevo' || !v){ correo = ($('#ecNuevo').value || '').trim();
      if(!RX_CORREO.test(correo)) return toast('err','Correo no válido','Revisa el formato nombre@dominio.com (sin comillas ni espacios).');
      const t = tit(c.ced), igual = datosActivos(t, 'email').find(x=>x.v.toLowerCase() === correo.toLowerCase());
      if(igual) correo = igual.v;                                                     // ya estaba registrado: se usa como está
      else { const r = agregarDato(t, 'email', correo, 'Personal', t.email ? 'adicional' : 'principal', ahora(), SES.id);
        if(r?.res === 'tope') return toast('err','Ya tiene el máximo de correos activos','Da de baja uno en la ficha antes de agregar otro.');
        auditar(SES.id, 'Correo agregado', `${c.ced} · ${correo} (confirmado al enviar)`); }
    } else correo = v;
  }
  R._correo = null;
  if(c.accion === 'crear'){ const k = R._crear; R._crear = null; if(!k) return cerrarModal(); return crearAcuerdo(k.o, k.mod, k.d, k.valor, k.plan, k.origen, SES.id, correo, k.dz); }
  if(c.accion === 'acuerdo'){ const a = S.acuerdos.find(x=>x.id===c.id); if(!a){ cerrarModal(); return; }
    a.correoEnvio = correo; a.correo = true; cerrarModal(); toast('info','Enviando el acuerdo', correo);
    return enviarAcuerdoCorreo(a, correo).then(r=>{ render(); if(r.estado!=='no_enviado') toast('ok', r.estado==='enviado' ? 'Acuerdo enviado' : 'Acuerdo enviado (demo)', correo); }); }
  if(c.accion === 'pys'){ const p = S.pys.find(x=>x.id===c.id); if(p){ enviarPys(p, correo, SES.id); guardar(); } cerrarModal(); render(); return toast('ok','Paz y salvo reenviado', correo); }
}

/* ---------------------------------------------------------------- pagos y soportes del titular */
function panelPagos(ced, obs){
  const ps = obs.flatMap(o=>IX.pagDe[o.id]||[]).sort((a,b)=>b.fecha.localeCompare(a.fecha)), sops = S.soportes.filter(s=>s.ced===ced).sort((a,b)=>b.ts-a.ts);
  return `${tarjetaPromesas(ced)}<div class="pagos-tit">${card('Pagos', `${num(ps.length)} pagos · ${money(sum(ps,p=>p.valor))}`, tablaX('pagosTit', [{k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'ob', t:'Obligación'}, {k:'canal', t:'Canal'}, {k:'tipo', t:'Tipo'},
      {k:'estado', t:'Estado', html:f=>{ const et = estadoPago(f); return `<span class="bdg ${BDG_PAGO[et]}">${ayuda(et, et)}</span>`; }, txt:f=>estadoPago(f)}, {k:'valor', t:'Valor', num:1, tipo:'money'}], ps, {totales:['valor']}), {flush:true})}
    ${card('Cargar soporte de pago', 'Plan B: el titular pagó por fuera de la pasarela', SES.rol==='admin' ? vacio('Tu perfil no carga soportes') : `<div class="form-g soporte-g">
      <div class="campo span2"><label>Obligación</label><select class="inp" id="spOb">${obs.map(o=>`<option value="${o.id}">${o.id} · ${esc(o.banco)}</option>`).join('')}</select></div>
      <div class="campo"><label>Valor</label><input class="inp num" id="spV" placeholder="$ 0"></div><div class="campo"><label>Fecha del pago</label><input class="inp" type="date" id="spF" value="${iso(HOY)}"></div>
      <div class="campo span2"><label>Cuenta donde consignó</label><select class="inp" id="spC">${cuentasBanco().map(c=>`<option value="${c.id}">${esc(nombreCuenta(c))}</option>`).join('')}</select></div>
      <div class="campo span2"><label>Comprobante</label><input class="inp" type="file" id="spA" accept="image/*,application/pdf"></div></div>
      <button class="btn btn-bloque" style="margin-top:12px" onclick="cargarSoporte('${jsq(ced)}')">${svg('subir')} Cargar soporte</button>
      ${sops.length?`<div class="ante" style="margin-top:18px">Soportes cargados</div>${sops.slice(0,5).map((s,i)=>`<div class="item" style="--i:${i}"><div class="item-ic" style="--c:${s.estado==='CONCILIADO'?'var(--menta)':s.estado==='NO_LLEGO'?'var(--fucsia)':'var(--azul)'}">${svg('documento')}</div><div class="item-b"><b>${money(s.valor)}</b><p>${fecha(s.fecha)} · ${esc(nombreCuenta(cuentaDe(s.cuenta)))}</p></div><span class="bdg ${BDG_PAGO[estadoSoporte(s)]}">${ayuda(estadoSoporte(s), estadoSoporte(s))}</span>${s.estado==='PENDIENTE' && s.alertaTs ? '<div class="mini neg">No se pudo aplicar: verifica con el cliente</div>' : ''}</div>`).join('')}`:''}`)}
  </div>`;
}
function cargarSoporte(ced){
  const v = soloNum($('#spV').value), obId = $('#spOb').value, a = S.asig[obId];
  if(v <= 0) return toast('err','Escribe el valor del pago');
  if(soporteRepetido(obId, v, $('#spF').value)) return toast('err','Ese comprobante ya está cargado','Hay uno pendiente de la misma obligación, por el mismo valor y en fechas cercanas.');   // auditoría 13/12 (1.6)
  const malo = adjInvalido($('#spA').files[0]); if(malo) return toast('err','Comprobante no válido', malo);
  const spId = 'SP'+String(S.seq.sop++).padStart(6,'0'), arch = $('#spA').files;
  S.soportes.push({id:spId, ob:obId, ced, valor:v, fecha:$('#spF').value, cuenta:$('#spC').value, u:SES.id, casa:a?.casa||SES.casa, estado:'PENDIENTE', mov:null, ts:ahora(), archivo:arch[0]?.name || `soporte_${ced}.jpg`});
  if(arch?.length) guardarAdjuntos(arch, {tipo:'soporte', id:spId}, ced, 'Comprobante de pago').then(()=>{ guardar(); render(); });
  auditar(SES.id, 'Soporte cargado', `${ced} · ${money(v)}`); guardar(); render(); toast('ok','Soporte cargado','Queda por confirmar: se aplica solo cuando aparezca en el extracto del banco');
}

/* ---------------------------------------------------------------- historial y contacto */
/* Una gestión en el historial (b11/b24, Mario 13/12): el mismo formato en la ficha y en "Ingresar gestión", con el color
   del peso de la tipificación (verde cerca del pago, amarillo intermedio, rojo lejos) y la ruta estado → subestado. */
function evGestion(g){
  const niv = nivelPeso(g.tip);
  return {ts:g.ts, c:COLOR_PESO[niv], peso:niv, g, t:`${TIPIF[g.contacto]?.nombre ? TIPIF[g.contacto].nombre+' → ' : ''}${TIP[g.tip]?.n||g.tip}`,
    s:`${autorGestion(g)} · ${g.ob}${g.tipCliente?` · tipificación de la casa: ${g.tipCliente}`:''}${g.canal?` · ${g.canal}`:''}${g.tel?` · tel. ${g.tel}`:''}${g.soporte?' · comprobante enviado a recaudo':''}${g.tercero?` · tercero: ${g.tercero} (${g.parentesco})`:''}${g.mnp?` · motivo: ${g.mnp}`:''}${g.cierre?` · cierre ${g.cierre.hechos} de ${g.cierre.total}`:''}${g.agenda?` · fecha: ${fecha(g.agenda)}`:''}`, p:g.nota};
}
const TXT_PESO = {alto:'Cerca del pago', medio:'En proceso', bajo:'Lejos del pago'};
function tlItem(e, i){
  return `<div class="tl-it ${e.peso?'tl-peso tl-'+e.peso:''}" style="--i:${i};--c:${e.c}" ${e.g?`data-g="${esc(e.g.id)}"`:''}><div class="fila-sp" style="gap:8px;align-items:flex-start"><b>${esc(e.t)}</b></div><div class="mini">${e.f ? fecha(e.f) : fechaHora(e.ts)} · ${esc(e.s)}</div>${e.p?`<p>${esc(e.p)}</p>`:''}</div>`;
}
/** Mejor gestión del cliente: la de mayor peso; entre iguales, la más reciente. */
function mejorGestion(gs){ return gs.slice().sort((a,b)=>pesoTip(b.tip)-pesoTip(a.tip) || b.ts-a.ts)[0] || null; }
function verMejorGestion(id){ const el = $(`.tl-it[data-g="${id}"]`); if(!el) return toast('info','Está más abajo','El historial muestra los 60 movimientos más recientes.'); el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.remove('tl-brilla'); void el.offsetWidth; el.classList.add('tl-brilla'); }
function panelHistorial(obs){
  const gs = obs.flatMap(o=>gestionesDe(o.id)), mg = mejorGestion(gs);
  const ev = [
    ...gs.map(evGestion),
    ...(tit(obs[0]?.ced)?.altas||[]).map(a=>({ts:a.ts, c:'var(--azul)', t:'Dato de contacto agregado', s:`${usr(a.u).nombre} · desde la ficha`, p:a.v})),
    ...obs.flatMap(o=>IX.pagDe[o.id]||[]).map(p=>({ts:aFecha(p.fecha).getTime()+43140000, f:p.fecha, c:'var(--menta)', t:`Pago de ${money(p.valor)}`, s:`${p.canal} · ${p.ob} · ${estadoPago(p).toLowerCase()}`, p:''})),
    ...obs.flatMap(o=>(IX.pagDe[o.id]||[]).filter(p=>p.aplTs).map(p=>({ts:p.aplTs, c:'var(--menta)', t:`Aplicación de pago de ${money(p.valor)}`, s:`${usr(p.aplU).nombre} · ${p.ob} · consignación del ${fecha(p.fecha)} en ${nombreCuenta(cuentaDe(p.cuenta))}`, p:p.aplObs}))),   // aplicada a mano por cartera (Mario 2026-10-23)
    ...obs.flatMap(o=>(o.judAct||[]).map(a=>({ts:a.ts, c:'var(--azul)', t:`Actuación judicial: ${a.etapa}`, s:`${usr(a.u).nombre} · ${o.id} · fecha de la actuación ${fecha(a.fecha)}`, p:a.nota}))),
    ...obs.flatMap(o=>(o.pagHist||[]).map(h=>({ts:h.ts, c:'var(--azul)', t:`Pagaré: ${h.campo}`, s:`${usr(h.u).nombre} · ${o.id}${h.origen?` · ${h.origen}`:''}`, p:`${h.antes===true?'Sí':h.antes===false?'No':(h.antes||'—')} → ${h.despues===true?'Sí':h.despues===false?'No':(h.despues||'—')}`}))),
    ...obs.flatMap(o=>(o.judHist||[]).map(h=>({ts:h.ts, c:'var(--azul)', t:`Proceso judicial: ${h.campo}`, s:`${usr(h.u).nombre} · ${o.id}${h.origen?` · ${h.origen}`:''}`, p:`${h.antes||'—'} → ${h.despues||'—'}`}))),
    ...obs.flatMap(o=>(o.centHist||[]).map(h=>({ts:h.ts, c:'var(--azul)', t:`Centrales: ${h.campo}`, s:`${usr(h.u).nombre} · ${o.id}${h.origen?` · ${h.origen}`:''}`, p:`${h.antes===true?'Sí':h.antes===false?'No':(h.antes||'—')} → ${h.despues===true?'Sí':h.despues===false?'No':(h.despues||'—')}`}))),
    ...obs.filter(o=>o.judManual).map(o=>({ts:o.judManual.ts, c:'var(--azul)', t:`Proceso judicial registrado: ${o.judManual.radicado}`, s:`${usr(o.judManual.registradoPor).nombre} · ${o.id} · ${o.judManual.tipo} · juzgado ${o.judManual.juzgadoNum} ${o.judManual.juzgadoTipo} de ${o.judManual.juzgadoCiudad}`, p:`Etapa: ${o.judManual.etapa}`})),
    ...obs.flatMap(o=>IX.excDe[o.id]||[]).map(e=>({ts:e.ts, c:'var(--azul)', t:`Excepción ${e.id}: ${e.estado.replace('_',' ').toLowerCase()}`, s:`${pct(e.propuesta.descPct,0)} de descuento · ${money(e.propuesta.valor)}`, p:e.motivo + (e.decisiones.length?` — Decisión: ${e.decisiones[e.decisiones.length-1].nota}`:'')})),
  ].sort((a,b)=>b.ts-a.ts);
  const boton = mg ? `<button class="mejor-g" style="--c:${COLOR_PESO[nivelPeso(mg.tip)]}" onclick="verMejorGestion('${jsq(mg.id)}')" title="La gestión más cercana al pago">${svg('estrella',14)}<span><small>Mejor gestión</small><b>${esc(TIP[mg.tip]?.n||mg.tip)}</b><em>${fechaCorta(mg.ts)}</em></span></button>` : '';
  return `<div class="card"><div class="card-h"><div><h2>Historial del titular</h2><p>${ev.length===1 ? '1 movimiento del cliente' : num(ev.length)+' movimientos del cliente'}</p></div>${boton}</div><div class="card-b">${ev.length ? `<div class="tl">${ev.slice(0,60).map(tlItem).join('')}</div>` : vacio('Sin movimientos', gs.length ? '' : 'Este cliente no tiene gestiones cargadas ni registradas.')}</div></div>`;
}
function panelContacto(t){
  return `<div class="grid2">${card('Datos del titular', 'Se pide el mínimo necesario (Habeas Data)', `<div class="dl">
      ${t.tels.map((x,i)=>`<div class="dt"><div class="dt-l">Teléfono ${i+1} · ${esc(tipoTel(t,x))}</div><div class="dt-v">${esc(x)}</div></div>`).join('')}
      ${t.telsBaja?.length ? `<div class="dt" style="grid-column:span 2"><div class="dt-l">Teléfonos dados de baja</div>${bajasTel(t)}</div>` : ''}
      <div class="dt" style="grid-column:span 2"><div class="dt-l">Correos activos</div>${datosActivos(t,'email').map(x=>`<div class="dt-v" style="font-size:13px">${esc(x.v)} <span class="mini">· ${esc(x.tipo||'')}${x.principal?' · principal':''}</span></div>`).join('') || '<div class="dt-v" style="font-size:13px">sin correo registrado</div>'}${anteriores(t.emailsAnt, 'correo')}</div>
      <div class="dt" style="grid-column:span 2"><div class="dt-l">Direcciones activas</div>${datosActivos(t,'direccion').map(x=>`<div class="dt-v" style="font-size:13px">${esc(x.v)} <span class="mini">· ${esc(x.tipo||'')}${x.principal?' · principal · '+esc(t.ciudad):''}</span></div>`).join('') || `<div class="dt-v" style="font-size:13px"><span class="neg">Sin dirección activa</span> · ${esc(t.ciudad)}</div>`}${anteriores(t.direccionesAnt, 'dirección')}</div></div>`)}
    ${card('Terceros contactados', 'Nombre y parentesco son obligatorios al registrar un tercero', t.terceros.length ? t.terceros.map((x,i)=>`<div class="item" style="--i:${i}"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(x.nombre)}</b><p>${esc(x.parentesco)} · ${fechaHora(x.ts)}</p></div></div>`).join('')
      : (()=>{ const gs = (IX.obsDe[t.ced]||[]).flatMap(o=>gestionesDe(o.id)).filter(g=>g.tercero); return gs.length ? gs.slice(-6).reverse().map((g,i)=>`<div class="item" style="--i:${i}"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(g.tercero)}</b><p>${esc(g.parentesco)} · ${fechaHora(g.ts)}</p></div></div>`).join('') : vacio('Sin terceros registrados'); })())}</div>`;
}

/* ================================================================ ACUERDOS DE PAGO */
/* b25 (Mario 13/12): filtro por mes y año del acuerdo, en cápsula con casillas (estilo Telemercadeo). */
function filtrarMesesAcuerdos(l){ R.acMeses = l; render(); }
VISTAS.acuerdos = function(){
  const f = alcance(), todos = S.acuerdos.filter(a=>f(ob(a.ob))), hoy = iso(HOY), en7 = iso(new Date(HOY.getTime()+7*DIA));
  const porMes = agrupar(todos, a=>iso(a.ts).slice(0,7)), mesesSel = (R.acMeses||[]).filter(m=>porMes[m]);
  const acs = mesesSel.length ? todos.filter(a=>mesesSel.includes(iso(a.ts).slice(0,7))) : todos;
  const filtroMes = filtroPill('acMes', 'Mes del acuerdo', Object.keys(porMes).sort().reverse().map(m=>({v:m, t:mesNombre(m), n:porMes[m].length})), mesesSel, 'filtrarMesesAcuerdos', {ic:'calendario', todos:'Todos los meses'});
  /* de entrada se ven TODOS, con su estado y avance, para no tener que abrir pestaña por pestaña (retroalimentación 2026-10-17) */
  const vig = acs.filter(a=>a.estado==='VIGENTE'), tab = ['TODOS','VIGENTE','CUMPLIDO','INCUMPLIDO','REEMPLAZADO'].includes(R.tab) ? R.tab : 'TODOS';
  const semana = vig.flatMap(a=>a.cuotas.filter(c=>c.pagado<c.valor && c.fecha>=hoy && c.fecha<=en7));
  const vencidas = vig.flatMap(a=>a.cuotas.filter(c=>c.pagado<c.valor && c.fecha<hoy));
  head(SES.rol==='asesor' ? 'Mis acuerdos' : 'Acuerdos de pago', 'Compromisos con su plan de cuotas y cumplimiento');
  const lista = tab==='TODOS' ? acs : acs.filter(a=>a.estado===tab);
  return `<div class="kpis k4">
    ${kpi(0,'Acuerdos vigentes', cuenta(vig.length,'num'), `${money(sum(vig,porRecaudarAcuerdo))} por recaudar`, {ic:'acuerdo'})}
    ${kpi(1,'Cuotas de esta semana', cuenta(sum(semana,c=>c.valor)), `${semana.length} cuotas vencen en 7 días`, {ic:'calendario', c:'var(--azul)'})}
    ${kpi(2,'Cuotas vencidas', cuenta(sum(vencidas,c=>c.valor-c.pagado)), `${vencidas.length} sin pago`, {ic:'alerta', c:'var(--fucsia)'})}
    ${(()=>{ const cu = cumplimientoAcuerdos(acs); return kpi(3,'Cumplimiento', cu===null ? 'Sin dato' : `<span data-cuenta="${cu}" data-fmt="pct">${pct(cu)}</span>`, cu===null ? 'aún no hay cuotas exigibles' : 'cuotas exigibles pagadas', {ic:'check', w:cu||0}); })()}
  </div>
  <div class="ac-filtros">${filtroMes}<div class="tabs">${[['TODOS','Todos'],['VIGENTE','Vigentes'],['CUMPLIDO','Cumplidos'],['INCUMPLIDO','Incumplidos'],['REEMPLAZADO','Renegociados']].map(([k,t])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${jsq(k)}';render()">${t}<span class="cnt">${k==='TODOS'?acs.length:acs.filter(a=>a.estado===k).length}</span></button>`).join('')}</div></div>
  ${card('Acuerdos', 'Avance de cada plan sin abrir el titular · clic para abrir el titular', tablaX('acuerdos-'+tab, [
    {k:'id', t:'Acuerdo'}, {k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'nombre', t:'Titular', html:f=>`<b>${esc(f.nombre)}</b><div class="mini">${docCorto(f.ced)} · ${f.ob} · ${esc(f.banco)}</div>`},
    {k:'ced', t:'Cédula', soloXl:1}, {k:'ob', t:'Obligación', soloXl:1}, {k:'banco', t:'Banco', soloXl:1}, {k:'modalidadN', t:'Modalidad'},
    {k:'cuota', t:'Valor de la cuota', num:1, tipo:'money', html:f=>`<b>${money(f.cuota)}</b><div class="mini">${f.total>1?'mensual':'pago único'}</div>`},
    {k:'avanceN', t:'Cuotas pagas', val:f=>f.pagas/(f.total||1), html:f=>`<b>${f.avanceN}</b>${barra(f.pagas/(f.total||1)*100, f.vencidas?'var(--fucsia)':'var(--menta)', 0)}`},
    {k:'vencidas', t:'Cuotas vencidas', num:1, tipo:'num', html:f=>f.vencidas?`<b class="neg">${num(f.vencidas)}</b>`:'<span class="mini">0</span>'},
    {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${f.estadoC}">${esc(f.estadoN)}</span>`},
    {k:'origenN', t:'Origen'}, {k:'casaN', t:'Casa'}, {k:'asesorN', t:'Asesor'}, {k:'descPct', t:'Descuento', num:1, tipo:'pct'}, {k:'valor', t:'Valor acordado', num:1, tipo:'money'},
    {k:'pagado', t:'Pagado', num:1, tipo:'money'}, {k:'prox', t:'Próxima cuota', tipo:'fecha', txt:f=>f.prox?fecha(f.prox):'—', val:f=>f.prox||''},
    {k:'doc', t:'Documento', noXl:1, html:f=>`<button class="btn btn-sec btn-xs" onclick="event.stopPropagation();verDocAcuerdo('${jsq(f.id)}')">${svg('documento')} Ver acuerdo</button>`}],
    lista.map(a=>{ const pc = proximaCuota(a), av = avanceAcuerdo(a); return {id:a.id, fecha:iso(a.ts), ced:a.ced, nombre:tit(a.ced).nombre, modalidadN:{TOTAL:'Pago total',CUOTAS:a.cuotas.length+' cuotas',ABONO:'Abono'}[a.modalidad],
      ob:a.ob, banco:ob(a.ob)?.banco||'', cuota:(pc || a.cuotas[0]).valor, avanceN:av.texto, pagas:av.pagas, total:av.total, vencidas: a.estado==='CUMPLIDO' ? 0 : av.vencidas, estadoN:estadoAcuerdoTxt(a), estadoC:colEstadoAcuerdo(a), orden:a.estado==='VIGENTE' ? (av.vencidas ? 0 : 1) : a.estado==='INCUMPLIDO' ? 2 : 3,
      origenN:{POLITICA:'Política',EXCEPCION:'Excepción',SMS_PROMO:'SMS promo'}[a.origen], casaN:casa(a.casa).nombre, asesorN:usr(a.u).nombre, descPct:a.descPct, valor:a.valor, pagado:sum(a.cuotas,c=>c.pagado), prox:a.estado==='VIGENTE'&&pc?pc.fecha:null}; })
    .sort((a,b)=>a.orden-b.orden || b.vencidas-a.vencidas || (a.prox||'9').localeCompare(b.prox||'9')), {click:f=>`verTitular('${jsq(f.ced)}')`, totales:['valor','pagado']}), {flush:true})}`;
};

/* ================================================================ COMITÉ DE EXCEPCIONES */
VISTAS.comite = function(){
  const pend = excepcionesPara(SES).sort((a,b)=>a.ts-b.ts), dir = SES.rol==='direccion' || SES.rol==='admin';
  const otras = dir ? S.excepciones.filter(e=>e.estado==='EN_ESTUDIO' && e.nivel==='coordinador' && tieneCoordinador(e.casa)) : [];
  const hist = S.excepciones.filter(e=>e.estado!=='EN_ESTUDIO' && (dir || e.casa===SES.casa)).sort((a,b)=>b.ts-a.ts);
  const aprob = hist.filter(e=>e.estado==='APROBADO').length;
  head(dir ? 'Comité de excepciones' : 'Excepciones por aprobar', dir ? 'Negociaciones que superan la política o las atribuciones' : `Lo que supera la atribución de los asesores de ${esc(casa(SES.casa).nombre)}`);
  return `<div class="kpis k4">
    ${kpi(0,'En estudio', cuenta(pend.length,'num'), `${money(sum(pend,e=>e.propuesta.valor))} propuestos`, {ic:'comite', c:'var(--azul)'})}
    ${kpi(1,'Condonación solicitada', cuenta(sum(pend,e=>e.propuesta.saldo-e.propuesta.valor)), 'si se aprueba todo', {ic:'balanza', c:'var(--fucsia)'})}
    ${kpi(2,'Tasa de aprobación', `<span data-cuenta="${hist.length?aprob/hist.length*100:0}" data-fmt="pct">${pct(hist.length?aprob/hist.length*100:0)}</span>`, `${hist.length} decididas`, {ic:'check', w:hist.length?aprob/hist.length*100:0})}
    ${kpi(3, dir?'En coordinadores':'Decididas por la casa', cuenta(dir?otras.length:hist.length,'num'), dir?'por debajo de su nivel':'histórico', {ic:'casa'})}
  </div>
  ${pend.length ? pend.map((e,i)=>tarjetaExcepcion(e,i)).join('') : card('Bandeja al día', '', vacio('No hay excepciones esperando tu decisión'))}
  ${tarjetaAprobadasSinPago(dir)}
  ${card('Decisiones anteriores', 'Trazabilidad: quién decidió, cuándo y por qué', tablaX('excHist', [{k:'id', t:'Excepción'}, {k:'fecha', t:'Radicada', tipo:'fecha'}, {k:'nombre', t:'Titular'}, {k:'casaN', t:'Casa'},
    {k:'descPct', t:'Descuento', num:1, tipo:'pct'}, {k:'valor', t:'Valor propuesto', num:1, tipo:'money'}, {k:'estado', t:'Decisión', html:f=>`<span class="bdg ${f.estado==='APROBADO'?'bdg-menta':f.estado==='NEGADO'?'bdg-fucsia':'bdg-azul'}">${f.estado.toLowerCase()}</span>`},
    {k:'decide', t:'Decidió'}, {k:'nota', t:'Nota'}],
    hist.map(e=>{ const d = e.decisiones[e.decisiones.length-1]; return {id:e.id, fecha:iso(e.ts), ced:e.ced, nombre:tit(e.ced).nombre, casaN:casa(e.casa).nombre, descPct:e.propuesta.descPct, valor:e.propuesta.valor, estado:e.estado, decide:d?usr(d.u).nombre:'—', nota:d?.nota||''}; }),
    {click:f=>`verTitular('${jsq(f.ced)}')`}), {flush:true})}`;
};
function tarjetaExcepcion(e, i){
  const o = ob(e.ob), t = tit(e.ced), max = descuentoMaxPolitica(o, e.propuesta.modalidad, e.propuesta.cuotas);
  const prom = promesasIncumplidas(e.ced), prev = S.excepciones.filter(x=>x.ced===e.ced && x.id!==e.id);
  const pagos12 = sum((IX.pagDe[o.id]||[]), p=>p.valor), horas = Math.round((ahora()-e.ts)/3600000);
  return `<div class="card" style="animation-delay:${i*.06}s"><div class="card-h"><div><span class="ante">${e.id} · radicada hace ${horas < 48 ? horas+' h' : Math.round(horas/24)+' días'} por ${esc(usr(e.u).nombre)} (${esc(casa(e.casa).nombre)})</span>
      <h2 style="margin-top:4px;cursor:pointer" onclick="verTitular('${jsq(e.ced)}')">${esc(t.nombre)} <span class="mini">${docCorto(e.ced)}</span></h2></div>
      <span class="bdg ${e.propuesta.descPct>max?'bdg-fucsia':'bdg-azul'}">${e.propuesta.descPct>max?'Fuera de política':'Supera atribución'}</span></div>
    <div class="card-b"><div class="dl">
      <div class="dt"><div class="dt-l">Saldo</div><div class="dt-v">${money(e.propuesta.saldo)}</div><div class="dt-s">${esc(o.banco)} · ${num(diasMora(o))} días</div></div>
      <div class="dt"><div class="dt-l">Propuesta (solución)</div><div class="dt-v pos">${money(e.propuesta.valor)}</div><div class="dt-s">${e.propuesta.modalidad==='TOTAL'?'pago total':e.propuesta.cuotas+' cuotas'}${e.propuesta.desg?.hon ? ` · el titular paga ${money(e.propuesta.valor + e.propuesta.desg.hon + e.propuesta.desg.iva)}` : ''}</div></div>
      <div class="dt"><div class="dt-l">Descuento pedido</div><div class="dt-v ${e.propuesta.descPct>max?'neg':''}">${pct(e.propuesta.descPct,0)}</div><div class="dt-s">política permite ${pct(max,1)}</div></div>
      <div class="dt"><div class="dt-l">Historial del titular</div><div class="dt-v" style="font-size:13px">${prom} promesas · ${(IX.obsDe[e.ced]||[]).flatMap(x=>acuerdosDe(x.id)).filter(x=>x.estado==='INCUMPLIDO').length} acuerdos incumplidos</div><div class="dt-s">${prev.length} excepciones previas · ${money(pagos12)} pagados</div></div>
    </div>
    <p style="margin:14px 0 8px;font-size:13px">${esc(e.motivo)}</p>
    <div class="fila" style="gap:6px">${e.soportes.length ? e.soportes.map(s=>`<span class="bdg bdg-gris">${svg('check',11)} ${esc(s)}</span>`).join('') : '<span class="mini">Sin soportes marcados</span>'}</div>
    <div style="margin-top:8px">${listaAdjuntos(adjuntosDe(m=>m.ref.tipo==='excepcion' && m.ref.id===e.id), 'Sin archivos adjuntos')}</div>
    ${fechaVencidaExc(e) ? `<div class="campo" style="margin-top:12px;max-width:340px"><label>El primer pago era el ${fecha(e.propuesta.f0)} y ya pasó: fecha nueva del primer pago (acuérdala con el titular)</label><input class="inp" type="date" id="fexc-${e.id}" min="${iso(HOY)}"></div>` : ''}
    <div class="fila" style="margin-top:14px;justify-content:flex-end"><input class="inp" id="nota-${e.id}" placeholder="Nota de la decisión (obligatoria para negar o reconsiderar)" style="flex:1;min-width:220px">
      <button class="btn btn-fu btn-sm" onclick="decidirExcepcion('${jsq(e.id)}','NEGADO')">${svg('x')} Negar</button>
      <button class="btn btn-az btn-sm" onclick="decidirExcepcion('${jsq(e.id)}','RECONSIDERADO')">${svg('reiniciar')} Reconsiderar</button>
      <button class="btn btn-sm" onclick="decidirExcepcion('${jsq(e.id)}','APROBADO')">${svg('check')} Aprobar</button></div>
  </div></div>`;
}
const fechaVencidaExc = e => !!e.propuesta.f0 && e.propuesta.f0 < iso(HOY);   // Mario 13/12: si el comité aprueba después de la fecha del primer pago, pide otra fecha
function decidirExcepcion(id, estado){
  const e = S.excepciones.find(x=>x.id===id), nota = $('#nota-'+id).value.trim();
  if(estado!=='APROBADO' && !nota) return toast('err','Escribe la nota','Al negar o reconsiderar, el asesor necesita saber por qué.');
  let fNueva = '';
  if(estado==='APROBADO' && fechaVencidaExc(e)){
    fNueva = $('#fexc-'+id)?.value || '';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(fNueva)) return toast('err','Falta la fecha nueva del primer pago', `El primer pago era el ${fecha(e.propuesta.f0)} y ya pasó. Acuerda con el titular la fecha nueva.`);
    if(fNueva < iso(HOY)) return toast('err','La fecha nueva ya pasó','Elige hoy o una fecha futura.');
  }
  if(estado==='APROBADO' && e.reemplaza){   // cambio de acuerdo: ¿sigue aplicando?
    const vj = S.acuerdos.find(a=>a.id===e.reemplaza), vigE = acuerdoVigente(e.ob);
    if(!vj || !(vj.estado==='VIGENTE' || vj.estado==='INCUMPLIDO') || (vigE && vigE.id !== e.reemplaza))
      return toast('err','Ya no se puede aprobar este cambio', `El acuerdo ${e.reemplaza} ya ${vj?.estado==='REEMPLAZADO' ? `fue cambiado por ${vj.reemplazadoPor}` : vj?.estado==='CUMPLIDO' ? 'se cumplió' : 'no está vigente'}. Niégalo con una nota o pide reconsiderar.`);
  }
  const o = ob(e.ob);
  const vig = acuerdoVigente(o.id), creaAcuerdo = estado==='APROBADO' && enMarcador(o) && (!vig || vig.id === e.reemplaza);   // (un cambio que ya no aplica se detuvo arriba)
  if(!creaAcuerdo) fNueva = '';   // auditoría 13/12: la fecha solo se mueve si de verdad se crea el acuerdo
  const txtFecha = fNueva ? ` Primer pago movido del ${fecha(e.propuesta.f0)} al ${fecha(fNueva)}.` : '';
  if(fNueva){ e.f0Anterior = e.propuesta.f0; e.propuesta.f0 = fNueva; }
  e.estado = estado; e.decisiones.push({ts:ahora(), u:SES.id, estado, nota: (nota || 'Aprobado por comité.') + txtFecha});
  if(creaAcuerdo){
    const a = S.asig[o.id], {dz, plan} = planDesagregado(e.propuesta.valor, e.propuesta.modalidad, e.propuesta.cuotas, e.propuesta.f0 || sumarHabiles(iso(HOY),2), a?.casa || e.casa, e.propuesta.desg);   // con el % con que se radicó
    const {id:aid, ref} = nuevoIdAcuerdo(); e.acuerdo = aid;
    S.acuerdos.push({id:aid, ref, ob:o.id, ced:o.ced, ts:ahora(), u:e.u, casa:a?.casa||e.casa, modalidad:e.propuesta.modalidad, correoEnvio:tit(o.ced)?.email || '', correo:!!tit(o.ced)?.email, saldoBase:o.saldo, descPct:e.propuesta.descPct, valor:dz.total, desg:desgGuardado(dz), cuotas:plan, estado:'VIGENTE', origen:'EXCEPCION', aprobadoPor:SES.id, correo:true, cuotasRompe:cfg().acuerdos.cuotasRompe});
    o.estado = 'ACUERDO';
    if(e.reemplaza) reemplazarAcuerdo(e.reemplaza, aid, e.reemplazoMotivo || 'Cambio de acuerdo aprobado', SES.id);
  }
  auditar(SES.id, 'Decisión de excepción', `${id} ${estado.toLowerCase()} · ${nota}${txtFecha}`); indexar(); guardar(); render();
  if(estado==='APROBADO' && e.acuerdo && S.acuerdos.some(x=>x.id===e.acuerdo)) verDocAcuerdo(e.acuerdo);   // fase 3.2: el comité ve el acuerdo y su PDF
  toast(estado==='APROBADO'?'ok':'info', `Excepción ${estado.toLowerCase()}`, estado==='APROBADO' ? (e.acuerdo ? 'Se creó el acuerdo y se envió al titular' : 'No se creó acuerdo: la obligación ya no está en gestión o tiene otro acuerdo vigente') : 'El asesor recibe la decisión en el historial');
}

/* ---------------------------------------------------------------- promesas contra pagos (fase 2, 2026-10-17) */
function tarjetaPromesas(ced){
  const pr = promesasDe(ced); if(!pr.length) return '';
  const n = k => pr.filter(x=>x.estado===k).length, EST = {cumplida:['Cumplida','bdg-menta'], parcial:['Pago parcial','bdg-azul'], incumplida:['Incumplida','bdg-fucsia'], vigente:['Vigente','bdg-gris'], porconfirmar:['Pendiente de confirmación','bdg-marca']};
  const pl = (k, u, v) => n(k) ? `${n(k)} ${n(k)===1?u:v}` : '';
  const partes = [pl('cumplida','cumplida','cumplidas'), pl('parcial','con pago parcial','con pago parcial'), pl('incumplida','incumplida','incumplidas'), pl('vigente','vigente','vigentes'), pl('porconfirmar','pendiente de confirmación','pendientes de confirmación')].filter(Boolean).join(' · ');
  return card('Promesas de pago contra pagos', `${pr.length} promesa${pr.length>1?'s':''}: ${partes}. Cumplida = entró un pago entre la promesa y 2 días hábiles después de la fecha prometida. Pendiente de confirmación = el único pago del plazo está por confirmar o no llegó.`,
    tablaX('promTit', [{k:'reg', t:'Registrada', tipo:'fechahora', txt:f=>fechaHora(f.reg), val:f=>f.reg}, {k:'ob', t:'Obligación'}, {k:'fecha', t:'Fecha prometida', tipo:'fecha'},
      {k:'prometido', t:'Valor prometido', num:1, tipo:'money'}, {k:'pagado', t:'Pagado', num:1, tipo:'money'},
      {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${EST[f.estado][1]}">${EST[f.estado][0]}</span>`}, {k:'asesor', t:'Registró'}],
      pr.map(x=>({reg:x.g.ts, ced:x.g.ced, ob:x.ob, fecha:x.fecha, prometido:x.prometido, pagado:x.pagado, estado:x.estado, estadoN:EST[x.estado][0], asesor:x.g.u===SES.id?'Tú':usr(x.g.u).nombre})), {totales:['prometido','pagado']}), {flush:true});
}

/* ---------------------------------------------------------------- excepciones: aprobadas sin pago y reconsideradas (fase 5.15)
   La directora (p24): "se le aprueba y nunca paga". Se cruza cada excepción aprobada con su acuerdo: si el acuerdo quedó
   incumplido o tiene cuotas vencidas, aparece aquí. Las RECONSIDERADAS vuelven al asesor para reenviarlas ajustadas. */
function acuerdoDeExcepcion(e){
  if(e.acuerdo) return S.acuerdos.find(a=>a.id===e.acuerdo) || null;
  const d = e.decisiones.find(x=>x.estado==='APROBADO');
  return d ? S.acuerdos.filter(a=>a.ob===e.ob && a.origen==='EXCEPCION' && a.ts >= d.ts - 60000).sort((a,b)=>a.ts-b.ts)[0] || null : null;
}
/* se parte de los acuerdos que nacieron de una excepción aprobada (origen EXCEPCION) y se busca su excepción */
function aprobadasSinPago(dir){
  return S.acuerdos.filter(a=>a.origen==='EXCEPCION' && (dir || a.casa===SES.casa) && ((a.estado==='INCUMPLIDO' && !a.incumplidoPorCambio) ||   // el que se cambió sin pagar ya tiene un acuerdo nuevo: la alerta sigue al nuevo
    (a.estado==='VIGENTE' && avanceAcuerdo(a).vencidas > 0)))
    .map(a=>({a, e: S.excepciones.find(e=>e.acuerdo===a.id) || S.excepciones.filter(e=>e.ob===a.ob && e.estado==='APROBADO').sort((x,y)=>y.ts-x.ts)[0] || null}));
}
function tarjetaAprobadasSinPago(dir){
  const l = aprobadasSinPago(dir); if(!l.length) return '';
  return card('Aprobadas que no se están pagando', `${l.length} acuerdo(s) por excepción incumplido(s) o con cuotas vencidas · ${money(sum(l,x=>Math.max(0, x.a.saldoBase - solucionDe(x.a))))} de condonación aprobada sin recaudo`,
    tablaX('excSinPago', [{k:'id', t:'Excepción'}, {k:'nombre', t:'Titular', html:f=>`<b>${esc(f.nombre)}</b><div class="mini">${docCorto(f.ced)}</div>`}, {k:'casaN', t:'Casa'}, {k:'acuerdo', t:'Acuerdo'},
      {k:'estadoA', t:'Estado del acuerdo'}, {k:'avance', t:'Cuotas pagas'}, {k:'descPct', t:'Descuento', num:1, tipo:'pct'}, {k:'valor', t:'Valor acordado', num:1, tipo:'money'}, {k:'aprobo', t:'Aprobó'}],
      l.map(({e,a})=>({id:e ? e.id : '—', ced:a.ced, nombre:tit(a.ced).nombre, casaN:casa(a.casa).nombre, acuerdo:a.id, estadoA:estadoAcuerdoTxt(a), avance:avanceAcuerdo(a).texto, descPct:a.descPct, valor:a.valor,
        aprobo: e ? usr(e.decisiones.find(d=>d.estado==='APROBADO')?.u).nombre : usr(a.aprobadoPor).nombre})), {click:f=>`verTitular('${jsq(f.ced)}')`, totales:['valor']}), {flush:true});
}
function avisoReconsideradas(obs){
  const rs = obs.flatMap(o=>IX.excDe[o.id]||[]).filter(e=>e.estado==='RECONSIDERADO'); if(!rs.length || !puedeGestionar()) return '';
  return rs.map(e=>{ const d = e.decisiones[e.decisiones.length-1];
    return `<div class="alerta al-azul">${svg('comite')}<div style="flex:1"><b>Excepción ${e.id} reconsiderada por el comité</b><p>${esc(usr(d?.u).nombre)}: “${esc(d?.nota||'')}”. Ajusta la propuesta y reenvíala.</p></div>
      <button class="btn btn-sm" onclick="modalReenviarExcepcion('${jsq(e.id)}')">${svg('flecha')} Reenviar ajustada</button></div>`; }).join('');
}
function modalReenviarExcepcion(id){
  const e = S.excepciones.find(x=>x.id===id); if(!e) return;
  modal(`<div class="modal-h"><div><h3>Reenviar ${e.id}</h3><p>${esc(tit(e.ced).nombre)} · saldo ${money(e.propuesta.saldo)} · antes: ${pct(e.propuesta.descPct,0)} (${money(e.propuesta.valor)})</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo"><label>Nuevo descuento (%) *</label><input class="inp num" id="reD" type="number" min="0" max="95" step="0.5" value="${e.propuesta.descPct}"></div>
      <div class="campo"><label>Valor resultante</label><div class="gest-fija" id="reV">${money(e.propuesta.valor)}</div></div>
      <div class="campo span2"><label>Qué cambió *</label><textarea class="inp" id="reJ" rows="3" placeholder="Ajuste según la nota del comité"></textarea></div></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="reenviarExcepcion('${jsq(e.id)}')">${svg('flecha')} Reenviar al comité</button></div>`);
  $('#reD').oninput = ()=>{ const d = clamp(+$('#reD').value||0, 0, 95); $('#reV').textContent = money(valorConDescuento(ob(e.ob).saldo, d)); };
}
function reenviarExcepcion(id){
  const e = S.excepciones.find(x=>x.id===id); if(!e || e.estado!=='RECONSIDERADO') return cerrarModal();
  const d = Number($('#reD').value), jus = $('#reJ').value.trim();
  if(!(d >= 0 && d <= 95)) return toast('err','Descuento no válido','Entre 0 % y 95 %.');
  if(!jus) return toast('err','Escribe qué cambió','El comité necesita saber qué ajustaste.');
  const o = ob(e.ob);
  if(!puedeGestionar() || !alcance()(o)) return toast('err','Sin permiso','Esa excepción no es de tu cartera.');
  const valor = valorConDescuento(o.saldo, d);           // sobre el saldo actual
  const nv = nivelAprobacion(o, e.propuesta.modalidad, e.propuesta.cuotas||1, d, 'asesor');
  e.propuesta = {...e.propuesta, descPct:d, valor, saldo:o.saldo}; delete e.propuesta.f0;   // el plan arranca cuando se apruebe
  e.nivel = nv.nivel==='asesor' ? (tieneCoordinador(e.casa) ? 'coordinador' : 'direccion') : nv.nivel;
  e.estado = 'EN_ESTUDIO'; e.decisiones.push({ts:ahora(), u:SES.id, estado:'REENVIADA', nota:jus});
  S.gestiones.push({id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced:o.ced, u:SES.id, ts:ahora(), contacto:'DIRECTO', tip:'EXC', canal:'Llamada saliente', nota:`Excepción ${e.id} reenviada: ${pct(d,0)} (${money(valor)}). ${jus}`});
  auditar(SES.id, 'Excepción reenviada', `${e.id} · ${pct(d,0)} · nivel ${e.nivel}`); indexar(); guardar(); cerrarModal(); render();
  toast('ok','Excepción reenviada', `${e.id} vuelve a estudio`);
}
