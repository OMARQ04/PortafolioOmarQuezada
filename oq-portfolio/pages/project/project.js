// === VISTA INTERNA HORIZONTAL DE CADA PROYECTO (project.html) ===
// Renderiza las secciones del proyecto (Intro, Overview, Showcase, Breakdown, Technical Details, Credits, Next Project)
// usando las rutas/URLs de imágenes y videos configuradas en `data/projects.json` (ej. URLs de Supabase).
import { initGraffitiCursor, triggerCursorSkateExit } from '../../components/graffiti-cursor/GraffitiCursor.js';
import { getProjectById, getProjects } from '../../services/projectService.js';
import { renderMedia } from '../../components/media/MediaViewer.js';
import { initSectionProgress } from '../../components/section-progress/SectionProgress.js';
import { safeText } from '../../utils/helpers.js';

const labels = {
  hero: 'Intro',
  overview: 'Overview',
  showcase: 'Showcase',
  breakdown: 'Breakdown',
  technical: 'Technical Details',
  credits: 'Credits',
  next: 'Next Project'
};

// Balanced low-glare slate-blue & deep navy palette per topic (no blinding pure white jumps)
const COHESIVE_PALETTE = [
  { bg: '#081136', fg: '#ffffff' }, // Deep Navy
  { bg: '#18328f', fg: '#ffffff' }, // Portfolio Cobalt
  { bg: '#0d1c54', fg: '#eef3ff' }, // Midnight Indigo
  { bg: '#2347c5', fg: '#ffffff' }, // Vivid Royal Blue
  { bg: '#050b24', fg: '#ffffff' }  // Darkest Void Navy
];

function getTopicTheme(type, project, sectionIndex = 0) {
  const brandBg = project.theme?.background || '#18328f';
  const brandText = project.theme?.text || '#FFFFFF';
  if (type === 'hero') return { bg: brandBg, fg: brandText };
  if (type === 'next') {
    const nextBg = brandBg !== '#050b24' ? '#050b24' : '#18328f';
    return { bg: nextBg, fg: '#ffffff' };
  }
  // Pick a cohesive palette tone that differs from the hero color and never repeats consecutively
  const filtered = COHESIVE_PALETTE.filter(t => t.bg.toLowerCase() !== brandBg.toLowerCase());
  const pool = filtered.length >= 2 ? filtered : COHESIVE_PALETTE;
  const candidate = pool[sectionIndex % pool.length];
  return candidate;
}

const query = new URLSearchParams(window.location.search);
const id = query.get('id');
const root = document.querySelector('#project-detail');

function renderTopicPanel(section, project, sectionIndex = 0) {
  const type = section.type;
  const panelId = `${type}-section`;
  const theme = getTopicTheme(type, project, sectionIndex);
  let inner = '';

  if (type === 'overview') {
    inner = `<p class="overview-text">${safeText(section.description || project.description || '')}</p>
      <div class="project-meta" style="margin-top:26px">${(project.tools || []).map(tool => `<span>${safeText(tool)}</span>`).join('')}</div>`;
  } else if (type === 'showcase' || type === 'breakdown') {
    inner = `<div class="media-strip">${renderMedia(section.media || [])}</div>`;
  } else if (type === 'technical') {
    inner = `<div class="tech-strip">${(section.content || []).map(item => `<article class="tech-card"><h3>${safeText(item.heading || '')}</h3><p>${safeText(item.body || '')}</p></article>`).join('')}</div>`;
  } else if (type === 'credits') {
    inner = `<div class="credit-list">${(section.content || []).map(item => `<article class="credit-card"><h3>${safeText(item.heading || '')}</h3><p>${safeText(item.body || '')}</p></article>`).join('')}</div>`;
  }

  return `<section id="${panelId}" class="h-panel topic-${type}" data-topic-label="${safeText(labels[type] || type)}" data-bg="${theme.bg}" data-fg="${theme.fg}">
    <div class="topic-watermark">${safeText(labels[type] || type)}</div>
    <div class="topic-inner">
      <span class="project-meta">${String(project.id).toUpperCase()} / ${safeText(labels[type] || type)}</span>
      <h2>${safeText(section.title || labels[type] || type)}</h2>
      ${inner}
    </div>
  </section>`;
}

function heroMarkup(project) {
  const heroMedia = project.thumbnail
    ? `<img src="../../${safeText(project.thumbnail)}" alt="${safeText(project.title)} project cover">`
    : '';
  const theme = getTopicTheme('hero', project);

  return `<section id="hero-section" class="h-panel project-hero" data-topic-label="Intro" data-bg="${theme.bg}" data-fg="${theme.fg}">
    <div class="hero-col-left">
      <div class="project-meta"><span>PROJECT / ${safeText(project.category || '')}</span><span>${safeText(project.role || '')}</span></div>
      <h1>${safeText(project.title).split(' ').map(word => `<span>${word}</span>`).join('')}</h1>
      <div class="hero-hero-bottom-row">
        <div class="project-meta">${(project.tools || []).map(t => `<span>${safeText(t)}</span>`).join('')}</div>
        <div class="horizontal-scroll-cue" aria-label="Scroll horizontally to the right">
          <span class="cue-text">SCROLL</span>
          <span class="cue-arrow" aria-hidden="true">→</span>
        </div>
      </div>
    </div>
    <div class="hero-col-right">
      <div class="hero-media">${heroMedia}</div>
    </div>
  </section>`;
}

