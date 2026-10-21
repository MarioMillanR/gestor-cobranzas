/* ================================================================ BASE MAESTRA EN EL FORMATO DEL CLIENTE (2026-10-21)
   Modelo de datos A (aprobado por Mario): la base se carga una vez como semilla y desde ahí el aplicativo lleva las
   cuentas. Aquí:
   1. DESCARGA de la base con la estructura del cliente: sus 159 columnas en su orden, con sus encabezados tal cual
      (incluidos los errores de escritura y la columna 8 sin encabezado) y sus convenciones de valores ("Si"/"No" sin
      tilde, "-" para vacío, "Fisico", "No Notificado", "Datacredito"). Al final, la casa asignada a la fecha.
   2. CARGUE DE NOVEDADES: un archivo con esa estructura (puede traer solo algunas filas y columnas). Antes de aplicar
      muestra el reporte de diferencias. Reglas (SUPUESTOS por confirmar con la directora):
      - se cruza por "No. Operación" y, si viene, se verifica el número de documento;
      - se aplican solo las novedades de contacto (se agregan, nunca se borran), cesión y centrales, pagaré y
        garantías, y proceso judicial, con las mismas validaciones de los formularios de la ficha;
      - una celda vacía nunca borra un dato del aplicativo;
      - saldos, pagos, estado, asignación y demás datos que lleva el aplicativo solo se informan (no se aplican);
      - las columnas calculadas (franjas, edad, días de mora...) y las de historial (última gestión) no se comparan.
   Solo la dirección (supuesto). Nunca se guarda el archivo: solo el resumen y los cambios aplicados (S.cargues). */
const puedeBaseMaestra = () => SES?.rol === 'direccion';
const empresaCorta = () => String(CONFIG.empresa || '').split(' ')[0];   // dos encabezados del cliente llevan el nombre de la empresa
const SN = v => v ? 'Si' : 'No';
const sinTilde = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g,'');
const hLimpio = h => String(h ?? '').replace(/\s*\n\s*/g,' ').trim();
const normH = h => normTxt(hLimpio(h)).replace(/\s+/g,' ');
const ultimo = a => a.length ? a[a.length-1] : null;
const CENTRAL_CLI = {'Datacrédito':'Datacredito', 'TransUnion':'Transunion', 'Ambas':'Ambas', 'Ninguna':'Ninguna'};
const ESTADO_CLI = {ACTIVA:'Activo', PAGADA:'Cancelado', DEVUELTA:'Devuelto'};                      // supuesto: la muestra solo trae "Activo"
const MODALIDAD_CLI = {TOTAL:'Pago total', CUOTAS:'Cuotas', ABONO:'Abono'};                         // supuesto: la muestra viene vacía
const TIPO_CLIENTE_CLI = {Monoproducto:'Monocartera', Multiproducto:'Multiproducto', Multibanco:'Multibanco'};   // "Monocartera" sale de la muestra
const CONTACTO_CLI = {DIRECTO:'Contacto Directo', TERCERO:'Contacto Indirecto'};                     // el resto: "Sin Contacto"
/* nombres de la muestra del cliente que no son los del catálogo del aplicativo (vienen abreviados) */
const ALIAS_JUD = {
  etapa:{postjurliquida:'Post jurídico con liquidación aprobada', aprobacionliqui:'Aprobación de la liquidación', terminado:'Terminado', terminadotacito:'Terminado por desistimiento tácito'},
  tipo:{singular:'Ejecutivo singular'}, juzgadoTipo:{promiscuo:'Promiscuo Municipal'}};
