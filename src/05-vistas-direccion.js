/* ============================================================================
   05 · VISTAS DE DIRECCIÓN — tablero, cartera y auditoría de saldos, reparto,
   productividad, políticas de condonación, campañas SMS, usuarios y auditoría.
   Regla de tableros: toda cifra lleva su valor en pesos y todo "Ver datos" se descarga.
   ============================================================================ */

/** Modal con tabla tipo Excel (ordenar, filtrar, descargar). */
function verDatos(titulo, cols, filas, opts={}){
  const id = 'vd' + semilla(titulo).toString(36);
  modal(`<div class="modal-h"><div><h3>${esc(titulo)}</h3>${opts.sub?`<p>${opts.sub}</p>`:''}</div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b" style="padding:6px 0 10px">${tablaX(id, cols, filas, {titulo, alto:520, click:opts.click, totales:opts.totales})}</div>`, 'xl');
}
const COLS_OB = [
  {k:'id', t:'Obligación'}, {k:'ced', t:'Cédula'}, {k:'nombre', t:'Titular', txt:f=>f.nombre},
  {k:'banco', t:'Banco vendedor'}, {k:'producto', t:'Producto'}, {k:'franja', t:'Franja de mora'}, {k:'dias', t:'Días de mora', num:1, tipo:'num'},
  {k:'capital', t:'Capital comprado', num:1, tipo:'money'}, {k:'saldo', t:'Saldo capital', num:1, tipo:'money'},
  {k:'casaN', t:'Casa'}, {k:'asesorN', t:'Asesor'}, {k:'estado', t:'Estado'},
];
const filaOb = o => { const a = S.asig[o.id]; return {id:o.id, ced:o.ced, nombre:tit(o.ced).nombre, banco:o.banco, producto:o.producto, franja:franjaDe(o).nombre, dias:diasMora(o),
  capital:o.capital, saldo:o.saldo, casaN:a ? casa(a.casa).nombre : '—', asesorN:a ? usr(a.asesor).nombre : '—', estado: o.esp ? ESPECIALES[o.esp].nombre : estadoOb(o)}; };
const estadoOb = o => ({ACTIVA:'En gestión', ACUERDO:'Con acuerdo vigente', PAGADA:'Pagada', DEVUELTA:'Devuelta al banco'})[o.estado] || o.estado;
const verDatosObs = (titulo, obs) => verDatos(titulo, COLS_OB, obs.map(filaOb), {click:f=>`cerrarModal();verTitular('${jsq(f.ced)}')`, totales:['capital','saldo']});
const COLS_PAGO = [{k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'id', t:'Pago'}, {k:'nombre', t:'Titular'}, {k:'ced', t:'Cédula'}, {k:'ob', t:'Obligación'}, {k:'canal', t:'Canal'},
  {k:'tipo', t:'Tipo'}, {k:'casaN', t:'Casa'}, {k:'estado', t:'Estado'}, {k:'valor', t:'Valor', num:1, tipo:'money'}];
const filaPago = p => ({...p, nombre:tit(p.ced)?.nombre || '—', casaN:casa(p.casa).nombre, estado:estadoPago(p)});
const verDatosPagos = (titulo, ps) => verDatos(titulo, COLS_PAGO, ps.map(filaPago).sort((a,b)=>b.fecha.localeCompare(a.fecha)), {click:f=>`cerrarModal();verTitular('${jsq(f.ced)}')`, totales:['valor']});

/* ================================================================ TABLERO */
/* TABLERO CON LA CARTERA REAL (2026-12-12): cifras calculadas en el servidor sobre las tablas cb_* (toda la empresa para
   dirección, la casa para el coordinador). Reemplaza al tablero de la demo cuando la Plataforma tiene /api/cobranzas. */
const FRANJA_REAL = {1:'Hasta 360 días', 2:'361 a 720 días', 3:'721 a 1.080 días', 4:'1.081 a 1.800 días', 5:'Más de 1.800 días', 9:'Sin fecha de mora'};
const ESTADO_REAL = {ACTIVO:'Activo', ABONANDO:'Abonando', CANCELADO:'Cancelado', CANCELADO_CASA_EXTERNA:'Cancelado en otra casa', FALLECIDO:'Fallecido', INSOLVENCIA:'Insolvencia', RECOMPRA:'Recompra', VENDIDO:'Vendido'};
async function cargarTableroReal(){
  if(REAL.cargandoTab) return; REAL.cargandoTab = true;
  try{ const r = await srvPedir('/cobranzas/tablero?corte=' + iso(HOY)); REAL.tablero = r.ok ? await r.json() : {error: r.status}; }
  catch(e){ REAL.tablero = {error: e.message}; } finally{ REAL.cargandoTab = false; if(R.vista==='tablero') render(); }
}
function vistaTableroReal(){
  const T = REAL.tablero;
  head(SES.rol==='coordinador' ? 'Tablero de mi casa' : 'Tablero de dirección', T?.corte ? `Cartera real · asignación vigente ${fecha(T.periodo)} · corte al ${fecha(T.corte)}` : 'Cartera real');
  if(!T){ cargarTableroReal(); return `<div class="card"><div class="card-b">${svg('reloj')} Calculando las cifras de toda la cartera…</div></div>`; }
  if(T.error) return `<div class="alerta al-fucsia">${svg('alerta')}<div><b>No se pudo calcular el tablero</b><p>Error ${esc(T.error)}. Vuelva a abrir la página.</p></div></div>`;
  const t = T.totales, nf = v => num(v), barras = (lista, etq) => grafBarrasH(lista.map(x=>({l: etq(x.k), v: x.v, tip: `${esc(etq(x.k))}<br><b>${money(x.v)}</b><br>${nf(x.n)} obligaciones`})));
  const ultG = T.gestion[T.gestion.length-1] || {n:0, directos:0, obligaciones:0, mes:''};
  const kpis = `<div class="kpis k5">
    ${kpi(0, 'Obligaciones', nf(t.obligaciones), `${nf(t.titulares)} clientes`, {ic:'cartera', c:'var(--azul)'})}
    ${kpi(1, 'Capital inicial', money(t.capital_inicial), 'como llegó del banco', {ic:'moneda', c:'var(--marca)'})}
    ${kpi(2, 'Saldo capital total', money(t.capital_actual), 'todos los estados, según el ADA', {ic:'moneda', c:'var(--menta)'})}
    ${kpi(3, 'Recaudo acumulado', money(t.valor_pagado), 'valor pagado según el ADA', {ic:'recaudo', c:'var(--menta)'})}
    ${kpi(4, `Gestiones ${ultG.mes ? mesNombre(ultG.mes) : ''}`, nf(ultG.n), `${pct(ultG.n ? ultG.directos/ultG.n*100 : 0)} contacto directo${ultG.obligaciones != null ? ' · ' + nf(ultG.obligaciones) + ' obligaciones tocadas' : ''}`, {ic:'telefono', c:'var(--azul)'})}
  </div>`;
  const rec = T.recaudo.map(r=>({l: mesNombre(r.mes).slice(0,3) + ' ' + r.mes.slice(2,4), v: r.v, tip: `${mesNombre(r.mes)}<br><b>${money(r.v)}</b><br>${nf(r.n)} pagos`}));
  const ges = T.gestion.map(g=>({l: mesNombre(g.mes).slice(0,3), v: g.n, v2: g.directos, tip: `${mesNombre(g.mes)}<br><b>${nf(g.n)}</b> gestiones`, tip2: `${nf(g.directos)} contactos directos`}));
  return `${kpis}
  <div class="grid2">
    ${cardGraf('trEstado', 'Saldo capital por estado', 'Estado del ADA', barras(T.estados, k => ESTADO_REAL[k] || k || '—'), {ic:'cartera', datos:{cols:[{k:'e', t:'Estado'}, {k:'n', t:'Obligaciones', tipo:'num'}, {k:'v', t:'Saldo capital', tipo:'money'}], filas:T.estados.map(x=>({e:ESTADO_REAL[x.k]||x.k, n:x.n, v:x.v})), totales:['n','v']}})}
    ${cardGraf('trFranja', 'Saldo capital por franja de mora', 'Activo y abonando, días de mora al corte', barras(T.franjas, k => FRANJA_REAL[k] || k), {ic:'reloj', datos:{cols:[{k:'f', t:'Franja'}, {k:'n', t:'Obligaciones', tipo:'num'}, {k:'v', t:'Saldo capital', tipo:'money'}], filas:T.franjas.map(x=>({f:FRANJA_REAL[x.k]||x.k, n:x.n, v:x.v})), totales:['n','v']}})}
    ${cardGraf('trCasa', 'Saldo capital por casa cobro', 'Asignación vigente', barras(T.casas, k => k), {ic:'comite', datos:{cols:[{k:'c', t:'Casa cobro'}, {k:'n', t:'Obligaciones', tipo:'num'}, {k:'v', t:'Saldo capital', tipo:'money'}], filas:T.casas.map(x=>({c:x.k, n:x.n, v:x.v})), totales:['n','v']}})}
    ${SES.rol==='coordinador' ? '' : cardGraf('trDueno', 'Saldo capital por propietario', 'Dueño de la cartera', barras(T.duenos, k => k), {ic:'diana', datos:{cols:[{k:'d', t:'Propietario'}, {k:'n', t:'Obligaciones', tipo:'num'}, {k:'v', t:'Saldo capital', tipo:'money'}], filas:T.duenos.map(x=>({d:x.k, n:x.n, v:x.v})), totales:['n','v']}})}
    ${cardGraf('trCompra', 'Saldo capital por cartera (compra)', 'Activo, abonando e insolvencia, como el tablero actual del cliente', barras(T.compras||[], k => k), {ic:'cartera', datos:{cols:[{k:'c', t:'Cartera'}, {k:'cl', t:'Clientes', tipo:'num'}, {k:'n', t:'Obligaciones', tipo:'num'}, {k:'v', t:'Saldo capital', tipo:'money'}], filas:(T.compras||[]).map(x=>({c:x.k, cl:x.clientes, n:x.n, v:x.v})), totales:['cl','n','v']}})}
    ${cardGraf('trRec', 'Recaudo mensual', 'Pagos registrados en el ADA, últimos 12 meses', grafBarras(rec), {ic:'recaudo', datos:{cols:[{k:'m', t:'Mes'}, {k:'n', t:'Cantidad de pagos', tipo:'num'}, {k:'v', t:'Recaudo', tipo:'money'}], filas:T.recaudo.map(r=>({m:mesNombre(r.mes), n:r.n, v:r.v})), totales:['n','v']}})}
    ${cardGraf('trGes', 'Gestión mensual', 'Gestiones de las casas y contactos directos', grafBarras(ges, {fmt: v => num(Math.round(v))}), {ic:'telefono', datos:{cols:[{k:'m', t:'Mes'}, {k:'n', t:'Gestiones', tipo:'num'}, {k:'d', t:'Contacto directo', tipo:'num'}, {k:'o', t:'Obligaciones tocadas', tipo:'num'}], filas:T.gestion.map(g=>({m:mesNombre(g.mes), n:g.n, d:g.directos, o:g.obligaciones ?? ''})), totales:['n','d']}})}
  </div>
  <p class="mini" style="margin-top:10px">Cifras de la base real (ADA y consolidados de gestión cargados). El recaudo del mes en curso aparece cuando se cargue el ADA o el extracto de ese mes.</p>`;
}
VISTAS.tablero = function(){
  if(GC_API && REAL.activo && ['direccion','admin','coordinador'].includes(SES.rol)) return vistaTableroReal();
  const coord = SES.rol==='coordinador', cId = coord ? SES.casa : null, fP = p => !cId || p.casa===cId, fO = alcance();
  const per = PER_ACTUAL, rec = recaudoPeriodo(per, fP), meta = metaDe(per, cId), pr = proyeccionCierre(fP);
  const ult = new Date(HOY.getFullYear(), HOY.getMonth()+1, 0).getDate();
  const obs = S.obligaciones.filter(o=>fO(o) && o.estado!=='DEVUELTA'), vivas = obs.filter(enMarcador);
  const acs = S.acuerdos.filter(a=>a.estado==='VIGENTE' && (!cId || a.casa===cId));
  const sinId = S.movimientos.filter(m=>m.estado==='SIN_IDENTIFICAR');   // auditoría 13/12 (2.2): igual que Conciliación
  const excs = S.excepciones.filter(e=>e.estado==='EN_ESTUDIO' && (!cId || e.casa===cId));
  const prev = periodosAnteriores(3), prevM = periodosAnteriores(1)[0];
  const recPrevMismoDia = sum(pagosPeriodo(prevM, p=>fP(p) && +p.fecha.slice(8) <= HOY.getDate()), p=>p.valor);
  head(coord ? `Tablero · ${esc(casa(cId).nombre)}` : 'Tablero de dirección', `${mesNombre(per)} · corte al ${fecha(HOY)} · día ${HOY.getDate()} de ${ult}`,
    `<button class="btn btn-sec btn-sm" onclick="verDatosPagos('Recaudo de ${mesNombre(per)}', pagosPeriodo('${jsq(per)}', ${cId?`p=>p.casa==='${jsq(cId)}'`:'()=>true'}))">${svg('descargar')} Recaudo del mes</button>`);

  /* series del acumulado diario */
  const actual = acumuladoDiario(per, fP, HOY.getDate());
  const prom = Array.from({length:ult}, (_,i)=>Math.round(sum(prev.map(pp=>{ const a = acumuladoDiario(pp, fP); return a[Math.min(i, a.length-1)] || 0; }))/prev.length));
  const metaLin = Array.from({length:ult}, (_,i)=>Math.round(meta*(i+1)/ult));
  const ritmoTxt = pr.ritmo >= 1 ? `${pct((pr.ritmo-1)*100)} por encima` : `${pct((1-pr.ritmo)*100)} por debajo`;
  const alertaProy = pr.proyeccion < meta;

  /* recaudo por casa o por asesor */
  const porGrupo = cId
    ? S.usuarios.filter(u=>u.rol==='asesor' && u.casa===cId).map(u=>({l:u.nombre, v:recaudoPeriodo(per, p=>p.asesor===u.id), id:u.id}))
    : S.casas.map(c=>({l:c.nombre, v:recaudoPeriodo(per, p=>p.casa===c.id), meta:metaDe(per, c.id), id:c.id}));
  porGrupo.sort((a,b)=>b.v-a.v);
  const mensual = [...periodosAnteriores(6), per].map(pp=>({l:mesCorto(pp), v:recaudoPeriodo(pp, fP), v2:metaDe(pp, cId),
    tip:`${mesNombre(pp)}<br>Recaudo <b>${money(recaudoPeriodo(pp, fP))}</b>`, tip2:`${mesNombre(pp)}<br>Meta <b>${money(metaDe(pp, cId))}</b>`}));

  /* embudo de gestión del mes */
  const gsMes = S.gestiones.filter(g=>iso(g.ts).startsWith(per) && fO(ob(g.ob)));
  const obGest = new Set(gsMes.map(g=>g.ob)), obDir = new Set(gsMes.filter(esContactoDirecto).map(g=>g.ob));
  const obAc = new Set(S.acuerdos.filter(a=>iso(a.ts).startsWith(per) || a.estado==='VIGENTE').filter(a=>!cId||a.casa===cId).map(a=>a.ob));
  const obPag = new Set(pagosPeriodo(per, fP).map(p=>p.ob));
  const emb = [['Asignadas', vivas.length, sum(vivas,o=>o.saldo)], ['Gestionadas', obGest.size, sum([...obGest],id=>ob(id).saldo)],
    ['Contacto directo', obDir.size, sum([...obDir],id=>ob(id).saldo)], ['Con acuerdo', obAc.size, sum([...obAc],id=>ob(id).saldo)], ['Con pago', obPag.size, recaudoPeriodo(per, fP)]];

  /* franjas e identificación */
  const porFranja = FRANJAS.map(f=>({l:f.nombre, v:sum(vivas.filter(o=>franjaDe(o).id===f.id), o=>o.saldo), c:COL_FRANJA[f.id], n:vivas.filter(o=>franjaDe(o).id===f.id).length}));
  const pm = pagosPeriodo(per, fP), idPas = sum(pm.filter(p=>p.origen==='PASARELA'),p=>p.valor), idSop = sum(pm.filter(p=>p.origen!=='PASARELA'),p=>p.valor), vSin = cId ? 0 : sum(sinId, m=>m.valor);

  const nSinA = cId ? 0 : sinAsignar().length;
  return `${avisoComprobantes()}${nSinA ? `<div class="alerta al-fucsia">${svg('alerta')}<div style="flex:1"><b>${num(nSinA)} obligaciones sin asignar</b><p>Entraron por el cargue de cartera nueva y nadie las gestiona todavía (${money(sum(sinAsignar(), o=>o.saldo))}).</p></div><button class="btn btn-sm" onclick="ir('reparto')">${svg('reparto')} Asignar</button></div>` : ''}
  <div class="kpis k6">
    ${kpi(0,'Recaudo del mes', cuenta(rec), `${varPct(recPrevMismoDia ? (rec/recPrevMismoDia-1)*100 : 0)} vs ${MESES[+prevM.slice(5)-1]} al mismo día`, {ic:'recaudo', w:clamp(rec/meta*100,0,100), click:`verDatosPagos('Recaudo de ${mesNombre(per)}', pagosPeriodo('${jsq(per)}', ${cId?`p=>p.casa==='${jsq(cId)}'`:'()=>true'}))`})}
    ${kpi(1,'Proyección de cierre', cuenta(pr.proyeccion), `${pct(meta ? pr.proyeccion/meta*100 : 0)} de la meta de ${money(meta)}`, {ic:'diana', c: alertaProy ? 'var(--fucsia)' : 'var(--menta)', w:clamp(pr.proyeccion/meta*100,0,100)})}
    ${kpi(2,'Cartera en gestión', cuenta(sum(vivas,o=>o.saldo)), `${num(vivas.length)} obligaciones · ${num(unico(vivas.map(o=>o.ced)).length)} titulares`, {ic:'cartera', c:'var(--azul)', click:`verDatosObs('Cartera en gestión', S.obligaciones.filter(o=>enMarcador(o) && alcance()(o)))`})}
    ${kpi(3,'Acuerdos vigentes', cuenta(sum(acs,porRecaudarAcuerdo)), `${num(acs.length)} acuerdos por recaudar · cumplimiento ${cumplimientoAcuerdos(acs)===null ? 'sin dato' : pct(cumplimientoAcuerdos(acs))}`, {ic:'acuerdo', click:`ir('acuerdos')`})}
    ${cId ? kpi(4,'Pagos por confirmar', cuenta(sum(S.soportes.filter(s=>s.estado==='PENDIENTE' && s.casa===cId),s=>s.valor)), `${S.soportes.filter(s=>s.estado==='PENDIENTE' && s.casa===cId).length} soportes cargados por la casa`, {ic:'documento', c:'var(--azul)'})
      : kpi(4,'Plata sin dueño', cuenta(vSin), `${sinId.length} movimientos en bancos sin saber de quién son`, {ic:'alerta', c:'var(--fucsia)', click:`ir('conciliacion')`})}
    ${kpi(5,'Excepciones en comité', cuenta(excs.length,'num'), `${money(sum(excs,e=>e.propuesta.valor))} en propuestas`, {ic:'comite', c:'var(--azul)', click:`ir('comite')`})}
  </div>

  <div class="g-21">
    ${card('Recaudo acumulado del mes', `Día a día frente al promedio de ${prev.map(p=>MESES[+p.slice(5)-1]).join(', ')} y la meta`, `
      ${grafLineas([
        {nombre:'Meta', c:COL.blanco, pts:metaLin, punteada:true},
        {nombre:'Promedio 3 meses', c:COL.azul, pts:prom},
        {nombre:mesNombre(per), c:COL.menta, pts:actual, area:true, vivo:true}], Array.from({length:ult},(_,i)=>String(i+1)), {alto:260})}
      <div class="leyenda"><span><i class="l" style="background:${COL.menta}"></i>${mesNombre(per)}</span><span><i class="l" style="background:${COL.azul}"></i>Promedio 3 meses</span><span style="color:${COL.blanco}"><i class="d"></i>Meta lineal</span></div>`,
      {acc:`<button class="btn btn-sec btn-xs" onclick="verDatosAcumulado()">${svg('ojo')} Ver datos</button>`})}
    ${card('¿Cómo vamos a cerrar?', 'Proyección por ritmo frente a los 3 meses anteriores', `
      ${grafMedidor(rec, meta, {proy:pr.proyeccion, etq:'de la meta recaudado'})}
      <div class="dl" style="margin-top:14px">
        <div class="dt"><div class="dt-l">Meta del mes</div><div class="dt-v">${money(meta)}</div></div>
        <div class="dt"><div class="dt-l">Proyección</div><div class="dt-v ${alertaProy?'neg':'pos'}">${money(pr.proyeccion)}</div><div class="dt-s">${alertaProy ? 'faltarían '+money(meta-pr.proyeccion) : 'superaría la meta'}</div></div>
      </div>
      <div class="alerta ${alertaProy?'al-fucsia':'al-menta'}" style="margin:14px 0 0">${svg(alertaProy?'alerta':'check')}<div><b>El ritmo va ${ritmoTxt} del promedio</b>
        <p>Al día ${pr.dia} llevamos ${money(pr.accHoy)}; el promedio a esta altura era ${money(pr.promAcc)}.</p></div></div>`)}
  </div>
  <div class="sep"></div>

  <div class="grid2">
    ${card(cId ? 'Recaudo por asesor' : 'Recaudo por casa de cobranza', cId ? 'Mes en curso' : 'Mes en curso · % de su meta', grafBarrasH(porGrupo.map((g,i)=>({l:g.l, v:g.v, c: i===0 ? COL.menta : COL.azul,
      extra: g.meta ? `${pct(g.v/g.meta*100)} de ${money(g.meta)}` : '', onclick:`verDatosPagos('Recaudo · ${jsq(g.l)}', pagosPeriodo('${jsq(per)}', p=>p.${cId?'asesor':'casa'}==='${jsq(g.id)}'))`}))),
      {acc:`<button class="btn btn-sec btn-xs" onclick="ir('productividad')">${svg('productividad')} Productividad</button>`})}
    ${card('Recaudo mensual frente a la meta', 'Seis meses cerrados y el mes en curso', `${grafBarras(mensual, {alto:250})}
      <div class="leyenda"><span><i style="background:${COL.menta}"></i>Recaudo</span><span><i style="background:${COL.azul}"></i>Meta</span></div>`)}
  </div>
  <div class="sep"></div>

  <div class="grid3">
    ${card('Embudo de gestión del mes', 'Cuántas obligaciones avanzan en cada paso', `<div class="embudo">${emb.map(([l,n,v],i)=>`<div class="emb-f" style="grid-template-columns:110px 1fr 104px" ${tipAttr(`${l}<br><b>${num(n)}</b> obligaciones · ${money(v)}`)}><div class="lbl">${l}</div>
      <div class="emb-bar"><i style="--i:${i};--w:${Math.max(4, n/Math.max(emb[0][1],1)*100)}%;--c:${[COL.blanco,COL.azul,COL.azul,COL.menta,COL.menta][i]}"></i><span>${num(n)}</span></div><div class="val">${pct(n/Math.max(emb[0][1],1)*100)}</div></div>`).join('')}</div>`)}
    ${card('Cartera por franja de mora', 'Saldo de capital en gestión', `${grafDona(porFranja, `<div style="font-size:10px;color:var(--suave)">Saldo</div><div style="font-size:12.5px;font-weight:700">${money(sum(porFranja,x=>x.v))}</div>`)}
      <div class="leyenda" style="justify-content:center">${porFranja.map(f=>`<span><i style="background:${f.c}"></i>${f.l}</span>`).join('')}</div>`,
      {acc:`<button class="btn btn-sec btn-xs" onclick="verDatosObs('Cartera en gestión por franja', S.obligaciones.filter(o=>enMarcador(o) && alcance()(o)))">${svg('ojo')} Ver datos</button>`})}
    ${card('Identificación del recaudo', cId ? 'Cómo llegó la plata de la casa' : 'Lo que llegó solo vs lo que hay que buscar', `${grafDona([{l:'Pasarela con referencia', v:idPas, c:COL.menta},{l:'Soporte o identificación manual', v:idSop, c:COL.azul},{l:'Plata sin dueño', v:vSin, c:COL.fucsia}],
      `<div style="font-size:10px;color:var(--suave)">Con dueño</div><div style="font-size:15px;font-weight:700">${pct((idPas+idSop)/Math.max(idPas+idSop+vSin,1)*100)}</div>`)}
      <div class="leyenda" style="justify-content:center"><span><i style="background:${COL.menta}"></i>Pasarela</span><span><i style="background:${COL.azul}"></i>Soporte</span><span><i style="background:${COL.fucsia}"></i>Plata sin dueño</span></div>`)}
  </div>
  <div class="sep"></div>
  ${card('Lectura automática', 'Hallazgos del día ordenados por impacto', lecturaAutomatica(cId))}`;
};
function verDatosAcumulado(){
  const coord = SES.rol==='coordinador', cId = coord ? SES.casa : null, fP = p => !cId || p.casa===cId, per = PER_ACTUAL;
  const prev = periodosAnteriores(3), ult = new Date(HOY.getFullYear(), HOY.getMonth()+1, 0).getDate(), act = acumuladoDiario(per, fP, HOY.getDate()), ps = prev.map(pp=>acumuladoDiario(pp, fP)), meta = metaDe(per, cId);
  verDatos('Recaudo acumulado día a día', [{k:'dia', t:'Día', num:1, tipo:'num'}, {k:'act', t:mesNombre(per), num:1, tipo:'money'}, ...prev.map((pp,k)=>({k:'p'+k, t:mesNombre(pp), num:1, tipo:'money'})), {k:'meta', t:'Meta lineal', num:1, tipo:'money'}],
    Array.from({length:ult}, (_,i)=>({dia:i+1, act:act[i] ?? '', ...Object.fromEntries(ps.map((a,k)=>['p'+k, a[i] ?? a[a.length-1]])), meta:Math.round(meta*(i+1)/ult)})));
}
/** Hallazgos automáticos (texto + acción). */
function lecturaAutomatica(cId){
  const out = [], hoy = iso(HOY), en3 = sumarHabiles(hoy, 3), per = PER_ACTUAL;
  const acs = S.acuerdos.filter(a=>a.estado==='VIGENTE' && (!cId || a.casa===cId));
  const cuotasProx = acs.flatMap(a=>a.cuotas.filter(c=>c.pagado<c.valor && c.fecha>=hoy && c.fecha<=en3).map(c=>({a,c})));
  if(cuotasProx.length) out.push({ic:'calendario', c:'var(--azul)', t:`${cuotasProx.length} cuotas de acuerdos vencen en los próximos 3 días hábiles`, p:`Suman ${money(sum(cuotasProx,x=>x.c.valor))}. Un recordatorio hoy evita el incumplimiento.`, v:sum(cuotasProx,x=>x.c.valor), acc:`ir('acuerdos')`});
  const vencidas = acs.flatMap(a=>a.cuotas.filter(c=>c.pagado<c.valor && c.fecha<hoy).map(c=>({a,c})));
  if(vencidas.length) out.push({ic:'alerta', c:'var(--fucsia)', t:`${vencidas.length} cuotas vencidas sin pago`, p:`${money(sum(vencidas,x=>x.c.valor - x.c.pagado))} comprometidos que no han entrado. Prioridad de la bandeja de los asesores.`, v:sum(vencidas,x=>x.c.valor), acc:`ir('acuerdos')`});
  if(!cId){
    const rezagadas = S.casas.filter(c=>metaDe(per, c.id) > 0).map(c=>{ const r = recaudoPeriodo(per, p=>p.casa===c.id), m = metaDe(per, c.id); return {c, r, m, esperado:m*HOY.getDate()/31}; }).filter(x=>x.r < x.esperado*.7).sort((a,b)=>a.r/a.m-b.r/b.m);
    if(rezagadas.length) out.push({ic:'casa', c:'var(--fucsia)', t: rezagadas.length===1 ? `${rezagadas[0].c.nombre} va al ${pct(rezagadas[0].r/rezagadas[0].m*100)} de su meta` : `${rezagadas.length} casas van por debajo del ritmo de su meta`,
      p:`${rezagadas.map(x=>`${x.c.nombre} ${pct(x.r/x.m*100)}`).join(' · ')}. A mitad de mes deberían ir cerca del ${pct(HOY.getDate()/31*100,0)}.`, v:sum(rezagadas,x=>x.esperado-x.r), acc:`ir('reparto')`});
    const sin = S.movimientos.filter(m=>m.estado==='SIN_IDENTIFICAR' && m.fecha < sumarHabiles(hoy,-0));
    if(sin.length) out.push({ic:'recaudo', c:'var(--fucsia)', t:`${sin.length} consignaciones llevan días como plata sin dueño`, p:`${money(sum(sin,m=>m.valor))} en bancos que no han afectado ningún saldo. No se puede cerrar el mes con esto pendiente.`, v:sum(sin,m=>m.valor), acc:`ir('conciliacion','','sin')`});
    const dif = diferenciasSaldo();
    if(dif.length) out.push({ic:'balanza', c:'var(--fucsia)', t:`Auditoría de saldos: ${dif.length} obligaciones no cuadran con la base maestra`, p:`Diferencia neta ${money(sum(dif,x=>x.dif))}. ${dif.filter(x=>x.ada===0).length} quedaron en cero sin un pago que lo respalde.`, v:sum(dif,x=>Math.abs(x.dif)), acc:`ir('cartera','','auditoria')`});
  }
  const camp = S.campanas.find(c=>c.desde<=hoy && c.hasta>=hoy);
  if(camp){ const ids = new Set(camp.items.map(i=>i.ob)), pag = S.pagos.filter(p=>ids.has(p.ob) && p.fecha>=camp.desde);
    out.push({ic:'sms', c:'var(--menta)', t:`Campaña SMS vigente hasta el ${fechaCorta(camp.hasta)}: ${unico(pag.map(p=>p.ob)).length} de ${camp.items.length} ya pagaron`, p:`${money(sum(pag,p=>p.valor))} recaudados con la promoción. Quedan ${money(sum(camp.items.filter(i=>!pag.some(p=>p.ob===i.ob)),i=>i.valor))} por convertir.`, v:1, acc:`ir('campanas')`}); }
  const exc = S.excepciones.filter(e=>e.estado==='EN_ESTUDIO' && (!cId || e.casa===cId));
  if(exc.length) out.push({ic:'comite', c:'var(--azul)', t:`${exc.length} excepciones esperan decisión`, p:`La más antigua entró el ${fechaHora(Math.min(...exc.map(e=>e.ts)))}. Cada día sin respuesta enfría la negociación.`, v:sum(exc,e=>e.propuesta.valor), acc:`ir('comite')`});
  if(!out.length) return vacio('Sin hallazgos', 'Todo está al día.');
  return out.sort((a,b)=>b.v-a.v).slice(0,7).map((x,i)=>`<div class="item click" style="--i:${i};--c:${x.c}" onclick="${x.acc}"><div class="item-ic">${svg(x.ic)}</div><div class="item-b"><b style="white-space:normal">${esc(x.t)}</b><p>${esc(x.p)}</p></div><div class="item-v">${svg('flecha',16)}</div></div>`).join('');
}

