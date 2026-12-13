/* ============================================================================
   01 · BASE — utilidades, formatos, íconos, avisos, modal, Excel, tablas y gráficas
   Nada de reglas de negocio aquí: solo herramientas reutilizables.
   ============================================================================ */
'use strict';
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum = (a, f=x=>x) => a.reduce((s,x)=>s+(+f(x)||0), 0);
const agrupar = (a, f) => a.reduce((m,x)=>{ const k = f(x); (m[k] ||= []).push(x); return m; }, {});
const unico = a => [...new Set(a)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DIA = 86400000;

/* ---------------------------------------------------------------- formatos
   Regla de Mario: cifras de dinero SIEMPRE completas ($ 30.200.000), nunca abreviadas. */
const NF = new Intl.NumberFormat('es-CO', {maximumFractionDigits:0});
const money = v => (v < 0 ? '-' : '') + '$ ' + NF.format(Math.abs(Math.round(v || 0)));
const num = v => NF.format(Math.round(v || 0));
const pct = (v, d=1) => (isFinite(v) ? v : 0).toLocaleString('es-CO', {minimumFractionDigits:d, maximumFractionDigits:d}) + ' %';
const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESES_L = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const aFecha = t => new Date(typeof t === 'string' ? t + (t.length===10 ? 'T12:00:00' : '') : t);
const iso = t => { const d = aFecha(t); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const fecha = t => { const d = aFecha(t); return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`; };
const fechaCorta = t => { const d = aFecha(t); return `${d.getDate()} ${MESES[d.getMonth()]}`; };
const fechaHora = t => { const d = aFecha(t); let h = d.getHours(); const ap = h>=12?'p.m.':'a.m.'; h = h%12||12;
  return `${fecha(t)} ${String(h).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')} ${ap}`; };
const mesNombre = p => { const [a,m] = p.split('-'); return `${MESES_L[+m-1]} ${a}`; };
const mesCorto = p => { const [a,m] = p.split('-'); return `${MESES[+m-1]} ${a.slice(2)}`; };
const periodo = t => iso(t).slice(0,7);
const iniciales = n => String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('').toUpperCase();
const soloNum = s => Number(String(s ?? '').replace(/[^\d-]/g,'')) || 0;
/* campos de pesos: se ven como "$ 2.000.000" mientras se escribe (Mario 2026-12-12, a16/a18). Corre después del
   oninput del campo, que ya leyó el número con soloNum. */
document.addEventListener('input', e=>{ const el = e.target;
  if(!el?.matches?.('input.pesos, input.num[placeholder="$ 0"]')) return;
  const d = el.value.replace(/\D/g,'').replace(/^0+(?=\d)/,''), nv = d ? money(+d) : '';
  if(el.value !== nv){ el.value = nv; try{ el.setSelectionRange(nv.length, nv.length); }catch(_){} } });

/* ---------------------------------------------------------------- azar determinista */
function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function semilla(txt){ let h = 1779033703 ^ txt.length; for(let i=0;i<txt.length;i++){ h = Math.imul(h ^ txt.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }

/* ---------------------------------------------------------------- íconos (trazo, 24 px) */
const IC = {
  tablero:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  cartera:'<path d="M3 7h18v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M3 12h18"/>',
  reparto:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5 6.5 17M12 11.5l5.5 5.5"/>',
  bandeja:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  buscar:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  acuerdo:'<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  excepcion:'<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>',
  comite:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  recaudo:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  conciliar:'<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
  pazysalvo:'<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="m9 14 2 2 4-4"/>',
  politica:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  sms:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  usuarios:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M19 8v6M22 11h-6"/>',
  auditoria:'<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
  productividad:'<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/>',
  telefono:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  correo:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  descargar:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  subir:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  alerta:'<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
  flecha:'<path d="M5 12h14M12 5l7 7-7 7"/>',
  atras:'<path d="M19 12H5M12 19l-7-7 7-7"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  salir:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  reiniciar:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  ampliar:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  reloj:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  calendario:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  casa:'<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>',
  persona:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1"/>',
  escudo:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  candado:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  rayo:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  diana:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  banco:'<path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>',
  documento:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  ojo:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  mas:'<path d="M12 5v14M5 12h14"/>',
  filtro:'<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
  engranaje:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  balanza:'<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z"/>',
  estrella:'<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  auricular:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="6" rx="2"/><rect x="17" y="13" width="4" height="6" rx="2"/><path d="M19 19c0 1.5-1.8 2.5-4 2.5h-2"/>',
};
const svg = (n, s=18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||IC.info}</svg>`;

/* logo DATAMARK360 (isotipo) — el degradado de marca solo vive aquí */
let _gid = 0;
function isotipo(alto=40, vivo=false){
  const g = 'dmg' + (++_gid);
  return `<svg class="${vivo?'logo-vivo':''}" viewBox="0 -22 100 150" height="${alto}" aria-label="DATAMARK360"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00E5A0"/><stop offset="0.5" stop-color="#5B8CFF"/><stop offset="1" stop-color="#FF3D9A"/></linearGradient></defs>
  ${alto>=30 ? `<g class="cu cu1"><polygon points="-5,6 5,6 0,-6" fill="#E8EBF0" transform="translate(11.82,1.82) rotate(-45)"/></g><g class="cu cu2"><polygon points="-5,6 5,6 0,-6" fill="#E8EBF0" transform="translate(50,-14)"/></g><g class="cu cu3"><polygon points="-5,6 5,6 0,-6" fill="#E8EBF0" transform="translate(88.18,1.82) rotate(45)"/></g>` : ''}
  <path class="vidrio" d="M43.76,8.61 L56.24,8.61 L67.78,13.39 L76.61,22.22 L81.39,33.76 L81.39,46.24 L75,59 L63,73 L63,84 L37,84 L37,73 L25,59 L18.61,46.24 L18.61,33.76 L23.39,22.22 L32.22,13.39 Z" fill="none" stroke="url(#${g})" stroke-width="10" stroke-linejoin="miter"/>
  <rect class="b1" x="33.5" y="42" width="9" height="16" fill="#00E5A0"/><rect class="b2" x="45.5" y="32" width="9" height="26" fill="#5B8CFF"/><rect class="b3" x="57.5" y="24" width="9" height="34" fill="#FF3D9A"/>
  <rect x="36" y="88" width="28" height="7.5" fill="#00E5A0"/><rect x="38" y="99.5" width="24" height="7.5" fill="#5B8CFF"/><rect x="40" y="111" width="20" height="7.5" fill="#FF3D9A"/><rect x="43" y="118.5" width="14" height="7" fill="#FF3D9A"/></svg>`;
}
/* logotipo horizontal en texto (la palabra se dibuja con la fuente de marca) */
const logoTexto = (tam=14) => `<span style="font-family:var(--f-tit);font-weight:700;font-size:${tam}px;letter-spacing:.02em;color:var(--txt)">DATAMARK<span style="color:var(--menta)">360</span></span>`;

/* ---------------------------------------------------------------- avisos */
function toast(tipo, titulo, txt=''){
  const c = {ok:'var(--menta)', err:'var(--fucsia)', warn:'var(--azul)', info:'var(--azul)'}[tipo] || 'var(--azul)';
  const ic = {ok:'check', err:'alerta', warn:'info', info:'info'}[tipo] || 'info';
  const el = document.createElement('div'); el.className = 'toast'; el.style.setProperty('--c', c);
  el.innerHTML = `${svg(ic)}<div><b>${esc(titulo)}</b>${txt?`<span>${esc(txt)}</span>`:''}</div>`;
  $('#toasts').appendChild(el);
  setTimeout(()=>{ el.classList.add('sale'); setTimeout(()=>el.remove(), 380); }, 3600);
}

/* ---------------------------------------------------------------- modal */
function modal(html, clase=''){
  const v = $('#modal'); v.innerHTML = `<div class="modal ${clase}" role="dialog" aria-modal="true">${html}</div>`;
  v.classList.add('on'); v.setAttribute('aria-hidden','false');
  setTimeout(()=>$('.modal input:not([type=hidden]), .modal select, .modal textarea', v)?.focus(), 60);
  animarCifras(v);
}
function cerrarModal(){ GRAF._abierta = null; if(typeof R === 'object'){ R.reemplazo = null; R._crear = null; R._correo = null; }   // un cambio de acuerdo abandonado no queda pegado
  const v = $('#modal'); v.classList.remove('on'); v.setAttribute('aria-hidden','true'); v.innerHTML = ''; }
document.addEventListener('mousedown', e=>{ if(e.target.id==='modal') cerrarModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#modal').classList.contains('on') && !$('#txPop.on')) cerrarModal(); });

/* efecto de onda en botones */
document.addEventListener('pointerdown', e=>{
  const b = e.target.closest('.btn'); if(!b || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), o = document.createElement('span');
  o.className = 'onda'; o.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
  b.appendChild(o); setTimeout(()=>o.remove(), 650);
});

/* ---------------------------------------------------------------- cifras que cuentan
   Cualquier elemento con data-cuenta="123" data-fmt="money|num|pct" anima de 0 al valor. */
function animarCifras(raiz=document){
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('[data-cuenta]', raiz).forEach(el=>{
    if(el._contado) return; el._contado = true;
    const fin = +el.dataset.cuenta, fmt = el.dataset.fmt || 'num', dec = +(el.dataset.dec || 1);
    const pinta = v => el.textContent = fmt==='money' ? money(v) : fmt==='pct' ? pct(v, dec) : num(v);
    if(reducir || !isFinite(fin)){ pinta(fin); return; }
    const dur = 1100 + Math.min(700, Math.log10(Math.abs(fin)+1)*60), t0 = performance.now() + (+el.dataset.retraso || 0);
    const paso = t => { const p = clamp((t - t0)/dur, 0, 1), e = 1 - Math.pow(1-p, 4);
      pinta(fin * e); if(p < 1) requestAnimationFrame(paso); else pinta(fin); };
    pinta(0); requestAnimationFrame(paso);
  });
}
const cuenta = (v, fmt='money', extra='') => `<span data-cuenta="${v}" data-fmt="${fmt}" ${extra}>${fmt==='money'?money(v):fmt==='pct'?pct(v):num(v)}</span>`;

/* ---------------------------------------------------------------- AYUDA DE CONCEPTOS (pedido de Mario 2026-10-22)
   Al pasar el mouse (o tocar) sobre un estado sale una nota corta que lo explica, para que cualquiera entienda el
   concepto. La nota se pinta afuera de la tabla (posición fija) para que no la recorte el desplazamiento. */
const GLOSARIO = {
  'Aplicado':'Se encontró en el extracto del banco, se confirmó que es de este cliente y ya se descontó del saldo y de la cuota del acuerdo: se aplica solo.',
  'acuerdo:Al día':'Acuerdo de pago vigente sin cuotas vencidas sin pagar.',
  'acuerdo:Con cuota vencida':'Acuerdo vigente con al menos una cuota cuya fecha ya pasó y no se pagó completa. Si se acumulan las cuotas que dice su documento, el acuerdo se rompe.',
  'acuerdo:Pagado completo':'El cliente pagó todo lo acordado: el acuerdo se cumplió.',
  'acuerdo:Incumplido':'El acuerdo se rompió porque el cliente dejó de pagar las cuotas que dice su documento, o porque se cambió por otro sin haber pagado ninguna cuota completa.',
  'acuerdo:Renegociado':'El cliente ya había pagado al menos una cuota completa y pidió otras condiciones: este acuerdo se cambió por uno nuevo sobre el saldo de ese momento. Sus pagos ya bajaron la deuda. No cuenta como incumplido ni como acuerdo aparte: solo cuenta el vigente.',
  'acuerdo:No tiene':'La obligación no tiene acuerdo de pago (plan formal con documento: pago total, cuotas o abono).',
  'promesa:Paga hoy':'El cliente prometió pagar hoy.',
  'promesa:Por pagar':'La fecha prometida no ha llegado o está dentro de los dos días hábiles de gracia: todavía está a tiempo.',
  'promesa:Pagó':'Entró un pago por el valor prometido entre el día de la promesa y dos días hábiles después de la fecha prometida.',
  'promesa:Pagó una parte':'Entró un pago en el plazo de la promesa, pero por menos de lo prometido.',
  'promesa:No pagó':'Pasó la fecha prometida (más dos días hábiles de gracia) y no entró ningún pago.',
  'promesa:Cumplida':'Entró un pago por el valor prometido entre el día de la promesa y dos días hábiles después de la fecha prometida.',
  'promesa:Cumplida en parte':'Entró un pago en el plazo de la promesa, pero por menos de lo prometido.',
  'promesa:Incumplida':'Pasó la fecha prometida (más dos días hábiles de gracia) y no entró ningún pago.',
  'promesa:Pendiente':'La fecha prometida no ha llegado o está dentro de los dos días hábiles de gracia: aún está a tiempo.',
  'promesa:Pendiente de confirmación':'En el plazo de la promesa el único pago está por confirmar o no llegó: no cuenta como cumplida ni en el recaudo hasta que se confirme en el extracto.',
  'Por confirmar':'El pago se reportó (el asesor cargó el comprobante o el cliente pagó por la pasarela), pero todavía no se ve en el extracto del banco. No cuenta en el recaudo ni baja el saldo.',
  'No llegó':'Se revisó y la plata nunca apareció en el banco: hay que revisarlo con el cliente o con la pasarela. No cuenta en el recaudo.',
  'promesa:No tiene':'El cliente no ha dado una promesa de pago (compromiso de palabra con fecha y valor).',
};
/** Envuelve un texto con su nota de ayuda, si el concepto está en el glosario. */
const ayuda = (html, clave) => GLOSARIO[clave] ? `<span class="ayuda" tabindex="0" data-ayuda="${esc(GLOSARIO[clave])}">${html}</span>` : html;   // data-ayuda: data-tip es de los globos de las gráficas
(()=>{
  let tip = null;
  const mostrar = el => { if(!tip){ tip = document.createElement('div'); tip.id = 'tipAyuda'; tip.setAttribute('role','tooltip'); document.body.appendChild(tip); }
    tip.textContent = el.dataset.ayuda; tip.classList.add('on');
    const r = el.getBoundingClientRect(), w = Math.min(280, innerWidth - 16); tip.style.maxWidth = w + 'px';
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(r.left + r.width/2 - tw/2, innerWidth - tw - 8)) + 'px';
    tip.style.top = (r.top - th - 8 >= 8 ? r.top - th - 8 : r.bottom + 8) + 'px'; };
  const ocultar = () => tip?.classList.remove('on');
  document.addEventListener('mouseover', e=>{ const el = e.target.closest?.('[data-ayuda]'); if(el) mostrar(el); });
  document.addEventListener('mouseout', e=>{ if(e.target.closest?.('[data-ayuda]')) ocultar(); });
  document.addEventListener('focusin', e=>{ const el = e.target.closest?.('[data-ayuda]'); if(el) mostrar(el); });
  document.addEventListener('focusout', ocultar);
  addEventListener('scroll', ocultar, true);
})();

/* ---------------------------------------------------------------- descargas */
const XL_TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
async function descargar(nombre, contenido, tipo){
  const datos = typeof contenido === 'string' ? '﻿' + contenido : contenido;
  if(window.claude && typeof window.claude.use === 'function'){
    let dl = null; try{ dl = await window.claude.use('downloads'); }catch(e){}
    if(!dl) return toast('warn','Descarga no disponible','Esta vista no permite guardar archivos.');
    try{ await dl.save({filename:nombre, data:datos}); toast('ok','Archivo generado', nombre); }
    catch(e){ if(e?.code!=='declined') toast('err','No fue posible descargar','Intenta de nuevo.'); }
    return;
  }
  const blob = new Blob([datos], {type: typeof datos==='string' ? (tipo||'text/plain')+';charset=utf-8' : (tipo||XL_TIPO)});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 400);
  toast('ok','Archivo generado', nombre);
}

/* ---------------------------------------------------------------- Excel real (.xlsx) sin librerías
   Encabezado con el color base de DATAMARK360, congelado, con autofiltro; pesos y fechas como valores. */
const CRC_T = (()=>{ const t = new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for(let i=0;i<b.length;i++) c = CRC_T[(c^b[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
function zipSimple(archivos){
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for(const a of archivos){
    const nom = enc.encode(a.nombre), dat = enc.encode(a.texto), crc = crc32(dat);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(12,0x21,true);
    h.setUint32(14,crc,true); h.setUint32(18,dat.length,true); h.setUint32(22,dat.length,true); h.setUint16(26,nom.length,true);
    partes.push(new Uint8Array(h.buffer), nom, dat);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(14,0x21,true);
    c.setUint32(16,crc,true); c.setUint32(20,dat.length,true); c.setUint32(24,dat.length,true); c.setUint16(28,nom.length,true); c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer), nom); off += 30 + nom.length + dat.length;
  }
  const tam = sum(central, x=>x.length), fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0,0x06054b50,true); fin.setUint16(8,archivos.length,true); fin.setUint16(10,archivos.length,true); fin.setUint32(12,tam,true); fin.setUint32(16,off,true);
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)], out = new Uint8Array(sum(todo, x=>x.length));
  let p = 0; for(const x of todo){ out.set(x,p); p += x.length; } return out;
}
const xmlEsc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'');
const colLetra = i => { let s=''; i++; while(i){ const m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26); } return s; };
const XL_EST = {txt:0, num:2, money:3, fecha:4, fechahora:5, pct:6, dec:7, ent:8};
const serialExcel = t => { const d = aFecha(t); return (Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes()) - Date.UTC(1899,11,30)) / DIA; };
/** hojas: [{nombre, cols:[{t,tipo}], filas:[[v]]}] · tipo: txt num dec money pct fecha fechahora */
function archivosExcel(hojas){
  hojas = hojas.map((h,k)=>({...h, nombre:String(h.nombre||'Hoja '+(k+1)).replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)}));
  const ancho = (h,i) => { const c = h.cols[i]; if(c.tipo==='fecha') return 12; if(c.tipo==='fechahora') return 18; if(c.tipo==='money') return 18;
    return Math.max(9, Math.min(48, Math.max(c.t.length, ...h.filas.slice(0,400).map(f=>String(f[i]??'').length)) + 2)); };
  const celda = (v, ref, tipo) => {
    if(v===null || v===undefined || v==='' || (typeof v==='number' && !isFinite(v))) return '';
    if((tipo==='fecha'||tipo==='fechahora') && (typeof v==='number' || /^\d{4}-\d{2}-\d{2}/.test(v))) return `<c r="${ref}" s="${XL_EST[tipo]}"><v>${serialExcel(v)}</v></c>`;
    if(typeof v==='number') return `<c r="${ref}" s="${tipo==='num'||!XL_EST[tipo] ? (Number.isInteger(v)?2:7) : XL_EST[tipo]}"><v>${v}</v></c>`;
    /* un texto de solo dígitos (celular, cédula, número de obligación) va como número, sin separador de miles
       (pedido de Mario 2026-10-22, igual que las fechas). Con cero a la izquierda o más de 15 dígitos sigue como texto. */
    if(typeof v==='string' && /^[1-9]\d{0,14}$/.test(v)) return `<c r="${ref}" s="${XL_EST.ent}"><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`; };
  const hojaXML = (h,k) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"${k===0?' tabSelected="1"':''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${h.cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${ancho(h,i)}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${h.cols.map((c,i)=>`<c r="${colLetra(i)}1" t="inlineStr" s="1"><is><t xml:space="preserve">${xmlEsc(c.t)}</t></is></c>`).join('')}</row>${h.filas.map((f,j)=>`<row r="${j+2}">${h.cols.map((c,i)=>celda(f[i], colLetra(i)+(j+2), c.tipo)).join('')}</row>`).join('')}${(h.pie||[]).map((f,j)=>{ const r = h.filas.length + 3 + j;   // una fila en blanco y después el pie
    return `<row r="${r}">${f.map((v,i)=>celda(v, colLetra(i)+r, i===0 || f.length===1 ? 'txt' : h.cols[i]?.tipo)).join('')}</row>`; }).join('')}</sheetData><autoFilter ref="A1:${colLetra(h.cols.length-1)}${h.filas.length+1}"/></worksheet>`;
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return [
    {nombre:'[Content_Types].xml', texto:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/>${hojas.map((h,k)=>`<Override PartName="/xl/worksheets/sheet${k+1}.xml" ContentType="${ct}.worksheet+xml"/>`).join('')}</Types>`},
    {nombre:'_rels/.rels', texto:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {nombre:'xl/workbook.xml', texto:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hojas.map((h,k)=>`<sheet name="${xmlEsc(h.nombre)}" sheetId="${k+1}" r:id="rId${k+1}"/>`).join('')}</sheets><definedNames>${hojas.map((h,k)=>`<definedName name="_xlnm._FilterDatabase" localSheetId="${k}" hidden="1">'${xmlEsc(h.nombre.replace(/'/g,"''"))}'!$A$1:$${colLetra(h.cols.length-1)}$${h.filas.length+1}</definedName>`).join('')}</definedNames></workbook>`},
    {nombre:'xl/_rels/workbook.xml.rels', texto:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h,k)=>`<Relationship Id="rId${k+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k+1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {nombre:'xl/styles.xml', texto:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="5"><numFmt numFmtId="164" formatCode="&quot;$&quot;\\ #,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy\\ hh:mm"/><numFmt numFmtId="167" formatCode="0.0\\ &quot;%&quot;"/><numFmt numFmtId="168" formatCode="#,##0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFF0559E"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B0E15"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="168" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`},
    ...hojas.map((h,k)=>({nombre:`xl/worksheets/sheet${k+1}.xml`, texto:hojaXML(h,k)}))
  ];
}
function libroExcel(hojas){ return zipSimple(archivosExcel(hojas)); }
/** El mismo libro, comprimido (deflate): para archivos grandes como la base maestra (2026-10-21). Si el navegador no
    comprime, sale sin comprimir, igual que libroExcel. */
async function libroExcelComprimido(hojas){
  const archivos = archivosExcel(hojas);
  if(typeof CompressionStream === 'undefined') return zipSimple(archivos);
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for(const a of archivos){
    const nom = enc.encode(a.nombre), dat = enc.encode(a.texto), crc = crc32(dat);
    const comp = new Uint8Array(await new Response(new Blob([dat]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,8,true); h.setUint16(12,0x21,true);
    h.setUint32(14,crc,true); h.setUint32(18,comp.length,true); h.setUint32(22,dat.length,true); h.setUint16(26,nom.length,true);
    partes.push(new Uint8Array(h.buffer), nom, comp);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,8,true); c.setUint16(14,0x21,true);
    c.setUint32(16,crc,true); c.setUint32(20,comp.length,true); c.setUint32(24,dat.length,true); c.setUint16(28,nom.length,true); c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer), nom); off += 30 + nom.length + comp.length;
  }
  const tam = sum(central, x=>x.length), fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0,0x06054b50,true); fin.setUint16(8,archivos.length,true); fin.setUint16(10,archivos.length,true); fin.setUint32(12,tam,true); fin.setUint32(16,off,true);
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)], out = new Uint8Array(sum(todo, x=>x.length));
  let p = 0; for(const x of todo){ out.set(x,p); p += x.length; } return out;
}