const deCatalogo = (v, lista, alias={}) => { const n = normTxt(v).replace(/\s+/g,' '); return lista.find(x=>normTxt(x)===n) || alias[n.replace(/[^a-z]/g,'')] || null; };
const SI_NO = v => { const n = normTxt(v); return ['si','s','1','true','x'].includes(n) ? true : ['no','n','0','false'].includes(n) ? false : null; };
const soloDig = v => String(v ?? '').replace(/[\s.-]/g,'');
const RX_CORREO = /^[^\s@'"<>`]+@[^\s@'"<>`]+\.[^\s@'"<>`]{2,}$/;

/* ---------------------------------------------------------------- contacto del titular repartido en las columnas del cliente
   3 direcciones (residencia, residencia 2, microempresa), 7 celulares, 5 teléfonos y 5 correos. */
const SLOTS = {cel:7, fij:5, email:5};
function contactoBase(t){
  const tels = (t.tels||[]).map(String), cel = tels.filter(x=>tipoTel(t,x)==='Celular'), fij = tels.filter(x=>tipoTel(t,x)!=='Celular');
  const dirs = datosActivos(t,'direccion'), adic = dirs.filter(x=>!x.principal), micro = adic.find(x=>x.tipo==='Microempresa'), res2 = adic.find(x=>x!==micro);
  const mails = datosActivos(t,'email').map(x=>x.v);
  return {cel, fij, mails, dir1:dirs.find(x=>x.principal)?.v || '', dir2:res2?.v || '', dirMicro:micro?.v || '',
    sobran: cel.length > SLOTS.cel || fij.length > SLOTS.fij || mails.length > SLOTS.email || adic.filter(x=>x!==micro && x!==res2).length > 0};
}
/* todo lo que necesita una fila de la base, calculado una vez por obligación */
function ctxBase(o, cache){
  const t = tit(o.ced); let ct = cache.get(o.ced); if(!ct){ ct = contactoBase(t); cache.set(o.ced, ct); }
  const obs = IX.obsDe[o.ced] || [], cen = centralesDe(o), pag = {...(o.pagBase||{}), ...(o.pagManual||{})};
  const acs = acuerdosDe(o.id).slice().sort((a,b)=>a.ts-b.ts), ac = ultimo(acs.filter(a=>a.estado==='VIGENTE')) || ultimo(acs);
  const fPagos = (IX.pagDe[o.id]||[]).filter(p=>p.estado!=='EN_TRANSITO' && p.estado!=='RECHAZADO').map(p=>p.fecha).sort();
  const ges = gestionesDe(o.id).slice().sort((a,b)=>a.ts-b.ts);
  return {o, t, ct, n:obs.indexOf(o)+1, nObs:obs.length, cen, pag, tienePag:!!cen.pagareRecibido, pj:procesoJud(o), ac, fUltPago:ultimo(fPagos) || '',
    g:ultimo(ges), gc:ultimo(ges.filter(x=>x.contacto==='DIRECTO' || x.contacto==='TERCERO')), d:diasMora(o)};
}

/* ---------------------------------------------------------------- LAS 159 COLUMNAS DEL CLIENTE, EN SU ORDEN
   h: encabezado exacto · tipo: txt num dec money fecha · cat: qué hace el cargue con la columna
     clave (cruce) · info (se informa la diferencia, no se aplica) · calc (calculada, no se compara) ·
     hist (historial, no se compara) · nocub (el aplicativo aún no guarda el dato) ·
     cent / pag / jud (novedad que se aplica) · cont (contacto: se agrega si es nuevo)
   v(c): valor que se descarga · k: campo del aplicativo que actualiza la novedad */
const pagD = (c, k) => c.tienePag ? (c.pag[k] || '') : '';
const cdD = (c, k) => c.pag.codeudor?.[k] || '';
const pjD = (c, k) => c.pj ? (c.pj[k] || '') : '';
const COLS_BASE = [
  {h:'No. Operación', cat:'clave', v:c=>c.o.numOrig},
  {h:'No. Tarjeta', cat:'info', v:c=>c.o.numTarjeta || ''},
  {h:'Cantidad Creditos', tipo:'num', cat:'calc', v:c=>c.nObs},
  {h:'Cuenta Cliente Carteras', cat:'calc', v:c=>`${c.o.ced}-1`},                               // supuesto: documento + "-1", como la muestra
  {h:'Ident. Credito', tipo:'num', cat:'calc', v:c=>c.n},                                      // supuesto: consecutivo de la obligación en el titular
  {h:'Tipo Cliente', cat:'calc', v:c=>TIPO_CLIENTE_CLI[tipoCartera(c.o.ced)] || tipoCartera(c.o.ced)},
  {h:'Tipo Documento', cat:'info', v:c=>c.t.tipoDoc || 'CC'},
  {h:'', cat:'clave', v:c=>c.o.ced},                                                           // la columna 8 del cliente no tiene encabezado: número de documento
  {h:'Nombre Cliente', cat:'info', v:c=>c.t.nombre},
  {h:'Dueño Cartera', cat:'info', v:c=>c.o.dueno || CONFIG.empresa},
  {h:'Cartera', cat:'info', v:c=>c.o.banco},
  {h:'Compra', cat:'info', v:c=>c.o.lote || ''},
  {h:'Tipo Producto', cat:'info', v:c=>c.o.producto},
  {h:'Valor Desembolso', tipo:'money', cat:'info', v:c=>c.o.desembolso || 0},
  {h:'Saldo Capital', tipo:'money', cat:'info', v:c=>c.o.capital},
  {h:'Intereses Corrientes', tipo:'money', cat:'info', v:c=>c.o.intCte || 0},
  {h:'Intereses de Mora', tipo:'money', cat:'info', v:c=>c.o.intMora || 0},
  {h:'Seguros', tipo:'money', cat:'info', v:c=>c.o.seguros || 0},
  {h:'Otros Conceptos', tipo:'money', cat:'info', v:c=>c.o.otros || 0},
  {h:'Total Obligacion', tipo:'money', cat:'calc', v:c=>c.o.capital + (c.o.intCte||0) + (c.o.intMora||0) + (c.o.seguros||0) + (c.o.otros||0)},
  {h:'Valor Compra', tipo:'money', cat:'info', v:c=>c.o.valorCompra || 0},
  {h:'Valor Cuota', tipo:'money', cat:'calc', v:c=>cuotaOriginal(c.o)},                         // en la demo es estimada
  {h:'Reestructurado', cat:'nocub'}, {h:'Tasa', cat:'nocub'}, {h:'Cuotas Pactadas', cat:'nocub'}, {h:'Cuotas Pagadas', cat:'nocub'}, {h:'Cuotas Restantes', cat:'nocub'},
  {h:'Fecha Desembolso', tipo:'fecha', cat:'info', v:c=>c.o.fDesembolso || ''},
  {h:'Fecha Inicio Mora', tipo:'fecha', cat:'nocub'}, {h:'Fecha Vencimiento Final', tipo:'fecha', cat:'nocub'},
  {h:'Fecha Castigo', tipo:'fecha', cat:'info', v:c=>c.o.fMora},
  {h:'Fecha Ultimo Pago', tipo:'fecha', cat:'info', v:c=>c.o.fUltPagoBanco || ''},
  {h:'Fecha Días Mora', tipo:'fecha', cat:'calc', v:c=>c.o.fMora},                               // en la muestra es igual a la fecha de castigo
  {h:'Dias Mora Entregados', tipo:'num', cat:'calc', v:c=>{ const p = IX.port[c.o.port]; return p ? Math.max(0, Math.round((aFecha(p.compra) - aFecha(c.o.fMora)) / DIA)) : ''; }},   // supuesto: días de mora a la fecha de compra
  {h:'Cidudad Origen Credito', cat:'calc', v:c=>c.t.ciudad},                                    // el aplicativo guarda una sola ciudad del titular
  {h:'Genero', cat:'info', v:c=>c.t.genero || ''},
  {h:'Fecha De Nacimiento', tipo:'fecha', cat:'info', v:c=>c.t.fNac || ''},
  {h:'Edad Calculada', tipo:'num', cat:'calc', v:c=>edadDe(c.t) ?? ''},
  {h:'Fecha Expedicion', tipo:'fecha', cat:'nocub'},
  {h:'Departamento', cat:'info', v:c=>c.t.depto || ''},
  {h:'Ciudad', cat:'info', v:c=>c.t.ciudad},
  {h:'Barrio', cat:'nocub'},
  {h:'Direccion Residencia', cat:'cont', campo:'direccion', tipoDato:'Residencia', v:c=>c.ct.dir1},
  {h:'Direccion Residencia 2', cat:'cont', campo:'direccion', tipoDato:'Residencia', v:c=>c.ct.dir2},
  {h:'Direccion Microempresa', cat:'cont', campo:'direccion', tipoDato:'Microempresa', v:c=>c.ct.dirMicro},
  ...Array.from({length:SLOTS.cel}, (_, i)=>({h:`Celular ${i+1}`, cat:'cont', campo:'tel', tipoDato:'Celular', v:c=>c.ct.cel[i] || ''})),
  ...Array.from({length:SLOTS.fij}, (_, i)=>({h:`Telefono ${i+1}`, cat:'cont', campo:'tel', tipoDato:'Fijo', v:c=>c.ct.fij[i] || ''})),
  ...Array.from({length:SLOTS.email}, (_, i)=>({h:`Email ${i+1}`, cat:'cont', campo:'email', tipoDato:'Personal', v:c=>c.ct.mails[i] || ''})),
  {h:'Nivel de Estudio', cat:'nocub'},
  {h:'Actividad', cat:'info', v:c=>c.t.perfil?.act || ''},
  {h:'Profesion', cat:'nocub'},
  {h:'Pagaduria', cat:'info', v:c=>c.o.pagaduria || ''},
  {h:'Subsector', cat:'info', v:c=>c.o.subsector || ''},
  {h:'Sector', cat:'info', v:c=>c.o.sector || ''},
  {h:'Pagare', cat:'cent', k:'pagareRecibido', bool:1, v:c=>SN(c.cen.pagareRecibido)},
  {h:'Tipo Pagare', cat:'pag', k:'tipo', v:c=>c.tienePag ? sinTilde(c.pag.tipo || '') : ''},
  {h:'Codigo Pagare Fisico', cat:'pag', k:'codigoFisico', v:c=>pagD(c,'codigoFisico')},
  {h:'Custodio Fisico', cat:'pag', k:'custodioFisico', v:c=>pagD(c,'custodioFisico')},
  {h:'Codigo Pagare Desmaterializado', cat:'pag', k:'codigoDesm', v:c=>pagD(c,'codigoDesm')},
  {h:'Custodio Desmaterializado', cat:'pag', k:'custodioDesm', v:c=>pagD(c,'custodioDesm')},
  {h:'Carta de Instrucciones', cat:'pag', k:'carta', bool:1, v:c=>c.tienePag ? SN(c.pag.carta) : ''},
  {h:'Endoso', cat:'pag', k:'endoso', bool:1, v:c=>c.tienePag ? SN(c.pag.endoso) : ''},
  {h:'Codigo Endoso Fisico', cat:'pag', k:'codEndoso', v:c=>pagD(c,'codEndoso')},
  {h:'Notificacion de Cesión ', cat:'cent', k:'notifCesion', v:c=>c.cen.notifCesion === 'Notificado' ? 'Notificado' : c.cen.notifCesion ? 'No Notificado' : ''},
  {h:'Autorización Centrales', cat:'cent', k:'autCentrales', bool:1, v:c=>SN(c.cen.autCentrales)},
  {h:'Reporte en Centrales', cat:'cent', k:'reportado', bool:1, v:c=>SN(c.cen.reportado)},
  {h:'Central de Riesgo', cat:'cent', k:'central', canon:v=>deCatalogo(v, CENTRALES), v:c=>CENTRAL_CLI[c.cen.central] || c.cen.central || ''},
  {h:'Credito Datacredito', cat:'cent', k:'codDatacredito', v:c=>c.cen.codDatacredito || ''},
  {h:'Credito Transunion', cat:'cent', k:'codTransunion', v:c=>c.cen.codTransunion || ''},
  {h:'Codeudor', cat:'calc', v:c=>c.pag.codeudor ? 'Si' : 'No'},
  {h:'Identificacion Codeudor', cat:'pag', k:'cd.ced', canon:soloDig, v:c=>cdD(c,'ced')},
  {h:'Nombre Codeudor', cat:'pag', k:'cd.nombre', v:c=>cdD(c,'nombre')},
  {h:'Telefono Codeudor', cat:'pag', k:'cd.tel', canon:soloDig, v:c=>cdD(c,'tel')},
  {h:'Correo Codeudor', cat:'pag', k:'cd.correo', v:c=>cdD(c,'correo')},
  {h:'Otra Garantia', cat:'pag', k:'otraGarantia', v:c=>c.pag.otraGarantia || ''},
  {h:'Judicializacion', cat:'jud', k:'judicializado', bool:1, v:c=>SN(!!c.pj)},
  {h:'Tipo De \nProceso', cat:'jud', k:'tipo', canon:v=>deCatalogo(v, TIPOS_PROCESO, ALIAS_JUD.tipo), v:c=>pjD(c,'tipo')},
  {h:'Etapa Del Proceso Judicial', cat:'jud', k:'etapa', canon:v=>deCatalogo(v, ETAPAS_JUD, ALIAS_JUD.etapa), v:c=>pjD(c,'etapa')},
  {h:'Número De Radicado', cat:'jud', k:'radicado', v:c=>pjD(c,'radicado')},
  {h:'Numero Del Juzgado', cat:'jud', k:'juzgadoNum', v:c=>pjD(c,'juzgadoNum')},
  {h:'Tipo De \nJuzgado', cat:'jud', k:'juzgadoTipo', canon:v=>deCatalogo(v, TIPOS_JUZGADO, ALIAS_JUD.juzgadoTipo), v:c=>pjD(c,'juzgadoTipo')},
  {h:'Ciudad Del Juzgado', cat:'jud', k:'juzgadoCiudad', v:c=>pjD(c,'juzgadoCiudad')},
  {h:'Abogado Apoderado', cat:'jud', k:'abogado', v:c=>pjD(c,'abogado')},
  {h:'Telefono Abogado Apoderado', cat:'jud', k:'abogadoTel', canon:soloDig, v:c=>pjD(c,'abogadoTel')},
  {h:'Correo Abogado Apoderado', cat:'jud', k:'abogadoCorreo', v:c=>pjD(c,'abogadoCorreo')},
  {h:'Fecha Presentacion Demanda', tipo:'fecha', cat:'jud', k:'fDemanda', v:c=>pjD(c,'fDemanda')},
  {h:'Fecha Ultima Actuación', tipo:'fecha', cat:'jud', k:'fUltAct', v:c=>pjD(c,'fUltAct')},
  {h:'Proceso de Insolvencia', cat:'info', v:c=>SN(c.o.esp === 'INSOLVENCIA')},
  {h:'Centro de Conciliacion Insolvencia', cat:'nocub'}, {h:'Fecha Ingreso Insolvencia', tipo:'fecha', cat:'nocub'}, {h:'Tipo Proceso Insolvencia', cat:'nocub'}, {h:'Estado de Proceso Insolvencia', cat:'nocub'},
  {h:'Paz y Salvo de Tercero', cat:'nocub'}, {h:'Suplantacion', cat:'nocub'},
  {h:'Fallecido', cat:'info', v:c=>SN(c.o.esp === 'FALLECIDO')},
  {h:'Recomprado', cat:'info', v:c=>SN(c.o.esp === 'RECOMPRA')},
  {h:'Fecha Recompra', tipo:'fecha', cat:'nocub'},
  {h:'Vendido', cat:'nocub'}, {h:'Vendido a:', cat:'nocub'}, {h:'Fecha Venta', tipo:'fecha', cat:'nocub'},
  {h:'Dias Mora Actual', tipo:'num', cat:'calc', v:c=>c.d},
  {h:'Bucket Dias Mora', cat:'calc', v:c=>franjaDiasCliente(c.d)},
  {h:'Años Mora', tipo:'dec', cat:'calc', v:c=>aniosMora(c.d)},
  {h:'Bucket Años Mora', cat:'calc', v:c=>franjaAniosCliente(c.d)},
  {h:'Bucket Saldo Capital', cat:'calc', v:c=>franjaSaldoCliente(c.o.capital)},
  {h:'Tipo de Pago', cat:'calc', v:c=>c.ac ? (MODALIDAD_CLI[c.ac.modalidad] || c.ac.modalidad || '') : ''},
  {h:'Fecha Ultimo Pago {empresa}', tipo:'fecha', cat:'calc', v:c=>c.fUltPago},
  {h:'Cuotas Pactadas {empresa}', tipo:'num', cat:'calc', v:c=>c.ac ? c.ac.cuotas.length : ''},
  {h:'Altura Cuota Acuerdo', tipo:'num', cat:'calc', v:c=>c.ac ? avanceAcuerdo(c.ac).pagas : ''},   // supuesto: cuotas pagadas del acuerdo
  {h:'Estado', cat:'info', v:c=>ESTADO_CLI[c.o.estado] || c.o.estado},
  {h:'Fecha Cancelacion', tipo:'fecha', cat:'calc', v:c=>c.o.estado === 'PAGADA' ? c.fUltPago : ''},
  {h:'Saldo de Capital Actual', tipo:'money', cat:'info', v:c=>c.o.saldo},
  {h:'Valor Pagado', tipo:'money', cat:'calc', v:c=>c.o.capital - c.o.saldo - (c.o.condonado||0)},   // como la muestra: capital − saldo actual − condonación
  {h:'Condonado Fallecido', tipo:'money', cat:'calc', v:c=>c.o.esp === 'FALLECIDO' ? (c.o.condonado||0) : 0},
  {h:'Valor Condonación Capital', tipo:'money', cat:'info', v:c=>c.o.condonado || 0},
  {h:'Condonación de Capital', cat:'nocub'}, {h:'Condonación Total', cat:'nocub'},
  {h:'Variacion Capital', tipo:'money', cat:'calc', v:c=>c.o.saldo - c.o.capital},              // supuesto del signo: baja el saldo = negativo (en la muestra es 0)
  {h:'Tipificacion \nGestión', cat:'hist', v:c=>c.g ? (TIP[c.g.tip]?.n || c.g.tip) : ''},
  {h:'Ultima Fecha de Contacto', tipo:'fecha', cat:'hist', v:c=>c.gc ? iso(c.gc.ts) : ''},
  {h:'Canal de Contacto', cat:'hist', v:c=>c.g?.canal || ''},
  {h:'Tipo de \nContacto', cat:'hist', v:c=>c.g ? (CONTACTO_CLI[c.g.contacto] || 'Sin Contacto') : ''},
  {h:'Comentario\n Gestión', cat:'hist', v:c=>c.g?.nota || ''},
  {h:'Tipificación \nde PQR', cat:'calc', v:c=>c.o.esp === 'PQR' ? 'Reclamación / PQR' : ''},
  {h:'Detalle \nPQR', cat:'nocub'}, {h:'Estado \nPQR', cat:'nocub'}, {h:'Fecha Radicado PQR', tipo:'fecha', cat:'nocub'}, {h:'Fecha Respuesta PQR', tipo:'fecha', cat:'nocub'},
  {h:'Casa de Cobro Asiganda', cat:'info', v:c=>asigDe(c.o.id) ? casa(asigDe(c.o.id).casa).nombre : ''},
  {h:'Compra de Datos', cat:'nocub'}, {h:'Credito Migrado', cat:'nocub'},
  {h:'Se puede Reportar?', cat:'calc', v:c=>SN(c.cen.sePuedeReportar)},
  {h:'Altura de Mora', cat:'calc', v:c=>c.d / 365.25 < 8 ? 'Menor a 8 Años' : '8 Años o Más'},
  {h:'Pagare Recibido', cat:'cent', k:'pagareRecibido', bool:1, v:c=>SN(c.cen.pagareRecibido)},
  {h:'Autorizacion Reporte', cat:'cent', k:'autReporte', bool:1, v:c=>SN(c.cen.autReporte)},
  {h:'Noticicacion', cat:'cent', k:'notifPrevia', bool:1, v:c=>SN(c.cen.notifPrevia)},
];
const encabezadoBase = col => col.h.replace('{empresa}', empresaCorta());
/* Las últimas columnas del cliente son la casa asignada en cada fecha de corte (una fecha por encabezado). El
   aplicativo guarda la asignación vigente y los cambios, pero no la foto de cada corte: se descarga una sola columna,
   con la fecha de hoy. Guardar la foto al cierre de cada mes queda como pendiente por aprobar. */

/* ---------------------------------------------------------------- DESCARGA */
function filasBaseMaestra(){
  const cache = new Map(), obs = S.obligaciones.slice().sort((a,b)=>a.id.localeCompare(b.id));
  let sobran = 0;
  const filas = obs.map(o=>{ const c = ctxBase(o, cache); if(c.ct.sobran && c.n === 1) sobran++;
    return [...COLS_BASE.map(col=>col.v ? col.v(c) : ''), asigDe(o.id) ? casa(asigDe(o.id).casa).nombre : '']; });
  return {filas, sobran};
}
async function descargarBaseMaestra(){
  if(!puedeBaseMaestra()) return toast('err','Sin permiso','Solo la dirección descarga la base maestra.');
  const {filas, sobran} = filasBaseMaestra(), vacio = v => v === '' || v === null || v === undefined ? '-' : v;
  const cols = [...COLS_BASE.map(col=>({t:encabezadoBase(col), tipo: col.tipo === 'dec' ? 'dec' : col.tipo || 'txt'})), {t:iso(HOY), tipo:'txt'}];
  const fechaPura = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(+m[1], +m[2]-1, +m[3]).getTime() : v; };   // fecha sin hora, como la base del cliente
  const esFecha = cols.map(c=>c.tipo === 'fecha');
  descargar(`base_maestra_${iso(HOY)}.xlsx`, await libroExcelComprimido([{nombre:'Base', cols, filas:filas.map(f=>f.map((v, i)=>esFecha[i] ? vacio(fechaPura(v)) : vacio(v)))}]), XL_TIPO);
  auditar(SES.id, 'Descarga de base maestra', `${num(filas.length)} obligaciones · ${cols.length} columnas`); guardar();
  if(sobran) toast('warn','Datos que no caben', `${num(sobran)} titulares tienen más teléfonos, correos o direcciones de los que caben en la estructura del cliente: van los primeros.`);
}

/* ---------------------------------------------------------------- LECTURA DEL ARCHIVO (.xlsx sin librerías, o .csv)
   Devuelve [{n: fila de Excel, c: [valores]}]. Los números llegan como número; el texto, como texto. */
async function leerXlsx(buf){
  const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
  let eocd = -1; for(let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  if(eocd < 0) throw new Error('No es un archivo de Excel (.xlsx) válido.');
  const n = dv.getUint16(eocd + 10, true), ents = {}; let p = dv.getUint32(eocd + 16, true);
  for(let k = 0; k < n; k++){
    if(dv.getUint32(p, true) !== 0x02014b50) throw new Error('El archivo de Excel está dañado.');
    const ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true);
    ents[dec.decode(u8.subarray(p + 46, p + 46 + ln))] = {met:dv.getUint16(p + 10, true), csz:dv.getUint32(p + 20, true), off:dv.getUint32(p + 42, true)};
    p += 46 + ln + le + lc;
  }
  const leer = async nom => { const e = ents[nom]; if(!e) return null;
    const ini = e.off + 30 + dv.getUint16(e.off + 26, true) + dv.getUint16(e.off + 28, true), dat = u8.subarray(ini, ini + e.csz);
    if(e.met === 0) return dec.decode(dat);
    if(e.met !== 8 || typeof DecompressionStream === 'undefined') throw new Error('Este navegador no puede abrir ese Excel. Guárdalo como CSV separado por punto y coma.');
    return dec.decode(await new Response(new Blob([dat]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };
  const xml = s => new DOMParser().parseFromString(s, 'application/xml'), tags = (el, t) => [...el.getElementsByTagNameNS('*', t)];
  /* primera hoja del libro */
  const wb = xml(await leer('xl/workbook.xml') || ''), hoja1 = tags(wb, 'sheet')[0];
  if(!hoja1) throw new Error('El Excel no tiene hojas.');
  const rid = hoja1.getAttribute('r:id') || [...hoja1.attributes].find(a=>a.localName === 'id')?.value;
  const rel = tags(xml(await leer('xl/_rels/workbook.xml.rels') || '<x/>'), 'Relationship').find(r=>r.getAttribute('Id') === rid);
  let destino = rel?.getAttribute('Target') || 'worksheets/sheet1.xml'; destino = destino.startsWith('/') ? destino.slice(1) : 'xl/' + destino.replace(/^\.\//,'');
  const ssTxt = await leer('xl/sharedStrings.xml');
  const ss = ssTxt ? [...ssTxt.matchAll(/<(?:\w+:)?si\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g)].map(x=>textoXml(x[1] || '')) : [];
  const sh = await leer(destino); if(!sh) throw new Error('No se encontró la primera hoja del Excel.');
  return filasDeHoja(sh, ss);
}
/* La hoja se lee por texto: con DOMParser una base de 2.000 filas tardaba 12 s. */
const ENT_XML = {amp:'&', lt:'<', gt:'>', quot:'"', apos:"'"};
const desXml = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e)=>e[0]==='#' ? String.fromCodePoint(e[1].toLowerCase()==='x' ? parseInt(e.slice(2),16) : +e.slice(1)) : ENT_XML[e.toLowerCase()]);
const textoXml = s => desXml(s.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, '').replace(/<[^>]*>/g, ''));
function filasDeHoja(sh, ss){
  const reRow = /<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g, reC = /<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g;
  const reR = /\br="([A-Z]+)(\d*)"/, reT = /\bt="(\w+)"/, reV = /<(?:\w+:)?v\b[^>]*>([\s\S]*?)<\/(?:\w+:)?v>/, reIs = /<(?:\w+:)?is\b[^>]*>([\s\S]*?)<\/(?:\w+:)?is>/;
  const filas = []; let m, j = 0;
  while((m = reRow.exec(sh))){
    j++; const c = [], nr = /\br="(\d+)"/.exec(m[1]); let auto = 0, k;
    reC.lastIndex = 0;
    const cuerpo = m[2] || '';
    while((k = reC.exec(cuerpo))){
      const ref = reR.exec(k[1]); let i = -1;
      if(ref){ i = 0; for(const ch of ref[1]) i = i*26 + ch.charCodeAt(0) - 64; i--; }
      if(i < 0) i = auto; auto = i + 1;
      const t = reT.exec(k[1])?.[1], dentro = k[2] || '', vm = reV.exec(dentro), v = vm ? desXml(vm[1]) : undefined;
      c[i] = t === 's' ? (ss[+v] ?? '') : t === 'inlineStr' ? textoXml(reIs.exec(dentro)?.[1] || '') : t === 'str' ? (v ?? '') : t === 'b' ? (v === '1' ? 'Si' : 'No') : t === 'e' ? '' : t === 'd' ? (v ?? '') : (v === undefined || v === '' ? '' : Number(v));
    }
    filas.push({n:nr ? +nr[1] : j, c});
  }
  return filas;
}
function leerCsv(txt){
  txt = txt.replace(/^﻿/, '');
  const prim = txt.split(/\r?\n/, 1)[0] || '', sep = (prim.match(/;/g)||[]).length >= (prim.match(/,/g)||[]).length ? ';' : ',';
  const filas = []; let fila = [], campo = '', q = false, n = 1;
  for(let i = 0; i < txt.length; i++){
    const ch = txt[i];
    if(q){ if(ch === '"'){ if(txt[i+1] === '"'){ campo += '"'; i++; } else q = false; } else campo += ch; continue; }
    if(ch === '"' && campo === '') q = true; else if(ch === sep){ fila.push(campo); campo = ''; }
    else if(ch === '\n' || ch === '\r'){ if(ch === '\r' && txt[i+1] === '\n') i++; fila.push(campo); filas.push({n:n++, c:fila}); fila = []; campo = ''; }
    else campo += ch;
  }
  if(campo !== '' || fila.length){ fila.push(campo); filas.push({n:n++, c:fila}); }
  return filas.filter(f=>f.c.some(x=>String(x).trim() !== ''));
}

/* ---------------------------------------------------------------- VALORES: del archivo y del aplicativo, comparables */
/* fecha de Excel: la parte entera del número es el día; la fracción, la hora */
const fechaValida = (y, m, d) => { const t = new Date(Date.UTC(+y, +m - 1, +d)); return t.getUTCFullYear() === +y && t.getUTCMonth() === +m - 1 && t.getUTCDate() === +d; };
const serialIso = x => { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(x + 1e-9) * DIA); return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`; };
/** Valor de una celda del archivo según el tipo de la columna: '' (vacío o "-"), número, fecha aaaa-mm-dd o texto; {err} si no se entiende. */
function valorCelda(x, tipo){
  if(x === null || x === undefined) return '';
  if(typeof x === 'string'){ x = x.trim(); if(x === '' || x === '-') return ''; }
  if(tipo === 'fecha'){
    if(typeof x === 'number') return x > 1 && x < 2958466 ? serialIso(x) : {err:`fecha no válida (${x})`};
    let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(x); if(m) return fechaValida(m[3], m[2], m[1]) ? `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}` : {err:`fecha no válida (${x})`};
    m = /^(\d{4})-(\d{2})-(\d{2})/.exec(x); if(m) return fechaValida(m[1], m[2], m[3]) ? m[0] : {err:`fecha no válida (${x})`};
    return {err:`fecha no válida (${x})`};
  }
  if(tipo === 'money' || tipo === 'num' || tipo === 'dec'){
    if(typeof x === 'number') return x;
    let s = x.replace(/[$\s]/g, ''); if(s === '-' || s === '') return '';
    s = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.');
    const v = Number(s); return s !== '' && isFinite(v) ? v : {err:`número no válido (${x})`};
  }
  return typeof x === 'number' ? String(x) : x;
}
/** Forma comparable: vacío, número redondeado, fecha aaaa-mm-dd o texto sin tildes ni mayúsculas. */
function normComp(v, tipo){
  if(v === null || v === undefined) return '';
  if(typeof v === 'string'){ v = v.trim(); if(v === '' || v === '-') return ''; }
  if(tipo === 'fecha') return typeof v === 'number' ? iso(v) : String(v).slice(0, 10);
  if(tipo === 'money' || tipo === 'num') return typeof v === 'number' ? Math.round(v) : normTxt(v);
  if(tipo === 'dec') return typeof v === 'number' ? Math.round(v*10)/10 : normTxt(v);
  return normTxt(String(v)).replace(/\s+/g, ' ');
}
const txtVal = (v, tipo) => v === '' || v === null || v === undefined ? '(vacío)' : tipo === 'money' && typeof v === 'number' ? money(v) : tipo === 'fecha' ? fecha(v) : v === true ? 'Sí' : v === false ? 'No' : String(v);

