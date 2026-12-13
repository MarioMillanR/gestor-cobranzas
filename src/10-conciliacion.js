/* ============================================================================
   10 · CONCILIACIÓN PASO A PASO POR CUENTA (Mario 2026-10-22)
   1. Elegir la cuenta. 2. Cargar su extracto (CSV o Excel): el banco se reconoce por sus columnas y la cuenta por el
   número que trae el archivo; si no corresponde, se rechaza. 3. Cruzar contra los comprobantes por confirmar que
   cargaron los asesores: lo que cruza se aplica solo (saldo, cuotas, paz y salvo, cifras del asesor y de la empresa);
   un movimiento con dos comprobantes posibles va a revisión; lo del banco sin comprobante queda como plata sin dueño.
   4. Siguiente cuenta. Los comprobantes declarados en la cuenta ya conciliada que no cruzaron alertan al asesor que
   los cargó, hasta que se apliquen. Los formatos de extracto son de ejemplo (supuesto) hasta tener los reales.
   ============================================================================ */
const CUENTAS_DEMO = [
  {id:'BC-AH', banco:'Bancolombia', tipo:'Ahorros', numero:'4821', formato:'BANCOLOMBIA'},
  {id:'BC-CC', banco:'Bancolombia', tipo:'Corriente', numero:'1093', formato:'BANCOLOMBIA'},
  {id:'BC-AH2', banco:'Bancolombia', tipo:'Ahorros', numero:'0544', formato:'BANCOLOMBIA'},
  {id:'BV-AH', banco:'BBVA', tipo:'Ahorros', numero:'7752', formato:'BBVA'},
  {id:'BV-CC', banco:'BBVA', tipo:'Corriente', numero:'0622', formato:'BBVA'},
  {id:'DV-AH', banco:'Davivienda', tipo:'Ahorros', numero:'3310', formato:'DAVIVIENDA'},
  {id:'DV-CC', banco:'Davivienda', tipo:'Corriente', numero:'8806', formato:'DAVIVIENDA'},
  {id:'PAS', banco:'Pasarela de pagos', tipo:'Recaudo en línea', numero:'', formato:null, pasarela:true},
];
/* columnas de cada banco (ejemplo; se ajusta con los archivos reales). firma: encabezados que lo identifican */
const FORMATOS_EXTRACTO = {
  BANCOLOMBIA:{banco:'Bancolombia', firma:['fecha','descripcion','sucursal','valor'],
    cols:{fecha:['fecha'], desc:['descripcion'], ref:['referencia 1','referencia'], valor:['valor']},
    enc:['FECHA','DESCRIPCIÓN','SUCURSAL','REFERENCIA 1','REFERENCIA 2','DOCUMENTO','VALOR'], cta:n=>`Cuenta de ahorros/corriente No. 000000${n}`},
  BBVA:{banco:'BBVA', firma:['fecha operacion','concepto','importe'],
    cols:{fecha:['fecha operacion'], desc:['concepto'], ref:['referencia','numero de documento'], valor:['importe']},
    enc:['Fecha Operación','Fecha Valor','Concepto','Referencia','Importe','Saldo'], cta:n=>`Número de cuenta: 0013-0000-01-00${n}`},
  DAVIVIENDA:{banco:'Davivienda', firma:['fecha de transaccion','valor total'],
    cols:{fecha:['fecha de transaccion'], desc:['descripcion motivo','descripcion'], ref:['referencia','documento'], valor:['valor total']},
    enc:['Fecha de Transacción','Descripción Motivo','Referencia','Oficina','Valor Total'], cta:n=>`Cuenta: 0550 0000 ${n}`},
};
/** Cuentas de la empresa (Configuración → Cuentas bancarias). */
function cuentas(){ cfg(); S.cfg.cuentas ||= JSON.parse(JSON.stringify(CUENTAS_DEMO)); return S.cfg.cuentas; }
const nombreCuenta = c => !c ? '' : c.pasarela ? 'Pasarela de pagos (recaudo en línea)' : `${c.banco} ${c.tipo} ****${c.numero}`;
const cuentaDe = id => cuentas().find(c=>c.id===id) || null;
const cuentasBanco = () => cuentas().filter(c=>!c.pasarela && c.activa !== false);
const normEnc = h => normTxt(String(h ?? '')).replace(/\s+/g,' ').trim();

/* ---------------------------------------------------------------- lectura y validación del extracto */
/** Números de cuenta del encabezado del extracto: celda con "cuenta" y un rótulo (No., número, #, :), el número en la
    misma celda o en la siguiente. No cuentan NIT, convenio, destino, titular ni "estado de cuenta". */
