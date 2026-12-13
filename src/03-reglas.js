/* ============================================================================
   03 · REGLAS DE NEGOCIO — funciones puras sobre el estado S (sin pintar nada)
   Estas reglas son las que pasarán tal cual a la API cuando el sistema vaya a SQL.
   Fuentes: conversación con la directora de cobranza (2026-10-14) y práctica del sector.
   ============================================================================ */

/* ---------------------------------------------------------------- mora y franjas */
const diasMora = o => o.fMora ? Math.max(0, Math.round((HOY - aFecha(o.fMora)) / DIA)) : 0;   // sin fecha de mora en la base: 0 (antes la API inventaba 2020-01-01)
const franjaDe = o => FRANJAS.find(f=>{ const d = diasMora(o); return d >= f.min && d <= f.max; }) || FRANJAS[0];
/* franjas = escala de severidad en una sola tinta (marca: máximo 3 series; la mora es negativa → fucsia) */
const COL_FRANJA = {F1:'#A3115840', F2:'#A3115866', F3:'#A3115899', F4:'#A31158CC', F5:'#A31158'};   // tema del cliente
/* Cuota original del crédito (retroalimentación 2026-10-17). En producción viene de la base del banco (o.cuotaOrig).
   En la demo se ESTIMA con el capital y el plazo típico del producto a 1,8 % mensual (cuota fija), sin tocar el
   generador de datos. */
const PLAZO_PRODUCTO = {'Tarjeta de crédito':36, 'Libre inversión':60, 'Crédito rotativo':24, 'Libranza':72, 'Vehículo':60, 'Microcrédito':24};
function cuotaOriginal(o){
  if(o.cuotaOrig) return o.cuotaOrig;
  if(!(o.capital > 0)) return 0;   // el asesor no recibe el capital comprado (auditoría 13/12)
  const n = PLAZO_PRODUCTO[o.producto] || 36, i = .018;
  return Math.round(o.capital * i / (1 - Math.pow(1 + i, -n)) / 1000) * 1000;
}

/* ---------------------------------------------------------------- titular: tipo de cartera
   monoproducto (1 obligación) · multiproducto (2+ con el mismo banco) · multibanco (2+ bancos) */
function tipoCartera(ced){
  const obs = IX.obsDe[ced] || [];
  if(obs.length <= 1) return 'Monoproducto';
  return unico(obs.map(o=>o.banco)).length > 1 ? 'Multibanco' : 'Multiproducto';
}
const saldoTitular = ced => sum(IX.obsDe[ced]||[], o=>o.saldo);
const enMarcador = o => !o.esp && o.estado!=='PAGADA' && o.estado!=='DEVUELTA';
const asigDe = id => S.asig[id] || null;

/* ---------------------------------------------------------------- gestión y contactabilidad */
const gestionesDe = id => (IX.gesDe[id] || []);
const ultimaGestion = id => { const g = gestionesDe(id); return g.length ? g[g.length-1] : null; };
const esContactoDirecto = g => g.contacto==='DIRECTO';
const esEfectivo = g => !!TIP[g.tip]?.ef;
/** Promesas incumplidas del titular: promesa con fecha vencida y sin pago entre la promesa y la fecha. */
function promesasIncumplidas(ced){
  const obs = IX.obsDe[ced] || [];
  /* incumplida solo cuando pasan los 2 días hábiles de gracia después de la fecha prometida (Mario 2026-10-22) */
  return obs.reduce((n,o)=>n + gestionesDe(o.id).filter(g=>g.tip==='PRO' && g.agenda && sumarHabiles(g.agenda, 2) < iso(HOY) &&
    !(IX.pagDe[o.id]||[]).some(p=>p.fecha >= iso(g.ts) && p.fecha <= sumarHabiles(g.agenda, 2))).length, 0);
}

/* ---------------------------------------------------------------- política de condonación
   Descuento máximo de política = matriz[franja de mora][tramo de capital] × factor de la modalidad.
   Pago total: 100 % del máximo · cuotas: se reduce según el plazo · abono: sin descuento. */
function tramoCapital(saldo){ const t = S.politica.tramosCap; return saldo <= t[0] ? 0 : saldo <= t[1] ? 1 : 2; }
function factorModalidad(modalidad, cuotas){
  const f = S.politica.factor;
  if(modalidad==='TOTAL') return f.TOTAL; if(modalidad==='ABONO') return f.ABONO;
  return cuotas <= 6 ? f.C6 : cuotas <= 12 ? f.C12 : f.C24;
}
function descuentoMaxPolitica(o, modalidad='TOTAL', cuotas=1){
  if(!S.politica.activa) return 0;
  const fi = FRANJAS.indexOf(franjaDe(o));
  return Math.round(S.politica.matriz[fi][tramoCapital(o.saldo)] * factorModalidad(modalidad, cuotas) * 10) / 10;
}
/** Campaña SMS promo vigente para la obligación (salta la tabla de política si el valor se respeta). */
function promoVigente(obId, fechaRef=iso(HOY)){
  let mejor = null;   // si está en varias campañas vigentes, la más favorable para el titular (fase 5, verificación)
  for(const c of S.campanas){ if(c.desde <= fechaRef && c.hasta >= fechaRef){ const it = c.items.find(i=>i.ob===obId); if(it && (!mejor || it.valor < mejor.valor)) mejor = {...it, campana:c}; } }
  return mejor;
}
const NIVELES = ['asesor','coordinador','direccion'];
const tieneCoordinador = casaId => !!casaId && S.usuarios.some(u=>u.rol==='coordinador' && u.casa===casaId && u.activo !== false);
/** Quién puede aprobar una negociación. Atribución por cargo y nunca por encima de la política,
    salvo dirección (comité). Devuelve {nivel, enLinea, fueraPolitica, motivo}. */
function nivelAprobacion(o, modalidad, cuotas, descPct, rolActual, valorPropuesto){   // valorPropuesto: el valor exacto del simulador (el % del deslizador es entero)
  const max = descuentoMaxPolitica(o, modalidad, cuotas), a = S.atrib;
  const promo = promoVigente(o.id);
  if(promo && modalidad==='TOTAL' && (valorPropuesto ?? valorConDescuento(o.saldo, descPct)) >= promo.valor)
    return {nivel:'asesor', enLinea:true, fueraPolitica:false, promo:true, max, motivo:'SMS promo vigente: el valor respeta la promoción y no pasa por la tabla de política.'};
  if(descPct <= 0) return {nivel:'asesor', enLinea:true, max, motivo:'Sin descuento.'};
  const fuera = descPct > max;
  let nivel = fuera ? 'direccion' : descPct <= Math.min(max, a.asesor) ? 'asesor' : descPct <= Math.min(max, a.coordinador) ? 'coordinador' : 'direccion';
  /* casa sin coordinador (equipo interno: la directora decide directo, conversación p26): sube a dirección */
  if(nivel==='coordinador' && !tieneCoordinador(S.asig[o.id]?.casa)) nivel = 'direccion';
  const propio = NIVELES.indexOf(rolActual==='admin' ? 'direccion' : rolActual);
  const enLinea = propio >= 0 && NIVELES.indexOf(nivel) <= propio;
  return {nivel, enLinea, fueraPolitica:fuera, max,
    motivo: fuera ? `El descuento supera el máximo de política (${pct(max)}): va a comité de dirección.` :
            enLinea ? 'Dentro de su atribución: el acuerdo se aprueba en línea.' :
            `Supera su atribución: lo aprueba ${nivel==='coordinador' ? 'el coordinador de la casa' : 'la dirección'}.`};
}
/** Plan de cuotas: la última absorbe el redondeo. */
function planCuotas(valor, n, f0){
  const base = Math.floor(valor/n/1000)*1000, out = [];
  const d0 = aFecha(f0), mesK = k => { const y = d0.getFullYear(), m = d0.getMonth() + k, ult = new Date(y, m + 1, 0).getDate(); const f0k = new Date(y, m, Math.min(d0.getDate(), ult), 12), mesN = f0k.getMonth(); let f = f0k; while(!esHabil(f)) f = new Date(f.getTime() + DIA);
    if(f.getMonth() !== mesN){ let b = f0k; while(!esHabil(b)) b = new Date(b.getTime() - DIA); if(k > 0 || b >= new Date(HOY.getFullYear(), HOY.getMonth(), HOY.getDate())) f = b; }   // Mario 13/12: si correrla al siguiente hábil la pasa al otro mes, va al hábil anterior (nunca un mes sin cuota); la primera nunca antes de hoy
    return iso(f); };   // Mario 13/12: si cae en sábado, domingo o festivo, pasa al siguiente día hábil   // auditoría 13/12 (2.13): cada mes, no cada 30 días
  for(let k=0;k<n;k++) out.push({n:k+1, fecha:mesK(k), valor: k===n-1 ? valor - base*(n-1) : base, pagado:0});
  return out;
}

/* ---------------------------------------------------------------- pago desagregado (la directora, 07/11 y POLITICAS1)
   Lo que paga el titular = solución para la empresa + honorarios de la casa (% sobre la solución) + IVA sobre los honorarios.
   Ejemplo de ella: solución $800.000 + honorarios 25 % $200.000 + IVA 19 % $38.000 = el titular paga $1.038.000.
   Configurable por empresa, nada quemado: el % de honorarios es de cada casa (casa.comision; el equipo interno no cobra)
   y el IVA es un parámetro de Políticas. La política de descuentos se valida sobre la solución y al saldo solo se
   aplica la solución; los honorarios y el IVA se liquidan a la casa. Un acuerdo guarda el % con que se pactó (desg). */
function desg(){ cfg(); return S.cfg.desagregado ||= {activo:true, iva:19}; }
const honDeCasa = casaId => desg().activo ? (+(IX.casa?.[casaId]?.comision) || 0) : 0;
/** Desde la solución: cuánto paga el titular. */
function desglosar(solucion, pctHon, pctIva = desg().iva){
  const hon = Math.round(solucion*pctHon/100), iva = Math.round(hon*pctIva/100);
  return {sol:solucion, hon, iva, total:solucion + hon + iva, pctHon, pctIva};
}
/** Desde lo que pagó el titular (lo que llega al banco): qué parte es solución, honorarios e IVA. Suma exacta. */
function desglosarBruto(bruto, pctHon, pctIva = desg().iva){
  if(!pctHon) return {sol:bruto, hon:0, iva:0, total:bruto, pctHon:0, pctIva};
  const sol0 = Math.round(bruto/(1 + pctHon/100*(1 + pctIva/100))), hon = Math.round(sol0*pctHon/100), iva = Math.round(hon*pctIva/100);
  return {sol:bruto - hon - iva, hon, iva, total:bruto, pctHon, pctIva};   // el residuo del redondeo queda en la solución
}
/** Desglose de un pago: el guardado al aplicarlo o, si no lo tiene, el del acuerdo pactado con el desagregado.
    Un pago sin acuerdo, o de un acuerdo anterior al desagregado, es todo solución (así bajó el saldo; verificación
    independiente 2026-11-27). Si un pago sin acuerdo de una casa externa lleva honorarios está por confirmar. */