/* ---------------------------------------------------------------- RECONOCER LAS COLUMNAS DEL ARCHIVO */
function mapearEncabezados(cab){
  const idx = new Map(COLS_BASE.map((col, i)=>[normH(encabezadoBase(col)), i])), usadas = new Set(), map = [], ignoradas = [];
  idx.delete('');                                                     // la columna sin encabezado solo es el documento si va después de "Tipo Documento"
  const iDoc = COLS_BASE.findIndex(c=>c.h === ''), iTipoDoc = COLS_BASE.findIndex(c=>c.h === 'Tipo Documento');
  for(let j = 0; j < cab.length; j++){   // con for y no forEach: una celda de encabezado que no existe en el Excel no se salta
    const h = cab[j], nh = typeof h === 'number' ? '' : normH(h);
    let i = idx.get(nh);
    if(i === undefined && nh.startsWith('fecha ultimo pago ')) i = COLS_BASE.findIndex(c=>c.h.startsWith('Fecha Ultimo Pago {'));   // llevan el nombre de la empresa
    if(i === undefined && nh.startsWith('cuotas pactadas ')) i = COLS_BASE.findIndex(c=>c.h.startsWith('Cuotas Pactadas {'));
    if(i === undefined && ['cedula','documento','numero documento','numero de documento','identificacion','no. documento'].includes(nh)) i = iDoc;
    if(i === undefined && nh === '' && typeof h !== 'number' && map.some(m=>m.j === j - 1 && m.i === iTipoDoc)) i = iDoc;   // la columna sin encabezado después de "Tipo Documento"
    if(i === undefined || usadas.has(i)){
      const esCorte = typeof h === 'number' || /^\d{4}-\d{2}-\d{2}$|^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(h ?? '').trim());
      if(String(h ?? '').trim() !== '' && !esCorte) ignoradas.push(hLimpio(h));
      continue; }
    usadas.add(i); map.push({j, i, col:COLS_BASE[i]});
  }
  return {map, ignoradas, faltan:COLS_BASE.filter((c, i)=>!usadas.has(i) && c.cat !== 'nocub').map(c=>hLimpio(encabezadoBase(c)) || '(columna 8: documento)')};
}

