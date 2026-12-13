/* ================================================================ PAGOS SIN APLICAR (Mario 2026-10-23)
   1. El asesor ve la plata que llegó al banco y nadie ha podido aplicar (plata sin dueño), en qué cuenta está, y si es
      de un cliente suyo la reclama ANEXANDO EL COMPROBANTE: sin comprobante no se puede pedir (regla de Mario: no basta
      con encontrar un pago y pedir que se lo apliquen).
   2. Cartera (perfil recaudo, dirección y administrador) revisa esas solicitudes con el comprobante y las aplica o las
      rechaza, y además identifica a mano la plata sin dueño con pistas: cuota de un acuerdo, promesa o comprobante
      por el mismo valor. Todo se aplica con identificarManual (la misma regla que ya aplica al saldo). */

const puedeCartera = () => ['recaudo','direccion','admin'].includes(SES?.rol);
const plataSinDueno = () => S.movimientos.filter(m=>m.estado==='SIN_IDENTIFICAR' && m.valor > 0);
const sePuedePedir = m => m.cuenta !== 'PAS';   // lo de la pasarela queda por confirmar hasta ver el abono: no se pide (verificación 2026-10-23)
const reclamos = () => (S.reclamos ||= []);
const reclamoPendiente = movId => reclamos().find(r=>r.mov===movId && r.estado==='PENDIENTE') || null;
const ESTADO_RECLAMO = {PENDIENTE:'En revisión de cartera', APLICADO:'Aplicado', PORCONFIRMAR:'Por confirmar en el banco', RECHAZADO:'Rechazado', ANULADO:'Ya no aplica'};
const bdgReclamo = r => `<span class="bdg ${r.estado==='APLICADO'?'bdg-menta':(r.estado==='PENDIENTE'||r.estado==='PORCONFIRMAR')?'bdg-azul':'bdg-fucsia'}">${ESTADO_RECLAMO[r.estado]}</span>`;

/* ---------------------------------------------------------------- reglas */
/** El asesor reclama un movimiento sin dueño para una obligación suya, con el comprobante ya adjunto (adj = ids). */
function crearReclamo(movId, obId, uId, nota, adj){
  const m = S.movimientos.find(x=>x.id===movId), o = ob(obId), u = usr(uId);
  if(!m || m.estado !== 'SIN_IDENTIFICAR') return {err:'Ese pago ya no está sin aplicar.'};
  if(!sePuedePedir(m)) return {err:'Los pagos de la pasarela no se piden: se confirman con el abono del banco.'};
  if(u?.rol !== 'asesor') return {err:'Solo el asesor pide pagos para su cartera.'};
  if(!o || !alcance(u)(o)) return {err:'La obligación no es de tu cartera.'};
  if(o.estado === 'DEVUELTA' || o.estado === 'PAGADA') return {err:'Esa obligación ya no tiene saldo por cobrar.'};
  if(!adj?.length || !adj.every(id=>(S.adjuntos||[]).some(a=>a.id===id))) return {err:'Anexa el comprobante de pago.'};
  if(reclamoPendiente(movId)) return {err:'Ese pago ya tiene una solicitud en revisión de cartera.'};
  S.seqReclamo = (S.seqReclamo || reclamos().length) + 1;
  const r = {id:'SP-' + String(S.seqReclamo).padStart(4,'0'), mov:m.id, ob:o.id, ced:o.ced, valor:m.valor, cuenta:m.cuenta, u:uId, ts:ahora(), nota:nota||'', adj, estado:'PENDIENTE'};
  reclamos().push(r);
  auditar(uId, 'Solicitud de aplicación de pago', `${r.id}: ${m.id} (${money(m.valor)}) para ${o.id} · ${tit(o.ced).nombre} · con comprobante`);
  guardar(); return {r};
}
/** Cartera aplica la solicitud: el pago queda en la obligación pedida, a nombre del asesor de esa obligación. */
function aprobarReclamo(id, uId){
  const r = reclamos().find(x=>x.id===id); if(!r || r.estado !== 'PENDIENTE') return {err:'La solicitud ya fue resuelta.'};
  if(!['recaudo','direccion','admin'].includes(usr(uId)?.rol)) return {err:'Sin permiso'};
  const m = S.movimientos.find(x=>x.id===r.mov);
  if(!m || m.estado !== 'SIN_IDENTIFICAR'){ r.estado = 'ANULADO'; r.decTs = ahora(); r.decU = uId; r.motivo = 'El pago ya se había aplicado por otro camino'; guardar(); return {err:'Ese pago ya se había aplicado; la solicitud se anuló.'}; }
  if(['PAGADA','DEVUELTA'].includes(ob(r.ob)?.estado)) return {err:'Esa obligación ya no tiene saldo por cobrar: rechaza la solicitud.'};
  const p = identificarManual(r.mov, r.ob, uId); if(!p) return {err:'No se pudo aplicar.'};
  p.origen = 'SOLICITUD'; p.reclamo = r.id;
  p.aplU = uId; p.aplTs = ahora(); p.aplObs = `Solicitud ${r.id} de ${usr(r.u).nombre} con comprobante${r.nota ? ': ' + r.nota : ''}`; p.aplAdj = r.adj || [];
  r.estado = p.estado === 'APLICADO' ? 'APLICADO' : 'PORCONFIRMAR'; r.pago = p.id; r.decTs = ahora(); r.decU = uId;
  auditar(uId, 'Solicitud de pago aplicada', `${r.id} · ${money(r.valor)} a ${r.ob} (pidió ${usr(r.u).nombre})`);
  guardar(); return {p};
}
function rechazarReclamo(id, uId, motivo){
  const r = reclamos().find(x=>x.id===id); if(!r || r.estado !== 'PENDIENTE') return {err:'La solicitud ya fue resuelta.'};
  if(!['recaudo','direccion','admin'].includes(usr(uId)?.rol)) return {err:'Sin permiso'};
  if(!motivo || motivo.trim().length < 5) return {err:'Escribe el motivo.'};
  r.estado = 'RECHAZADO'; r.motivo = motivo.trim(); r.decTs = ahora(); r.decU = uId;
  auditar(uId, 'Solicitud de pago rechazada', `${r.id} · ${money(r.valor)} (pidió ${usr(r.u).nombre}) · ${r.motivo}`);
  guardar(); return {ok:true};
}
/** Cartera aplica a mano un pago sin dueño a una obligación, con observación obligatoria (Mario 2026-10-23: la
    aplicación queda registrada en el historial del cliente, sin contar como gestión de cobro). */