function desglosePago(p, ac){
  if(p.desg) return p.desg;
  ac ||= p.acuerdo ? S.acuerdos.find(a=>a.id===p.acuerdo) : null;
  return ac?.desg ? desglosarBruto(p.valor, ac.desg.pctHon, ac.desg.pctIva) : desglosarBruto(p.valor, 0);
}
/** Solución de un acuerdo (lo que se le condona y suma a la meta); los acuerdos anteriores al desagregado valen lo pactado. */
const solucionDe = a => a?.desg ? a.desg.sol : (a?.valor || 0);
/** Plan de pagos con el desagregado: las cuotas son lo que paga el titular. */
function planDesagregado(solucion, mod, n, f0, casaId, fijo){
  const dz = fijo ? desglosar(solucion, fijo.pctHon, fijo.pctIva) : desglosar(solucion, honDeCasa(casaId));
  return {dz, plan: mod==='CUOTAS' ? planCuotas(dz.total, n, f0) : [{n:1, fecha:f0, valor:dz.total, pagado:0}]};
}
const desgGuardado = dz => ({sol:dz.sol, hon:dz.hon, iva:dz.iva, pctHon:dz.pctHon, pctIva:dz.pctIva});
/** b06 (Mario 13/12): lo mínimo que el asesor puede aceptar en pago total sin pedir aprobación, por obligación viva:
    saldo con el descuento hasta su atribución (nunca por encima del máximo de la política), redondeado como el simulador,
    más honorarios e IVA de la casa. Si hay SMS promo vigente y es menor, manda la promo. */
function pagoMinimoAtrib(obs, rol){
  const at = S.atrib[rol==='coordinador' ? 'coordinador' : 'asesor'] || 0;
  return obs.filter(o=>!o.esp && o.estado!=='DEVUELTA' && o.estado!=='PAGADA' && o.saldo > 0).reduce((acc, o)=>{
    const d = Math.min(at, descuentoMaxPolitica(o, 'TOTAL', 1)), sol = valorConDescuento(o.saldo, d);
    const dz = desglosar(sol, honDeCasa(S.asig[o.id]?.casa)), promo = promoVigente(o.id);
    const v = promo && promo.valor < dz.total ? promo.valor : dz.total;
    return {total:acc.total + v, sol:acc.sol + (promo && promo.valor < dz.total ? desglosarBruto(promo.valor, honDeCasa(S.asig[o.id]?.casa)).sol : sol), n:acc.n + 1, desc:Math.max(acc.desc, d), promo:acc.promo || (promo && promo.valor < dz.total)};
  }, {total:0, sol:0, n:0, desc:0, promo:false});
}
/** Liquidación a casas del mes: de lo recaudado, qué es de la empresa (solución) y qué se le paga a cada casa
    (honorarios + IVA). Hoy se hace a mano y tarda unos 30 días (la directora, 07/11). */
function liquidacionCasas(per){
  const acs = Object.fromEntries(S.acuerdos.map(a=>[a.id,a]));
  const filas = S.casas.map(c=>({id:c.id, casa:c.nombre, tipo:c.tipo, pctHon:+c.comision || 0, n:0, bruto:0, sol:0, hon:0, iva:0, pagar:0}));
  const ixf = Object.fromEntries(filas.map(f=>[f.id,f])), detalle = [];
  pagosPeriodo(per).forEach(p=>{
    const d = desglosePago(p, p.acuerdo ? acs[p.acuerdo] : null), f = ixf[p.casa] || ixf.INT; if(!f) return;
    f.n++; f.bruto += p.valor; f.sol += d.sol; f.hon += d.hon; f.iva += d.iva; f.pagar += d.hon + d.iva;
    detalle.push({id:p.id, fecha:p.fecha, ced:p.ced, ob:p.ob, casa:f.casa, asesor:p.asesor, acuerdo:p.acuerdo || '', bruto:p.valor, sol:d.sol, pctHon:d.pctHon, hon:d.hon, iva:d.iva, pagar:d.hon + d.iva});
  });
  return {filas, detalle};
}

/* ---------------------------------------------------------------- acuerdos */
const acuerdosDe = id => IX.acDe[id] || [];
const acuerdoVigente = id => acuerdosDe(id).find(a=>a.estado==='VIGENTE') || null;
const porRecaudarAcuerdo = a => sum(a.cuotas, c=>Math.max(0, c.valor - c.pagado));
const proximaCuota = a => a.cuotas.find(c=>c.pagado < c.valor) || null;
/** Avance del plan (retroalimentación 2026-10-17): cuotas pagas de cuántas y cuotas vencidas sin pago.
    Una cuota está pagada cuando su pago cubre el valor; está vencida si su fecha ya pasó y no se cubrió. */
function avanceAcuerdo(a){
  const hoy = iso(HOY), total = a.cuotas.length;
  const pagas = a.cuotas.filter(c=>c.pagado >= c.valor).length, vencidas = a.cuotas.filter(c=>c.pagado < c.valor && c.fecha < hoy).length;
  return {pagas, total, vencidas, alDia: vencidas===0, texto:`${pagas} de ${total}`};
}
/** Estado del acuerdo para leerlo de un vistazo: vigente al día, vigente con cuota caída, cumplido o incumplido. */
function estadoAcuerdoTxt(a){
  if(a.estado!=='VIGENTE') return ({CUMPLIDO:'Cumplido', INCUMPLIDO:'Incumplido', REEMPLAZADO:'Renegociado'})[a.estado] || a.estado.toLowerCase();
  const v = avanceAcuerdo(a).vencidas;
  if(!v) return 'Vigente · al día';
  const caidas = `${v} cuota${v>1?'s':''} caída${v>1?'s':''}`, rompen = typeof cuotasQueRompen==='function' ? cuotasQueRompen(a) : v;
  /* por qué sigue vigente aunque tenga cuotas caídas: plata que llegó y falta aplicar, o días de gracia */
  return rompen < v ? `Vigente · ${caidas}, ${rompen===0 && v>0 ? 'pago por confirmar o en días de gracia' : 'en días de gracia'}` : `Vigente · ${caidas}`;
}
const colEstadoAcuerdo = a => a.estado==='CUMPLIDO' ? 'bdg-menta' : a.estado==='INCUMPLIDO' ? 'bdg-fucsia' : a.estado==='REEMPLAZADO' ? 'bdg-gris' : avanceAcuerdo(a).alDia ? 'bdg-azul' : 'bdg-fucsia';
/** Situación de cada obligación del titular (para el resumen "2 obligaciones: 1 con acuerdo al día · 1 en mora"). */
function situacionOb(o){
  if(o.estado==='PAGADA') return 'pagada';
  if(o.estado==='DEVUELTA') return 'devuelta';
  if(o.esp) return 'especial';
  const ac = acuerdoVigente(o.id);
  if(ac) return avanceAcuerdo(ac).alDia ? 'acuerdo_al_dia' : 'acuerdo_caido';
  return 'mora';
}
const SITUACION_TXT = {acuerdo_al_dia:['con acuerdo al día'], acuerdo_caido:['con acuerdo y cuota caída'], mora:['en mora sin acuerdo'],
  especial:['en estado especial'], pagada:['pagada','pagadas'], devuelta:['devuelta al banco','devueltas al banco']};
function resumenObligaciones(obs){
  const n = {}; obs.forEach(o=>{ const s = situacionOb(o); n[s] = (n[s]||0) + 1; });
  return Object.keys(SITUACION_TXT).filter(k=>n[k]).map(k=>({k, n:n[k], t:(n[k]>1 && SITUACION_TXT[k][1]) || SITUACION_TXT[k][0]}));
}
/** Auditoría 13/12 (2.14): valor con descuento redondeado a $ 1.000 HACIA ARRIBA y nunca mayor que el saldo; así el
    redondeo nunca condona más de lo que dice el porcentaje ni pide más que la deuda. */
const valorConDescuento = (saldo, d) => Math.min(saldo, Math.ceil(saldo*(1-d/100)/1000)*1000);
/** % de acuerdos exigibles al día, o null si todavía no hay cuotas exigibles (se muestra "Sin dato", nunca 0 %). */
function cumplimientoAcuerdos(lista){
  const exigibles = lista.flatMap(a=>a.cuotas.filter(c=>c.fecha <= iso(HOY)));
  return exigibles.length ? sum(exigibles, c=>c.pagado >= c.valor ? 1 : 0) / exigibles.length * 100 : null;
}
/* ---------------------------------------------------------------- PAZ Y SALVO AUTOMÁTICO (Mario 2026-10-22)
   Se genera apenas la obligación queda en cero (queda en la pestaña "Paz y salvo" de la ficha) y se envía solo a los 3
   días hábiles, como dijo la directora, al mismo correo al que se envió el acuerdo (o al principal si no hubo acuerdo).
   Si no pasa la validación queda retenido hasta que recaudo o dirección lo libere. Se puede reenviar desde la ficha. */
function destinoPys(o, ac){
  const t = tit(o.ced), activos = new Set(datosActivos(t, 'email').map(x=>x.v.toLowerCase()));
  const ultimo = a => Math.max(a.ts || 0, ...(a.reenvios || []).map(r=>r.ts));                       // el más reciente confirmado
  const conCorreo = [ac, ...acuerdosDe(o.id).slice().sort((a,b)=>ultimo(b)-ultimo(a))].filter(a=>a?.correoEnvio && activos.has(a.correoEnvio.toLowerCase()));
  return conCorreo[0]?.correoEnvio || t?.email || '';                                                // dado de baja: el principal
}
/** Envía (simulado) un paz y salvo: queda la constancia de a qué correo, cuándo y quién. */
function enviarPys(p, correo, uId){
  if(!correo) { p.sinCorreo = true; return false; }
  (p.envios ||= []).push({ts:ahora(), correo, u:uId}); p.enviadoA = correo; delete p.sinCorreo;
  auditar(uId, 'Paz y salvo enviado', `${p.id} · ${p.ob} · ${correo}`); return true;
}
/** Los programados cuya fecha ya llegó se emiten y se envían solos (corre al abrir el aplicativo). */
function emitirPysVencidos(){
  let n = 0;
  S.pys.filter(p=>p.estado==='PROGRAMADO' && p.emision <= iso(HOY)).forEach(p=>{ p.estado = 'EMITIDO'; enviarPys(p, destinoPys(ob(p.ob), S.acuerdos.find(a=>a.id===p.acuerdo)), 'SISTEMA'); n++; });   // el correo se decide al enviar
  if(n) guardar();
  return n;
}
/* ---------------------------------------------------------------- CAMBIO DE ACUERDO (Mario 2026-10-22)
   Una obligación con acuerdo vigente no admite otro. El asesor puede cambiarlo dejando el motivo: el anterior queda
   REEMPLAZADO (no cuenta como incumplido: el cliente renegoció), ligado al nuevo, y conserva sus pagos, que ya bajaron el
   saldo. El nuevo parte del saldo de hoy. Un pago que llegue con la referencia del acuerdo viejo se abona al nuevo. */
