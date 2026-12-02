export function initSectionProgress(sectionIds) {
  const track = document.querySelector('#project-detail');
  const panels = sectionIds.map(id => document.getElementById(id)).filter(Boolean);
  const bar = document.querySelector('#reading-progress-fill');
  const pctText = document.querySelector('#reading-progress-text');
  const topicLabel = document.querySelector('#active-topic-label');
  if (!track || !panels.length) return;

  const update = () => {
    const center = track.scrollLeft + track.clientWidth * 0.45;
    let activeIndex = 0;
    panels.forEach((panel, i) => {
      if (panel.offsetLeft <= center) activeIndex = i;
    });

    const activePanel = panels[activeIndex];
    if (activePanel) {
      const bg = activePanel.dataset.bg;
      const fg = activePanel.dataset.fg;
      if (bg) document.documentElement.style.setProperty('--active-bg', bg);
      if (fg) document.documentElement.style.setProperty('--active-fg', fg);
      if (topicLabel) {
        const num = String(activeIndex + 1).padStart(2, '0');
        const label = (activePanel.dataset.topicLabel || '').toUpperCase();
        topicLabel.textContent = `${num} / ${label}`;
      }
    }

    const max = track.scrollWidth - track.clientWidth;
    const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((track.scrollLeft / max) * 100))) : 0;
    if (bar) bar.style.width = `${pct}%`;
    if (pctText) pctText.textContent = `${String(pct).padStart(2, '0')}%`;
  };

  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });

  // Convert vertical mouse wheel movement anywhere on the page into smooth horizontal track scrolling
  window.addEventListener(
    'wheel',
    event => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        track.scrollBy({ left: event.deltaY * 1.2, behavior: 'auto' });
      }
    },
    { passive: false }
  );

  document.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      track.scrollBy({ left: window.innerWidth * 0.75, behavior: 'smooth' });
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      track.scrollBy({ left: -window.innerWidth * 0.75, behavior: 'smooth' });
    }
  });

  update();
}
