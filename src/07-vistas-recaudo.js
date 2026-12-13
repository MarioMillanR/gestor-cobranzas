/* ============================================================================
   07 · VISTAS DE RECAUDO — cruce automático (pasarela + soportes vs extracto), pagos
   sin identificar, aplicación al saldo, cierre de mes y paz y salvos.
   Meta de la directora: cierre oficial al día 3 hábil con el 100 % del recaudo aplicado.
   ============================================================================ */
VISTAS.conciliacion = function(){
  const tab0 = R.tab || 'cruce', tab = {transito:'confirmar', soportes:'confirmar', aplicar:'cruce'}[tab0] || tab0, per = PER_ACTUAL;   // pestañas viejas → nuevas
  const pend = S.movimientos.filter(m=>m.estado==='PENDIENTE' || m.estado==='REVISION'), sinId = S.movimientos.filter(m=>m.estado==='SIN_IDENTIFICAR');
  const sops = S.soportes.filter(s=>s.estado==='PENDIENTE'), lotes = lotesPasarela(), rech = S.pagos.filter(p=>p.estado==='RECHAZADO'), sopNo = S.soportes.filter(s=>s.estado==='NO_LLEGO');
  const nConf = sum(lotes, l=>l.pagos.length) + sops.length, vConf = sum(lotes, l=>l.total) + sum(sops, s=>s.valor);
  const recMes = recaudoPeriodo(per), identificado = recMes, total = identificado + sum([...sinId,...pend], m=>m.valor);
  head('Recaudo y conciliación', 'Del extracto del banco al saldo del titular, sin Excel de por medio',
    `<button class="btn btn-sec btn-sm" onclick="verDatosMovs()">${svg('descargar')} Extracto del mes</button>`);
  const enRev = S.movimientos.filter(m=>m.estado==='REVISION').length;
  const tabs = `<div class="tabs">${[['cruce',`Conciliar por cuenta<span class="cnt">${pend.length}</span>`],['revision',`En revisión<span class="cnt">${enRev}</span>`],['confirmar',`Por confirmar<span class="cnt">${nConf}</span>`],['sin',`Plata sin dueño<span class="cnt">${sinId.length}</span>${reclamos().some(r=>r.estado==='PENDIENTE') ? `<span class="cnt" title="Solicitudes de asesores por revisar">${reclamos().filter(r=>r.estado==='PENDIENTE').length} sol.</span>` : ''}`],['nollego',`No llegó<span class="cnt">${rech.length + sopNo.length}</span>`],['liquidacion','Liquidación a casas'],['cierre','Cierre de mes']].map(([k,t])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${jsq(k)}';render()">${t}</button>`).join('')}</div>`;
  const kpis = `<div class="kpis k4">
    ${kpi(0,'Recaudo aplicado del mes', cuenta(identificado), `${pct(identificado/Math.max(total,1)*100)} de lo que entró a los bancos`, {ic:'check', w:identificado/Math.max(total,1)*100})}
    ${kpi(1,'Por cruzar hoy', cuenta(sum(pend,m=>m.valor)), `${pend.length} movimientos del extracto`, {ic:'conciliar', c:'var(--azul)'})}
    ${kpi(2,'Por confirmar', cuenta(vConf), `${nConf} pagos reportados que aún no se ven en el banco`, {ic:'reloj', c:'var(--azul)'})}
    ${kpi(3,'Plata sin dueño', cuenta(sum(sinId,m=>m.valor)), `${sinId.length} consignaciones sin saber de quién son`, {ic:'alerta', c:'var(--fucsia)'})}
  </div>`;
  let cuerpo = '';
  if(tab==='cruce'){
    cuerpo = vistaConciliarPorCuenta();   // paso a paso por cuenta (Mario 2026-10-22)
  }else if(tab==='revision'){
    cuerpo = vistaRevision();
  }else if(tab==='confirmar'){
    cuerpo = `<div class="alerta al-azul">${svg('info')}<div><b>Lo de la pasarela no se aplica hasta verlo en el banco</b><p>La pasarela reporta el pago, pero el dinero llega después (supuesto: ${cfg().pasarela.diasCaida} día(s) hábil(es), configurable en Políticas). Confirma el abono de cada día cuando lo veas en el extracto; si no cuadra, queda la diferencia para revisarla con la pasarela.</p></div></div>
      ${card('Pagos de la pasarela por confirmar', `${lotes.length} lote(s) · ${money(sum(lotes,l=>l.total))}`, lotes.length ? lotes.map((l,i)=>`<div class="item" style="--i:${i};--c:${l.dif?'var(--fucsia)':l.atrasado?'var(--fucsia)':'var(--azul)'}"><div class="item-ic">${svg(l.dif||l.atrasado?'alerta':'reloj')}</div>
        <div class="item-b"><b>${fecha(l.fecha)} · ${money(l.total)} · ${l.pagos.length} pago(s)</b><p>${l.dif ? `<span class="neg">Diferencia: la pasarela reportó ${money(l.dif.reportado)} y el banco abonó ${money(l.dif.banco)}</span>` : l.atrasado ? `<span class="neg">Debió llegar al banco el ${fecha(l.llega)} y no se ha confirmado</span>` : `Debe llegar al banco el ${fecha(l.llega)}`}</p></div>
        ${SES.rol==='recaudo' || SES.rol==='direccion' || SES.rol==='admin' ? `<button class="btn btn-sm" onclick="modalAbonoPasarela('${jsq(l.fecha)}')">${svg('check')} Confirmar abono</button>` : ''}</div>`).join('') : vacio('Nada en tránsito', 'Lo que reporte la pasarela aparece aquí hasta que se vea en el banco.'))}`;
    cuerpo += soportesPorConfirmar(sops);
  }else if(tab==='sin'){
    cuerpo = vistaPlataSinDueno();   // solicitudes de asesores con comprobante y plata sin dueño con pistas (Mario 2026-10-23)
  }else if(tab==='nollego'){
    const filasNo = [...rech.map(p=>({fecha:p.fecha, ced:p.ced, nombre:tit(p.ced)?.nombre||'—', ob:p.ob, valor:p.valor, como:'Pasarela', motivo:(p.motivoRechazo||'No llegó').replace('No llegó al banco', 'No llegó'), cuando:p.rechazoTs})),
      ...sopNo.map(s=>({fecha:s.fecha, ced:s.ced, nombre:tit(s.ced)?.nombre||'—', ob:s.ob, valor:s.valor, como:'Soporte del asesor', motivo:s.motivoNoLlego||'', cuando:s.noLlegoTs}))].sort((a,b)=>b.fecha.localeCompare(a.fecha));
    cuerpo = card('Pagos que no llegaron', 'Se reportaron pero nunca aparecieron en el banco · revisar con el cliente o con la pasarela', filasNo.length ? tablaX('noLlego', [{k:'fecha', t:'Fecha del pago', tipo:'fecha'}, {k:'nombre', t:'Titular'},
      {k:'ob', t:'Obligación'}, {k:'como', t:'Cómo se reportó'}, {k:'valor', t:'Valor', num:1, tipo:'money'}, {k:'motivo', t:'Motivo'}, {k:'cuando', t:'Marcado', tipo:'fechahora', txt:f=>f.cuando ? fechaHora(f.cuando) : '—', val:f=>f.cuando||0}],
      filasNo, {totales:['valor'], click:f=>`verTitular('${jsq(f.ced)}')`}) : vacio('Ningún pago reportado se ha quedado sin llegar'), {flush:true});
  }else if(tab==='liquidacion'){
    cuerpo = vistaLiquidacion(per);
  }else{
    const checks = [
      ['Extracto del mes cruzado', pend.length===0, pend.length ? `${pend.length} movimientos sin cruzar` : 'Todo cruzado'],
      ['Plata sin dueño resuelta', sinId.length===0, sinId.length ? `${sinId.length} consignaciones por ${money(sum(sinId,m=>m.valor))}` : 'Sin pendientes'],
      ['Pasarela confirmada en el banco', !lotes.length, lotes.length ? `${lotes.length} lote(s) por confirmar por ${money(sum(lotes,l=>l.total))}` : 'Nada por confirmar'],
      ['Paz y salvos retenidos revisados', !S.pys.some(p=>p.estado==='RETENIDO'), `${S.pys.filter(p=>p.estado==='RETENIDO').length} retenidos`],
    ];
    const listo = checks.every(c=>c[1]);
    cuerpo = `<div class="g-21">${card(`Cierre de ${mesNombre(per)}`, `Meta: cierre oficial al día 3 hábil (${fecha(sumarHabiles(iso(new Date(HOY.getFullYear(), HOY.getMonth()+1, 0)),3))})`, `
      ${checks.map(([t,ok,d],i)=>`<div class="item" style="--i:${i};--c:${ok?'var(--menta)':'var(--fucsia)'}"><div class="item-ic">${svg(ok?'check':'alerta')}</div><div class="item-b"><b>${t}</b><p>${d}</p></div><span class="bdg ${ok?'bdg-menta':'bdg-fucsia'}">${ok?'Listo':'Pendiente'}</span></div>`).join('')}
      <button class="btn btn-bloque" style="margin-top:10px" ${listo?'':'disabled'} onclick="cerrarMes('${jsq(per)}')" ${S.cierres.some(c=>c.periodo===per)?'disabled':''}>${svg('candado')} ${S.cierres.some(c=>c.periodo===per) ? `${mesNombre(per)} cerrado el ${fecha(S.cierres.find(c=>c.periodo===per).fechaCierre)}` : `Cerrar ${mesNombre(per)}`}</button>
      ${listo?'':`<p class="mini" style="text-align:center;margin-top:8px">El cierre se habilita cuando todos los puntos estén listos.</p>`}
      <p class="mini" style="text-align:center;margin-top:6px">El mes se cierra cuando ya terminó, a más tardar el día 3 hábil del mes siguiente.</p>`)}
      ${card('Cierres anteriores', 'Recaudo frente a la meta y día de cierre', tablaX('cierres', [{k:'per', t:'Mes'}, {k:'meta', t:'Meta', num:1, tipo:'money'}, {k:'recaudo', t:'Recaudo', num:1, tipo:'money'}, {k:'cumpl', t:'Cumplimiento', num:1, tipo:'pct'}, {k:'fechaCierre', t:'Cerrado el', tipo:'fecha'}],
        S.cierres.slice().reverse().map(c=>({...c, per:mesNombre(c.periodo), cumpl:c.recaudo/c.meta*100}))), {flush:true})}</div>`;
  }
  return kpis + tabs + cuerpo;
};
function verDatosMovs(){
  verDatos(`Extracto bancario de ${mesNombre(PER_ACTUAL)}`, [{k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'id', t:'Movimiento'}, {k:'cuentaN', t:'Cuenta'}, {k:'desc', t:'Descripción'}, {k:'estadoN', t:'Estado'}, {k:'pago', t:'Pago'}, {k:'valor', t:'Valor', num:1, tipo:'money'}],
    S.movimientos.map(m=>({...m, cuentaN:nombreCuenta(cuentaDe(m.cuenta)), estadoN: m.pago ? estadoPago(S.pagos.find(x=>x.id===m.pago) || {estado:'APLICADO'}) : ({PENDIENTE:'Por cruzar', SIN_IDENTIFICAR:'Plata sin dueño', REVISION:'En revisión'})[m.estado] || m.estado, pago:m.pago||'—'})).sort((a,b)=>b.fecha.localeCompare(a.fecha)), {totales:['valor']});
}
/** Cruce con animación: escanea cada movimiento, dibuja la línea con su par y lo marca. */
async function ejecutarCruce(){
  const btn = $('#btnCruce'); btn.disabled = true; btn.innerHTML = `<span class="giro"></span> Cruzando…`;
  const res = cruzarRecaudo(), cont = $('#cruce'), svgEl = $('#cruceSvg'), reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = ms => new Promise(r=>setTimeout(r, reducir ? 0 : ms));
  for(const {m, par} of res){
    const izq = $('#cm-'+m.id); if(!izq) continue;
    izq.classList.add('escaneo'); izq.scrollIntoView({block:'nearest', behavior: reducir?'auto':'smooth'}); await espera(160);
    const der = par ? (par.tipo==='SOPORTE' ? $('#cs-'+par.s.id) : $('#cr-'+m.id)) : null;
    izq.classList.remove('escaneo'); izq.classList.add(par ? 'ok' : 'no');
    if(der){ der.classList.add('ok');
      const rc = cont.getBoundingClientRect(), rm = svgEl.getBoundingClientRect(), a = izq.getBoundingClientRect(), b = der.getBoundingClientRect();
      const y1 = a.top + a.height/2 - rm.top, y2 = b.top + b.height/2 - rm.top, w = rm.width;
      const p = document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('d', `M0,${y1} C${w/2},${y1} ${w/2},${y2} ${w},${y2}`); p.setAttribute('fill','none'); p.setAttribute('stroke', par.tipo==='PASARELA' ? COL.menta : COL.azul); p.setAttribute('stroke-width','2');
      p.setAttribute('class','linea'); p.style.setProperty('--L', Math.ceil(Math.hypot(w, y2-y1))+10); p.style.setProperty('--d','0s'); svgEl.appendChild(p);
    }
    await espera(120);
  }
  const r = registrarCruce(res, SES.id);
  await espera(500);
  toast('ok', 'Cruce terminado', `${r.ok} cruzados y aplicados al saldo · ${r.no} quedan como plata sin dueño`);
  R.tab = r.no ? 'sin' : 'cruce'; render();
}
/* La plata sin dueño se aplica con "Aplicar pago" (abrirAplicarPago y aplicarManual en 11-pagos-sin-aplicar.js, Mario 2026-10-23). */
/** Pestaña Por confirmar: soportes cargados que esperan aparecer en el extracto; recaudo puede marcar los que no llegaron. */
const DIAS_NO_LLEGO = 3;   // días hábiles de espera antes de poder marcar un soporte como no llegado (Mario 2026-10-23)
function soportesPorConfirmar(sops){
  const puede = ['recaudo','direccion','admin'].includes(SES.rol);
  return card('Soportes cargados que esperan aparecer en el banco', 'Normal: la plata se ve en el extracto al día hábil siguiente · si nunca aparece, márcalo como "No llegó"', sops.length ? tablaX('sopPend', [
      {k:'fecha', t:'Fecha del pago', tipo:'fecha'}, {k:'nombre', t:'Titular'}, {k:'casaN', t:'Casa'}, {k:'usuario', t:'Asesor que lo cargó'}, {k:'cuentaN', t:'Cuenta'}, {k:'valor', t:'Valor', num:1, tipo:'money'},
      {k:'dias', t:'Días esperando', num:1, tipo:'num'}, ...(puede ? [{k:'acc', t:'', noXl:1, html:f=>f.vencido ? `<button class="btn btn-sec btn-xs" title="Pasaron ${DIAS_NO_LLEGO} días hábiles y el pago no aparece en el extracto: márcalo para revisarlo con el cliente. No se aplica al saldo." onclick="event.stopPropagation();modalNoLlego('${jsq(f.id)}')">Marcar: no llegó al banco</button>` : `<span class="mini" title="Se puede marcar como no llegado desde el día hábil ${DIAS_NO_LLEGO}">Esperando</span>`}] : [])],
      sops.map(s=>({...s, nombre:tit(s.ced)?.nombre||'—', casaN:casa(s.casa).nombre, usuario:usr(s.u).nombre, cuentaN:nombreCuenta(cuentaDe(s.cuenta)), dias:Math.max(0, Math.round((HOY - aFecha(s.fecha))/DIA)), vencido:sumarHabiles(s.fecha, DIAS_NO_LLEGO) <= iso(HOY)})),
      {totales:['valor'], click:f=>`verTitular('${jsq(f.ced)}')`}) : vacio('No hay soportes esperando'), {flush:true});
}
function modalNoLlego(spId){
  const s = S.soportes.find(x=>x.id===spId); if(!s) return;
  modal(`<div class="modal-h"><div><h3>Marcar como "No llegó"</h3><p>${esc(tit(s.ced)?.nombre||'')} · ${money(s.valor)} · pago del ${fecha(s.fecha)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="campo"><label>Motivo *</label><input class="inp" id="nlM" placeholder="Ej.: no aparece en el extracto después de 5 días hábiles"></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="confirmarNoLlego('${jsq(spId)}')">${svg('check')} Marcar</button></div>`);
}
function confirmarNoLlego(spId){
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const m = ($('#nlM').value || '').trim(); if(m.length < 5) return toast('err','Escribe el motivo');
  const s = S.soportes.find(x=>x.id===spId); if(s && sumarHabiles(s.fecha, DIAS_NO_LLEGO) > iso(HOY)) return toast('err','Todavía no', `Se puede marcar desde ${DIAS_NO_LLEGO} días hábiles de espera.`);
  if(marcarSoporteNoLlego(spId, m, SES.id)){ cerrarModal(); render(); toast('ok','Marcado como "No llegó"','Queda en la pestaña No llegó para revisarlo con el cliente'); }
}
function aplicarTodos(){
  const ids = S.pagos.filter(p=>p.estado==='IDENTIFICADO').map(p=>p.id), r = aplicarPagos(ids, SES.id);
  render(); toast('ok', `${r.n} pagos aplicados`, `${money(r.v)} · ${r.cerrados} obligaciones cerradas${r.cerrados?' con paz y salvo programado':''}`);
}

/* ================================================================ PAZ Y SALVOS */
VISTAS.pazysalvos = function(){
  const tab = R.tab || 'PROGRAMADO', lista = S.pys.filter(p=>tab==='TODOS' || p.estado===tab).sort((a,b)=>b.fechaPago.localeCompare(a.fechaPago));
  head('Paz y salvos', 'Se emiten solos a los 3 días hábiles del pago total, después de validar que todo cuadre');
  return `<div class="kpis k3">
    ${kpi(0,'Programados', cuenta(S.pys.filter(p=>p.estado==='PROGRAMADO').length,'num'), 'se emiten automáticamente', {ic:'reloj', c:'var(--azul)'})}
    ${kpi(1,'Retenidos por validación', cuenta(S.pys.filter(p=>p.estado==='RETENIDO').length,'num'), 'la tipificación o el valor no cuadran', {ic:'alerta', c:'var(--fucsia)'})}
    ${kpi(2,'Emitidos', cuenta(S.pys.filter(p=>p.estado==='EMITIDO').length,'num'), 'enviados al titular', {ic:'pazysalvo'})}
  </div>
  <div class="alerta al-azul">${svg('escudo')}<div><b>Doble validación antes de emitir</b><p>El sistema revisa que el pago aplicado iguale el valor acordado, que el acuerdo sea de pago total y que la tipificación del asesor coincida. Si algo no cuadra, el paz y salvo se retiene para revisión humana.</p></div></div>
  <div class="tabs">${[['PROGRAMADO','Programados'],['RETENIDO','Retenidos'],['EMITIDO','Emitidos'],['TODOS','Todos']].map(([k,t])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${jsq(k)}';render()">${t}<span class="cnt">${k==='TODOS'?S.pys.length:S.pys.filter(p=>p.estado===k).length}</span></button>`).join('')}</div>
  ${card(`Paz y salvos · ${({PROGRAMADO:'programados',RETENIDO:'retenidos',EMITIDO:'emitidos',TODOS:'todos'})[tab]}`, 'Con la cédula del titular, también en el Excel · clic en una fila para abrir el titular', lista.length ? tablaX('pys-'+tab, [
    {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${f.estado==='RETENIDO'?'bdg-fucsia':f.estado==='EMITIDO'?'bdg-menta':'bdg-azul'}">${f.estadoN}</span>`},
    {k:'nombre', t:'Titular'}, {k:'ced', t:'Cédula'}, {k:'ob', t:'Obligación'}, {k:'banco', t:'Banco'},
    {k:'fechaPago', t:'Fecha del pago', tipo:'fecha'}, {k:'emision', t:'Emisión', tipo:'fecha'}, {k:'motivo', t:'Motivo de retención'},
    {k:'acc', t:'Acciones', noXl:1, html:f=>`<div class="fila" style="gap:6px;flex-wrap:nowrap" onclick="event.stopPropagation()">${f.estado==='RETENIDO'?`<button class="btn btn-sec btn-xs" onclick="verTitular('${jsq(f.ced)}')">Revisar</button><button class="btn btn-xs" onclick="liberarPys('${jsq(f.id)}')">Liberar y emitir</button>`:''}${f.estado==='PROGRAMADO'?`<button class="btn btn-sec btn-xs" onclick="liberarPys('${jsq(f.id)}')">Emitir ya</button>`:''}<button class="btn btn-sec btn-xs" onclick="verPys('${jsq(f.id)}')">${svg('documento')} Ver</button></div>`}],
    lista.map(p=>({id:p.id, estado:p.estado, estadoN:({PROGRAMADO:'Programado',RETENIDO:'Retenido',EMITIDO:'Emitido'})[p.estado]||p.estado, nombre:tit(p.ced).nombre, ced:p.ced, ob:p.ob, banco:ob(p.ob).banco, fechaPago:p.fechaPago, emision:p.emision, motivo:p.motivo||'', acc:''})),
    {click:f=>`verTitular('${jsq(f.ced)}')`, archivo:'paz_y_salvos_'+tab.toLowerCase()}) : vacio('Nada en esta pestaña'), {flush:true})}`;
};
function liberarPys(id){ const p = S.pys.find(x=>x.id===id); p.estado = 'EMITIDO'; p.emision = iso(HOY); auditar(SES.id, 'Paz y salvo', `${id} emitido`); enviarPys(p, destinoPys(ob(p.ob), S.acuerdos.find(a=>a.id===p.acuerdo)), SES.id); guardar(); render(); verPys(id); }
function verPys(id){
  const p = S.pys.find(x=>x.id===id), t = tit(p.ced), o = ob(p.ob);
  modal(`<div class="modal-h"><div><h3>Paz y salvo ${p.id}</h3><p>${p.estado==='EMITIDO' ? (p.enviadoA || p.correo || t.email ? 'Enviado a '+esc(p.enviadoA || p.correo || t.email) : 'Sin correo registrado: no se pudo enviar') : p.estado==='RETENIDO' ? 'Retenido: no se envía hasta revisarlo' : `Se envía solo el ${fecha(p.emision)} a ${esc(p.correo || t.email || 'sin correo registrado')}`}</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b"><div style="background:#F6F7F9;color:#39424F;border-radius:12px;padding:26px;font-size:13px;line-height:1.6">
      <div class="fila-sp"><div><b style="font-family:var(--f-tit);font-size:20px;color:#0B0E15">${esc(CONFIG.empresa)}</b><div>NIT ${CONFIG.nitEmpresa}</div></div><div style="text-align:right"><b style="font-family:var(--f-tit);font-size:18px;color:#0B0E15">PAZ Y SALVO</b><div class="dato">${p.id}</div></div></div>
      <hr style="border:0;border-top:1px solid #D5D9E0;margin:14px 0">
      <p>${esc(CONFIG.empresa)} certifica que <b>${esc(t.nombre)}</b>, identificado(a) con ${docLargo(t.ced)}, se encuentra a <b>paz y salvo</b> por concepto de la obligación ${o.numOrig} originada en ${esc(o.banco)} y adquirida por esta compañía, la cual fue cancelada el ${fecha(p.fechaPago)}.</p>
      <p style="margin-top:10px">Se solicitará la actualización de la información ante las centrales de riesgo en los términos de ley.</p>
      <p style="margin-top:10px">Validaciones: ${p.validaciones.map(v=>esc(v)).join(' · ')}.</p>
      <p style="margin-top:16px">Expedido el ${fecha(p.emision)}.</p>
      <p style="margin-top:14px;font-size:10.5px;color:#79828F">DOCUMENTO DE DEMOSTRACIÓN · datos ficticios · ${esc(CONFIG.producto)} · DATAMARK360</p></div>
    ${(p.envios||[]).length ? `<div class="mini" style="margin-top:10px">Envíos: ${p.envios.map(e=>`${fechaHora(e.ts)} a ${esc(e.correo)} (${esc(usr(e.u).nombre)})`).join(' · ')}</div>` : ''}</div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button>${p.estado==='EMITIDO' && puedeEnviarCliente(p.ced, 'pys') ? `<button class="btn" onclick="elegirCorreo('${jsq(p.ced)}', 'pys', '${jsq(p.id)}')">${svg('correo')} Reenviar</button>` : ''}</div>`, 'ancho');
}

/* ---------------------------------------------------------------- cierre de mes real (corrección 2026-10-18)
   Antes el botón solo mostraba un aviso. Ahora guarda la foto: recaudo, pagos, meta y saldos por estado al cierre. */
function cerrarMes(per){
  if(S.cierres.some(c=>c.periodo===per)) return toast('warn','Ya está cerrado', mesNombre(per));
  const [y, m] = per.split('-').map(Number), finMes = iso(new Date(y, m, 0));
  if(iso(HOY) <= finMes) return toast('err','El mes no ha terminado', `${mesNombre(per)} se cierra después del ${fecha(finMes)}, hasta el día 3 hábil del mes siguiente.`);
  const pend = S.movimientos.filter(x=>x.estado==='PENDIENTE' || x.estado==='REVISION').length, sinId = S.movimientos.filter(x=>x.estado==='SIN_IDENTIFICAR'),
        porAplicar = S.pagos.filter(p=>p.estado==='IDENTIFICADO' || p.estado==='EN_TRANSITO').length, ret = S.pys.filter(p=>p.estado==='RETENIDO').length;
  if(pend || sinId.length || porAplicar || ret) return toast('err','Faltan puntos para cerrar', `${pend} sin cruzar · ${sinId.length} de plata sin dueño · ${porAplicar} por confirmar · ${ret} paz y salvos retenidos`);
  const ps = pagosPeriodo(per), vivas = S.obligaciones.filter(o=>o.estado!=='DEVUELTA');
  const porEstado = {}; vivas.forEach(o=>{ porEstado[o.estado] = (porEstado[o.estado]||0) + o.saldo; });
  S.cierres.push({periodo:per, meta:metaDe(per), recaudo:sum(ps,p=>p.valor), pagos:ps.length, fechaCierre:iso(HOY), u:SES.id, sinIdentificar:sum(sinId, x=>x.valor),
    foto:{ts:ahora(), saldoTotal:sum(vivas,o=>o.saldo), obligaciones:vivas.length, saldoPorEstado:porEstado}});
  auditar(SES.id, 'Cierre de mes', `${mesNombre(per)} cerrado con ${money(sum(ps,p=>p.valor))} de recaudo y foto de saldos (${money(sum(vivas,o=>o.saldo))})`);
  guardar(); render(); toast('ok','Mes cerrado', 'La foto de saldos y recaudo quedó guardada en "Cierres anteriores"');
}

function modalAbonoPasarela(fechaLote){
  const l = lotesPasarela().find(x=>x.fecha===fechaLote); if(!l) return;
  modal(`<div class="modal-h"><div><h3>Confirmar abono de la pasarela</h3><p>Lote del ${fecha(l.fecha)} · la pasarela reportó ${money(l.total)} en ${l.pagos.length} pago(s)</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="campo"><label>Valor que abonó la pasarela en el banco (míralo en el extracto) *</label><input class="inp num" id="abV" placeholder="$ 0"></div>
      <div class="ante" style="margin:12px 0 6px">Pagos que llegaron</div>
      ${l.pagos.map(p=>`<label class="tx-chk" style="display:flex;margin-bottom:5px"><input type="checkbox" class="abP" value="${p.id}" checked> ${money(p.valor)} · ${esc(tit(p.ced).nombre)} · ${p.ob}</label>`).join('')}
      <p class="mini" style="margin-top:8px">El valor debe cuadrar con los pagos marcados. Los que desmarques quedan como "No llegó", para reclamarlos a la pasarela, y no bloquean el cierre.</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="confirmarAbonoUI('${jsq(l.fecha)}')">${svg('check')} Confirmar</button></div>`);
}
function confirmarAbonoUI(fechaLote){
  const v = soloNum($('#abV').value); if(!(v > 0)) return toast('err','Escribe el valor abonado');
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const marcados = $$('.abP').filter(c=>c.checked).map(c=>c.value);
  const r = confirmarAbonoPasarela(fechaLote, v, SES.id, marcados); cerrarModal();
  if(r.ok){ toast('ok','Abono confirmado', `${r.n} pago(s) por ${money(r.total)} quedan aplicados al saldo${r.noLlego ? ` · ${r.noLlego} quedan como "No llegó" para reclamar a la pasarela` : ''}`); R.tab = r.noLlego ? 'nollego' : 'confirmar'; }
  else toast('err','El abono no cuadra', r.motivo);
  render();
}

/* ---------------------------------------------------------------- liquidación a casas (pago desagregado, la directora 07/11)
   De cada pago del mes: solución para la empresa, honorarios de la casa e IVA. Se descarga para pagarle a cada casa. */
function vistaLiquidacion(per){
  const {filas, detalle} = liquidacionCasas(per), ext = filas.filter(f=>f.n), tot = k => sum(ext, f=>f[k]);
  const c = R._liqCasa && filas.find(f=>f.id===R._liqCasa), l = c ? detalle.filter(d=>d.casa===c.casa) : detalle;
  return `<div class="alerta al-azul">${svg('balanza')}<div><b>Lo que paga el titular se parte en tres</b><p>Solución para la empresa (baja el saldo) + honorarios de la casa (${desg().activo ? '% de cada casa, en Políticas' : 'apagado'}) + IVA del ${pct(desg().iva,0)} sobre los honorarios. A cada casa se le liquidan honorarios + IVA.</p></div></div>
    <div class="kpis k4">
      ${kpi(0,'Recaudo bruto del mes', cuenta(tot('bruto')), `${num(tot('n'))} pagos`, {ic:'recaudo'})}
      ${kpi(1,'Solución para la empresa', cuenta(tot('sol')), `${pct(tot('sol')/Math.max(tot('bruto'),1)*100)} del bruto · baja el saldo`, {ic:'check'})}
      ${kpi(2,'Honorarios de casas', cuenta(tot('hon')), 'sobre la solución', {ic:'casa', c:'var(--azul)'})}
      ${kpi(3,'IVA de los honorarios', cuenta(tot('iva')), `a pagar a casas: ${money(tot('pagar'))}`, {ic:'balanza', c:'var(--fucsia)'})}
    </div>
    ${card(`Liquidación de ${mesNombre(per)} por casa`, 'Lo que se le paga a cada casa · clic para ver sus pagos', tablaX('liqCasas', [
      {k:'casa', t:'Casa', html:f=>`<b>${esc(f.casa)}</b>`}, {k:'tipo', t:'Tipo'}, {k:'pctHon', t:'Honorarios', num:1, txt:f=>f.pctHon+' %'}, {k:'n', t:'Pagos', num:1, tipo:'num'},
      {k:'bruto', t:'Pagó el titular', num:1, tipo:'money'}, {k:'sol', t:'Solución empresa', num:1, tipo:'money'}, {k:'hon', t:'Honorarios', num:1, tipo:'money'}, {k:'iva', t:'IVA', num:1, tipo:'money'},
      {k:'pagar', t:'A pagar a la casa', num:1, tipo:'money'}], ext, {totales:['n','bruto','sol','hon','iva','pagar'], click:f=>`R._liqCasa='${jsq(f.id)}';render()`}), {flush:true})}
    ${card(c ? `Pagos de ${esc(c.casa)}` : 'Detalle por pago', `${num(l.length)} pagos de ${mesNombre(per)}`, tablaX('liqDet', [
      {k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'id', t:'Pago'}, {k:'nombre', t:'Titular'}, {k:'ob', t:'Obligación'}, {k:'casa', t:'Casa'}, {k:'acuerdo', t:'Acuerdo'},
      {k:'bruto', t:'Pagó', num:1, tipo:'money'}, {k:'sol', t:'Solución', num:1, tipo:'money'}, {k:'pctHon', t:'% hon.', num:1, txt:f=>f.pctHon+' %'}, {k:'hon', t:'Honorarios', num:1, tipo:'money'}, {k:'iva', t:'IVA', num:1, tipo:'money'}, {k:'pagar', t:'A la casa', num:1, tipo:'money'}],
      l.map(d=>({...d, nombre:tit(d.ced)?.nombre || '—'})).sort((a,b)=>b.fecha.localeCompare(a.fecha)), {alto:420, totales:['bruto','sol','hon','iva','pagar'], click:f=>`verTitular('${jsq(f.ced)}')`}),
      {flush:true, acc: c ? `<button class="btn btn-sec btn-xs" onclick="R._liqCasa=null;render()">${svg('x')} Ver todas</button>` : ''})}`;
}
