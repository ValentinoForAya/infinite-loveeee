/* ═══════════════════════════════════════════════════════
   ROMANTIC EXPERIENCE — script.js
   Optimizado para pantallas táctiles (móviles & iPad)
═══════════════════════════════════════════════════════ */

'use strict';

/* ─── Referencias al DOM ────────────────────────────── */
const splashScreen    = document.getElementById('splash-screen');
const startBtn        = document.getElementById('start-btn');
const mainContent     = document.getElementById('main-content');
const bgMusic         = document.getElementById('bg-music');
const canvas          = document.getElementById('hearts-canvas');
const ctx             = canvas.getContext('2d');
const messageText     = document.getElementById('message-text');
const progressDots    = document.getElementById('progress-dots');
const musicBtn        = document.getElementById('music-btn');
const musicIcon       = document.getElementById('music-icon');
const touchSparks     = document.getElementById('touch-sparks');
const signature       = document.getElementById('signature');

/* ─── Frases de amor ────────────────────────────────── */
const messages = [
  "Hola mi amor... 🌸",
  "Quería hacerte algo especial...",
  "Algo que sintiera como un abrazo tuyo...",
  "Te extraño muchísimo... 💭",
  "Cada día pienso en ti sin parar...",
  "Eres lo más hermoso de mi vida... 🌹",
  "Me alegras los días con solo existir...",
  "Te amo con todo mi corazón... 💕",
  "Ahora y siempre, eres mi todo. 🥰"
];

/* ─── Estado global ──────────────────────────────────── */
let currentMsgIndex  = 0;
let msgAnimating     = false;
let messageTimer     = null;
let isMuted          = false;
let experienceActive = false;
let animFrameId      = null;

/* ═══════════════════════════════════════════════════════
   SPLASH — Corazones de fondo suaves
═══════════════════════════════════════════════════════ */
(function initSplashHearts() {
  const container = document.getElementById('splash-hearts');
  const heartEmojis = ['💕', '💗', '💓', '🌸', '✿', '♡', '💝', '🌷'];
  const count = 18;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.classList.add('splash-heart-bg');
    const emoji = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];
    el.textContent = emoji;

    const size  = 1 + Math.random() * 1.4;
    const left  = Math.random() * 100;
    const delay = Math.random() * 12;
    const dur   = 10 + Math.random() * 10;

    el.style.cssText = `
      left: ${left}%;
      font-size: ${size}rem;
      animation-duration: ${dur}s;
      animation-delay: -${delay}s;
      opacity: 0;
    `;
    container.appendChild(el);
  }
})();

/* ═══════════════════════════════════════════════════════
   BOTÓN INICIO — Desvanece splash y arranca experiencia
═══════════════════════════════════════════════════════ */
startBtn.addEventListener('click', startExperience);
startBtn.addEventListener('touchend', function(e) {
  e.preventDefault();
  startExperience();
}, { passive: false });

function startExperience() {
  if (experienceActive) return;
  experienceActive = true;

  /* Intenta reproducir música */
  bgMusic.volume = 0;
  bgMusic.play().then(() => {
    fadeInAudio(bgMusic, 0, 0.75, 4000);
  }).catch(() => {
    /* El usuario puede activarla manualmente */
  });

  /* Fade out del splash */
  splashScreen.classList.add('fade-out');

  /* Muestra contenido principal después de la transición */
  setTimeout(() => {
    splashScreen.style.display = 'none';
    mainContent.classList.remove('hidden');

    /* Pequeño delay antes de visible para suavidad */
    requestAnimationFrame(() => {
      mainContent.classList.add('visible');
    });

    /* Inicia canvas de corazones */
    resizeCanvas();
    buildHearts();
    renderLoop();

    /* Crea puntos de progreso */
    buildProgressDots();

    /* Muestra la firma después de un rato */
    setTimeout(() => signature.classList.add('show'), 6000);

    /* Empieza los mensajes */
    setTimeout(() => showMessage(0), 800);

  }, 1900);
}

/* ═══════════════════════════════════════════════════════
   AUDIO — Fade in suave
═══════════════════════════════════════════════════════ */
function fadeInAudio(audio, fromVol, toVol, duration) {
  const steps = 60;
  const increment = (toVol - fromVol) / steps;
  const interval = duration / steps;
  let current = fromVol;

  const timer = setInterval(() => {
    current = Math.min(current + increment, toVol);
    audio.volume = Math.max(0, Math.min(1, current));
    if (current >= toVol) clearInterval(timer);
  }, interval);
}

/* ─── Botón mute ───────────────────────────────────── */
musicBtn.addEventListener('click', toggleMute);
musicBtn.addEventListener('touchend', function(e) {
  e.preventDefault();
  toggleMute();
}, { passive: false });