function aplicarManual(movId, obId, uId, obs, adj, spId){
  if(!['recaudo','direccion','admin'].includes(usr(uId)?.rol)) return {err:'Sin permiso'};
  obs = String(obs || '').trim(); if(obs.length < 10) return {err:'Escribe la observación (mínimo 10 caracteres).'};
  const o = ob(obId); if(!o || o.estado === 'DEVUELTA' || o.estado === 'PAGADA') return {err:'Esa obligación ya no tiene saldo por cobrar.'};
  const rp = reclamoPendiente(movId);
  const sp = spId && S.soportes.find(s=>s.id===spId && s.ob===obId) ? spId : undefined;   // el comprobante solo cruza si es de esa obligación
  const p = identificarManual(movId, obId, uId, sp); if(!p) return {err:'Ese pago ya tiene dueño.'};
  p.aplU = uId; p.aplTs = ahora(); p.aplObs = obs; p.aplAdj = adj || [];
  if(rp){
    if(rp.ob === obId){ rp.estado = p.estado === 'APLICADO' ? 'APLICADO' : 'PORCONFIRMAR'; rp.pago = p.id; p.origen = 'SOLICITUD'; p.reclamo = rp.id; p.aplAdj = [...(rp.adj||[]), ...p.aplAdj]; auditar(uId, 'Solicitud de pago aplicada', `${rp.id} · ${money(rp.valor)} a ${rp.ob} (pidió ${usr(rp.u).nombre})`); }
    else { rp.estado = 'RECHAZADO'; rp.motivo = 'Cartera verificó que el pago es de otro cliente'; auditar(uId, 'Solicitud de pago rechazada', `${rp.id} · aplicado a ${obId}`); }
    rp.decTs = ahora(); rp.decU = uId;
  }
  auditar(uId, 'Aplicación manual de pago', `${p.id} · ${money(p.valor)} a ${obId} · ${tit(o.ced).nombre} · ${obs}`);
  guardar(); return {p};
}
/** Tipo de movimiento según la descripción del banco (para filtrar). */
function tipoMov(m){
  const d = normTxt(m.desc || '');
  return /pasarela/.test(d) ? 'Pasarela' : /\bpse\b/.test(d) ? 'PSE' : /\bach\b/.test(d) ? 'Transferencia ACH' : /transf/.test(d) ? 'Transferencia'
    : /corresponsal/.test(d) ? 'Corresponsal bancario' : /efectivo|consig/.test(d) ? 'Consignación en efectivo' : 'Sin clasificar';
}
/** Posibles dueños de una consignación sin dueño, con la razón. Solo sugiere: cartera decide. */
function pistasPago(m){
  const out = [], ya = new Set(), dias = f => Math.abs(aFecha(f) - aFecha(m.fecha)) / DIA;
  const poner = (obId, motivo, spId) => { const o = ob(obId); if(!o || o.estado==='DEVUELTA' || o.estado==='PAGADA' || ya.has(obId)) return; ya.add(obId); out.push({ob:obId, ced:o.ced, motivo, spId}); };
  const rp = reclamoPendiente(m.id); if(rp) poner(rp.ob, `${usr(rp.u).nombre} lo pidió con comprobante`);
  S.soportes.filter(s=>s.estado==='PENDIENTE' && s.valor===m.valor && dias(s.fecha) <= 5)
    .forEach(s=>poner(s.ob, `Comprobante de ${money(s.valor)} del ${fecha(s.fecha)} cargado por ${usr(s.u).nombre}${s.cuenta!==m.cuenta ? ` (decía ${nombreCuenta(cuentaDe(s.cuenta))})` : ''}`, s.id));
  S.acuerdos.filter(a=>a.estado==='VIGENTE').forEach(a=>{ const c = proximaCuota(a); if(c && (c.valor - c.pagado === m.valor || c.valor === m.valor) && dias(c.fecha) <= 10) poner(a.ob, `Cuota ${c.n} de ${a.cuotas.length} del acuerdo ${a.id} por ${money(c.valor - c.pagado)}, vence el ${fecha(c.fecha)}`); });
  S.gestiones.filter(g=>g.tip==='PRO' && g.agenda && g.valor===m.valor && dias(g.agenda) <= 5)
    .forEach(g=>poner(g.ob, `Prometió pagar ${money(g.valor)} el ${fecha(g.agenda)}`));
  return out.slice(0, 6);
}