function reemplazarAcuerdo(viejoId, nuevoId, motivo, uId){
  const v = S.acuerdos.find(a=>a.id===viejoId), n = S.acuerdos.find(a=>a.id===nuevoId);
  if(!v || !n || !(v.estado === 'VIGENTE' || v.estado === 'INCUMPLIDO')) return false;   // roto mientras su cambio esperaba aprobación: el cliente ya había renegociado
  const yaRoto = v.estado === 'INCUMPLIDO', conCuota = !yaRoto && cuotaCompletaPagada(v);   // roto por el sistema antes de aprobarse el cambio: sigue incumplido (Mario)
  /* Mario 2026-10-22: con al menos una cuota completa pagada el anterior queda "Renegociado" (estado interno
     REEMPLAZADO) y solo cuenta el vigente; sin ninguna cuota completa queda Incumplido (cuenta en el registro del
     cliente) y cuentan los dos. */
  if(conCuota) v.estado = 'REEMPLAZADO';
  else if(!yaRoto){ v.estado = 'INCUMPLIDO'; v.incumplidoTs = v.incumplidoTs || ahora(); v.incumplidoPorCambio = true; }
  delete v.rotoPorSistema;                                          // ligado al nuevo: un pago no lo revive
  v.reemplazadoPor = nuevoId; v.reemplazoMotivo = motivo; v.reemplazoTs = ahora(); v.reemplazoU = uId;
  n.reemplazaA = viejoId;
  auditar(uId, conCuota ? 'Acuerdo renegociado' : 'Acuerdo incumplido por cambio', `${viejoId} → ${nuevoId} · ${motivo}`);
  return true;
}
/** ¿El acuerdo tiene al menos una cuota pagada completa? (umbral de Mario para renegociar sin contarlo como incumplido) */
const cuotaCompletaPagada = a => (a.cuotas || []).some(c=>c.pagado >= c.valor && c.valor > 0);
/** Un acuerdo renegociado no suma como acuerdo logrado ni suma su valor: solo cuenta el vigente (Mario 2026-10-22). */
const cuentaComoLogrado = a => a.estado !== 'REEMPLAZADO';
/** Valor que suma un acuerdo logrado: el incumplido por cambio cuenta en cantidad, pero no suma su valor (Mario 2026-10-22). */
const valorLogrado = a => a.incumplidoPorCambio ? 0 : solucionDe(a);   // con el desagregado, cuenta la solución (no honorarios ni IVA)
/** El acuerdo vigente de la cadena: si el que se pide fue reemplazado, el que lo reemplazó (y así sucesivamente). */
function acuerdoFinal(ac){ let n = 0; while(ac && ac.estado!=='VIGENTE' && ac.reemplazadoPor && n++ < 20) ac = S.acuerdos.find(a=>a.id===ac.reemplazadoPor); return ac; }
/** El acuerdo y todos los que reemplazó (A→B→C: para C son C, B y A). */
function cadenaAcuerdo(a){ const s = new Set(); let x = a, n = 0; while(x && n++ < 20){ s.add(x.id); x = x.reemplazaA ? S.acuerdos.find(y=>y.id===x.reemplazaA) : null; } return s; }
function nuevoIdAcuerdo(){ const n = S.seq.ac++; return {id:`AC-2026-${String(n).padStart(6,'0')}`, ref:'REF'+String(700000+n*7)}; }

/* ---------------------------------------------------------------- recaudo: cruce automático
   Plan A: la pasarela trae la referencia del acuerdo → identificado sin intervención.
   Plan B: soporte cargado por el asesor/casa ↔ movimiento del extracto (misma cuenta, mismo valor, ±3 días).
   Lo que no cruza queda "sin identificar" para gestión manual. Devuelve los pares encontrados. */
function cruzarRecaudo(){
  const pend = S.movimientos.filter(m=>m.estado==='PENDIENTE'), sops = S.soportes.filter(s=>s.estado==='PENDIENTE');
  const res = [];
  pend.forEach(m=>{
    let par = null;
    if(m.cuenta==='PAS'){
      const ref = (m.desc.match(/REF\d+/)||[])[0], ac = ref && S.acuerdos.find(a=>a.ref===ref);
      if(ac) par = {tipo:'PASARELA', ac};
    }else{
      const s = sops.find(s=>!s._usado && s.cuenta===m.cuenta && s.valor===m.valor && Math.abs(aFecha(s.fecha)-aFecha(m.fecha)) <= 3*DIA);
      if(s){ s._usado = true; par = {tipo:'SOPORTE', s}; }
    }
    res.push({m, par});
  });
  sops.forEach(s=>delete s._usado);
  return res;
}
/** Registra el resultado del cruce: lo que se encontró en el extracto se APLICA solo al saldo (decisión de Mario
    2026-10-22: tres estados del pago, aplicación automática); lo de la pasarela queda por confirmar hasta ver el abono;
    lo que no se sabe de quién es queda en "plata sin dueño". */
function registrarCruce(res, uId){
  let ok = 0, no = 0; const nuevos = [];
  res.forEach(({m, par})=>{
    if(!par){ m.estado = 'SIN_IDENTIFICAR'; no++; return; }
    const obId = par.tipo==='PASARELA' ? par.ac.ob : par.s.ob, o = ob(obId), a = asigDe(obId);
    const p = {id:'PG'+String(S.seq.pago++).padStart(6,'0'), ob:obId, ced:o.ced, fecha:m.fecha, valor:m.valor, canal: par.tipo==='PASARELA' ? 'Pasarela' : 'Consignación', cuenta:m.cuenta,
      origen:par.tipo, estado: par.tipo==='PASARELA' ? 'EN_TRANSITO' : 'IDENTIFICADO', casa:a?.casa||'INT', asesor:a?.asesor||null, acuerdo: par.tipo==='PASARELA' ? par.ac.id : (acuerdoVigente(obId)?.id||null),
      tipo: par.tipo==='PASARELA' ? (par.ac.modalidad==='TOTAL' ? 'Pago total' : 'Cuota de acuerdo') : 'Cuota de acuerdo', mov:m.id};
    S.pagos.push(p); m.estado = 'CONCILIADO'; m.pago = p.id; if(p.estado==='IDENTIFICADO') nuevos.push(p);
    if(par.s){ par.s.estado = 'CONCILIADO'; par.s.mov = m.id; cerrarDuplicadosSoporte(par.s); }
    ok++;
  });
  indexar(); nuevos.forEach(p=>aplicarPago(p, uId));
  auditar(uId, 'Cruce de recaudo', `${ok} movimientos cruzados (${nuevos.length} pagos aplicados al saldo) · ${no} quedan como plata sin dueño · lo de la pasarela queda por confirmar hasta ver el abono en el banco`);
  indexar(); guardar();
  return {ok, no};
}
/* ---------------------------------------------------------------- LOS TRES ESTADOS DEL PAGO (Mario 2026-10-22)
   Lo que ve la gente: Por confirmar (reportado: soporte cargado o pago por la pasarela, aún no visto en el extracto),
   Aplicado (visto en el extracto, del cliente y descontado del saldo, todo de una vez) y No llegó (nunca apareció en el
   banco). La plata que entra sin saber de quién es no es un estado del pago: es la bandeja "Plata sin dueño". */
const ESTADO_PAGO = {APLICADO:'Aplicado', IDENTIFICADO:'Por confirmar', EN_TRANSITO:'Por confirmar', RECHAZADO:'No llegó'};
const estadoPago = p => ESTADO_PAGO[p.estado] || 'Por confirmar';
const estadoSoporte = s => s.estado==='CONCILIADO' ? 'Aplicado' : s.estado==='NO_LLEGO' ? 'No llegó' : s.estado==='DUPLICADO' ? 'Duplicado' : 'Por confirmar';
const BDG_PAGO = {'Aplicado':'bdg-menta', 'Por confirmar':'bdg-azul', 'No llegó':'bdg-fucsia', 'Duplicado':'bdg-gris'};
/* Auditoría 13/12 (1.6): la misma plata no puede aplicarse dos veces.
   · Un comprobante pendiente igual a otro de la misma obligación (mismo valor, ±3 días) es el mismo pago: se rechaza al cargarlo.
   · Cuando un comprobante cruza, los iguales que quedaban de esa obligación pasan a DUPLICADO (ya no esperan otra consignación).
   · Cuando cartera aplica plata sin dueño a una obligación (solicitud o a mano), el comprobante pendiente de esa obligación
     que corresponde (valor ±2 % o ±$ 5.000, ±7 días; el más cercano) se cierra con ese movimiento. */
const mismoPagoSop = (a, b) => a.ob===b.ob && a.valor===b.valor && Math.abs(aFecha(a.fecha) - aFecha(b.fecha)) <= 3*DIA;
const soporteRepetido = (obId, valor, fechaP) => S.soportes.find(x=>x.estado==='PENDIENTE' && mismoPagoSop(x, {ob:obId, valor, fecha:fechaP})) || null;
function cerrarDuplicadosSoporte(s){
  S.soportes.filter(x=>x!==s && x.estado==='PENDIENTE' && mismoPagoSop(x, s)).forEach(x=>{ x.estado = 'DUPLICADO'; x.dupDe = s.id; x.dupTs = ahora();
    auditar('SISTEMA', 'Comprobante duplicado', `${x.id} es el mismo pago que ${s.id} (${money(x.valor)} · ${x.ob})`); });
}
function soporteDeMovimiento(obId, m){
  const tol = Math.max(5000, m.valor*0.02);
  return S.soportes.filter(x=>x.estado==='PENDIENTE' && x.ob===obId && Math.abs(x.valor - m.valor) <= tol && Math.abs(aFecha(x.fecha) - aFecha(m.fecha)) <= 7*DIA)
    .sort((a,b)=>Math.abs(aFecha(a.fecha) - aFecha(m.fecha)) - Math.abs(aFecha(b.fecha) - aFecha(m.fecha)) || Math.abs(a.valor - m.valor) - Math.abs(b.valor - m.valor))[0] || null;
}
/** Recaudo marca un soporte que nunca apareció en el extracto: deja de esperar y queda "No llegó". */
function marcarSoporteNoLlego(spId, motivo, uId){
  const s = S.soportes.find(x=>x.id===spId); if(!s || s.estado!=='PENDIENTE') return false;
  if(uId !== 'SISTEMA' && !['recaudo','direccion','admin'].includes(usr(uId)?.rol)) return false;
  s.estado = 'NO_LLEGO'; s.motivoNoLlego = motivo; s.noLlegoTs = ahora(); s.noLlegoU = uId;
  auditar(uId, 'Soporte no llegó', `${spId} de ${money(s.valor)} (${tit(s.ced)?.nombre || s.ced}) · ${motivo}`); guardar(); return true;
}
/** Asignación manual de un movimiento sin identificar a una obligación. */
function identificarManual(movId, obId, uId, spId){
  const m = S.movimientos.find(x=>x.id===movId), o = ob(obId), a = asigDe(obId); if(!m || !o) return null;
  if(m.estado !== 'SIN_IDENTIFICAR' && m.estado !== 'PENDIENTE') return null;          // ya tiene dueño: no se aplica dos veces
  const p = {id:'PG'+String(S.seq.pago++).padStart(6,'0'), ob:obId, ced:o.ced, fecha:m.fecha, valor:m.valor, canal:'Consignación', cuenta:m.cuenta,
    origen:'MANUAL', estado: m.cuenta==='PAS' ? 'EN_TRANSITO' : 'IDENTIFICADO', casa:a?.casa||'INT', asesor:a?.asesor||null, acuerdo:acuerdoVigente(obId)?.id||null, tipo:'Abono', mov:m.id};
  S.pagos.push(p); m.estado = 'CONCILIADO'; m.pago = p.id;
  const sp = (spId && S.soportes.find(s=>s.id===spId && s.estado==='PENDIENTE')) || soporteDeMovimiento(obId, m);   // 1.6: el comprobante de esa obligación se cierra con este movimiento
  if(sp){ sp.estado = 'CONCILIADO'; sp.mov = m.id; if(spId) p.origen = 'SOPORTE'; else sp.cerradoCon = 'aplicación manual o solicitud'; cerrarDuplicadosSoporte(sp); }
  auditar(uId, 'Identificación manual', `${m.id} (${money(m.valor)}) asignado a ${obId} · ${tit(o.ced).nombre}`);
  indexar(); if(p.estado==='IDENTIFICADO') aplicarPago(p, uId);   // plata sin dueño asignada: se aplica de una vez
  indexar(); guardar(); return p;
}

/* ---------------------------------------------------------------- aplicación de pagos al saldo
   SUPUESTO DEL PROTOTIPO (por validar: la directora necesita causar interés corriente, p24): aplica a capital, descuenta la cuota del acuerdo y, si se cumple un
   acuerdo de pago total, condona el resto, cierra la obligación y programa el paz y salvo a 3 días
   hábiles con prevalidación (la tipificación del asesor debe coincidir: "tipifican con las patas"). */