/* ---------------------------------------------------------------- TABLA TIPO EXCEL
   tablaX(id, cols, filas, opts) · col: {k, t, num?, tipo? (money|num|pct|fecha|fechahora|txt), html?(f), txt?(f), val?(f), soloXl? (solo en el Excel)}
   Ordenar y filtrar desde cada encabezado, pantalla completa y descarga .xlsx de lo filtrado.
   El estado vive en TX[id] y sobrevive a los repintados. Regla: TODA tabla de datos es así. */
const TX = {};
const txTxt = (c,f) => c.txt ? c.txt(f) : c.tipo==='money' ? money(f[c.k]) : c.tipo==='pct' ? pct(f[c.k]) : c.tipo==='fecha' ? (f[c.k] ? fecha(f[c.k]) : '') : c.tipo==='num' ? num(f[c.k]) : String(f[c.k] ?? '');
/* un texto de solo dígitos (cédula, número) ordena como número: "De menor a mayor", no "De la A a la Z" (Mario 2026-12-12, a05) */
const txVal = (c,f) => { const v = c.val ? c.val(f) : (c.tipo==='fecha' ? (f[c.k] ? aFecha(f[c.k]).getTime() : 0) : f[c.k]);
  return typeof v==='string' && /^\d{1,15}$/.test(v) ? Number(v) : v; };