/* ---------------------------------------------------------------- tabla de plata sin dueño (cartera y asesor) */
function tablaPlataSinDueno(id, movs, modo){
  const cartera = modo === 'cartera', puede = cartera && puedeCartera();
  const filas = movs.map(m=>{ const rp = reclamoPendiente(m.id), pis = cartera ? pistasPago(m) : [];
    return {id:m.id, fecha:m.fecha, dias:Math.max(0, Math.round((HOY - aFecha(m.fecha))/DIA)), cuentaN:nombreCuenta(cuentaDe(m.cuenta)), tipo:tipoMov(m),
      desc:(m.desc || '') + (m.ref ? ` · ref. ${m.ref}` : ''), ref:m.ref || '—', valor:m.valor, rp,
      pista: rp ? `Lo pidió ${usr(rp.u).nombre}` : pis.length ? `${tit(pis[0].ced).nombre}${pis.length > 1 ? ` y ${pis.length - 1} más` : ''}` : '—',
      est: rp ? (cartera ? 'Solicitud en revisión' : rp.u === SES.id ? 'La pediste: en revisión' : 'Otro asesor la pidió') : 'Disponible'}; })
    .sort((a,b)=>b.dias - a.dias || b.valor - a.valor);
  /* el botón va primero para que siempre se vea, aunque la tabla no quepa a lo ancho */
  const cols = [{k:'acc', t:'', noXl:1, html:f=> cartera ? (puede ? `<button class="btn btn-xs" onclick="event.stopPropagation();abrirAplicarPago('${jsq(f.id)}')">${svg('check')} Aplicar pago</button>` : '')
      : f.rp ? '' : `<button class="btn btn-xs" onclick="event.stopPropagation();abrirReclamo('${jsq(f.id)}')">${svg('documento')} Es de mi cliente</button>`},
    {k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'dias', t:'Días', num:1, tipo:'num'}, {k:'valor', t:'Valor', num:1, tipo:'money'}, {k:'cuentaN', t:'Cuenta'}, {k:'tipo', t:'Tipo'},
    {k:'desc', t:'Descripción del banco'}, {k:'ref', t:'Referencia', soloXl:1},
    ...(cartera ? [{k:'pista', t:'Posible dueño'}] : []),
    {k:'est', t:'Estado', html:f=>`<span class="bdg ${f.est==='Disponible'?'bdg-fucsia':'bdg-azul'}">${f.est}</span>`}];
  return filas.length ? tablaX(id, cols, filas, {totales:['valor']}) : vacio('No hay pagos sin aplicar', 'Todo lo que entró a los bancos ya tiene dueño.');
}
/** Pestañas por cuenta (filtro rápido); clave = variable de R donde queda la cuenta elegida. */
function chipsCuentas(movs, sel, clave){
  return `<div class="tabs">${[[null,`Todas las cuentas<span class="cnt">${movs.length}</span>`], ...unico(movs.map(m=>m.cuenta)).map(c=>[c, `${esc(nombreCuenta(cuentaDe(c)))}<span class="cnt">${movs.filter(m=>m.cuenta===c).length}</span>`])]
    .map(([c,x])=>`<button class="tab ${sel===c?'on':''}" onclick="R.${clave}=${c?`'${jsq(c)}'`:'null'};render()">${x}</button>`).join('')}</div>`;
}