function aplicarPago(p, uId){
  const o = ob(p.ob); if(!o || p.estado!=='IDENTIFICADO') return null;
  if(o.estado==='PAGADA' || !(o.saldo > 0)){                     // saldo a favor del titular: se revisa, no genera paz y salvo
    p.estado = 'APLICADO'; p.aplicadoTs = ahora(); p.saldoAFavor = true; p.desg = desgGuardado(desglosarBruto(p.valor, 0));   // se revisa para devolver: no causa honorarios
    auditar(uId || 'SISTEMA', 'Pago con saldo a favor', `${p.id} de ${money(p.valor)} a ${o.id}, que ya no tenía saldo: revisar devolución`);
    return {cerrado:false, saldoAFavor:true}; }
  let ac = p.acuerdo ? acuerdoFinal(S.acuerdos.find(a=>a.id===p.acuerdo)) : acuerdoVigente(o.id);   // con la referencia de un acuerdo reemplazado, va al nuevo
  if(!ac) ac = acuerdoPromoAutomatico(o, p);                    // fase 5.1: pago de promo sin acuerdo creado
  if(!ac) ac = acuerdosDe(o.id).filter(a=>a.estado==='INCUMPLIDO' && a.rotoPorSistema).sort((a,b)=>b.ts-a.ts)[0] || null;
  let reactivado = false;
  if(ac && ac.estado==='INCUMPLIDO' && ac.rotoPorSistema && !acuerdoVigente(o.id)){ ac.estado = 'VIGENTE'; reactivado = true; }   // se re-evalúa abajo
  /* pago desagregado: al saldo va solo la solución; honorarios e IVA son de la casa (quedan guardados en el pago) */
  p.desg = desgGuardado(desglosePago(p, ac)); let neto = p.desg.sol;
  let resto = p.valor, cerrado = false; const saldoAntes = o.saldo;
  let excedente = 0;   // auditoría 13/12 (1.7): lo que sobra no baja saldo ni causa honorarios; queda para revisar la devolución
  if(ac && ac.estado==='VIGENTE'){
    for(const c of ac.cuotas){ if(resto<=0) break; const falta = c.valor - c.pagado; if(falta>0){ const x = Math.min(falta, resto); c.pagado += x; resto -= x; c.pagoId = p.id; } }
    if(resto > 0 && ac.cuotas.every(c=>c.pagado >= c.valor)){ excedente = resto; p.desg = desgGuardado(desglosePago({...p, valor:p.valor - resto, desg:null}, ac)); neto = p.desg.sol; }
    if(ac.cuotas.every(c=>c.pagado >= c.valor)){
      ac.estado = 'CUMPLIDO';
      if(ac.desg?.hon > 0){   // el pago que cumple el acuerdo absorbe el redondeo: solución, honorarios e IVA suman exacto lo pactado
        const cad = cadenaAcuerdo(ac), ant = S.pagos.filter(x=>x!==p && cad.has(x.acuerdo) && x.estado==='APLICADO' && x.desg && (x.aplicadoTs||0) >= ac.ts);
        const sU = ac.desg.sol - sum(ant, x=>x.desg.sol), hU = ac.desg.hon - sum(ant, x=>x.desg.hon), iU = p.valor - excedente - sU - hU, tol = 2*ac.cuotas.length + 2;
        if(sU >= 0 && hU >= 0 && iU >= 0 && Math.abs(sU - p.desg.sol) <= tol && Math.abs(hU - p.desg.hon) <= tol){ p.desg = {...p.desg, sol:sU, hon:hU, iva:iU}; neto = sU; }
      }
      /* el abono es un pago parcial sin descuento: cumplirlo no condona el resto de la deuda (verificación 2026-10-22) */
      if(ac.modalidad !== 'ABONO'){ if(neto > o.saldo){ excedente += neto - o.saldo; p.desg.sol -= neto - o.saldo; neto = o.saldo; }
        o.condonado += Math.max(0, o.saldo - neto); o.saldo = 0; o.estado = 'PAGADA'; cerrado = true; }
      else if(o.estado === 'ACUERDO' && !acuerdoVigente(o.id)) o.estado = 'ACTIVA';   // abono cumplido: vuelve a gestión con el saldo que queda
    }
  }
  if(!cerrado){ if(neto > o.saldo){ excedente += neto - o.saldo; p.desg.sol -= neto - o.saldo; neto = o.saldo; }
    o.saldo = Math.max(0, o.saldo - neto); if(o.saldo===0){ o.estado='PAGADA'; cerrado = true; } }
  if(excedente > 0){ p.excedente = Math.round(excedente); p.saldoAFavor = true;
    auditar(uId || 'SISTEMA', 'Pago con excedente', `${p.id} de ${money(p.valor)} a ${o.id}: sobran ${money(p.excedente)} sobre lo que se debía · revisar devolución o aplicarlo a otra obligación del titular`); }
  p.estado = 'APLICADO';                                         // auditoría 13/12 (2.11): ya está en las cuotas; no cuenta otra vez como "en camino"
  if(reactivado && ac.estado==='VIGENTE'){                      // ¿el pago lo puso por debajo de la regla?
    if(cuotasQueRompen(ac) >= reglaDeAcuerdo(ac)) ac.estado = 'INCUMPLIDO';
    else { delete ac.incumplidoTs; delete ac.rotoPorSistema; if(o.estado==='ACTIVA') o.estado = 'ACUERDO'; } }
  /* la base maestra baja lo mismo que bajó el saldo: si había una diferencia por explicar, se conserva (auditoría) */
  o.saldoADA = (o.saldoADA ?? saldoAntes) - (saldoAntes - o.saldo);   // puede quedar negativa: la diferencia por explicar no se pierde
  p.estado = 'APLICADO'; p.aplicadoTs = ahora();
  if(cerrado){
    const ug = ultimaGestion(o.id), tipOk = !ug || ['ACT','ACC','CPT','CPC','CPA','CPP','PNR','SMP'].includes(ug.tip) || (ac && ac.modalidad==='TOTAL');   // auditoría 13/12 (1.8)
    const val = ['Pago aplicado y obligación en cero'];
    if(ac) val.push(ac.modalidad==='TOTAL' ? 'Acuerdo de pago total cumplido' : 'Plan de cuotas cumplido');
    let fueraVigencia = false;
    if(ac?.origen==='SMS_PROMO'){                                  // validación real de la vigencia de la promoción
      const camp = S.campanas.find(c=>c.items.some(i=>i.ob===o.id) && c.desde <= iso(ac.ts) && c.hasta >= iso(ac.ts));
      if(camp && p.fecha > camp.hasta){ fueraVigencia = true; val.push(`Pago FUERA de la vigencia de la promoción (hasta ${fecha(camp.hasta)})`); }
      else if(camp) val.push(`Pago dentro de la vigencia de la promoción (hasta ${fecha(camp.hasta)})`);
      else { fueraVigencia = true; val.push('No se encontró la campaña que respalda la promoción'); }
    }
    if(tipOk) val.push('Tipificación coherente con el pago'); else val.push('La tipificación no corresponde a un pago total');
    S.pys.push({id:'PYS'+String(S.seq.pys++).padStart(5,'0'), ob:o.id, ced:o.ced, fechaPago:p.fecha, emision:sumarHabiles(iso(HOY), 3), generadoTs:ahora(), correo:destinoPys(o, ac), acuerdo:ac?.id || null, envios:[],
      estado: tipOk && !fueraVigencia ? 'PROGRAMADO' : 'RETENIDO', validaciones:val,
      motivo: fueraVigencia ? [val.find(x=>/FUERA|No se encontró/.test(x)), !tipOk ? `Última tipificación: "${TIP[ug.tip]?.n}"` : ''].filter(Boolean).join(' · ') + '. Revisar antes de emitir.' : tipOk ? null : `Última tipificación: "${TIP[ug.tip]?.n}". Revisar antes de emitir.`});
  }
  return {cerrado};
}
function aplicarPagos(ids, uId){
  let n = 0, v = 0, cerrados = 0;
  ids.forEach(id=>{ const p = S.pagos.find(x=>x.id===id); const r = p && aplicarPago(p, uId); if(r){ n++; v += p.valor; if(r.cerrado) cerrados++; } });
  auditar(uId, 'Aplicación de pagos', `${n} pagos aplicados por ${money(v)} · ${cerrados} obligaciones cerradas`);
  indexar(); guardar(); return {n, v, cerrados};
}

/* ---------------------------------------------------------------- recaudo, metas y proyección */
const pagosPeriodo = (per, f=()=>true) => S.pagos.filter(p=>p.fecha.startsWith(per) && p.estado!=='EN_TRANSITO' && p.estado!=='RECHAZADO' && f(p));   // lo de la pasarela cuenta cuando se ve en el banco
const recaudoPeriodo = (per, f) => sum(pagosPeriodo(per, f), p=>p.valor);
/** Acumulado diario del mes (índice 0 = día 1). hasta = último día a incluir. */
function acumuladoDiario(per, f, hasta){
  const [y,m] = per.split('-').map(Number), ult = new Date(y, m, 0).getDate(), n = Math.min(hasta||ult, ult), v = new Array(ult).fill(0);
  pagosPeriodo(per, f).forEach(p=>{ v[+p.fecha.slice(8)-1] += p.valor; });
  let acc = 0; return v.map((x,i)=> i < n ? (acc += x) : null);
}
function periodosAnteriores(n, desde=PER_ACTUAL){
  const [y,m] = desde.split('-').map(Number), out = [];
  for(let k=n;k>=1;k--){ const d = new Date(y, m-1-k, 1); out.push(periodo(d)); } return out;
}
/** Proyección de cierre: ritmo frente al promedio de los 3 meses anteriores al mismo día.
    proyección = recaudo total promedio × (acumulado hoy ÷ acumulado promedio al mismo día). */
function proyeccionCierre(f=()=>true){
  const dia = HOY.getDate(), prev = periodosAnteriores(3);
  const accHoy = (acumuladoDiario(PER_ACTUAL, f, dia)[dia-1]) || 0;
  const accPrev = prev.map(per=>{ const a = acumuladoDiario(per, f); return a[Math.min(dia, a.length)-1] || 0; }), totPrev = prev.map(per=>recaudoPeriodo(per, f));
  const promAcc = sum(accPrev)/prev.length, promTot = sum(totPrev)/prev.length;
  const ritmo = promAcc ? accHoy/promAcc : 0;
  return {accHoy, promAcc, promTot, ritmo, proyeccion: Math.round(promTot*ritmo), dia};
}
/* meta del mes: por defecto se reparte la meta total entre las casas; la dirección puede fijar la de cada casa
   (corrección 2026-10-18) y entonces la meta total del mes es la suma de las casas. */
const metaBaseCasa = (m, casaId) => { const c = casa(casaId); if(c.id==='INT') return m*.24; if(c.id==='ORI') return 0; return m*.76*(c.participacion||0)/100; };
const metaDe = (per, casaId) => {
  const m = S.metas[per] || 0, ov = S.cfg?.metas?.casa?.[per] || {};
  if(!casaId) return Object.keys(ov).length ? sum(S.casas, c=>metaDe(per, c.id)) : m;
  return ov[casaId] != null ? ov[casaId] : metaBaseCasa(m, casaId); };   // jurídica: procesos de insolvencia, sin meta de recaudo mensual

/* ---------------------------------------------------------------- configuración (fase 2, 2026-10-17)
   Se crea con valores por defecto si el estado guardado no la trae, así no hay que regenerar los datos. */