/* ================================================================ CARTERA Y PORTAFOLIOS */
VISTAS.cartera = function(){
  const tab = !veCompra() && (!R.tab || R.tab==='portafolios') ? 'auditoria' : (R.tab || 'portafolios');   // el precio de compra es reservado
  const obs = S.obligaciones.filter(o=>o.estado!=='DEVUELTA'), vivas = obs.filter(enMarcador);
  const recaudoPort = p => p.recaudoAntes + sum(S.pagos.filter(x=>ob(x.ob)?.port===p.id && x.estado!=='EN_TRANSITO' && x.estado!=='RECHAZADO'), x=>x.valor);   // auditoría 13/12 (2.6)
  const capTot = sum(S.portafolios,p=>p.capital), precioTot = sum(S.portafolios,p=>p.precio), recTot = sum(S.portafolios, recaudoPort);
  const dif = diferenciasSaldo();
  head('Cartera y portafolios', 'Lo que se compró, lo que se ha recuperado y si los saldos cuadran',
    `<button class="btn btn-sec btn-sm" onclick="verDatosObs('Base completa de obligaciones', S.obligaciones)">${svg('descargar')} Base completa</button>`);
  const tabs = `<div class="tabs">${[...(veCompra() ? [['portafolios','Portafolios']] : []),['composicion','Composición'],['auditoria',`Auditoría de saldos<span class="cnt">${dif.length}</span>`], ...(puedeBaseMaestra() ? [['base','Base maestra']] : [])].map(([k,t])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${jsq(k)}';render()">${t}</button>`).join('')}</div>`;
  const kpis = `<div class="kpis k5">
    ${kpi(0,'Capital comprado', cuenta(capTot), `${S.portafolios.length} portafolios · ${num(S.obligaciones.length)} obligaciones`, {ic:'banco', c:'var(--azul)'})}
    ${veCompra() ? kpi(1,'Precio pagado', cuenta(precioTot), `${pct(precioTot/capTot*100)} del capital`, {ic:'cartera', c:'var(--azul)'}) : ''}
    ${kpi(2,'Recaudo acumulado', cuenta(recTot), `${pct(recTot/capTot*100)} del capital comprado`, {ic:'recaudo'})}
    ${veCompra() ? kpi(3,'Retorno sobre el precio', `<span data-cuenta="${recTot/precioTot*100}" data-fmt="pct">${pct(recTot/precioTot*100)}</span>`, `por cada $ 100 pagados han vuelto $ ${num(recTot/precioTot*100)}`, {ic:'productividad', w:clamp(recTot/precioTot*100,0,100)}) : ''}
    ${kpi(4,'Saldo de capital', cuenta(sum(obs,o=>o.saldo)), `${num(vivas.length)} obligaciones en gestión`, {ic:'diana', c:'var(--fucsia)'})}
  </div>`;
  let cuerpo = '';
  if(tab==='portafolios'){
    cuerpo = `<div class="grid2">${S.portafolios.map((p,i)=>{ const os = obs.filter(o=>o.port===p.id), rc = recaudoPort(p), saldo = sum(os,o=>o.saldo);
      return `<div class="card" style="margin:0"><div class="card-h"><div><span class="ante">Portafolio ${p.id} · comprado el ${fecha(p.compra)}</span><h2 style="margin-top:4px">${esc(p.banco)}</h2></div><span class="bdg bdg-azul">${num(os.length)} obligaciones</span></div>
        <div class="card-b"><div class="dl">
          <div class="dt"><div class="dt-l">Capital comprado</div><div class="dt-v">${money(p.capital)}</div></div>
          <div class="dt"><div class="dt-l">Precio pagado</div><div class="dt-v">${money(p.precio)}</div><div class="dt-s">${pct(p.precioPct)} del capital</div></div>
          <div class="dt"><div class="dt-l">Recaudo acumulado</div><div class="dt-v pos">${cuenta(rc)}</div><div class="dt-s">${pct(rc/p.precio*100)} del precio</div></div>
          <div class="dt"><div class="dt-l">Saldo de capital</div><div class="dt-v">${money(saldo)}</div><div class="dt-s">${num(os.filter(enMarcador).length)} en gestión</div></div></div>
          <div style="margin-top:16px"><div class="fila-sp mini" style="margin-bottom:6px"><span>Recuperación del precio pagado</span><b class="dato" style="color:var(--txt)">${pct(rc/p.precio*100)}</b></div>${barra(rc/p.precio*100, rc>=p.precio?'var(--menta)':'var(--azul)', .3+i*.15)}</div>
          <div class="fila" style="margin-top:14px"><button class="btn btn-sec btn-xs" onclick="verDatosObs('Obligaciones · ${jsq(p.banco)}', S.obligaciones.filter(o=>o.port==='${jsq(p.id)}'))">${svg('ojo')} Ver obligaciones</button>
          <button class="btn btn-sec btn-xs" onclick="verDatosPagos('Recaudo · ${jsq(p.banco)}', S.pagos.filter(x=>ob(x.ob)?.port==='${jsq(p.id)}'))">${svg('recaudo')} Ver recaudo</button></div>
        </div></div>`; }).join('')}</div>`;
  }else if(tab==='composicion'){
    const tipos = ['Monoproducto','Multiproducto','Multibanco'].map(t=>{ const ceds = unico(vivas.map(o=>o.ced)).filter(c=>tipoCartera(c)===t); return {l:t, n:ceds.length, v:sum(ceds, saldoTitular)}; });
    const esp = Object.entries(ESPECIALES).map(([k,e])=>({k, l:e.nombre, n:obs.filter(o=>o.esp===k).length, v:sum(obs.filter(o=>o.esp===k),o=>o.saldo)}));
    const prods = Object.entries(agrupar(vivas, o=>o.producto)).map(([l,a])=>({l, v:sum(a,o=>o.saldo), n:a.length})).sort((a,b)=>b.v-a.v);
    const maxCelda = Math.max(...S.portafolios.flatMap(p=>FRANJAS.map(f=>sum(vivas.filter(o=>o.port===p.id && franjaDe(o).id===f.id),o=>o.saldo))));
    cuerpo = `${card('Saldo en gestión por portafolio y franja de mora', 'Intensidad = concentración del saldo', `<div class="tbl-wrap"><table class="t"><thead><tr><th>Portafolio</th>${FRANJAS.map(f=>`<th class="num">${f.nombre}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
      ${S.portafolios.map((p,i)=>{ const fila = FRANJAS.map(f=>{ const os = vivas.filter(o=>o.port===p.id && franjaDe(o).id===f.id); return {v:sum(os,o=>o.saldo), n:os.length, f}; });
        return `<tr class="anim" style="--i:${i}"><td><b>${esc(p.banco)}</b><div class="mini">${p.id}</div></td>${fila.map(c=>`<td class="num" style="background:rgba(163,17,88,${(c.v/maxCelda*.32).toFixed(3)});cursor:pointer" onclick="verDatosObs('${jsq(p.banco)} · ${c.f.nombre}', S.obligaciones.filter(o=>enMarcador(o) && o.port==='${jsq(p.id)}' && franjaDe(o).id==='${jsq(c.f.id)}'))" ${tipAttr(`${num(c.n)} obligaciones`)}>${money(c.v)}</td>`).join('')}<td class="num"><b>${money(sum(fila,c=>c.v))}</b></td></tr>`; }).join('')}
      </tbody><tfoot><tr><td>TOTAL</td>${FRANJAS.map(f=>`<td class="num">${money(sum(vivas.filter(o=>franjaDe(o).id===f.id),o=>o.saldo))}</td>`).join('')}<td class="num">${money(sum(vivas,o=>o.saldo))}</td></tr></tfoot></table></div>`, {flush:true})}
      <div class="grid3">
        ${card('Tipo de cartera del titular', 'Mono, multiproducto y multibanco', grafBarrasH(tipos.map((t,i)=>({l:t.l, v:t.v, c:SERIES[i], extra:`${num(t.n)} titulares`}))))}
        ${card('Saldo por producto', 'Obligaciones en gestión', grafBarrasH(prods.slice(0,3).map((p,i)=>({l:p.l, v:p.v, c:SERIES[i], extra:`${num(p.n)} obligaciones`})).concat(prods.length>3?[{l:'Otros productos', v:sum(prods.slice(3),p=>p.v), c:COL.gris, extra:`${num(sum(prods.slice(3),p=>p.n))} obligaciones`}]:[])))}
        ${card('Fuera del marcador', 'Estados especiales: no se llaman', esp.map((e,i)=>`<div class="item click" style="--i:${i};--c:var(--azul)" onclick="verDatosObs('${jsq(e.l)}', S.obligaciones.filter(o=>o.esp==='${jsq(e.k)}'))"><div class="item-ic">${svg('candado')}</div><div class="item-b"><b>${e.l}</b><p>${num(e.n)} obligaciones</p></div><div class="item-v"><b>${money(e.v)}</b></div></div>`).join(''))}
      </div>`;
  }else if(tab==='base' && puedeBaseMaestra()){
    cuerpo = vistaBaseMaestra();                                       // descarga en el formato del cliente y cargue de novedades (09)
  }else{
    const ceros = dif.filter(x=>x.ada===0);
    cuerpo = `<div class="alerta al-azul">${svg('info')}<div><b>Conciliación inicial: el saldo se reconstruye desde la compra</b>
      <p>Capital comprado al banco − todos los pagos identificados por titular ("pagos verticales") − condonaciones = saldo esperado. Se compara con el saldo de la base maestra. Si no cuadra, hay que explicarlo antes de cobrar o de mostrar un tablero.</p></div></div>
      <div class="kpis k3">
        ${kpi(0,'Obligaciones que no cuadran', cuenta(dif.length,'num'), `de ${num(S.obligaciones.length)} revisadas`, {ic:'balanza', c:'var(--fucsia)'})}
        ${kpi(1,'Diferencia absoluta', cuenta(sum(dif,x=>Math.abs(x.dif))), `neta ${money(sum(dif,x=>x.dif))}`, {ic:'alerta', c:'var(--fucsia)'})}
        ${kpi(2,'Saldos en cero sin recaudo', cuenta(ceros.length,'num'), `${money(sum(ceros,x=>x.esperado))} de capital que desapareció sin pago`, {ic:'candado', c:'var(--fucsia)'})}
      </div>
      ${card('Diferencias encontradas', 'Clic en una fila para abrir el titular', tablaX('auditSaldos', [
        {k:'tipo', t:'Hallazgo'}, {k:'id', t:'Obligación'}, {k:'nombre', t:'Titular'}, {k:'banco', t:'Banco'},
        {k:'capital', t:'Capital comprado', num:1, tipo:'money'}, {k:'pagos', t:'Pagos identificados', num:1, tipo:'money'}, {k:'condonado', t:'Condonado', num:1, tipo:'money'},
        {k:'esperado', t:'Saldo esperado', num:1, tipo:'money'}, {k:'ada', t:'Saldo base maestra', num:1, tipo:'money'},
        {k:'dif', t:'Diferencia', num:1, tipo:'money', html:f=>`<b class="${f.dif<0?'neg':'azul'}">${money(f.dif)}</b>`}],
        dif.map(x=>({tipo:x.o.difTipo || 'Diferencia sin clasificar', id:x.o.id, ced:x.o.ced, nombre:tit(x.o.ced).nombre, banco:x.o.banco, capital:x.o.capital,
          pagos:x.o.pagadoAntes + sum((IX.pagDe[x.o.id]||[]).filter(p=>p.estado==='APLICADO'),p=>desglosePago(p).sol), condonado:x.o.condonado, esperado:x.esperado, ada:x.ada, dif:x.dif})).sort((a,b)=>Math.abs(b.dif)-Math.abs(a.dif)),
        {click:f=>`verTitular('${jsq(f.ced)}')`, totales:['esperado','ada','dif'], alto:460}), {flush:true})}`;
  }
  return kpis + tabs + cuerpo;
};