/* ---------------------------------------------------------------- vista del asesor */
VISTAS.sinaplicar = function(){
  head('Pagos sin aplicar', 'Plata que llegó al banco y nadie ha podido aplicar · si es de tu cliente, pídela con el comprobante');
  const movs = plataSinDueno().filter(sePuedePedir), cts = unico(movs.map(m=>m.cuenta)), sel = cts.includes(R.spaCta) ? R.spaCta : null;
  const vis = movs.filter(m=>!sel || m.cuenta===sel), recl = reclamos().filter(r=>r.u===SES.id);
  /* b26 (Mario 13/12): "Mis solicitudes" junta los dos tipos: los comprobantes que el asesor cargó en la gestión
     (confirmaciones de pago y pago no registrado) y las consignaciones sin aplicar que encontró y pidió. */
  const sops = S.soportes.filter(x=>x.u===SES.id);
  const EST_SOP = {CONCILIADO:'APLICADO', NO_LLEGO:'RECHAZADO'};
  const mias = [
    ...recl.map(r=>({...r, clase:'Consignación que encontré', nombre:tit(r.ced)?.nombre||'—', cuentaN:nombreCuenta(cuentaDe(r.cuenta)), estadoN:ESTADO_RECLAMO[r.estado], motivo:r.estado==='APLICADO' ? `Aplicado el ${fechaHora(r.decTs)}` : (r.motivo||'')})),
    ...sops.filter(x=>!(x.estado==='PENDIENTE' && recl.some(r=>r.estado==='PENDIENTE' && r.ob===x.ob && Math.abs(r.valor - x.valor) <= Math.max(5000, x.valor*0.02))))   // el mismo pago ya va en una solicitud: no se cuenta dos veces
      .map(x=>{ const g = x.gestion && S.gestiones.find(y=>y.id===x.gestion), est = EST_SOP[x.estado] || 'PENDIENTE', adj = (S.adjuntos||[]).find(m=>m.ref?.tipo==='soporte' && m.ref.id===x.id);
      return {...x, estado: x.estado==='DUPLICADO' ? 'ANULADO' : est, clase: g ? `Comprobante de mi gestión · ${TIP[g.tip]?.n || g.tip}` : 'Soporte cargado en la ficha', nombre:tit(x.ced)?.nombre||'—', cuentaN:nombreCuenta(cuentaDe(x.cuenta)), estado:est, estadoN:estadoSoporte(x),
        motivo: x.estado==='CONCILIADO' ? 'Aplicado al saldo' : x.estado==='NO_LLEGO' ? 'El pago no llegó al banco' : x.alertaTs ? 'No se pudo aplicar: verifica con el cliente' : 'Pendiente de aplicación', adj: adj ? [adj.id] : x.adj}; }),
  ].sort((a,b)=>b.ts-a.ts);
  const enRev = mias.filter(r=>r.estado==='PENDIENTE'), apl = mias.filter(r=>r.estado==='APLICADO');
  const kpis = `<div class="kpis k3">
    ${kpi(0,'Sin aplicar en los bancos', cuenta(sum(movs,m=>m.valor)), `${movs.length} consignaciones en ${cts.length} cuenta(s)`, {ic:'alerta', c:'var(--fucsia)'})}
    ${kpi(1,'Mis solicitudes en revisión', cuenta(sum(enRev,r=>r.valor)), `${enRev.length} esperando a cartera`, {ic:'reloj', c:'var(--azul)'})}
    ${kpi(2,'Aplicadas por mis solicitudes', cuenta(sum(apl,r=>r.valor)), `${apl.length} pago(s) aplicados a mis clientes`, {ic:'check'})}
  </div>`;
  const regla = `<div class="alerta al-azul">${svg('info')}<div><b>Para pedir un pago tienes que anexar el comprobante</b><p>Revisa en la tabla en qué cuenta entró, la fecha y el valor. Si es de tu cliente, pulsa "Es de mi cliente", elige la obligación y anexa el comprobante de pago (PDF o foto). Cartera lo revisa y lo aplica; sin comprobante no se aplica.</p></div></div>`;
  const chips = chipsCuentas(movs, sel, 'spaCta');
  const tabla = card('Consignaciones sin aplicar', `${vis.length} por ${money(sum(vis,m=>m.valor))}${sel ? ' · ' + esc(nombreCuenta(cuentaDe(sel))) : ''} · filtra por fecha, días, cuenta o tipo en cada columna`, tablaPlataSinDueno('psdA', vis, 'asesor'), {flush:true});
  const mis = card('Mis solicitudes', 'Todo lo que mandaste a aplicar: comprobantes de tus gestiones y consignaciones que encontraste, con su estado', mias.length ? tablaX('spaMias', [
      {k:'ts', t:'Enviada', tipo:'fechahora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, {k:'clase', t:'Tipo'}, {k:'nombre', t:'Cliente'}, {k:'ob', t:'Obligación'}, {k:'cuentaN', t:'Cuenta'},
      {k:'valor', t:'Valor', num:1, tipo:'money'}, {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${f.estado==='APLICADO'?'bdg-menta':(f.estado==='PENDIENTE'||f.estado==='PORCONFIRMAR')?'bdg-azul':'bdg-fucsia'}">${esc(f.estadoN)}</span>`}, {k:'motivo', t:'Respuesta de cartera'},
      {k:'comp', t:'Comprobante', noXl:1, html:f=>f.adj?.[0] ? `<button class="btn btn-sec btn-xs" onclick="event.stopPropagation();verAdjunto('${jsq(f.adj[0])}')">${svg('ojo')} Ver</button>` : '—'}],
      mias, {totales:['valor'], click:f=>`verTitular('${jsq(f.ced)}')`}) : vacio('Aún no has enviado pagos a aplicar', 'Cuando confirmes un pago en la gestión o pidas una consignación, aquí ves su estado.'), {flush:true});
  return kpis + regla + chips + tabla + mis;
};

/* ventana de la solicitud: elegir la obligación (solo de su cartera) y anexar el comprobante */
let RECL = null;
function abrirReclamo(movId){
  const m = S.movimientos.find(x=>x.id===movId); if(!m || m.estado!=='SIN_IDENTIFICAR') return toast('err','Ese pago ya no está sin aplicar');
  if(reclamoPendiente(movId)) return toast('err','Ese pago ya lo pidió otro asesor');
  RECL = {mov:movId, ob:null, q:''}; pintarReclamo();
}
function pintarReclamo(){
  const m = S.movimientos.find(x=>x.id===RECL.mov), o = RECL.ob && ob(RECL.ob), mio = alcance(SES);
  const q = RECL.q.trim(), res = q.length >= 3 ? S.obligaciones.filter(x=>x.estado!=='DEVUELTA' && mio(x) && coincideBusqueda(x.ced, q)).slice(0, 8) : [];
  modal(`<div class="modal-h"><div><h3>Pedir ${money(m.valor)} para mi cliente</h3><p>${fecha(m.fecha)} · ${esc(nombreCuenta(cuentaDe(m.cuenta)))} · ${esc(m.desc||'')}${m.ref?` · ref. ${esc(m.ref)}`:''}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">
      <div class="campo"><label>1. ¿De qué obligación es? *</label>
        ${o ? `<div class="item" style="--c:var(--menta)"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(tit(o.ced).nombre)}</b><p>${esc(o.ced)} · ${o.id} · ${esc(o.banco)} · saldo ${money(o.saldo)}</p></div><button class="btn btn-sec btn-xs" onclick="RECL.ob=null;pintarReclamo()">Cambiar</button></div>`
        : `<div class="buscador"><span>${svg('buscar')}</span><input class="inp" id="reclQ" value="${esc(RECL.q)}" placeholder="Busca en tu cartera: cédula, nombre u obligación" oninput="RECL.q=this.value;clearTimeout(RECL.t);RECL.t=setTimeout(()=>{pintarReclamo();const i=$('#reclQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},250)"></div>
          <div style="margin-top:8px">${q.length < 3 ? '<span class="mini">Escribe al menos 3 letras o números. Solo salen los clientes de tu cartera.</span>' : res.length ? res.map((x,i)=>`<div class="item click" style="--i:${i}" onclick="RECL.ob='${jsq(x.id)}';pintarReclamo()"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(tit(x.ced).nombre)}</b><p>${esc(x.ced)} · ${x.id} · ${esc(x.banco)}</p></div><div class="item-v"><b>${money(x.saldo)}</b><span>saldo</span></div></div>`).join('') : vacio('No está en tu cartera', 'Solo puedes pedir pagos para obligaciones asignadas a ti.')}</div>`}</div>
      <div class="campo"><label>2. Comprobante de pago (PDF o foto) *</label><input class="inp" type="file" id="reclF" accept="application/pdf,image/jpeg,image/png,image/webp"></div>
      <div class="campo"><label>Nota para cartera (opcional)</label><input class="inp" id="reclN" maxlength="200" placeholder="Ej.: el cliente consignó en efectivo en la sucursal"></div>
    </div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="enviarReclamo()">${svg('check')} Enviar a cartera</button></div>`, 'ancho');
}
async function enviarReclamo(){
  if(SES.rol !== 'asesor') return toast('err','Solo el asesor pide pagos para su cartera');
  if(!RECL || RECL.enviando) return;                                   // doble clic: un solo envío
  const f = $('#reclF')?.files?.[0], nota = ($('#reclN')?.value || '').trim();
  if(!RECL.ob) return toast('err','Elige la obligación de tu cliente');
  if(!f) return toast('err','Anexa el comprobante','Sin comprobante cartera no puede aplicar el pago.');
  const malo = adjInvalido(f); if(malo) return toast('err','Comprobante no válido', malo);
  const m = S.movimientos.find(x=>x.id===RECL.mov); if(!m || m.estado!=='SIN_IDENTIFICAR' || reclamoPendiente(RECL.mov)){ cerrarModal(); render(); return toast('err','Ese pago ya no está disponible'); }
  const k = {mov:RECL.mov, ob:RECL.ob}; RECL.enviando = true; const b = $('#modal .modal-f .btn:not(.btn-sec)'); if(b) b.disabled = true;
  const idPrev = 'SP-' + String((S.seqReclamo || reclamos().length) + 1).padStart(4,'0');
  const adj = await guardarAdjuntos([f], {tipo:'reclamo', id:idPrev}, ob(k.ob).ced, 'Comprobante de pago');
  const suelta = () => { if(RECL) RECL.enviando = false; if(b) b.disabled = false; };
  if(!adj.length) return suelta();
  const r = crearReclamo(k.mov, k.ob, SES.id, nota, adj.map(a=>a.id));
  if(r.err){ S.adjuntos = S.adjuntos.filter(a=>!adj.includes(a)); suelta(); return toast('err','No se pudo enviar', r.err); }
  cerrarModal(); RECL = null; render(); toast('ok','Enviado a cartera', `${r.r.id} · cartera revisa el comprobante y aplica el pago`);
}

/* ---------------------------------------------------------------- vista de cartera (pestaña Plata sin dueño) */
function vistaPlataSinDueno(){
  const sinId = plataSinDueno().sort((a,b)=>a.fecha.localeCompare(b.fecha)), pend = reclamos().filter(r=>r.estado==='PENDIENTE').sort((a,b)=>a.ts-b.ts), puede = puedeCartera();
  const sol = card(`Solicitudes de asesores con comprobante`, pend.length ? `${pend.length} por ${money(sum(pend,r=>r.valor))} · revisa el comprobante contra el movimiento y aplica o rechaza` : 'Los asesores piden aquí los pagos de sus clientes, siempre con el comprobante', pend.length ? pend.map((r,i)=>{ const m = S.movimientos.find(x=>x.id===r.mov), o = ob(r.ob);
    return `<div class="item" style="--i:${i};--c:var(--azul)"><div class="item-ic">${svg('documento')}</div>
      <div class="item-b"><b>${money(r.valor)} → ${esc(tit(r.ced)?.nombre||'')} · ${r.ob}</b><p>Lo pide ${esc(usr(r.u).nombre)} el ${fechaHora(r.ts)} · consignación del ${fecha(m?.fecha)} en ${esc(nombreCuenta(cuentaDe(r.cuenta)))}${m?.desc ? ' · ' + esc(m.desc) : ''} · saldo de la obligación ${money(o?.saldo||0)}${r.nota ? `<br>Nota: ${esc(r.nota)}` : ''}</p></div>
      <div class="fila" style="gap:6px;flex-wrap:nowrap">${r.adj?.[0] ? `<button class="btn btn-sec btn-sm" onclick="verAdjunto('${jsq(r.adj[0])}')">${svg('ojo')} Comprobante</button>` : ''}
        ${puede ? `<button class="btn btn-sec btn-sm" onclick="modalRechazarReclamo('${jsq(r.id)}')">Rechazar</button><button class="btn btn-sm" onclick="confirmarAprobarReclamo('${jsq(r.id)}')">${svg('check')} Aplicar</button>` : ''}</div></div>`; }).join('') : vacio('No hay solicitudes por revisar'));
  const cts = unico(sinId.map(m=>m.cuenta)), sel = cts.includes(R.psdCta) ? R.psdCta : null, vis = sinId.filter(m=>!sel || m.cuenta===sel);
  const lista = card('Plata sin dueño', `${vis.length} por ${money(sum(vis,m=>m.valor))} · entró al banco sin comprobante que la cruce · filtra por fecha, días, cuenta o tipo y pulsa "Aplicar pago"`,
    chipsCuentas(sinId, sel, 'psdCta').replace('class="tabs"', 'class="tabs" style="padding:0 16px"') + tablaPlataSinDueno('psdC', vis, 'cartera'), {flush:true});
  return sol + lista;
}
/* ventana "Aplicar pago": obligación (pistas o búsqueda), observación obligatoria y comprobante opcional */
let APL = null;
function abrirAplicarPago(movId){
  if(!puedeCartera()) return toast('err','Sin permiso');
  const m = S.movimientos.find(x=>x.id===movId); if(!m || m.estado!=='SIN_IDENTIFICAR') return toast('err','Ese pago ya no está sin aplicar');
  const rp = reclamoPendiente(movId);
  APL = {mov:movId, ob:rp ? rp.ob : null, sp:null, q:''};
  modal(`<div class="modal-h"><div><h3>Aplicar ${money(m.valor)}</h3><p>${fecha(m.fecha)} · ${esc(nombreCuenta(cuentaDe(m.cuenta)))} · ${esc(tipoMov(m))} · ${esc(m.desc||'')}${m.ref?` · ref. ${esc(m.ref)}`:''}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">
      ${rp ? `<div class="alerta al-azul" style="margin-bottom:12px">${svg('info')}<div><b>${esc(usr(rp.u).nombre)} lo pidió con comprobante para ${rp.ob}</b>${rp.nota ? `<p>Nota: ${esc(rp.nota)}</p>` : ''}<div style="margin-top:6px">${listaAdjuntos(adjuntosDe(a=>(rp.adj||[]).includes(a.id)))}</div></div></div>` : ''}
      <div class="campo"><label>1. ¿A qué obligación se aplica? *</label><div id="aplOb"></div></div>
      <div class="campo"><label>2. Observación de la aplicación *</label><textarea class="inp" id="aplObs" rows="2" maxlength="300" placeholder="Ej.: el cliente envió el comprobante por WhatsApp; coinciden fecha, valor y cuenta"></textarea><span class="mini">Queda en el historial del cliente con tu nombre y la hora.</span></div>
      <div class="campo"><label>3. Comprobante (opcional)</label><input class="inp" type="file" id="aplF" accept="application/pdf,image/jpeg,image/png,image/webp"></div>
    </div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" id="aplBtn" onclick="aplicarPagoManualUI()">${svg('check')} Aplicar y registrar</button></div>`, 'ancho');
  pintarAplOb();
}
function pintarAplOb(){
  const box = $('#aplOb'); if(!box || !APL) return; const m = S.movimientos.find(x=>x.id===APL.mov), o = APL.ob && ob(APL.ob);
  if(o){ const a = asigDe(o.id), ac = acuerdoVigente(o.id);
    box.innerHTML = `<div class="item" style="--c:var(--menta)"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(tit(o.ced).nombre)} · ${o.ced}</b><p>${o.id} · ${esc(o.banco)} · saldo ${money(o.saldo)}${ac ? ` · acuerdo ${ac.id}` : ''} · asesor ${a?.asesor ? esc(usr(a.asesor).nombre) : 'sin asignar'}</p></div><button class="btn btn-sec btn-xs" onclick="APL.ob=null;APL.sp=null;pintarAplOb()">Cambiar</button></div>`;
    return; }
  const pis = pistasPago(m), q = APL.q, ok = normTxt(q).length >= 3, res = ok ? S.obligaciones.filter(x=>x.estado!=='DEVUELTA' && x.estado!=='PAGADA' && coincideBusqueda(x.ced, q)).slice(0, 10) : [];
  box.innerHTML = `${pis.length ? `<div class="ante" style="margin:2px 0 6px">Posibles dueños (el sistema solo sugiere: tú decides)</div>${pis.map((x,i)=>`<div class="item click" style="--i:${i}" onclick="APL.ob='${jsq(x.ob)}';APL.sp=${x.spId ? `'${jsq(x.spId)}'` : 'null'};pintarAplOb()"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(tit(x.ced).nombre)} · ${x.ob}</b><p>${esc(x.motivo)}</p></div>${svg('flecha')}</div>`).join('')}<div class="sep"></div>` : ''}
    <div class="buscador"><span>${svg('buscar')}</span><input class="inp" id="aplQ" value="${esc(q)}" placeholder="Busca por cédula, nombre u obligación" oninput="APL.q=this.value;clearTimeout(APL.t);APL.t=setTimeout(()=>{pintarAplOb();const i=$('#aplQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},250)"></div>
    <div style="margin-top:8px">${!ok ? '<span class="mini">Escribe al menos 3 letras o números.</span>' : res.length ? res.map((x,i)=>`<div class="item click" style="--i:${i}" onclick="APL.ob='${jsq(x.id)}';APL.sp=null;pintarAplOb()"><div class="item-ic">${svg('persona')}</div><div class="item-b"><b>${esc(tit(x.ced).nombre)}</b><p>${esc(x.ced)} · ${x.id} · ${esc(x.banco)}</p></div><div class="item-v"><b>${money(x.saldo)}</b><span>saldo</span></div></div>`).join('') : vacio('Sin resultados')}</div>`;
}
async function aplicarPagoManualUI(){
  if(!puedeCartera()) return toast('err','Sin permiso');
  if(!APL || APL.enviando) return;                                     // doble clic: una sola aplicación
  const obs = ($('#aplObs')?.value || '').trim(), f = $('#aplF')?.files?.[0];
  if(!APL.ob) return toast('err','Elige la obligación');
  if(obs.length < 10) return toast('err','Escribe la observación','Explica por qué el pago es de este cliente (mínimo 10 caracteres).');
  if(f){ const malo = adjInvalido(f); if(malo) return toast('err','Comprobante no válido', malo); }
  const k = {mov:APL.mov, ob:APL.ob, sp:APL.sp}; APL.enviando = true; const b = $('#aplBtn'); if(b) b.disabled = true;
  const suelta = () => { if(APL) APL.enviando = false; if(b) b.disabled = false; };
  const m = S.movimientos.find(x=>x.id===k.mov); if(!m || m.estado!=='SIN_IDENTIFICAR'){ cerrarModal(); APL = null; render(); return toast('err','Ese pago ya no está sin aplicar'); }
  const adj = f ? await guardarAdjuntos([f], {tipo:'aplicacion', id:k.mov}, ob(k.ob).ced, 'Comprobante de pago') : [];
  if(f && !adj.length) return suelta();
  const x = aplicarManual(k.mov, k.ob, SES.id, obs, adj.map(a=>a.id), k.sp);
  if(x.err){ S.adjuntos = (S.adjuntos||[]).filter(a=>!adj.includes(a)); suelta(); return toast('err','No se aplicó', x.err); }
  cerrarModal(); APL = null; render();
  x.p.estado === 'APLICADO' ? toast('ok','Pago aplicado y registrado','Se descontó del saldo y quedó en el historial del cliente') : toast('ok','Queda por confirmar','Se aplica al saldo cuando se vea el abono en el banco');
}
function confirmarAprobarReclamo(id){
  const r = reclamos().find(x=>x.id===id); if(!r) return; const o = ob(r.ob);
  modal(`<div class="modal-h"><div><h3>Aplicar ${money(r.valor)}</h3><p>Solicitud ${r.id} de ${esc(usr(r.u).nombre)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><p>Se aplica a <b>${esc(tit(r.ced).nombre)}</b> (${r.ced}), obligación <b>${r.ob}</b>, saldo ${money(o?.saldo||0)}. Confirma que revisaste el comprobante.</p>
      <div style="margin-top:10px">${listaAdjuntos(adjuntosDe(a=>(r.adj||[]).includes(a.id)))}</div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="aprobarReclamoUI('${jsq(id)}')">${svg('check')} Aplicar el pago</button></div>`);
}
function aprobarReclamoUI(id){ const x = aprobarReclamo(id, SES.id); cerrarModal(); render(); x.err ? toast('err','No se aplicó', x.err) : x.p.estado === 'APLICADO' ? toast('ok','Pago aplicado','Se descontó del saldo del cliente y le avisa al asesor en Mis solicitudes') : toast('ok','Queda por confirmar','Se aplica al saldo cuando se vea el abono en el banco'); }
function modalRechazarReclamo(id){
  const r = reclamos().find(x=>x.id===id); if(!r) return;
  modal(`<div class="modal-h"><div><h3>Rechazar la solicitud</h3><p>${r.id} · ${esc(usr(r.u).nombre)} · ${money(r.valor)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="campo"><label>Motivo (lo ve el asesor) *</label><input class="inp" id="rrM" placeholder="Ej.: el comprobante es de otra fecha y otro valor"></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn btn-fu" onclick="rechazarReclamoUI('${jsq(id)}')">Rechazar</button></div>`);
}
function rechazarReclamoUI(id){ const x = rechazarReclamo(id, SES.id, $('#rrM')?.value || ''); if(x.err) return toast('err', x.err); cerrarModal(); render(); toast('ok','Solicitud rechazada','El asesor ve el motivo en Mis solicitudes'); }