/* Cédula en toda tabla de titulares (corrección 2026-10-18, pedido de Mario): los asesores la necesitan para buscar
   al titular en los aplicativos de la entidad. Si las filas traen cédula y la tabla no tiene esa columna, se agrega
   después del nombre; si el nombre ya la muestra debajo, la columna solo sale en el Excel (sin repetirla en pantalla). */
const tipoDocTxt = ced => { const t = ced ? tit(ced) : null; if(!t) return ''; const n = DOC_NOMBRE[t.tipoDoc || 'CC'] || ''; return n ? n[0].toUpperCase() + n.slice(1) : ''; };
function conCedula(cols, filas){
  const m = filas.find(f=>f && f.ced); if(!m) return cols;
  if(cols.some(c=>c.k==='ced')){   // la tabla ya trae la cédula: se le agrega el tipo de documento al lado
    if(cols.some(c=>c.k==='tipoDoc')) return cols;
    const j = cols.findIndex(c=>c.k==='ced'), out = [...cols];
    out.splice(j+1, 0, {k:'tipoDoc', t:'Tipo de documento', txt:f=>tipoDocTxt(f.ced), soloXl:1}); return out; }
  const i = cols.findIndex(c=>c.k==='nombre' || c.k==='titular');
  const unSoloTitular = filas.every(f=>!f?.ced || f.ced===m.ced);   // dentro de la ficha: ya está arriba
  const yaSeVe = unSoloTitular || (i >= 0 && typeof cols[i].html === 'function' && String(cols[i].html(m)).includes(m.ced));
  /* el tipo de documento va en su propia columna, nunca dentro del número (decisión de Mario 2026-10-22) */
  const out = [...cols]; out.splice(i >= 0 ? i+1 : Math.min(1, out.length), 0, {k:'ced', t:'Cédula', ...(yaSeVe ? {soloXl:1} : {})},
    {k:'tipoDoc', t:'Tipo de documento', txt:f=>tipoDocTxt(f.ced), soloXl:1});   // por ahora solo en el Excel
  return out;
}
function tablaX(id, cols, filas, opts={}){
  cols = conCedula(cols, filas);
  const st = TX[id] ||= {orden:null, filtros:{}};
  if(st.vista !== R.vista){ st.full = false; st.vista = R.vista; }
  Object.assign(st, {cols, filas, opts});
  return `<div class="tx${st.full?' tx-full':''}${opts.compacta?' tx-compacta':''}" id="tx-${id}">${txCuerpo(id)}</div>`;
}
function txVisibles(id){
  const st = TX[id];
  let fs = st.filas.filter(f=>Object.entries(st.filtros).every(([k,set])=>{ const c = st.cols.find(x=>x.k===k); return !c || set.has(txTxt(c,f)); }));
  if(st.orden){ const c = st.cols.find(x=>x.k===st.orden.k), d = st.orden.dir;
    if(c) fs = [...fs].sort((a,b)=>{ const x = txVal(c,a), y = txVal(c,b);
      return (typeof x==='number' && typeof y==='number' ? x-y : String(x??'').localeCompare(String(y??''),'es',{numeric:true})) * d; }); }
  return fs;
}
function txCuerpo(id){
  const st = TX[id], vis = st.cols.filter(c=>!c.soloXl), fs = txVisibles(id), nf = Object.keys(st.filtros).length, max = st.opts.max || 400;
  const flecha = k => st.orden?.k===k ? (st.orden.dir>0?' ▲':' ▼') : '';
  const totales = st.opts.totales ? `<tfoot><tr>${vis.map((c,i)=>`<td class="${c.num?'num':''}">${i===0 ? 'TOTAL' : st.opts.totales.includes(c.k) ? txTotal(st, c, fs) : ''}</td>`).join('')}</tr></tfoot>` : '';
  const barraFuera = st.opts.barraExt && !st.full;   // la barra va en el encabezado de la tarjeta (#txb-id), Mario 13/12
  if(barraFuera) requestAnimationFrame(()=>{ const b = $('#txb-'+id); if(b) b.innerHTML = txBarra(id); });
  return `${st.full ? `<div class="tx-full-h"><b>${esc(st.opts.titulo||'Tabla')}</b><span class="mini">Filtra y ordena desde cada encabezado · Esc para cerrar</span></div>` : ''}
  ${barraFuera ? '' : txBarra(id, fs)}
  <div class="tx-wrap" style="${st.opts.alto && !st.full ? 'max-height:'+st.opts.alto+'px' : ''}"><table class="t"><thead><tr>${vis.map(c=>`<th class="${c.num?'num':''}">${c.t?`<button class="tx-th ${st.filtros[c.k]||st.orden?.k===c.k?'on':''}" onclick="txAbrir(event,'${jsq(id)}','${jsq(c.k)}')">${esc(c.t)}${flecha(c.k)}<i>▾</i></button>`:''}</th>`).join('')}</tr></thead>
  <tbody>${fs.slice(0,max).map((f,i)=>`<tr class="anim ${st.opts.click?'click':''} ${st.opts.claseFila ? st.opts.claseFila(f) : ''}" style="--i:${i}" ${st.opts.click?`onclick="${st.opts.click(f)}"`:''}>${vis.map(c=>`<td class="${c.num?'num':''}">${c.html ? c.html(f) : esc(txTxt(c,f))}</td>`).join('')}</tr>`).join('')
    || `<tr><td colspan="${vis.length}" class="vacio">Ninguna fila cumple los filtros</td></tr>`}</tbody>${totales}</table></div>`;
}
/* ---------------------------------------------------------------- filtro en cápsula (Mario 2026-12-13, b25/b27)
   Botón redondeado que abre una lista con buscador, casillas, cantidad y barra de proporción, "Todos", Cancelar y
   Aplicar (el estilo que mostró en Telemercadeo; diseño propio). opciones = [{v, t, n}]; sel = lista de valores
   elegidos (vacía = todos). alAplicar = nombre de una función global que recibe la lista. unico = elige uno y aplica. */