/* ================================================================ REPARTO Y ASIGNACIÓN */
VISTAS.reparto = function(){
  const coord = SES.rol==='coordinador', per = PER_ACTUAL;
  const vivas = S.obligaciones.filter(o=>enMarcador(o) || o.estado==='ACUERDO' || (o.esp && o.estado!=='DEVUELTA' && o.estado!=='PAGADA'));
  if(coord){
    const ases = asesoresDe(SES.casa);
    head('Asignación de asesores', `${esc(casa(SES.casa).nombre)} · cartera recibida en el reparto de ${mesNombre(per)}`);
    const filas = ases.map(u=>{ const os = vivas.filter(o=>S.asig[o.id]?.asesor===u.id); return {u, n:os.length, v:sum(os,o=>o.saldo), rec:recaudoPeriodo(per,p=>p.asesor===u.id), pr:productividad(u.id)}; });
    return `<div class="kpis k3">${kpi(0,'Obligaciones de la casa', cuenta(sum(filas,f=>f.n),'num'), `${ases.length} asesores`, {ic:'cartera'})}${kpi(1,'Saldo asignado', cuenta(sum(filas,f=>f.v)), 'capital por recuperar', {ic:'diana', c:'var(--azul)'})}${kpi(2,'Recaudo del mes', cuenta(sum(filas,f=>f.rec)), `${pct(sum(filas,f=>f.rec)/metaDe(per,SES.casa)*100)} de la meta de la casa`, {ic:'recaudo'})}</div>
      ${card('Carga por asesor', 'Equilibrio de la cartera dentro de la casa', grafBarrasH(filas.map((f,i)=>({l:f.u.nombre, v:f.v, c:SERIES[i%3], extra:`${num(f.n)} obligaciones · recaudo ${money(f.rec)}`}))), {acc:`<button class="btn btn-sec btn-sm" onclick="modalCargueAsignacion()">${svg('subir')} Cargue de asignación</button><button class="btn btn-sm" onclick="modalRepartoCasa()">${svg('rayo')} Repartir entre mis asesores</button><button class="btn btn-sec btn-sm" onclick="modalReasignar()">${svg('reparto')} Reasignación masiva</button>`})}`;
  }
  head('Reparto del mes', `Asignación de apertura de ${mesNombre(per)} a casas y asesores`,
    `<button class="btn btn-sec btn-sm" onclick="modalCargueAsignacion()">${svg('subir')} Cargue de asignación</button><button class="btn btn-sec btn-sm" onclick="modalReasignar()">${svg('reparto')} Reasignación masiva</button><button class="btn btn-sm" onclick="modalPropuestaReparto()">${svg('rayo')} Proponer reparto</button>`);
  const sinA = sinAsignar();
  const liq = Object.fromEntries(liquidacionCasas(per).filas.map(f=>[f.id,f]));   // pago desagregado: honorarios + IVA de cada casa
  const filas = S.casas.map(c=>{ const os = vivas.filter(o=>S.asig[o.id]?.casa===c.id), rec = recaudoPeriodo(per,p=>p.casa===c.id), m = metaDe(per,c.id);
    return {id:c.id, casa:c.nombre, tipo:c.tipo, enfoque:c.enfoque, comision:c.comision, asesores:asesoresDe(c.id).length, n:os.length, tit:unico(os.map(o=>o.ced)).length, saldo:sum(os,o=>o.saldo), rec, meta:m, avance:m?rec/m*100:0, comisionV:liq[c.id]?.pagar || 0}; });
  const tot = sum(filas,f=>f.saldo);
  const bandejaSinA = sinA.length ? card('Cartera sin asignar', `${num(sinA.length)} obligaciones · ${money(sum(sinA, o=>o.saldo))} · entraron por el cargue de cartera nueva`, tablaX('sinAsig', [
      {k:'numOrig', t:'No. Operación'}, {k:'nombre', t:'Cliente', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'banco', t:'Cartera'}, {k:'producto', t:'Producto'}, {k:'saldo', t:'Saldo', num:1, tipo:'money'},
      {k:'fMora', t:'Fecha de castigo', tipo:'fecha'}, {k:'cargada', t:'Cargada', tipo:'fechahora', txt:f=>f.cargada ? fechaHora(f.cargada) : '—', val:f=>f.cargada || 0}],
      sinA.map(o=>({numOrig:o.numOrig, ced:o.ced, nombre:tit(o.ced)?.nombre || '—', banco:o.banco, producto:o.producto, saldo:o.saldo, fMora:o.fMora, cargada:o.cargadaTs})), {alto:320, totales:['saldo']}),
      {flush:true, acc:`<button class="btn btn-sm" onclick="modalCargueAsignacion()">${svg('subir')} Asignar con archivo</button>`}) : '';
  return `${bandejaSinA}<div class="kpis k4">
      ${kpi(0,'Obligaciones repartidas', cuenta(sum(filas,f=>f.n),'num'), `${num(sum(filas,f=>f.tit))} titulares`, {ic:'reparto'})}
      ${kpi(1,'Saldo repartido', cuenta(tot), `${S.casas.length} casas · ${S.usuarios.filter(u=>u.rol==='asesor' && activo(u)).length} asesores`, {ic:'cartera', c:'var(--azul)'})}
      ${kpi(2,'Recaudo de casas externas', cuenta(sum(filas.filter(f=>f.tipo==='Externa'),f=>f.rec)), `${pct(sum(filas.filter(f=>f.tipo==='Externa'),f=>f.rec)/Math.max(recaudoPeriodo(per),1)*100)} del recaudo del mes`, {ic:'casa'})}
      ${kpi(3,'Honorarios + IVA a casas', cuenta(sum(filas,f=>f.comisionV)), 'del mes, sobre la solución del recaudo', {ic:'balanza', c:'var(--fucsia)', click:`ir('conciliacion',null,'liquidacion')`})}
    </div>
    <div class="g-21">
      ${card('Casas de cobranza', 'Reparto, avance y comisión del mes · clic para ver su cartera', tablaX('repCasas', [
        {k:'casa', t:'Casa', html:f=>`<b>${esc(f.casa)}</b><div class="mini">${esc(f.enfoque)}</div>`}, {k:'tipo', t:'Tipo'}, {k:'asesores', t:'Asesores', num:1, tipo:'num'},
        {k:'n', t:'Obligaciones', num:1, tipo:'num'}, {k:'saldo', t:'Saldo asignado', num:1, tipo:'money'}, {k:'rec', t:'Recaudo del mes', num:1, tipo:'money'},
        {k:'meta', t:'Meta del mes', num:1, tipo:'money'}, {k:'avance', t:'% meta', num:1, tipo:'pct', html:f=>f.meta?`<div style="min-width:90px">${barra(f.avance, f.avance>=45?'var(--menta)':'var(--fucsia)')}<span class="mini">${pct(f.avance)}</span></div>`:'<span class="mini">—</span>'},
        {k:'comision', t:'Honorarios', num:1, txt:f=>f.comision+' %'}, {k:'comisionV', t:'Honorarios + IVA del mes', num:1, tipo:'money'}], filas,
        {click:f=>`verDatosObs('Cartera · ${jsq(f.casa)}', S.obligaciones.filter(o=>S.asig[o.id]?.casa==='${jsq(f.id)}' && o.estado!=='PAGADA'))`, totales:['n','saldo','rec','comisionV']}), {flush:true})}
      ${card('Participación del saldo', 'Cómo quedó repartido', `${grafDona(filas.filter(f=>f.saldo).sort((a,b)=>b.saldo-a.saldo).map((f,i)=>({l:f.casa, v:f.saldo, c:i<3?SERIES[i]:COL.gris})), `<div style="font-size:10px;color:var(--suave)">Repartido</div><div style="font-size:12px;font-weight:700">${money(tot)}</div>`)}
        <div class="leyenda" style="justify-content:center">${filas.filter(f=>f.saldo).sort((a,b)=>b.saldo-a.saldo).map((f,i)=>`<span><i style="background:${i<3?SERIES[i]:COL.gris}"></i>${esc(f.casa)}</span>`).join('')}</div>
        <div class="alerta al-azul" style="margin:14px 0 0">${svg('info')}<div><b>Regla de reparto</b><p>Insolvencias a la casa jurídica · saldos mayores a ${money(30000000)} al equipo interno · lo que tiene acuerdo se queda con quien lo logró · el resto por participación de cada casa.</p></div></div>`)}
    </div>`;
}
function modalPropuestaReparto(){
  const prop = propuestaReparto(), cambios = prop.filter(x=>x.desde!==x.hacia);
  const mat = {}; cambios.forEach(x=>{ const k = x.desde+'→'+x.hacia; (mat[k] ||= {n:0, v:0, desde:x.desde, hacia:x.hacia}); mat[k].n++; mat[k].v += x.saldo; });
  modal(`<div class="modal-h"><div><h3>Propuesta de reparto</h3><p>Aplicando la regla vigente a ${num(prop.length)} obligaciones vivas</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b"><div class="kpis k3">${kpi(0,'Se quedan igual', cuenta(prop.length-cambios.length,'num'), '', {ic:'check'})}${kpi(1,'Cambian de casa', cuenta(cambios.length,'num'), money(sum(cambios,x=>x.saldo)), {ic:'reparto', c:'var(--azul)'})}${kpi(2,'Con acuerdo protegido', cuenta(prop.filter(x=>x.motivo.startsWith('Acuerdo')).length,'num'), 'no se mueven', {ic:'candado'})}</div>
    <table class="t"><thead><tr><th>Desde</th><th>Hacia</th><th class="num">Obligaciones</th><th class="num">Saldo</th></tr></thead><tbody>
    ${Object.values(mat).sort((a,b)=>b.v-a.v).slice(0,14).map((x,i)=>`<tr class="anim" style="--i:${i}"><td>${esc(casa(x.desde).nombre)}</td><td>${svg('flecha',13)} <b>${esc(casa(x.hacia).nombre)}</b></td><td class="num">${num(x.n)}</td><td class="num">${money(x.v)}</td></tr>`).join('') || `<tr><td colspan="4" class="vacio">El reparto actual ya cumple la regla</td></tr>`}</tbody></table></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="aplicarReparto()" ${cambios.length?'':'disabled'}>${svg('check')} Aplicar reparto</button></div>`, 'ancho');
}
function aplicarReparto(){
  const prop = propuestaReparto(), carga = {};
  S.usuarios.filter(u=>u.rol==='asesor').forEach(u=>carga[u.id] = Object.values(S.asig).filter(a=>a.asesor===u.id).length);
  let n = 0;
  prop.filter(x=>x.desde!==x.hacia).forEach(x=>{
    const ases = asesoresDe(x.hacia), a = ases.reduce((m,u)=>carga[u.id]<carga[m.id]?u:m, ases[0]);
    const act = S.asig[x.ob]; if(act){ const h = S.asigHist.find(h=>h.ob===x.ob && !h.hasta); if(h) h.hasta = iso(HOY); carga[act.asesor]--; }
    S.asig[x.ob] = {casa:x.hacia, asesor:a.id, desde:iso(HOY)}; carga[a.id]++;
    S.asigHist.push({ob:x.ob, casa:x.hacia, asesor:a.id, desde:iso(HOY), hasta:null, motivo:x.motivo, por:SES.id}); n++;
  });
  auditar(SES.id, 'Reparto', `${n} obligaciones reasignadas por la regla de reparto`); guardar(); cerrarModal(); render(); toast('ok','Reparto aplicado', `${num(n)} obligaciones cambiaron de casa`);
}
function modalReasignar(){
  const coord = SES.rol==='coordinador', ases = S.usuarios.filter(u=>u.rol==='asesor' && activo(u) && (!coord || u.casa===SES.casa));
  const op = ases.map(u=>`<option value="${u.id}">${esc(u.nombre)} · ${esc(casa(u.casa).nombre)} (${Object.values(S.asig).filter(a=>a.asesor===u.id).length})</option>`).join('');
  modal(`<div class="modal-h"><div><h3>Reasignación masiva</h3><p>Ejemplo: un asesor se incapacita y su cartera pasa en bloque a otro. La gestión anterior no se pierde: queda en el historial.</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g"><div class="campo"><label>Desde el asesor</label><select class="inp" id="raDe">${op}</select></div><div class="campo"><label>Hacia el asesor</label><select class="inp" id="raA">${op}</select></div>
    <div class="campo span2"><label>Motivo</label><select class="inp" id="raMot"><option>Incapacidad</option><option>Vacaciones</option><option>Retiro del asesor</option><option>Balanceo de carga</option><option>Cambio de estrategia</option></select></div></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="reasignar()">${svg('reparto')} Reasignar</button></div>`);
  $('#raA').selectedIndex = Math.min(1, ases.length-1);
}
function reasignar(){
  const de = $('#raDe').value, a = $('#raA').value, mot = $('#raMot').value; if(de===a) return toast('err','Elige dos asesores distintos');
  const ids = Object.entries(S.asig).filter(([,x])=>x.asesor===de).map(([k])=>k), ua = usr(a);
  ids.forEach(id=>{ const h = S.asigHist.find(h=>h.ob===id && !h.hasta); if(h) h.hasta = iso(HOY); S.asig[id] = {casa:ua.casa, asesor:a, desde:iso(HOY)}; S.asigHist.push({ob:id, casa:ua.casa, asesor:a, desde:iso(HOY), hasta:null, motivo:mot, por:SES.id}); });
  auditar(SES.id, 'Reasignación masiva', `${ids.length} obligaciones de ${usr(de).nombre} a ${ua.nombre} · ${mot}`); guardar(); cerrarModal(); render();
  toast('ok','Cartera reasignada', `${num(ids.length)} obligaciones pasaron a ${ua.nombre}`);
}

/* ================================================================ MI DASHBOARD DEL ASESOR (pedido de Mario 2026-10-22)
   Dos tarjetas principales: "Mi dashboard del mes" (se escoge cualquier mes) y "Mi dashboard histórico" (todos los meses,
   con rango desde–hasta). Gráficas: tipificaciones de contacto, resultados más frecuentes, gestiones, acuerdos creados,
   cumplidos e incumplidos, promesas y sus resultados, y recaudo.
   Fuentes: gestiones con detalle desde septiembre de 2026 (antes, el resumen mensual S.prodHist, sin tipificaciones);
   acuerdos que logró el asesor (a.u); recaudo de su cartera (p.asesor, como en Productividad). */
const COL_CONTACTO = {DIRECTO:COL.menta, TERCERO:COL.azul, LOCALIZADO:COL.marca, BUZON:COL.gris, NO_CONTACTO:COL.fucsia};
function mesesDashboard(uId = SES.id){   // desde el primer mes con datos de ESTE asesor (antes salía marzo por acuerdos de otros)
  const desde = [...S.pagos.filter(p=>p.asesor===uId).map(p=>p.fecha), ...S.acuerdos.filter(a=>a.u===uId).map(a=>iso(a.ts)), ...S.gestiones.filter(g=>g.u===uId).map(g=>iso(g.ts)),
    ...Object.keys(S.prodHist||{}).filter(p=>S.prodHist[p]?.[uId]).map(p=>p+'-01')].filter(Boolean).sort()[0]?.slice(0,7) || PER_ACTUAL;
  const out = []; let [y, m] = desde.split('-').map(Number);
  while(`${y}-${String(m).padStart(2,'0')}` <= PER_ACTUAL){ out.push(`${y}-${String(m).padStart(2,'0')}`); m++; if(m > 12){ m = 1; y++; } }
  return out;
}
const conDetalle = per => S.gestiones.some(g=>iso(g.ts).startsWith(per));
/* el registro detallado de gestiones empieza a mitad de un mes: ese mes tiene detalle parcial */
const inicioDetalle = () => S.gestiones.reduce((m, g)=>{ const f = iso(g.ts); return !m || f < m ? f : m; }, '');
const detalleParcial = per => { const i = inicioDetalle(); return !!i && i.startsWith(per) && !i.endsWith('-01'); };
function metaRecaudoMes(uId, per){
  if(per === PER_ACTUAL) return metaAsesor(uId).recaudo;
  const u = usr(uId); return Math.round(metaDe(per, u.casa) / Math.max(1, asesoresDe(u.casa).length) / 1000) * 1000;
}
/** Todo lo de un asesor en un mes: gestiones, contacto, acuerdos, promesas y recaudo. */
function datosDashboard(uId, per){
  const gs = S.gestiones.filter(g=>g.u===uId && iso(g.ts).startsWith(per)), det = conDetalle(per), h = S.prodHist?.[per]?.[uId] || {};
  const acs = S.acuerdos.filter(a=>a.u===uId && iso(a.ts).startsWith(per) && cuentaComoLogrado(a));   // un renegociado no suma: solo el vigente
  const ceds = unico(gs.filter(g=>g.tip==='PRO').map(g=>g.ced));
  const proms = ceds.flatMap(c=>promesasDe(c)).filter(p=>p.g.u===uId && iso(p.g.ts).startsWith(per));
  const pagos = pagosPeriodo(per, p=>p.asesor===uId);
  /* Una sola fuente por mes para el total de gestiones (la misma de Productividad): el resumen mensual de los meses
     cerrados (S.prodHist) y el detalle en el mes en curso. Tipificaciones, promesas y gestiones por día solo existen
     en el detalle (completo o parcial). La efectividad solo se calcula con el mes completo en detalle. */
  const resumen = per !== PER_ACTUAL && S.prodHist?.[per]?.[uId] ? h : null, parcial = detalleParcial(per);
  const gest = resumen ? (h.gestiones||0) : gs.length, dir = resumen ? (h.directos||0) : gs.filter(esContactoDirecto).length;
  const efect = !resumen && det && !parcial ? gs.filter(esEfectivo).length : null;
  return {per, det, parcial, resumen:!!resumen, gs, gest, dir, efect, acs, proms: det ? proms : null, pagos, rec:sum(pagos, p=>p.valor), meta:metaRecaudoMes(uId, per)};
}
const estadoAcDash = a => a.estado==='CUMPLIDO' ? 'Pagado completo' : a.estado==='INCUMPLIDO' ? 'Incumplido' : a.estado==='REEMPLAZADO' ? 'Renegociado' : avanceAcuerdo(a).alDia ? 'Al día' : 'Con cuota vencida';
const COL_AC_DASH = {'Pagado completo':COL.menta, 'Al día':COL.azul, 'Con cuota vencida':COL.marca, 'Incumplido':COL.fucsia, 'Renegociado':COL.gris};
/* estados de la promesa en el dashboard (Mario 2026-10-22): cumplida, cumplida en parte (estado aparte), incumplida y pendiente */
const EST_PRO = [['cumplida','Cumplida',COL.menta], ['parcial','Cumplida en parte',COL.azul], ['incumplida','Incumplida',COL.fucsia], ['vigente','Pendiente',COL.gris], ['porconfirmar','Pendiente de confirmación',COL.marca]];
const resumenProm = l => { const n = (k, s, p) => { const c = l.filter(x=>x.estado===k).length; return `${num(c)} ${c===1 ? s : p}`; };
  return `${n('cumplida','cumplida','cumplidas')} · ${n('parcial','en parte','en parte')} · ${n('incumplida','incumplida','incumplidas')} · ${n('vigente','pendiente','pendientes')}${l.some(x=>x.estado==='porconfirmar') ? ` · ${n('porconfirmar','por confirmar','por confirmar')}` : ''}`; };
/* valor de los créditos (Mario 2026-10-22): saldo actual de cada obligación gestionada, contada una sola vez */
const saldoObs = gs => sum(unico(gs.map(g=>g.ob)), id=>ob(id)?.saldo || 0);
/* tarjeta compacta con ícono animado (mismo estilo de Mi cartera) */
const tileDash = (i, o) => `<div class="tile ${o.clase||''}" style="--i:${i};--c:var(--${o.c})" ${o.click ? `role="button" tabindex="0" onclick="${o.click}"` : ''}>
  <span class="t-ic t-${o.anim}">${svg(o.ic, 19)}</span><div class="t-cuerpo"><div class="t-tit">${o.tit}</div><div class="t-v">${o.v}</div>${o.s ? `<div class="t-s">${o.s}</div>` : ''}</div>${o.click ? `<span class="t-ver">Ver detalle ${svg('flecha',12)}</span>` : ''}</div>`;
const leyenda = items => `<div class="leyenda">${items.map(([t, c, on])=>`<span ${on?`class="click" role="button" tabindex="0" onclick="${on}"`:''}><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
function donaConteo(datos, centro, vacio){ const d = datos.filter(x=>x.v > 0);
  return d.length ? `${grafDona(d, centro, {fmt:v=>num(v)})}${leyenda(d.map(x=>[`${x.l} · ${num(x.v)}${(x.valorCred ?? x.valorLey) !== undefined ? ` · ${money(x.valorCred ?? x.valorLey)}` : ''}`, x.c, x.onclick]))}` : `<div class="vacio" style="padding:30px">${vacio}</div>`; }