/* ---------------------------------------------------------------- VALIDACIONES: las mismas de los formularios de la ficha */
const NOM_PAG = {tipo:'Tipo de pagaré', codigoFisico:'Código del pagaré', custodioFisico:'Custodio', codigoDesm:'Código desmaterializado', custodioDesm:'Custodio desmaterializado',
  carta:'Carta de instrucciones', endoso:'Endoso', codEndoso:'Código del endoso', otraGarantia:'Otra garantía', codeudor:'Codeudor'};
const NOM_JUD = {tipo:'Tipo de proceso', etapa:'Etapa', radicado:'Radicado', juzgadoNum:'Número del juzgado', juzgadoTipo:'Tipo de juzgado', juzgadoCiudad:'Ciudad del juzgado',
  abogado:'Abogado apoderado', abogadoTel:'Teléfono del abogado', abogadoCorreo:'Correo del abogado', fDemanda:'Presentación de la demanda', fUltAct:'Última actuación'};
/* cesión y centrales: como guardarCentrales */
function validarCent(o, nuevos){
  const antes = centralesDe(o), d = Object.fromEntries(CAMPOS_CENT.map(([k])=>[k, antes[k] ?? (['notifCesion','central','codDatacredito','codTransunion'].includes(k) ? '' : false)]));
  Object.assign(d, nuevos);
  if(!['Notificado','No notificado'].includes(d.notifCesion) || !CENTRALES.includes(d.central)) return {err:'Notificación de la cesión o central de riesgo no válida.'};
  if(d.reportado && d.central === 'Ninguna') return {err:'Dice que está reportado en centrales pero la central es "Ninguna".'};
  if(!d.reportado && d.central !== 'Ninguna') return {err:'Dice que no está reportado pero trae una central de riesgo.'};
  const usaDC = ['Datacrédito','Ambas'].includes(d.central), usaTU = ['TransUnion','Ambas'].includes(d.central);
  if(!usaDC && nuevos.codDatacredito) return {err:'Trae código de Datacrédito pero no está reportado en Datacrédito.'};
  if(!usaTU && nuevos.codTransunion) return {err:'Trae código de TransUnion pero no está reportado en TransUnion.'};
  if(!usaDC) d.codDatacredito = ''; if(!usaTU) d.codTransunion = '';
  for(const k of ['codDatacredito','codTransunion']) if(d[k] && !/^\d{6,24}$/.test(d[k])) return {err:'Código de la central no válido: solo dígitos, de 6 a 24.'};
  if((usaDC && !d.codDatacredito) || (usaTU && !d.codTransunion)) return {err:`Falta el código de ${usaDC && !d.codDatacredito ? 'Datacrédito' : 'TransUnion'}.`};
  const cuenta = c => c==='Ambas' ? 2 : c==='Ninguna' ? 0 : 1, amplia = d.reportado && (!antes.reportado || cuenta(d.central) > cuenta(antes.central) || (cuenta(d.central)===1 && d.central!==antes.central));
  if(amplia && !centralesDe({...o, centManual:{...(o.centManual||{}), ...d}}).sePuedeReportar)
    return {err: enMarcador(o) ? 'No se puede reportar: faltan requisitos (autorización de reporte, notificación previa y mora de menos de 8 años).' : 'No se puede reportar: la obligación está pagada, devuelta o en un estado especial.'};
  return {d, antes, cambios:CAMPOS_CENT.filter(([k])=>String(antes[k]??'') !== String(d[k]??''))};
}
/* pagaré y garantías: como guardarPagare. tiene = pagaré recibido después de las novedades de centrales */
function validarPag(o, nuevos, tiene){
  const raw = {...(o.pagBase||{}), ...(o.pagManual||{})}, cdN = {}, d = {};
  for(const [k, v] of Object.entries(nuevos)) if(k.startsWith('cd.')) cdN[k.slice(3)] = v; else d[k] = v;
  const detalle = ['tipo','codigoFisico','custodioFisico','codigoDesm','custodioDesm','carta','endoso','codEndoso'];
  if(!tiene && detalle.some(k=>k in d)) return {err:'El pagaré dice No: los datos del pagaré no se cargan (el aplicativo conserva los que tenía).'};
  const nuevo = {...raw, ...d};
  if(Object.keys(cdN).length){
    const cd = {tipoDoc:raw.codeudor?.tipoDoc || 'CC', ced:'', nombre:'', tel:'', correo:'', ...(raw.codeudor||{}), ...cdN};
    cd.ced = String(cd.ced).replace(/[.\s]/g,''); cd.tel = String(cd.tel||'').replace(/[\s.-]/g,'');
    if(!/^\d{5,12}$/.test(cd.ced)) return {err:'Documento del codeudor no válido: de 5 a 12 dígitos.'};
    if(!cd.nombre) return {err:'Falta el nombre del codeudor.'};
    if(cd.ced === o.ced) return {err:'El codeudor no puede ser el mismo titular.'};
    if(cd.tel && !/^\d{7,10}$/.test(cd.tel)) return {err:'Teléfono del codeudor no válido: de 7 a 10 dígitos.'};
    if(cd.correo && !RX_CORREO.test(cd.correo)) return {err:'Correo del codeudor no válido.'};
    nuevo.codeudor = cd;
  }
  if(tiene){
    if('tipo' in d){ const t = deCatalogo(d.tipo, TIPOS_PAGARE); if(!t) return {err:`Tipo de pagaré no válido: ${d.tipo}.`}; nuevo.tipo = t; }
    const tipo = nuevo.tipo || 'Físico', cambiaTipo = tipo !== (raw.tipo || 'Físico');
    if(detalle.some(k=>k in d)) nuevo.tipo = tipo;                      // pagaré sin tipo registrado: con datos nuevos queda el tipo (físico por defecto, como el formulario)
    if(tipo === 'Físico'){ if(d.codigoDesm || d.custodioDesm) return {err:'Trae datos de pagaré desmaterializado pero el pagaré es físico.'}; if(cambiaTipo){ nuevo.codigoDesm = ''; nuevo.custodioDesm = ''; } }
    else { if(d.codigoFisico || d.custodioFisico || d.codEndoso) return {err:'Trae datos de pagaré físico pero el pagaré es desmaterializado.'}; if(cambiaTipo){ nuevo.codigoFisico = ''; nuevo.custodioFisico = ''; } nuevo.codEndoso = ''; }
    if('carta' in d) nuevo.carta = d.carta; if('endoso' in d) nuevo.endoso = d.endoso;
    if(!nuevo.endoso && nuevo.codEndoso){ if(d.codEndoso) return {err:'Trae código de endoso pero el endoso dice No.'}; nuevo.codEndoso = ''; }
    const cod = tipo === 'Físico' ? d.codigoFisico : d.codigoDesm;
    if(cod && !/^[A-Za-z0-9-]{4,24}$/.test(cod)) return {err:'Código del pagaré no válido: letras, números y guiones, de 4 a 24.'};
    if(d.codEndoso && !/^[A-Za-z0-9-]{3,24}$/.test(d.codEndoso)) return {err:'Código del endoso no válido.'};
  }
  const norm = x => x === undefined || x === null || x === '' || x === false ? null : x, igual = (a, z) => JSON.stringify(norm(a)) === JSON.stringify(norm(z));
  const cambios = Object.keys(NOM_PAG).filter(k=>!igual(raw[k], nuevo[k]));
  return {nuevo, raw, cambios};
}
/* proceso judicial: como guardarProcesoJud (registrar) y las actuaciones (no cambia un proceso terminado) */
function validarJud(o, nuevos){
  const cur = procesoJud(o), hoy = iso(HOY), d = {};
  for(const [k, v] of Object.entries(nuevos)){ if(k === 'judicializado') continue;
    if(k === 'tipo'){ const x = deCatalogo(v, TIPOS_PROCESO, ALIAS_JUD.tipo); if(!x) return {err:`Tipo de proceso no válido: ${v}.`}; d[k] = x; }
    else if(k === 'etapa'){ const x = deCatalogo(v, ETAPAS_JUD, ALIAS_JUD.etapa); if(!x) return {err:`Etapa no válida: ${v}.`}; d[k] = x; }
    else if(k === 'juzgadoTipo'){ const x = deCatalogo(v, TIPOS_JUZGADO, ALIAS_JUD.juzgadoTipo); if(!x) return {err:`Tipo de juzgado no válido: ${v}.`}; d[k] = x; }
    else if(k === 'abogadoTel') d[k] = String(v).replace(/[\s.-]/g,'');
    else d[k] = v; }
  if(d.radicado && !/^\d{4}-\d{2,6}(-\d{1,3})?$/.test(d.radicado)) return {err:'Radicado no válido: año y número, por ejemplo 2026-00123.'};
  if(d.juzgadoNum && !/^\d{1,3}$/.test(d.juzgadoNum)) return {err:'Número de juzgado no válido: de 1 a 3 dígitos.'};
  if(d.abogadoTel && !/^\d{7,10}$/.test(d.abogadoTel)) return {err:'Teléfono del abogado no válido: de 7 a 10 dígitos.'};
  if(d.abogadoCorreo && !RX_CORREO.test(d.abogadoCorreo)) return {err:'Correo del abogado no válido.'};
  if(d.fDemanda && d.fDemanda > hoy) return {err:'La demanda no puede tener fecha futura.'};
  if(d.fDemanda && o.fDesembolso && d.fDemanda < o.fDesembolso) return {err:'La demanda no puede ser anterior al desembolso del crédito.'};
  if(d.fUltAct && d.fUltAct > hoy) return {err:'La última actuación no puede tener fecha futura.'};
  if(!cur){
    if(nuevos.judicializado !== true) return Object.keys(d).length ? {err:'Trae datos del proceso pero Judicialización no dice "Si".'} : {cambios:[]};
    if(!enMarcador(o) || o.esp) return {err:'No se registra el proceso: la obligación está pagada, devuelta o en un estado especial.'};
    const falta = [['tipo','tipo de proceso'],['etapa','etapa'],['juzgadoTipo','tipo de juzgado']].filter(([k])=>!d[k]).map(([,n])=>n);
    if(falta.length) return {err:`Para registrar el proceso faltan: ${falta.join(', ')}.`};
    if(ETAPAS_JUD_FIN.includes(d.etapa)) return {err:`Un proceso nuevo no se registra en una etapa de terminación (${d.etapa}).`};
    const nuevo = {tipo:d.tipo, etapa:d.etapa, radicado:d.radicado||'', fDemanda:d.fDemanda||'', juzgadoNum:d.juzgadoNum||'', juzgadoTipo:d.juzgadoTipo, juzgadoCiudad:d.juzgadoCiudad||'',
      abogado:d.abogado||'', abogadoTel:d.abogadoTel||'', abogadoCorreo:d.abogadoCorreo||'', firma:''};
    nuevo.fUltAct = d.fUltAct || nuevo.fDemanda || hoy;
    if(nuevo.fDemanda && nuevo.fUltAct < nuevo.fDemanda) return {err:'La última actuación no puede ser anterior a la demanda.'};
    return {crear:nuevo, cambios:[['Proceso judicial', 'No', `${nuevo.tipo} · ${nuevo.etapa}`]]};
  }
  if(nuevos.judicializado === false) return {err:'El aplicativo tiene un proceso judicial: no se quita desde el cargue.'};
  /* La etapa y la fecha de la última actuación entran como una ACTUACIÓN nueva (o.judAct), igual que desde la ficha:
     así gana sobre las anteriores aunque tengan la misma fecha, y nunca se reescribe la etapa del proceso de base. */
  let act = null;
  if('etapa' in d || 'fUltAct' in d){
    if(cur.terminado) return {err:`El proceso está terminado (${cur.etapa}): no cambia la etapa ni la fecha de actuación.`};
    const f = d.fUltAct || hoy, fDem = d.fDemanda || cur.fDemanda;
    if(f < (cur.fUltAct || '')) return {err:`El aplicativo tiene una actuación más reciente (${fecha(cur.fUltAct)}): la etapa no retrocede.`};
    if(fDem && f < fDem) return {err:'La última actuación no puede ser anterior a la demanda.'};
    act = {etapa:d.etapa || cur.etapa, fecha:f};
    delete d.etapa; delete d.fUltAct;
  }
  const cambios = Object.keys(d).filter(k=>String(cur[k]??'') !== String(d[k]??'')).map(k=>[NOM_JUD[k] || k, cur[k] || '', d[k], k]);
  if(act && act.etapa !== cur.etapa) cambios.push([NOM_JUD.etapa, cur.etapa, act.etapa, 'etapa']);
  if(act && act.fecha !== (cur.fUltAct || '')) cambios.push([NOM_JUD.fUltAct, cur.fUltAct || '', act.fecha, 'fUltAct']);
  return {nov:d, act, cur, cambios};
}

