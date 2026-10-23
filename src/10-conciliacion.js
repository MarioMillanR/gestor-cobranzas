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
  const ya = new Map(); S.movimientos.filter(x=>x.cuenta===cuenta.id).forEach(x=>{ const k = `${x.fecha}|${x.valor}|${x.ref || x.desc}`; ya.set(k, (ya.get(k) || 0) + 1); });   // cuántas veces ya está cada uno
  const movs = [], errores = []; let debitos = 0, duplicados = 0;
  for(const f of filas.slice(hdr + 1)){
    if(!f.c.some(x=>String(x ?? '').trim() !== '')) continue;
    const fecha = valorCelda(f.c[jF], 'fecha'), valor = valorCelda(f.c[jV], 'money'), desc = String(f.c[jD] ?? '').trim(), ref = jR >= 0 ? String(f.c[jR] ?? '').trim() : '';
    if(fecha?.err || !fecha || valor?.err || valor === ''){ errores.push({fila:f.n, motivo: fecha?.err || valor?.err || 'Fila sin fecha o sin valor'}); continue; }
    if(fecha > iso(HOY)){ errores.push({fila:f.n, motivo:`fecha futura (${fecha})`}); continue; }
    if(!(valor > 0)){ debitos++; continue; }                                          // solo las consignaciones son pagos
    const k = `${fecha}|${Math.round(valor)}|${ref || desc}`;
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
function conciliarCuenta(cuentaId, uId){
  const c = cuentaDe(cuentaId), movs = S.movimientos.filter(m=>m.cuenta===cuentaId && m.estado==='PENDIENTE').sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const sops = S.soportes.filter(s=>s.estado==='PENDIENTE'), antes = sops.length, usados = new Set(), res = [];
  let revision = 0;
  for(const m of movs){
    const cerca = sops.filter(s=>!usados.has(s.id) && s.valor===m.valor && Math.abs(aFecha(s.fecha) - aFecha(m.fecha)) <= 3*DIA);
    const mismaCuenta = cerca.filter(s=>s.cuenta===cuentaId);
    if(mismaCuenta.length === 1){ usados.add(mismaCuenta[0].id); res.push({m, par:{tipo:'SOPORTE', s:mismaCuenta[0]}}); }
    else if(mismaCuenta.length > 1 || cerca.length){ m.estado = 'REVISION'; m.candidatos = (mismaCuenta.length ? mismaCuenta : cerca).map(s=>s.id); m.otraCuenta = !mismaCuenta.length; revision++; }   // dos posibles, o un comprobante que decía otra cuenta: decide recaudo
    else res.push({m, par:null});                                                                       // sin comprobante: plata sin dueño
  }
  const aplicadosAntes = S.pagos.filter(p=>p.estado==='APLICADO').length;
  const r = registrarCruce(res, uId);
  /* alerta al asesor: comprobante declarado en esta cuenta que no cruzó (Mario: apenas se concilia su cuenta) */
  const hasta = S.movimientos.filter(m=>m.cuenta===cuentaId).reduce((x, m)=>m.fecha > x ? m.fecha : x, '');   // hasta qué fecha llega lo cargado de la cuenta
  const enRev = Object.values(revisionPorSoporte()).flat();
  const sinAplicar = S.soportes.filter(s=>s.estado==='PENDIENTE' && s.cuenta===cuentaId && !enRev.includes(s.id) && hasta && sumarHabiles(s.fecha, 1) <= hasta);
  sinAplicar.forEach(s=>{ if(!s.alertaTs){ s.alertaTs = ahora(); s.alertaCuenta = cuentaId; } });
  S.seqConc = (S.seqConc || S.conciliaciones?.length || 0) + 1;
  const resumen = {id:'CC-' + String(S.seqConc).padStart(4,'0'), ts:ahora(), u:uId, cuenta:cuentaId, movs:movs.length,
    aplicados:r.ok, valor:sum(res.filter(x=>x.par), x=>x.m.valor), revision, sinDueno:r.no, comprobantesAntes:antes, comprobantesDespues:S.soportes.filter(s=>s.estado==='PENDIENTE').length,
    alertados:unico(sinAplicar.map(s=>s.u)).length, pagosAplicados:S.pagos.filter(p=>p.estado==='APLICADO').length - aplicadosAntes};
  (S.conciliaciones ||= []).unshift(resumen); S.conciliaciones = S.conciliaciones.slice(0, 60);
  auditar(uId, 'Conciliación de cuenta', `${nombreCuenta(c)}: ${resumen.aplicados} aplicados (${money(resumen.valor)}) · ${revision} a revisión · ${resumen.sinDueno} sin comprobante · quedan ${resumen.comprobantesDespues} comprobantes`);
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
      l.map(s=>({...s, nombre:tit(s.ced)?.nombre || s.ced, cuentaN:nombreCuenta(cuentaDe(s.cuenta)), alerta:s.alertaTs})), {click:f=>`abrirDesdeIndicador('${f.ced}')`, totales:['valor'], sinFull:1})}</div>`, 'xl');
}

/* ---------------------------------------------------------------- pantalla paso a paso */
function vistaConciliarPorCuenta(){
  const st = R.conc || (R.conc = {paso:1}), hoy = iso(HOY), puede = ['recaudo','direccion','admin'].includes(SES.rol);
  const hechaHoy = id => (S.conciliaciones || []).find(x=>x.cuenta===id && iso(x.ts)===hoy);
  const sops = S.soportes.filter(s=>s.estado==='PENDIENTE');
  const avance = `<div class="conc-avance">${cuentasBanco().map(c=>{ const h = hechaHoy(c.id); return `<span class="conc-cta ${h?'ok':''} ${st.cuenta===c.id?'on':''}" title="${h ? `Conciliada hoy ${fechaHora(h.ts)}: ${h.aplicados} aplicados` : 'Pendiente hoy'}">${svg(h?'check':'banco', 13)} ${esc(c.banco)} ****${esc(c.numero)}</span>`; }).join('')}</div>`;
  const pasos = ['Cuenta','Extracto','Cruce','Resultado'].map((t, i)=>`<span class="paso ${st.paso===i+1?'on':''} ${st.paso>i+1?'hecho':''}"><b>${i+1}</b> ${t}</span>`).join('');
  const c = cuentaDe(st.cuenta);
  let cuerpo = '';
  if(st.paso === 1 || !c){
    cuerpo = `<div class="conc-grid">${cuentasBanco().map(k=>{ const n = S.movimientos.filter(m=>m.cuenta===k.id && m.estado==='PENDIENTE').length, d = sops.filter(s=>s.cuenta===k.id).length, h = hechaHoy(k.id);
      return `<div class="conc-card ${h?'ok':''}" role="button" tabindex="0" onclick="R.conc={paso:2, cuenta:'${k.id}'};render()"><span class="t-ic t-late" style="--c:var(--${h?'menta':'azul'})">${svg(h?'check':'banco', 18)}</span>
        <div><b>${esc(k.banco)} ${esc(k.tipo)} ****${esc(k.numero)}</b><div class="mini">${d} comprobantes dicen esta cuenta · ${n} movimientos sin cruzar</div><div class="mini">${h ? `Conciliada hoy ${fechaHora(h.ts)} · ${h.aplicados} aplicados` : 'Pendiente hoy'}</div></div></div>`; }).join('')}</div>
      <div class="alerta al-azul" style="margin-top:14px">${svg('info')}<div><b>${sops.length} comprobantes por confirmar en total</b><p>Escoge la cuenta del extracto que vas a cargar. Se concilia cuenta por cuenta hasta que no queden comprobantes.</p></div></div>
      ${S.movimientos.some(m=>m.cuenta==='PAS' && m.estado==='PENDIENTE') ? `<div class="alerta al-azul">${svg('rayo')}<div style="flex:1"><b>Pasarela: ${S.movimientos.filter(m=>m.cuenta==='PAS' && m.estado==='PENDIENTE').length} reportes con referencia de acuerdo</b><p>Se identifican solos por la referencia y quedan por confirmar hasta ver el abono del lote en el banco.</p></div>${puede ? `<button class="btn btn-sm" onclick="cruzarPasarela()">${svg('conciliar')} Cruzar pasarela</button>` : ''}</div>` : ''}`;
  } else if(st.paso === 2){
    const x = st.extracto, pend = S.movimientos.filter(m=>m.cuenta===c.id && m.estado==='PENDIENTE').length;
    cuerpo = `<div class="fila-sp" style="margin-bottom:12px"><b style="font-size:16px">${svg('banco', 16)} ${esc(nombreCuenta(c))}</b><button class="btn btn-sec btn-sm" onclick="R.conc={paso:1};render()">${svg('atras')} Cambiar de cuenta</button></div>
      ${puede ? `<div class="fila" style="gap:8px;flex-wrap:wrap"><input class="inp" type="file" accept=".csv,.txt,.xlsx" onchange="leerArchivoExtracto(this)" aria-label="Extracto" style="max-width:360px"><button class="btn btn-sec btn-sm" onclick="descargarExtractoEjemplo('${c.id}')">${svg('descargar')} Extracto de ejemplo</button></div>` : vacio('Tu perfil no carga extractos')}
      <p class="mini" style="margin-top:8px">CSV o Excel del banco. Se revisa que el archivo sea de ${esc(c.banco)} (por sus columnas) y de la cuenta ****${esc(c.numero)} (por el número que trae).</p>
      ${x ? (x.err ? `<div class="alerta al-fucsia" style="margin-top:12px">${svg('x')}<div><b>Rechazado: ${esc(x.archivo)}</b><p>${esc(x.err)}</p></div></div>`
        : `<div class="kpis k4" style="margin-top:12px">${kpi(0,'Consignaciones nuevas', cuenta(x.movs.length,'num'), money(sum(x.movs, m=>m.valor)), {ic:'recaudo', c:'var(--menta)'})}${kpi(1,'Ya cargadas antes', cuenta(x.duplicados,'num'), 'no se repiten', {ic:'check', c:'var(--azul)'})}
            ${kpi(2,'Débitos', cuenta(x.debitos,'num'), 'no son pagos: se ignoran', {ic:'info', c:'var(--azul)'})}${kpi(3,'Filas con error', cuenta(x.errores.length,'num'), x.errores[0] ? esc(x.errores[0].motivo) : 'ninguna', {ic:'alerta', c:'var(--fucsia)'})}</div>
          <div class="alerta al-menta">${svg('check')}<div><b>Extracto de ${esc(FORMATOS_EXTRACTO[x.formato].banco)} de la cuenta ****${esc(c.numero)}</b><p>${esc(x.archivo)}</p></div></div>
          <div class="fila" style="gap:8px"><button class="btn" onclick="cargarExtracto()" ${x.movs.length?'':'disabled'}>${svg('check')} Cargar y seguir</button><button class="btn btn-sec" onclick="R.conc.extracto=null;render()">Descartar</button></div>`) : ''}
      ${pend && !x ? `<div class="alerta al-azul" style="margin-top:12px">${svg('info')}<div style="flex:1"><b>Ya hay ${pend} movimientos de esta cuenta sin cruzar</b><p>Puedes cruzarlos sin cargar otro extracto.</p></div><button class="btn btn-sm" onclick="R.conc.paso=3;render()">Ir al cruce ${svg('flecha',13)}</button></div>` : ''}`;
  } else if(st.paso === 3){
    const movs = S.movimientos.filter(m=>m.cuenta===c.id && m.estado==='PENDIENTE');
    cuerpo = `<div class="fila-sp" style="margin-bottom:12px"><b style="font-size:16px">${svg('banco', 16)} ${esc(nombreCuenta(c))}</b><button class="btn btn-sec btn-sm" onclick="R.conc.paso=2;render()">${svg('atras')} Volver</button></div>
      <div class="kpis k3">${kpi(0,'Movimientos de la cuenta', cuenta(movs.length,'num'), money(sum(movs, m=>m.valor)), {ic:'banco'})}${kpi(1,'Comprobantes por confirmar', cuenta(sops.length,'num'), `${sops.filter(s=>s.cuenta===c.id).length} dicen esta cuenta`, {ic:'documento', c:'var(--azul)'})}
        ${kpi(2,'Regla del cruce', 'Valor exacto', 'fecha con ±3 días · dos posibles: a revisión', {ic:'diana', c:'var(--azul)'})}</div>
      ${puede ? `<button class="btn" onclick="ejecutarConciliacion()" ${movs.length?'':'disabled'}>${svg('conciliar')} Cruzar y aplicar</button>` : ''}`;
  } else {
    const r = st.resumen || {};
    cuerpo = `<div class="fila-sp" style="margin-bottom:12px"><b style="font-size:16px">${svg('check', 16)} ${esc(nombreCuenta(c))} conciliada</b><span class="mini">${r.ts ? fechaHora(r.ts) : ''}</span></div>
      <div class="kpis k4">${kpi(0,'Aplicados', cuenta(r.aplicados||0,'num'), `${money(r.valor||0)} · ya bajaron los saldos`, {ic:'check', c:'var(--menta)'})}${kpi(1,'A revisión', cuenta(r.revision||0,'num'), 'dos comprobantes posibles', {ic:'comite', c:'var(--azul)'})}
        ${kpi(2,'Sin comprobante', cuenta(r.sinDueno||0,'num'), 'quedan como plata sin dueño', {ic:'alerta', c:'var(--fucsia)'})}${kpi(3,'Comprobantes que quedan', `${num(r.comprobantesDespues||0)} <small>de ${num(r.comprobantesAntes||0)}</small>`, r.alertados ? `${r.alertados} asesor(es) alertado(s)` : 'sin alertas', {ic:'documento', c:'var(--azul)'})}</div>
      <div class="fila" style="gap:8px">${(S.soportes.filter(s=>s.estado==='PENDIENTE').length) ? `<button class="btn" onclick="R.conc={paso:1};render()">${svg('flecha')} Siguiente cuenta</button>` : `<span class="bdg bdg-menta">No quedan comprobantes por confirmar</span>`}
        ${r.revision ? `<button class="btn btn-sec" onclick="R.tab='revision';render()">${svg('comite')} Ver revisión</button>` : ''}</div>`;
  }
  return card('Conciliar por cuenta', 'Paso a paso: cuenta → extracto → cruce → resultado · lo que cruza se aplica solo', `${avance}<div class="conc-pasos">${pasos}</div>${cuerpo}`);
}
async function ejecutarConciliacion(){
  if(!['recaudo','direccion','admin'].includes(SES.rol)) return toast('err','Sin permiso');
  const c = cuentaDe(R.conc?.cuenta); if(!c) return;
  const r = conciliarCuenta(c.id, SES.id); R.conc.resumen = r; R.conc.paso = 4; render();
  toast('ok', `${nombreCuenta(c)} conciliada`, `${r.aplicados} aplicados · ${r.revision} a revisión · quedan ${r.comprobantesDespues} comprobantes`);
}
/** Pestaña En revisión: movimientos con dos o más comprobantes posibles. */
function vistaRevision(){
  const ms = S.movimientos.filter(m=>m.estado==='REVISION'), puede = ['recaudo','direccion','admin'].includes(SES.rol);
  if(!ms.length) return card('En revisión', '', vacio('No hay cruces en revisión', 'Aquí llegan los movimientos que coinciden con dos o más comprobantes.'));
  return ms.map((m, i)=>card(`${money(m.valor)} · ${esc(nombreCuenta(cuentaDe(m.cuenta)))}`, `${fecha(m.fecha)} · ${esc(m.desc || '')}${m.ref ? ` · ref. ${esc(m.ref)}` : ''} · escoge de quién es`,
    `${m.otraCuenta ? '<div class="mini" style="margin-bottom:6px">Ningún comprobante decía esta cuenta: el que coincide decía otra.</div>' : ''}${(m.candidatos||[]).map(id=>S.soportes.find(s=>s.id===id)).filter(s=>s && s.estado==='PENDIENTE').map(s=>`<div class="fila-sp" style="padding:8px 0;border-top:1px solid var(--linea)"><div><b>${esc(tit(s.ced)?.nombre || s.ced)}</b><div class="mini">${esc(s.ob)} · comprobante del ${fecha(s.fecha)} · cargó ${esc(usr(s.u).nombre)} · dijo ${esc(nombreCuenta(cuentaDe(s.cuenta)))}</div></div>${puede ? `<button class="btn btn-sm" onclick="resolverRevision('${m.id}','${s.id}')">${svg('check')} Es este</button>` : ''}</div>`).join('')}
     ${puede ? `<div class="fila" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sec btn-sm" onclick="resolverRevision('${m.id}', null)">Ninguno: plata sin dueño</button></div>` : ''}`)).join('');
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
      {k:'acc', t:'', noXl:1, html:f=>editable && !f.pasarela ? `<button class="btn btn-sec btn-xs" onclick="event.stopPropagation();cambiarCuentaActiva('${f.id}')">${f.activa === false ? 'Activar' : 'Desactivar'}</button>` : ''}],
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
