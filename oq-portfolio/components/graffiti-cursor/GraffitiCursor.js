// === PERSONAJE STICK-RUNNER INTERACTIVO QUE SIGUE AL CURSOR ===
// Incluye:
// - Carrera con estela punteada que adapta su color al fondo (verde lima o azul cobalto)
// - Saludo frontal al detenerse y gesto de clic sobre elementos interactivos
// - Animación de celebración saltando y alzando los brazos al enviar un mensaje (`triggerCursorCelebrate`)
// - Animación en patineta verde al abrir un proyecto (hacia la derecha, dir = 1) o regresar a inicio (hacia la izquierda, dir = -1)
// - Corazones flotantes al pasar el cursor encima de la foto principal o la foto secundaria

let celebrateUntil = 0;
let celebrateStart = 0;

let skateState = {
  active: false,
  startTime: 0,
  dir: 1, // 1 = derecha (ir a proyecto), -1 = izquierda (regresar a inicio)
  onDone: null
};

/**
 * Activa una breve celebración saltando y alzando ambos brazos (usada al enviar el formulario).
 */
export function triggerCursorCelebrate(durationMs = 2100) {
  const now = performance.now();
  celebrateStart = now;
  celebrateUntil = now + durationMs;
}

/**
 * Hace que el personaje se suba a una patineta verde y avance en `direction` (1 = derecha, -1 = izquierda)
 * antes de ejecutar `onDone`.
 */
export function triggerCursorSkateExit(onDone, direction = 1) {
  const normalizedDir = direction < 0 ? -1 : 1;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || 'ontouchstart' in window) {
    if (typeof onDone === 'function') onDone();
    return false;
  }
  if (skateState.active) return true;

  skateState.active = true;
  skateState.startTime = performance.now();
  skateState.dir = normalizedDir;
  skateState.onDone = typeof onDone === 'function' ? onDone : null;
  return true;
}