/* ---------------------------------------------------------------- REPORTE DE DIFERENCIAS
   No cambia nada: arma el detalle (qué se aplica, qué se informa, qué tiene error) y el plan. */
function analizarCargue(filas){
  const iCab = filas.findIndex(f=>f.c.some(x=>String(x ?? '').trim() !== ''));
  if(iCab < 0) return {err:'El archivo está vacío.'};
  const {map, ignoradas, faltan} = mapearEncabezados(filas[iCab].c);
  const jOp = map.find(m=>m.col.h === 'No. Operación')?.j, jDoc = map.find(m=>m.col.h === '')?.j;
  if(jOp === undefined) return {err:'Falta la columna "No. Operación": es la que cruza cada fila con su obligación.', ignoradas};
  const porOp = new Map(); S.obligaciones.forEach(o=>{ const k = normTxt(o.numOrig); porOp.set(k, [...(porOp.get(k)||[]), o]); });
  const det = [], noCub = {}, vacios = {}, plan = [], visto = new Map(), cache = new Map(), cont = new Map();
  let leidas = 0, encontradas = 0; const noEnc = [];
  const add = (f, o, col, app, arch, accion, motivo='') => det.push({fila:f.n, ob:o?.id || '', ced:o?.ced || '', nombre:o ? tit(o.ced)?.nombre || '' : '', bloque:BLOQUE_CAT[col?.cat] || '', campo:col ? hLimpio(encabezadoBase(col)) || 'Documento' : '', app, arch, accion, motivo});
  for(const f of filas.slice(iCab + 1)){
    if(!f.c.some(x=>String(x ?? '').trim() !== '')) continue;
    leidas++;
    const op = normTxt(String(valorCelda(f.c[jOp], 'txt') || ''));
    if(!op){ add(f, null, null, '', '', 'Error', 'La fila no trae No. Operación.'); continue; }
    const cand = porOp.get(op) || [];
    if(!cand.length){ noEnc.push({fila:f.n, op:String(f.c[jOp])}); continue; }
    if(cand.length > 1){ add(f, null, null, '', String(f.c[jOp]), 'Error', 'Hay varias obligaciones con ese No. Operación en el aplicativo.'); continue; }
    const o = cand[0];
    if(visto.has(o.id)){ add(f, o, null, '', '', 'Error', `La obligación ya viene en la fila ${visto.get(o.id)}: no se lee dos veces.`); continue; }
    visto.set(o.id, f.n);
    if(jDoc !== undefined){ const doc = String(valorCelda(f.c[jDoc], 'txt') || '').replace(/[.\s]/g,'');
      if(doc && doc !== o.ced){ add(f, o, COLS_BASE.find(c=>c.h === ''), o.ced, doc, 'Error', 'El número de documento no coincide con el de la obligación: no se lee la fila.'); continue; } }
    encontradas++;
    const c = ctxBase(o, cache), grupos = {cent:{}, pag:{}, jud:{}}, filasG = {cent:[], pag:[], jud:[]}, errG = {};
    /* "Pagare" y "Pagare Recibido" son el mismo dato: si el archivo los trae distintos, no se lee el bloque de centrales */
    const pr = map.filter(m=>m.col.k === 'pagareRecibido').map(m=>SI_NO(valorCelda(f.c[m.j], 'txt'))).filter(v=>v !== null);
    if(pr.length > 1 && pr.some(v=>v !== pr[0])) errG.cent = '"Pagare" y "Pagare Recibido" no coinciden en el archivo.';
    for(const m of map){
      const col = m.col; if(['clave','calc','hist'].includes(col.cat)) continue;
      if(col.cat === 'nocub'){ const crudo = String(f.c[m.j] ?? '').trim(); if(crudo !== '' && crudo !== '-' && !['no','0'].includes(normTxt(crudo))) noCub[hLimpio(col.h)] = (noCub[hLimpio(col.h)]||0) + 1; continue; }
      const arch = valorCelda(f.c[m.j], col.tipo);
      if(arch && typeof arch === 'object'){ add(f, o, col, '', String(f.c[m.j]), 'Error', `Valor no válido: ${arch.err}.`); if(grupos[col.cat]) errG[col.cat] ||= `La columna "${hLimpio(col.h)}" tiene un valor no válido.`; continue; }
      if(col.cat === 'cont'){ if(arch !== ''){ const l = cont.get(o.ced) || {f, o, vals:[]}; l.vals.push({col, v:String(arch).trim()}); cont.set(o.ced, l); } continue; }
      const app = col.v(c), igual = normComp(app, col.tipo) === normComp(arch, col.tipo);
      if(igual || (col.canon && arch !== '' && normComp(col.canon(arch) || '') === normComp(app))) continue;   // "Postjurliquida" = "Post jurídico con liquidación aprobada"
      if(arch === ''){ const h = hLimpio(encabezadoBase(col)); vacios[h] = (vacios[h]||0) + 1; continue; }   // una celda vacía nunca borra un dato
      if(col.cat === 'info'){ add(f, o, col, txtVal(app, col.tipo), txtVal(arch, col.tipo), 'Informativo', 'El aplicativo lleva este dato: no se cambia desde el cargue.'); continue; }
      /* novedad: se traduce al valor del aplicativo */
      let v = arch;
      const malo = motivo => { add(f, o, col, txtVal(app), String(arch), 'Error', motivo); errG[col.cat] ||= `La columna "${hLimpio(col.h)}" tiene un valor no válido.`; };
      if(col.bool){ v = SI_NO(arch); if(v === null){ malo('Debe decir Si o No.'); continue; } }
      else if(col.k === 'notifCesion'){ v = normTxt(arch) === 'notificado' ? 'Notificado' : normTxt(arch).replace(/\s+/g,' ') === 'no notificado' ? 'No notificado' : null;
        if(!v){ malo('Debe decir Notificado o No Notificado.'); continue; } }
      else if(col.k === 'central'){ v = deCatalogo(arch, CENTRALES); if(!v){ malo('Central no válida: Datacredito, Transunion, Ambas o Ninguna.'); continue; } }
      grupos[col.cat][col.k] = v; filasG[col.cat].push({col, app, arch});
    }
    /* en orden: centrales (incluye el pagaré recibido), pagaré y proceso judicial. Un error en una columna frena todo su bloque. */
    const marcar = (g, r, extra=[]) => { filasG[g].forEach(x=>add(f, o, x.col, txtVal(x.app, x.col.tipo), txtVal(x.arch, x.col.tipo), r.err ? 'Error' : 'Se aplica', r.err || ''));
      if(!r.err) extra.forEach(([campo, a, z, tipo])=>det.push({fila:f.n, ob:o.id, ced:o.ced, nombre:tit(o.ced)?.nombre || '', bloque:BLOQUE_CAT[g], campo, app:txtVal(a, tipo), arch:txtVal(z, tipo), accion:'Se aplica', motivo:'Cambia como consecuencia de otra columna del archivo.'})); };
    const delArchivo = g => new Set(filasG[g].map(x=>x.col.k.startsWith('cd.') ? 'codeudor' : x.col.k));
    const txtPag = x => x && typeof x === 'object' ? `${x.nombre} (${x.ced})` : x;
    let tiene = !!c.cen.pagareRecibido;
    if(filasG.cent.length){ const r = errG.cent ? {err:errG.cent} : validarCent(o, grupos.cent), ya = delArchivo('cent');
      marcar('cent', r, r.err ? [] : r.cambios.filter(([k])=>!ya.has(k)).map(([k, nom])=>[nom, r.antes[k], r.d[k]]));
      if(!r.err && r.cambios.length){ plan.push({tipo:'cent', ob:o.id, d:r.d, n:r.cambios.length}); tiene = !!r.d.pagareRecibido; } }
    if(filasG.pag.length){ const r = errG.pag ? {err:errG.pag} : validarPag(o, grupos.pag, tiene), ya = delArchivo('pag');
      marcar('pag', r, r.err ? [] : r.cambios.filter(k=>!ya.has(k)).map(k=>[NOM_PAG[k], txtPag(r.raw[k]), txtPag(r.nuevo[k])])); if(!r.err && r.cambios.length) plan.push({tipo:'pag', ob:o.id, nuevo:r.nuevo, n:r.cambios.length}); }
    if(filasG.jud.length){ const r = errG.jud ? {err:errG.jud} : validarJud(o, grupos.jud), ya = delArchivo('jud');
      const tipoJ = k => k === 'fDemanda' || k === 'fUltAct' ? 'fecha' : '';
      marcar('jud', r, r.err ? [] : r.crear ? Object.keys(NOM_JUD).filter(k=>!ya.has(k) && r.crear[k]).map(k=>[NOM_JUD[k], '', r.crear[k], tipoJ(k)])
        : r.cambios.filter(x=>!ya.has(x[3])).map(([campo, a, z, k])=>[campo, a, z, tipoJ(k)]));
      if(!r.err && r.crear) plan.push({tipo:'judCrear', ob:o.id, d:r.crear, n:1 + Object.keys(NOM_JUD).filter(k=>r.crear[k]).length});
      else if(!r.err && r.cambios.length) plan.push({tipo:'judNov', ob:o.id, d:r.nov, act:r.act, cambios:r.cambios, n:r.cambios.length}); }
  }
  /* contacto: por titular (un titular con varias obligaciones viene en varias filas) */
  for(const [ced, {f, o, vals}] of cont){
    const t = tit(ced), nuevos = {email:[], direccion:[]}, telsN = [];
    for(const {col, v} of vals){
      if(col.campo === 'tel'){ const d = v.replace(/\D/g,'');
        if(!/^\d{7,10}$/.test(d)){ add(f, o, col, '', v, 'Error', 'Teléfono no válido: de 7 a 10 dígitos.'); continue; }
        if((t.tels||[]).some(x=>String(x).replace(/\D/g,'') === d) || telsN.some(x=>x.d === d)) continue;
        const baja = (t.telsBaja||[]).find(b=>b.v === d && !b.reactivado);
        if(baja){ add(f, o, col, 'Dado de baja', d, 'Informativo', 'El teléfono está dado de baja en el aplicativo: no se reactiva desde el cargue.'); continue; }
        telsN.push({d, tipo:col.tipoDato}); add(f, o, col, '(no está)', d, 'Se aplica', `Se agrega como ${col.tipoDato.toLowerCase()}.`); continue; }
      const campo = col.campo;
      if(campo === 'email' && !RX_CORREO.test(v)){ add(f, o, col, '', v, 'Error', 'Correo no válido.'); continue; }
      if(datosActivos(t, campo).some(x=>mismoDato(campo, x.v, v)) || nuevos[campo].some(x=>mismoDato(campo, x.v, v))) continue;
      if((t[HIST[campo]]||[]).some(h=>mismoDato(campo, h.v, v))){ add(f, o, col, 'Dado de baja', v, 'Informativo', `${campo === 'email' ? 'El correo' : 'La dirección'} está dado de baja en el aplicativo: no se reactiva desde el cargue.`); continue; }
      if(datosActivos(t, campo).length + nuevos[campo].length >= MAX_DATO[campo]){ add(f, o, col, '', v, 'Error', `El titular ya tiene ${MAX_DATO[campo]} ${campo === 'email' ? 'correos' : 'direcciones'} activos (el tope): da de baja uno en la ficha.`); continue; }
      nuevos[campo].push({v, tipo:col.tipoDato}); add(f, o, col, '(no está)', v, 'Se aplica', `Se agrega como ${campo === 'email' ? 'correo' : 'dirección'} adicional.`);
    }
    telsN.forEach(x=>plan.push({tipo:'tel', ced, d:x.d, tipoTel:x.tipo, n:1}));
    for(const campo of ['email','direccion']) nuevos[campo].forEach(x=>plan.push({tipo:'dato', ced, campo, v:x.v, tipoDato:x.tipo, n:1}));
  }
  const n = a => det.filter(x=>x.accion === a).length;
  return {leidas, encontradas, noEnc, det, noCub, vacios, plan, ignoradas, faltan, columnas:map.length,
    aplica:sum(plan, p=>p.n), info:n('Informativo'), errores:n('Error'), obsPlan:unico(plan.map(p=>p.ob || p.ced)).length};
}
const BLOQUE_CAT = {info:'Dato que lleva el aplicativo', cent:'Cesión y centrales', pag:'Pagaré y garantías', jud:'Proceso judicial', cont:'Contacto', clave:'Cruce'};

