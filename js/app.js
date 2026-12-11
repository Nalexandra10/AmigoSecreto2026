import { idDeToken, descifrarAsignacion } from './nucleo.js';

const $ = (id) => document.getElementById(id);
const vistas = ['vista-cargando', 'vista-error', 'vista-caja'];
const mostrar = (id) => vistas.forEach((v) => { $(v).hidden = v !== id; });
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Copos de nieve ----------
function crearNieve() {
  const cont = document.querySelector('.nieve');
  const cantidad = reducirMovimiento ? 0 : (innerWidth < 600 ? 28 : 50);
  const simbolos = ['❄', '❅', '❆', '•'];
  for (let i = 0; i < cantidad; i++) {
    const c = document.createElement('span');
    c.className = 'copo';
    c.textContent = simbolos[i % simbolos.length];
    c.style.left = Math.random() * 100 + 'vw';
    c.style.fontSize = 8 + Math.random() * 16 + 'px';
    c.style.opacity = (0.35 + Math.random() * 0.6).toFixed(2);
    c.style.animationDuration = 8 + Math.random() * 12 + 's';
    c.style.animationDelay = -Math.random() * 20 + 's';
    c.style.setProperty('--deriva', (Math.random() * 80 - 40) + 'px');
    cont.appendChild(c);
  }
}

// ---------- Confeti ----------
function lanzarConfeti() {
  if (reducirMovimiento) return;
  const canvas = $('confeti');
  const ctx = canvas.getContext('2d');
  const dpr = devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colores = ['#b3122e', '#d4af37', '#f3dc8a', '#fffaf0', '#1f7a4d'];
  const cx = innerWidth / 2, cy = innerHeight * 0.45;
  const piezas = Array.from({ length: 170 }, () => {
    const ang = Math.random() * Math.PI * 2;
    const vel = 4 + Math.random() * 9;
    return {
      x: cx, y: cy,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel - 6,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 10,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      color: colores[(Math.random() * colores.length) | 0],
    };
  });
  const inicio = performance.now();
  function cuadro(t) {
    const pasado = t - inicio;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = Math.max(0, 1 - pasado / 4000);
    for (const p of piezas) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.25;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
      ctx.restore();
    }
    if (pasado < 4000) requestAnimationFrame(cuadro);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  requestAnimationFrame(cuadro);
}

// ---------- Lógica principal ----------
function error(mensaje) {
  if (mensaje) $('texto-error').textContent = mensaje;
  mostrar('vista-error');
}

async function iniciar() {
  crearNieve();

  const token = new URLSearchParams(location.hash.slice(1)).get('t');
  if (!token) return error();

  let datos;
  try {
    const r = await fetch('data/sorteo.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    datos = await r.json();
  } catch {
    return error('Todavía no hay un sorteo publicado. Probá de nuevo en un rato. 🎄');
  }

  let asignacion, id;
  try {
    id = await idDeToken(token);
    const registro = datos.asignaciones[id];
    if (!registro) throw new Error('sin registro');
    asignacion = await descifrarAsignacion(token, registro);
  } catch {
    return error('Este enlace no es válido. Revisá que lo hayas copiado completo desde WhatsApp.');
  }

  $('nombre-de').textContent = asignacion.de;
  document.title = `Amigo Secreto 2026 · ${asignacion.de}`;
  mostrar('vista-caja');

  const caja = $('caja');
  const claveLocal = 'amigo-secreto-2026:abierta:' + id;

  const abrir = (animar) => {
    $('nombre-para').textContent = asignacion.para;
    $('indicacion').hidden = true;
    caja.classList.toggle('sin-animacion', !animar);
    caja.classList.add('abierta');
    caja.setAttribute('aria-label', `Tu amigo secreto es ${asignacion.para}`);
    $('despues').hidden = false;
    try { localStorage.setItem(claveLocal, '1'); } catch {}
  };

  // Si ya la abrió antes (aunque haya cerrado o recargado), se muestra directamente.
  let yaAbierta = false;
  try { yaAbierta = localStorage.getItem(claveLocal) === '1'; } catch {}
  if (yaAbierta) abrir(false);

  caja.addEventListener('click', () => {
    if (caja.classList.contains('abierta')) return;
    caja.classList.add('temblando');
    setTimeout(() => {
      caja.classList.remove('temblando');
      abrir(true);
      setTimeout(lanzarConfeti, 350);
      if (navigator.vibrate) navigator.vibrate(60);
    }, reducirMovimiento ? 0 : 500);
  });

  $('repetir').addEventListener('click', () => {
    caja.classList.remove('abierta', 'sin-animacion');
    $('despues').hidden = true;
    $('indicacion').hidden = false;
    setTimeout(() => { if (!caja.classList.contains('abierta')) $('nombre-para').textContent = ''; }, 400);
    caja.focus();
  });
}

// Si se pega otro enlace en la misma pestaña, recargar para mostrar el correcto.
addEventListener('hashchange', () => location.reload());

iniciar();