function cfg(){
  S.cfg ||= {};
  S.cfg.metas ||= {gestDia:40, ase:{}};          // ase[uId] = {g: gestiones diarias, r: recaudo del mes}
  S.cfg.metas.casa ||= {};                       // casa[periodo][id] = meta de recaudo de la casa en ese mes (dirección)
  if(Object.values(S.cfg.metas.casa).some(v=>typeof v==='number')) S.cfg.metas.casa = {[PER_ACTUAL]: S.cfg.metas.casa};   // formato anterior, sin mes
  S.cfg.alertas ||= {bloqueo:false};             // bloqueo: no deja pasar a otro titular con promesas o agendas vencidas
  S.cfg.promo ||= {autorizado:null};            // persona autorizada para cargar SMS promo además de la dirección
  if(S.cfg.promo.autoCierre === undefined) S.cfg.promo.autoCierre = true;   // fase 5.1: pago de promo sin acuerdo se cierra solo
  if(S.cfg.promo.tolerancia === undefined) S.cfg.promo.tolerancia = 0;      // SUPUESTO: pesos por debajo del valor promo que se aceptan
  S.cfg.pasarela ||= {diasCaida:1};              // SUPUESTO fase 5.2: días hábiles que tarda en llegar al banco lo de la pasarela
  S.cfg.acuerdos ||= {cuotasRompe:2};           // cuotas vencidas sin pago que rompen un acuerdo (por política)
  S.cfg.motivosNP ||= [...MOTIVOS_NP.filter(m=>m!=='Otro'), 'Problema temporal (vacaciones, incapacidad)', 'Privado de la libertad', 'Pagó a un tercero que no consignó'];   // fase 5.11, editable
  S.cfg.guiones ||= GUIONES_EJEMPLO.map(g=>JSON.parse(JSON.stringify(g)));   // fase 3.5: texto de ejemplo, cada empresa carga los suyos
  S.cfg.oferta ||= {reglas:{...OFERTA_DEFECTO}, defecto:{enf:'TOTAL', piso:50}};   // SUPUESTO fase 3.4: sugerencia de oferta por motivo
  return S.cfg;
}
const motivosNP = () => cfg().motivosNP.filter(m=>m!=='Otro');   // sin "Otro" en ninguna lista (Mario 2026-12-12); la lista se amplía en Políticas
const activo = u => !!u && u.activo !== false;   // fase 5.7: un usuario desactivado no entra ni recibe cartera
const asesoresDe = casaId => S.usuarios.filter(u=>u.rol==='asesor' && u.casa===casaId && activo(u));
/** Meta del asesor: la configurada por su coordinador o dirección; si no hay, gestiones = meta general y recaudo =
    meta del mes de su casa repartida en partes iguales entre sus asesores. */
function metaAsesor(uId){
  const u = usr(uId), m = cfg().metas, p = m.ase[uId] || {};
  const base = metaDe(PER_ACTUAL, u.casa) / Math.max(1, asesoresDe(u.casa).length);
  return {gestDia: p.g ?? m.gestDia, recaudo: p.r ?? Math.round(base/1000)*1000, propia: p.g != null || p.r != null};
}

/* ---------------------------------------------------------------- promesas contra pagos (fase 2)
   Misma regla que promesasIncumplidas (que tampoco cuenta como incumplida la que espera confirmación): cumplida si entró un pago entre la promesa y 2 días hábiles después de la
   fecha prometida; incumplida si la fecha ya pasó sin pago; vigente si la fecha aún no llega. */
function promesasDe(ced){
  const hoy = iso(HOY);
  return (IX.obsDe[ced]||[]).flatMap(o=>gestionesDe(o.id).filter(g=>g.tip==='PRO' && g.agenda).map(g=>{
    /* Decisión de Mario (2026-10-22): un pago en tránsito o que no llegó al banco no cumple la promesa ni cuenta en
       el recaudo; si es el único pago de la ventana, la promesa queda "pendiente de confirmación" (porconfirmar). */
    const enVentana = (IX.pagDe[o.id]||[]).filter(p=>p.fecha >= iso(g.ts) && p.fecha <= sumarHabiles(g.agenda, 2));
    const pagos = enVentana.filter(p=>p.estado!=='EN_TRANSITO' && p.estado!=='RECHAZADO'), pagado = sum(pagos, p=>p.valor);
    const estado = pagos.length ? (g.valor && pagado < g.valor ? 'parcial' : 'cumplida') : enVentana.length ? 'porconfirmar' : sumarHabiles(g.agenda, 2) < hoy ? 'incumplida' : 'vigente';   // vigente hasta que pasan los 2 días hábiles de gracia
    return {g, ob:o.id, fecha:g.agenda, prometido:g.valor||0, pagado, estado, pagos};
  })).sort((a,b)=>b.g.ts-a.g.ts);
}

/* ---------------------------------------------------------------- alertas de promesas y agendas (fase 2)
   Promesas con fecha de hoy y agendas (volver a llamar, posible negociación, voluntad de pago) cuya hora ya llegó,
   sin otra gestión posterior en ese titular. La hora del día es la real del equipo; la fecha es la de la demo.
   No alerta lo que se registró después de su propia hora (una promesa para hoy registrada hoy no está vencida) ni lo
   que es de una obligación de otro asesor. Cualquier gestión posterior en el titular la apaga (regla: última gestión). */
function alertasDelDia(uId){
  const hoy = iso(HOY), ya = new Date().toTimeString().slice(0,5), out = [];
  unico(S.obligaciones.filter(o=>S.asig[o.id]?.asesor===uId && enMarcador(o)).map(o=>o.ced)).forEach(ced=>{
    const gs = (IX.obsDe[ced]||[]).flatMap(o=>gestionesDe(o.id)).sort((a,b)=>a.ts-b.ts), ult = gs[gs.length-1];
    if(!ult || !TIP[ult.tip]?.agenda || ult.agenda!==hoy) return;          // solo cuenta la última gestión del titular
    if(S.asig[ult.ob]?.asesor !== uId) return;                              // y solo si es de una obligación suya
    const hora = ult.tip==='PRO' ? '00:00' : (ult.hora || '08:00');
    const [hh, mm] = hora.split(':').map(Number), momento = new Date(HOY.getFullYear(), HOY.getMonth(), HOY.getDate(), hh, mm).getTime();
    if(ult.ts >= momento) return;                                            // registrada después de su hora: no es un compromiso vencido
    if(hora <= ya) out.push({ced, g:ult, hora, que: ult.tip==='PRO' ? `Promesa de pago para hoy${ult.valor?` · ${money(ult.valor)}`:''}` : `${TIP[ult.tip].n} · ${ult.hora ? 'a las '+ult.hora : 'para hoy'}`});
  });
  return out.sort((a,b)=>a.hora.localeCompare(b.hora));
}

/* ---------------------------------------------------------------- productividad del asesor */
function productividad(uId, per=PER_ACTUAL){
  const gs = S.gestiones.filter(g=>g.u===uId && iso(g.ts).startsWith(per));
  const directos = gs.filter(esContactoDirecto).length, efectivos = gs.filter(esEfectivo).length;
  const acs = S.acuerdos.filter(a=>a.u===uId && iso(a.ts).startsWith(per) && cuentaComoLogrado(a));
  const rec = recaudoPeriodo(per, p=>p.asesor===uId);
  return {gestiones:gs.length, directos, efectivos, contactabilidad: gs.length ? directos/gs.length*100 : 0,
    efectividad: directos ? efectivos/directos*100 : 0, acuerdos:acs.length, valorAcuerdos:sum(acs,valorLogrado), recaudo:rec,
    titulares: unico(gs.map(g=>g.ced)).length};
}

/* ---------------------------------------------------------------- auditoría de saldos (conciliación inicial)
   capital comprado − pagos verticales (todo lo identificado) − condonaciones = saldo esperado;
   se compara con el saldo de la base maestra (ADA). Cualquier diferencia se explica o se corrige. */
function saldoEsperado(o){ return o.capital - o.pagadoAntes - sum((IX.pagDe[o.id]||[]).filter(p=>p.estado==='APLICADO'), p=>desglosePago(p).sol) - o.condonado; }   // solo la solución baja el saldo
function diferenciasSaldo(){
  return S.obligaciones.filter(o=>o.estado!=='DEVUELTA').map(o=>{ const esp = Math.max(0, saldoEsperado(o)); return {o, esperado:esp, ada:o.saldoADA, dif:o.saldoADA - esp}; })
    .filter(x=>Math.abs(x.dif) >= 1000);
}

/* ---------------------------------------------------------------- reparto
   Regla por defecto: insolvencias y liquidaciones a la casa jurídica; saldos altos al equipo interno;
   lo que tiene acuerdo vigente se queda con quien lo logró; el resto se reparte entre las casas
   externas según su participación, equilibrando el saldo. */
function propuestaReparto(){
  const ext = S.casas.filter(c=>c.tipo==='Externa' && c.participacion>0), cargaSaldo = {}, out = [];
  ext.forEach(c=>cargaSaldo[c.id] = 0);
  const totalExt = sum(S.obligaciones.filter(o=>enMarcador(o) && o.saldo <= 30000000), o=>o.saldo);
  S.obligaciones.filter(o=>o.estado!=='DEVUELTA' && o.estado!=='PAGADA').sort((a,b)=>b.saldo-a.saldo).forEach(o=>{
    const act = asigDe(o.id); let destino, motivo;
    if(o.esp==='INSOLVENCIA' || o.esp==='LIQUIDACION'){ destino = 'ORI'; motivo = 'Proceso de insolvencia'; }
    else if(acuerdoVigente(o.id) && act){ destino = act.casa; motivo = 'Acuerdo vigente: se queda con quien lo logró'; }
    else if(o.saldo > 30000000){ destino = 'INT'; motivo = 'Saldo alto: cartera enfoque'; }
    else { destino = ext.reduce((m,c)=> cargaSaldo[c.id]/(c.participacion/100*totalExt) < cargaSaldo[m.id]/(m.participacion/100*totalExt) ? c : m, ext[0]).id; cargaSaldo[destino] += o.saldo; motivo = 'Reparto por participación'; }
    out.push({ob:o.id, desde:act?.casa||'—', hacia:destino, motivo, saldo:o.saldo});
  });
  return out;
}

/* ---------------------------------------------------------------- bandeja del asesor (cola priorizada) */
const colaAsesor = uId => colaPara(o=>S.asig[o.id]?.asesor===uId);
function colaPara(pred){
  const hoy = iso(HOY), manana = sumarHabiles(hoy, 2);
  return S.obligaciones.filter(o=>pred(o) && enMarcador(o)).map(o=>{
    const ac = acuerdoVigente(o.id), c = ac && proximaCuota(ac), ug = ultimaGestion(o.id), promo = promoVigente(o.id);
    let prio = 0, razon = 'Por gestionar', ic = 'telefono', col = 'gris';
    if(c && c.fecha < hoy){ prio = 100; razon = `Cuota vencida el ${fechaCorta(c.fecha)}`; ic = 'alerta'; col = 'fucsia'; }
    else if(!ac && (()=>{ const r = acuerdosDe(o.id).find(a=>a.estado==='INCUMPLIDO' && a.incumplidoTs); return r && (!ug || ug.ts < r.incumplidoTs); })()){
      prio = 95; razon = 'Acuerdo incumplido: renegociar'; ic = 'alerta'; col = 'fucsia'; }
    else if(c && c.fecha <= manana){ prio = 90; razon = `Cuota vence el ${fechaCorta(c.fecha)}`; ic = 'calendario'; col = 'azul'; }
    else if(ug && ug.tip==='PRO' && ug.agenda && ug.agenda <= hoy){ prio = 85; razon = `Promesa de pago para el ${fechaCorta(ug.agenda)}`; ic = 'acuerdo'; col = 'azul'; }
    else if(ug && ug.agenda===hoy){ prio = 80; razon = 'Agendado para hoy'; ic = 'reloj'; col = 'azul'; }
    else if(promo){ prio = 70; razon = `SMS promo vigente: ${money(promo.valor)}`; ic = 'sms'; col = 'menta'; }
    else if(!ug || (HOY - ug.ts) > 10*DIA){ prio = 40 + Math.min(20, o.saldo/2e6); razon = ug ? `Sin gestión desde el ${fechaCorta(ug.ts)}` : 'Nunca gestionado'; ic = 'reloj'; col = 'gris'; }
    else prio = 10 + Math.min(20, o.saldo/3e6);
    return {o, prio, razon, ic, col, ug, ac, promo};
  }).sort((a,b)=>b.prio-a.prio || b.o.saldo-a.o.saldo);
}