/* ---------------------------------------------------------------- APLICAR (se recalcula el reporte justo antes) */
function aplicarCargue(){
  if(!puedeBaseMaestra()) return toast('err','Sin permiso');
  const cg = R.cargue; if(!cg?.filas) return;
  const r = analizarCargue(cg.filas); if(r.err) return toast('err','No se pudo aplicar', r.err);
  const ts = ahora(), u = SES.id, origen = 'Cargue de novedades', reg = [];
  for(const p of r.plan){
    if(p.tipo === 'cent'){ const o = ob(p.ob), antes = centralesDe(o), base = o.centBase || {}, man = {...(o.centManual||{})};
      const cambios = CAMPOS_CENT.filter(([k])=>String(antes[k]??'') !== String(p.d[k]??''));
      for(const [k] of CAMPOS_CENT){ if(String(base[k]??'') === String(p.d[k]??'')) delete man[k]; else man[k] = p.d[k]; }
      o.centManual = man;
      cambios.forEach(([k, nom])=>{ (o.centHist ||= []).push({campo:nom, antes:antes[k], despues:p.d[k], ts, u, origen}); reg.push([o.id, nom, antes[k], p.d[k]]); });
      if(cambios.some(([k])=>k === 'pagareRecibido')) (o.pagHist ||= []).push({campo:'Pagaré recibido', antes:antes.pagareRecibido ? 'Sí' : 'No', despues:p.d.pagareRecibido ? 'Sí' : 'No', ts, u, origen}); }
    else if(p.tipo === 'pag'){ const o = ob(p.ob), raw = {...(o.pagBase||{}), ...(o.pagManual||{})}, base = o.pagBase || {}, man = {...(o.pagManual||{})};
      const norm = x => x === undefined || x === null || x === '' || x === false ? null : x, igual = (a, z) => JSON.stringify(norm(a)) === JSON.stringify(norm(z));
      const txt = x => x && typeof x === 'object' ? `${x.nombre} (${x.ced})` : x === true ? 'Sí' : x === false ? 'No' : (x || '—');
      for(const k of Object.keys(NOM_PAG)){ const nuevo = p.nuevo[k];
        if(!igual(raw[k], nuevo)){ (o.pagHist ||= []).push({campo:NOM_PAG[k], antes:txt(raw[k]), despues:txt(nuevo), ts, u, origen}); reg.push([o.id, NOM_PAG[k], txt(raw[k]), txt(nuevo)]); }
        if(igual(base[k], nuevo)) delete man[k]; else man[k] = nuevo; }
      o.pagManual = man; }
    else if(p.tipo === 'judCrear'){ const o = ob(p.ob); o.judManual = {...p.d, registradoPor:u, ts, origen};
      reg.push([o.id, 'Judicialización', 'No', 'Sí']); Object.keys(NOM_JUD).forEach(k=>{ if(p.d[k]) reg.push([o.id, NOM_JUD[k], '', p.d[k]]); }); }
    else if(p.tipo === 'judNov'){ const o = ob(p.ob);
      p.cambios.forEach(([campo, a, z, k])=>{ reg.push([o.id, campo, a, z]); if(k !== 'etapa' && k !== 'fUltAct') (o.judHist ||= []).push({campo, antes:a, despues:z, ts, u, origen}); });
      if(Object.keys(p.d).length) o.judNov = {...(o.judNov||{}), ...p.d};
      if(p.act) (o.judAct ||= []).push({etapa:p.act.etapa, fecha:p.act.fecha, nota:'Registrada por el cargue de novedades de la base.', ts, u}); }   // la etapa va como actuación (sale en el historial)
    /* teléfono: origen 'CG' = cargue de novedades (corto: con miles de teléfonos ahorra espacio) */
    else if(p.tipo === 'tel'){ const t = tit(p.ced); if(!(t.tels||[]).some(x=>String(x).replace(/\D/g,'') === p.d)){ (t.tels ||= []).push(p.d); (t.telInfo ||= {})[p.d] = {tipo:p.tipoTel, desde:ts, u, origen:'CG'}; reg.push([p.ced, 'Teléfono', '', p.d]); } }
    else if(p.tipo === 'dato'){ const t = tit(p.ced), res = agregarDato(t, p.campo, p.v, p.tipoDato, 'adicional', ts, u);
      if(res.res === 'agregado') reg.push([p.ced, p.campo === 'email' ? 'Correo' : 'Dirección', '', p.v]); }
  }
  const resumen = {id:'CG-' + String((S.cargues||[]).length + 1).padStart(4,'0'), ts, u, archivo:cg.archivo, leidas:r.leidas, encontradas:r.encontradas, noEnc:r.noEnc.length,
    aplicados:reg.length, obs:r.obsPlan, info:r.info, errores:r.errores, cambios:reg.slice(0, 100).map(([ref, campo, a, z])=>({ref, campo, antes:a === true ? 'Sí' : a === false ? 'No' : String(a ?? ''), despues:z === true ? 'Sí' : z === false ? 'No' : String(z ?? '')}))};
  (S.cargues ||= []).unshift(resumen); S.cargues.length = Math.min(S.cargues.length, 10);   // se guardan los 10 últimos (el detalle completo queda en el historial de cada obligación)
  auditar(u, 'Cargue de novedades', `${cg.archivo} · ${reg.length} cambios en ${r.obsPlan} registros · ${r.info} diferencias informativas · ${r.errores} errores`);
  indexar(); guardar();
  let guardado = false; try{ guardado = localStorage.getItem(CONFIG.LS_KEY)?.length === JSON.stringify(S, sinBloque1).length; }catch(e){}
  R.cargue = {aplicado:resumen}; R.cargueConf = false; render();
  if(!guardado) return toast('err','No se pudo guardar', `Se aplicaron ${num(reg.length)} cambios, pero el almacenamiento de este navegador está lleno: se pierden al recargar la página.`);
  toast('ok','Novedades aplicadas', `${num(reg.length)} cambios en ${num(r.obsPlan)} registros`);
}

