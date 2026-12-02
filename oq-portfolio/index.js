// === CONTROLADOR PRINCIPAL DE LA PÁGINA DE INICIO (index.html) ===
// Carga datos de perfil y proyectos, inicializa navegación, cursor animado, marquesina y animaciones.
import { initGraffitiCursor } from './components/graffiti-cursor/GraffitiCursor.js';
import { getProjects } from './services/projectService.js';
import { getProfile } from './services/profileService.js';
import { runLoader } from './components/loader/Loader.js';
import { initNavbar } from './components/navbar/Navbar.js';
import { renderMarquee } from './components/marquee/Marquee.js';
import { projectCard, bindProjectCards } from './components/project-card/ProjectCard.js';
import { revealOnScroll } from './utils/animation.js';
import { initContactForm } from './components/contact-form/ContactForm.js';

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);
window.addEventListener('beforeunload', () => {
  window.scrollTo(0, 0);
});

async function init() {
  window.scrollTo(0, 0);
  try {
    const [profile, projects] = await Promise.all([getProfile(), getProjects()]);
    const availEl = document.querySelector('#availability');
    if (availEl) {
      availEl.textContent = profile.availability || 'AVAILABLE FOR OPPORTUNITIES';
      if (profile.email) availEl.href = `mailto:${profile.email}`;
    }
    document.querySelector('#hero-subtitle').textContent = profile.subtitle || profile.role || '';
    document.querySelector('#hero-bio').textContent = profile.heroBio || '';
    document.querySelector('#about-copy').textContent = profile.about || '';
    document.querySelector('#about-email').textContent = `${profile.email || 'Contact'} ↗`;
    document.querySelector('#about-email').href = `mailto:${profile.email || ''}`;
    // El enlace de contacto en el menú navega directo al formulario Web3Forms
    document.querySelector('#about-tags').innerHTML = (profile.tags || []).map(tag => `<span>${tag}</span>`).join('');
    initNavbar(profile);
    initContactForm(profile);
    initGraffitiCursor();
    renderMarquee(profile.tags || ['RIGGING','TECHNICAL ART','TOOLS','ANIMATION']);
    const grid = document.querySelector('#project-grid');
    grid.innerHTML = projects.map(projectCard).join('');
    const countStr = String(projects.length).padStart(2, '0');
    document.querySelector('#project-count').textContent = `${countStr} PROJECTS`;
    const badge = document.querySelector('#header-project-badge');
    if (badge) badge.textContent = countStr;
    bindProjectCards(grid, projects);
    document.querySelector('#year').textContent = new Date().getFullYear();
    const menuYear = document.querySelector('#menu-year');
    if (menuYear) menuYear.textContent = new Date().getFullYear();

    const profileLink = document.querySelector('#hero-profile-link');
    if (profileLink) {
      profileLink.addEventListener('click', e => {
        const endTarget = document.querySelector('#about-end') || document.querySelector('#about');
        if (endTarget) {
          e.preventDefault();
          endTarget.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      });
    }

    await runLoader();
    window.scrollTo(0, 0);
    revealOnScroll();
  } catch (error) {
    console.error('Portfolio startup failed:', error);
    document.querySelector('#loader')?.classList.add('is-hidden');
    document.querySelector('#intro')?.classList.add('is-hidden');
    document.body.classList.remove('intro-active');
    const grid = document.querySelector('#project-grid');
    if (grid) grid.innerHTML = '<p class="load-error">Could not load portfolio data. Run this site through a local web server and try again.</p>';
  }
}
init();