/* ---------------------------------------------------------------- auditoría */
function auditar(uId, accion, det){ S.audit.push({ts:ahora(), u:uId, accion, det}); }

/* ---------------------------------------------------------------- vigencia de los acuerdos (corrección 2026-10-18)
   Para la asesora que lo revisó, "vigente" significa al día. Un acuerdo pasa a INCUMPLIDO cuando tiene N cuotas vencidas
   sin pago (N por política, por defecto 2: "si faltan dos o tres cuotas ya no es viable"), contando solo las vencidas
   hace más de GRACIA_DIAS y descontando los pagos identificados por aplicar y los soportes pendientes de ese acuerdo
   (la plata ya llegó, falta aplicarla). Lo que rompe la regla automática se puede recuperar: si llega un pago o sube N,
   vuelve a VIGENTE. La auditoría lo registra a nombre de "Sistema". */
const GRACIA_DIAS = 5;
function cuotasQueRompen(a){
  const lim = iso(new Date(HOY.getTime() - GRACIA_DIAS*DIA));
  let enCamino = sum(S.pagos.filter(p=>(p.estado==='IDENTIFICADO' || p.estado==='EN_TRANSITO') && (cadenaAcuerdo(a).has(p.acuerdo) || (!p.acuerdo && p.ob===a.ob && p.fecha >= iso(a.ts)))), p=>p.valor)
               + sum(S.soportes.filter(s=>s.estado==='PENDIENTE' && s.ob===a.ob && s.fecha >= iso(a.ts)), s=>s.valor);
  let n = 0;
  for(const c of a.cuotas){ const falta = c.valor - c.pagado; if(falta <= 0) continue;
    if(enCamino >= falta){ enCamino -= falta; continue; }        // la cubre plata que ya llegó y falta aplicar
    enCamino = 0; if(c.fecha < lim) n++; }
  return n;
}
/* Decisión de Mario (2026-10-18): cada acuerdo se rompe con la regla que dice su documento (a.cuotasRompe, guardada
   al crearlo). La regla de Políticas aplica a los acuerdos nuevos y a los que no tienen regla propia (los de los datos
   de demostración), cuyo documento muestra justamente la regla vigente. n = regla general que se simula. */
const reglaDeAcuerdo = (a, n = cfg().acuerdos.cuotasRompe) => a.cuotasRompe ?? n;
function simularVigencias(n = cfg().acuerdos.cuotasRompe){
  const rompe = S.acuerdos.filter(a=>a.estado==='VIGENTE' && cuotasQueRompen(a) >= reglaDeAcuerdo(a, n)).map(a=>a.id);
  const recupera = S.acuerdos.filter(a=>a.estado==='INCUMPLIDO' && a.rotoPorSistema && cuotasQueRompen(a) < reglaDeAcuerdo(a, n)).map(a=>a.id);
  return {rompe, recupera};
}
function revisarVigencias(n = cfg().acuerdos.cuotasRompe){
  const {rompe, recupera} = simularVigencias(n);
  rompe.forEach(id=>{ const a = S.acuerdos.find(x=>x.id===id); a.estado = 'INCUMPLIDO'; a.incumplidoTs = ahora(); a.rotoPorSistema = true;
    const o = ob(a.ob); if(o && o.estado==='ACUERDO') o.estado = 'ACTIVA'; });
  recupera.forEach(id=>{ const a = S.acuerdos.find(x=>x.id===id), o = ob(a.ob);
    if(o && o.estado!=='PAGADA' && !acuerdoVigente(a.ob)){ a.estado = 'VIGENTE'; delete a.incumplidoTs; delete a.rotoPorSistema; o.estado = 'ACUERDO'; } });
  if(rompe.length || recupera.length){
    auditar('SISTEMA', 'Vigencia de acuerdos', `${rompe.length} acuerdo(s) pasan a incumplido y ${recupera.length} vuelven a vigente (regla de cada acuerdo; sin regla propia: ${n} cuota(s) vencida(s) hace más de ${GRACIA_DIAS} días)`);
    indexar(); guardar(); }
  return rompe.length;
}

/* ---------------------------------------------------------------- pago de SMS promo sin acuerdo (fase 5.1, 2026-10-18)
   La directora (p27): el cliente paga el valor de la promoción pero nadie creó el acuerdo; hoy se revisa a mano.
   Si la obligación está en una campaña vigente en la fecha del pago y el pago cubre el valor promocional (menos la
   tolerancia configurada, SUPUESTO por defecto 0), se crea solo el acuerdo de pago total "SMS promo" y el pago lo
   cumple: se condona el resto, se cierra la obligación y se programa el paz y salvo con sus validaciones. */
function acuerdoPromoAutomatico(o, p){
  const c = cfg().promo; if(!c.autoCierre) return null;
  if(!(o.saldo > 0) || !enMarcador(o)) return null;              // ya pagada, especial o devuelta: nunca
  const pr = promoVigente(o.id, p.fecha); if(!pr || p.valor < pr.valor - (c.tolerancia||0)) return null;
  const valor = Math.min(pr.valor, p.valor);                   // dentro de la tolerancia: el acuerdo es por lo pagado y cierra
  const {id, ref} = nuevoIdAcuerdo(), a = S.asig[o.id], ts = aFecha(p.fecha).getTime();   // misma fecha del pago
  const ac = {id, ref, ob:o.id, ced:o.ced, ts, u:'SISTEMA', asesorCredito:a?.asesor || null, casa:a?.casa || 'INT', modalidad:'TOTAL', saldoBase:o.saldo,
    descPct: o.saldo ? Math.round((1 - desglosarBruto(valor, honDeCasa(a?.casa || 'INT')).sol/o.saldo)*1000)/10 : 0, valor, desg:desgGuardado(desglosarBruto(valor, honDeCasa(a?.casa || 'INT'))), cuotas:[{n:1, fecha:p.fecha, valor, pagado:0}],
    estado:'VIGENTE', origen:'SMS_PROMO', aprobadoPor:'SISTEMA', correo:false, cuotasRompe:cfg().acuerdos.cuotasRompe, automatico:true};
  S.acuerdos.push(ac); o.estado = 'ACUERDO'; p.acuerdo = id; p.tipo = 'Pago total';
  S.gestiones.push({id:'G'+String(S.seq.g++).padStart(6,'0'), ob:o.id, ced:o.ced, u:'SISTEMA', ts, contacto:'DIRECTO', tip:'SMP', canal:'Pago por pasarela (automático)',
    nota:`Acuerdo automático ${id}: pago de ${money(p.valor)} con la promoción "${pr.campana.nombre}" (valor ${money(pr.valor)}) sin acuerdo previo.`});
  auditar('SISTEMA', 'Acuerdo automático SMS promo', `${id} · ${o.id} · pago ${p.id} de ${money(p.valor)} cubre la promo de ${money(pr.valor)}`);
  return ac;
}

/* ---------------------------------------------------------------- pasarela en tránsito (fase 5.2, 2026-10-18)
   La directora (p22): la pasarela reporta el pago pero el dinero llega al banco después; "no puedo aplicar el recaudo
   hasta que no lo vea en la cuenta", y una vez la pasarela no reportó y se perdió plata. Lo que llega por la pasarela
   queda EN_TRANSITO, agrupado por día (lote). Recaudo confirma el abono del lote en el banco: si cuadra, los pagos
   se aplican de una vez al saldo; si no cuadra, queda la diferencia registrada para revisarla.
   Días de caída: SUPUESTO configurable (por defecto 1 día hábil). */
function lotesPasarela(){
  const m = new Map();
  S.pagos.filter(p=>p.estado==='EN_TRANSITO').forEach(p=>{ const l = m.get(p.fecha) || {fecha:p.fecha, pagos:[], total:0}; l.pagos.push(p); l.total += p.valor; m.set(p.fecha, l); });
  return [...m.values()].map(l=>({...l, llega:sumarHabiles(l.fecha, cfg().pasarela.diasCaida), atrasado: sumarHabiles(l.fecha, cfg().pasarela.diasCaida) < iso(HOY),
    dif: (S.cfg.pasarelaDif||{})[l.fecha] || null})).sort((a,b)=>a.fecha.localeCompare(b.fecha));
}
function abonoPasarelaEnBanco(total, fechaLote){
  const hasta = sumarHabiles(fechaLote, 5);
  return S.movimientos.filter(m=>m.cuenta!=='PAS' && (m.estado==='SIN_IDENTIFICAR' || m.estado==='PENDIENTE') && m.valor===total && m.fecha >= fechaLote && m.fecha <= hasta).filter(m=>/pasarel/i.test(`${m.desc||''} ${m.ref||''}`))   // solo se liga solo si el banco dice que es de la pasarela; si no, lo decide recaudo
    .sort((a,b)=>(/pasarel/i.test(b.desc||'') - /pasarel/i.test(a.desc||'')) || a.fecha.localeCompare(b.fecha))[0] || null;
}
/** Liga los abonos de lotes ya confirmados que estaban esperando el extracto (lo llama conciliarCuenta). */
function ligarAbonosPasarela(){
  (S.lotesSinAbono||[]).slice().forEach(l=>{ const m = abonoPasarelaEnBanco(l.total, l.fecha); if(m){ m.estado = 'ABONO_PASARELA'; m.lote = l.fecha; S.lotesSinAbono = S.lotesSinAbono.filter(x=>x!==l); } });
}
function confirmarAbonoPasarela(fechaLote, valorBanco, uId, llegaron){
  const l0 = lotesPasarela().find(x=>x.fecha===fechaLote); if(!l0) return {ok:false, motivo:'No hay lote en tránsito de esa fecha'};
  const l = llegaron ? {...l0, pagos:l0.pagos.filter(p=>llegaron.includes(p.id)), total:sum(l0.pagos.filter(p=>llegaron.includes(p.id)), p=>p.valor)} : l0;
  if(valorBanco !== l.total){
    (S.cfg.pasarelaDif ||= {})[fechaLote] = {reportado:l.total, banco:valorBanco, ts:ahora(), u:uId};
    auditar(uId, 'Pasarela con diferencia', `Lote del ${fecha(fechaLote)}: la pasarela reportó ${money(l.total)} y el banco abonó ${money(valorBanco)}`);
    guardar(); return {ok:false, motivo:`No cuadra: la pasarela reportó ${money(l.total)} y el banco abonó ${money(valorBanco)} (diferencia ${money(l.total - valorBanco)})`};
  }
  /* auditoría 13/12 (1.6): el abono de este lote en el extracto del banco queda ligado y deja de ser "plata sin dueño";
     si el extracto aún no llega, el lote queda esperando su abono y conciliarCuenta lo liga al cargarlo */
  const abono = abonoPasarelaEnBanco(l.total, fechaLote);
  if(abono){ abono.estado = 'ABONO_PASARELA'; abono.lote = fechaLote; } else (S.lotesSinAbono ||= []).push({fecha:fechaLote, total:l.total, ts:ahora()});
  l.pagos.forEach(p=>{ p.estado = 'IDENTIFICADO'; p.abonoBancoTs = ahora(); });
  indexar(); l.pagos.forEach(p=>aplicarPago(p, uId));                  // confirmado en el banco: se aplica de una vez
  const noLlego = l0.pagos.filter(p=>!l.pagos.includes(p));
  noLlego.forEach(p=>{ p.estado = 'RECHAZADO'; p.motivoRechazo = 'No llegó: reclamar a la pasarela'; p.rechazoTs = ahora(); });
  if(S.cfg.pasarelaDif) delete S.cfg.pasarelaDif[fechaLote];
  auditar(uId, 'Abono de pasarela confirmado', `Lote del ${fecha(fechaLote)}: ${l.pagos.length} pago(s) por ${money(l.total)} confirmados en el banco${noLlego.length ? ` · ${noLlego.length} no llegaron (${money(sum(noLlego,p=>p.valor))}), quedan para reclamar a la pasarela` : ''}`);
  indexar(); guardar(); return {ok:true, n:l.pagos.length, total:l.total, noLlego:noLlego.length};
}

