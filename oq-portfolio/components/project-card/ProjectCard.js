// === TARJETA DE PROYECTO EN LA PÁGINA PRINCIPAL ===
// Usa `thumbnail` (URL de imagen/portada de Supabase o local) y, si hay un video en `sections[].media`
// con `type: "video"`, toma `src` para la vista previa en video.
import { safeText } from '../../utils/helpers.js';
import { triggerCursorSkateExit } from '../graffiti-cursor/GraffitiCursor.js';

export function projectCard(project, index) {
  const bg = project.theme?.background || '#1E348C';
  const color = project.theme?.text || '#FFFFFF';
  const videoMedia = (project.sections || [])
    .flatMap(s => s.media || [])
    .find(m => m.type === 'video');

  const mediaEl = videoMedia
    ? `<video src="${safeText(videoMedia.src)}" poster="${safeText(project.thumbnail || 'assets/images/project-character.svg')}" muted loop playsinline preload="metadata"></video>`
    : `<img src="${safeText(project.thumbnail || 'assets/images/project-character.svg')}" alt="${safeText(project.title)} preview" loading="lazy">`;

  const clipId = `project-bend-clip-${index}`;

  return `<article class="project-showcase-item reveal" tabindex="0" role="link" aria-label="Open ${safeText(project.title)}" data-project-id="${safeText(project.id)}" data-project-index="${index}" style="--card-bg:${bg};--card-text:${color}">
    <svg class="fold-svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="${clipId}" clipPathUnits="objectBoundingBox">
          <path d="M 0,0 L 1,0 L 1,1 L 0,1 Z"></path>
        </clipPath>
      </defs>
    </svg>

    <div class="project-side-info">
      <span class="project-side-title">${safeText(project.title)}</span>
      <span class="project-side-sub">${safeText(project.subtitle || project.category || '')}, 2026</span>
      <div class="project-side-tags">
        ${(project.tools || []).slice(0, 3).map(tool => `<span>${safeText(tool)}</span>`).join('')}
      </div>
    </div>

    <div class="project-media-stage">
      <div class="project-media-frame" style="clip-path:url(#${clipId})">
        ${mediaEl}
        <div class="project-frame-overlay"></div>
        <div class="project-fold-shade" aria-hidden="true"></div>
        <div class="project-fold-crease" aria-hidden="true"></div>
        <span class="project-frame-arrow" aria-hidden="true">↗</span>
      </div>

      <div class="project-breakout-title" aria-hidden="true">
        <span class="project-breakout-index">${String(index + 1).padStart(4, '0')}<i class="index-line"></i></span>
        <h3>${safeText(project.title).toUpperCase()}</h3>
      </div>
    </div>
  </article>`;
}