/* b27 (Mario 13/12): el mes del dashboard se elige con la misma cápsula que Mis acuerdos */
function dashElegirMes(l){ if(l[0]){ R.dashModo='mes'; R.dashMes=l[0]; render(); } }
function dashElegirDesde(l){ if(l[0]){ R.dashModo='hist'; R.dashDesde=l[0]; render(); } }
function dashElegirHasta(l){ if(l[0]){ R.dashModo='hist'; R.dashHasta=l[0]; render(); } }
function vistaMiDashboard(){
  const meses = mesesDashboard(SES.id), modo = R.dashModo === 'hist' ? 'hist' : 'mes';
  const mes = meses.includes(R.dashMes) ? R.dashMes : PER_ACTUAL;
  head('Mi dashboard', modo === 'mes' ? `${mesNombre(mes)} · mis gestiones, acuerdos, promesas y recaudo` : 'Mi comportamiento histórico, mes a mes');
  const opMes = meses.slice().reverse().map(p=>`<option value="${p}" ${p===mes?'selected':''}>${mesNombre(p)}</option>`).join('');
  let desde = meses.includes(R.dashDesde) ? R.dashDesde : meses[0], hasta = meses.includes(R.dashHasta) ? R.dashHasta : meses[meses.length-1];
  if(hasta < desde) [desde, hasta] = [hasta, desde];                         // rango al revés: se voltea
  const opRango = (sel) => meses.map(p=>`<option value="${p}" ${p===sel?'selected':''}>${mesNombre(p)}</option>`).join('');
  const modos = `<div class="dash-modos">
    <div class="dash-modo ${modo==='mes'?'on':''}" role="button" tabindex="0" onclick="R.dashModo='mes';render()">
      <span class="t-ic t-late" style="--c:var(--marca)">${svg('calendario', 22)}</span>
      <div><div class="dash-tit">Mi dashboard del mes</div><div class="t-s">Escoge el mes que quieres revisar</div>
        <div onclick="event.stopPropagation()">${filtroPill('dashMes', mesNombre(mes), meses.slice().reverse().map(p=>({v:p, t:mesNombre(p)})), [mes], 'dashElegirMes', {unico:1, ic:'calendario'})}</div></div></div>
    <div class="dash-modo ${modo==='hist'?'on':''}" role="button" tabindex="0" onclick="R.dashModo='hist';render()">
      <span class="t-ic t-flota" style="--c:var(--azul)">${svg('productividad', 22)}</span>
      <div><div class="dash-tit">Mi dashboard histórico</div><div class="t-s">Toda mi producción, mes a mes</div>
        <div class="fila" style="gap:6px;flex-wrap:nowrap" onclick="event.stopPropagation()">${filtroPill('dashDesde', mesNombre(desde), meses.map(p=>({v:p, t:mesNombre(p)})), [desde], 'dashElegirDesde', {unico:1, ic:'calendario', c:'azul'})}
          <span class="mini">a</span>${filtroPill('dashHasta', mesNombre(hasta), meses.map(p=>({v:p, t:mesNombre(p)})), [hasta], 'dashElegirHasta', {unico:1, ic:'calendario', c:'azul'})}</div></div></div>
  </div>`;
  return modos + (modo === 'mes' ? dashMes(mes) : dashHistorico(meses.filter(p=>p >= desde && p <= hasta)));
}
function dashMes(per){
  const u = SES.id, d = datosDashboard(u, per), actual = per === PER_ACTUAL, mt = metaAsesor(u);
  const clic = (tipo, f='') => `detDash('${jsq(tipo)}','${jsq(u)}','${jsq(per)}','${jsq(per)}','${jsq(f)}')`;   // cualquier mes abre su detalle (antes solo el mes en curso)
  const CLIC = 'Clic en una barra o porción para ver el detalle';
  const pCont = d.gest ? d.dir/d.gest*100 : 0, pEf = d.efect !== null && d.dir ? d.efect/d.dir*100 : null, pr = d.proms || [];
  const tiles = `<div class="tiles tiles-boton">
    ${tileDash(0, {clase:'tile-destacado', c:'marca', ic:'recaudo', anim:'moneda', tit:'Recaudo de mi cartera', v:cuenta(d.rec), s: d.meta ? `${pct(d.rec/d.meta*100,0)} de la meta de ${money(d.meta)}` : 'Sin meta', click:clic('recaudo')})}
    ${tileDash(1, {c:'azul', ic:'telefono', anim:'balanceo', tit:'Gestiones', v:cuenta(d.gest,'num'), s:`meta diaria ${num(mt.gestDia)}`, click:clic('gestiones')})}
    ${tileDash(2, {c:'menta', ic:'persona', anim:'late', tit:'Contactabilidad', v: d.gest ? `${pct(pCont)}` : 'Sin dato', s: d.gest ? `${num(d.dir)} contactos directos` : 'sin gestiones en el mes', click:clic('gestiones','directo')})}
    ${tileDash(3, {c:'azul', ic:'diana', anim:'gira', tit:'Efectividad', v: pEf === null ? 'Sin dato' : `${pct(pEf)}`, s: pEf === null ? 'necesita el mes completo con detalle' : 'contactos efectivos sobre directos', click: pEf === null ? '' : clic('gestiones','efectivo')})}
    ${tileDash(4, {c:'menta', ic:'acuerdo', anim:'flota', tit:'Acuerdos logrados', v:`${cuenta(d.acs.length,'num')} <small>${money(sum(d.acs, valorLogrado))}</small>`, click:clic('acuerdos')})}
    ${tileDash(5, {c:'marca', ic:'calendario', anim:'late', tit:'Promesas de pago', v: d.proms === null ? 'Sin dato' : `${cuenta(pr.length,'num')} <small>${money(sum(pr, p=>p.prometido))}</small>`, s: d.proms === null ? 'sin registro de promesas en este mes' : resumenProm(pr), click: d.proms === null ? '' : clic('promesas')})}
  </div>`;
  const avisoParcial = d.parcial ? `<div class="alerta al-azul">${svg('info')}<div><b>Detalle parcial en ${mesNombre(per)}</b><p>El registro detallado de gestiones empieza el ${fecha(inicioDetalle())}. El total de gestiones y la contactabilidad salen del resumen mensual; las tipificaciones, las promesas y las gestiones por día cuentan solo desde esa fecha.</p></div></div>` : '';
  if(!d.det) return tiles + `<div class="alerta al-azul">${svg('info')}<div><b>Sin detalle de gestiones para ${mesNombre(per)}</b><p>El registro detallado de gestiones empieza en septiembre de 2026. Para este mes se ven el recaudo y los acuerdos; las gestiones salen en el histórico como resumen.</p></div></div>` + dashAcuerdosRecaudo(d, per, u);
  /* tipificaciones de contacto y resultados */
  const porCont = conValorCred(Object.entries(TIPIF).map(([k, o])=>({l:o.nombre, gs:d.gs.filter(g=>g.contacto===k), c:COL_CONTACTO[k]||COL.gris, onclick:clic('gestiones','c:'+k)})));
  const resT = conValorCred(Object.entries(agrupar(d.gs, g=>g.tip)).map(([k, l])=>({k, l:TIP[k]?.n || k, gs:l, c:COL_CONTACTO[TIP[k]?.g] || COL.azul, onclick:clic('gestiones','t:'+k)}))).sort((a,b)=>b.v-a.v), res = resT.slice(0, 8);
  /* gestiones por día */
  const [y, m] = per.split('-').map(Number), ult = actual ? HOY.getDate() : new Date(y, m, 0).getDate(), dias = [];
  for(let k=1; k<=ult; k++){ const f = `${per}-${String(k).padStart(2,'0')}`, g = d.gs.filter(x=>iso(x.ts)===f); if(new Date(y, m-1, k).getDay()!==0 || g.length) dias.push({f, l:String(k), v:g.length, v2:g.filter(esContactoDirecto).length, onclick:clic('gestiones','dia:'+f), onclick2:clic('gestiones','directo|dia:'+f)}); }
  return tiles + avisoParcial + `<div class="grid2">
    ${cardGraf('dm-tipif', 'Tipificaciones de contacto', `Cómo terminaron mis ${num(d.gs.length)} gestiones con detalle`, donaConteo(porCont, `<b style="font-size:24px">${num(d.gs.length)}</b><div class="mini">gestiones</div>`, 'Sin gestiones'),
      {ic:'telefono', anim:'balanceo', c:'azul', ayuda:CLIC, datos:datosConteo(porCont, 'Tipificación', 'Gestiones', d.gs.length, x=>x.onclick, d.gs)})}
    ${cardGraf('dm-result', 'Resultados más frecuentes', 'Las tipificaciones que más registré', res.length ? grafBarrasH(res.map(x=>({...x, extra:money(x.valorCred)})), {fmt:v=>num(v)}) : vacio('Sin gestiones'),
      {ic:'diana', anim:'gira', c:'menta', ayuda:'Clic en una barra para ver el detalle · la gráfica muestra los 8 más frecuentes y Datos todos', datos:datosConteo(resT, 'Resultado', 'Gestiones', d.gs.length, x=>x.onclick, d.gs)})}
  </div>
  ${cardGraf('dm-dias', 'Gestiones por día', 'Total y contacto directo', `${grafBarras(dias, {alto:230, fmt:v=>num(v), mi:40})}${leyenda([['Gestiones', COL.menta], ['Contacto directo', COL.azul]])}`,
    {ic:'calendario', anim:'late', c:'azul', ayuda:'Clic en una barra para ver las gestiones de ese día',
     datos:{cols:[{k:'f', t:'Día', tipo:'fecha'}, {k:'v', t:'Gestiones', num:1, tipo:'num'}, {k:'v2', t:'Contacto directo', num:1, tipo:'num'}, {k:'pc', t:'Contactabilidad', num:1, tipo:'pct'}],
       filas:dias.map(x=>({...x, pc: x.v ? x.v2/x.v*100 : 0})), totales:['v','v2'], click:x=>x.onclick}})}
  ${dashAcuerdosRecaudo(d, per, u)}`;
}
function dashAcuerdosRecaudo(d, per, u){
  const actual = per === PER_ACTUAL, [y, m] = per.split('-').map(Number), fin = new Date(y, m, 0).getDate();
  const ult = actual ? Math.max(HOY.getDate(), ...d.pagos.map(p=>+p.fecha.slice(8, 10))) : fin;   // un pago con fecha posterior a hoy también entra en la línea y en Datos
  const clic = (tipo, f='') => `detDash('${jsq(tipo)}','${jsq(u)}','${jsq(per)}','${jsq(per)}','${jsq(f)}')`;
  const porEst = Object.keys(COL_AC_DASH).map(e=>{ const l = d.acs.filter(a=>estadoAcDash(a)===e); return {l:e, v:l.length, valor:sum(l, valorLogrado), c:COL_AC_DASH[e], onclick:clic('acuerdos','e:'+e)}; });
  const porMod = [['TOTAL','Pago total'],['CUOTAS','A cuotas'],['ABONO','Abono']].map(([k, l], i)=>{ const x = d.acs.filter(a=>a.modalidad===k); return {l, v:x.length, valor:sum(x, valorLogrado), valorLey:sum(x, valorLogrado), c:SERIES[i], tip:`${l}<br><b>${num(x.length)}</b> acuerdos<br>Valor acordado: <b>${money(sum(x, valorLogrado))}</b>`, onclick:clic('acuerdos','m:'+k)}; });
  const proms = EST_PRO.map(([k, l, c])=>{ const x = (d.proms||[]).filter(p=>p.estado===k); return {l, v:x.length, valor:sum(x, p=>p.prometido), c, onclick:clic('promesas','p:'+k)}; });
  const acum = [], etq = [], filasRec = []; let s = 0;
  for(let k=1; k<=ult; k++){ const f = `${per}-${String(k).padStart(2,'0')}`, dia = sum(d.pagos.filter(p=>p.fecha===f), p=>p.valor); s += dia; acum.push(s); etq.push(String(k));
    filasRec.push({f, dia, acum:s, ritmo: d.meta ? Math.round(d.meta * k / fin) : null}); }
  const metaL = d.meta ? acum.map((_, i)=>Math.round(d.meta * (i+1) / fin)) : null;
  const colsConteo = (et, n) => [{k:'l', t:et}, {k:'v', t:n, num:1, tipo:'num'}, {k:'valor', t:'Valor', num:1, tipo:'money'}, {k:'pc', t:'Participación', num:1, tipo:'pct'}];
  const filasConteo = l => { const t = sum(l, x=>x.v); return l.map(x=>({...x, pc: t ? x.v/t*100 : 0})); };
  return `<div class="grid3">
    ${cardGraf('dm-acest', 'Acuerdos por estado', 'Cómo van hoy los acuerdos que logré en el mes', donaConteo(porEst, `<b style="font-size:24px">${num(d.acs.length)}</b><div class="mini">acuerdos</div>`, 'Sin acuerdos en el mes'),
      {ic:'acuerdo', anim:'flota', c:'menta', ayuda:'Clic en una porción para ver los acuerdos', datos:{cols:colsConteo('Estado', 'Acuerdos'), filas:filasConteo(porEst), totales:['v','valor','pc'], click:x=>x.onclick}})}
    ${cardGraf('dm-acmod', 'Acuerdos por modalidad', 'Cantidad y valor acordado: pago total, a cuotas o abono', donaConteo(porMod, `<b style="font-size:24px">${num(d.acs.length)}</b><div class="mini">acuerdos</div>`, 'Sin acuerdos en el mes'),
      {ic:'documento', anim:'late', c:'azul', ayuda:'Clic en una porción para ver los acuerdos', datos:{cols:colsConteo('Modalidad', 'Acuerdos'), filas:filasConteo(porMod), totales:['v','valor','pc'], click:x=>x.onclick}})}
    ${cardGraf('dm-prom', 'Promesas de pago', 'Cuántas hay y su estado hoy: cumplidas, en parte, incumplidas y pendientes', donaConteo(proms, `<b style="font-size:24px">${num((d.proms||[]).length)}</b><div class="mini">promesas</div>`, d.det ? 'Sin promesas en el mes' : 'Sin registro de promesas en este mes'),
      {ic:'calendario', anim:'late', c:'marca', ayuda:'Clic en una porción para ver las promesas', datos: d.proms === null ? null : {cols:[{k:'l', t:'Estado'}, {k:'v', t:'Promesas', num:1, tipo:'num'}, {k:'valor', t:'Valor prometido', num:1, tipo:'money'}, {k:'pc', t:'Participación', num:1, tipo:'pct'}], filas:filasConteo(proms), totales:['v','valor','pc'], click:x=>x.onclick}})}
  </div>
  ${cardGraf('dm-recaudo', 'Recaudo acumulado del mes', d.meta ? `Frente al ritmo que pide la meta de ${money(d.meta)}` : 'Día a día', `${grafLineas([{nombre:'Recaudo', c:COL.menta, pts:acum, area:true, vivo:actual}, ...(metaL ? [{nombre:'Ritmo de la meta', c:COL.gris, pts:metaL, punteada:true}] : [])], etq, {alto:230, onclick:i=>clic('recaudo','dia:'+filasRec[i].f)})}${leyenda([['Recaudo acumulado', COL.menta], ...(metaL ? [['Ritmo de la meta', COL.gris]] : [])])}`,
    {ic:'recaudo', anim:'moneda', c:'marca', ayuda:'Clic en un día para ver los pagos de ese día',
     datos:{cols:[{k:'f', t:'Día', tipo:'fecha'}, {k:'dia', t:'Recaudo del día', num:1, tipo:'money'}, {k:'acum', t:'Acumulado', num:1, tipo:'money'}, ...(d.meta ? [{k:'ritmo', t:'Ritmo de la meta', num:1, tipo:'money'}] : [])],
       filas:filasRec, totales:['dia'], click:x=>clic('recaudo','dia:'+x.f)}})}`;
}
/** Tabla de datos de una dona o de barras de conteo: categoría, cantidad y participación. */
function datosConteo(l, et, n, tot, click, gsTodas){
  const cred = gsTodas ? [{k:'valorCred', t:'Valor de los créditos', num:1, tipo:'money'}] : [];
  return {cols:[{k:'l', t:et}, {k:'v', t:n, num:1, tipo:'num'}, ...cred, {k:'pc', t:'Participación', num:1, tipo:'pct'}], filas:l.filter(x=>x.v > 0).map(x=>({...x, pc: tot ? x.v/tot*100 : 0})),
    totales:['v', ...(gsTodas ? ['valorCred'] : []), 'pc'], click,
    /* una obligación gestionada en dos tipificaciones cuenta en las dos filas, pero una sola vez en el total */
    totFn: gsTodas ? {valorCred: fs=>saldoObs(fs.flatMap(x=>x.gs||[]))} : null};
}
/** Agrega a cada categoría su conteo de gestiones y el valor de los créditos (saldo actual, una vez por obligación). */
const conValorCred = l => l.map(x=>({...x, v:x.gs.length, valorCred:saldoObs(x.gs), tip:`${esc(x.l)}<br><b>${num(x.gs.length)}</b> gestiones<br>Valor de los créditos: <b>${money(saldoObs(x.gs))}</b>`}));
function mesesEntre(desde, hasta){ const out = []; let [y, m] = desde.split('-').map(Number);
  while(`${y}-${String(m).padStart(2,'0')}` <= hasta){ out.push(`${y}-${String(m).padStart(2,'0')}`); m++; if(m > 12){ m = 1; y++; } } return out; }

/* ---------------------------------------------------------------- DETALLE DE MI DASHBOARD (pedido de Mario 2026-10-22)
   Clic en una cifra, barra, porción, punto o fila de datos: la lista de los registros que forman ese número, en
   pantalla completa. Sale de datosDashboard, la misma función que dibuja las gráficas, para que la lista cuadre siempre
   con la cifra. tipo: recaudo | gestiones | acuerdos | promesas. filtro (varios con "|"): dia:AAAA-MM-DD · c:CONTACTO ·
   t:TIPIFICACIÓN · directo · efectivo · e:Estado del acuerdo · m:MODALIDAD · cumplido · p:estado de la promesa · pagaron */