const FP = {};
function filtroPill(id, etiqueta, opciones, sel, alAplicar, o={}){
  FP[id] = {opciones, sel:new Set(sel||[]), alAplicar, unico:!!o.unico, todos:o.todos ?? 'Todos', pista:o.pista};
  const el = (sel||[]).map(v=>opciones.find(x=>x.v===v)?.t).filter(Boolean);
  const txt = !el.length ? (o.unico ? etiqueta : `${FP[id].todos}`) : el.length===1 ? el[0] : el.length===2 ? el.join(' y ') : `${el.length} elegidos`;
  return `<button type="button" class="fpill ${el.length && !o.unico ? 'on' : ''}" style="--c:var(--${o.c||'marca'})" onclick="fpAbrir(event,'${jsq(id)}')"><span class="fp-ic">${svg(o.ic||'filtro',14)}</span><span class="fp-t">${o.unico || o.sinRotulo ? '' : `<small>${esc(etiqueta)}</small>`}<b>${esc(txt)}</b></span><em>${opciones.length} ${opciones.length===1?'opción':'opciones'}</em><i>▾</i></button>`;
}
function fpAbrir(ev, id){
  ev.stopPropagation(); const f = FP[id]; f.borrador = new Set(f.sel);
  let pop = $('#fpPop'); if(!pop){ pop = document.createElement('div'); pop.id = 'fpPop'; document.body.appendChild(pop); }
  const tot = Math.max(1, sum(f.opciones, x=>x.n||0));
  pop.innerHTML = `<input class="inp" placeholder="Buscar…" oninput="fpBuscar(this.value)">
    <div class="mini" style="margin:6px 2px">${f.pista || (f.unico ? 'Elige una opción' : 'Ninguno marcado = todos')}</div>
    <div class="fp-lista">${f.opciones.map(x=>`<label class="fp-op" data-v="${esc(normTxt(x.t))}"><input type="${f.unico?'radio':'checkbox'}" name="fp-${id}" value="${esc(x.v)}" ${f.borrador.has(x.v)?'checked':''} onchange="fpMarcar('${jsq(id)}','${jsq(x.v)}',this.checked)">
      <span class="fp-op-t">${esc(x.t)}${x.n!=null ? `<i style="width:${Math.max(4, x.n/tot*100)}%"></i>` : ''}</span>${x.n!=null ? `<em>${pct(x.n/tot*100,0)}<small>${num(x.n)}</small></em>` : ''}</label>`).join('') || '<div class="mini">Sin opciones</div>'}</div>
    ${f.unico ? '' : `<div class="fp-pie"><button class="btn-link" onclick="fpTodos('${jsq(id)}')">${esc(f.todos)}</button><span style="flex:1"></span><button class="btn btn-sec btn-xs" onclick="fpCerrar()">Cancelar</button><button class="btn btn-xs" onclick="fpAplicar('${jsq(id)}')">Aplicar</button></div>`}`;
  const r = ev.currentTarget.getBoundingClientRect(); pop.classList.add('on'); const alto = pop.offsetHeight || 360;
  pop.style.top = ((r.bottom + 6 + alto > innerHeight && r.top - 6 - alto > 0) ? r.top + window.scrollY - 6 - alto : r.bottom + window.scrollY + 6) + 'px';   /* si no cabe abajo, se abre hacia arriba */
  pop.style.left = Math.max(8, Math.min(r.left + window.scrollX, window.scrollX + innerWidth - 330)) + 'px'; pop.classList.add('on');
  setTimeout(()=>document.addEventListener('click', fpFuera), 0);
}
function fpFuera(e){ if(!e.target.closest('#fpPop')) fpCerrar(); }
function fpCerrar(){ $('#fpPop')?.classList.remove('on'); document.removeEventListener('click', fpFuera); }
function fpBuscar(q){ const k = normTxt(q); $$('#fpPop .fp-op').forEach(l=>l.style.display = l.dataset.v.includes(k) ? '' : 'none'); }
function fpMarcar(id, v, on){ const f = FP[id]; if(f.unico){ f.borrador = new Set([v]); return fpAplicar(id); } if(on) f.borrador.add(v); else f.borrador.delete(v); }
function fpTodos(id){ FP[id].borrador = new Set(); $$('#fpPop input').forEach(i=>i.checked = false); }
function fpAplicar(id){ const f = FP[id]; f.sel = new Set(f.borrador); fpCerrar(); window[f.alAplicar]?.([...f.sel]); }

function txBarra(id, fs){
  const st = TX[id]; fs ||= txVisibles(id); const nf = Object.keys(st.filtros).length, max = st.opts.max || 400;
  return `<div class="tx-barra"><span class="mini">${fs.length===st.filas.length ? `${num(st.filas.length)} ${st.filas.length===1?'fila':'filas'}` : `${num(fs.length)} de ${num(st.filas.length)} filas`}${nf?` · ${nf} filtro${nf>1?'s':''}`:''}${fs.length>max?` · se muestran las primeras ${num(max)} (el Excel trae todas)`:''}</span>
    <div class="fila" style="gap:6px">${nf||st.orden?`<button class="btn btn-sec btn-xs" onclick="txLimpiar('${jsq(id)}')">${svg('x')} Quitar filtros</button>`:''}
    <button class="btn btn-sec btn-xs" onclick="txDescargar('${jsq(id)}')">${svg('descargar')} Excel</button>
    ${st.opts.sinFull ? '' : `<button class="btn ${st.full?'':'btn-sec '}btn-xs" onclick="txAmpliar('${jsq(id)}')">${st.full ? svg('x')+' Cerrar' : svg('ampliar')+' Pantalla completa'}</button>`}</div></div>`;
}
function txTotal(st, c, fs){ const v = st.opts.totFn?.[c.k] ? st.opts.totFn[c.k](fs) : sum(fs, f=>f[c.k]);
  return c.tipo==='money' ? money(v) : c.tipo==='pct' ? pct(v) : num(v); }