/* ---------------------------------------------------------------- PANTALLA (pestaña "Base maestra" de Cartera) */
async function leerCargue(inp){
  const f = inp.files?.[0]; if(!f) return;
  if(!puedeBaseMaestra()) return toast('err','Sin permiso');
  if(f.size > 30*1024*1024) return toast('err','Archivo muy grande','Máximo 30 MB.');
  try{
    const buf = await f.arrayBuffer(); let filas;
    if(/\.(csv|txt)$/i.test(f.name)){ let txt; try{ txt = new TextDecoder('utf-8', {fatal:true}).decode(buf); }catch(e){ txt = new TextDecoder('windows-1252').decode(buf); } filas = leerCsv(txt); }
    else if(/\.xlsx$/i.test(f.name)) filas = await leerXlsx(buf);
    else return toast('err','Formato no admitido','Usa el Excel (.xlsx) o un CSV separado por punto y coma.');
    const r = analizarCargue(filas);
    if(r.err){ R.cargue = null; render(); return toast('err','No se pudo leer el archivo', r.err); }
    R.cargue = {archivo:f.name, filas, ...r}; R.cargueConf = false; delete TX.cargueDet; render();
  }catch(e){ toast('err','No se pudo leer el archivo', e?.message || String(e)); }
}
function descartarCargue(){ R.cargue = null; R.cargueConf = false; render(); }
function vistaBaseMaestra(){
  const cg = R.cargue, hist = S.cargues || [];
  const subir = `<input class="inp" type="file" accept=".xlsx,.csv" onchange="leerCargue(this)" aria-label="Archivo de novedades">`;
  return `<div class="grid2">
    ${card('Descargar la base maestra', 'Con la estructura del cliente', `<p class="mini" style="margin-bottom:12px">Las ${COLS_BASE.length} columnas de datos del cliente, en su orden y con sus encabezados, una fila por obligación (${num(S.obligaciones.length)}), con sus convenciones: "Si"/"No", "-" para vacío. Al final, la casa asignada a hoy (el cliente trae una columna por cada fecha de corte; el aplicativo aún no guarda esa foto).</p>
      <button class="btn" onclick="descargarBaseMaestra()">${svg('descargar')} Descargar base maestra</button>`)}
    ${card('Cargar novedades', 'Un archivo con la misma estructura', `<p class="mini" style="margin-bottom:12px">Puede traer solo las filas y columnas que cambian; se cruza por No. Operación. Antes de aplicar se muestra el reporte de diferencias. Se aplican contacto, cesión y centrales, pagaré y proceso judicial; saldos, pagos y estados solo se informan. Una celda vacía no borra nada.</p>
      ${subir}`)}
  </div>
  ${cg?.aplicado ? `<div class="alerta al-azul">${svg('check')}<div><b>Novedades aplicadas: ${num(cg.aplicado.aplicados)} cambios en ${num(cg.aplicado.obs)} registros</b><p>Archivo ${esc(cg.aplicado.archivo)}. Cada cambio queda en el historial de su obligación o titular, a tu nombre.</p></div></div>` : ''}
  ${cg && !cg.aplicado ? reporteCargue(cg) : ''}
  ${hist.length ? card('Cargues aplicados', 'Los 10 más recientes', tablaX('carguesHist', [
      {k:'id', t:'Cargue'}, {k:'ts', t:'Fecha', tipo:'fechahora', txt:f=>fechaHora(f.ts), val:f=>f.ts}, {k:'usuario', t:'Usuario'}, {k:'archivo', t:'Archivo'},
      {k:'leidas', t:'Filas leídas', num:1, tipo:'num'}, {k:'aplicados', t:'Cambios aplicados', num:1, tipo:'num'}, {k:'info', t:'Diferencias informativas', num:1, tipo:'num'}, {k:'errores', t:'Errores', num:1, tipo:'num'}, {k:'noEnc', t:'No encontradas', num:1, tipo:'num'}],
      hist.map(h=>({...h, usuario:usr(h.u).nombre}))), {flush:true}) : ''}`;
}
function reporteCargue(cg){
  const resumenCols = (obj, tit, sub) => { const e = Object.entries(obj).sort((a,b)=>b[1]-a[1]); if(!e.length) return '';
    return `<div class="od-g" style="margin-top:10px"><div class="ante">${tit}</div><p class="mini" style="margin-bottom:6px">${sub}</p>${e.map(([h, n])=>`<div class="od-f"><span>${esc(h)}</span><b>${num(n)} ${n === 1 ? 'fila' : 'filas'}</b></div>`).join('')}</div>`; };
  const conf = R.cargueConf;
  return `<div class="kpis k5">
      ${kpi(0,'Filas leídas', cuenta(cg.leidas,'num'), `${num(cg.columnas)} columnas reconocidas`, {ic:'cartera', c:'var(--azul)'})}
      ${kpi(1,'Obligaciones encontradas', cuenta(cg.encontradas,'num'), cg.noEnc.length ? `${num(cg.noEnc.length)} no están en el aplicativo` : 'todas cruzaron', {ic:'check', c:cg.noEnc.length ? 'var(--fucsia)' : 'var(--menta)'})}
      ${kpi(2,'Cambios que se aplican', cuenta(cg.aplica,'num'), `en ${num(cg.obsPlan)} registros`, {ic:'mas'})}
      ${kpi(3,'Diferencias informativas', cuenta(cg.info,'num'), 'no se aplican', {ic:'info', c:'var(--azul)'})}
      ${kpi(4,'Errores', cuenta(cg.errores,'num'), cg.errores ? 'no se aplican: revisar' : 'ninguno', {ic:'alerta', c:cg.errores ? 'var(--fucsia)' : 'var(--menta)'})}
    </div>
    ${card(`Reporte de diferencias · ${esc(cg.archivo)}`, 'Filtra por "Qué pasa" desde el encabezado; el Excel trae todo el detalle', `
      ${cg.ignoradas.length ? `<div class="alerta al-azul" style="margin-bottom:10px">${svg('info')}<div><b>Columnas que no son de la estructura (no se leen)</b><p>${cg.ignoradas.map(esc).join(' · ')}</p></div></div>` : ''}
      ${cg.det.length ? tablaX('cargueDet', [{k:'accion', t:'Qué pasa', html:f=>`<span class="bdg ${f.accion === 'Se aplica' ? 'bdg-menta' : f.accion === 'Error' ? 'bdg-fucsia' : 'bdg-azul'}">${esc(f.accion)}</span>`},
          {k:'fila', t:'Fila', num:1, tipo:'num'}, {k:'ob', t:'Obligación'}, {k:'nombre', t:'Titular'}, {k:'bloque', t:'Bloque'}, {k:'campo', t:'Columna'},
          {k:'app', t:'En el aplicativo'}, {k:'arch', t:'En el archivo'}, {k:'motivo', t:'Detalle'}], cg.det, {alto:480, archivo:'reporte_diferencias'})
        : `<p class="vacio">No hay diferencias entre el archivo y el aplicativo en las columnas que se comparan.</p>`}
      ${cg.noEnc.length ? `<div class="od-g" style="margin-top:10px"><div class="ante">No están en el aplicativo (${num(cg.noEnc.length)})</div><p class="mini">Una obligación nueva entra con la compra de un portafolio, no con el cargue de novedades.</p><p class="mini">${cg.noEnc.slice(0, 30).map(x=>`fila ${x.fila}: ${esc(x.op)}`).join(' · ')}${cg.noEnc.length > 30 ? ' …' : ''}</p></div>` : ''}
      ${resumenCols(cg.vacios, 'Celdas vacías en el archivo', 'El aplicativo tiene el dato y el archivo viene vacío: se conserva el dato del aplicativo.')}
      ${resumenCols(cg.noCub, 'Columnas que el aplicativo todavía no guarda', 'Vienen con datos en el archivo, pero el aplicativo aún no tiene dónde guardarlos.')}
      <div class="fila" style="margin-top:14px;gap:8px;flex-wrap:wrap">
        ${cg.plan.length ? (conf
          ? `<span class="mini"><b>¿Aplicar ${num(cg.aplica)} cambios en ${num(cg.obsPlan)} registros?</b> Lo informativo y los errores no se aplican.</span><button class="btn" onclick="aplicarCargue()">${svg('check')} Sí, aplicar</button><button class="btn btn-sec" onclick="R.cargueConf=false;render()">Cancelar</button>`
          : `<button class="btn" onclick="R.cargueConf=true;render()">${svg('check')} Aplicar ${num(cg.aplica)} cambios</button>`) : '<span class="mini">No hay cambios para aplicar.</span>'}
        <button class="btn btn-sec" onclick="descartarCargue()">${svg('x')} Descartar</button>
      </div>`, {flush:false})}`;
}
