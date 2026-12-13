/* ============================================================================
   04 · APLICACIÓN — sesión, portada animada, menús por perfil, enrutador y layout
   Cada perfil ve solo lo suyo; para cambiar de perfil se cierra sesión.
   ============================================================================ */
let SES = null;                                        // usuario en sesión
const R = {vista:null, sel:null, tab:null, prev:null}; // estado de navegación

const MENUS = {
  direccion: [
    {g:'Inicio', items:[['tablero','Tablero de dirección','tablero']]},
    {g:'Cobranza', items:[['gestion','Gestión de cobro','telefono'],['comite','Comité de excepciones','comite','excPend'],['acuerdos','Acuerdos de pago','acuerdo'],['productividad','Productividad de asesores','productividad'],['informes','Informes de un clic','descargar']]},
    {g:'Cartera', items:[['cartera','Portafolios y auditoría','cartera'],['reparto','Reparto a casas','reparto']]},
    {g:'Recaudo', items:[['conciliacion','Conciliación de pagos','conciliar','sinId'],['pazysalvos','Paz y salvos','pazysalvo']]},
    {g:'Configuración', items:[['politicas','Política de descuentos','politica'],['campanas','Campañas SMS','sms'],['usuarios','Usuarios y casas','usuarios'],['auditoria','Auditoría','auditoria']]},
  ],
  coordinador: [
    {g:'Mi casa', items:[['tablero','Tablero de la casa','tablero'],['gestion','Gestión de cobro','telefono','cola']]},
    {g:'Seguimiento', items:[['comite','Excepciones por aprobar','comite','excPend'],['acuerdos','Acuerdos de pago','acuerdo'],['productividad','Productividad','productividad'],['informes','Informes de un clic','descargar'],['reparto','Asignación de asesores','reparto'],['campanas','Campañas SMS','sms'],['usuarios','Asesores de la casa','usuarios']]},
  ],
  asesor: [
    {g:'Mi trabajo', items:[['gestion','Gestión de cobro','telefono','cola'],['acuerdos','Mis acuerdos','acuerdo'],['sinaplicar','Pagos sin aplicar','recaudo','sinApl'],['productividad','Mi dashboard','productividad']]},
  ],
  recaudo: [
    {g:'Recaudo', items:[['conciliacion','Conciliación de pagos','conciliar','sinId'],['pazysalvos','Paz y salvos','pazysalvo']]},
    {g:'Consulta', items:[['gestion','Consultar titular','buscar'],['acuerdos','Acuerdos de pago','acuerdo'],['cartera','Auditoría de saldos','cartera']]},
  ],
  admin: [
    {g:'Plataforma', items:[['usuarios','Usuarios y casas','usuarios'],['politicas','Política de descuentos','politica'],['auditoria','Auditoría','auditoria']]},
    {g:'Consulta', items:[['tablero','Tablero de dirección','tablero'],['gestion','Consultar titular','buscar']]},
  ],
};
const inicioDe = rol => ({direccion:'tablero', coordinador:'tablero', asesor:'gestion', recaudo:'conciliacion', admin:'usuarios'})[rol];
const puedeVer = v => v==='cliente' || v==='gestion' || (MENUS[SES.rol]||[]).some(g=>g.items.some(i=>i[0]===v));

/* contadores del menú */
function contador(clave){
  if(clave==='excPend') return excepcionesPara(SES).length;
  if(clave==='sinId') return S.movimientos.filter(m=>m.estado==='SIN_IDENTIFICAR' || m.estado==='PENDIENTE').length;
  if(clave==='sinApl') return plataSinDueno().filter(m=>!reclamoPendiente(m.id)).length;   // lo que el asesor todavía puede pedir
  if(clave==='cola') return (colaConsola()||[]).filter(x=>x.prio>=70 && !gestionadoHoy(x.o.ced)).length;
  return 0;
}
function excepcionesPara(u){
  /* la dirección también decide las de nivel coordinador de casas sin coordinador (equipo interno) */
  return S.excepciones.filter(e=>e.estado==='EN_ESTUDIO' && (u.rol==='direccion' || u.rol==='admin' ? (e.nivel==='direccion' || (e.nivel==='coordinador' && !tieneCoordinador(e.casa))) : u.rol==='coordinador' ? e.nivel==='coordinador' && e.casa===u.casa : false));
}
/** Qué obligaciones ve el usuario (alcance por perfil). */
function alcance(u=SES){
  if(u.rol==='asesor') return o=>S.asig[o.id]?.asesor===u.id;
  if(u.rol==='coordinador') return o=>S.asig[o.id]?.casa===u.casa;
  return ()=>true;
}