function txPintar(id){ const el = $('#tx-'+id); if(el){ el.classList.toggle('tx-full', !!TX[id].full); el.innerHTML = txCuerpo(id); } }
function txLimpiar(id){ TX[id].filtros = {}; TX[id].orden = null; txPintar(id); }
function txAmpliar(id){ const st = TX[id]; if(!st.opts.titulo) st.opts.titulo = $('#tx-'+id)?.closest('.card')?.querySelector('.card-h h2')?.textContent?.trim() || 'Tabla'; st.full = !st.full; txCerrar(); txPintar(id); }
function txAbrir(ev, id, k){
  ev.stopPropagation();
  const st = TX[id], c = st.cols.find(x=>x.k===k), conteo = {}, primero = {};
  st.filas.forEach(f=>{ const t = txTxt(c,f); conteo[t] = (conteo[t]||0)+1; if(!(t in primero)) primero[t] = f; });
  const valores = Object.keys(conteo).sort((a,b)=>{ const x = txVal(c,primero[a]), y = txVal(c,primero[b]); return typeof x==='number'&&typeof y==='number' ? x-y : a.localeCompare(b,'es',{numeric:true}); });
  const sel = st.filtros[k], esNum = st.filas.some(f=>typeof txVal(c,f)==='number');
  let pop = $('#txPop'); if(!pop){ pop = document.createElement('div'); pop.id = 'txPop'; document.body.appendChild(pop); }
  const esFecha = c.tipo==='fecha' || c.tipo==='fechahora'; pop.dataset.modo = esFecha ? 'fecha' : '';
  pop.innerHTML = `<button class="tx-op" onclick="txOrdenar('${jsq(id)}','${jsq(k)}',1)">${svg('productividad',14)} ${esNum?'De menor a mayor':'De A a Z'}</button>
    <button class="tx-op" onclick="txOrdenar('${jsq(id)}','${jsq(k)}',-1)">${svg('productividad',14)} ${esNum?'De mayor a menor':'De Z a A'}</button><div class="tx-sep"></div>
    <input class="inp" style="padding:6px 9px;font-size:12.5px" placeholder="Buscar" oninput="txBuscar(this.value)">
    <label class="tx-chk"><input type="checkbox" ${!sel?'checked':''} onchange="txTodos(this.checked)"> <b>Seleccionar todo</b></label>
    ${esFecha ? arbolFechas(st, c, sel) : `<div class="tx-lista">${valores.slice(0,800).map(v=>`<label class="tx-chk" data-v="${esc(v.toLowerCase())}"><input type="checkbox" value="${esc(v)}" ${!sel||sel.has(v)?'checked':''}> <span>${esc(v||'(vacío)')}</span><em>${conteo[v]}</em></label>`).join('')}</div>`}
    <div class="tx-pie"><button class="btn btn-sec btn-xs" onclick="txCerrar()">Cancelar</button><button class="btn btn-xs" onclick="txAplicar('${jsq(id)}','${jsq(k)}')">Aceptar</button></div>`;
  pop.classList.add('on'); if(esFecha) txPadres();
  const r = ev.currentTarget.getBoundingClientRect(), w = Math.min(280, innerWidth-16);
  pop.style.width = w+'px'; pop.style.left = Math.max(8, Math.min(r.left, innerWidth-w-8))+'px';
  pop.style.top = Math.max(8, Math.min(r.bottom+6, innerHeight-pop.offsetHeight-8))+'px';
}
/* Filtro de fechas como en Excel (pedido de Mario 2026-10-22): árbol año → mes → día con casillas. Cada día guarda los
   textos de la columna que le corresponden (en una columna con hora, varios por día), y el filtro sigue siendo el mismo
   conjunto de textos que usa la tabla: no cambia nada más. */
const MESES_LARGOS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function arbolFechas(st, c, sel){
  const dias = {}, vacios = new Set();
  st.filas.forEach(f=>{ const raw = f[c.k], t = txTxt(c, f);
    if(raw === '' || raw === null || raw === undefined || raw === 0){ vacios.add(t); return; }
    const d = aFecha(raw); if(isNaN(d)){ vacios.add(t); return; }
    const k = iso(d); (dias[k] ||= {txts:new Set(), n:0}).txts.add(t); dias[k].n++; });
  TX._arbol = {dias, vacios:[...vacios]};
  const marcado = txts => !sel || [...txts].every(x=>sel.has(x));
  const porAnio = {};
  Object.keys(dias).sort().forEach(k=>{ const [y, m] = k.split('-'), ma = porAnio[y] ||= new Map(); if(!ma.has(m)) ma.set(m, []); ma.get(m).push(k); });   // Map: conserva el orden enero → diciembre
  const n = arr => sum(arr, k=>dias[k].n);
  const html = Object.entries(porAnio).map(([y, meses])=>`<div class="tx-nodo"><label class="tx-chk tx-padre"><button type="button" class="tx-exp" onclick="txExpandir(event,this)" aria-label="Abrir">+</button><input type="checkbox" data-nivel="anio" onchange="txArbol(this)"> <b>${y}</b><em>${n([...meses.values()].flat())}</em></label>
      <div class="tx-hijos" hidden>${[...meses.entries()].map(([m, ds])=>`<div class="tx-nodo"><label class="tx-chk tx-padre"><button type="button" class="tx-exp" onclick="txExpandir(event,this)" aria-label="Abrir">+</button><input type="checkbox" data-nivel="mes" onchange="txArbol(this)"> <span>${MESES_LARGOS[+m-1]}</span><em>${n(ds)}</em></label>
        <div class="tx-hijos" hidden>${ds.map(k=>`<label class="tx-chk tx-dia" data-v="${fecha(k)}"><input type="checkbox" value="${k}" data-nivel="dia" ${marcado(dias[k].txts)?'checked':''} onchange="txArbol(this)"> <span>${+k.slice(8)} · ${fecha(k)}</span><em>${dias[k].n}</em></label>`).join('')}</div></div>`).join('')}</div></div>`).join('');
  return `<div class="tx-lista tx-arbol">${html}${vacios.size ? `<label class="tx-chk" data-v="vacío"><input type="checkbox" value="__vacio__" data-nivel="dia" ${marcado(vacios)?'checked':''}> <span>(vacío)</span></label>` : ''}</div>`;
}
/* marcar un año o un mes marca todo lo de adentro; los padres quedan marcados, sin marcar o a medias */
function txArbol(inp){
  const nodo = inp.closest('.tx-nodo');
  if(inp.dataset.nivel !== 'dia' && nodo) $$('.tx-hijos input', nodo).forEach(x=>{ x.checked = inp.checked; x.indeterminate = false; });
  txPadres();
}
function txPadres(){
  [...$$('#txPop .tx-arbol .tx-nodo')].reverse().forEach(nodo=>{ const p = $('input', nodo), hs = $$(':scope > .tx-hijos > .tx-nodo > label > input, :scope > .tx-hijos > label > input', nodo);
    if(!hs.length) return; const on = hs.filter(h=>h.checked).length, medio = hs.some(h=>h.indeterminate);
    p.checked = on === hs.length && !medio; p.indeterminate = !p.checked && (on > 0 || medio); });
}
function txExpandir(ev, b){ ev.preventDefault(); ev.stopPropagation(); const h = b.closest('.tx-nodo').querySelector(':scope > .tx-hijos'); h.hidden = !h.hidden; b.textContent = h.hidden ? '+' : '−'; }
function txCerrar(){ $('#txPop')?.classList.remove('on'); }
function txBuscar(q){ q = q.toLowerCase().trim();
  if($('#txPop')?.dataset.modo === 'fecha'){ $$('#txPop .tx-dia, #txPop .tx-arbol > label').forEach(l=>{ const ok = !q || (l.dataset.v||'').includes(q); l.style.display = ok ? '' : 'none'; if(ok && q){ l.closest('.tx-hijos')?.parentElement?.closest('.tx-hijos')?.removeAttribute('hidden'); l.closest('.tx-hijos')?.removeAttribute('hidden'); const i = $('input', l); i.checked = true; i.indeterminate = false; } }); txPadres(); return; }
  $$('#txPop .tx-lista .tx-chk').forEach(l=>{ const ok = !q||l.dataset.v.includes(q); l.style.display = ok ? '' : 'none'; if(q && ok) $('input',l).checked = true; }); }
function txTodos(on){ const fe = $('#txPop')?.dataset.modo === 'fecha';
  $$('#txPop .tx-lista .tx-chk').forEach(l=>{ const i = $('input',l); if(l.style.display!=='none' && (!fe || i.dataset.nivel==='dia')){ i.checked = on; i.indeterminate = false; } });
  if(fe) txPadres(); }
function txAplicar(id, k){
  /* como en Excel: si hay una búsqueda escrita, Aceptar deja solo lo que se ve marcado (lo oculto queda fuera) */
  const q = ($('#txPop input.inp')?.value || '').trim(), visible = i => !q || i.closest('label').style.display !== 'none';
  const items = $('#txPop')?.dataset.modo === 'fecha' ? '#txPop .tx-dia, #txPop .tx-arbol > label' : '#txPop .tx-lista .tx-chk';
  if(q && !$$(items).some(l=>l.style.display !== 'none')) return txCerrar();   // búsqueda sin resultados: no cambia el filtro
  if($('#txPop')?.dataset.modo === 'fecha'){ const ds = $$('#txPop .tx-lista input[data-nivel="dia"]'), on = ds.filter(i=>i.checked && visible(i)), A = TX._arbol || {dias:{}, vacios:[]};
    if(on.length === ds.length) delete TX[id].filtros[k];
    else TX[id].filtros[k] = new Set(on.flatMap(i=>i.value==='__vacio__' ? A.vacios : [...(A.dias[i.value]?.txts||[])]));
    txCerrar(); txPintar(id); return; }
  const ins = $$('#txPop .tx-lista input'), m = ins.filter(i=>i.checked && visible(i)).map(i=>i.value);
  if(m.length===ins.length) delete TX[id].filtros[k]; else TX[id].filtros[k] = new Set(m); txCerrar(); txPintar(id); }