export function initGraffitiCursor() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || 'ontouchstart' in window) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'stick-runner-canvas';
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '120'
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const selectableSelector = [
    'a[href]',
    'button',
    '[role="button"]',
    '[role="link"]',
    'input',
    'select',
    'textarea',
    '[tabindex]:not([tabindex="-1"])',
    '.project-media-frame',
    '.menu-tile',
    '.status-pill-cta',
    '.header-badge',
    '.scroll-line-btn'
  ].join(',');

  const lovePhotoSelector = [
    '#hero-image',
    '.hero-portrait-media',
    '.hero-portrait-card',
    '.photo-secundaria',
    '.title-inline-placeholder'
  ].join(',');

  let targetX = null;
  let targetY = null;
  let posX = null;
  let posY = null;
  let facing = 1;
  let runPhase = 0;
  let idleTime = 0;
  let hoverTargetEl = null;
  let overLovePhoto = false;
  let heartSpawnTimer = 0;
  let lastTrailX = null;
  let lastTrailY = null;
  let lastTime = performance.now();

  const trailDots = [];
  const hearts = [];

  const parseRgb = str => {
    if (!str) return null;
    const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i);
    if (!m) return null;
    const a = m[4] !== undefined ? parseFloat(m[4]) : 1;
    if (a <= 0.08) return null;
    return { r: parseFloat(m[1]), g: parseFloat(m[2]), b: parseFloat(m[3]), a };
  };

  const isLightBackgroundAt = (x, y) => {
    const sampleY = Math.max(0, Math.min(window.innerHeight - 1, y - 8));
    const sampleX = Math.max(0, Math.min(window.innerWidth - 1, x));
    const stack = document.elementsFromPoint ? document.elementsFromPoint(sampleX, sampleY) : [];
    for (const el of stack) {
      if (el === canvas) continue;
      const cs = getComputedStyle(el);
      const bg = parseRgb(cs.backgroundColor);
      if (bg) {
        const lum = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b;
        if (lum > 185) return true;
        if (lum <= 185) return false;
      }
    }
    const bodyBg = parseRgb(getComputedStyle(document.body).backgroundColor);
    if (bodyBg) {
      return (0.2126 * bodyBg.r + 0.7152 * bodyBg.g + 0.0722 * bodyBg.b) > 185;
    }
    return false;
  };

  const spawnHeart = (x, y) => {
    hearts.push({
      x: x + (Math.random() - 0.5) * 16,
      y: y - 16 + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 26,
      vy: -(36 + Math.random() * 24),
      phase: Math.random() * Math.PI * 2,
      size: 6.5 + Math.random() * 3.5,
      alpha: 0.95
    });
  };

  const drawHeart = (x, y, size, alpha, tilt = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = '#ff3b7f';
    ctx.beginPath();
    const s = size * 0.55;
    ctx.moveTo(0, s * 0.75);
    ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 1.1, -s * 1.45, 0, -s * 0.55);
    ctx.bezierCurveTo(s * 1.1, -s * 1.45, s * 1.4, -s * 0.2, 0, s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  window.addEventListener('mousemove', e => {
    if (skateState.active) return;
    targetX = e.clientX;
    targetY = e.clientY;
    idleTime = 0;

    if (posX === null) {
      posX = targetX - 18;
      posY = targetY + 14;
      lastTrailX = posX;
      lastTrailY = posY;
    }

    const targetEl = e.target instanceof Element ? e.target : null;
    overLovePhoto = Boolean(targetEl && targetEl.closest(lovePhotoSelector));
    const hit = targetEl ? targetEl.closest(selectableSelector) : null;
    hoverTargetEl = hit || null;
  }, { passive: true });

  const addTrailDot = (x, y, onLight) => {
    trailDots.push({
      x,
      y,
      radius: 1.75,
      alpha: 0.78,
      onLight
    });
  };

  // === DIBUJO DE CELEBRACIÓN: SALTANDO Y ALZANDO LOS BRAZOS ===
  const drawCelebrationJump = (x, y, nowMs, onLight) => {
    const primaryColor = onLight ? '#1e4aff' : '#b8ff00';
    const accentColor = onLight ? '#081136' : '#ffffff';
    const elapsed = (nowMs - celebrateStart) / 1000;
    const jumpCycle = elapsed * 7.2;
    const jumpHeight = Math.abs(Math.sin(jumpCycle)) * 18;
    const waveArms = Math.sin(elapsed * 16) * 0.28;

    ctx.save();
    ctx.translate(x, y - jumpHeight);
    ctx.strokeStyle = primaryColor;
    ctx.fillStyle = primaryColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (jumpHeight > 11) {
      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.6;
      const sparks = [
        [-11, -24, -15, -28],
        [11, -24, 15, -28],
        [0, -27, 0, -32]
      ];
      sparks.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
      ctx.restore();
    }

    const hipX = 0;
    const hipY = 0;
    const shoulderX = 0;
    const shoulderY = -11.5;

    ctx.beginPath();
    ctx.arc(0, shoulderY - 5.4, 3.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    ctx.lineWidth = 2.35;
    ctx.beginPath();
    ctx.moveTo(-1.5, shoulderY + 0.5);
    ctx.lineTo(-6.2, shoulderY - 5.2 + waveArms * 3);
    ctx.lineTo(-9.2, shoulderY - 10.5 - waveArms * 3);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1.5, shoulderY + 0.5);
    ctx.lineTo(6.2, shoulderY - 5.2 - waveArms * 3);
    ctx.lineTo(9.2, shoulderY - 10.5 + waveArms * 3);
    ctx.stroke();

    const legSpread = 0.25 + (jumpHeight / 18) * 0.45;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-1, hipY);
    ctx.lineTo(-3.5 - legSpread * 4, 6.2);
    ctx.lineTo(-4.8 - legSpread * 5, 11.8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1, hipY);
    ctx.lineTo(3.5 + legSpread * 4, 6.2);
    ctx.lineTo(4.8 + legSpread * 5, 11.8);
    ctx.stroke();

    ctx.restore();
  };

  // === DIBUJO DE TRANSICIÓN EN PATINETA VERDE (PERSONAJE Y PATINETA VERDES) ===
  const drawGreenSkateRider = (x, y, dir, progress, nowSec) => {
    const greenBoard = '#9eff00';
    const greenCharacter = '#b8ff00';
    const wheelGreen = '#39d353';

    // 0..0.24 salta a la tabla; 0.24..1 patina con ligero ollie/inclinación en dirección `dir`
    const mountT = Math.min(1, progress / 0.24);
    const rideT = Math.max(0, (progress - 0.24) / 0.76);
    const ollieLift = rideT > 0 ? Math.sin(Math.min(1, rideT * 2.4) * Math.PI) * 5.5 : 0;
    const tilt = rideT > 0 ? -0.14 : 0;

    ctx.save();
    ctx.translate(x, y - ollieLift);
    ctx.scale(dir, 1);
    ctx.rotate(tilt);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // --- PATINETA VERDE ---
    const deckY = 8.5;
    const backWheelX = -8.5;
    const frontWheelX = 8.5;
    const wheelY = deckY + 3.4;
    const wheelR = 2.4;

    ctx.strokeStyle = greenBoard;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12.5, deckY - 1.4);
    ctx.quadraticCurveTo(0, deckY + 0.6, 12.5, deckY - 1.4);
    ctx.stroke();

    // Ruedas verdes
    ctx.fillStyle = wheelGreen;
    ctx.strokeStyle = greenBoard;
    ctx.lineWidth = 1.4;
    [backWheelX, frontWheelX].forEach(wx => {
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // --- PERSONAJE VERDE SOBRE LA PATINETA ---
    const hopOffset = (1 - mountT) * -11;
    const hipX = -0.5;
    const hipY = -0.5 + hopOffset;
    const shoulderX = 2.2;
    const shoulderY = -10.5 + hopOffset;

    ctx.strokeStyle = greenCharacter;
    ctx.fillStyle = greenCharacter;

    // Cabeza
    ctx.beginPath();
    ctx.arc(shoulderX + 1.8, shoulderY - 4.8, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Piernas flexionadas sobre la tabla
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(4.2, 3.8 + hopOffset * 0.4);
    ctx.lineTo(6.5, deckY - 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(-4.6, 3.5 + hopOffset * 0.4);
    ctx.lineTo(-6.8, deckY - 1.5);
    ctx.stroke();

    // Brazos abiertos para mantener el equilibrio al patinar
    const balanceWave = Math.sin(nowSec * 14) * 1.6;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY + 1);
    ctx.lineTo(shoulderX + 6.5, shoulderY - 1.5 + balanceWave);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY + 1);
    ctx.lineTo(shoulderX - 6.8, shoulderY - 0.8 - balanceWave);
    ctx.stroke();

    ctx.restore();
  };

  const drawStickRunner = (x, y, state, nowSec) => {
    const { phase, dir, speedRatio, wavingFront, eagerClick, clickPhase, onLight } = state;

    const primaryColor = onLight ? '#1e4aff' : '#b8ff00';
    const secondaryColor = onLight ? 'rgba(30, 74, 255, 0.68)' : 'rgba(184, 255, 0, 0.68)';

    if (wavingFront) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = primaryColor;
      ctx.fillStyle = primaryColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const waveOsc = Math.sin(nowSec * 8.5);
      const hipX = 0;
      const hipY = 0;
      const shoulderX = 0.4;
      const shoulderY = -11.5;

      const headX = 1.6 + waveOsc * 0.35;
      const headY = shoulderY - 5.4;
      ctx.beginPath();
      ctx.arc(headX, headY, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(shoulderX, shoulderY);
      ctx.stroke();

      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hipX - 1.2, hipY);
      ctx.lineTo(-2.4, 6.2);
      ctx.lineTo(-2.8, 12.6);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(hipX + 1.2, hipY);
      ctx.lineTo(2.4, 6.2);
      ctx.lineTo(2.8, 12.6);
      ctx.stroke();

      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(shoulderX + 2.2, shoulderY + 0.6);
      ctx.lineTo(5.6, shoulderY + 5.8);
      ctx.lineTo(6.8, shoulderY + 11.4);
      ctx.stroke();

      const raiseShoulderX = shoulderX - 2.2;
      const raiseShoulderY = shoulderY + 0.6;
      const elbowX = raiseShoulderX - 4.4;
      const elbowY = raiseShoulderY - 2.2 + waveOsc * 0.8;
      const waveAngle = -0.28 + waveOsc * 0.24;
      const handX = elbowX + Math.sin(waveAngle) * 6.8;
      const handY = elbowY - Math.cos(waveAngle) * 6.8;

      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ctx.moveTo(raiseShoulderX, raiseShoulderY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);

    ctx.strokeStyle = primaryColor;
    ctx.fillStyle = primaryColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const isRunning = speedRatio > 0.06;
    const bob = isRunning ? Math.abs(Math.sin(phase)) * 2.3 : 0;

    ctx.translate(0, -bob);

    const lean = isRunning ? 0.22 + speedRatio * 0.11 : eagerClick ? 0.26 : 0.1;

    const hipX = 0;
    const hipY = 0;
    const torsoLen = 11;
    const shoulderX = Math.sin(lean) * torsoLen;
    const shoulderY = -Math.cos(lean) * torsoLen;

    const headX = shoulderX + 2.3 + (eagerClick ? 1.2 : 0);
    const headY = shoulderY - 5.2;
    ctx.beginPath();
    ctx.arc(headX, headY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    const stride = isRunning ? Math.sin(phase) : eagerClick ? 0.18 : 0.85;
    const oppStride = isRunning ? Math.sin(phase + Math.PI) : eagerClick ? -0.22 : -0.85;

    const drawLeg = (swing, strokeCol) => {
      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.3;
      const thighAngle = swing * 0.78 + 0.15;
      const kneeX = hipX + Math.sin(thighAngle) * 7.2;
      const kneeY = hipY + Math.cos(thighAngle) * 7.2;

      const kneeBend = swing > 0 ? 0.55 + swing * 0.45 : 0.35 + Math.abs(swing) * 0.7;
      const shinAngle = thighAngle - kneeBend;
      const ankleX = kneeX + Math.sin(shinAngle) * 6.8;
      const ankleY = kneeY + Math.cos(shinAngle) * 6.8;

      const footAngle = shinAngle + 1.35;
      const toeX = ankleX + Math.sin(footAngle) * 2.5;
      const toeY = ankleY + Math.cos(footAngle) * 2.5;

      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(ankleX, ankleY);
      ctx.lineTo(toeX, toeY);
      ctx.stroke();
      ctx.restore();
    };

    const drawArm = (swing, strokeCol, isReachingClick = false) => {
      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.15;

      if (isReachingClick) {
        const poke = Math.max(0, Math.sin(clickPhase));
        const reachX = shoulderX + 7.5 + poke * 5.2;
        const reachY = shoulderY + 1.2 - poke * 2.2;
        const elbowX = shoulderX + 3.2;
        const elbowY = shoulderY + 3.5;

        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.lineTo(elbowX, elbowY);
        ctx.lineTo(reachX, reachY);
        ctx.stroke();

        if (poke > 0.65) {
          ctx.save();
          ctx.globalAlpha = (poke - 0.65) * 2.2;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(reachX + 2.2, reachY, 2.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        return;
      }

      const upperAngle = swing * 0.85 - 0.1;
      const elbowX = shoulderX + Math.sin(upperAngle) * 5.6;
      const elbowY = shoulderY + Math.cos(upperAngle) * 5.6;

      const forearmAngle = upperAngle + (swing > 0 ? 1.45 : 1.05);
      const handX = elbowX + Math.sin(forearmAngle) * 5.2;
      const handY = elbowY + Math.cos(forearmAngle) * 5.2;

      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();
      ctx.restore();
    };

    drawArm(oppStride, secondaryColor, false);
    drawLeg(oppStride, secondaryColor);
    drawLeg(stride, primaryColor);
    drawArm(stride, primaryColor, eagerClick);

    ctx.restore();
  };

  const render = now => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    const nowSec = now / 1000;
    lastTime = now;
    idleTime += dt;

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // 1. Modo salida en patineta verde (derecha al abrir proyecto, izquierda al regresar a inicio)
    if (skateState.active) {
      if (posX === null) {
        posX = window.innerWidth * 0.5;
        posY = window.innerHeight * 0.55;
      }
      const totalDuration = 720; // ms
      const elapsedMs = now - skateState.startTime;
      const progress = Math.min(1, elapsedMs / totalDuration);
      const dir = skateState.dir;

      if (progress > 0.2) {
        const accel = Math.pow((progress - 0.2) / 0.8, 1.75);
        posX += dir * (380 + accel * 1550) * dt;
      }

      const onLight = isLightBackgroundAt(posX, posY);
      drawGreenSkateRider(posX, posY, dir, progress, nowSec, onLight);

      const exitedScreen = dir > 0 ? posX > window.innerWidth + 80 : posX < -80;
      if (progress >= 1 || exitedScreen) {
        const cb = skateState.onDone;
        skateState.active = false;
        skateState.onDone = null;
        if (cb) cb();
        return;
      }

      requestAnimationFrame(render);
      return;
    }

    // 2. Comportamiento normal + celebración + corazones en foto principal / foto secundaria
    if (posX !== null && targetX !== null) {
      const goalX = targetX - facing * 16;
      const goalY = targetY + 14;
      const dx = goalX - posX;
      const dy = goalY - posY;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(targetX - posX) > 4) {
        facing = targetX >= posX ? 1 : -1;
      }

      const followRate = 1 - Math.exp(-10.5 * dt);
      posX += dx * followRate;
      posY += dy * followRate;

      const speedRatio = Math.min(1, dist / 45);
      const isRunning = speedRatio > 0.06;

      if (isRunning) {
        runPhase += (7 + speedRatio * 14) * dt;

        if (lastTrailX === null || Math.hypot(posX - lastTrailX, posY - lastTrailY) >= 9) {
          const onLightTrail = isLightBackgroundAt(posX, posY + 4);
          addTrailDot(posX - facing * 4, posY + 4, onLightTrail);
          lastTrailX = posX;
          lastTrailY = posY;
        }
      }

      for (let i = trailDots.length - 1; i >= 0; i--) {
        const dot = trailDots[i];
        dot.alpha -= dt * 2.55;
        if (dot.alpha <= 0.02) {
          trailDots.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.fillStyle = dot.onLight
          ? `rgba(30, 74, 255, ${dot.alpha.toFixed(3)})`
          : `rgba(184, 255, 0, ${dot.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Lanzar corazones cuando el cursor está sobre fotoprincipal o fotosecundaria
      if (overLovePhoto) {
        heartSpawnTimer += dt;
        if (heartSpawnTimer >= 0.24) {
          heartSpawnTimer = 0;
          spawnHeart(posX, posY - 12);
        }
      } else {
        heartSpawnTimer = 0.2;
      }

      const onLight = isLightBackgroundAt(posX, posY);

      if (now < celebrateUntil && !isRunning) {
        drawCelebrationJump(posX, posY, now, onLight);
      } else {
        const cursorStill = idleTime > 0.16 && dist < 4;
        const eagerClick = !isRunning && cursorStill && Boolean(hoverTargetEl);
        const wavingFront = !isRunning && cursorStill && !eagerClick;
        const clickPhase = eagerClick ? (idleTime - 0.16) * 8.5 : 0;

        drawStickRunner(posX, posY, {
          phase: runPhase,
          dir: facing,
          speedRatio,
          wavingFront,
          eagerClick,
          clickPhase,
          onLight
        }, nowSec);
      }

      // Actualizar y dibujar corazones flotantes
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.phase += dt * 5.2;
        h.x += (h.vx + Math.cos(h.phase) * 18) * dt;
        h.y += h.vy * dt;
        h.alpha -= dt * 0.95;
        if (h.alpha <= 0.02) {
          hearts.splice(i, 1);
          continue;
        }
        drawHeart(h.x, h.y, h.size, h.alpha, Math.sin(h.phase) * 0.22);
      }
    }

    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
}