function numerosDeCuenta(filas){
  const out = [];
  for(const f of filas){ const cel = f.c.map(x=>String(x ?? '').trim());
    cel.forEach((c, i)=>{ const n = normTxt(c); if(!/cuenta/.test(n) || /(nit|convenio|destino|titular|estado de cuenta)/.test(n)) return;
      const m = /cuenta[^0-9]*?(?:no\.?|nro\.?|numero|#|:)\s*[:.]?\s*([0-9][0-9\- ]*[0-9]|[0-9])\s*$/.exec(n);
      let d = m ? m[1] : (/(no\.?|nro\.?|numero|#|:)\s*$/.test(n) && cel[i+1] ? cel[i+1] : '');
      d = String(d).replace(/\D/g, ''); if(d) out.push(d); }); }
  return unico(out);
}
function leerExtracto(filas, cuenta){
  const hdr = filas.findIndex(f=>Object.values(FORMATOS_EXTRACTO).some(F=>F.firma.filter(k=>f.c.map(normEnc).includes(k)).length >= 2));
  if(hdr < 0) return {err:'No se reconoce el formato del extracto: no trae las columnas de ningún banco conocido.'};
  const cab = filas[hdr].c.map(normEnc), fmt = Object.keys(FORMATOS_EXTRACTO).find(k=>FORMATOS_EXTRACTO[k].firma.every(x=>cab.includes(x)));
  if(!fmt) return {err:'No se reconoce el formato del extracto: le faltan columnas.'};
  const F = FORMATOS_EXTRACTO[fmt];
  if(fmt !== cuenta.formato) return {err:`Este extracto es de ${F.banco}, no de ${nombreCuenta(cuenta)}. No se puede cargar en esta cuenta.`, rechazo:true};
  const nums = numerosDeCuenta(filas.slice(0, hdr)), coincide = d => d.padStart(cuenta.numero.length, '0').endsWith(cuenta.numero);
  if(!nums.length) return {err:'El archivo no trae el número de cuenta: no se puede confirmar que sea de esta cuenta.', rechazo:true};
  const otro = nums.find(d=>!coincide(d));
  if(otro) return {err:`El extracto es de la cuenta terminada en ${otro.padStart(4, '0').slice(-4)}, no de ${nombreCuenta(cuenta)}. No se puede cargar.`, rechazo:true};
  const col = k => cab.findIndex(h=>F.cols[k].includes(h)), jF = col('fecha'), jD = col('desc'), jR = col('ref'), jV = col('valor');
  /* auditoría 13/12 (1.6): la llave contra duplicados normaliza la referencia (solo dígitos sin ceros a la izquierda, o el
     texto sin espacios ni mayúsculas): el mismo extracto en CSV ("0012345") y en Excel (12345) ya no entra dos veces */
  const refK = v => { const t = String(v ?? '').trim(); const d = t.replace(/\D/g, ''); return d && d.length >= t.replace(/[\s.\-]/g, '').length ? d.replace(/^0+/, '') : t.toLowerCase().replace(/\s+/g, ' '); };
  const llaveMov = (f, v, ref, desc) => `${f}|${Math.round(v)}|${refK(ref) || refK(desc)}`;
  const ya = new Map(); S.movimientos.filter(x=>x.cuenta===cuenta.id).forEach(x=>{ const k = llaveMov(x.fecha, x.valor, x.ref, x.desc); ya.set(k, (ya.get(k) || 0) + 1); });   // cuántas veces ya está cada uno
  const movs = [], errores = []; let debitos = 0, duplicados = 0;
  for(const f of filas.slice(hdr + 1)){
    if(!f.c.some(x=>String(x ?? '').trim() !== '')) continue;
    const fecha = valorCelda(f.c[jF], 'fecha'), valor = valorCelda(f.c[jV], 'money'), desc = String(f.c[jD] ?? '').trim(), ref = jR >= 0 ? String(f.c[jR] ?? '').trim() : '';
    if(fecha?.err || !fecha || valor?.err || valor === ''){ errores.push({fila:f.n, motivo: fecha?.err || valor?.err || 'Fila sin fecha o sin valor'}); continue; }
    if(fecha > iso(HOY)){ errores.push({fila:f.n, motivo:`fecha futura (${fecha})`}); continue; }
    if(!(valor > 0)){ debitos++; continue; }                                          // solo las consignaciones son pagos
    const k = llaveMov(fecha, valor, ref, desc);
    if(ya.get(k) > 0){ ya.set(k, ya.get(k) - 1); duplicados++; continue; }        // ya cargado antes (dos iguales en el archivo son dos pagos)
    movs.push({fecha, valor:Math.round(valor), desc, ref});
  }
  return {formato:fmt, movs, debitos, duplicados, errores};
}
async function leerArchivoExtracto(inp){
  const f = inp.files?.[0]; inp.value = ''; if(!f) return;
  const c = cuentaDe(R.conc?.cuenta); if(!c) return;
  try{
    const buf = await f.arrayBuffer(); let filas;
    if(/\.(csv|txt)$/i.test(f.name)){ let txt; try{ txt = new TextDecoder('utf-8', {fatal:true}).decode(buf); }catch(e){ txt = new TextDecoder('windows-1252').decode(buf); } filas = leerCsv(txt); }
    else if(/\.xlsx$/i.test(f.name)) filas = await leerXlsx(buf);
    else return toast('err','Formato no admitido','Usa el CSV o el Excel (.xlsx) que descarga el banco.');
    R.conc.extracto = {archivo:f.name, ...leerExtracto(filas, c)}; render();
  }catch(e){ toast('err','No se pudo leer el archivo', e?.message || String(e)); }
}
function cargarExtracto(){
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const c = cuentaDe(R.conc?.cuenta), x = R.conc?.extracto; if(!c || !x || x.err) return;
  let n = Math.max(0, ...S.movimientos.map(m=>+String(m.id).replace(/\D/g,'') || 0)); const ext = 'EX-' + String((S.extractos?.length || 0) + 1).padStart(4,'0');
  x.movs.forEach(m=>S.movimientos.push({id:'MV'+String(++n).padStart(6,'0'), cuenta:c.id, fecha:m.fecha, valor:m.valor, desc:m.desc, ref:m.ref, estado:'PENDIENTE', extracto:ext}));
  (S.extractos ||= []).unshift({id:ext, cuenta:c.id, archivo:x.archivo, ts:ahora(), u:SES.id, n:x.movs.length, valor:sum(x.movs, m=>m.valor)});
  auditar(SES.id, 'Extracto cargado', `${nombreCuenta(c)} · ${x.archivo} · ${x.movs.length} consignaciones por ${money(sum(x.movs, m=>m.valor))}`);
  guardar(); R.conc.paso = 3; R.conc.extracto = null; render(); toast('ok','Extracto cargado', `${x.movs.length} consignaciones de ${nombreCuenta(c)}`);
}

/* ---------------------------------------------------------------- cruce de la cuenta contra los comprobantes */
/** Plan del cruce de una cuenta, sin cambiar nada: qué movimiento va con qué comprobante, qué va a revisión y qué
    queda sin comprobante. Lo usan la animación (para dibujar las líneas) y conciliarCuenta (para aplicarlo). */
function planCruce(cuentaId){
  const movs = S.movimientos.filter(m=>m.cuenta===cuentaId && m.estado==='PENDIENTE').sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const sops = S.soportes.filter(s=>s.estado==='PENDIENTE'), usados = new Set(), pares = [], revision = [], sin = [];
  for(const m of movs){
    const cerca = sops.filter(s=>!usados.has(s.id) && s.valor===m.valor && Math.abs(aFecha(s.fecha) - aFecha(m.fecha)) <= 3*DIA);
    const mismaCuenta = cerca.filter(s=>s.cuenta===cuentaId);
    if(mismaCuenta.length === 1){ usados.add(mismaCuenta[0].id); pares.push({m, s:mismaCuenta[0]}); }
    else if(mismaCuenta.length > 1 || cerca.length) revision.push({m, cands:(mismaCuenta.length ? mismaCuenta : cerca), otraCuenta:!mismaCuenta.length});   // dos posibles, o uno que decía otra cuenta
    else sin.push(m);                                                                                     // sin comprobante: plata sin dueño
  }
  return {movs, sops, pares, revision, sin};
}
function conciliarCuenta(cuentaId, uId){
  ligarAbonosPasarela();   // 1.6: el abono de un lote de pasarela ya confirmado no es plata sin dueño
  const c = cuentaDe(cuentaId), plan = planCruce(cuentaId), antes = plan.sops.length;
  plan.revision.forEach(({m, cands, otraCuenta})=>{ m.estado = 'REVISION'; m.candidatos = cands.map(s=>s.id); m.otraCuenta = otraCuenta; });
  const res = [...plan.pares.map(({m, s})=>({m, par:{tipo:'SOPORTE', s}})), ...plan.sin.map(m=>({m, par:null}))];
  const r = registrarCruce(res, uId);
  /* alerta al asesor: comprobante declarado en esta cuenta que no cruzó, si lo cargado ya cubre su fecha */
  const hasta = S.movimientos.filter(m=>m.cuenta===cuentaId).reduce((x, m)=>m.fecha > x ? m.fecha : x, '');
  const enRev = Object.values(revisionPorSoporte()).flat();
  const sinAplicar = S.soportes.filter(s=>s.estado==='PENDIENTE' && s.cuenta===cuentaId && !enRev.includes(s.id) && hasta && sumarHabiles(s.fecha, 1) <= hasta);
  sinAplicar.forEach(s=>{ if(!s.alertaTs){ s.alertaTs = ahora(); s.alertaCuenta = cuentaId; } });
  S.seqConc = (S.seqConc || S.conciliaciones?.length || 0) + 1;
  const compSin = S.soportes.filter(s=>s.estado==='PENDIENTE');
  const resumen = {id:'CC-' + String(S.seqConc).padStart(4,'0'), ts:ahora(), u:uId, cuenta:cuentaId, movs:plan.movs.length,
    aplicados:plan.pares.length, valor:sum(plan.pares, x=>x.m.valor), revision:plan.revision.length, sinDueno:plan.sin.length, valorSinDueno:sum(plan.sin, m=>m.valor),
    comprobantesAntes:antes, comprobantesDespues:compSin.length, alertados:unico(sinAplicar.map(s=>s.u)).length,
    det:{aplicados:plan.pares.map(({m, s})=>({mov:m.id, sp:s.id, pago:m.pago || null})), movsSin:plan.sin.map(m=>m.id), revision:plan.revision.map(x=>x.m.id), compSin:compSin.map(s=>s.id)}};
  (S.conciliaciones ||= []).unshift(resumen); S.conciliaciones = S.conciliaciones.slice(0, 60);
  auditar(uId, 'Conciliación de cuenta', `${nombreCuenta(c)}: ${resumen.aplicados} aplicados (${money(resumen.valor)}) · ${resumen.revision} a revisión · ${resumen.sinDueno} sin comprobante · quedan ${resumen.comprobantesDespues} comprobantes`);
  guardar(); return resumen;
}
/** Movimientos en revisión: {movId: [ids de comprobantes posibles]}. */
const revisionPorSoporte = () => Object.fromEntries(S.movimientos.filter(m=>m.estado==='REVISION').map(m=>[m.id, m.candidatos || []]));
/** Recaudo escoge el comprobante de un movimiento en revisión (o decide que ninguno es). */
function resolverRevision(movId, spId){
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const m = S.movimientos.find(x=>x.id===movId); if(!m || m.estado!=='REVISION') return;
  const s = spId && S.soportes.find(x=>x.id===spId && x.estado==='PENDIENTE');
  if(spId && !s) return toast('err','Ese comprobante ya se aplicó','Escoge otro o marca que ninguno es.');
  const otros = (m.candidatos || []).filter(id=>id !== spId);
  m.estado = 'PENDIENTE'; delete m.candidatos; delete m.otraCuenta;
  registrarCruce([{m, par: s ? {tipo:'SOPORTE', s} : null}], SES.id);
  const enRev = Object.values(revisionPorSoporte()).flat();   // los no escogidos de esta cuenta, si ya no esperan otra revisión, se alertan
  otros.map(id=>S.soportes.find(x=>x.id===id)).filter(x=>x && x.estado==='PENDIENTE' && x.cuenta===m.cuenta && !enRev.includes(x.id) && !x.alertaTs).forEach(x=>{ x.alertaTs = ahora(); x.alertaCuenta = m.cuenta; });
  auditar(SES.id, 'Revisión de cruce', `${movId} · ${s ? 'comprobante ' + s.id : 'ninguno: plata sin dueño'}`); guardar(); render();
  toast('ok', s ? 'Pago aplicado' : 'Quedó como plata sin dueño', s ? `${money(m.valor)} a ${tit(s.ced)?.nombre || s.ced}` : '');
}
/** Cruce de la pasarela (referencia del acuerdo): queda por confirmar hasta ver el abono del lote en el banco. */
function cruzarPasarela(){
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const res = cruzarRecaudo().filter(x=>x.m.cuenta==='PAS'); if(!res.length) return toast('info','No hay reportes de la pasarela por cruzar');
  const r = registrarCruce(res, SES.id); render(); toast('ok','Pasarela cruzada', `${r.ok} pagos quedan por confirmar hasta ver el abono en el banco`);
}
/** Comprobantes del asesor que no se han podido aplicar (la alerta se mantiene hasta que se apliquen). */
const comprobantesSinAplicar = uId => S.soportes.filter(s=>s.u===uId && s.estado==='PENDIENTE' && s.alertaTs);
function avisoComprobantes(){
  const l = comprobantesSinAplicar(SES.id); if(!l.length) return '';
  return `<div class="alerta al-fucsia">${svg('alerta')}<div style="flex:1"><b>${l.length === 1 ? 'Tienes 1 comprobante que no se ha podido aplicar' : `Tienes ${l.length} comprobantes que no se han podido aplicar`}</b><p>Ya se concilió la cuenta donde el cliente dijo que consignó y el pago no apareció. Verifica con tu cliente.</p></div><button class="btn btn-sm" onclick="verComprobantesSinAplicar()">${svg('ojo')} Ver</button></div>`;
}
function verComprobantesSinAplicar(){
  const l = comprobantesSinAplicar(SES.id);
  modal(`<div class="modal-h"><div><h3>Comprobantes que no se han podido aplicar</h3><p>Verifica con el cliente la fecha, el valor y la cuenta donde consignó</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${tablaX('compSinAp', [{k:'nombre', t:'Cliente'}, {k:'ob', t:'Obligación'}, {k:'fecha', t:'Fecha del pago', tipo:'fecha'}, {k:'valor', t:'Valor', num:1, tipo:'money'},
      {k:'cuentaN', t:'Cuenta que dijo'}, {k:'alerta', t:'Sin aplicar desde', tipo:'fechahora', txt:f=>fechaHora(f.alertaTs), val:f=>f.alertaTs}],
      l.map(s=>({...s, nombre:tit(s.ced)?.nombre || s.ced, cuentaN:nombreCuenta(cuentaDe(s.cuenta)), alerta:s.alertaTs})), {click:f=>`abrirDesdeIndicador('${jsq(f.ced)}')`, totales:['valor'], sinFull:1})}</div>`, 'xl');
}

/* ---------------------------------------------------------------- pantalla paso a paso */
/* Mario 2026-10-22: sin tarjetas ni botones de cuentas; un solo botón que despliega las cuentas. El cruce se ve como
   dos bloques (extracto y datos de los comprobantes) que se ligan con líneas, y al final una ventana con el informe. */
function vistaConciliarPorCuenta(){
  const st = R.conc || (R.conc = {paso:1}), puede = ['recaudo','direccion','admin'].includes(SES.rol), c = cuentaDe(st.cuenta);
  const sops = S.soportes.filter(s=>s.estado==='PENDIENTE');
  const pasos = ['Cuenta','Extracto','Cruce','Resultado'].map((t, i)=>`<span class="paso ${st.paso===i+1?'on':''} ${st.paso>i+1?'hecho':''}"><b>${i+1}</b> ${t}</span>`).join('');
  const selector = `<div class="conc-sel"><button class="btn ${c ? 'btn-sec' : ''}" onclick="R.conc.menu=!R.conc.menu;render()">${svg('banco')} ${c ? esc(nombreCuenta(c)) : 'Seleccionar cuenta'} ▾</button>
    ${st.menu ? `<div class="conc-menu">${cuentasBanco().map(k=>`<button onclick="R.conc={paso:2, cuenta:'${jsq(k.id)}'};render()" class="${k.id===st.cuenta?'on':''}"><b>${esc(nombreCuenta(k))}</b><span class="mini">${sops.filter(s=>s.cuenta===k.id).length} comprobantes · ${S.movimientos.filter(m=>m.cuenta===k.id && m.estado==='PENDIENTE').length} movimientos sin cruzar</span></button>`).join('')}</div>` : ''}</div>`;
  let cuerpo = '';
  if(st.paso === 1 || !c){
    cuerpo = `${selector}<p class="mini" style="margin-top:10px">${sops.length} comprobantes de pago por confirmar. Escoge la cuenta del extracto que vas a cargar.</p>
      ${S.movimientos.some(m=>m.cuenta==='PAS' && m.estado==='PENDIENTE') && puede ? `<div class="alerta al-azul" style="margin-top:12px">${svg('rayo')}<div style="flex:1"><b>Pasarela: ${S.movimientos.filter(m=>m.cuenta==='PAS' && m.estado==='PENDIENTE').length} reportes con referencia de acuerdo</b><p>Se identifican solos por la referencia y quedan por confirmar hasta ver el abono del lote en el banco.</p></div><button class="btn btn-sm" onclick="cruzarPasarela()">${svg('conciliar')} Cruzar pasarela</button></div>` : ''}`;
  } else if(st.paso === 2){
    const x = st.extracto, pend = S.movimientos.filter(m=>m.cuenta===c.id && m.estado==='PENDIENTE').length;
    cuerpo = `${selector}
      ${puede ? `<div class="fila" style="gap:8px;flex-wrap:wrap;margin-top:12px"><input class="inp" type="file" accept=".csv,.txt,.xlsx" onchange="leerArchivoExtracto(this)" aria-label="Extracto" style="max-width:360px"><button class="btn btn-sec btn-sm" onclick="descargarExtractoEjemplo('${jsq(c.id)}')">${svg('descargar')} Extracto de ejemplo</button></div>` : vacio('Tu perfil no carga extractos')}
      <p class="mini" style="margin-top:8px">CSV o Excel del banco. Se revisa que sea de ${esc(c.banco)} (por sus columnas) y de la cuenta ****${esc(c.numero)} (por el número que trae).</p>
      ${x ? (x.err ? `<div class="alerta al-fucsia" style="margin-top:12px">${svg('x')}<div><b>Rechazado: ${esc(x.archivo)}</b><p>${esc(x.err)}</p></div></div>`
        : `<div class="alerta al-menta" style="margin-top:12px">${svg('check')}<div><b>Extracto de ${esc(FORMATOS_EXTRACTO[x.formato].banco)} ****${esc(c.numero)}: ${x.movs.length} consignaciones nuevas por ${money(sum(x.movs, m=>m.valor))}</b><p>${esc(x.archivo)} · ${x.duplicados} ya cargadas antes · ${x.debitos} débitos ignorados · ${x.errores.length} filas con error</p></div></div>
          <div class="fila" style="gap:8px"><button class="btn" onclick="cargarExtracto()" ${x.movs.length?'':'disabled'}>${svg('check')} Cargar y seguir</button><button class="btn btn-sec" onclick="R.conc.extracto=null;render()">Descartar</button></div>`) : ''}
      ${pend && !x ? `<div class="alerta al-azul" style="margin-top:12px">${svg('info')}<div style="flex:1"><b>Ya hay ${pend} movimientos de esta cuenta sin cruzar</b><p>Puedes cruzarlos sin cargar otro extracto.</p></div><button class="btn btn-sm" onclick="R.conc.paso=3;render()">Ir al cruce ${svg('flecha',13)}</button></div>` : ''}`;
  } else if(st.paso === 3){
    const movs = S.movimientos.filter(m=>m.cuenta===c.id && m.estado==='PENDIENTE').sort((a,b)=>a.fecha.localeCompare(b.fecha));
    const lista = sops.slice().sort((a,b)=>(a.cuenta===c.id?0:1)-(b.cuenta===c.id?0:1) || a.fecha.localeCompare(b.fecha));
    cuerpo = `<div class="fila-sp" style="margin-bottom:12px"><b style="font-size:16px">${svg('banco', 16)} ${esc(nombreCuenta(c))}</b><button class="btn btn-sec btn-sm" onclick="R.conc.paso=2;render()">${svg('atras')} Volver</button></div>
      <div class="cruce" id="cruceCta">
        <div class="cruce-col"><div class="ante" style="margin-bottom:4px">Extracto del banco · ${movs.length} movimientos</div>
          ${movs.map(m=>`<div class="cruce-it" id="cm-${m.id}"><span>${fechaCorta(m.fecha)}<div class="mini">${esc((m.desc || '').slice(0, 28))}${m.ref ? ' · ' + esc(m.ref) : ''}</div></span><b>${money(m.valor)}</b></div>`).join('') || '<div class="mini">Sin movimientos</div>'}</div>
        <div class="cruce-mid"><svg id="cruceSvgCta"></svg></div>
        <div class="cruce-col"><div class="ante" style="margin-bottom:4px">Datos leídos de los comprobantes · ${lista.length}</div>
          ${lista.map(s=>`<div class="cruce-it" id="cs-${s.id}"><span>${esc((tit(s.ced)?.nombre || s.ced).split(' ').slice(0, 2).join(' '))}<div class="mini">${fechaCorta(s.fecha)} · ${esc(cuentaDe(s.cuenta)?.banco || '')} ****${esc(cuentaDe(s.cuenta)?.numero || '')}${s.archivo ? ' · ' + esc(s.archivo.slice(0, 18)) : ''}</div></span><b>${money(s.valor)}</b></div>`).join('') || '<div class="mini">No hay comprobantes por confirmar</div>'}</div>
      </div>
      <p class="mini" style="margin-top:10px">Los datos de cada comprobante (cuenta donde pagó, fecha y valor) en la demo salen de lo que registró el asesor al cargarlo; en producción los lee la IA sobre la imagen o el PDF. Regla del cruce: valor exacto, fecha con ±3 días y la cuenta; dos posibles van a revisión.</p>
      ${puede ? `<div class="fila" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="btnCruceCta" onclick="animarConciliacion()" ${movs.length?'':'disabled'}>${svg('conciliar')} Ejecutar cruce</button></div>` : ''}`;
  } else {
    const r = st.resumen || {};
    cuerpo = `<div class="fila-sp" style="margin-bottom:12px"><b style="font-size:16px">${svg('check', 16)} ${esc(nombreCuenta(c))} conciliada</b><span class="mini">${r.ts ? fechaHora(r.ts) : ''}</span></div>
      <p>${r.aplicados || 0} pagos aplicados por ${money(r.valor || 0)} · ${r.sinDueno || 0} movimientos sin comprobante · ${r.revision || 0} a revisión · quedan ${r.comprobantesDespues || 0} comprobantes por confirmar.</p>
      <div class="fila" style="gap:8px;margin-top:10px">${r.id ? `<button class="btn btn-sec" onclick="modalInformeConciliacion('${jsq(r.id)}')">${svg('documento')} Ver informe</button>` : ''}
        ${S.soportes.some(s=>s.estado==='PENDIENTE') ? `<button class="btn" onclick="R.conc={paso:1, menu:true};render()">${svg('flecha')} Siguiente cuenta</button>` : `<span class="bdg bdg-menta">No quedan comprobantes por confirmar</span>`}
        ${r.revision ? `<button class="btn btn-sec" onclick="R.tab='revision';render()">${svg('comite')} Ver revisión</button>` : ''}</div>`;
  }
  return card('Conciliar por cuenta', 'Cuenta → extracto → cruce → resultado · lo que cruza se aplica solo', `<div class="conc-pasos">${pasos}</div>${cuerpo}`);
}
/** Cruce animado: recorre el extracto, dibuja la línea de cada movimiento con su comprobante y al final aplica y muestra el informe. */
async function animarConciliacion(){
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const c = cuentaDe(R.conc?.cuenta); if(!c) return;
  const btn = $('#btnCruceCta'); if(btn){ btn.disabled = true; btn.innerHTML = `<span class="giro"></span> Cruzando…`; }
  const plan = planCruce(c.id), cont = $('#cruceCta'), svgEl = $('#cruceSvgCta'), reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = ms => new Promise(r=>setTimeout(r, reducir ? 0 : ms));
  const parDe = new Map(plan.pares.map(x=>[x.m.id, x.s])), revDe = new Map(plan.revision.map(x=>[x.m.id, x]));
  for(const m of plan.movs){
    const izq = $('#cm-'+m.id); if(!izq || !cont) continue;
    izq.classList.add('escaneo'); izq.scrollIntoView({block:'nearest', behavior: reducir ? 'auto' : 'smooth'}); await espera(140);
    const s = parDe.get(m.id), rv = revDe.get(m.id), der = s ? $('#cs-'+s.id) : null;
    izq.classList.remove('escaneo'); izq.classList.add(s ? 'ok' : rv ? 'escaneo' : 'no');
    const linea = (dst, color, punteada) => { if(!dst || !svgEl) return; const rm = svgEl.getBoundingClientRect(), a = izq.getBoundingClientRect(), b = dst.getBoundingClientRect();
      const y1 = a.top + a.height/2 - rm.top, y2 = b.top + b.height/2 - rm.top, w = rm.width, p = document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('d', `M0,${y1} C${w/2},${y1} ${w/2},${y2} ${w},${y2}`); p.setAttribute('fill','none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width','2');
      if(punteada) p.setAttribute('stroke-dasharray','4 4'); p.setAttribute('class','linea'); p.style.setProperty('--L', Math.ceil(Math.hypot(w, y2-y1))+10); p.style.setProperty('--d','0s'); svgEl.appendChild(p); };
    if(der){ der.classList.add('ok'); linea(der, COL.menta); }
    if(rv) rv.cands.forEach(k=>linea($('#cs-'+k.id), COL.azul, true));
    await espera(110);
  }
  await espera(400);
  const r = conciliarCuenta(c.id, SES.id); R.conc.resumen = r; R.conc.paso = 4; render();
  modalInformeConciliacion(r.id);
}
/** Ventana con el informe de la conciliación de una cuenta y su Excel de tres hojas. */
function modalInformeConciliacion(id){
  const r = (S.conciliaciones || []).find(x=>x.id===id); if(!r) return;
  const c = cuentaDe(r.cuenta), movSinPend = (r.det?.movsSin || []).length + (r.det?.revision || []).length;
  modal(`<div class="modal-h"><div class="fila" style="gap:12px;flex-wrap:nowrap;align-items:center"><span class="t-ic t-late" style="--c:var(--menta)">${svg('check', 22)}</span><div><h3>Pagos aplicados · ${esc(nombreCuenta(c))}</h3><p>${fechaHora(r.ts)} · ${esc(usr(r.u).nombre)} · ${esc(r.id)}</p></div></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="kpis k3">
      ${kpi(0,'Movimientos en el extracto', cuenta(r.movs,'num'), 'consignaciones de la cuenta', {ic:'banco'})}
      ${kpi(1,'Pagos aplicados con comprobante', cuenta(r.aplicados,'num'), money(r.valor), {ic:'check', c:'var(--menta)'})}
      ${kpi(2,'Valor aplicado', cuenta(r.valor), 'ya bajó los saldos', {ic:'recaudo', c:'var(--menta)'})}
      ${kpi(3,'Pagos del extracto pendientes', cuenta(movSinPend,'num'), `${r.sinDueno} sin comprobante (${money(r.valorSinDueno || 0)}) · ${r.revision} en revisión`, {ic:'alerta', c:'var(--fucsia)'})}
      ${kpi(4,'Comprobantes pendientes', cuenta(r.comprobantesDespues,'num'), `de ${num(r.comprobantesAntes)} que había`, {ic:'documento', c:'var(--azul)'})}
      ${kpi(5,'Asesores alertados', cuenta(r.alertados,'num'), 'comprobantes de esta cuenta que no cruzaron', {ic:'persona', c:'var(--azul)'})}
    </div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button><button class="btn" onclick="excelConciliacion('${jsq(r.id)}')">${svg('descargar')} Excel del informe</button></div>`, 'xl');
}
/** Excel del informe: aplicados · movimientos del extracto sin comprobante · comprobantes sin movimiento. */
function excelConciliacion(id){
  const r = (S.conciliaciones || []).find(x=>x.id===id); if(!r) return;
  const c = cuentaDe(r.cuenta), mv = k => S.movimientos.find(m=>m.id===k), sp = k => S.soportes.find(s=>s.id===k);
  const apl = (r.det?.aplicados || []).map(x=>{ const m = mv(x.mov), s = sp(x.sp), p = S.pagos.find(y=>y.id===(x.pago || m?.pago)); return [m?.fecha, m?.valor, m?.desc || '', m?.ref || '', tit(s?.ced)?.nombre || '', s?.ced || '', s?.ob || '', s?.id || '', s?.fecha, usr(s?.u).nombre, p?.id || '', p ? estadoPago(p) : '']; });
  const sinC = [...(r.det?.movsSin || []).map(k=>[mv(k), 'Sin comprobante (plata sin dueño)']), ...(r.det?.revision || []).map(k=>[mv(k), 'En revisión'])].map(([m, e])=>[m?.fecha, m?.valor, m?.desc || '', m?.ref || '', e]);
  const compS = (r.det?.compSin || []).map(k=>{ const s = sp(k); return [tit(s?.ced)?.nombre || '', s?.ced || '', s?.ob || '', s?.id || '', s?.fecha, s?.valor, nombreCuenta(cuentaDe(s?.cuenta)), usr(s?.u).nombre, s?.alertaTs ? 'Asesor alertado' : 'Por confirmar']; });
  descargar(`conciliacion_${c.banco}_${c.numero}_${iso(r.ts)}.xlsx`, libroExcel([
    {nombre:'Pagos aplicados', cols:[{t:'Fecha del movimiento', tipo:'fecha'}, {t:'Valor', tipo:'money'}, {t:'Descripción', tipo:'txt'}, {t:'Referencia', tipo:'txt'}, {t:'Cliente', tipo:'txt'}, {t:'Cédula', tipo:'txt'}, {t:'Obligación', tipo:'txt'}, {t:'Comprobante', tipo:'txt'}, {t:'Fecha del comprobante', tipo:'fecha'}, {t:'Asesor', tipo:'txt'}, {t:'Pago', tipo:'txt'}, {t:'Estado', tipo:'txt'}], filas:apl,
      pie:[['TOTAL', sum(apl, f=>f[1] || 0)]]},
    {nombre:'Extracto sin aplicar', cols:[{t:'Fecha', tipo:'fecha'}, {t:'Valor', tipo:'money'}, {t:'Descripción', tipo:'txt'}, {t:'Referencia', tipo:'txt'}, {t:'Situación', tipo:'txt'}], filas:sinC, pie:[['TOTAL', sum(sinC, f=>f[1] || 0)]]},
    {nombre:'Comprobantes sin aplicar', cols:[{t:'Cliente', tipo:'txt'}, {t:'Cédula', tipo:'txt'}, {t:'Obligación', tipo:'txt'}, {t:'Comprobante', tipo:'txt'}, {t:'Fecha del pago', tipo:'fecha'}, {t:'Valor', tipo:'money'}, {t:'Cuenta que dijo', tipo:'txt'}, {t:'Cargó', tipo:'txt'}, {t:'Situación', tipo:'txt'}], filas:compS}]), XL_TIPO);
}
/** Pestaña En revisión: movimientos con dos o más comprobantes posibles. */
function vistaRevision(){
  const ms = S.movimientos.filter(m=>m.estado==='REVISION'), puede = ['recaudo','direccion','admin'].includes(SES.rol);
  if(!ms.length) return card('En revisión', '', vacio('No hay cruces en revisión', 'Aquí llegan los movimientos que coinciden con dos o más comprobantes.'));
  return ms.map((m, i)=>card(`${money(m.valor)} · ${esc(nombreCuenta(cuentaDe(m.cuenta)))}`, `${fecha(m.fecha)} · ${esc(m.desc || '')}${m.ref ? ` · ref. ${esc(m.ref)}` : ''} · escoge de quién es`,
    `${m.otraCuenta ? '<div class="mini" style="margin-bottom:6px">Ningún comprobante decía esta cuenta: el que coincide decía otra.</div>' : ''}${(m.candidatos||[]).map(id=>S.soportes.find(s=>s.id===id)).filter(s=>s && s.estado==='PENDIENTE').map(s=>`<div class="fila-sp" style="padding:8px 0;border-top:1px solid var(--linea)"><div><b>${esc(tit(s.ced)?.nombre || s.ced)}</b><div class="mini">${esc(s.ob)} · comprobante del ${fecha(s.fecha)} · cargó ${esc(usr(s.u).nombre)} · dijo ${esc(nombreCuenta(cuentaDe(s.cuenta)))}</div></div>${puede ? `<button class="btn btn-sm" onclick="resolverRevision('${jsq(m.id)}','${jsq(s.id)}')">${svg('check')} Es este</button>` : ''}</div>`).join('')}
     ${puede ? `<div class="fila" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sec btn-sm" onclick="resolverRevision('${jsq(m.id)}', null)">Ninguno: plata sin dueño</button></div>` : ''}`)).join('');
}
/** Extracto de ejemplo de una cuenta, en el formato de su banco: trae los comprobantes que dicen esa cuenta y otros movimientos. */
function descargarExtractoEjemplo(cuentaId){
  const c = cuentaDe(cuentaId), F = FORMATOS_EXTRACTO[c.formato]; if(!F) return;
  const yaCargado = s => S.movimientos.some(m=>m.cuenta===cuentaId && m.estado==='PENDIENTE' && m.valor===s.valor && Math.abs(aFecha(m.fecha) - aFecha(s.fecha)) <= 3*DIA);
  const sops = S.soportes.filter(s=>s.estado==='PENDIENTE' && s.cuenta===cuentaId && !yaCargado(s)), hoyIso = iso(HOY);
  const g = mulberry32(semilla('ext:' + cuentaId + ':' + S.movimientos.length)), ri = (a,b)=>a + Math.floor(g()*(b-a+1));
  const filas = [...sops.map(s=>({fecha:[sumarHabiles(s.fecha, 1), hoyIso].sort()[0], desc:'CONSIGNACION NAL EFECTIVO', ref:String(ri(100000, 999999)), valor:s.valor})),
    ...Array.from({length:3}, ()=>({fecha:iso(new Date(HOY.getTime() - ri(0, 4)*DIA)), desc:'TRANSFERENCIA DE TERCERO', ref:String(ri(100000, 999999)), valor:ri(9, 240)*10000})),
    {fecha:iso(HOY), desc:'COMISION MANEJO CUENTA', ref:'', valor:-ri(1, 3)*15000}];
  const fmtF = f => { const [y, m, d] = f.split('-'); return c.formato==='BBVA' ? `${d}/${m}/${y}` : `${y}/${m}/${d}`; };
  const linea = f => F.enc.map(h=>{ const n = normEnc(h); return F.cols.fecha.includes(n) || n==='fecha valor' ? fmtF(f.fecha) : F.cols.desc.includes(n) ? f.desc : F.cols.ref.includes(n) ? f.ref : F.cols.valor.includes(n) ? String(f.valor).replace('.', ',') : ''; }).join(';');
  const txt = [F.cta(c.numero), `Extracto de ejemplo generado por ${CONFIG.producto} (datos ficticios)`, '', F.enc.join(';'), ...filas.sort((a,b)=>a.fecha.localeCompare(b.fecha)).map(linea)].join('\r\n');
  descargar(`extracto_ejemplo_${c.banco}_${c.numero}.csv`, new TextEncoder().encode('﻿' + txt), 'text/csv;charset=utf-8');
}

/* ---------------------------------------------------------------- cuentas bancarias (Configuración) */
function tarjetaCuentasBancarias(){
  const editable = SES.rol==='direccion' || SES.rol==='admin';
  return card('Cuentas bancarias', 'Las cuentas donde consignan los clientes · el extracto de cada una se concilia en Recaudo', tablaX('ctasBanco', [
      {k:'nombre', t:'Cuenta', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'formatoN', t:'Formato del extracto'}, {k:'estadoN', t:'Estado'},
      {k:'acc', t:'', noXl:1, html:f=>editable && !f.pasarela ? `<button class="btn btn-sec btn-xs" onclick="event.stopPropagation();cambiarCuentaActiva('${jsq(f.id)}')">${f.activa === false ? 'Activar' : 'Desactivar'}</button>` : ''}],
    cuentas().map(c=>({...c, nombre:nombreCuenta(c), formatoN: c.pasarela ? 'Reporte de la pasarela' : FORMATOS_EXTRACTO[c.formato]?.banco || c.formato, estadoN: c.activa === false ? 'Inactiva' : 'Activa'}))),
    {flush:true, acc: editable ? `<button class="btn btn-sm" onclick="modalNuevaCuenta()">${svg('mas')} Agregar cuenta</button>` : ''});
}
function modalNuevaCuenta(){
  modal(`<div class="modal-h"><div><h3>Agregar cuenta bancaria</h3><p>El formato del extracto se toma del banco</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g"><div class="campo"><label>Banco</label><select class="inp" id="ncB">${Object.entries(FORMATOS_EXTRACTO).map(([k, F])=>`<option value="${k}">${F.banco}</option>`).join('')}</select></div>
      <div class="campo"><label>Tipo</label><select class="inp" id="ncT"><option>Ahorros</option><option>Corriente</option></select></div>
      <div class="campo span2"><label>Número de la cuenta (o sus últimos dígitos) *</label><input class="inp" id="ncN" inputmode="numeric" placeholder="Ej.: 0544"></div></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarNuevaCuenta()">${svg('check')} Agregar</button></div>`);
}
function guardarNuevaCuenta(){
  if(!['direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const fmt = $('#ncB').value, tipo = $('#ncT').value, num = ($('#ncN').value || '').replace(/\D/g,'');
  if(num.length < 4) return toast('err','Escribe al menos los últimos 4 dígitos');
  const numero = num.slice(-4), banco = FORMATOS_EXTRACTO[fmt].banco;
  if(cuentas().some(c=>c.banco===banco && c.numero===numero)) return toast('err','Esa cuenta ya existe');
  const id = `${fmt.slice(0,2)}-${tipo.slice(0,2).toUpperCase()}-${numero}`;
  cuentas().splice(cuentas().length - 1, 0, {id, banco, tipo, numero, formato:fmt});   // antes de la pasarela
  auditar(SES.id, 'Cuenta bancaria', `Agregada ${banco} ${tipo} ****${numero}`); guardar(); cerrarModal(); render(); toast('ok','Cuenta agregada', `${banco} ${tipo} ****${numero}`);
}
function cambiarCuentaActiva(id){
  if(!['direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const c = cuentaDe(id); if(!c || c.pasarela) return;
  const pend = S.soportes.filter(s=>s.estado==='PENDIENTE' && s.cuenta===id).length;
  if(c.activa !== false && pend) return toast('err','No se puede desactivar', `${pend} comprobante(s) por confirmar dicen esta cuenta: concílialos o márcalos como No llegó primero.`);
  c.activa = c.activa === false; auditar(SES.id, 'Cuenta bancaria', `${nombreCuenta(c)} ${c.activa ? 'activada' : 'desactivada'}`); guardar(); render();
}