const MOD_TXT = {TOTAL:'Pago total', CUOTAS:'A cuotas', ABONO:'Abono'}, BDG_AC_DASH = {'Pagado completo':'menta', 'Al día':'azul', 'Con cuota vencida':'marca', 'Incumplido':'fucsia', 'Renegociado':'gris'};
function detDash(tipo, quien, desde, hasta, filtro=''){
  const ids = idsIndicador(quien), ds = mesesEntre(desde, hasta).flatMap(p=>ids.map(u=>datosDashboard(u, p)));
  const fs = filtro ? filtro.split('|').map(x=>{ const i = x.indexOf(':'); return i < 0 ? [x, ''] : [x.slice(0, i), x.slice(i+1)]; }) : [];
  const f = k => fs.find(x=>x[0]===k)?.[1], tiene = k => fs.some(x=>x[0]===k), dia = f('dia');
  const titular = {k:'nombre', t:'Titular', html:x=>`<b>${esc(x.nombre)}</b>`};
  let titulo, ic, anim, c, cols, filas, tot = [], aviso = '', etq = [];
  if(tipo === 'recaudo'){
    titulo = 'Pagos que forman el recaudo'; ic = 'recaudo'; anim = 'moneda'; c = 'marca';
    filas = ds.flatMap(d=>d.pagos).filter(p=>!dia || p.fecha===dia).map(p=>({fecha:p.fecha, ced:p.ced, nombre:tit(p.ced)?.nombre||'—', ob:p.ob, valor:p.valor, tipo:p.tipo||'—', canal:p.canal||'—',
      estado: estadoPago(p), acuerdo:p.acuerdo||'—'})).sort((a,b)=>b.fecha.localeCompare(a.fecha));
    cols = [{k:'fecha', t:'Fecha', tipo:'fecha'}, titular, {k:'ob', t:'Obligación'}, {k:'valor', t:'Valor', num:1, tipo:'money'}, {k:'tipo', t:'Tipo'}, {k:'canal', t:'Canal'},
      {k:'estado', t:'Estado', html:x=>ayuda(`<span class="bdg ${BDG_PAGO[x.estado]||'bdg-gris'}">${esc(x.estado)}</span>`, x.estado)}, {k:'acuerdo', t:'Acuerdo'}];
    tot = ['valor'];
  } else if(tipo === 'gestiones'){
    titulo = 'Gestiones'; ic = 'telefono'; anim = 'balanceo'; c = 'azul';
    filas = ds.flatMap(d=>d.gs).filter(g=>(!dia || iso(g.ts)===dia) && (!tiene('c') || g.contacto===f('c')) && (!tiene('t') || g.tip===f('t'))
        && (!tiene('directo') || esContactoDirecto(g)) && (!tiene('efectivo') || esEfectivo(g)))
      .map(g=>({ts:g.ts, ced:g.ced, nombre:tit(g.ced)?.nombre||'—', ob:g.ob, contacto:TIPIF[g.contacto]?.nombre||'—', res:TIP[g.tip]?.n||g.tip, canal:g.canal||'—', tel:g.tel||'—', nota:g.nota||''}))
      .sort((a,b)=>b.ts-a.ts);
    cols = [{k:'ts', t:'Fecha y hora', tipo:'fechahora', txt:x=>fechaHora(x.ts), val:x=>x.ts}, titular, {k:'ob', t:'Obligación'}, {k:'contacto', t:'Contacto'}, {k:'res', t:'Resultado'}, {k:'canal', t:'Canal'}, {k:'tel', t:'Teléfono'}, {k:'nota', t:'Observación'}];
    if(tiene('c')) etq.push(TIPIF[f('c')]?.nombre); if(tiene('t')) etq.push(TIP[f('t')]?.n); if(tiene('directo')) etq.push('contacto directo'); if(tiene('efectivo')) etq.push('contacto efectivo');
    const sinLista = ds.filter(d=>d.resumen || d.parcial || !d.det);
    if(!dia && sinLista.length){ const ini = inicioDetalle();
      aviso = `<div class="alerta al-azul">${svg('info')}<div><b>Registro una por una desde el ${ini ? fecha(ini) : '—'}</b><p>${sinLista.map(d=>`${mesNombre(d.per)}: ${num(tiene('directo') ? d.dir : d.gest)} ${tiene('directo') ? 'contactos directos' : 'gestiones'} en el resumen mensual`).join(' · ')}. De esos meses aquí se listan solo las gestiones registradas una por una.</p></div></div>`; }
  } else if(tipo === 'acuerdos'){
    titulo = 'Acuerdos de pago'; ic = 'acuerdo'; anim = 'flota'; c = 'menta';
    filas = ds.flatMap(d=>d.acs).filter(a=>(!tiene('e') || estadoAcDash(a)===f('e')) && (!tiene('m') || a.modalidad===f('m')) && (!tiene('cumplido') || a.estado==='CUMPLIDO'))
      .map(a=>{ const av = avanceAcuerdo(a); return {id:a.id, ts:a.ts, ced:a.ced, nombre:tit(a.ced)?.nombre||'—', ob:a.ob, modalidad:a.modalidad==='CUOTAS' ? `${a.cuotas.length} cuotas` : MOD_TXT[a.modalidad], valor:a.valor, pagado:sum(a.cuotas||[], q=>q.pagado||0), avance:av.texto, estado:estadoAcDash(a), vSuma:valorLogrado(a)}; })
      .sort((a,b)=>b.ts-a.ts);
    cols = [{k:'id', t:'Acuerdo'}, {k:'ts', t:'Fecha', tipo:'fechahora', txt:x=>fechaHora(x.ts), val:x=>x.ts}, titular, {k:'ob', t:'Obligación'}, {k:'modalidad', t:'Modalidad'}, {k:'valor', t:'Valor acordado', num:1, tipo:'money'}, {k:'vSuma', t:'Solución (suma al logro)', num:1, tipo:'money'},
      {k:'pagado', t:'Pagado', num:1, tipo:'money'}, {k:'avance', t:'Cuotas pagas'}, {k:'estado', t:'Estado', html:x=>ayuda(`<span class="bdg bdg-${BDG_AC_DASH[x.estado]||'gris'}">${esc(x.estado)}</span>`, 'acuerdo:'+x.estado) + (x.vSuma === 0 && x.valor ? '<div class="mini">no suma al total (cambiado sin cuota completa)</div>' : '')},
      {k:'doc', t:'Documento', html:x=>`<button class="btn btn-sec btn-xs" onclick="event.stopPropagation();verDocAcuerdo('${jsq(x.id)}')">${svg('documento', 13)} Ver acuerdo</button>`, txt:()=>''}];
    tot = ['valor','vSuma','pagado'];
    if(tiene('e')) etq.push(f('e').toLowerCase()); if(tiene('m')) etq.push(MOD_TXT[f('m')]?.toLowerCase()); if(tiene('cumplido')) etq.push('pagados completos');
  } else {
    titulo = 'Promesas de pago'; ic = 'calendario'; anim = 'late'; c = 'marca';
    const lab = Object.fromEntries(EST_PRO.map(([k, l])=>[k, l]));
    filas = ds.flatMap(d=>d.proms||[]).filter(p=>(!tiene('p') || p.estado===f('p')) && (!tiene('pagaron') || p.estado==='cumplida' || p.estado==='parcial'))
      .map(p=>({ts:p.g.ts, ced:p.g.ced, nombre:tit(p.g.ced)?.nombre||'—', ob:p.ob, prometido:p.prometido, fecha:p.fecha, pagado:p.pagado, estado:lab[p.estado]||p.estado})).sort((a,b)=>b.ts-a.ts);
    cols = [{k:'ts', t:'Registrada', tipo:'fechahora', txt:x=>fechaHora(x.ts), val:x=>x.ts}, titular, {k:'ob', t:'Obligación'}, {k:'prometido', t:'Valor prometido', num:1, tipo:'money'}, {k:'fecha', t:'Fecha prometida', tipo:'fecha'},
      {k:'pagado', t:'Pagado', num:1, tipo:'money'}, {k:'estado', t:'Estado', html:x=>ayuda(esc(x.estado), 'promesa:'+x.estado)}];
    tot = ['prometido','pagado'];
    if(tiene('p')) etq.push(lab[f('p')]?.toLowerCase()); if(tiene('pagaron')) etq.push('cumplidas, total o en parte');
    if(ds.some(d=>d.proms === null)) aviso = `<div class="alerta al-azul">${svg('info')}<div><b>Sin registro de promesas en parte del período</b><p>Las promesas existen desde el ${fecha(inicioDetalle())}, cuando empezó el registro de gestiones una por una.</p></div></div>`;
  }
  const periodo = dia ? fecha(dia) : desde === hasta ? mesNombre(desde) : `${mesNombre(desde)} a ${mesNombre(hasta)}`;
  const volver = GRAF._abierta ? `<button class="btn btn-sec btn-sm" onclick="verGraf('${jsq(GRAF._abierta)}','${GRAF[GRAF._abierta]?.pest||'graf'}')">${svg('atras')} Volver a la gráfica</button>` : '';
  delete TX['det-dash'];
  modal(`<div class="modal-h"><div class="fila" style="gap:12px;flex-wrap:nowrap;align-items:center"><span class="t-ic t-${anim}" style="--c:var(--${c})">${svg(ic, 22)}</span>
      <div><h3>${titulo}${etq.filter(Boolean).length ? ' · ' + esc(etq.filter(Boolean).join(' · ')) : ''}</h3><p>${periodo} · ${filas.length ? `${num(filas.length)} ${filas.length===1?'registro':'registros'} · clic en una fila para abrir el cliente` : 'Sin registros'}</p></div></div>
    <div class="fila" style="gap:10px;flex-wrap:nowrap">${volver}<button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div></div>
    <div class="modal-b">${aviso}${filas.length ? tablaX('det-dash', cols, filas, {...{}, click:x=>`abrirDesdeIndicador('${jsq(x.ced)}')`, titulo, totales:tot.length ? tot : null, sinFull:1}) : vacio('No hay registros', 'Cuando los haya, aparecerán aquí.')}</div>`, 'full');
}
function dashHistorico(meses){
  const u = SES.id, ds = meses.map(p=>datosDashboard(u, p)), etq = meses.map(mesCorto);
  const promsTodas = ds.flatMap(d=>d.proms||[]), acsTodos = ds.flatMap(d=>d.acs), gsTodas = ds.flatMap(d=>d.gs);
  const tot = {rec:sum(ds, d=>d.rec), acs:acsTodos.length, proms:promsTodas.length, gest:sum(ds, d=>d.gest)}, conResumen = ds.some(d=>d.resumen), inicio = inicioDetalle();
  const cumpl = acsTodos.filter(a=>a.estado==='CUMPLIDO').length, incum = acsTodos.filter(a=>a.estado==='INCUMPLIDO').length;
  const desdeDet = meses.find(conDetalle), de = meses[0], a = meses[meses.length-1];
  const clic = (tipo, f='', d1=de, d2=a) => `detDash('${jsq(tipo)}','${jsq(u)}','${jsq(d1)}','${jsq(d2)}','${jsq(f)}')`;
  const tiles = `<div class="tiles">
    ${tileDash(0, {clase:'tile-destacado', c:'marca', ic:'recaudo', anim:'moneda', tit:'Recaudo del período', v:cuenta(tot.rec), s:`${meses.length} ${meses.length===1 ? 'mes' : 'meses'} · promedio ${money(tot.rec/Math.max(1, meses.length))}`, click:clic('recaudo')})}
    ${tileDash(1, {c:'azul', ic:'telefono', anim:'balanceo', tit:'Gestiones', v:cuenta(tot.gest,'num'), s: conResumen ? 'meses cerrados: resumen mensual' : 'con detalle', click:clic('gestiones')})}
    ${tileDash(2, {c:'menta', ic:'acuerdo', anim:'flota', tit:'Acuerdos logrados', v:`${cuenta(tot.acs,'num')} <small>${money(sum(acsTodos, valorLogrado))}</small>`, s:`${num(cumpl)} pagados completos · ${num(incum)} incumplidos`, click:clic('acuerdos')})}
    ${tileDash(3, {c:'marca', ic:'calendario', anim:'late', tit:'Promesas de pago', v:cuenta(tot.proms,'num'), s:resumenProm(promsTodas), click:clic('promesas')})}
  </div>`;
  const recMes = ds.map((d, i)=>({l:etq[i], v:d.rec, v2:d.meta, tip:`${mesNombre(d.per)}<br><b>${money(d.rec)}</b>`, tip2:`Meta ${mesNombre(d.per)}<br><b>${money(d.meta)}</b>`, onclick:clic('recaudo','',d.per,d.per)}));
  const acMes = ds.map((d, i)=>({l:etq[i], v:d.acs.length, v2:d.acs.filter(a=>a.estado==='CUMPLIDO').length, tip:`${mesNombre(d.per)}<br><b>${num(d.acs.length)}</b> acuerdos logrados`, tip2:`${mesNombre(d.per)}<br><b>${num(d.acs.filter(a=>a.estado==='CUMPLIDO').length)}</b> ya pagados completos`, onclick:clic('acuerdos','',d.per,d.per), onclick2:clic('acuerdos','cumplido',d.per,d.per)}));
  const prMes = ds.map((d, i)=>({l:etq[i], v:(d.proms||[]).length, v2:(d.proms||[]).filter(p=>p.estado==='cumplida'||p.estado==='parcial').length, onclick:clic('promesas','',d.per,d.per), onclick2:clic('promesas','pagaron',d.per,d.per)}));
  const porCont = conValorCred(Object.entries(TIPIF).map(([k, o])=>({l:o.nombre, gs:gsTodas.filter(g=>g.contacto===k), c:COL_CONTACTO[k]||COL.gris, onclick:clic('gestiones','c:'+k)})));
  const estAc = Object.keys(COL_AC_DASH).map(e=>({l:e, v:acsTodos.filter(a=>estadoAcDash(a)===e).length, c:COL_AC_DASH[e], onclick:clic('acuerdos','e:'+e)}));
  const porMes = (cols, filas, tot) => ({cols:[{k:'per', t:'Mes', txt:f=>mesNombre(f.per), val:f=>f.per}, ...cols], filas, totales:tot, click:f=>f.clic});
  const CLICM = 'Clic en una barra para ver el detalle de ese mes';
  return tiles + `${cardGraf('dh-recaudo', 'Recaudo mensual', 'Lo que entró de mi cartera cada mes, frente a la meta', `${grafBarras(recMes, {alto:240})}${leyenda([['Recaudo', COL.menta], ['Meta', COL.azul]])}`,
    {ic:'recaudo', anim:'moneda', c:'marca', ayuda:'Clic en una barra para ver los pagos de ese mes',
     datos:porMes([{k:'rec', t:'Recaudo', num:1, tipo:'money'}, {k:'meta', t:'Meta', num:1, tipo:'money'}, {k:'cumpl', t:'Cumplimiento', num:1, tipo:'pct'}], ds.map(d=>({per:d.per, rec:d.rec, meta:d.meta, cumpl: d.meta ? d.rec/d.meta*100 : 0, clic:clic('recaudo','',d.per,d.per)})), ['rec','meta'])})}
  <div class="grid2">
    ${cardGraf('dh-acuerdos', 'Acuerdos por mes', 'Logrados en el mes y cuántos de ellos ya están pagados completos', `${grafBarras(acMes, {alto:220, fmt:v=>num(v), mi:40})}${leyenda([['Acuerdos logrados', COL.menta], ['Pagados completos', COL.azul]])}`,
      {ic:'acuerdo', anim:'flota', c:'menta', ayuda:CLICM,
       datos:porMes([{k:'n', t:'Acuerdos logrados', num:1, tipo:'num'}, {k:'cum', t:'Pagados completos', num:1, tipo:'num'}, {k:'inc', t:'Incumplidos', num:1, tipo:'num'}, {k:'valor', t:'Valor acordado', num:1, tipo:'money'}],
         ds.map(d=>({per:d.per, n:d.acs.length, cum:d.acs.filter(x=>x.estado==='CUMPLIDO').length, inc:d.acs.filter(x=>x.estado==='INCUMPLIDO').length, valor:sum(d.acs, valorLogrado), clic:clic('acuerdos','',d.per,d.per)})), ['n','cum','inc','valor'])})}
    ${cardGraf('dh-gestiones', 'Gestiones y contacto directo', conResumen ? 'Por mes · los meses cerrados salen del resumen mensual' : 'Por mes', `${grafLineas([{nombre:'Gestiones', c:COL.menta, pts:ds.map(d=>d.gest), area:true, vivo:true}, {nombre:'Contacto directo', c:COL.azul, pts:ds.map(d=>d.dir)}], etq, {alto:220, fmt:v=>num(v), mi:44, onclick:i=>clic('gestiones','',meses[i],meses[i]), onclickPto:(i, k)=>clic('gestiones', k ? 'directo' : '', meses[i], meses[i])})}${leyenda([['Gestiones', COL.menta], ['Contacto directo', COL.azul]])}`,
      {ic:'telefono', anim:'balanceo', c:'azul', ayuda:'Clic en un punto para ver las gestiones o los contactos directos de ese mes',
       datos:porMes([{k:'gest', t:'Gestiones', num:1, tipo:'num'}, {k:'dir', t:'Contacto directo', num:1, tipo:'num'}, {k:'pc', t:'Contactabilidad', num:1, tipo:'pct'}, {k:'fuente', t:'Fuente'}],
         ds.map(d=>({per:d.per, gest:d.gest, dir:d.dir, pc: d.gest ? d.dir/d.gest*100 : 0, fuente: d.resumen ? 'Resumen mensual' : 'Detalle', clic:clic('gestiones','',d.per,d.per)})), ['gest','dir'])})}
  </div>
  <div class="grid3">
    ${cardGraf('dh-promesas', 'Promesas por mes', desdeDet ? `Registradas y cuántas se cumplieron (total o en parte) · registro desde el ${fecha(inicio)}` : 'Sin registro de promesas en el período', `${grafBarras(prMes, {alto:200, fmt:v=>num(v), mi:40})}${leyenda([['Promesas', COL.menta], ['Cumplidas, total o en parte', COL.azul]])}`,
      {ic:'calendario', anim:'late', c:'marca', ayuda:CLICM,
       datos:porMes([{k:'v', t:'Promesas', num:1, tipo:'num'}, ...EST_PRO.map(([k, l])=>({k, t:l, num:1, tipo:'num'})), {k:'reg', t:'Registro'}], ds.map((d, i)=>({per:d.per, v:prMes[i].v, ...Object.fromEntries(EST_PRO.map(([k])=>[k, (d.proms||[]).filter(p=>p.estado===k).length])), reg: d.proms === null ? 'Sin registro' : d.parcial ? 'Parcial' : 'Completo', clic:clic('promesas','',d.per,d.per)})), ['v', ...EST_PRO.map(([k])=>k)])})}
    ${cardGraf('dh-tipif', 'Tipificaciones de contacto', desdeDet ? `Gestiones con detalle (registro desde el ${fecha(inicio)})` : 'Sin detalle en el período', donaConteo(porCont, `<b style="font-size:22px">${num(gsTodas.length)}</b><div class="mini">gestiones</div>`, 'Sin gestiones con detalle'),
      {ic:'telefono', anim:'balanceo', c:'azul', ayuda:'Clic en una porción para ver esas gestiones', datos:datosConteo(porCont, 'Tipificación', 'Gestiones', gsTodas.length, x=>x.onclick, gsTodas)})}
    ${cardGraf('dh-acest', 'Acuerdos cumplidos e incumplidos', 'Estado de hoy de los acuerdos del período', donaConteo(estAc, `<b style="font-size:22px">${num(acsTodos.length)}</b><div class="mini">acuerdos</div>`, 'Sin acuerdos'),
      {ic:'acuerdo', anim:'flota', c:'menta', ayuda:'Clic en una porción para ver esos acuerdos', datos:{...datosConteo(estAc, 'Estado', 'Acuerdos', acsTodos.length, x=>x.onclick), totales:['v','pc']}})}
  </div>`;
}

/* ================================================================ PRODUCTIVIDAD */
VISTAS.productividad = function(){
  const per = PER_ACTUAL, prevP = periodosAnteriores(1)[0];
  if(SES.rol==='asesor') return vistaMiDashboard();                      // Mi dashboard del asesor (mes e histórico, 2026-10-22)
  const cId = SES.rol==='coordinador' ? SES.casa : null;
  const ases = S.usuarios.filter(u=>u.rol==='asesor' && (!cId || u.casa===cId));
  const filas = ases.map(u=>{ const p = productividad(u.id), ant = S.prodHist[prevP]?.[u.id], mt = metaAsesor(u.id);
    return {id:u.id, nombre:u.nombre + (activo(u) ? '' : ' (desactivado)'), casa:casa(u.casa).nombre, ...p, ant:ant?.gestiones||0, metaG:mt.gestDia, metaR:mt.recaudo, pctMeta: mt.recaudo ? p.recaudo/mt.recaudo*100 : 0}; });
  head('Productividad', `${mesNombre(per)} · ${cId ? esc(casa(cId).nombre) : 'todas las casas'}`);
  const tot = {g:sum(filas,f=>f.gestiones), d:sum(filas,f=>f.directos), e:sum(filas,f=>f.efectivos), r:sum(filas,f=>f.recaudo), a:sum(filas,f=>f.acuerdos)};
  const top = [...filas].sort((a,b)=>b.recaudo-a.recaudo);
  return `<div class="kpis k5">
    ${kpi(0,'Gestiones', cuenta(tot.g,'num'), `${ases.length} asesores`, {ic:'telefono', click:`verIndicador('gestiones','${jsq(cId ? 'casa:'+cId : 'todos')}','mes')`})}
    ${kpi(1,'Contactabilidad', `<span data-cuenta="${tot.g?tot.d/tot.g*100:0}" data-fmt="pct">${pct(tot.g?tot.d/tot.g*100:0)}</span>`, `${num(tot.d)} contactos directos`, {ic:'persona', c:'var(--azul)', w:tot.g?tot.d/tot.g*100:0, click:`verIndicador('directos','${jsq(cId ? 'casa:'+cId : 'todos')}','mes')`})}
    ${kpi(2,'Efectividad', `<span data-cuenta="${tot.d?tot.e/tot.d*100:0}" data-fmt="pct">${pct(tot.d?tot.e/tot.d*100:0)}</span>`, 'sin contar confirmaciones dos veces', {ic:'diana', w:tot.d?tot.e/tot.d*100:0})}
    ${kpi(3,'Acuerdos del mes', cuenta(tot.a,'num'), money(sum(filas,f=>f.valorAcuerdos)), {ic:'acuerdo', click:`verIndicador('acuerdos','${jsq(cId ? 'casa:'+cId : 'todos')}','mes')`})}
    ${kpi(4,'Recaudo de su cartera', cuenta(tot.r), 'pagos del mes', {ic:'recaudo', click:`verIndicador('recaudo','${jsq(cId ? 'casa:'+cId : 'todos')}','mes')`})}
  </div>
  <div class="g-12">
    ${card('Ranking por recaudo', 'Mes en curso · cumplimiento de la meta de cada asesor', grafBarrasH(top.slice(0,8).map((f,i)=>({l:f.nombre, v:f.recaudo, c:i<3?COL.menta:COL.azul, onclick:`verIndicador('recaudo','${jsq(f.id)}','mes')`,
      extra:`${f.metaR ? pct(f.pctMeta,0)+' de '+money(f.metaR) : 'sin meta'} · ${num(f.gestiones)} gestiones`}))))}
    ${card('Detalle por asesor', 'Contactabilidad = contacto directo ÷ gestiones · efectividad = contacto efectivo ÷ directo', tablaX('prodAse', [
      {k:'nombre', t:'Asesor', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'casa', t:'Casa'}, {k:'gestiones', t:'Gestiones', num:1, tipo:'num'},
      {k:'ant', t:'Gestiones mes anterior', num:1, tipo:'num'}, {k:'titulares', t:'Titulares tocados', num:1, tipo:'num'},
      {k:'contactabilidad', t:'Contactabilidad', num:1, tipo:'pct'}, {k:'efectividad', t:'Efectividad', num:1, tipo:'pct'},
      {k:'acuerdos', t:'Acuerdos', num:1, tipo:'num'}, {k:'recaudo', t:'Recaudo', num:1, tipo:'money'},
      {k:'metaR', t:'Meta de recaudo del mes', num:1, tipo:'money'}, {k:'pctMeta', t:'% de la meta', num:1, tipo:'pct'}, {k:'metaG', t:'Meta de gestiones diarias', num:1, tipo:'num'}],
      filas, {totales:['gestiones','acuerdos','recaudo','metaR'], click:f=>`verIndicador('gestiones','${jsq(f.id)}','mes')`}), {flush:true})}
  </div>
  ${!cId ? card('Casas frente a su meta', 'Recaudo del mes y cumplimiento de la meta de cada casa', grafBarrasH(S.casas.map(c=>({c, r:recaudoPeriodo(per, p=>p.casa===c.id), m:metaDe(per, c.id)})).sort((a,b)=>b.r-a.r)
    .map((x,i)=>({l:x.c.nombre, v:x.r, c:i<3?COL.menta:COL.azul, extra: x.m ? `${pct(x.r/x.m*100,0)} de ${money(x.m)}` : 'sin meta de recaudo'})))) : ''}
  ${tarjetaMetas(ases)}`;
};

