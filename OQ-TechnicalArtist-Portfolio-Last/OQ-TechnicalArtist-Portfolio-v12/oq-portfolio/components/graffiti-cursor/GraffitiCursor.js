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
    zIndex: '85'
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

  let targetX = null;
  let targetY = null;
  let posX = null;
  let posY = null;
  let facing = 1; // 1 = right, -1 = left
  let runPhase = 0;
  let idleTime = 0;
  let hoverTargetEl = null;
  let lastTrailX = null;
  let lastTrailY = null;
  let lastTime = performance.now();

  const trailDots = [];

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

  window.addEventListener('mousemove', e => {
    const x = e.clientX;
    const y = e.clientY;
    const prevX = targetX;
    const prevY = targetY;

    targetX = x;
    targetY = y;
    idleTime = 0;

    if (posX === null) {
      posX = targetX - 18;
      posY = targetY + 14;
      lastTrailX = posX;
      lastTrailY = posY;
    }

    const hit = e.target instanceof Element ? e.target.closest(selectableSelector) : null;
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

  const drawStickRunner = (x, y, state, nowSec) => {
    const { phase, dir, speedRatio, wavingFront, eagerClick, clickPhase, onLight } = state;

    const primaryColor = onLight ? '#1e4aff' : '#b8ff00';
    const secondaryColor = onLight ? 'rgba(30, 74, 255, 0.68)' : 'rgba(184, 255, 0, 0.68)';

    // Front-facing greeting wave modeled after image_7baa65.png:
    // Raised arm goes outward-left with an elbow bend well clear of the head; other arm hangs down-right.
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

      // Head positioned cleanly above/right of the raised arm path (zero overlap)
      const headX = 1.6 + waveOsc * 0.35;
      const headY = shoulderY - 5.4;
      ctx.beginPath();
      ctx.arc(headX, headY, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Upright front-facing torso with subtle lean
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(shoulderX, shoulderY);
      ctx.stroke();

      // Straight-ish front-facing legs (matching image_7baa65.png)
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

      // Right arm (viewer's right, positive X) relaxed downward with a gentle elbow bend
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(shoulderX + 2.2, shoulderY + 0.6);
      ctx.lineTo(5.6, shoulderY + 5.8);
      ctx.lineTo(6.8, shoulderY + 11.4);
      ctx.stroke();

      // Left arm (viewer's left, negative X) raised outward & upward, bending at the elbow and waving cleanly to the left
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

    // Head
    const headX = shoulderX + 2.3 + (eagerClick ? 1.2 : 0);
    const headY = shoulderY - 5.2;
    ctx.beginPath();
    ctx.arc(headX, headY, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Torso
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
        // Reaching forward to click the selectable element with a crisp jab motion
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

        // Small click tap ring when poking forward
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

    // Back arm & back leg
    drawArm(oppStride, secondaryColor, false);
    drawLeg(oppStride, secondaryColor);

    // Front leg & front arm (reaches forward to click if cursor is still over a selectable element)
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

        // Leave a fast-fading dotted path ("caminito de linea punteada") behind the runner's feet
        if (lastTrailX === null || Math.hypot(posX - lastTrailX, posY - lastTrailY) >= 9) {
          const onLightTrail = isLightBackgroundAt(posX, posY + 4);
          addTrailDot(posX - facing * 4, posY + 4, onLightTrail);
          lastTrailX = posX;
          lastTrailY = posY;
        }
      }

      // Draw fast-fading dotted trail first
      for (let i = trailDots.length - 1; i >= 0; i--) {
        const dot = trailDots[i];
        dot.alpha -= dt * 2.55; // fades quickly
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

      const cursorStill = idleTime > 0.16 && dist < 4;
      const eagerClick = !isRunning && cursorStill && Boolean(hoverTargetEl);
      const wavingFront = !isRunning && cursorStill && !eagerClick;
      const clickPhase = eagerClick ? (idleTime - 0.16) * 8.5 : 0;
      const onLight = isLightBackgroundAt(posX, posY);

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

    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
}