function toggleMute() {
  isMuted = !isMuted;
  bgMusic.muted = isMuted;
  musicIcon.textContent = isMuted ? '🔇' : '🎵';
  musicBtn.classList.toggle('muted', isMuted);

  /* Si no arrancó aún, intentar play */
  if (!isMuted && bgMusic.paused) {
    bgMusic.play().catch(() => {});
  }
}

/* ═══════════════════════════════════════════════════════
   CANVAS — Corazones flotantes
═══════════════════════════════════════════════════════ */
const HEART_POOL_SIZE = 35; /* ajustado para rendimiento móvil */
let hearts = [];
let lastTime = 0;

function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', () => {
  resizeCanvas();
  /* Reposiciona corazones fuera de pantalla si es necesario */
  hearts.forEach(h => {
    if (h.x > canvas.width) h.x = Math.random() * canvas.width;
  });
});

/* Paleta de colores para corazones */
const heartColors = [
  'rgba(255, 107, 138, VAL)',
  'rgba(232,  96, 122, VAL)',
  'rgba(255, 149, 172, VAL)',
  'rgba(255, 182, 193, VAL)',
  'rgba(255, 214, 225, VAL)',
  'rgba(220,  80, 110, VAL)',
  'rgba(255, 130, 160, VAL)',
  'rgba(255, 200, 215, VAL)',
];

function randomColor(alpha) {
  const tpl = heartColors[Math.floor(Math.random() * heartColors.length)];
  return tpl.replace('VAL', alpha.toFixed(2));
}

function createHeart(forceBottom = false) {
  const size = 8 + Math.random() * 22;
  return {
    x:       Math.random() * (canvas.width || window.innerWidth),
    y:       forceBottom
               ? (canvas.height || window.innerHeight) + size * 2
               : Math.random() * (canvas.height || window.innerHeight),
    size:    size,
    speedY:  0.25 + Math.random() * 0.55,
    speedX:  (Math.random() - 0.5) * 0.35,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.012,
    opacity:  0.12 + Math.random() * 0.35,
    color:    randomColor(0.5), /* placeholder, se recalcula */
    phase:    Math.random() * Math.PI * 2, /* para wobble suave */
    wobbleAmp: 0.15 + Math.random() * 0.4,
    wobbleFreq: 0.008 + Math.random() * 0.012,
  };
}

function buildHearts() {
  hearts = [];
  for (let i = 0; i < HEART_POOL_SIZE; i++) {
    hearts.push(createHeart(false));
  }
}

/* Dibuja un corazón en canvas 2D */
function drawHeart(x, y, size, rotation, opacity, colorBase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = opacity;

  /* Color dinámico usando el template */
  const color = colorBase.replace('VAL', opacity.toFixed(2));
  ctx.fillStyle = color;

  /* Path del corazón */
  ctx.beginPath();
  const s = size * 0.5;
  ctx.moveTo(0, s * 0.4);
  ctx.bezierCurveTo( s,  -s * 0.6,  s * 2,  s * 0.6,  0, s * 1.8);
  ctx.bezierCurveTo(-s * 2,  s * 0.6, -s, -s * 0.6,   0, s * 0.4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function renderLoop(timestamp = 0) {
  const delta = timestamp - lastTime;
  lastTime = timestamp;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  hearts.forEach((h, i) => {
    /* Movimiento con suave wobble sinusoidal */
    h.phase  += h.wobbleFreq * (delta || 16);
    h.x      += h.speedX + Math.sin(h.phase) * h.wobbleAmp;
    h.y      -= h.speedY;
    h.rotation += h.rotSpeed;

    /* Reaparece desde abajo cuando sale por arriba */
    if (h.y < -h.size * 3) {
      hearts[i] = createHeart(true);
      return;
    }

    drawHeart(h.x, h.y, h.size, h.rotation, h.opacity, h.color);
  });

  animFrameId = requestAnimationFrame(renderLoop);
}

/* ═══════════════════════════════════════════════════════
   MENSAJES — Ciclo de frases con fade suave
═══════════════════════════════════════════════════════ */
function buildProgressDots() {
  progressDots.innerHTML = '';
  messages.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.classList.add('progress-dot');
    if (i === 0) dot.classList.add('active');
    progressDots.appendChild(dot);
  });
}

function updateDots(index) {
  const dots = progressDots.querySelectorAll('.progress-dot');
  dots.forEach((d, i) => d.classList.toggle('active', i === index));
}