function txOrdenar(id, k, dir){ TX[id].orden = {k,dir}; txCerrar(); txPintar(id); }
function txDescargar(id){
  const st = TX[id], fs = txVisibles(id), cs = st.cols.filter(c=>c.t && !c.noXl);
  const titulo = st.opts.titulo || $('#tx-'+id)?.closest('.card')?.querySelector('.card-h h2')?.textContent?.trim() || 'Datos';
  const nombre = (st.opts.archivo || titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
  const tipoDe = c => c.tipo || (fs.every(f=>typeof f[c.k]==='number') ? 'num' : 'txt');
  descargar(`${nombre}.xlsx`, libroExcel([{nombre:titulo, cols:cs.map(c=>({t:c.t, tipo:tipoDe(c)})),
    filas:fs.map(f=>cs.map(c=>{ const tp = tipoDe(c); if(c.xl) return c.xl(f); if(tp==='txt') return txTxt(c,f); return f[c.k]; })),
    /* la misma fila TOTAL de la pantalla (pedido de Mario 2026-10-22), fuera del filtro del Excel; si algún total no es
       una suma (opts.totFn, p. ej. el valor de los créditos sin repetir obligaciones), una nota lo aclara */
    pie: st.opts.totales ? [cs.map((c, i)=>i===0 ? 'TOTAL' : st.opts.totales.includes(c.k) ? (st.opts.totFn?.[c.k] ? st.opts.totFn[c.k](fs) : sum(fs, f=>f[c.k])) : ''),
      ...(st.opts.totFn ? [[st.opts.totNota || `Nota: el total de ${cs.filter(c=>st.opts.totFn[c.k]).map(c=>c.t.toLowerCase()).join(' y ')} no repite obligaciones: una obligación que aparece en varias filas cuenta una sola vez.`]] : [])] : null}]), XL_TIPO);
}
document.addEventListener('click', e=>{ const p = $('#txPop'); if(p?.classList.contains('on') && !p.contains(e.target)) txCerrar(); });
document.addEventListener('keydown', e=>{ if(e.key!=='Escape') return; if($('#txPop.on')) return txCerrar();
  Object.entries(TX).forEach(([id,st])=>{ if(st.full){ st.full = false; txPintar(id); } }); });

/* ---------------------------------------------------------------- GRÁFICAS SVG ANIMADAS
   Marca: serie 1 menta, serie 2 azul, serie 3 fucsia; positivo menta, negativo fucsia.
   Cada gráfica entra con movimiento (barras que crecen, líneas que se trazan, arcos que giran). */
/* las gráficas viven en el área clara: paleta DATAMARK360 para fondo blanco ("blanco" = cuarta serie, gris oscuro) */
const COL = {menta:'#00A876', azul:'#0B6E80', fucsia:'#C21F32', marca:'#A31158', blanco:'#39424F', gris:'#A3AAB5', linea:'#E1E5EB'};   // tema del cliente (2026-10-21)
const SERIES = [COL.menta, COL.azul, COL.fucsia, COL.blanco];
const tipAttr = html => `data-tip="${esc(html)}"`;
function escalaNice(max){ if(max<=0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))), n = max/p; return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p; }
function moneyEje(v){ if(v===0) return '0'; return money(v); }

/** Barras verticales. datos: [{l, v, v2?, c?, tip?}] · opts: {alto, fmt, serie2, nombres} */
function grafBarras(datos, opts={}){
  const W = 640, H = opts.alto || 230, mi = opts.mi ?? 104, md = 8, ms = 14, mb = 28;
  const max = escalaNice(Math.max(...datos.map(d=>Math.max(d.v, d.v2||0)), 1));
  const iw = W-mi-md, ih = H-ms-mb, bw = iw/datos.length, fmt = opts.fmt || moneyEje;
  const y = v => ms + ih - v/max*ih;
  const guias = [0,.25,.5,.75,1].map(p=>`<line class="guia" x1="${mi}" x2="${W-md}" y1="${y(max*p)}" y2="${y(max*p)}"/><text x="${mi-8}" y="${y(max*p)+3}" text-anchor="end">${fmt(max*p)}</text>`).join('');
  const dos = datos.some(d=>d.v2!==undefined), g = dos ? bw*.62 : bw*.6;
  const barras = datos.map((d,i)=>{ const x = mi + i*bw + (bw-g)/2, w = dos ? g/2 - 2 : g;
    const b1 = `<rect class="barra-v" style="--i:${i}" x="${x}" y="${y(d.v)}" width="${w}" height="${Math.max(0,ih-(y(d.v)-ms))}" rx="3" fill="${d.c||SERIES[0]}" ${tipAttr(d.tip || `${d.l}<br><b>${fmt(d.v)}</b>`)}${d.onclick?` onclick="${d.onclick}"`:''}/>`;
    const b2 = dos ? `<rect class="barra-v" style="--i:${i+.5}" x="${x+w+4}" y="${y(d.v2)}" width="${w}" height="${Math.max(0,ih-(y(d.v2)-ms))}" rx="3" fill="${opts.c2||SERIES[1]}" ${tipAttr(d.tip2 || `${d.l}<br><b>${fmt(d.v2)}</b>`)}${d.onclick2||d.onclick?` onclick="${d.onclick2||d.onclick}"`:''}/>` : '';
    return b1 + b2 + `<text class="etq" style="--i:${i}" x="${mi+i*bw+bw/2}" y="${H-10}" text-anchor="middle">${esc(d.l)}</text>`; }).join('');
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${guias}<line class="eje" x1="${mi}" x2="${W-md}" y1="${ms+ih}" y2="${ms+ih}"/>${barras}</svg>`;
}

/** Barras horizontales con etiqueta y valor. datos: [{l, v, c?, extra?, tip?, onclick?}] */
function grafBarrasH(datos, opts={}){
  const max = Math.max(...datos.map(d=>d.v), 1), fmt = opts.fmt || money;
  return `<div class="embudo">${datos.map((d,i)=>`<div class="emb-f" ${d.onclick?`style="cursor:pointer" onclick="${d.onclick}"`:''} ${tipAttr(d.tip || `${esc(d.l)}<br><b>${fmt(d.v)}</b>`)}>
    <div class="lbl" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.l)}</div>
    <div class="emb-bar"><i style="--i:${i};--w:${Math.max(1.5, d.v/max*100)}%;--c:${d.c||SERIES[0]}"></i></div>
    <div class="val">${fmt(d.v)}${d.extra?`<div class="mini">${d.extra}</div>`:''}</div></div>`).join('')}</div>`;
}

/** Líneas (acumulados, tendencias). series: [{nombre, c, pts:[v...], punteada?}] · etiquetas: [..] */
function grafLineas(series, etiquetas, opts={}){
  const W = 640, H = opts.alto || 240, mi = opts.mi ?? 104, md = 14, ms = 14, mb = 26;
  const todos = series.flatMap(s=>s.pts.filter(v=>v!==null)), max = escalaNice(Math.max(...todos, opts.min||1));
  const n = etiquetas.length, iw = W-mi-md, ih = H-ms-mb, fmt = opts.fmt || moneyEje;
  const x = i => mi + (n<=1 ? iw/2 : i*iw/(n-1)), y = v => ms + ih - v/max*ih;
  const guias = [0,.25,.5,.75,1].map(p=>`<line class="guia" x1="${mi}" x2="${W-md}" y1="${y(max*p)}" y2="${y(max*p)}"/><text x="${mi-8}" y="${y(max*p)+3}" text-anchor="end">${fmt(max*p)}</text>`).join('');
  const paso = Math.ceil(n / (opts.etqMax || 10));
  const etq = etiquetas.map((e,i)=> i%paso===0 || i===n-1 ? `<text class="etq" style="--i:${i/paso}" x="${x(i)}" y="${H-8}" text-anchor="middle">${esc(e)}</text>` : '').join('');
  const lineas = series.map((s,k)=>{
    const pts = s.pts.map((v,i)=>v===null?null:[x(i),y(v)]).filter(Boolean); if(!pts.length) return '';
    const d = pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
    let L = 0; for(let i=1;i<pts.length;i++) L += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
    const area = s.area ? `<path class="area" style="--d:${k*.3+.2}s" d="${d} L${pts[pts.length-1][0]},${ms+ih} L${pts[0][0]},${ms+ih} Z" fill="${s.c}" fill-opacity=".09"/>` : '';
    const ult = pts[pts.length-1];
    return area + `<path class="linea" style="--L:${Math.ceil(L)+2};--d:${k*.3+.2}s" d="${d}" stroke="${s.c}" ${s.punteada?'stroke-dasharray="5 5" stroke-opacity=".75"':''}/>`
      + (s.vivo ? `<circle class="pto pto-vivo" style="--d:${k*.3+1.9}s" cx="${ult[0]}" cy="${ult[1]}" r="4" fill="${s.c}"/>` : '');
  }).join('');
  /* zonas invisibles para el tooltip por punto */
  const zonas = etiquetas.map((e,i)=>`<rect class="hover-zona" x="${x(i)-iw/(2*Math.max(n-1,1))}" y="${ms}" width="${iw/Math.max(n-1,1)}" height="${ih}" ${tipAttr(`<span class="mini">${esc(e)}</span>`+series.filter(s=>s.pts[i]!==null&&s.pts[i]!==undefined).map(s=>`<br><span style="color:${s.c}">●</span> ${esc(s.nombre)}: <b>${fmt(s.pts[i])}</b>`).join(''))}${opts.onclick?` onclick="${opts.onclick(i)}"`:''}/>`).join('');
  /* puntos con clic propio por serie (encima de las zonas): opts.onclickPto(i, serie) */
  const ptos = opts.onclickPto ? series.map((s,k)=>s.pts.map((v,i)=>v===null||v===undefined ? '' : `<circle class="pto-clic" cx="${x(i)}" cy="${y(v)}" r="6" fill="${s.c}" ${tipAttr(`<span class="mini">${esc(etiquetas[i])}</span><br>${esc(s.nombre)}: <b>${fmt(v)}</b>`)} onclick="${opts.onclickPto(i, k)}"/>`).join('')).join('') : '';
  return `<svg class="graf" viewBox="0 0 ${W} ${H}">${guias}<line class="eje" x1="${mi}" x2="${W-md}" y1="${ms+ih}" y2="${ms+ih}"/>${lineas}${etq}${zonas}${ptos}</svg>`;
}

/** Dona. datos: [{l, v, c}] · centro: html */
function grafDona(datos, centro='', opts={}){
  const R = 70, C = 2*Math.PI*R, tot = sum(datos, d=>d.v) || 1, grosor = opts.grosor || 20; let acc = 0;
  const arcos = datos.map((d,i)=>{ const a = d.v/tot*C, s = `<circle class="arco" style="--i:${i};--a:${Math.max(0,a-1.5)}" cx="100" cy="100" r="${R}" stroke="${d.c}" stroke-width="${grosor}" transform="rotate(${acc/C*360-90} 100 100)" ${tipAttr(d.tip || `${esc(d.l)}<br><b>${(opts.fmt||money)(d.v)}</b> · ${pct(d.v/tot*100)}`)}${d.onclick?` onclick="${d.onclick}"`:''}/>`; acc += a; return s; }).join('');
  return `<svg class="graf" viewBox="0 0 200 200" style="max-width:${opts.max||220}px;margin:0 auto"><circle cx="100" cy="100" r="${R}" fill="none" stroke="${COL.linea}" stroke-width="${grosor}" opacity=".5"/>${arcos}
    <foreignObject x="30" y="62" width="140" height="76"><div xmlns="http://www.w3.org/1999/xhtml" style="text-align:center;font-family:var(--f-dato);color:var(--txt)">${centro}</div></foreignObject></svg>`;
}

/** Medidor semicircular de avance contra meta. */
function grafMedidor(valor, meta, opts={}){
  const p = meta ? clamp(valor/meta, 0, 1.2) : 0, R = 80, L = Math.PI*R, c = p >= (opts.umbral||1) ? COL.menta : p >= .7 ? COL.azul : COL.fucsia;
  return `<div class="medidor"><svg class="graf" viewBox="0 0 200 116"><path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="${COL.linea}" stroke-width="16" stroke-linecap="round"/>
    <path class="arco" style="--i:0;--a:${Math.min(1,p)*L}" d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"/>
    ${opts.proy ? `<line x1="${100-80*Math.cos(Math.PI*Math.min(1,opts.proy/meta))}" y1="${100-80*Math.sin(Math.PI*Math.min(1,opts.proy/meta))}" x2="${100-96*Math.cos(Math.PI*Math.min(1,opts.proy/meta))}" y2="${100-96*Math.sin(Math.PI*Math.min(1,opts.proy/meta))}" stroke="${COL.blanco}" stroke-width="3" class="etq" style="--i:6"/>` : ''}</svg>
    <div class="cifra"><b style="color:${c}">${cuenta(p*100,'pct')}</b><span class="mini">${opts.etq || 'de la meta'}</span></div></div>`;
}

/** Mini tendencia (sparkline) */
function sparkline(pts, c=COL.menta){
  if(!pts.length) return ''; const W = 120, H = 30, max = Math.max(...pts, 1), min = Math.min(...pts, 0);
  const x = i => i*W/Math.max(pts.length-1,1), y = v => H - (v-min)/(max-min||1)*(H-4) - 2;
  const d = pts.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ');
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" style="width:${W}px;height:${H}px"><path class="linea" style="--L:300" d="${d}" stroke="${c}" stroke-width="2"/></svg>`;
}