/* ================================================================ PORTADA */
const PERFILES_DEMO = [['direccion','DIR1234','direccion'],['coordinador','COO1234','coordinador'],['asesor','ASE1234','asesor'],['recaudo','REC1234','recaudo'],['admin','ADM1234','admin']];
function vPortada(){
  const totCartera = sum(S.obligaciones.filter(o=>o.estado!=='DEVUELTA'), o=>o.saldo);
  $('#raiz').innerHTML = `
  <div class="portada oscuro">
    <div class="p-fondo"><canvas id="pCanvas"></canvas></div>
    <div class="p-izq">
      <div class="p-marca">${isotipo(48, true)}<div><div class="ante" style="color:var(--txt)">Plataforma de cobranza</div>${logoTexto(15)}</div></div>
      <div class="p-hero">
        <div class="ante" style="margin-bottom:16px;color:var(--menta)">${esc(CONFIG.producto)}</div>
        <h1>Del primer contacto<br>al <em>paz y salvo</em>,<br>en un solo lugar.</h1>
        <p>Cartera auditada desde la compra, reparto a casas y asesores, negociación con atribuciones, comité de excepciones, recaudo identificado y saldos en línea. Con tableros que muestran cómo va a cerrar el mes.</p>
        <div class="p-ciclo">${['<b>Capturar</b> la gestión','<b>Ordenar</b> la cartera','<b>Mostrar</b> el recaudo','<b>Actuar</b> antes del cierre'].map((t,i)=>`<span style="--i:${i}">${t}</span>`).join('')}</div>
      </div>
      <div>
        <div class="p-cifras">
          <div class="p-cifra" style="--i:0"><b>${cuenta(S.obligaciones.length,'num','data-retraso="1300"')}</b><span>obligaciones en la demo</span></div>
          <div class="p-cifra" style="--i:1"><b>${cuenta(S.casas.length,'num','data-retraso="1450"')}</b><span>casas de cobranza</span></div>
          <div class="p-cifra" style="--i:2"><b style="font-size:17px">${cuenta(totCartera,'money','data-retraso="1600"')}</b><span>en saldo de capital</span></div>
        </div>
        <div class="p-pie" style="margin-top:22px">Prototipo con datos 100 % ficticios · ${esc(CONFIG.empresa)} es una empresa de demostración</div>
      </div>
    </div>
    <div class="p-der">
      <form class="ingreso" onsubmit="event.preventDefault();ingresar()">
        <div class="ante" style="color:var(--menta)">Ingreso</div>
        <h2>Bienvenido</h2>
        <div class="mini">Elige un perfil de demostración o escribe tu usuario.</div>
        <div class="perfiles">${PERFILES_DEMO.map(([u,c,r],i)=>`<button type="button" class="perfil" style="--i:${i}" data-u="${u}" onclick="elegirPerfil('${jsq(u)}','${jsq(c)}')">${svg(ROLES[r].ic)}<span>${ROLES[r].corto}</span></button>`).join('')}</div>
        <div class="campo" style="margin-bottom:12px"><label>Usuario</label><input class="inp" id="lgU" autocomplete="username" placeholder="usuario"></div>
        <div class="campo" style="margin-bottom:18px"><label>Clave</label><input class="inp" id="lgC" type="password" autocomplete="current-password" placeholder="••••••"></div>
        <button class="btn btn-bloque" id="lgBtn">${svg('flecha')} Ingresar</button>
        <div class="mini" style="margin-top:14px;text-align:center">Fecha de la demo: ${fecha(HOY)} · <button type="button" class="azul" style="font-size:12px" onclick="reiniciarDatos()">reiniciar datos</button></div>
      </form>
    </div>
  </div>`;
  animarCifras();
  iniciarFondo();
}
function elegirPerfil(u, c){
  $('#lgU').value = u; $('#lgC').value = c;
  $$('.perfil').forEach(p=>p.classList.toggle('on', p.dataset.u===u));
  const r = S.usuarios.find(x=>x.usuario===u); $('#lgBtn').innerHTML = `${svg('flecha')} Entrar como ${esc(ROLES[r.rol].corto.toLowerCase())}`;
}
function ingresar(){
  const u = $('#lgU').value.trim().toLowerCase(), c = $('#lgC').value.trim();
  const x = S.usuarios.find(z=>z.usuario===u && z.clave===c);
  if(!x) return toast('err','Usuario o clave incorrectos','Prueba con uno de los perfiles de demostración.');
  if(!activo(x)) return toast('err','Usuario desactivado','Pide a tu coordinador o a la dirección que lo active.');
  SES = x; try{ sessionStorage.setItem('gc_ses', x.id); }catch(e){}
  detenerFondo(); auditar(x.id, 'Ingreso', 'Inicio de sesión'); guardar();
  R.vista = inicioDe(x.rol); R.sel = null; R.tab = null; render();
  toast('ok', `Hola, ${x.nombre.split(' ')[0]}`, ROLES[x.rol].nombre);
}
function salir(){
  if(GC_API){ clearTimeout(SRV.timer); const fin = () => fetch(GC_API + '/salir', {method:'POST', credentials:'same-origin'}).finally(() => { location.href = '/ingreso'; });
    return SRV.sucio || SRV.enVuelo ? srvEnviar().then(fin, fin) : fin(); }
  SES = null; R.reemplazo = null; R.neg = null; try{ sessionStorage.removeItem('gc_ses'); }catch(e){} vPortada(); }