function nextProjectMarkup(next) {
  const theme = getTopicTheme('next', next);
  return `<section id="next-section" class="h-panel next-project" data-topic-label="Next Project" data-bg="${theme.bg}" data-fg="${theme.fg}">
    <div class="next-project-main">
      <div>
        <span class="project-meta">NEXT CASE STUDY</span>
        <h2>${safeText(next.title)}</h2>
      </div>
      <a class="next-project-cta" href="project.html?id=${encodeURIComponent(next.id)}">VIEW NEXT PROJECT ↗</a>
    </div>
  </section>`;
}

// Run solid-color entry splash emphasizing the project cover & title before revealing the page
function playEntrySplash(project) {
  const splash = document.querySelector('#project-entry-splash');
  const mediaBox = document.querySelector('#entry-media-box');
  const titleEl = document.querySelector('#entry-display-title');
  const counterEl = document.querySelector('#entry-counter');
  const theme = getTopicTheme('hero', project);

  document.documentElement.style.setProperty('--active-bg', theme.bg);
  document.documentElement.style.setProperty('--active-fg', theme.fg);

  if (!splash) {
    document.body.classList.remove('entry-active');
    return Promise.resolve();
  }

  splash.style.background = theme.bg;
  splash.style.color = theme.fg;

  if (mediaBox && project.thumbnail) {
    mediaBox.innerHTML = `<img src="../../${safeText(project.thumbnail)}" alt="${safeText(project.title)} preview">`;
  }

  if (titleEl) {
    const words = safeText(project.title).split(' ');
    titleEl.innerHTML = words
      .map((w, i) => (i === 0 && words.length > 1 ? `<span class="italic-word">${w}</span>` : `<span>${w}</span>`))
      .join(' ');
  }

  requestAnimationFrame(() => splash.classList.add('is-ready'));

  return new Promise(resolve => {
    const duration = 1150;
    const start = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      const val = Math.round(progress * 100);
      if (counterEl) counterEl.textContent = String(val).padStart(2, '0');
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          document.body.classList.remove('entry-active');
          splash.classList.add('is-leaving');
          setTimeout(() => {
            splash.remove();
            resolve();
          }, 650);
        }, 260);
      }
    };
    requestAnimationFrame(tick);
  });
}

async function init() {
  try {
    const project = await getProjectById(id);
    const projects = await getProjects();
    if (!project) {
      document.body.classList.remove('entry-active');
      document.querySelector('#project-entry-splash')?.remove();
      root.innerHTML = `<section class="h-panel detail-404"><div><h1>PROJECT NOT FOUND</h1><a href="../../index.html#projects">← Return to projects</a></div></section>`;
      return;
    }

    document.title = `${project.title} — OQ Portfolio`;
    const sections = project.sections || [];
    const currentIndex = projects.findIndex(p => p.id === project.id);
    const next = projects[(currentIndex + 1) % projects.length];

    root.innerHTML =
      heroMarkup(project) +
      sections.map((section, idx) => renderTopicPanel(section, project, idx)).join('') +
      nextProjectMarkup(next);

        const renderedPanels = [...root.querySelectorAll('.h-panel')];
    for (let i = 1; i < renderedPanels.length; i++) {
      const prevBg = renderedPanels[i - 1].dataset.bg;
      const currBg = renderedPanels[i].dataset.bg;
      if (prevBg && currBg && prevBg.toLowerCase() === currBg.toLowerCase()) {
        const alt = COHESIVE_PALETTE.find(
          t => t.bg.toLowerCase() !== prevBg.toLowerCase() &&
            (!renderedPanels[i + 1] || t.bg.toLowerCase() !== renderedPanels[i + 1].dataset.bg?.toLowerCase())
        ) || COHESIVE_PALETTE[(i + 1) % COHESIVE_PALETTE.length];
        renderedPanels[i].dataset.bg = alt.bg;
        renderedPanels[i].dataset.fg = alt.fg;
      }
    }
    const allPanelIds = ['hero-section', ...sections.map(s => `${s.type}-section`), 'next-section'];
    initSectionProgress(allPanelIds);
    initGraffitiCursor();

    // Al volver a la página principal desde un proyecto, patina hacia la izquierda (-1)
    document.querySelectorAll('.detail-brand, .back-link').forEach(link => {
      link.addEventListener('click', e => {
        const href = link.getAttribute('href');
        if (!href) return;
        e.preventDefault();
        const started = triggerCursorSkateExit(() => {
          window.location.href = href;
        }, -1);
        if (!started) {
          window.location.href = href;
        }
      });
    });

    await playEntrySplash(project);
  } catch (err) {
    console.error(err);
    document.body.classList.remove('entry-active');
    document.querySelector('#project-entry-splash')?.remove();
    root.innerHTML = '<p class="detail-loading">Unable to load this project. Please open the portfolio through a local web server.</p>';
  }
}
init();