/* tooltip de gráficas */
document.addEventListener('mousemove', e=>{
  const t = e.target.closest?.('[data-tip]'); let tip = $('#gTip');
  if(!t){ tip?.classList.remove('on'); return; }
  if(!tip){ tip = document.createElement('div'); tip.id = 'gTip'; document.body.appendChild(tip); }
  tip.innerHTML = t.dataset.tip; tip.classList.add('on');
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(innerWidth-w-10, e.clientX+14)+'px'; tip.style.top = Math.max(8, Math.min(innerHeight-h-8, e.clientY-h-12))+'px';
});

/* piezas de tarjeta reutilizables */
function kpi(i, ante, valorHtml, sub='', o={}){
  return `<div class="kpi ${o.click?'click':''}" style="--i:${i};--c:${o.c||'var(--menta)'}" ${o.click?`onclick="${o.click}"`:''}>
    ${o.ic?`<div class="ic">${svg(o.ic)}</div>`:''}<div class="ante">${ante}</div><div class="v ${o.grande?'grande':''}">${valorHtml}</div>${sub?`<div class="s">${sub}</div>`:''}<div class="barra-k" style="--w:${o.w??100}%"></div></div>`;
}
const card = (titulo, sub, cuerpo, o={}) => `<div class="card ${o.clase||''}" ${o.id?`id="${o.id}"`:''}><div class="card-h"><div><h2>${titulo}</h2>${sub?`<p>${sub}</p>`:''}</div>${o.acc?`<div class="fila" style="gap:6px">${o.acc}</div>`:''}</div><div class="card-b ${o.flush?'flush':''}">${cuerpo}</div></div>`;
/* ---------------------------------------------------------------- GRÁFICA EN PANTALLA COMPLETA (pedido de Mario 2026-10-22)
   Forma general de TODOS los "Mi dashboard" del ecosistema (cada perfil con su contenido): cada gráfica se abre en
   pantalla completa con dos pestañas, "Gráfica" y "Datos" (la tabla con las cifras que la dibujan, con filtros y Excel).
   Clic en una barra, una porción, un punto o una fila de datos abre el detalle de los registros que forman ese número.
   cardGraf(id, titulo, sub, cuerpo, {ic, anim, c, ayuda, datos:{cols, filas, totales, click}}) */
const GRAF = {_abierta:null};
function cardGraf(id, titulo, sub, cuerpo, o={}){
  GRAF[id] = {titulo, sub, cuerpo, ...o}; delete TX['graf-'+id];               // al repintar, la tabla de datos arranca sin filtros
  const acc = `<button class="btn btn-sec btn-xs" onclick="verGraf('${jsq(id)}')" aria-label="Pantalla completa">${svg('ampliar')} Ampliar</button>`;
  const tit = `<span class="fila" style="gap:8px;flex-wrap:nowrap"><span class="t-ic t-${o.anim||'late'} t-ic-s" style="--c:var(--${o.c||'marca'})">${svg(o.ic||'productividad', 15)}</span>${titulo}</span>`;
  return card(tit, sub, cuerpo + (o.ayuda ? `<div class="mini graf-ayuda">${svg('info', 12)} ${o.ayuda}</div>` : ''), {...o, acc:(o.acc||'') + acc});
}
function verGraf(id, pest){
  const g = GRAF[id]; if(!g) return;
  g.pest = pest || 'graf'; GRAF._abierta = id;
  const tabs = `<div class="tabs graf-tabs">${[['graf','Gráfica','productividad'],['datos','Datos','documento']].map(([k, t, ic])=>`<button class="tab ${g.pest===k?'on':''}" onclick="verGraf('${jsq(id)}','${jsq(k)}')"><span class="tab-ic">${svg(ic, 14)}</span>${t}</button>`).join('')}</div>`;
  const d = g.datos;
  const cuerpo = g.pest === 'datos'
    ? (d && d.filas.length ? tablaX('graf-'+id, d.cols, d.filas, {titulo:g.titulo, totales:d.totales||null, totFn:d.totFn, click:d.click, sinFull:1, compacta:1}) : vacio('Sin datos para esta gráfica'))
    : `<div class="graf-full">${g.cuerpo}</div>`;
  modal(`<div class="modal-h"><div class="fila" style="gap:12px;flex-wrap:nowrap;align-items:center"><span class="t-ic t-${g.anim||'late'}" style="--c:var(--${g.c||'marca'})">${svg(g.ic||'productividad', 22)}</span>
      <div><h3>${g.titulo}</h3><p>${g.sub||''}${g.ayuda ? ` · ${g.ayuda}` : ''}</p></div></div>
    <div class="fila" style="gap:10px;flex-wrap:nowrap">${tabs}<button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div></div>
    <div class="modal-b">${cuerpo}</div>`, 'full');
}
/** Texto dentro de un onclick con comillas simples: escapa para JavaScript y luego para HTML (esc solo no basta: el navegador devuelve la comilla antes de ejecutar). */
const jsq = s => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const vacio = (t, s='') => `<div class="vacio">${svg('info',34)}<div><b>${esc(t)}</b></div>${s?`<div class="mini">${esc(s)}</div>`:''}</div>`;
const barra = (p, c='var(--menta)', d=.2) => `<div class="barra"><i style="--w:${clamp(p,0,100)}%;--c:${c};--d:${d}s"></i></div>`;
const varPct = (v, invertir=false) => { const bueno = invertir ? v<=0 : v>=0; return `<span class="var ${bueno?'up':'down'}">${v>=0?'▲':'▼'} ${pct(Math.abs(v))}</span>`; };