/* fondo animado de la portada: red de datos que fluye (puntos y enlaces en los tres acentos) */
let FONDO = null;
function iniciarFondo(){
  const cv = $('#pCanvas'); if(!cv) return; const ctx = cv.getContext('2d');
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cols = ['0,229,160','91,140,255','255,61,154'];
  let W, H, pts;
  const ajustar = () => { const d = devicePixelRatio||1; W = cv.clientWidth; H = cv.clientHeight; cv.width = W*d; cv.height = H*d; ctx.setTransform(d,0,0,d,0,0);
    pts = Array.from({length: Math.round(W*H/16000)}, (_,i)=>({x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-.5)*.35, vy:(Math.random()-.5)*.35, c:cols[i%3], r:Math.random()*1.6+.6})); };
  ajustar(); addEventListener('resize', ajustar);
  const paso = () => {
    ctx.clearRect(0,0,W,H);
    for(const p of pts){ p.x += p.vx; p.y += p.vy; if(p.x<0||p.x>W) p.vx*=-1; if(p.y<0||p.y>H) p.vy*=-1; }
    for(let i=0;i<pts.length;i++) for(let j=i+1;j<pts.length;j++){
      const a = pts[i], b = pts[j], d = Math.hypot(a.x-b.x, a.y-b.y);
      if(d < 120){ ctx.strokeStyle = `rgba(${a.c},${(1-d/120)*.16})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke(); } }
    for(const p of pts){ ctx.fillStyle = `rgba(${p.c},.7)`; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); }
    if(!reducir) FONDO = requestAnimationFrame(paso);
  };
  paso();
}
function detenerFondo(){ if(FONDO) cancelAnimationFrame(FONDO); FONDO = null; }

/* ================================================================ LAYOUT Y ENRUTADOR */
const VISTAS = {};                                  // se llenan en los módulos 05–07
function ir(v, sel=null, tab=null){
  if(!puedeVer(v)) return toast('warn','Sin acceso','Esta pantalla no hace parte de tu perfil.');
  R.prev = {vista:R.vista, sel:R.sel, tab:R.tab}; R.vista = v; R.sel = sel; R.tab = tab;
  $('.app')?.classList.remove('menu-on'); render(); scrollTo({top:0, behavior:'instant'});
}
function volver(){ if(R.prev){ const p = R.prev; R.prev = null; R.vista = p.vista; R.sel = p.sel; R.tab = p.tab; render(); } else ir(inicioDe(SES.rol)); }
function verTitular(ced){ if(typeof bloqueoPorAlertas==='function' && bloqueoPorAlertas(ced)) return; G = {}; ir('gestion', ced); }

/* a01 (Mario 2026-12-12): el menú lateral se oculta (queda una franja de íconos redondos que se despliega al pasar el
   mouse) y vuelve con el botón ☰. Por defecto oculto, para que la pantalla de trabajo tenga más espacio; se recuerda. */
/* Revisión de Mario 13/12 (2): el menú SIEMPRE queda angosto (solo íconos) y se abre al pasar el mouse; el botón lo abre
   un momento (no queda fijo). Antes, si alguien lo dejaba en "completo", quedaba fijo para siempre. */
const menuAngosto = () => true;
function cambiarMenu(){ R.railAbierto = !R.railAbierto; $('.app')?.classList.toggle('rail-abierto', R.railAbierto); }
document.addEventListener('click', e=>{ const a = $('.app.rail-abierto'); if(a && !e.target.closest('.lateral') && !e.target.closest('.btn-rail')){ a.classList.remove('rail-abierto'); R.railAbierto = false; } });
let HEAD = {t:'', s:'', acc:''};
const head = (t, s='', acc='', pila='') => { HEAD = {t, s, acc, pila}; };   // pila: va encima de la fecha (asesor asignado, Mario 13/12)
/* color por módulo (pedido de la directora, 2026-10-21) */
const MODULO_DE = {tablero:'inicio', gestion:'cobranza', comite:'cobranza', acuerdos:'cobranza', productividad:'cobranza', informes:'cobranza',
  cartera:'cartera', reparto:'cartera', conciliacion:'recaudo', pazysalvos:'recaudo', sinaplicar:'recaudo', politicas:'config', campanas:'config', usuarios:'config', auditoria:'config'};
const modDe = id => MODULO_DE[id] || 'inicio';
function render(){
  if(!SES) return vPortada();
  txCerrar();
  const v = VISTAS[R.vista] || VISTAS[inicioDe(SES.rol)];
  HEAD = {t:'', s:'', acc:''};
  const cuerpo = v();                               // la vista llama head() y devuelve su HTML
  const c = casa(SES.casa);
  $('#raiz').innerHTML = `<div class="app${menuAngosto() ? ' rail' : ''}${R.railAbierto ? ' rail-abierto' : ''}" style="--mod:var(--mod-${modDe(R.vista)})">
    <aside class="lateral oscuro">
      <div class="lat-marca"><div class="fila" style="gap:10px;flex-wrap:nowrap">${isotipo(34, true)}<div><div class="prod">${esc(CONFIG.producto)}</div><div class="by">by ${logoTexto(11)}</div></div></div></div>
      <div class="lat-empresa"><span class="ante" style="font-size:9.5px">Empresa</span><b>${esc(CONFIG.empresa)}</b>${SES.rol==='coordinador'||SES.rol==='asesor'?`<span class="mini">${esc(c.nombre)}</span>`:''}</div>
      <nav class="lat-nav">${(MENUS[SES.rol]||[]).map(g=>`<div class="lat-grupo" style="--mod:var(--mod-${modDe(g.items[0][0])})"><div class="ante"><i></i>${g.g}</div>${g.items.map(([id,t,ic,cnt])=>{ const n = cnt ? contador(cnt) : 0;
        return `<button class="lat-it ${R.vista===id?'on':''}" style="--mod:var(--mod-${modDe(id)})" onclick="ir('${jsq(id)}')" title="${t}"><span class="lat-ic">${svg(ic)}</span><span>${t}</span>${n?`<span class="cnt ${cnt==='cola'?'az':''}">${n}</span>`:''}</button>`; }).join('')}</div>`).join('')}</nav>
      <div class="lat-pie"><div class="avatar">${iniciales(SES.nombre)}</div><div style="min-width:0;flex:1"><b style="font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(SES.nombre)}</b><span class="mini">${esc(ROLES[SES.rol].nombre)}</span></div>
        <button class="btn-ic" title="Cerrar sesión" onclick="salir()">${svg('salir')}</button></div>
    </aside>
    <main class="principal">
      <header class="superior">
        <button class="btn-ic btn-menu" onclick="$('.app').classList.toggle('menu-on')" aria-label="Menú">${svg('menu')}</button>
        <button class="btn-ic btn-rail" onclick="cambiarMenu()" title="Mostrar el menú" aria-label="Mostrar u ocultar el menú">${svg('menu')}</button>
        <div style="min-width:0"><h1>${HEAD.t}</h1>${HEAD.s?`<div class="sub">${HEAD.s}</div>`:''}</div>
        <div class="sup-acc">${HEAD.acc}<div class="sup-pila">${HEAD.pila||''}<span class="chip-fecha">${svg('calendario',13)} ${fechaCorta(HOY)} ${HOY.getFullYear()}</span></div>
          <button class="btn-ic" title="Reiniciar datos de demostración" onclick="confirmarReinicio()">${svg('reiniciar')}</button></div>
      </header>
      <section class="contenido" id="cont">${cuerpo}</section>
    </main>
  </div>`;
  document.addEventListener('click', cerrarMenuFuera, {once:true});
  /* conciliación: al cambiar de pestaña o de paso la página vuelve arriba (pedido de Mario 2026-10-22: las tarjetas quedaban debajo del título fijo) */
  const llave = R.vista === 'conciliacion' ? R.tab + '|' + (R.conc?.paso || 1) : null;
  if(llave && R._llaveConc && llave !== R._llaveConc) scrollTo({top:0, behavior:'instant'});
  R._llaveConc = llave;
  requestAnimationFrame(()=>{ animarCifras($('#cont')); R._post?.(); R._post = null; });
}
/* el visor de Artifacts no muestra confirm(): la confirmación vive en la página */
function confirmarReinicio(){
  modal(`<div class="modal-h"><div><h3>Reiniciar la demostración</h3><p>Se borran los cambios hechos en este navegador y vuelven los datos de ejemplo.</p></div><button class="btn-ic" onclick="cerrarModal()">${svg('x')}</button></div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cancelar</button><button class="btn btn-fu" onclick="cerrarModal();reiniciarDatos()">${svg('reiniciar')} Reiniciar datos</button></div>`);
}
function cerrarMenuFuera(e){ const app = $('.app'); if(app?.classList.contains('menu-on') && e.target === app) app.classList.remove('menu-on'); }

/* ================================================================ ARRANQUE */
function arrancar(){
  if(GC_API) return arrancarServidor();
  cargarEstado(); indexar(); completarPromesasDemo(); completarGestionesDemo(); completarNotasDemo(); completarDocUsuariosDemo(); completarAcuerdosDemo(); completarBloque1Demo(); completarBloque2Demo(); completarBloque3Demo(); completarBloque4Demo(); completarBloque5Demo(); completarAplicacionAutoDemo(); completarPistasDemo(); revisarVigencias(); emitirPysVencidos();
  let id = null; try{ id = sessionStorage.getItem('gc_ses'); }catch(e){}
  const directo = (location.hash||'').replace('#','');
  const porHash = PERFILES_DEMO.find(p=>p[0]===directo);
  if(porHash){ SES = S.usuarios.find(u=>u.usuario===porHash[0] && activo(u)) || null; }
  else if(id) SES = S.usuarios.find(u=>u.id===id && activo(u)) || null;
  if(SES){ R.vista = inicioDe(SES.rol); render(); } else vPortada();
}
/* Modo servidor (ver SRV en 02-datos.js): sin portada de perfiles; el usuario llega con sesión de la Plataforma. */
async function arrancarServidor(){
  const aviso = (t, d, conSalir) => { $('#raiz').innerHTML = `<div class="portada oscuro" style="display:grid;grid-template-columns:1fr;place-items:center;text-align:center"><div>${isotipo(56, true)}<h2 style="margin:18px 0 6px">${esc(t)}</h2><p class="mini">${esc(d)}</p>${conSalir ? `<button class="btn" style="margin-top:18px" onclick="salir()">Cerrar sesión</button>` : ''}</div></div>`; };
  aviso('Cargando la cartera…', 'Conectando con la base de datos.');
  let sembrar;
  try{ sembrar = await srvCargar(); }
  catch(e){ if(e.message !== 'sin sesión') aviso('No se pudo cargar', 'Revise su conexión y vuelva a abrir la página. (' + e.message + ')'); return; }
  indexar(); completarPromesasDemo(); completarGestionesDemo(); completarNotasDemo(); completarDocUsuariosDemo(); completarAcuerdosDemo(); completarBloque1Demo(); completarBloque2Demo(); completarBloque3Demo(); completarBloque4Demo(); completarBloque5Demo(); completarAplicacionAutoDemo(); completarPistasDemo();
  if(sembrar){ revisarVigencias(); emitirPysVencidos(); S.sembrado = true; }   // después, vigencias y paz y salvos son tareas del servidor
  indexar();
  SES = S.usuarios.find(u => u.id === SRV.yo.referencia && activo(u)) || null;
  // Usuario de la Plataforma sin referencia (p. ej. los del equipo DATAMARK360): entra como el primer usuario activo de su
  // mismo perfil. Mario 2026-12-08: en la prueba nada debe bloquear el ingreso.
  if(!SES && !SRV.yo.referencia){
    const rol = {supervisor:'coordinador', operativo:'recaudo'}[SRV.yo.perfil] || SRV.yo.perfil;
    SES = S.usuarios.find(u => u.rol === rol && activo(u)) || null;
  }
  if(SES) auditar(SES.id, 'Ingreso', 'Inicio de sesión (Plataforma)');
  if(SES){ aviso('Cargando la cartera…', 'Trayendo sus clientes de la base.'); await realCargarCartera(); }   // cartera real (cb_*), si la Plataforma la tiene
  SRV.listo = true;
  if(sembrar || SES){ SRV.sucio = true; srvEnviar(); }   // un solo PUT: siembra e ingreso juntos
  if(!SES) return aviso('Usuario sin perfil en Cobranzas', `Su usuario (${SRV.yo.usuario}) no está ligado a un perfil del aplicativo. Pida al administrador que lo configure.`, true);
  R.vista = inicioDe(SES.rol); render();
  toast('ok', `Hola, ${SES.nombre.split(' ')[0]}`, ROLES[SES.rol].nombre);
}