/* ---------------------------------------------------------------- SUGERENCIA DE OFERTA (fase 3.4, SUPUESTO POR VALIDAR)
   La asesora experta (p12-14): "no es ofrecer por ofrecer": se perfila y se ofrece lo que el cliente puede pagar, con un
   rango mínimo y máximo. NADIE dio una tabla: los enfoques y pisos por motivo de abajo son un supuesto del prototipo,
   editables en Políticas. Nunca sugiere por encima del máximo de la política del mes.
   - enf: TOTAL (pago total) · CUOTAS (cuotas según la capacidad) · ABONO (abono para no perder el contacto) ·
     VALIDAR (no ofrecer: primero validar la deuda o el pago que dice haber hecho).
   - piso: % del descuento máximo de la política desde el que se empieza a ofrecer (rango = piso … máximo). */
const ENFOQUES_OFERTA = {TOTAL:'Pago total', CUOTAS:'Cuotas según su capacidad', ABONO:'Abono para mantener el contacto', VALIDAR:'No ofrecer: validar primero'};
const OFERTA_DEFECTO = {
  'Desempleo':{enf:'CUOTAS', piso:80}, 'Disminución de ingresos':{enf:'CUOTAS', piso:60}, 'Sobreendeudamiento':{enf:'CUOTAS', piso:60},
  'Enfermedad':{enf:'CUOTAS', piso:80}, 'No reconoce la deuda':{enf:'VALIDAR', piso:0}, 'Prioriza otras deudas':{enf:'TOTAL', piso:40},
  'Viaje / fuera del país':{enf:'TOTAL', piso:40}, 'Problema temporal (vacaciones, incapacidad)':{enf:'CUOTAS', piso:50},
  'Privado de la libertad':{enf:'ABONO', piso:80}, 'Pagó a un tercero que no consignó':{enf:'VALIDAR', piso:0}};
const CUOTAS_OPC = [2,3,4,5,6,8,10,12,18,24];
const reglaOferta = motivo => (motivo && cfg().oferta.reglas[motivo]) || cfg().oferta.defecto;
/** Sugerencia para la obligación: {enf, mod, n, dMin, dMax, vMin, vMax, cuota, abono, motivo, cap, razones[]}. */
function sugerenciaOferta(o){
  const t = tit(o.ced), motivo = o.mnp || null, r = reglaOferta(motivo), cap = +(t.perfil?.cap) || 0, razones = [], cMin = S.politica.cuotaMin;
  razones.push(motivo ? `Motivo de no pago: ${motivo}` : 'Sin motivo de no pago registrado (regla general)');
  if(r.enf==='VALIDAR') return {enf:'VALIDAR', motivo, cap, razones:[...razones, 'Antes de ofrecer, valida la deuda o pide el soporte del pago que dice haber hecho.']};
  const valorCon = d => valorConDescuento(o.saldo, d);
  const pisoDe = dMax => Math.min(dMax, Math.floor(dMax * r.piso / 100));          // nunca por encima del máximo (verificación)
  /* plan a cuotas empezando por el mínimo descuento: la cuota más alta (la última lleva el residuo) y la más baja */
  const planDe = k => { const dMax = descuentoMaxPolitica(o,'CUOTAS',k), dMin = pisoDe(dMax), vMax = valorCon(dMin), vMin = valorCon(dMax), base = Math.floor(vMax/k/1000)*1000;
    return {k, dMax, dMin, vMax, vMin, base, alta: vMax - base*(k-1), baja: Math.floor(vMin/k/1000)*1000}; };
  const abonoDe = () => Math.min(o.saldo, cap || cMin);   // lo que puede pagar; nunca más que su capacidad
  let mod = r.enf, n = 1, abono = 0;
  if(mod==='TOTAL' && cap && cap < valorCon(pisoDe(descuentoMaxPolitica(o,'TOTAL',1)))){ mod = 'CUOTAS'; razones.push(`Su capacidad (${money(cap)} al mes) no alcanza para el pago total: se pasa a cuotas`); }
  if(mod==='CUOTAS'){
    const planes = CUOTAS_OPC.map(planDe), validos = planes.filter(p=>p.base >= cMin);   // la cuota al aplicar no baja de la mínima
    if(!validos.length){
      if(cap && cap < valorCon(pisoDe(descuentoMaxPolitica(o,'TOTAL',1)))){ mod = 'ABONO'; abono = abonoDe(); razones.push(`El saldo es pequeño para cuotas y su capacidad no alcanza el pago total: abono de lo que puede pagar`); }
      else { mod = 'TOTAL'; razones.push(`El saldo es pequeño: ni a 2 cuotas llega a la cuota mínima (${money(cMin)}); se sugiere pago total`); } }
    else if(cap){
      if(cap < cMin){ mod = 'ABONO'; abono = abonoDe(); razones.push(`Su capacidad (${money(cap)}) es menor que la cuota mínima (${money(cMin)}): abono de lo que puede pagar`); }
      else { const ok = validos.find(p=>p.alta <= cap);
        if(ok){ n = ok.k; razones.push(`${n} cuotas: aun empezando por el mínimo descuento, la cuota más alta (${money(ok.alta)}) cabe en su capacidad de ${money(cap)}`); }
        else { mod = 'ABONO'; abono = abonoDe(); razones.push(`Ni a ${validos.at(-1).k} cuotas le alcanza: abono de su capacidad (${money(abono)})`); } }
    } else { n = (validos.find(p=>p.k===6) || validos.at(-1)).k; razones.push(`Sin capacidad de pago registrada: ${n} cuotas por defecto (perfila al cliente para afinar)`); }
  }
  if(mod==='ABONO'){
    if(r.enf==='ABONO'){ abono = abonoDe(); razones.push(cap ? `Abono igual a su capacidad de pago (${money(cap)})` : `Abono de ${money(abono)} (cuota mínima; perfila al cliente para afinar)`); }
    return {enf:r.enf, mod, n:1, abono, motivo, cap, dMin:0, dMax:0, vMin:abono, vMax:abono, razones};
  }
  const dMax = descuentoMaxPolitica(o, mod, n), dMin = pisoDe(dMax), vMax = valorCon(dMin), vMin = valorCon(dMax);
  if(!S.politica.activa || dMax <= 0) razones.push('La política de descuentos del mes está apagada: la oferta va sin descuento');
  else razones.push(`Descuento desde ${pct(dMin,0)} (${r.piso} % del máximo) hasta ${pct(dMax,1)} (máximo de la política)`);
  const atr = S.atrib[SES?.rol==='coordinador' ? 'coordinador' : 'asesor'];
  if(SES?.rol!=='direccion' && dMin > atr) razones.push(`El mínimo ya supera tu atribución (${pct(atr,0)}): la oferta pasa a aprobación`);
  const pl = mod==='CUOTAS' ? planDe(n) : null;
  if(pl && pl.baja < cMin) razones.push(`Si subes al descuento máximo, la cuota baja de la mínima (${money(cMin)}): usa menos cuotas`);
  return {enf:r.enf, mod, n, dMin, dMax, vMin, vMax, cuota: pl ? pl.alta : vMax, cuotaMin: pl ? pl.baja : vMin, motivo, cap, razones};
}

/* ---------------------------------------------------------------- GUIONES DE LLAMADA (fase 3.5)
   La asesora experta (A12): guiones en una pestaña, varios según el tipo de cliente o el dueño de la cartera, con
   apertura, perfilamiento, objeciones por tipo y reglas de cierre como lista de chequeo ("que el asesor confirme valor,
   fecha y medio de pago antes de colgar"). Ayuda a los asesores nuevos. Cada empresa carga los suyos: estos textos son
   EJEMPLOS de la demo, no de un cliente. aplica: GENERAL · MULTI (varias obligaciones o bancos) · ESPECIAL (jurídico). */
const APLICA_GUION = {GENERAL:'Todos los clientes', MULTI:'Varias obligaciones o bancos', ESPECIAL:'Insolvencia, liquidación o PQR'};
const GUIONES_EJEMPLO = [
  {id:'GU1', nombre:'Guion general', aplica:'GENERAL',
   apertura:'Buenos días, ¿hablo con [nombre del titular]? Mi nombre es [asesor], de [empresa]. Le llamo por la obligación que tenía con [banco], que hoy administra nuestra compañía. Esta llamada es grabada.',
   perfil:['¿A qué se dedica actualmente?','¿Cuánto podría destinar al mes para ponerse al día?','¿Tiene ingresos adicionales (prima, arriendo, apoyo familiar)?','¿Qué le impidió seguir pagando?'],
   objeciones:[{o:'No tengo dinero ahora', r:'Lo entiendo. Busquemos una cuota que sí pueda cumplir: ¿cuánto podría pagar al mes sin descuadrar sus gastos?'},
     {o:'Esa deuda ya prescribió / ya no existe', r:'Su obligación fue adquirida por nuestra compañía y está vigente en nuestros registros. Le puedo enviar el soporte al correo.'},
     {o:'Ya pagué', r:'Con gusto lo validamos. ¿Me indica la fecha, el valor y la cuenta? Si tiene el comprobante, lo cargamos ya mismo.'},
     {o:'Llámeme después', r:'Claro. ¿Qué día y a qué hora lo encuentro con tiempo? Lo dejo agendado.'}],
   cierre:['Confirmé el valor del pago','Confirmé la fecha del pago','Confirmé el medio de pago y la referencia','Confirmé el correo para enviar el acuerdo','Leí las condiciones (qué pasa si incumple)']},
  {id:'GU2', nombre:'Cliente con varias obligaciones', aplica:'MULTI',
   apertura:'Buenos días, ¿hablo con [nombre del titular]? Le llamo de [empresa]. Usted tiene [n] obligaciones con nosotros y quiero ayudarle a organizarlas en un solo plan.',
   perfil:['¿Cuál de las obligaciones le preocupa más?','¿Prefiere cerrar primero la más pequeña o abonar a todas?','¿Cuánto puede destinar al mes en total?'],
   objeciones:[{o:'No puedo con todas', r:'No tiene que ser todas a la vez: empecemos por una y dejamos agendada la siguiente.'},
     {o:'Solo reconozco una', r:'Revisemos juntos cada obligación con su número y banco de origen; le envío el detalle al correo.'}],
   cierre:['Dejé claro qué obligación cubre el acuerdo','Confirmé valor, fecha y medio de pago','Agendé la siguiente obligación','Confirmé el correo']},
  {id:'GU3', nombre:'Insolvencia o proceso jurídico', aplica:'ESPECIAL',
   apertura:'Buenos días, ¿hablo con [nombre del titular]? Le llamo de [empresa] para confirmar el estado de su proceso.',
   perfil:['¿Tiene número de radicado del proceso?','¿Quién es su apoderado o el centro de conciliación?'],
   objeciones:[{o:'Estoy en insolvencia, no me pueden llamar', r:'Tiene razón en que no podemos cobrarle mientras el proceso esté vigente. Solo necesito el radicado para registrarlo y suspender la gestión.'}],
   cierre:['Registré el número de radicado','Registré el apoderado o centro de conciliación','Expliqué que la obligación sale de la gestión de cobro']},
];
/** Guion que corresponde al titular: jurídico si alguna obligación tiene estado especial, varias si tiene 2 o más, si no el general. */
function guionPara(ced){
  const gs = cfg().guiones, obs = IX.obsDe[ced] || [];
  const tipo = obs.some(o=>o.esp) ? 'ESPECIAL' : obs.length > 1 ? 'MULTI' : 'GENERAL';
  return gs.find(g=>g.aplica===tipo) || gs.find(g=>g.aplica==='GENERAL') || gs[0] || null;
}