/* ================================================================ POLÍTICAS DE CONDONACIÓN */
VISTAS.politicas = function(){
  const P = S.politica, A = S.atrib, editable = SES.rol==='direccion' || SES.rol==='admin';
  head('Condonación y atribuciones', 'Tabla de política del mes y cuánto puede aprobar cada cargo en línea',
    editable ? `<button class="btn btn-sm" onclick="guardarPolitica()">${svg('check')} Guardar política</button>` : '');
  const capT = ['Hasta '+money(P.tramosCap[0]), money(P.tramosCap[0])+' a '+money(P.tramosCap[1]), 'Más de '+money(P.tramosCap[1])];
  /* impacto: negociaciones de octubre que quedarían en línea para un asesor */
  const vivas = S.obligaciones.filter(enMarcador), muestra = vivas.slice(0, 600);
  const enLinea = muestra.filter(o=>descuentoMaxPolitica(o,'TOTAL',1) <= A.asesor).length;
  return `<div class="alerta ${P.activa?'al-menta':'al-fucsia'}">${svg(P.activa?'check':'alerta')}<div><b>Política ${P.activa?'activa':'apagada'} para ${mesNombre(PER_ACTUAL)}</b><p>${P.activa ? 'Los asesores negocian con esta tabla. Lo que la supera va a comité.' : 'Con la política apagada nadie puede condonar en línea: toda negociación con descuento va a comité.'}</p></div>
    ${editable?`<button class="btn ${P.activa?'btn-sec':''} btn-sm" style="margin-left:auto" onclick="S.politica.activa=!S.politica.activa;auditar(SES.id,'Política',S.politica.activa?'Política encendida':'Política apagada');guardar();render()">${P.activa?'Apagar':'Encender'}</button>`:''}</div>
  <div class="g-21">
    ${card('Descuento máximo de política (pago total)', 'Por franja de mora y tramo de capital · % sobre el saldo de capital', `<div class="tbl-wrap"><table class="t"><thead><tr><th>Franja de mora</th>${capT.map(t=>`<th class="num">${t}</th>`).join('')}</tr></thead><tbody>
      ${FRANJAS.map((f,i)=>`<tr class="anim" style="--i:${i}"><td><b>${f.nombre}</b></td>${P.matriz[i].map((v,j)=>`<td class="num">${editable?`<input class="inp num pol" data-i="${i}" data-j="${j}" value="${v}" style="max-width:90px;display:inline-block;padding:6px 10px" type="number" min="0" max="100">`:pct(v,0)}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
      <div class="form-g" style="margin-top:16px">
        ${[['TOTAL','Pago total'],['C6','Cuotas hasta 6'],['C12','Cuotas 7 a 12'],['C24','Cuotas 13 a 24']].map(([k,t])=>`<div class="campo"><label>${t} · factor</label><input class="inp num polf" data-k="${k}" type="number" step="0.05" min="0" max="1" value="${P.factor[k]}" ${editable?'':'disabled'}></div>`).join('')}
      </div><p class="mini" style="margin-top:10px">El descuento máximo de una negociación a cuotas = tabla × factor. Los abonos no tienen descuento.</p>`, {flush:false})}
    ${card('Atribuciones por cargo', 'Hasta qué % de descuento aprueba cada cargo sin escalar', `
      ${[['asesor','Asesor de cobranza','telefono'],['coordinador','Coordinador de casa','comite'],['direccion','Dirección de cobranza','diana']].map(([k,t,ic],i)=>`<div style="margin-bottom:18px"><div class="fila-sp"><span class="fila" style="gap:8px">${svg(ic,16)} <b>${t}</b></span><b class="dato" id="atv-${k}">${k==='direccion'?'Sin tope':pct(A[k],0)}</b></div>
        ${k==='direccion' ? `<div class="mini" style="margin-top:6px">Decide todo lo que supera la política o las demás atribuciones (comité).</div>` : `<input type="range" class="rango" min="0" max="80" step="1" value="${A[k]}" ${editable?'':'disabled'} oninput="$('#atv-${k}').textContent=this.value+' %';S.atrib.${k}=+this.value">`}</div>`).join('')}
      <div class="alerta al-azul" style="margin:6px 0 0">${svg('info')}<div><b>Nunca por encima de la política</b><p>Aunque el cargo tenga atribución, si el descuento supera la tabla va a comité de dirección. Hoy, ${pct(enLinea/muestra.length*100)} de los pagos totales posibles quedan dentro de la atribución del asesor.</p></div></div>
      <div class="alerta al-menta" style="margin:12px 0 0">${svg('sms')}<div><b>SMS promo salta la tabla</b><p>Si el titular paga el valor exacto de una campaña vigente, el acuerdo se crea directo, sin escalar. Fuera de la vigencia vuelve la política.</p></div></div>`)}
  </div>
  ${tarjetaDesagregado(editable)}
  ${tarjetaAlertas(editable)}
  ${tarjetaReglas(editable)}
  ${tarjetaOferta(editable)}
  ${tarjetaGuiones(editable)}
  ${tarjetaCuentasBancarias()}`;
};
/** Pago desagregado (la directora, 07/11): % de honorarios de cada casa e IVA. Solo lo cambia la dirección o el administrador. */
function tarjetaDesagregado(editable){
  const D = desg(), ej = desglosar(800000, 25, D.iva);
  return card('Pago desagregado', 'Lo que paga el titular = solución para la empresa + honorarios de la casa + IVA sobre los honorarios', `
    <div class="alerta ${D.activo?'al-menta':'al-azul'}" style="margin:0 0 14px">${svg('balanza')}<div><b>${D.activo ? 'Activo' : 'Apagado: el titular paga solo la solución'}</b><p>Ejemplo con honorarios del 25 %: solución ${money(ej.sol)} + honorarios ${money(ej.hon)} + IVA ${money(ej.iva)} = el titular paga <b>${money(ej.total)}</b>. La política y la condonación se miden sobre la solución.</p></div>
      ${editable?`<button class="btn ${D.activo?'btn-sec':''} btn-sm" style="margin-left:auto" onclick="desg().activo=!desg().activo;auditar(SES.id,'Pago desagregado',desg().activo?'Encendido':'Apagado');guardar();render()">${D.activo?'Apagar':'Encender'}</button>`:''}</div>
    <div class="form-g">
      <div class="campo"><label>IVA sobre los honorarios (%)</label><input class="inp num" id="dgIva" type="number" min="0" max="100" step="1" value="${D.iva}" ${editable?'':'disabled'}></div>
      ${S.casas.map(c=>`<div class="campo"><label>Honorarios · ${esc(c.nombre)} (%)</label><input class="inp num dgHon" data-c="${c.id}" type="number" min="0" max="100" step="0.5" value="${+c.comision || 0}" ${editable?'':'disabled'}></div>`).join('')}
    </div>
    <p class="mini" style="margin-top:10px">Cada acuerdo guarda el % con que se pactó: un cambio aplica a los acuerdos nuevos y a los pagos sin acuerdo.</p>
    ${editable?`<button class="btn btn-sm" style="margin-top:10px" onclick="guardarDesagregado()">${svg('check')} Guardar honorarios e IVA</button>`:''}`);
}
function guardarDesagregado(){
  const D = desg(), antes = S.casas.map(c=>`${c.id} ${c.comision}`).join(', ') + ` · IVA ${D.iva}`;
  D.iva = clamp(+$('#dgIva').value || 0, 0, 100);
  $$('.dgHon').forEach(i=>{ const c = S.casas.find(x=>x.id===i.dataset.c); if(c) c.comision = clamp(+i.value || 0, 0, 100); });
  auditar(SES.id, 'Pago desagregado', `Antes: ${antes} · ahora: ${S.casas.map(c=>`${c.id} ${c.comision}`).join(', ')} · IVA ${D.iva}`);
  indexar(); guardar(); render(); toast('ok','Honorarios e IVA guardados','Aplican a los acuerdos nuevos');
}
function guardarPolitica(){
  $$('.pol').forEach(i=>{ S.politica.matriz[+i.dataset.i][+i.dataset.j] = clamp(+i.value||0, 0, 100); });
  $$('.polf').forEach(i=>{ S.politica.factor[i.dataset.k] = clamp(+i.value||0, 0, 1); });
  auditar(SES.id, 'Política de condonación', `Tabla actualizada · atribuciones asesor ${S.atrib.asesor} %, coordinador ${S.atrib.coordinador} %`);
  guardar(); render(); toast('ok','Política guardada','Aplica desde ya a todas las negociaciones');
}

/* ================================================================ CAMPAÑAS SMS PROMO */
/* SMS promo: solo la dirección y UNA persona autorizada por ella cargan campañas (la directora, p26) */
const puedePromo = () => SES.rol==='direccion' || (!!cfg().promo.autorizado && SES.id===cfg().promo.autorizado);
VISTAS.campanas = function(){
  const hoy = iso(HOY), puede = puedePromo();
  head('Campañas SMS promo', 'Valor especial por tiempo limitado: si el titular paga ese valor dentro de la vigencia, el acuerdo pasa directo',
    puede ? `<button class="btn btn-sm" onclick="modalCampana()">${svg('mas')} Nueva campaña</button>` : '');
  return `<div class="alerta al-azul">${svg('candado')}<div><b>Tipificación restringida</b><p>Solo la dirección y la persona que ella autoriza${cfg().promo.autorizado ? ` (${esc(usr(cfg().promo.autorizado).nombre)})` : ''} cargan campañas. El asesor ve la promoción en la ficha del titular, pero no puede crearla ni cambiar su valor.</p></div></div>` +
  S.campanas.slice().sort((a,b)=>b.desde.localeCompare(a.desde)).map((c,i)=>{
    const ids = new Set(c.items.map(x=>x.ob)), pagos = S.pagos.filter(p=>ids.has(p.ob) && p.fecha>=c.desde && p.fecha<=c.hasta), conv = unico(pagos.map(p=>p.ob)).length;
    const vig = c.desde<=hoy && c.hasta>=hoy;
    return card(esc(c.nombre), `${c.id} · del ${fecha(c.desde)} al ${fecha(c.hasta)} · cargada por ${esc(usr(c.u).nombre)}`, `
      <div class="kpis k4" style="margin-bottom:12px">
        ${kpi(i*4,'Obligaciones', cuenta(c.items.length,'num'), `${c.descPct} % de descuento promedio`, {ic:'sms'})}
        ${kpi(i*4+1,'Valor promocional', cuenta(sum(c.items,x=>x.valor)), 'si todos pagan', {ic:'diana', c:'var(--azul)'})}
        ${kpi(i*4+2,'Pagaron', cuenta(conv,'num'), `${pct(conv/c.items.length*100)} de conversión`, {ic:'check', w:conv/c.items.length*100})}
        ${kpi(i*4+3,'Recaudado', cuenta(sum(pagos,p=>p.valor)), 'dentro de la vigencia', {ic:'recaudo'})}
      </div>
      <div class="dt" style="font-family:var(--f-dato);font-size:12.5px"><span class="ante">Mensaje</span><div style="margin-top:6px">${esc(c.mensaje)}</div></div>`,
      {acc:`<span class="bdg ${vig?'bdg-menta vivo':'bdg-gris'}">${vig?'Vigente':'Vencida'}</span>${c.extensiones?.length?`<span class="bdg bdg-azul">extendida</span>`:''}${puede ? `<button class="btn btn-sec btn-xs" onclick="modalExtenderCampana('${jsq(c.id)}')">${svg('calendario')} Extender</button>` : ''}<button class="btn btn-sec btn-xs" onclick="verDatosCampana('${jsq(c.id)}')">${svg('ojo')} Ver datos</button>`});
  }).join('');
};
function verDatosCampana(id){
  const c = S.campanas.find(x=>x.id===id);
  verDatos(`Campaña ${c.id}`, [{k:'ob', t:'Obligación'}, {k:'nombre', t:'Titular'}, {k:'ced', t:'Cédula'}, {k:'saldo', t:'Saldo actual', num:1, tipo:'money'}, {k:'valor', t:'Valor promo', num:1, tipo:'money'}, {k:'pago', t:'Pagó en vigencia', num:1, tipo:'money'}, {k:'casaN', t:'Casa'}],
    c.items.map(it=>{ const o = ob(it.ob); return {ob:it.ob, ced:o.ced, nombre:tit(o.ced).nombre, saldo:o.saldo, valor:it.valor, pago:sum(S.pagos.filter(p=>p.ob===it.ob && p.fecha>=c.desde && p.fecha<=c.hasta),p=>p.valor), casaN:casa(S.asig[it.ob]?.casa).nombre}; }),
    {click:f=>`cerrarModal();verTitular('${jsq(f.ced)}')`, totales:['saldo','valor','pago']});
}
function modalCampana(){
  R._campItems = null;
  modal(`<div class="modal-h"><div><h3>Nueva campaña SMS promo</h3><p>Se calcula el valor promocional de cada obligación del segmento</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo span2"><label>Nombre</label><input class="inp" id="cpN" value="Promo fin de mes: cancele con descuento"></div>
      <div class="campo"><label>Franja de mora</label><select class="inp" id="cpF"><option value="">Todas</option>${FRANJAS.map(f=>`<option value="${f.id}">${f.nombre}</option>`).join('')}</select></div>
      <div class="campo"><label>Portafolio</label><select class="inp" id="cpP"><option value="">Todos</option>${S.portafolios.map(p=>`<option value="${p.id}">${esc(p.banco)}</option>`).join('')}</select></div>
      <div class="campo"><label>Descuento sobre el saldo</label><input class="inp num" id="cpD" type="number" value="50" min="5" max="90"></div>
      <div class="campo"><label>Vigente hasta</label><input class="inp" id="cpH" type="date" value="${sumarHabiles(iso(HOY),8)}"></div>
      <div class="campo span2"><label>O carga un archivo con el valor de cada obligación (CSV: obligación;valor)</label>
        <div class="fila" style="gap:8px;flex-wrap:wrap"><input class="inp" type="file" id="cpArch" accept=".csv,.txt" onchange="leerArchivoCampana(this)" style="flex:1;min-width:220px"><button type="button" class="btn btn-sec btn-sm" onclick="plantillaCampana()">${svg('descargar')} Plantilla</button></div>
        <div id="cpArchRes" class="mini" style="margin-top:6px">${R._campItems ? `Archivo listo: ${R._campItems.length} obligaciones` : 'Si cargas un archivo, se usan sus valores en vez del segmento y el descuento.'}</div></div>
      <div class="campo span2"><label>Mensaje (usa {VALOR}, {BANCO}, {REF})</label><textarea class="inp" id="cpM">${esc(CONFIG.empresa.split(' ')[0])}: paga solo {VALOR} y cancela tu obligación con {BANCO}. Oferta por tiempo limitado. Ref. {REF}</textarea></div>
    </div><p class="mini" style="margin-top:10px">La campaña toma la cartera de toda la empresa que cumpla el segmento (la carga la dirección o la persona que ella autoriza).</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="crearCampana()">${svg('sms')} Cargar campaña</button></div>`);
}
function crearCampana(){
  if(!puedePromo()) return toast('err','Sin permiso','Solo la dirección y la persona autorizada cargan campañas SMS promo.');
  if(R._campItems) return crearCampanaArchivo();
  const f = $('#cpF').value, p = $('#cpP').value, d = clamp(+$('#cpD').value||0, 5, 90), hasta = $('#cpH').value;
  const objetivo = S.obligaciones.filter(o=>enMarcador(o) && !acuerdoVigente(o.id) && (!f || franjaDe(o).id===f) && (!p || o.port===p)).slice(0, 400);
  if(!objetivo.length) return toast('err','El segmento no tiene obligaciones');
  const id = 'CMP-'+Date.now().toString(36).toUpperCase().slice(-6);
  S.campanas.push({id, nombre:$('#cpN').value.trim()||'Campaña', desde:iso(HOY), hasta, descPct:d, u:SES.id, ts:ahora(), mensaje:$('#cpM').value.trim(), items:objetivo.map(o=>({ob:o.id, valor:Math.round(o.saldo*(1-d/100)/1000)*1000}))});
  auditar(SES.id, 'Campaña SMS', `${id} cargada con ${objetivo.length} obligaciones al ${d} %`); guardar(); cerrarModal(); render();
  toast('ok','Campaña cargada', `${num(objetivo.length)} obligaciones con valor promocional`);
}

/* ================================================================ USUARIOS Y CASAS */
VISTAS.usuarios = function(){
  /* fase 5.7: la directora (p19) "estos son sus accesos… crearles sus asesores": la casa administra a sus asesores */
  const coord = SES.rol==='coordinador', puede = ['direccion','admin','coordinador'].includes(SES.rol);
  const lista = S.usuarios.filter(u=>!coord || u.casa===SES.casa);
  head(coord ? 'Asesores de la casa' : 'Usuarios y casas', coord ? `${esc(casa(SES.casa).nombre)} · crea, activa o desactiva a tus asesores` : 'Quién entra, con qué perfil y a qué casa pertenece',
    puede ? `<button class="btn btn-sm" onclick="modalNuevoUsuario()">${svg('mas')} ${coord?'Nuevo asesor':'Nuevo usuario'}</button>` : '');
  const tabla = card(coord ? 'Asesores' : 'Usuarios', 'Un usuario desactivado no puede entrar; su historial se conserva', tablaX('usuarios', [
      {k:'nombre', t:'Nombre', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'usuario', t:'Usuario'}, {k:'doc', t:'Cédula', txt:f=>f.doc || '—'}, {k:'rolN', t:'Perfil'}, {k:'casaN', t:'Casa'}, {k:'cargaN', t:'Obligaciones', num:1, tipo:'num'},
      {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${f.activo?'bdg-menta':'bdg-gris'}">${f.estadoN}</span>`},
      {k:'acc', t:'', noXl:1, html:f=>f.editable ? `<div class="fila" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-sec btn-xs" onclick="event.stopPropagation();modalCedulaUsuario('${jsq(f.id)}')">Cédula</button><button class="btn btn-sec btn-xs" onclick="event.stopPropagation();cambiarActivo('${jsq(f.id)}')">${f.activo?'Desactivar':'Activar'}</button></div>` : ''}],
    lista.map(u=>({id:u.id, nombre:u.nombre, usuario:u.usuario, doc:u.doc || '', rolN:ROLES[u.rol].nombre, casaN:casa(u.casa)?.nombre||'—', cargaN:Object.values(S.asig).filter(a=>a.asesor===u.id).length,
      activo:activo(u), estadoN:activo(u)?'Activo':'Desactivado', editable: puedeEditarUsuario(u)}))), {flush:true});
  if(coord) return tabla;
  return `<div class="grid2">${card('Casas de cobranza', 'Honorarios sobre la solución del recaudo (más IVA)', tablaX('casas', [{k:'nombre', t:'Casa', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'tipo', t:'Tipo'}, {k:'enfoque', t:'Enfoque'}, {k:'comision', t:'Honorarios', num:1, txt:f=>f.comision+' %'}, {k:'participacion', t:'Participación en el reparto', num:1, txt:f=>f.participacion? f.participacion+' %':'—'}], S.casas), {flush:true})}
    ${card('Perfiles', 'Cada perfil ve solo lo suyo', Object.entries(ROLES).map(([k,r],i)=>`<div class="item" style="--i:${i}"><div class="item-ic">${svg(r.ic)}</div><div class="item-b"><b>${r.nombre}</b><p>${num(S.usuarios.filter(u=>u.rol===k && activo(u)).length)} usuario(s) activo(s)</p></div></div>`).join(''))}</div>
    ${tabla}`;
};
const puedeEditarUsuario = u => u.id!==SES.id && u.rol!=='direccion' && (SES.rol==='direccion' || SES.rol==='admin' || (SES.rol==='coordinador' && u.rol==='asesor' && u.casa===SES.casa));
function modalNuevoUsuario(){
  const coord = SES.rol==='coordinador', roles = coord ? ['asesor'] : ['asesor','coordinador','recaudo'];
  modal(`<div class="modal-h"><div><h3>${coord?'Nuevo asesor':'Nuevo usuario'}</h3><p>Se crea con una clave de demostración que se muestra una sola vez</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo span2"><label>Nombre completo *</label><input class="inp" id="nuN" placeholder="Nombre y apellidos"></div>
      <div class="campo"><label>Usuario *</label><input class="inp" id="nuU" placeholder="ej.: ase.atl4"></div>
      <div class="campo"><label>Cédula (obligatoria para asesores)</label><input class="inp" id="nuD" inputmode="numeric" placeholder="Solo números"></div>
      <div class="campo"><label>Perfil</label><select class="inp" id="nuR" ${coord?'disabled':''}>${roles.map(r=>`<option value="${r}">${ROLES[r].nombre}</option>`).join('')}</select></div>
      <div class="campo span2"><label>Casa</label><select class="inp" id="nuC" ${coord?'disabled':''}>${S.casas.map(c=>`<option value="${c.id}" ${coord&&c.id===SES.casa?'selected':''}>${esc(c.nombre)}</option>`).join('')}</select></div></div></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="crearUsuario()">${svg('check')} Crear</button></div>`);
}
function crearUsuario(){
  if(!['direccion','admin','coordinador'].includes(SES.rol)) return toast('err','Sin permiso');
  const coord = SES.rol==='coordinador', nombre = $('#nuN').value.trim().replace(/\s+/g,' '), usuario = $('#nuU').value.trim().toLowerCase();
  const rol = coord ? 'asesor' : $('#nuR').value, casaId = coord ? SES.casa : $('#nuC').value;
  if(nombre.length < 5) return toast('err','Escribe el nombre completo');
  if(!/^[a-z0-9.]{3,20}$/.test(usuario)) return toast('err','Usuario no válido','De 3 a 20 caracteres: letras minúsculas, números o punto.');
  if(S.usuarios.some(u=>u.usuario===usuario)) return toast('err','Ese usuario ya existe');
  const doc = ($('#nuD')?.value || '').replace(/[.\s-]/g,''), errDoc = validarDocUsuario(doc, null, rol);
  if(errDoc) return toast('err', 'Cédula no válida', errDoc);
  if(!['asesor','coordinador','recaudo'].includes(rol) || (coord && rol!=='asesor')) return toast('err','Perfil no permitido');
  const n = Math.max(...S.usuarios.map(u=>+String(u.id).replace(/\D/g,'')||0)) + 1, id = 'U'+String(n).padStart(2,'0');
  const clave = 'Demo' + String(1000 + Math.floor(Math.random()*9000));
  S.usuarios.push({id, usuario, clave, nombre, rol, casa:casaId, ...(doc ? {doc} : {}), cargo: rol==='asesor' ? 'Asesor de cobranza' : rol==='coordinador' ? 'Coordinador de casa' : 'Analista de recaudo', activo:true, creadoPor:SES.id, creadoTs:ahora()});
  auditar(SES.id, 'Usuario creado', `${nombre} (${usuario}) · ${ROLES[rol].nombre} · ${casa(casaId).nombre}`); indexar(); guardar();
  modal(`<div class="modal-h"><div><h3>Usuario creado</h3><p>${esc(nombre)} · ${ROLES[rol].nombre} · ${esc(casa(casaId).nombre)}</p></div><button class="btn-ic" onclick="cerrarModal();render()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><p>Entrega estos datos al usuario. La clave no se vuelve a mostrar.</p><div class="dl" style="margin-top:10px"><div class="dt"><div class="dt-l">Usuario</div><div class="dt-v">${esc(usuario)}</div></div><div class="dt"><div class="dt-l">Clave de demostración</div><div class="dt-v">${clave}</div></div></div>
      <p class="mini" style="margin-top:8px">En la versión real, el usuario cambia la clave en su primer ingreso.</p></div>
    <div class="modal-f"><button class="btn" onclick="cerrarModal();render()">Listo</button></div>`);
}
/** Cédula de un usuario: obligatoria para asesores (el cargue de asignación los identifica por ella) y única. */
function validarDocUsuario(doc, id, rol){
  if(!doc) return rol === 'asesor' ? 'La cédula es obligatoria para los asesores: el cargue de asignación los identifica por ella.' : '';
  if(!/^\d{5,12}$/.test(doc)) return 'Escribe de 5 a 12 dígitos, sin puntos.';
  const otro = S.usuarios.find(u=>u.id !== id && String(u.doc || '') === doc); if(otro) return `Esa cédula ya la tiene ${otro.nombre}.`;
  return '';
}
function modalCedulaUsuario(id){
  const u = usr(id); if(!u?.id || !puedeEditarUsuario(u)) return toast('err','Sin permiso');
  modal(`<div class="modal-h"><div><h3>Cédula de ${esc(u.nombre)}</h3><p>${ROLES[u.rol].nombre} · ${esc(casa(u.casa).nombre)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="campo"><label>Cédula${u.rol==='asesor' ? ' *' : ''}</label><input class="inp" id="cdU" inputmode="numeric" value="${esc(u.doc || '')}" placeholder="Solo números"></div>
      <p class="mini" style="margin-top:8px">El cargue de asignación identifica al asesor por su cédula.</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarCedulaUsuario('${jsq(id)}')">${svg('check')} Guardar</button></div>`);
}
function guardarCedulaUsuario(id){
  const u = S.usuarios.find(x=>x.id === id); if(!u || !puedeEditarUsuario(u)) return toast('err','Sin permiso');
  const doc = ($('#cdU').value || '').replace(/[.\s-]/g,''), e = validarDocUsuario(doc, id, u.rol); if(e) return toast('err','Cédula no válida', e);
  const antes = u.doc || ''; if(doc) u.doc = doc; else delete u.doc;
  auditar(SES.id, 'Cédula de usuario', `${u.nombre}: ${antes || '(vacía)'} → ${doc || '(vacía)'}`); indexar(); guardar(); cerrarModal(); render(); toast('ok','Cédula guardada');
}
function cambiarActivo(id){
  const u = usr(id); if(!u || !puedeEditarUsuario(u)) return toast('err','Sin permiso');
  if(activo(u)){
    const n = Object.entries(S.asig).filter(([k,a])=>a.asesor===u.id && ob(k) && (enMarcador(ob(k)) || ob(k).estado==='ACUERDO')).length;
    if(n) return toast('err','Primero reasigna su cartera', `${u.nombre} tiene ${num(n)} obligación(es) vivas o con acuerdo. Usa la reasignación masiva en "${SES.rol==='coordinador'?'Asignación de asesores':'Reparto a casas'}".`);
    u.activo = false; auditar(SES.id, 'Usuario desactivado', `${u.nombre} (${u.usuario})`);
  } else { u.activo = true; auditar(SES.id, 'Usuario activado', `${u.nombre} (${u.usuario})`); }
  guardar(); render(); toast('ok', activo(u) ? 'Usuario activado' : 'Usuario desactivado', u.nombre);
}

/* ---------------------------------------------------------------- reparto interno de la casa (fase 5.7)
   La directora (p19): "¿cómo va a asignar su cartera a sus usuarios?". El coordinador reparte la cartera de su casa entre
   los asesores que elija, equilibrando el saldo. SUPUESTO: lo que tiene acuerdo vigente se queda con quien lo logró. */
function modalRepartoCasa(){
  const ases = asesoresDe(SES.casa);
  modal(`<div class="modal-h"><div><h3>Repartir la cartera de la casa</h3><p>${esc(casa(SES.casa).nombre)} · se equilibra el saldo entre los asesores elegidos</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="ante" style="margin-bottom:8px">Asesores que reciben cartera</div>
      ${ases.map(u=>`<label class="tx-chk" style="display:flex;margin-bottom:6px"><input type="checkbox" class="rcA" value="${u.id}" checked> ${esc(u.nombre)} · hoy ${num(Object.values(S.asig).filter(a=>a.asesor===u.id).length)} obligaciones</label>`).join('')}
      <label class="tx-chk" style="display:flex;margin-top:10px"><input type="checkbox" id="rcAc" checked> Mantener con su asesor lo que tiene acuerdo vigente (supuesto)</label></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="repartirCasa()">${svg('rayo')} Repartir</button></div>`);
}
function repartirCasa(){
  if(SES.rol!=='coordinador') return toast('err','Sin permiso','El reparto interno lo hace el coordinador de la casa.');
  const sel = $$('.rcA').filter(c=>c.checked).map(c=>c.value), mantener = $('#rcAc').checked;
  if(!sel.length) return toast('err','Elige al menos un asesor');
  const ids = Object.entries(S.asig).filter(([obId,a])=>a.casa===SES.casa && ob(obId) && (enMarcador(ob(obId)) || ob(obId).estado==='ACUERDO'))
    .filter(([obId])=>!(mantener && acuerdoVigente(obId)))
    .map(([obId])=>obId).sort((x,y)=>ob(y).saldo - ob(x).saldo);
  const carga = Object.fromEntries(sel.map(u=>[u, 0]));
  if(mantener) Object.entries(S.asig).forEach(([obId,a])=>{ if(a.casa===SES.casa && acuerdoVigente(obId) && carga[a.asesor] != null) carga[a.asesor] += ob(obId).saldo; });
  let movidas = 0;
  ids.forEach(obId=>{ const destino = sel.reduce((m,u)=>carga[u] < carga[m] ? u : m, sel[0]); carga[destino] += ob(obId).saldo;
    if(S.asig[obId].asesor !== destino){ const h = S.asigHist.find(h=>h.ob===obId && !h.hasta); if(h) h.hasta = iso(HOY);
      S.asig[obId] = {casa:SES.casa, asesor:destino, desde:iso(HOY)}; S.asigHist.push({ob:obId, casa:SES.casa, asesor:destino, desde:iso(HOY), hasta:null, motivo:'Reparto interno de la casa', por:SES.id}); movidas++; } });
  auditar(SES.id, 'Reparto interno de la casa', `${casa(SES.casa).nombre}: ${num(ids.length)} obligaciones repartidas entre ${sel.length} asesor(es) · ${num(movidas)} cambiaron de asesor`);
  guardar(); cerrarModal(); render(); toast('ok','Cartera repartida', `${num(movidas)} obligaciones cambiaron de asesor`);
}
VISTAS.auditoria = function(){
  head('Auditoría', 'Toda acción queda registrada con usuario, fecha y detalle');
  return card('Registro de acciones', `${num(S.audit.length)} eventos`, tablaX('audit', [{k:'ts', t:'Fecha y hora', tipo:'fechahora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, {k:'usuario', t:'Usuario'}, {k:'accion', t:'Acción'}, {k:'det', t:'Detalle'}],
    S.audit.slice().reverse().map(a=>({...a, usuario:usr(a.u).nombre}))), {flush:true});
};

/* ---------------------------------------------------------------- metas del mes por asesor (fase 2, 2026-10-17)
   Coordinador: las de su casa · dirección: todas, y la meta diaria general. Vacío = valor por defecto. */
function tarjetaMetas(ases){
  const m = cfg().metas, puede = SES.rol==='direccion' || SES.rol==='coordinador';
  if(!puede) return '';
  return card('Metas del mes por asesor', `Gestiones diarias y recaudo del mes. Vacío = por defecto (gestiones: ${num(m.gestDia)} · recaudo: meta de la casa repartida entre sus asesores)`, `
    ${SES.rol==='direccion' ? `<div class="campo" style="max-width:260px;margin-bottom:14px"><label>Meta general de gestiones diarias</label><input class="inp num" id="mtGen" type="number" min="1" max="300" value="${m.gestDia}"></div>` : ''}
    <div class="tbl-wrap"><table class="t"><thead><tr><th>Asesor</th><th>Casa</th><th class="num">Gestiones diarias</th><th class="num">Recaudo del mes</th><th class="num">Por defecto</th></tr></thead><tbody>
    ${ases.map((u,i)=>{ const p = m.ase[u.id] || {}, base = Math.round(metaDe(PER_ACTUAL, u.casa)/Math.max(1, asesoresDe(u.casa).length)/1000)*1000;
      return `<tr class="anim" style="--i:${Math.min(i,14)}"><td><b>${esc(u.nombre)}</b></td><td>${esc(casa(u.casa).nombre)}</td>
        <td class="num"><input class="inp num mtG" data-u="${u.id}" type="number" min="1" max="300" placeholder="${m.gestDia}" value="${p.g ?? ''}" style="max-width:110px;display:inline-block"></td>
        <td class="num"><input class="inp num mtR" data-u="${u.id}" placeholder="${money(base)}" value="${p.r != null ? money(p.r) : ''}" style="max-width:160px;display:inline-block"></td>
        <td class="num mini">${num(m.gestDia)} · ${money(base)}</td></tr>`; }).join('')}</tbody></table></div>
    ${SES.rol==='direccion' ? `<div class="ante" style="margin:18px 0 8px">Meta de recaudo del mes por casa · total del mes: ${money(metaDe(PER_ACTUAL))}</div>
    <div class="tbl-wrap"><table class="t"><thead><tr><th>Casa</th><th class="num">Meta del mes</th><th class="num">Por defecto</th></tr></thead><tbody>
    ${S.casas.map((c,i)=>{ const base = Math.round(metaBaseCasa(S.metas[PER_ACTUAL]||0, c.id)/1000)*1000, ov = (m.casa[PER_ACTUAL]||{})[c.id];
      return `<tr class="anim" style="--i:${Math.min(i,14)}"><td><b>${esc(c.nombre)}</b></td><td class="num"><input class="inp num mtC" data-c="${c.id}" placeholder="${money(base)}" value="${ov != null ? money(ov) : ''}" style="max-width:170px;display:inline-block"></td><td class="num mini">${money(base)}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="mini" style="margin-top:6px">Si fijas la meta de una casa, la meta total del mes pasa a ser la suma de las casas. La meta por defecto de cada asesor sale de la de su casa.</p>` : ''}
    <div class="fila" style="gap:8px;margin-top:14px;justify-content:flex-end"><button class="btn" onclick="guardarMetas()">${svg('check')} Guardar metas</button></div>`);
}
function guardarMetas(){
  /* primero se valida TODO sobre una copia; los datos solo cambian si todo es válido */
  const m = cfg().metas, nuevo = {gestDia:m.gestDia, ase:JSON.parse(JSON.stringify(m.ase))};
  const gen = $('#mtGen');
  if(gen){ const v = Number(gen.value); if(!Number.isInteger(v) || v < 1 || v > 300) return toast('err','Meta general no válida','Escribe un número entero de gestiones diarias entre 1 y 300.'); nuevo.gestDia = v; }
  for(const i of $$('.mtG')){ const u = i.dataset.u, v = i.value.trim(); nuevo.ase[u] ||= {};
    if(v===''){ delete nuevo.ase[u].g; continue; }
    const n = Number(v); if(!Number.isInteger(n) || n < 1 || n > 300) return toast('err','Meta de gestiones no válida', `Revisa la de ${usr(u).nombre}: un número entero entre 1 y 300.`);
    nuevo.ase[u].g = n; }
  for(const i of $$('.mtR')){ const u = i.dataset.u, v = i.value.trim(); nuevo.ase[u] ||= {};
    if(v===''){ delete nuevo.ase[u].r; continue; }
    if(!/^\$?\s*\d{1,3}(\.?\d{3})*$/.test(v)) return toast('err','Meta de recaudo no válida', `Revisa la de ${usr(u).nombre}: escribe pesos enteros, por ejemplo 80.000.000.`);
    const n = soloNum(v); if(!(n > 0 && n <= 100000000000)) return toast('err','Meta de recaudo no válida', `Revisa la de ${usr(u).nombre}: debe ser mayor que cero.`);
    nuevo.ase[u].r = n; }
  nuevo.casa = {...((m.casa||{})[PER_ACTUAL]||{})};
  for(const i of $$('.mtC')){ const c = i.dataset.c, v = i.value.trim();
    if(v===''){ delete nuevo.casa[c]; continue; }
    if(!/^\$?\s*\d{1,3}(\.?\d{3})*$/.test(v)) return toast('err','Meta de casa no válida', `Revisa la de ${casa(c).nombre}: escribe pesos enteros, por ejemplo 200.000.000.`);
    const n = soloNum(v); if(!(n >= 0 && n <= 1000000000000)) return toast('err','Meta de casa no válida', `Revisa la de ${casa(c).nombre}.`);
    nuevo.casa[c] = n; }
  Object.keys(nuevo.ase).forEach(u=>{ if(!Object.keys(nuevo.ase[u]).length) delete nuevo.ase[u]; });
  const casaAntes = JSON.stringify((m.casa||{})[PER_ACTUAL]||{});
  m.gestDia = nuevo.gestDia; m.ase = nuevo.ase; m.casa = {...(m.casa||{}), [PER_ACTUAL]: nuevo.casa};
  if(JSON.stringify(nuevo.casa) !== casaAntes) auditar(SES.id, 'Metas por casa', `${mesNombre(PER_ACTUAL)}: ${Object.entries(nuevo.casa).map(([c,v])=>casa(c).nombre+' '+money(v)).join(' · ') || 'todas por defecto'}`);
  auditar(SES.id, 'Metas del mes', `${Object.keys(m.ase).length} asesor(es) con meta propia · meta diaria general ${m.gestDia}`);
  guardar(); render(); toast('ok','Metas guardadas','Se ven en la jornada, el ranking y el Excel de productividad');
}

/* ---------------------------------------------------------------- política de alertas (fase 2, 2026-10-17) */
function tarjetaAlertas(editable){
  const a = cfg().alertas;
  return card('Alertas de promesas y agendas', 'Cuando llega la hora de una promesa de pago o de un "volver a llamar"', `
    <div class="fila-sp" style="gap:16px;align-items:flex-start"><div style="flex:1"><b>Bloquear la cartera hasta gestionar lo vencido</b>
      <p class="mini" style="margin-top:4px">Siempre sale el aviso. Con el bloqueo activo, el asesor no puede abrir otro cliente mientras tenga promesas o agendas vencidas sin gestionar (como en los sistemas de algunos bancos y financieras).</p></div>
      ${editable ? `<button class="btn ${a.bloqueo?'':'btn-sec'} btn-sm" onclick="cambiarBloqueo()">${a.bloqueo?svg('candado')+' Bloqueo activo':'Bloqueo apagado'}</button>` : `<span class="bdg ${a.bloqueo?'bdg-fucsia':'bdg-gris'}">${a.bloqueo?'Activo':'Apagado'}</span>`}</div>`);
}
function cambiarBloqueo(){
  const a = cfg().alertas; a.bloqueo = !a.bloqueo;
  auditar(SES.id, 'Alertas', a.bloqueo ? 'Bloqueo por promesas y agendas vencidas activado' : 'Bloqueo por promesas y agendas vencidas apagado');
  guardar(); render(); toast('ok', a.bloqueo ? 'Bloqueo activado' : 'Bloqueo apagado', a.bloqueo ? 'Los asesores deben gestionar lo vencido antes de seguir' : 'Las alertas siguen saliendo como aviso');
}

/* ---------------------------------------------------------------- reglas de la directora (corrección 2026-10-18) */
function tarjetaReglas(editable){
  const c = cfg(), cand = S.usuarios.filter(u=>u.rol==='coordinador');   // el perfil que puede entrar a Campañas SMS
  editable = editable && SES.rol==='direccion';
  return card('SMS promo, pasarela y vigencia de acuerdos', 'Reglas que la directora pidió controlar · los marcados como supuesto están por validar con ella', `
    <div class="form-g">
      <div class="campo span2"><label>Persona autorizada para cargar SMS promo (además de la dirección)</label>
        <select class="inp" id="rgProm" ${editable?'':'disabled'}><option value="">Nadie más</option>${cand.map(u=>`<option value="${u.id}" ${c.promo.autorizado===u.id?'selected':''}>${esc(u.nombre)} · ${esc(ROLES[u.rol]?.corto||u.rol)}${u.casa?' · '+esc(casa(u.casa).nombre):''}</option>`).join('')}</select>
        <p class="mini" style="margin-top:4px">"Solamente él y con mi usuario, para que nadie más": solo la dirección y esta persona crean campañas que se saltan la política.</p></div>
      <div class="campo"><label>Promo sin acuerdo: cerrar sola</label><select class="inp" id="rgAuto" ${editable?'':'disabled'}><option value="1" ${c.promo.autoCierre?'selected':''}>Sí: crear el acuerdo y cerrar</option><option value="0" ${c.promo.autoCierre?'':'selected'}>No: la revisa recaudo</option></select></div>
      <div class="campo"><label>Tolerancia por debajo del valor promo (supuesto)</label><input class="inp num" id="rgTol" value="${money(c.promo.tolerancia||0)}" ${editable?'':'disabled'}></div>
      <div class="campo"><label>Días hábiles de caída de la pasarela (supuesto)</label><input class="inp num" id="rgPas" type="number" min="0" max="10" value="${c.pasarela.diasCaida}" ${editable?'':'disabled'}></div>
      <div class="campo span2"><label>Motivos de no pago (uno por línea)</label><textarea class="inp" id="rgMnp" rows="5" ${editable?'':'disabled'}>${esc(c.motivosNP.join('\n'))}</textarea></div>
      <div class="campo"><label>Cuotas vencidas sin pago que rompen un acuerdo</label>
        <input class="inp num" id="rgCuo" type="number" min="1" max="6" value="${c.acuerdos.cuotasRompe}" ${editable?'':'disabled'}>
        <p class="mini" style="margin-top:4px">Con esa cantidad, el acuerdo pasa a incumplido y la obligación vuelve a gestión. Por defecto 2. Aplica a los acuerdos nuevos: cada acuerdo conserva la regla de su documento.</p></div>
    </div>
    ${editable ? `<div class="fila" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-sm" onclick="guardarReglas()">${svg('check')} Guardar reglas</button></div>` : ''}`);
}
/* fase 3.4: sugerencia de oferta por motivo de no pago. SUPUESTO del prototipo: nadie dio esta tabla. */
function tarjetaOferta(editable){
  const c = cfg().oferta; editable = editable && SES.rol==='direccion';
  const fila = (m, r, i) => `<tr><td>${esc(m)}</td><td><select class="inp ofEnf" data-i="${i}" ${editable?'':'disabled'}>${Object.entries(ENFOQUES_OFERTA).map(([k,v])=>`<option value="${k}" ${r.enf===k?'selected':''}>${v}</option>`).join('')}</select></td>
    <td><input class="inp num ofPiso" data-i="${i}" type="number" min="0" max="100" value="${r.piso}" ${editable?'':'disabled'} style="max-width:90px"></td></tr>`;
  const motivos = motivosNP();
  return card('Sugerencia de oferta por motivo de no pago', 'Supuesto del prototipo por validar con la directora: con qué empezar a ofrecer según el motivo y el perfil de pago', `
    <p class="mini" style="margin-bottom:10px">El piso es el % del descuento máximo de la política desde el que se empieza a ofrecer. El rango nunca pasa el máximo de la política. Si el cliente tiene capacidad de pago registrada, se ajustan las cuotas a esa capacidad.</p>
    <table class="t"><thead><tr><th>Motivo</th><th>Enfoque</th><th>Piso (%)</th></tr></thead><tbody>
      ${motivos.map((m,i)=>fila(m, reglaOferta(m), i)).join('')}${fila('Sin motivo o motivo nuevo (regla general)', c.defecto, 'def')}</tbody></table>
    ${editable ? `<button class="btn btn-bloque" style="margin-top:12px" onclick="guardarOferta()">${svg('check')} Guardar sugerencias</button>` : ''}`);
}
function guardarOferta(){
  if(SES.rol!=='direccion') return toast('err','Sin permiso','Solo la dirección cambia estas reglas.');
  const c = cfg().oferta, motivos = motivosNP(), nuevas = {}, lee = i => { const v = $(`.ofPiso[data-i="${i}"]`).value.trim(); return {enf:$(`.ofEnf[data-i="${i}"]`).value, piso: v==='' ? NaN : Number(v)}; };
  const todas = [...motivos.map((m,i)=>[m, lee(i)]), ['__def', lee('def')]];
  for(const [m, r] of todas){
    if(!ENFOQUES_OFERTA[r.enf]) return toast('err','Enfoque no válido', m);
    if(!Number.isInteger(r.piso) || r.piso < 0 || r.piso > 100) return toast('err','Piso no válido', `${m==='__def'?'Regla general':m}: entre 0 y 100`);
  }
  for(const [m, r] of todas) if(m!=='__def') nuevas[m] = r;
  c.reglas = {...c.reglas, ...nuevas}; c.defecto = todas.at(-1)[1];
  auditar(SES.id, 'Reglas', `Sugerencia de oferta actualizada (${motivos.length} motivos)`); guardar(); render(); toast('ok','Sugerencias guardadas','Aplican en el simulador desde ya');
}
/* fase 3.5: guiones de llamada. Cada empresa carga los suyos; los de la demo son de ejemplo. */
function tarjetaGuiones(editable){
  const gs = cfg().guiones; editable = editable && SES.rol==='direccion';
  return card('Guiones de llamada', 'Salen plegados en "Ingresar gestión" según el tipo de cliente · los de la demo son textos de ejemplo', `
    ${gs.map((g,i)=>`<div class="item" style="--i:${i}"><div class="item-ic" style="--c:var(--azul)">${svg('documento')}</div><div class="item-b"><b>${esc(g.nombre)}</b><p>${esc(APLICA_GUION[g.aplica]||g.aplica)} · ${g.perfil.length} preguntas · ${g.objeciones.length} objeciones · ${g.cierre.length} puntos de cierre</p></div>
      ${editable ? `<button class="btn btn-sec btn-xs" onclick="editarGuion('${jsq(g.id)}')">${svg('engranaje')} Editar</button>` : ''}</div>`).join('') || vacio('Sin guiones')}
    ${editable ? `<button class="btn btn-sec btn-bloque" style="margin-top:12px" onclick="editarGuion(null)">${svg('mas')} Nuevo guion</button>` : ''}`);
}
function editarGuion(id){
  if(SES.rol!=='direccion') return toast('err','Sin permiso','Solo la dirección edita los guiones.');
  const g = cfg().guiones.find(x=>x.id===id) || {id:null, nombre:'', aplica:'GENERAL', apertura:'', perfil:[], objeciones:[], cierre:[]};
  modal(`<div class="modal-h"><div><h3>${id?'Editar guion':'Nuevo guion'}</h3><p>Una línea por pregunta o punto de cierre · objeciones: "objeción | respuesta" por línea</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="form-g">
      <div class="campo"><label>Nombre *</label><input class="inp" id="guN" value="${esc(g.nombre)}"></div>
      <div class="campo"><label>Para</label><select class="inp" id="guA">${Object.entries(APLICA_GUION).map(([k,v])=>`<option value="${k}" ${g.aplica===k?'selected':''}>${v}</option>`).join('')}</select></div>
      <div class="campo span2"><label>Apertura *</label><textarea class="inp" id="guAp" rows="3">${esc(g.apertura)}</textarea></div>
      <div class="campo span2"><label>Preguntas de perfilamiento</label><textarea class="inp" id="guPf" rows="4">${esc(g.perfil.join('\n'))}</textarea></div>
      <div class="campo span2"><label>Objeciones (objeción | respuesta)</label><textarea class="inp" id="guOb" rows="5">${esc(g.objeciones.map(x=>x.o+' | '+x.r).join('\n'))}</textarea></div>
      <div class="campo span2"><label>Lista de cierre (antes de colgar)</label><textarea class="inp" id="guCi" rows="4">${esc(g.cierre.join('\n'))}</textarea></div>
    </div></div>
    <div class="modal-f">${id && cfg().guiones.length > 1 ? `<button class="btn btn-fu" onclick="borrarGuion('${jsq(id)}')">${svg('x')} Quitar</button>` : ''}<button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="guardarGuion(${id?`'${jsq(id)}'`:'null'})">${svg('check')} Guardar</button></div>`, 'lg');
}
function guardarGuion(id){
  if(SES.rol!=='direccion') return;
  const lineas = s => s.split('\n').map(x=>x.trim()).filter(Boolean);
  const nombre = $('#guN').value.trim(), apertura = $('#guAp').value.trim();
  if(!nombre || !apertura) return toast('err','Faltan datos','El nombre y la apertura son obligatorios.');
  const objeciones = lineas($('#guOb').value).map(l=>{ const k = l.indexOf('|'); return k < 0 ? null : {o:l.slice(0,k).trim(), r:l.slice(k+1).trim()}; });
  if(objeciones.some(x=>!x || !x.o || !x.r)) return toast('err','Objeción sin respuesta','Escribe cada objeción como "objeción | respuesta".');
  const g = {id: id || 'GU'+Date.now().toString(36), nombre, aplica:$('#guA').value, apertura, perfil:lineas($('#guPf').value), objeciones, cierre:lineas($('#guCi').value)};
  const gs = cfg().guiones, k = gs.findIndex(x=>x.id===id);
  if(k >= 0) gs[k] = g; else gs.push(g);
  auditar(SES.id, 'Guiones', `${id?'Editado':'Creado'}: ${nombre}`); guardar(); cerrarModal(); render(); toast('ok','Guion guardado', nombre);
}
function borrarGuion(id){
  if(SES.rol!=='direccion') return;
  const gs = cfg().guiones, g = gs.find(x=>x.id===id); if(!g || gs.length < 2) return;
  cfg().guiones = gs.filter(x=>x.id!==id); auditar(SES.id, 'Guiones', `Quitado: ${g.nombre}`); guardar(); cerrarModal(); render(); toast('ok','Guion quitado', g.nombre);
}
function guardarReglas(confirmado){
  if(SES.rol!=='direccion') return toast('err','Sin permiso','Solo la dirección cambia estas reglas.');
  const c = cfg(), n = Number($('#rgCuo')?.value ?? R._reglas?.n);
  if(!Number.isInteger(n) || n < 1 || n > 6) return toast('err','Valor no válido','Las cuotas que rompen un acuerdo van de 1 a 6.');
  const aut = ($('#rgProm') ? $('#rgProm').value : R._reglas?.aut) || null;
  if(aut && (!usr(aut) || usr(aut).rol!=='coordinador')) return toast('err','Persona no válida','Debe ser un coordinador: es el perfil que puede entrar a Campañas SMS.');
  if(n !== c.acuerdos.cuotasRompe && !confirmado){                // primero mostrar el efecto y pedir confirmación
    const sim = simularVigencias(n); R._reglas = {n, aut};
    return modal(`<div class="modal-h"><div><h3>Cambiar la regla de vigencia</h3><p>De ${c.acuerdos.cuotasRompe} a ${n} cuota(s) vencida(s)</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
      <div class="modal-b"><p>La regla nueva aplica a los acuerdos que se creen desde hoy. Los acuerdos ya creados se rompen con la regla que dice su documento.</p>
        <p style="margin-top:8px">Afecta ya a los <b>${num(S.acuerdos.filter(a=>a.cuotasRompe==null).length)}</b> acuerdo(s) sin regla propia (los de los datos de demostración): <b>${sim.rompe.length}</b> pasan a incumplido y <b>${sim.recupera.length}</b> que había roto la regla vuelven a vigente.</p>
        <p class="mini" style="margin-top:8px">Solo se recuperan los que rompió la regla automática.</p></div>
      <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="cerrarModal();guardarReglas(true)">${svg('check')} Aplicar</button></div>`);
  }
  const tol = soloNum($('#rgTol')?.value ?? String(c.promo.tolerancia||0)), dias = Number($('#rgPas')?.value ?? c.pasarela.diasCaida);
  if(!(tol >= 0 && tol <= 10000000)) return toast('err','Tolerancia no válida','Entre $ 0 y $ 10.000.000.');
  if(!Number.isInteger(dias) || dias < 0 || dias > 10) return toast('err','Días de caída no válidos','Entre 0 y 10 días hábiles.');
  let ls = null;
  if($('#rgMnp')){ ls = unico($('#rgMnp').value.split('\n').map(x=>x.trim()).filter(Boolean)); if(ls.length < 2 || ls.length > 30) return toast('err','Motivos no válidos','Deja entre 2 y 30 motivos, uno por línea.'); }
  if($('#rgAuto')) c.promo.autoCierre = $('#rgAuto').value==='1';
  if(ls) c.motivosNP = ls;
  c.promo.tolerancia = tol; c.pasarela.diasCaida = dias;
  c.promo.autorizado = aut; c.acuerdos.cuotasRompe = n; R._reglas = null;
  const rotos = revisarVigencias();
  auditar(SES.id, 'Reglas', `SMS promo: ${aut ? usr(aut).nombre : 'solo dirección'} · promo sin acuerdo ${c.promo.autoCierre?'se cierra sola':'la revisa recaudo'} (tolerancia ${money(c.promo.tolerancia||0)}) · pasarela ${c.pasarela.diasCaida} día(s) · acuerdos se rompen con ${n} cuota(s) · ${c.motivosNP.length} motivos de no pago`);
  guardar(); render(); toast('ok','Reglas guardadas', rotos ? `${rotos} acuerdo(s) pasaron a incumplido con la regla nueva` : 'Aplican desde ya');
}

/* ---------------------------------------------------------------- SMS promo por archivo y extensión (fase 5.10)
   La directora (p26, p28): "yo cargaba los SMS que mandaba con los valores" y "esa promoción va hasta el 20".
   Archivo CSV con obligación;valor (también acepta coma o tabulador). Se validan obligación existente y gestionable,
   sin acuerdo vigente, y valor entre $ 1 y el saldo. Las líneas con error se informan y no se cargan. */
function leerArchivoCampana(inp){
  const f = inp.files?.[0]; if(!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    const ok = [], malas = [], vistos = new Set();
    String(rd.result).split(/\r?\n/).forEach((l, i)=>{
      const s = l.trim(); if(!s) return;
      const sep = s.includes(';') ? ';' : s.includes('\t') ? '\t' : ',';                       // con ";" las comas de miles no parten el valor
      const partes = s.split(sep).map(x=>(x||'').trim()); if(i===0 && !/^OB\d+/i.test(partes[0])) return;   // encabezado
      if(partes.length !== 2) return malas.push(`línea ${i+1}: debe tener 2 columnas (obligación;valor)`);
      const [a, b] = partes;
      const o = ob((a||'').toUpperCase()), v = soloNum(b||'');
      if(!o) return malas.push(`línea ${i+1}: obligación ${esc(a)} no existe`);
      if(!enMarcador(o) || acuerdoVigente(o.id)) return malas.push(`línea ${i+1}: ${o.id} no está disponible (pagada, especial o con acuerdo)`);
      if(!(v > 0 && v <= o.saldo)) return malas.push(`línea ${i+1}: valor no válido para ${o.id} (saldo ${money(o.saldo)})`);
      if(v < o.saldo * .1) return malas.push(`línea ${i+1}: ${o.id} quedaría con más de 90 % de descuento (${money(v)} sobre ${money(o.saldo)}): revisa el valor`);
      if(promoVigente(o.id)) return malas.push(`línea ${i+1}: ${o.id} ya está en otra campaña vigente`);
      if(vistos.has(o.id)) return malas.push(`línea ${i+1}: ${o.id} repetida`);
      vistos.add(o.id); ok.push({ob:o.id, valor:Math.round(v)});
    });
    R._campItems = ok.length ? ok : null;
    $('#cpArchRes').innerHTML = `<b class="${ok.length?'pos':'neg'}">${ok.length} obligación(es) listas</b>${malas.length ? ` · <span class="neg">${malas.length} con error</span>: ${malas.slice(0,4).join(' · ')}${malas.length>4?' …':''}` : ''}
      ${ok.length ? `<div style="margin-top:6px">Así se leyeron: ${ok.slice(0,5).map(x=>`${x.ob} → ${money(x.valor)} (saldo ${money(ob(x.ob).saldo)})`).join(' · ')}${ok.length>5?' …':''}</div>` : ''}`;
  };
  rd.readAsText(f);
}
function plantillaCampana(){
  const ej = S.obligaciones.filter(o=>enMarcador(o) && !acuerdoVigente(o.id)).slice(0,3);
  descargar('plantilla_sms_promo.csv', 'obligacion;valor\n' + ej.map(o=>`${o.id};${Math.round(o.saldo*.5/1000)*1000}`).join('\n') + '\n', 'text/csv;charset=utf-8');
}
function crearCampanaArchivo(){
  const items = R._campItems, hasta = $('#cpH').value;
  if(!hasta || hasta < iso(HOY)) return toast('err','Fecha no válida','La vigencia debe terminar hoy o después.');
  const id = 'CMP-'+Date.now().toString(36).toUpperCase().slice(-6), desc = Math.round(sum(items, i=>1 - i.valor/ob(i.ob).saldo)/items.length*100);
  S.campanas.push({id, nombre:$('#cpN').value.trim()||'Campaña por archivo', desde:iso(HOY), hasta, descPct:desc, u:SES.id, ts:ahora(), mensaje:$('#cpM').value.trim(), items, origen:'ARCHIVO'});
  auditar(SES.id, 'Campaña SMS por archivo', `${id} cargada con ${items.length} obligaciones (valores del archivo)`); R._campItems = null; guardar(); cerrarModal(); render();
  toast('ok','Campaña cargada', `${num(items.length)} obligaciones con el valor del archivo`);
}
function modalExtenderCampana(cid){
  const c = S.campanas.find(x=>x.id===cid); if(!c || !puedePromo()) return;
  modal(`<div class="modal-h"><div><h3>Extender la vigencia</h3><p>${esc(c.nombre)} · hoy vence el ${fecha(c.hasta)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><div class="campo"><label>Nueva fecha de vencimiento *</label><input class="inp" type="date" id="exH" min="${iso(new Date(aFecha(c.hasta > iso(HOY) ? c.hasta : iso(HOY)).getTime()+DIA))}" value="${sumarHabiles(c.hasta > iso(HOY) ? c.hasta : iso(HOY), 5)}"></div>
      <p class="mini" style="margin-top:8px">Los pagos que entren hasta la nueva fecha cumplen la promoción. El cambio queda en la auditoría.</p></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="extenderCampana('${jsq(c.id)}')">${svg('check')} Extender</button></div>`);
}
function extenderCampana(cid){
  const c = S.campanas.find(x=>x.id===cid), h = $('#exH').value; if(!c || !puedePromo()) return cerrarModal();
  if(!h || h <= c.hasta || h < iso(HOY)) return toast('err','Fecha no válida','Debe ser posterior a la vigencia actual y no anterior a hoy.');
  (c.extensiones ||= []).push({de:c.hasta, a:h, ts:ahora(), u:SES.id}); const antes = c.hasta; c.hasta = h;
  auditar(SES.id, 'Campaña extendida', `${c.id}: del ${fecha(antes)} al ${fecha(h)}`); guardar(); cerrarModal(); render();
  toast('ok','Vigencia extendida', `${esc(c.nombre)} vence ahora el ${fecha(h)}`);
}

/* ---------------------------------------------------------------- INFORMES DE UN CLIC (fase 3.6)
   La asesora experta (A20): "cuántos contactados, cuántos con acuerdo, por motivo de no pago, etc." en un clic.
   Mes en curso (lo anterior solo tiene totales en la demo). El coordinador ve solo su casa. Cada informe se ve en
   pantalla y se descarga en Excel; "Informe completo" baja todos en un solo libro, una hoja por informe. */
function informesDatos(){
  const per = PER_ACTUAL, cId = SES.rol==='coordinador' ? SES.casa : null;
  const ases = S.usuarios.filter(u=>u.rol==='asesor' && (!cId || u.casa===cId));
  /* también gestionan los coordinadores y el sistema (acuerdos automáticos de SMS promo): van en filas aparte */
  const gestores = [...ases, ...S.usuarios.filter(u=>u.rol==='coordinador' && (!cId || u.casa===cId)).map(u=>({...u, nombre:u.nombre+' (coordinador)'}))];
  const enMes = ts => iso(ts).startsWith(per), cn = id => casa(id)?.nombre || '—';
  const vis = alcance(), obs = S.obligaciones.filter(o=>o.estado!=='DEVUELTA' && vis(o));
  const R = [];
  // 1 · contactabilidad
  R.push({id:'cont', titulo:'Contactabilidad por asesor', desc:'Gestiones del mes, titulares gestionados y contacto', cols:[
    {k:'casa', t:'Casa'}, {k:'asesor', t:'Asesor'}, {k:'g', t:'Gestiones', num:1, tipo:'num'}, {k:'tit', t:'Titulares gestionados', num:1, tipo:'num'},
    {k:'dir', t:'Contacto directo', num:1, tipo:'num'}, {k:'ind', t:'Contacto indirecto', num:1, tipo:'num'}, {k:'otros', t:'Sin contacto con el titular', num:1, tipo:'num'},
    {k:'pc', t:'% contactabilidad', num:1, tipo:'pct'}, {k:'ef', t:'Efectivos', num:1, tipo:'num'}, {k:'pe', t:'% efectividad', num:1, tipo:'pct'}],
    filas: gestores.map(u=>{ const gs = S.gestiones.filter(g=>g.u===u.id && enMes(g.ts)), dir = gs.filter(esContactoDirecto).length, ind = gs.filter(g=>g.contacto==='TERCERO').length, ef = gs.filter(esEfectivo).length;
      return {casa:cn(u.casa), asesor:u.nombre, g:gs.length, tit:unico(gs.map(g=>g.ced)).length, dir, ind, otros:gs.length-dir-ind, pc: gs.length ? dir/gs.length*100 : 0, ef, pe: dir ? ef/dir*100 : 0}; }),
    totales:['g','tit','dir','ind','otros','ef']});
  // 2 · acuerdos
  R.push({id:'acu', titulo:'Acuerdos por asesor', desc:'Acuerdos creados en el mes, modalidad y cómo van', cols:[
    {k:'casa', t:'Casa'}, {k:'asesor', t:'Asesor'}, {k:'n', t:'Acuerdos', num:1, tipo:'num'}, {k:'valor', t:'Valor acordado', num:1, tipo:'money'},
    {k:'tot', t:'Pago total', num:1, tipo:'num'}, {k:'cuo', t:'A cuotas', num:1, tipo:'num'}, {k:'abo', t:'Abono', num:1, tipo:'num'}, {k:'exc', t:'Por excepción', num:1, tipo:'num'},
    {k:'vig', t:'Vigentes', num:1, tipo:'num'}, {k:'cum', t:'Cumplidos', num:1, tipo:'num'}, {k:'inc', t:'Incumplidos', num:1, tipo:'num'}, {k:'ree', t:'Renegociados (no suman)', num:1, tipo:'num'}],
    filas: [...gestores, {id:'SISTEMA', nombre:'Sistema (acuerdo automático de SMS promo)', casa:cId}].map(u=>{ const as0 = S.acuerdos.filter(a=>a.u===u.id && enMes(a.ts) && (u.id!=='SISTEMA' || !cId || a.casa===cId)), as = as0.filter(cuentaComoLogrado), c = f => as.filter(f).length;
      return {casa:cn(u.casa), asesor:u.nombre, n:as.length, valor:sum(as,valorLogrado), tot:c(a=>a.modalidad==='TOTAL'), cuo:c(a=>a.modalidad==='CUOTAS'), abo:c(a=>a.modalidad==='ABONO'), exc:c(a=>a.origen==='EXCEPCION'),
        vig:c(a=>a.estado==='VIGENTE'), cum:c(a=>a.estado==='CUMPLIDO'), inc:c(a=>a.estado==='INCUMPLIDO'), ree:as0.filter(a=>a.estado==='REEMPLAZADO').length}; }),
    totales:['n','valor','tot','cuo','abo','exc','vig','cum','inc','ree']});
  R.at(-1).filas = R.at(-1).filas.filter(f=>f.n || !f.asesor.startsWith('Sistema'));
  // 3 · motivos de no pago (foto de la cartera, no del mes)
  const motivos = unico([...motivosNP(), ...obs.map(o=>o.mnp).filter(Boolean)]);
  const filaM = (m, l) => ({motivo:m, obs:l.length, tit:unico(l.map(o=>o.ced)).length, saldo:sum(l,o=>o.saldo), pct: obs.length ? l.length/obs.length*100 : 0, conAc:l.filter(o=>acuerdoVigente(o.id)).length});
  R.push({id:'mnp', titulo:'Cartera por motivo de no pago', desc:'Foto de hoy: último motivo registrado en cada obligación', cols:[
    {k:'motivo', t:'Motivo'}, {k:'obs', t:'Obligaciones', num:1, tipo:'num'}, {k:'tit', t:'Titulares', num:1, tipo:'num'}, {k:'saldo', t:'Saldo', num:1, tipo:'money'},
    {k:'pct', t:'% de las obligaciones', num:1, tipo:'pct'}, {k:'conAc', t:'Con acuerdo vigente', num:1, tipo:'num'}],
    filas: [...motivos.map(m=>filaM(m, obs.filter(o=>o.mnp===m))).filter(f=>f.obs), filaM('Sin motivo registrado', obs.filter(o=>!o.mnp))],
    totales:['obs','saldo','conAc']});
  // 4 · recaudo contra meta
  R.push({id:'rec', titulo:'Recaudo contra meta', desc:'Recaudo del mes por asesor (lo de la pasarela cuenta cuando llega al banco)', cols:[
    {k:'casa', t:'Casa'}, {k:'asesor', t:'Asesor'}, {k:'rec', t:'Recaudo', num:1, tipo:'money'}, {k:'meta', t:'Meta del mes', num:1, tipo:'money'}, {k:'cum', t:'% de la meta', num:1, tipo:'pct'}, {k:'act', t:'Estado'}],
    filas: ases.map(u=>{ const rec = recaudoPeriodo(per, p=>p.asesor===u.id), meta = activo(u) ? metaAsesor(u.id).recaudo : 0;
      return {casa:cn(u.casa), asesor:u.nombre, rec, meta, cum: meta ? rec/meta*100 : 0, act: activo(u) ? 'Activo' : 'Inactivo'}; }),
    totales:['rec','meta']});
  // 5 · promesas del mes
  const proms = unico(S.gestiones.filter(g=>g.tip==='PRO' && enMes(g.ts)).map(g=>g.ced)).flatMap(c=>promesasDe(c)).filter(x=>enMes(x.g.ts));
  R.push({id:'pro', titulo:'Promesas de pago', desc:'Promesas registradas en el mes y si se cumplieron', cols:[
    {k:'casa', t:'Casa'}, {k:'asesor', t:'Asesor'}, {k:'n', t:'Promesas', num:1, tipo:'num'}, {k:'prom', t:'Valor prometido', num:1, tipo:'money'},
    {k:'cum', t:'Cumplidas', num:1, tipo:'num'}, {k:'par', t:'Pago parcial', num:1, tipo:'num'}, {k:'inc', t:'Incumplidas', num:1, tipo:'num'}, {k:'vig', t:'Vigentes', num:1, tipo:'num'}, {k:'conf', t:'Pendientes de confirmación', num:1, tipo:'num'},
    {k:'pag', t:'Valor pagado', num:1, tipo:'money'}, {k:'pc', t:'% cumplimiento (vencidas)', num:1, tipo:'pct', txt:x=>x.pc==null ? 'Sin dato' : pct(x.pc), html:x=>x.pc==null ? '<span class="mini">Sin dato</span>' : pct(x.pc)}],
    filas: gestores.map(u=>{ const l = proms.filter(x=>x.g.u===u.id), c = k => l.filter(x=>x.estado===k).length, venc = l.length - c('vigente') - c('porconfirmar');   // la que espera confirmación no está vencida
      return {casa:cn(u.casa), asesor:u.nombre, n:l.length, prom:sum(l,x=>x.prometido), cum:c('cumplida'), par:c('parcial'), inc:c('incumplida'), vig:c('vigente'), conf:c('porconfirmar'), pag:sum(l,x=>x.pagado), pc: venc ? (c('cumplida')+c('parcial'))/venc*100 : null}; }),
    totales:['n','prom','cum','par','inc','vig','conf','pag']});
  // 6 · excepciones del mes
  const casasV = S.casas.filter(c=>!cId || c.id===cId), exs = S.excepciones.filter(e=>enMes(e.ts) && (!cId || e.casa===cId));
  R.push({id:'exc', titulo:'Excepciones por casa', desc:'Radicadas en el mes y su decisión', cols:[
    {k:'casa', t:'Casa'}, {k:'n', t:'Radicadas', num:1, tipo:'num'}, {k:'apr', t:'Aprobadas', num:1, tipo:'num'}, {k:'neg', t:'Negadas', num:1, tipo:'num'}, {k:'rec', t:'Reconsideradas', num:1, tipo:'num'},
    {k:'est', t:'En estudio', num:1, tipo:'num'}, {k:'cond', t:'Condonación aprobada', num:1, tipo:'money'}],
    filas: casasV.map(c=>{ const l = exs.filter(e=>e.casa===c.id), k = s => l.filter(e=>e.estado===s).length;
      return {casa:c.nombre, n:l.length, apr:k('APROBADO'), neg:k('NEGADO'), rec:k('RECONSIDERADO'), est:k('EN_ESTUDIO'), cond:sum(l.filter(e=>e.estado==='APROBADO'), e=>Math.max(0, e.propuesta.saldo - e.propuesta.valor))}; }).filter(f=>f.n || !cId),
    totales:['n','apr','neg','rec','est','cond']});
  return R;
}
VISTAS.informes = function(){
  const R = informesDatos(), cId = SES.rol==='coordinador' ? SES.casa : null;
  head('Informes de un clic', `${mesNombre(PER_ACTUAL)} hasta el ${fecha(HOY)}${cId ? ' · '+esc(casa(cId).nombre) : ' · todas las casas'}`,
    `<button class="btn" onclick="informeCompleto()">${svg('descargar')} Informe completo (Excel)</button>`);
  const resumen = {cont:f=>`${num(sum(f,x=>x.dir))} contactos directos de ${num(sum(f,x=>x.g))} gestiones`, acu:f=>`${num(sum(f,x=>x.n))} acuerdos por ${money(sum(f,x=>x.valor))}`,
    mnp:f=>`${num(f.length-1)} motivos · ${num(f.at(-1)?.obs||0)} obligaciones sin motivo`, rec:f=>`${money(sum(f,x=>x.rec))} de ${money(sum(f,x=>x.meta))} de meta`,
    pro:f=>`${num(sum(f,x=>x.n))} promesas · ${num(sum(f,x=>x.cum+x.par))} cumplidas (total o en parte) · ${num(sum(f,x=>x.inc))} incumplidas`, exc:f=>`${num(sum(f,x=>x.n))} radicadas · ${num(sum(f,x=>x.apr))} aprobadas`};
  return `<div class="g-inf">${R.map((r,i)=>`<div class="card" style="animation-delay:${i*.05}s"><div class="card-h"><div><h2>${r.titulo}</h2><p>${r.desc}</p></div></div>
    <div class="card-b"><div style="font-size:14px;font-weight:600;margin-bottom:12px">${resumen[r.id](r.filas)}</div>
      <div class="fila" style="gap:8px"><button class="btn btn-sec btn-sm" onclick="verInforme('${jsq(r.id)}')">${svg('ojo')} Ver</button><button class="btn btn-sm" onclick="bajarInforme('${jsq(r.id)}')">${svg('descargar')} Excel</button></div></div></div>`).join('')}</div>
    <p class="mini" style="margin-top:14px">Los informes usan los mismos datos de las pantallas: las filas de los asesores suman lo mismo que Productividad; los coordinadores y los acuerdos automáticos del sistema (SMS promo) van en filas aparte.</p>`;
};
function verInforme(id){
  const r = informesDatos().find(x=>x.id===id); if(!r) return;
  modal(`<div class="modal-h"><div><h3>${r.titulo}</h3><p>${r.desc} · ${mesNombre(PER_ACTUAL)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b">${tablaX('inf_'+id, r.cols, r.filas, {totales:r.totales, archivo:'informe_'+id+'_'+PER_ACTUAL, titulo:r.titulo})}</div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button><button class="btn" onclick="bajarInforme('${jsq(id)}')">${svg('descargar')} Excel</button></div>`, 'xl');
}
const hojaInforme = r => { const cols = conCedula(r.cols, r.filas).filter(c=>c.t);   // mismas columnas que el Excel de la tabla (con el tipo de documento)
  return {nombre:r.titulo, cols:cols.map(c=>({t:c.t, tipo:c.tipo||'txt'})), filas:r.filas.map(f=>cols.map(c=>c.k==='tipoDoc' ? c.txt(f) : f[c.k])),
    pie: r.totales ? [cols.map((c, i)=>i===0 ? 'TOTAL' : r.totales.includes(c.k) ? sum(r.filas, f=>f[c.k]) : '')] : null}; };
function bajarInforme(id){
  const r = informesDatos().find(x=>x.id===id); if(!r) return;
  auditar(SES.id, 'Informe', `${r.titulo} · ${PER_ACTUAL}`); guardar();
  descargar(`informe_${id}_${PER_ACTUAL}.xlsx`, libroExcel([hojaInforme(r)]), XL_TIPO);
}
function informeCompleto(){
  const R = informesDatos(); auditar(SES.id, 'Informe', `Informe completo · ${PER_ACTUAL}`); guardar();
  descargar(`informe_completo_${PER_ACTUAL}${SES.rol==='coordinador' ? '_'+SES.casa : ''}.xlsx`, libroExcel(R.map(hojaInforme)), XL_TIPO);
}