export function bindProjectCards(root, projects) {
  const cards = [...root.querySelectorAll('[data-project-id]')];
  const linesContainer = document.querySelector('#project-scroll-lines');

  if (linesContainer && projects.length) {
    linesContainer.innerHTML = projects
      .map(
        (p, idx) =>
          `<button type="button" class="scroll-line-btn ${idx === 0 ? 'active' : ''}" data-target-index="${idx}" aria-label="Jump to ${safeText(p.title)}" title="${safeText(p.title)}"><span class="scroll-line-bar"></span></button>`
      )
      .join('');

    linesContainer.querySelectorAll('.scroll-line-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.targetIndex);
        cards[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  cards.forEach(card => {
    const open = () => {
      const id = card.dataset.projectId;
      const targetUrl = `pages/project/project.html?id=${encodeURIComponent(id)}`;
      const started = triggerCursorSkateExit(() => {
        window.location.href = targetUrl;
      });
      if (!started) {
        window.location.href = targetUrl;
      }
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });

    const frame = card.querySelector('.project-media-frame');
    const vid = card.querySelector('video');
    if (vid && frame) {
      frame.addEventListener('mouseenter', () => vid.play().catch(() => {}));
      frame.addEventListener('mouseleave', () => vid.pause());
    }
  });

  // Curved sheet-folding deformation ONLY when cards exit the top or bottom edges of the screen
  const lineBtns = [...document.querySelectorAll('.scroll-line-btn')];
  let ticking = false;

  const updateScrollEffects = () => {
    const vh = window.innerHeight;
    const viewportCenter = vh * 0.5;
    let closestIdx = 0;
    let minDistance = Infinity;

    cards.forEach((card, idx) => {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.top + rect.height * 0.5;
      const dist = Math.abs(cardCenter - viewportCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }

      // Subtle, low-profile curved sheet bend only right at the top or bottom viewport edges
      const topExit = Math.max(0, Math.min(1, (65 - rect.top) / (rect.height * 0.95)));
      const bottomExit = Math.max(0, Math.min(1, (rect.bottom - (vh - 45)) / (rect.height * 0.95)));

      const exitAmount = Math.max(topExit, bottomExit);
      const easeFold = exitAmount * exitAmount * (3 - 2 * exitAmount); // smoothstep

      const mediaFrame = card.querySelector('.project-media-frame');
      const clipPathEl = card.querySelector(`#project-bend-clip-${idx} path`);

      if (mediaFrame && clipPathEl) {
        if (topExit >= bottomExit && topExit > 0.005) {
          mediaFrame.style.transformOrigin = '50% 100%';
          const rx = -(easeFold * 8.5).toFixed(2);
          const scaleY = (1 - easeFold * 0.025).toFixed(4);
          const pinchX = +(easeFold * 0.024).toFixed(4);
          const dipY = +(easeFold * 0.045).toFixed(4);
          const sideBow = +(easeFold * 0.011).toFixed(4);

          mediaFrame.style.transform = `perspective(1350px) rotateX(${rx}deg) scaleY(${scaleY})`;
          const d = [
            `M ${pinchX},${dipY}`,
            `Q 0.5,${(dipY * 1.4).toFixed(4)} ${(1 - pinchX).toFixed(4)},${dipY}`,
            `Q ${(1 - sideBow).toFixed(4)},0.48 1,1`,
            `L 0,1`,
            `Q ${sideBow},0.48 ${pinchX},${dipY}`,
            `Z`
          ].join(' ');
          clipPathEl.setAttribute('d', d);
          card.style.setProperty('--crease-pos', `${(22 + easeFold * 20).toFixed(1)}%`);
        } else if (bottomExit > 0.005) {
          mediaFrame.style.transformOrigin = '50% 0%';
          const rx = (easeFold * 8.5).toFixed(2);
          const scaleY = (1 - easeFold * 0.025).toFixed(4);
          const pinchX = +(easeFold * 0.024).toFixed(4);
          const liftY = +(1 - easeFold * 0.045).toFixed(4);
          const sideBow = +(easeFold * 0.011).toFixed(4);

          mediaFrame.style.transform = `perspective(1350px) rotateX(${rx}deg) scaleY(${scaleY})`;
          const d = [
            `M 0,0`,
            `L 1,0`,
            `Q ${(1 - sideBow).toFixed(4)},0.52 ${(1 - pinchX).toFixed(4)},${liftY}`,
            `Q 0.5,${(1 - easeFold * 0.065).toFixed(4)} ${pinchX},${liftY}`,
            `Q ${sideBow},0.52 0,0`,
            `Z`
          ].join(' ');
          clipPathEl.setAttribute('d', d);
          card.style.setProperty('--crease-pos', `${(78 - easeFold * 20).toFixed(1)}%`);
        } else {
          mediaFrame.style.transformOrigin = '50% 50%';
          mediaFrame.style.transform = 'perspective(1350px) rotateX(0deg) scaleY(1)';
          clipPathEl.setAttribute('d', 'M 0,0 L 1,0 L 1,1 L 0,1 Z');
          card.style.setProperty('--crease-pos', '50%');
        }
      }

      card.style.setProperty('--fold-shade', (easeFold * 0.22).toFixed(3));
      card.style.opacity = (1 - easeFold * 0.1).toFixed(3);
      card.classList.toggle('is-centered', exitAmount < 0.08 && dist < vh * 0.32);

      const vid = card.querySelector('video');
      if (vid) {
        if (exitAmount < 0.2 && dist < vh * 0.42 && vid.paused) vid.play().catch(() => {});
        else if ((exitAmount >= 0.35 || dist >= vh * 0.5) && !vid.paused) vid.pause();
      }
    });

    lineBtns.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === closestIdx);
    });

    ticking = false;
  };

  const onScroll = () => {
    if (!ticking) {
      requestAnimationFrame(updateScrollEffects);
      ticking = true;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateScrollEffects();
}