function showMessage(index) {
  if (msgAnimating) return;
  msgAnimating = true;
  currentMsgIndex = index;

  /* Quita clase anterior */
  messageText.classList.remove('show', 'hide');

  /* Fuerza reflow */
  void messageText.offsetWidth;

  /* Escribe el texto y muestra */
  messageText.textContent = messages[index];
  updateDots(index);

  requestAnimationFrame(() => {
    messageText.classList.add('show');
  });

  /* Duración en pantalla según largo del mensaje */
  const readTime = 2800 + messages[index].length * 55;

  messageTimer = setTimeout(() => {
    /* Fade out */
    messageText.classList.remove('show');
    messageText.classList.add('hide');

    /* Espera a que termine el fade, luego siguiente */
    setTimeout(() => {
      msgAnimating = false;
      const next = (index + 1) % messages.length;

      /* Pausa entre mensajes */
      const pause = next === 0 ? 3000 : 1200;
      messageTimer = setTimeout(() => showMessage(next), pause);
    }, 1500);

  }, readTime);
}

/* ═══════════════════════════════════════════════════════
   DESTELLOS TÁCTILES — Mini corazones en el toque
═══════════════════════════════════════════════════════ */
const sparkEmojis  = ['💕', '💗', '💓', '✨', '🌸', '⭐', '💖', '🌷', '✿'];
const sparkColors  = ['#ff85a1', '#ffb3cb', '#ff6b8a', '#e8607a', '#ffc8db'];
let sparkThrottle  = 0;

function spawnSparks(x, y) {
  const now = Date.now();
  if (now - sparkThrottle < 80) return; /* throttle 80ms */
  sparkThrottle = now;

  const count = 4 + Math.floor(Math.random() * 3);
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const spark = document.createElement('span');
    spark.classList.add('spark');

    const emoji = sparkEmojis[Math.floor(Math.random() * sparkEmojis.length)];
    spark.textContent = emoji;

    /* Vector de salida aleatorio */
    const angle  = Math.random() * Math.PI * 2;
    const dist   = 45 + Math.random() * 75;
    const tx     = Math.cos(angle) * dist;
    const ty     = Math.sin(angle) * dist;
    const tr     = (Math.random() - 0.5) * 180;
    const size   = 0.75 + Math.random() * 0.85;
    const delay  = Math.random() * 120;

    spark.style.cssText = `
      left: ${x}px;
      top: ${y}px;
      font-size: ${size}rem;
      --tx: ${tx}px;
      --ty: ${ty}px;
      --tr: ${tr}deg;
      animation-delay: ${delay}ms;
      transform: translate(-50%, -50%);
    `;

    fragment.appendChild(spark);
  }

  touchSparks.appendChild(fragment);

  /* Limpia los sparks viejos para no acumular DOM */
  setTimeout(() => {
    const old = touchSparks.querySelectorAll('.spark');
    old.forEach(s => {
      if (s.parentNode) s.parentNode.removeChild(s);
    });
  }, 1500);
}

/* ─── Eventos táctiles y de ratón ─────────────────── */
function handleTouchMove(e) {
  if (!experienceActive) return;
  const touches = e.changedTouches || [];
  for (let t of touches) {
    spawnSparks(t.clientX, t.clientY);
  }
}

function handleTouchStart(e) {
  if (!experienceActive) return;
  const touches = e.changedTouches || [];
  for (let t of touches) {
    spawnSparks(t.clientX, t.clientY);
  }
}

function handleMouseMove(e) {
  if (!experienceActive) return;
  spawnSparks(e.clientX, e.clientY);
}

/* Solo captura en el contenido principal para no interferir el splash */
document.addEventListener('touchstart', handleTouchStart, { passive: true });
document.addEventListener('touchmove',  handleTouchMove,  { passive: true });
document.addEventListener('mousemove',  handleMouseMove,  { passive: true });

/* ═══════════════════════════════════════════════════════
   VISIBILIDAD — Pausa/reanuda cuando la pestaña no está
═══════════════════════════════════════════════════════ */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    if (messageTimer) clearTimeout(messageTimer);
  } else {
    if (experienceActive) {
      lastTime = 0;
      animFrameId = requestAnimationFrame(renderLoop);
      /* Retoma mensajes */
      const pause = 800;
      messageTimer = setTimeout(() => {
        msgAnimating = false;
        showMessage(currentMsgIndex);
      }, pause);
    }
  }
});

/* ═══════════════════════════════════════════════════════
   RESIZE — Ajusta sin recargar la experiencia
═══════════════════════════════════════════════════════ */
let resizeDebounce;
window.addEventListener('resize', () => {
  clearTimeout(resizeDebounce);
  resizeDebounce = setTimeout(() => {
    resizeCanvas();
  }, 200);
});