/* ---------------------------------------------------------------- ADJUNTOS (fase 3.1, decisión de Mario 2026-10-18)
   El archivo se guarda de verdad en el navegador (IndexedDB) y sus datos (nombre, tipo, tamaño, a qué pertenece) en el
   estado S.adjuntos. Cada equipo ve lo que se cargó en él: en producción va a un almacenamiento en la nube.
   Tope 5 MB por archivo; PDF e imágenes. Si el navegador no permite IndexedDB, se guarda solo el nombre y se avisa. */
const ADJ_MAX = 5 * 1024 * 1024, ADJ_TIPOS = ['application/pdf','image/jpeg','image/png','image/webp'];
let _adjDB = null;
function adjDB(){
  if(_adjDB) return _adjDB;
  _adjDB = new Promise((ok, mal)=>{ try{ const r = indexedDB.open('gc_adjuntos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('archivos');
    r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }catch(e){ mal(e); } });
  return _adjDB;
}
async function adjPutLocal(id, blob){ const db = await adjDB(); return new Promise((ok, mal)=>{ const tx = db.transaction('archivos','readwrite'); tx.objectStore('archivos').put(blob, id); tx.oncomplete = ()=>ok(true); tx.onerror = ()=>mal(tx.error); }); }
async function adjGetLocal(id){ const db = await adjDB(); return new Promise((ok, mal)=>{ const r = db.transaction('archivos','readonly').objectStore('archivos').get(id); r.onsuccess = ()=>ok(r.result || null); r.onerror = ()=>mal(r.error); }); }
/* Modo servidor (2026-12-09, para que recaudo vea el comprobante que sube el asesor): el archivo va a la Plataforma,
   PUT/GET /api/archivos/cobranzas/{id} (cuerpo = el archivo, tipo en Content-Type; la Plataforma lo guarda por empresa
   y no deja reemplazarlo). Si la ruta no existe o falla, queda en el navegador como antes. */
async function adjPut(id, blob, meta={}){
  if(GC_API){ try{ const h = {'Content-Type': blob.type || 'application/octet-stream'};
      if(meta.referencia) h['X-Referencia'] = encodeURIComponent(meta.referencia); if(meta.tipoDoc) h['X-Tipo-Doc'] = encodeURIComponent(meta.tipoDoc); if(blob.name) h['X-Nombre'] = encodeURIComponent(blob.name);
      const r = await fetch(`${GC_API}/archivos/cobranzas/${encodeURIComponent(id)}`, {method:'PUT', credentials:'same-origin', headers:h, body: blob});
      if(r.ok) return 'servidor'; }catch(e){} }
  await adjPutLocal(id, blob); return 'local';
}
async function adjGet(id){
  if(GC_API){ try{ const r = await fetch(`${GC_API}/archivos/cobranzas/${encodeURIComponent(id)}`, {credentials:'same-origin'}); if(r.ok) return await r.blob(); }catch(e){} }
  return adjGetLocal(id);
}
/** Guarda una lista de archivos (File) asociados a ref = {tipo, id} del titular ced. Devuelve los metadatos creados. */
async function guardarAdjuntos(files, ref, ced, categoria){
  S.adjuntos ||= []; S.seq.adj ||= 1;
  const creados = [], rechazados = [];
  for(const f of [...(files||[])]){
    if(!ADJ_TIPOS.includes(f.type)){ rechazados.push(`${f.name}: solo PDF o imagen`); continue; }
    if(f.size > ADJ_MAX){ rechazados.push(`${f.name}: pasa de 5 MB`); continue; }
    const id = 'ADJ' + String(S.seq.adj++).padStart(6,'0') + (GC_API ? '-' + Date.now().toString(36) : '');   // en el servidor el id no se repite aunque otro equipo use el mismo consecutivo
    let guardado = true, donde = null; try{ donde = await adjPut(id, f, {referencia: ced, tipoDoc: categoria || 'Documento'}); }catch(e){ guardado = false; }
    const m = {id, nombre:f.name, tipo:f.type, tam:f.size, ts:ahora(), u:SES.id, ref, ced, categoria:categoria||'Documento', guardado, donde};
    S.adjuntos.push(m); creados.push(m);
  }
  if(creados.length) auditar(SES.id, 'Documentos adjuntos', `${creados.length} archivo(s) · ${ref.tipo} ${ref.id} · ${ced}`);
  if(rechazados.length) toast('warn', 'Algunos archivos no se adjuntaron', rechazados.slice(0,3).join(' · '));
  if(creados.some(m=>!m.guardado)) toast('warn', 'Solo se guardó el nombre', 'Este navegador no permite guardar archivos (modo privado).');
  else if(GC_API && creados.some(m=>m.donde==='local')) toast('warn', 'El archivo quedó solo en este equipo', 'No se pudo subir al servidor; los demás usuarios no lo verán.');
  return creados;
}
/** Motivo por el que un archivo no se puede adjuntar, o '' si sirve. */
const adjInvalido = f => !f ? '' : !ADJ_TIPOS.includes(f.type) ? `${f.name}: solo PDF o imagen (JPG, PNG, WEBP)` : f.size > ADJ_MAX ? `${f.name}: pasa de 5 MB` : '';
const adjuntosDe = (pred) => (S.adjuntos||[]).filter(pred);
const tamTxt = b => b > 1048576 ? (b/1048576).toFixed(1).replace('.',',')+' MB' : Math.max(1, Math.round(b/1024))+' KB';
function listaAdjuntos(lista, vacioTxt='Sin documentos adjuntos'){
  if(!lista.length) return `<span class="mini">${vacioTxt}</span>`;
  return `<div class="adj-l">${lista.map(m=>`<span class="adj">${svg('documento',13)} <b>${esc(m.nombre)}</b> <span class="mini">${esc(m.categoria)} · ${tamTxt(m.tam)}</span>
    ${m.guardado ? `<button class="btn-ic" title="Ver" onclick="verAdjunto('${jsq(m.id)}')">${svg('ojo',13)}</button><button class="btn-ic" title="Descargar" onclick="bajarAdjunto('${jsq(m.id)}')">${svg('descargar',13)}</button>` : '<span class="mini">(solo el nombre)</span>'}</span>`).join('')}</div>`;
}
async function verAdjunto(id){
  const m = (S.adjuntos||[]).find(x=>x.id===id); if(!m) return;
  /* En el servidor la Plataforma no deja meter archivos en un marco (X-Frame-Options DENY y sin frame-src blob:): el
     PDF salía como un ícono roto (Mario 2026-12-12, a24). Se abre en otra pestaña con el visor del navegador; la ruta
     lo entrega "inline". Las imágenes sí se ven en la ventana (img-src permite blob:). */
  if(GC_API && m.donde !== 'local' && !m.tipo.startsWith('image/')){
    const w = window.open(`${GC_API}/archivos/cobranzas/${encodeURIComponent(id)}`, '_blank');   // con 'noopener' devuelve null siempre
    if(w) w.opener = null; else toast('warn','El navegador bloqueó la pestaña','Permite ventanas emergentes para este sitio o usa "Descargar".');
    return;
  }
  let b = null; try{ b = await adjGet(id); }catch(e){}
  if(!b) return toast('warn','No está en este equipo','El archivo se cargó desde otro navegador o equipo.');
  if(m.tipo && b.type !== m.tipo) b = new Blob([b], {type:m.tipo});   // el tipo correcto para que el navegador lo pinte
  const url = URL.createObjectURL(b);
  modal(`<div class="modal-h"><div><h3>${esc(m.nombre)}</h3><p>${esc(m.categoria)} · ${tamTxt(m.tam)} · ${fechaHora(m.ts)} por ${esc(usr(m.u).nombre)}</p></div><button class="btn-ic" onclick="cerrarModal()" aria-label="Cerrar">${svg('x')}</button></div>
    <div class="modal-b" style="text-align:center">${m.tipo.startsWith('image/') ? `<img src="${url}" alt="${esc(m.nombre)}" style="max-width:100%;max-height:70vh;border-radius:10px">` : `<iframe src="${url}" title="${esc(m.nombre)}" style="width:100%;height:70vh;border:1px solid var(--linea);border-radius:10px"></iframe><p class="mini" style="margin-top:6px">Si no se ve, usa "Descargar".</p>`}</div>
    <div class="modal-f"><button class="btn btn-sec" onclick="cerrarModal()">Cerrar</button><button class="btn" onclick="bajarAdjunto('${jsq(m.id)}')">${svg('descargar')} Descargar</button></div>`, 'xl');
}
async function bajarAdjunto(id){
  const m = (S.adjuntos||[]).find(x=>x.id===id); if(!m) return;
  let b = null; try{ b = await adjGet(id); }catch(e){}
  if(!b) return toast('warn','No está en este equipo','El archivo se cargó desde otro navegador o equipo.');
  descargar(m.nombre, new Uint8Array(await b.arrayBuffer()), m.tipo);
}
