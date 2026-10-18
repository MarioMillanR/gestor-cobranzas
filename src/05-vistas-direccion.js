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
const verDatosObs = (titulo, obs) => verDatos(titulo, COLS_OB, obs.map(filaOb), {click:f=>`cerrarModal();verTitular('${f.ced}')`, totales:['capital','saldo']});
const COLS_PAGO = [{k:'fecha', t:'Fecha', tipo:'fecha'}, {k:'id', t:'Pago'}, {k:'nombre', t:'Titular'}, {k:'ced', t:'Cédula'}, {k:'ob', t:'Obligación'}, {k:'canal', t:'Canal'},
  {k:'tipo', t:'Tipo'}, {k:'casaN', t:'Casa'}, {k:'estado', t:'Estado'}, {k:'valor', t:'Valor', num:1, tipo:'money'}];
const filaPago = p => ({...p, nombre:tit(p.ced)?.nombre || '—', casaN:casa(p.casa).nombre});
const verDatosPagos = (titulo, ps) => verDatos(titulo, COLS_PAGO, ps.map(filaPago).sort((a,b)=>b.fecha.localeCompare(a.fecha)), {click:f=>`cerrarModal();verTitular('${f.ced}')`, totales:['valor']});

/* ================================================================ TABLERO */
VISTAS.tablero = function(){
  const coord = SES.rol==='coordinador', cId = coord ? SES.casa : null, fP = p => !cId || p.casa===cId, fO = alcance();
  const per = PER_ACTUAL, rec = recaudoPeriodo(per, fP), meta = metaDe(per, cId), pr = proyeccionCierre(fP);
  const ult = new Date(HOY.getFullYear(), HOY.getMonth()+1, 0).getDate();
  const obs = S.obligaciones.filter(o=>fO(o) && o.estado!=='DEVUELTA'), vivas = obs.filter(enMarcador);
  const acs = S.acuerdos.filter(a=>a.estado==='VIGENTE' && (!cId || a.casa===cId));
  const sinId = S.movimientos.filter(m=>m.estado==='SIN_IDENTIFICAR' || m.estado==='PENDIENTE');
  const excs = S.excepciones.filter(e=>e.estado==='EN_ESTUDIO' && (!cId || e.casa===cId));
  const prev = periodosAnteriores(3), prevM = periodosAnteriores(1)[0];
  const recPrevMismoDia = sum(pagosPeriodo(prevM, p=>fP(p) && +p.fecha.slice(8) <= HOY.getDate()), p=>p.valor);
  head(coord ? `Tablero · ${esc(casa(cId).nombre)}` : 'Tablero de dirección', `${mesNombre(per)} · corte al ${fecha(HOY)} · día ${HOY.getDate()} de ${ult}`,
    `<button class="btn btn-sec btn-sm" onclick="verDatosPagos('Recaudo de ${mesNombre(per)}', pagosPeriodo('${per}', ${cId?`p=>p.casa==='${cId}'`:'()=>true'}))">${svg('descargar')} Recaudo del mes</button>`);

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

  return `
  <div class="kpis k6">
    ${kpi(0,'Recaudo del mes', cuenta(rec), `${varPct(recPrevMismoDia ? (rec/recPrevMismoDia-1)*100 : 0)} vs ${MESES[+prevM.slice(5)-1]} al mismo día`, {ic:'recaudo', w:clamp(rec/meta*100,0,100), click:`verDatosPagos('Recaudo de ${mesNombre(per)}', pagosPeriodo('${per}', ${cId?`p=>p.casa==='${cId}'`:'()=>true'}))`})}
    ${kpi(1,'Proyección de cierre', cuenta(pr.proyeccion), `${pct(meta ? pr.proyeccion/meta*100 : 0)} de la meta de ${money(meta)}`, {ic:'diana', c: alertaProy ? 'var(--fucsia)' : 'var(--menta)', w:clamp(pr.proyeccion/meta*100,0,100)})}
    ${kpi(2,'Cartera en gestión', cuenta(sum(vivas,o=>o.saldo)), `${num(vivas.length)} obligaciones · ${num(unico(vivas.map(o=>o.ced)).length)} titulares`, {ic:'cartera', c:'var(--azul)', click:`verDatosObs('Cartera en gestión', S.obligaciones.filter(o=>enMarcador(o) && alcance()(o)))`})}
    ${kpi(3,'Acuerdos vigentes', cuenta(sum(acs,porRecaudarAcuerdo)), `${num(acs.length)} acuerdos por recaudar · cumplimiento ${pct(cumplimientoAcuerdos(acs))}`, {ic:'acuerdo', click:`ir('acuerdos')`})}
    ${cId ? kpi(4,'Soportes por cruzar', cuenta(sum(S.soportes.filter(s=>s.estado==='PENDIENTE' && s.casa===cId),s=>s.valor)), `${S.soportes.filter(s=>s.estado==='PENDIENTE' && s.casa===cId).length} soportes cargados por la casa`, {ic:'documento', c:'var(--azul)'})
      : kpi(4,'Recaudo sin identificar', cuenta(vSin), `${sinId.length} movimientos en bancos sin dueño`, {ic:'alerta', c:'var(--fucsia)', click:`ir('conciliacion')`})}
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
      extra: g.meta ? `${pct(g.v/g.meta*100)} de ${money(g.meta)}` : '', onclick:`verDatosPagos('Recaudo · ${esc(g.l)}', pagosPeriodo('${per}', p=>p.${cId?'asesor':'casa'}==='${g.id}'))`}))),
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
    ${card('Identificación del recaudo', cId ? 'Cómo llegó la plata de la casa' : 'Lo que llegó solo vs lo que hay que buscar', `${grafDona([{l:'Pasarela con referencia', v:idPas, c:COL.menta},{l:'Soporte o identificación manual', v:idSop, c:COL.azul},{l:'Sin identificar', v:vSin, c:COL.fucsia}],
      `<div style="font-size:10px;color:var(--suave)">Identificado</div><div style="font-size:15px;font-weight:700">${pct((idPas+idSop)/Math.max(idPas+idSop+vSin,1)*100)}</div>`)}
      <div class="leyenda" style="justify-content:center"><span><i style="background:${COL.menta}"></i>Pasarela</span><span><i style="background:${COL.azul}"></i>Soporte</span><span><i style="background:${COL.fucsia}"></i>Sin identificar</span></div>`)}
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
    if(sin.length) out.push({ic:'recaudo', c:'var(--fucsia)', t:`${sin.length} consignaciones llevan días sin identificar`, p:`${money(sum(sin,m=>m.valor))} en bancos que no han afectado ningún saldo. No se puede cerrar el mes con esto pendiente.`, v:sum(sin,m=>m.valor), acc:`ir('conciliacion','','sin')`});
    const dif = diferenciasSaldo();
    if(dif.length) out.push({ic:'balanza', c:'var(--fucsia)', t:`Auditoría de saldos: ${dif.length} obligaciones no cuadran con la base maestra`, p:`Diferencia neta ${money(sum(dif,x=>x.dif))}. ${dif.filter(x=>x.ada===0).length} quedaron en cero sin un pago que lo respalde.`, v:sum(dif,x=>Math.abs(x.dif)), acc:`ir('cartera','','auditoria')`});
  }
  const camp = S.campanas.find(c=>c.desde<=hoy && c.hasta>=hoy);
  if(camp){ const ids = new Set(camp.items.map(i=>i.ob)), pag = S.pagos.filter(p=>ids.has(p.ob) && p.fecha>=camp.desde);
    out.push({ic:'sms', c:'var(--menta)', t:`Campaña SMS vigente hasta el ${fechaCorta(camp.hasta)}: ${unico(pag.map(p=>p.ob)).length} de ${camp.items.length} ya pagaron`, p:`${money(sum(pag,p=>p.valor))} recaudados con la promoción. Quedan ${money(sum(camp.items.filter(i=>!pag.some(p=>p.ob===i.ob)),i=>i.valor))} por convertir.`, v:1, acc:`ir('campanas')`}); }
  const exc = S.excepciones.filter(e=>e.estado==='EN_ESTUDIO' && (!cId || e.casa===cId));
  if(exc.length) out.push({ic:'comite', c:'var(--azul)', t:`${exc.length} excepciones esperan decisión`, p:`La más antigua entró el ${fechaHora(Math.min(...exc.map(e=>e.ts)))}. Cada día sin respuesta enfría la negociación.`, v:sum(exc,e=>e.propuesta.valor), acc:`ir('comite')`});
  if(!out.length) return vacio('Sin hallazgos', 'Todo está al día.');
  return out.sort((a,b)=>b.v-a.v).slice(0,7).map((x,i)=>`<div class="item click" style="--i:${i};--c:${x.c}" onclick="${x.acc}"><div class="item-ic">${svg(x.ic)}</div><div class="item-b"><b style="white-space:normal">${x.t}</b><p>${x.p}</p></div><div class="item-v">${svg('flecha',16)}</div></div>`).join('');
}

/* ================================================================ CARTERA Y PORTAFOLIOS */
VISTAS.cartera = function(){
  const tab = R.tab || 'portafolios';
  const obs = S.obligaciones.filter(o=>o.estado!=='DEVUELTA'), vivas = obs.filter(enMarcador);
  const recaudoPort = p => p.recaudoAntes + sum(S.pagos.filter(x=>ob(x.ob)?.port===p.id), x=>x.valor);
  const capTot = sum(S.portafolios,p=>p.capital), precioTot = sum(S.portafolios,p=>p.precio), recTot = sum(S.portafolios, recaudoPort);
  const dif = diferenciasSaldo();
  head('Cartera y portafolios', 'Lo que se compró, lo que se ha recuperado y si los saldos cuadran',
    `<button class="btn btn-sec btn-sm" onclick="verDatosObs('Base completa de obligaciones', S.obligaciones)">${svg('descargar')} Base completa</button>`);
  const tabs = `<div class="tabs">${[['portafolios','Portafolios'],['composicion','Composición'],['auditoria',`Auditoría de saldos<span class="cnt">${dif.length}</span>`]].map(([k,t])=>`<button class="tab ${tab===k?'on':''}" onclick="R.tab='${k}';render()">${t}</button>`).join('')}</div>`;
  const kpis = `<div class="kpis k5">
    ${kpi(0,'Capital comprado', cuenta(capTot), `${S.portafolios.length} portafolios · ${num(S.obligaciones.length)} obligaciones`, {ic:'banco', c:'var(--azul)'})}
    ${kpi(1,'Precio pagado', cuenta(precioTot), `${pct(precioTot/capTot*100)} del capital`, {ic:'cartera', c:'var(--azul)'})}
    ${kpi(2,'Recaudo acumulado', cuenta(recTot), `${pct(recTot/capTot*100)} del capital comprado`, {ic:'recaudo'})}
    ${kpi(3,'Retorno sobre el precio', `<span data-cuenta="${recTot/precioTot*100}" data-fmt="pct">${pct(recTot/precioTot*100)}</span>`, `por cada $ 100 pagados han vuelto $ ${num(recTot/precioTot*100)}`, {ic:'productividad', w:clamp(recTot/precioTot*100,0,100)})}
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
          <div class="fila" style="margin-top:14px"><button class="btn btn-sec btn-xs" onclick="verDatosObs('Obligaciones · ${esc(p.banco)}', S.obligaciones.filter(o=>o.port==='${p.id}'))">${svg('ojo')} Ver obligaciones</button>
          <button class="btn btn-sec btn-xs" onclick="verDatosPagos('Recaudo · ${esc(p.banco)}', S.pagos.filter(x=>ob(x.ob)?.port==='${p.id}'))">${svg('recaudo')} Ver recaudo</button></div>
        </div></div>`; }).join('')}</div>`;
  }else if(tab==='composicion'){
    const tipos = ['Monoproducto','Multiproducto','Multibanco'].map(t=>{ const ceds = unico(vivas.map(o=>o.ced)).filter(c=>tipoCartera(c)===t); return {l:t, n:ceds.length, v:sum(ceds, saldoTitular)}; });
    const esp = Object.entries(ESPECIALES).map(([k,e])=>({k, l:e.nombre, n:obs.filter(o=>o.esp===k).length, v:sum(obs.filter(o=>o.esp===k),o=>o.saldo)}));
    const prods = Object.entries(agrupar(vivas, o=>o.producto)).map(([l,a])=>({l, v:sum(a,o=>o.saldo), n:a.length})).sort((a,b)=>b.v-a.v);
    const maxCelda = Math.max(...S.portafolios.flatMap(p=>FRANJAS.map(f=>sum(vivas.filter(o=>o.port===p.id && franjaDe(o).id===f.id),o=>o.saldo))));
    cuerpo = `${card('Saldo en gestión por portafolio y franja de mora', 'Intensidad = concentración del saldo', `<div class="tbl-wrap"><table class="t"><thead><tr><th>Portafolio</th>${FRANJAS.map(f=>`<th class="num">${f.nombre}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
      ${S.portafolios.map((p,i)=>{ const fila = FRANJAS.map(f=>{ const os = vivas.filter(o=>o.port===p.id && franjaDe(o).id===f.id); return {v:sum(os,o=>o.saldo), n:os.length, f}; });
        return `<tr class="anim" style="--i:${i}"><td><b>${esc(p.banco)}</b><div class="mini">${p.id}</div></td>${fila.map(c=>`<td class="num" style="background:rgba(255,61,154,${(c.v/maxCelda*.32).toFixed(3)});cursor:pointer" onclick="verDatosObs('${esc(p.banco)} · ${c.f.nombre}', S.obligaciones.filter(o=>enMarcador(o) && o.port==='${p.id}' && franjaDe(o).id==='${c.f.id}'))" ${tipAttr(`${num(c.n)} obligaciones`)}>${money(c.v)}</td>`).join('')}<td class="num"><b>${money(sum(fila,c=>c.v))}</b></td></tr>`; }).join('')}
      </tbody><tfoot><tr><td>TOTAL</td>${FRANJAS.map(f=>`<td class="num">${money(sum(vivas.filter(o=>franjaDe(o).id===f.id),o=>o.saldo))}</td>`).join('')}<td class="num">${money(sum(vivas,o=>o.saldo))}</td></tr></tfoot></table></div>`, {flush:true})}
      <div class="grid3">
        ${card('Tipo de cartera del titular', 'Mono, multiproducto y multibanco', grafBarrasH(tipos.map((t,i)=>({l:t.l, v:t.v, c:SERIES[i], extra:`${num(t.n)} titulares`}))))}
        ${card('Saldo por producto', 'Obligaciones en gestión', grafBarrasH(prods.slice(0,3).map((p,i)=>({l:p.l, v:p.v, c:SERIES[i], extra:`${num(p.n)} obligaciones`})).concat(prods.length>3?[{l:'Otros productos', v:sum(prods.slice(3),p=>p.v), c:COL.gris, extra:`${num(sum(prods.slice(3),p=>p.n))} obligaciones`}]:[])))}
        ${card('Fuera del marcador', 'Estados especiales: no se llaman', esp.map((e,i)=>`<div class="item click" style="--i:${i};--c:var(--azul)" onclick="verDatosObs('${e.l}', S.obligaciones.filter(o=>o.esp==='${e.k}'))"><div class="item-ic">${svg('candado')}</div><div class="item-b"><b>${e.l}</b><p>${num(e.n)} obligaciones</p></div><div class="item-v"><b>${money(e.v)}</b></div></div>`).join(''))}
      </div>`;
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
          pagos:x.o.pagadoAntes + sum((IX.pagDe[x.o.id]||[]).filter(p=>p.estado==='APLICADO'),p=>p.valor), condonado:x.o.condonado, esperado:x.esperado, ada:x.ada, dif:x.dif})).sort((a,b)=>Math.abs(b.dif)-Math.abs(a.dif)),
        {click:f=>`verTitular('${f.ced}')`, totales:['esperado','ada','dif'], alto:460}), {flush:true})}`;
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
      ${card('Carga por asesor', 'Equilibrio de la cartera dentro de la casa', grafBarrasH(filas.map((f,i)=>({l:f.u.nombre, v:f.v, c:SERIES[i%3], extra:`${num(f.n)} obligaciones · recaudo ${money(f.rec)}`}))), {acc:`<button class="btn btn-sm" onclick="modalRepartoCasa()">${svg('rayo')} Repartir entre mis asesores</button><button class="btn btn-sec btn-sm" onclick="modalReasignar()">${svg('reparto')} Reasignación masiva</button>`})}`;
  }
  head('Reparto del mes', `Asignación de apertura de ${mesNombre(per)} a casas y asesores`,
    `<button class="btn btn-sec btn-sm" onclick="modalReasignar()">${svg('reparto')} Reasignación masiva</button><button class="btn btn-sm" onclick="modalPropuestaReparto()">${svg('rayo')} Proponer reparto</button>`);
  const filas = S.casas.map(c=>{ const os = vivas.filter(o=>S.asig[o.id]?.casa===c.id), rec = recaudoPeriodo(per,p=>p.casa===c.id), m = metaDe(per,c.id);
    return {id:c.id, casa:c.nombre, tipo:c.tipo, enfoque:c.enfoque, comision:c.comision, asesores:asesoresDe(c.id).length, n:os.length, tit:unico(os.map(o=>o.ced)).length, saldo:sum(os,o=>o.saldo), rec, meta:m, avance:m?rec/m*100:0, comisionV:Math.round(rec*c.comision/100)}; });
  const tot = sum(filas,f=>f.saldo);
  return `<div class="kpis k4">
      ${kpi(0,'Obligaciones repartidas', cuenta(sum(filas,f=>f.n),'num'), `${num(sum(filas,f=>f.tit))} titulares`, {ic:'reparto'})}
      ${kpi(1,'Saldo repartido', cuenta(tot), `${S.casas.length} casas · ${S.usuarios.filter(u=>u.rol==='asesor' && activo(u)).length} asesores`, {ic:'cartera', c:'var(--azul)'})}
      ${kpi(2,'Recaudo de casas externas', cuenta(sum(filas.filter(f=>f.tipo==='Externa'),f=>f.rec)), `${pct(sum(filas.filter(f=>f.tipo==='Externa'),f=>f.rec)/Math.max(recaudoPeriodo(per),1)*100)} del recaudo del mes`, {ic:'casa'})}
      ${kpi(3,'Comisiones causadas del mes', cuenta(sum(filas,f=>f.comisionV)), 'sobre recaudo identificado', {ic:'balanza', c:'var(--fucsia)'})}
    </div>
    <div class="g-21">
      ${card('Casas de cobranza', 'Reparto, avance y comisión del mes · clic para ver su cartera', tablaX('repCasas', [
        {k:'casa', t:'Casa', html:f=>`<b>${esc(f.casa)}</b><div class="mini">${esc(f.enfoque)}</div>`}, {k:'tipo', t:'Tipo'}, {k:'asesores', t:'Asesores', num:1, tipo:'num'},
        {k:'n', t:'Obligaciones', num:1, tipo:'num'}, {k:'saldo', t:'Saldo asignado', num:1, tipo:'money'}, {k:'rec', t:'Recaudo del mes', num:1, tipo:'money'},
        {k:'meta', t:'Meta del mes', num:1, tipo:'money'}, {k:'avance', t:'% meta', num:1, tipo:'pct', html:f=>f.meta?`<div style="min-width:90px">${barra(f.avance, f.avance>=45?'var(--menta)':'var(--fucsia)')}<span class="mini">${pct(f.avance)}</span></div>`:'<span class="mini">—</span>'},
        {k:'comision', t:'Comisión', num:1, txt:f=>f.comision+' %'}, {k:'comisionV', t:'Comisión causada', num:1, tipo:'money'}], filas,
        {click:f=>`verDatosObs('Cartera · ${esc(f.casa)}', S.obligaciones.filter(o=>S.asig[o.id]?.casa==='${f.id}' && o.estado!=='PAGADA'))`, totales:['n','saldo','rec','comisionV']}), {flush:true})}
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

/* ================================================================ PRODUCTIVIDAD */
VISTAS.productividad = function(){
  const per = PER_ACTUAL, prevP = periodosAnteriores(1)[0];
  if(SES.rol==='asesor'){
    const p = productividad(SES.id), eq = S.usuarios.filter(u=>u.rol==='asesor' && u.casa===SES.casa && u.id!==SES.id).map(u=>productividad(u.id)), mt = metaAsesor(SES.id);
    const prom = k => eq.length ? sum(eq,x=>x[k])/eq.length : 0;
    const dias = []; for(let d=1; d<=HOY.getDate(); d++){ const f = iso(new Date(2026,9,d)); const gs = S.gestiones.filter(g=>g.u===SES.id && iso(g.ts)===f); if(new Date(2026,9,d).getDay()!==0) dias.push({l:String(d), v:gs.length, v2:gs.filter(esContactoDirecto).length, tip:`${d} oct<br><b>${gs.length}</b> gestiones`, tip2:`${d} oct<br><b>${gs.filter(esContactoDirecto).length}</b> contactos directos`}); }
    const hist = [...periodosAnteriores(6).map(pp=>({l:mesCorto(pp), v:S.prodHist[pp]?.[SES.id]?.gestiones||0})), {l:mesCorto(per), v:p.gestiones}];
    head('Mi productividad', `${mesNombre(per)} · comparado con el promedio de mi casa`);
    return `<div class="kpis k5">
      ${kpi(0,'Gestiones del mes', cuenta(p.gestiones,'num'), `meta diaria ${num(mt.gestDia)} · casa ${num(prom('gestiones'))}`, {ic:'telefono', click:`verIndicador('gestiones','${SES.id}','mes')`})}
      ${kpi(1,'Contactabilidad', `<span data-cuenta="${p.contactabilidad}" data-fmt="pct">${pct(p.contactabilidad)}</span>`, `casa ${pct(prom('contactabilidad'))}`, {ic:'persona', c:'var(--azul)', w:p.contactabilidad, click:`verIndicador('directos','${SES.id}','mes')`})}
      ${kpi(2,'Efectividad', `<span data-cuenta="${p.efectividad}" data-fmt="pct">${pct(p.efectividad)}</span>`, 'contactos efectivos sobre directos', {ic:'diana', w:p.efectividad})}
      ${kpi(3,'Acuerdos logrados', cuenta(p.acuerdos,'num'), money(p.valorAcuerdos), {ic:'acuerdo', click:`verIndicador('acuerdos','${SES.id}','mes')`})}
      ${kpi(4,'Recaudo de mi cartera', cuenta(p.recaudo), mt.recaudo ? `${pct(p.recaudo/mt.recaudo*100,0)} de mi meta de ${money(mt.recaudo)}` : 'sin meta de recaudo', {ic:'recaudo', w:mt.recaudo?Math.min(100,p.recaudo/mt.recaudo*100):100, click:`verIndicador('recaudo','${SES.id}','mes')`})}
    </div>
    <div class="g-21">${card('Gestiones por día', 'Total y contacto directo', `${grafBarras(dias, {alto:240, fmt:v=>num(v), mi:40})}<div class="leyenda"><span><i style="background:${COL.menta}"></i>Gestiones</span><span><i style="background:${COL.azul}"></i>Contacto directo</span></div>`)}
      ${card('Tendencia de gestiones', 'Últimos meses', grafLineas([{nombre:'Gestiones', c:COL.menta, pts:hist.map(h=>h.v), area:true, vivo:true}], hist.map(h=>h.l), {alto:240, fmt:v=>num(v), mi:44}))}</div>`;
  }
  const cId = SES.rol==='coordinador' ? SES.casa : null;
  const ases = S.usuarios.filter(u=>u.rol==='asesor' && (!cId || u.casa===cId));
  const filas = ases.map(u=>{ const p = productividad(u.id), ant = S.prodHist[prevP]?.[u.id], mt = metaAsesor(u.id);
    return {id:u.id, nombre:u.nombre + (activo(u) ? '' : ' (desactivado)'), casa:casa(u.casa).nombre, ...p, ant:ant?.gestiones||0, metaG:mt.gestDia, metaR:mt.recaudo, pctMeta: mt.recaudo ? p.recaudo/mt.recaudo*100 : 0}; });
  head('Productividad', `${mesNombre(per)} · ${cId ? esc(casa(cId).nombre) : 'todas las casas'}`);
  const tot = {g:sum(filas,f=>f.gestiones), d:sum(filas,f=>f.directos), e:sum(filas,f=>f.efectivos), r:sum(filas,f=>f.recaudo), a:sum(filas,f=>f.acuerdos)};
  const top = [...filas].sort((a,b)=>b.recaudo-a.recaudo);
  return `<div class="kpis k5">
    ${kpi(0,'Gestiones', cuenta(tot.g,'num'), `${ases.length} asesores`, {ic:'telefono', click:`verIndicador('gestiones','${cId ? 'casa:'+cId : 'todos'}','mes')`})}
    ${kpi(1,'Contactabilidad', `<span data-cuenta="${tot.g?tot.d/tot.g*100:0}" data-fmt="pct">${pct(tot.g?tot.d/tot.g*100:0)}</span>`, `${num(tot.d)} contactos directos`, {ic:'persona', c:'var(--azul)', w:tot.g?tot.d/tot.g*100:0, click:`verIndicador('directos','${cId ? 'casa:'+cId : 'todos'}','mes')`})}
    ${kpi(2,'Efectividad', `<span data-cuenta="${tot.d?tot.e/tot.d*100:0}" data-fmt="pct">${pct(tot.d?tot.e/tot.d*100:0)}</span>`, 'sin contar confirmaciones dos veces', {ic:'diana', w:tot.d?tot.e/tot.d*100:0})}
    ${kpi(3,'Acuerdos del mes', cuenta(tot.a,'num'), money(sum(filas,f=>f.valorAcuerdos)), {ic:'acuerdo', click:`verIndicador('acuerdos','${cId ? 'casa:'+cId : 'todos'}','mes')`})}
    ${kpi(4,'Recaudo de su cartera', cuenta(tot.r), 'pagos del mes', {ic:'recaudo', click:`verIndicador('recaudo','${cId ? 'casa:'+cId : 'todos'}','mes')`})}
  </div>
  <div class="g-12">
    ${card('Ranking por recaudo', 'Mes en curso · cumplimiento de la meta de cada asesor', grafBarrasH(top.slice(0,8).map((f,i)=>({l:f.nombre, v:f.recaudo, c:i<3?COL.menta:COL.azul, onclick:`verIndicador('recaudo','${f.id}','mes')`,
      extra:`${f.metaR ? pct(f.pctMeta,0)+' de '+money(f.metaR) : 'sin meta'} · ${num(f.gestiones)} gestiones`}))))}
    ${card('Detalle por asesor', 'Contactabilidad = contacto directo ÷ gestiones · efectividad = contacto efectivo ÷ directo', tablaX('prodAse', [
      {k:'nombre', t:'Asesor', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'casa', t:'Casa'}, {k:'gestiones', t:'Gestiones', num:1, tipo:'num'},
      {k:'ant', t:'Gestiones mes anterior', num:1, tipo:'num'}, {k:'titulares', t:'Titulares tocados', num:1, tipo:'num'},
      {k:'contactabilidad', t:'Contactabilidad', num:1, tipo:'pct'}, {k:'efectividad', t:'Efectividad', num:1, tipo:'pct'},
      {k:'acuerdos', t:'Acuerdos', num:1, tipo:'num'}, {k:'recaudo', t:'Recaudo', num:1, tipo:'money'},
      {k:'metaR', t:'Meta de recaudo del mes', num:1, tipo:'money'}, {k:'pctMeta', t:'% de la meta', num:1, tipo:'pct'}, {k:'metaG', t:'Meta de gestiones diarias', num:1, tipo:'num'}],
      filas, {totales:['gestiones','acuerdos','recaudo','metaR'], click:f=>`verIndicador('gestiones','${f.id}','mes')`}), {flush:true})}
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
  ${tarjetaAlertas(editable)}
  ${tarjetaReglas(editable)}`;
};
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
      {acc:`<span class="bdg ${vig?'bdg-menta vivo':'bdg-gris'}">${vig?'Vigente':'Vencida'}</span>${c.extensiones?.length?`<span class="bdg bdg-azul">extendida</span>`:''}${puede ? `<button class="btn btn-sec btn-xs" onclick="modalExtenderCampana('${c.id}')">${svg('calendario')} Extender</button>` : ''}<button class="btn btn-sec btn-xs" onclick="verDatosCampana('${c.id}')">${svg('ojo')} Ver datos</button>`});
  }).join('');
};
function verDatosCampana(id){
  const c = S.campanas.find(x=>x.id===id);
  verDatos(`Campaña ${c.id}`, [{k:'ob', t:'Obligación'}, {k:'nombre', t:'Titular'}, {k:'ced', t:'Cédula'}, {k:'saldo', t:'Saldo actual', num:1, tipo:'money'}, {k:'valor', t:'Valor promo', num:1, tipo:'money'}, {k:'pago', t:'Pagó en vigencia', num:1, tipo:'money'}, {k:'casaN', t:'Casa'}],
    c.items.map(it=>{ const o = ob(it.ob); return {ob:it.ob, ced:o.ced, nombre:tit(o.ced).nombre, saldo:o.saldo, valor:it.valor, pago:sum(S.pagos.filter(p=>p.ob===it.ob && p.fecha>=c.desde && p.fecha<=c.hasta),p=>p.valor), casaN:casa(S.asig[it.ob]?.casa).nombre}; }),
    {click:f=>`cerrarModal();verTitular('${f.ced}')`, totales:['saldo','valor','pago']});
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
      {k:'nombre', t:'Nombre', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'usuario', t:'Usuario'}, {k:'rolN', t:'Perfil'}, {k:'casaN', t:'Casa'}, {k:'cargaN', t:'Obligaciones', num:1, tipo:'num'},
      {k:'estadoN', t:'Estado', html:f=>`<span class="bdg ${f.activo?'bdg-menta':'bdg-gris'}">${f.estadoN}</span>`},
      {k:'acc', t:'', noXl:1, html:f=>f.editable ? `<button class="btn btn-sec btn-xs" onclick="event.stopPropagation();cambiarActivo('${f.id}')">${f.activo?'Desactivar':'Activar'}</button>` : ''}],
    lista.map(u=>({id:u.id, nombre:u.nombre, usuario:u.usuario, rolN:ROLES[u.rol].nombre, casaN:casa(u.casa)?.nombre||'—', cargaN:Object.values(S.asig).filter(a=>a.asesor===u.id).length,
      activo:activo(u), estadoN:activo(u)?'Activo':'Desactivado', editable: puedeEditarUsuario(u)}))), {flush:true});
  if(coord) return tabla;
  return `<div class="grid2">${card('Casas de cobranza', 'Comisión sobre el recaudo identificado', tablaX('casas', [{k:'nombre', t:'Casa', html:f=>`<b>${esc(f.nombre)}</b>`}, {k:'tipo', t:'Tipo'}, {k:'enfoque', t:'Enfoque'}, {k:'comision', t:'Comisión', num:1, txt:f=>f.comision+' %'}, {k:'participacion', t:'Participación en el reparto', num:1, txt:f=>f.participacion? f.participacion+' %':'—'}], S.casas), {flush:true})}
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
  if(!['asesor','coordinador','recaudo'].includes(rol) || (coord && rol!=='asesor')) return toast('err','Perfil no permitido');
  const n = Math.max(...S.usuarios.map(u=>+String(u.id).replace(/\D/g,'')||0)) + 1, id = 'U'+String(n).padStart(2,'0');
  const clave = 'Demo' + String(1000 + Math.floor(Math.random()*9000));
  S.usuarios.push({id, usuario, clave, nombre, rol, casa:casaId, cargo: rol==='asesor' ? 'Asesor de cobranza' : rol==='coordinador' ? 'Coordinador de casa' : 'Analista de recaudo', activo:true, creadoPor:SES.id, creadoTs:ahora()});
  auditar(SES.id, 'Usuario creado', `${nombre} (${usuario}) · ${ROLES[rol].nombre} · ${casa(casaId).nombre}`); indexar(); guardar();
  modal(`<div class="modal-h"><div><h3>Usuario creado</h3><p>${esc(nombre)} · ${ROLES[rol].nombre} · ${esc(casa(casaId).nombre)}</p></div><button class="btn-ic" onclick="cerrarModal();render()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b"><p>Entrega estos datos al usuario. La clave no se vuelve a mostrar.</p><div class="dl" style="margin-top:10px"><div class="dt"><div class="dt-l">Usuario</div><div class="dt-v">${esc(usuario)}</div></div><div class="dt"><div class="dt-l">Clave de demostración</div><div class="dt-v">${clave}</div></div></div>
      <p class="mini" style="margin-top:8px">En la versión real, el usuario cambia la clave en su primer ingreso.</p></div>
    <div class="modal-f"><button class="btn" onclick="cerrarModal();render()">Listo</button></div>`);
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
  return card('Registro de acciones', `${num(S.audit.length)} eventos`, tablaX('audit', [{k:'ts', t:'Fecha y hora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, {k:'usuario', t:'Usuario'}, {k:'accion', t:'Acción'}, {k:'det', t:'Detalle'}],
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
        <p class="mini" style="margin-top:4px">Con esa cantidad, el acuerdo pasa a incumplido y la obligación vuelve a gestión. Por defecto 2.</p></div>
    </div>
    ${editable ? `<div class="fila" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-sm" onclick="guardarReglas()">${svg('check')} Guardar reglas</button></div>` : ''}`);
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
      <div class="modal-b"><p>Con la regla nueva, <b>${sim.rompe.length}</b> acuerdo(s) vigentes pasan a incumplido y <b>${sim.recupera.length}</b> que había roto la regla vuelven a vigente.</p>
        <p class="mini" style="margin-top:8px">Solo se recuperan los que rompió la regla automática. Los acuerdos ya firmados conservan en su documento la regla con la que se crearon.</p></div>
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
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn" onclick="extenderCampana('${c.id}')">${svg('check')} Extender</button></div>`);
}
function extenderCampana(cid){
  const c = S.campanas.find(x=>x.id===cid), h = $('#exH').value; if(!c || !puedePromo()) return cerrarModal();
  if(!h || h <= c.hasta || h < iso(HOY)) return toast('err','Fecha no válida','Debe ser posterior a la vigencia actual y no anterior a hoy.');
  (c.extensiones ||= []).push({de:c.hasta, a:h, ts:ahora(), u:SES.id}); const antes = c.hasta; c.hasta = h;
  auditar(SES.id, 'Campaña extendida', `${c.id}: del ${fecha(antes)} al ${fecha(h)}`); guardar(); cerrarModal(); render();
  toast('ok','Vigencia extendida', `${esc(c.nombre)} vence ahora el ${fecha(h)}`);
}