/* ---------------------------------------------------------------- BLOQUE 1 · lectura de la base del cliente (2026-10-21)
   Total de la obligación como lo arma la base: capital + intereses corrientes + intereses de mora + seguros + otros.
   El aplicativo sigue aplicando los pagos a capital (supuesto hasta que la directora defina la regla de intereses). */
const obPagada = o => o.estado === 'PAGADA' || !(o.saldo > 0);
const deudaDe = o => obPagada(o) ? {cap:0, intCte:0, intMora:0, seguros:0, otros:0} : {cap:o.saldo, intCte:o.intCte||0, intMora:o.intMora||0, seguros:o.seguros||0, otros:o.otros||0};
const deudaTotal = o => { const d = deudaDe(o); return d.cap + d.intCte + d.intMora + d.seguros + d.otros; };   // pagada = 0
const edadDe = t => t?.fNac ? Math.floor((HOY - aFecha(t.fNac)) / (365.25*DIA)) : null;
/* Franjas del cliente. Confirmadas por la muestra: "9. > 1080 Hasta 1440", "10. > 1440", años "n. > n-1 Hasta n",
   saldo "10. > $50m Hasta $100m" y "11. > $100m". Los cortes de las franjas más bajas son SUPUESTO (la muestra no
   los trae): se confirman con la directora. */
const FRANJAS_DIAS_CLIENTE = [[30,'1. Hasta 30'],[60,'2. > 30 Hasta 60'],[90,'3. > 60 Hasta 90'],[120,'4. > 90 Hasta 120'],[180,'5. > 120 Hasta 180'],
  [360,'6. > 180 Hasta 360'],[720,'7. > 360 Hasta 720'],[1080,'8. > 720 Hasta 1080'],[1440,'9. > 1080 Hasta 1440'],[Infinity,'10. > 1440']];
const FRANJAS_SALDO_CLIENTE = [[1e6,'1. Hasta $1m'],[2e6,'2. > $1m Hasta $2m'],[3e6,'3. > $2m Hasta $3m'],[5e6,'4. > $3m Hasta $5m'],[10e6,'5. > $5m Hasta $10m'],
  [15e6,'6. > $10m Hasta $15m'],[20e6,'7. > $15m Hasta $20m'],[30e6,'8. > $20m Hasta $30m'],[50e6,'9. > $30m Hasta $50m'],[100e6,'10. > $50m Hasta $100m'],[Infinity,'11. > $100m']];
const franjaDiasCliente = d => Number.isFinite(d) ? FRANJAS_DIAS_CLIENTE.find(([m])=>d <= m)[1] : '—';
const franjaSaldoCliente = v => !Number.isFinite(v) ? '—' : v <= 0 ? 'Sin saldo' : FRANJAS_SALDO_CLIENTE.find(([m])=>v <= m)[1];
const aniosMora = d => Math.round(d/365*10)/10;
const franjaAniosCliente = d => { if(!Number.isFinite(d)) return '—'; const a = d/365, n = Math.max(1, Math.ceil(a)); return n === 1 ? '1. Hasta 1' : `${n}. > ${n-1} Hasta ${n}`; };

/* tipo de documento del titular (bloque 1): en documentos se escribe el que es, no "C.C." fijo */
const DOC_NOMBRE = {CC:'cédula de ciudadanía', CE:'cédula de extranjería', PA:'pasaporte', TI:'tarjeta de identidad', NIT:'NIT'};
const docCorto = ced => `${(tit(ced)?.tipoDoc) || 'CC'} ${ced}`;
const docLargo = ced => `${DOC_NOMBRE[(tit(ced)?.tipoDoc) || 'CC'] || 'documento'} ${ced}`;

/* Precio de compra de la cartera: reservado (decisión de Mario 2026-10-21). Solo lo ven la dirección y el administrador;
   asesores, coordinadores y recaudo no. */
const veCompra = () => ['direccion','admin'].includes(SES?.rol);

/* ---------------------------------------------------------------- BLOQUE 3 · PROCESO JUDICIAL (2026-10-21)
   Columnas de la base del cliente: Judicialización, Tipo de proceso, Etapa, Número de radicado, Número / Tipo / Ciudad
   del juzgado, Abogado apoderado (nombre, teléfono, correo), Fecha de presentación de la demanda y de la última
   actuación. Las etapas de la muestra vienen abreviadas ("Postjurliquida", "Aprobacionliqui", "Terminado",
   "Terminadotacito"); el catálogo completo de abajo es SUPUESTO (etapas usuales de un ejecutivo en Colombia), por
   confirmar con la directora. Modelo: o.judBase (datos de prueba, no se guarda) · o.judManual (proceso registrado
   por un usuario) · o.judAct (actuaciones registradas, [{etapa, fecha, nota, ts, u}]) · o.judNov (novedades del cargue de la
   base maestra, 09-base-maestra.js) · o.judHist (cambios del cargue, [{campo, antes, despues, ts, u, origen}]). */
const ETAPAS_JUD = ['Demanda presentada','Mandamiento de pago','Notificación al demandado','Medidas cautelares','Seguir adelante la ejecución',
  'Liquidación del crédito','Aprobación de la liquidación','Post jurídico con liquidación aprobada','Remate','Terminado por pago','Terminado por desistimiento tácito','Terminado'];
const ETAPAS_JUD_FIN = ['Terminado por pago','Terminado por desistimiento tácito','Terminado'];
const TIPOS_PROCESO = ['Ejecutivo singular','Ejecutivo con garantía real','Verbal'];
const TIPOS_JUZGADO = ['Civil Municipal de Pequeñas Causas','Civil Municipal','Civil del Circuito','Promiscuo Municipal'];   // Promiscuo aparece en la base real
/** Proceso judicial vigente de la obligación (null si no está judicializada): base o manual, con la última actuación encima. */
function procesoJud(o){
  const b0 = o.judManual || o.judBase; if(!b0) return null;
  const b = o.judNov ? {...b0, ...o.judNov} : b0;                 // novedades del cargue de la base (o.judNov), encima del proceso
  const acts = (o.judAct||[]).slice().sort((x,y)=>x.fecha.localeCompare(y.fecha) || x.ts-y.ts);
  /* la etapa vigente es la de la fecha más reciente, entre la del proceso y las actuaciones (una actuación vieja no lo devuelve) */
  const cand = [{etapa:b.etapa, fecha:b.fUltAct || b.fDemanda || '', ts:0}, ...acts].sort((x,y)=>x.fecha.localeCompare(y.fecha) || x.ts-y.ts), vig = cand[cand.length-1];
  let etapa = vig.etapa;
  if(o.estado === 'PAGADA' && !ETAPAS_JUD_FIN.includes(etapa)) etapa = 'Terminado por pago';   // obligación pagada: el proceso se da por terminado
  return {...b, etapa, fUltAct: vig.fecha || b.fUltAct, acts, terminado: ETAPAS_JUD_FIN.includes(etapa)};
}

/* ---------------------------------------------------------------- BLOQUE 4 · CESIÓN Y CENTRALES DE RIESGO (2026-10-21)
   Columnas de la base del cliente: Notificación de Cesión, Autorización Centrales, Reporte en Centrales, Central de
   Riesgo, Crédito Datacrédito / TransUnion, ¿Se puede Reportar?, Altura de Mora, Pagaré Recibido, Autorización
   Reporte, Notificación. Modelo: o.centBase (prueba, no se guarda) · o.centManual (lo que cambia un usuario, se
   guarda) · o.centHist (cambios, [{campo, antes, despues, ts, u}]).
   REGLA "¿se puede reportar?" (SUPUESTO por confirmar con la directora): obligación activa + autorización de reporte +
   notificación previa + mora de menos de 8 años. Sale de la muestra del cliente (se cumple en sus 9 filas) y es coherente con la
   ley de habeas data (autorización, aviso previo y caducidad del dato negativo a los 8 años). */
const CENTRALES = ['Datacrédito','TransUnion','Ambas','Ninguna'];
function centralesDe(o){
  const b = o.centBase || {}, m = o.centManual || {}, c = {...b, ...m};
  const anios = diasMora(o) / 365.25, menor8 = anios < 8;
  const activa = enMarcador(o);                                   // pagada, devuelta o en estado especial: no se reporta de nuevo
  const puede = activa && !!c.autReporte && !!c.notifPrevia && menor8;
  const alertas = [];
  /* "¿Se puede reportar?" se lee como "se puede hacer un reporte NUEVO" (en la base real 4 de 6 reportadas dicen No):
     por eso NO se alerta "reportado sin requisitos" (por confirmar con la directora). */
  if(c.reportado && o.estado === 'PAGADA') alertas.push('La obligación está pagada: actualizar el reporte en centrales.');
  else if(c.reportado && (o.estado === 'DEVUELTA' || o.esp)) alertas.push(`Revisar el reporte: la obligación está ${o.estado === 'DEVUELTA' ? 'devuelta' : 'en estado especial (' + (ESPECIALES[o.esp]?.nombre || o.esp) + ')'}.`);
  if(!c.reportado && puede) alertas.push('Cumple los requisitos para reportar y no está reportada.');
  if(activa && c.notifCesion !== 'Notificado') alertas.push('La cesión no le ha sido notificada al titular.');
  if(!!c.pagareRecibido !== !!c.autReporte) alertas.push('El pagaré recibido y la autorización de reporte no coinciden: revisar (en la base real siempre coinciden).');
  return {...c, alturaMora: menor8 ? 'Menor a 8 años' : '8 años o más', sePuedeReportar: puede, alertas};
}

/* ---------------------------------------------------------------- BLOQUE 5 · PAGARÉ Y GARANTÍAS (2026-10-21)
   Columnas de la base: Pagaré, Tipo Pagaré, Código Pagaré Físico, Custodio Físico, Código Pagaré Desmaterializado,
   Custodio Desmaterializado, Carta de Instrucciones, Endoso, Código Endoso Físico, Codeudor (identificación, nombre,
   teléfono, correo) y Otra Garantía. En la muestra "Pagaré" = "Pagaré Recibido" en las 9 filas: aquí es UN SOLO dato,
   el de cesión y centrales (centralesDe(o).pagareRecibido), para que nunca se contradigan.
   Modelo: o.pagBase (prueba, no se guarda) · o.pagManual (cambios de un usuario, solo lo que difiere) · o.pagHist. */
const TIPOS_PAGARE = ['Físico','Desmaterializado'];
function pagareDe(o){
  const tiene = !!centralesDe(o).pagareRecibido, c = {...(o.pagBase||{}), ...(o.pagManual||{})};
  if(!tiene) return {tiene:false, carta:false, endoso:false, codeudor:c.codeudor || null, otraGarantia:c.otraGarantia || ''};
  return {...c, tiene:true};
}

/* ---------------------------------------------------------------- GESTIÓN EXTERNA vs PROPIA (Dra. 9/12, min 33:47)
   La gestión histórica de las casas (cargada desde sus consolidados; trae tipCliente = tipificación original) se muestra
   aparte de la que se hace en el aplicativo, con la casa que la hizo. En la prueba la casa sale de la del asesor asignado:
   en noviembre coincide con la casa de la gestión en el 99,3 % (220.116 de 221.591). */
const esExterna = g => !!g?.tipCliente;
const autorGestion = g => esExterna(g) ? `${casa(usr(g.u).casa).nombre} · histórico de la casa` : (g.u===SES?.id ? 'Tú' : usr(g.u).nombre);
const origenGestion = g => esExterna(g) ? 'Histórico de la casa' : 'Aplicativo';

