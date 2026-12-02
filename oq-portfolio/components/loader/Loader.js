export function runLoader({ duration = 850, markHold = 950, moveDuration = 650 } = {}) {
  const overlay = document.querySelector('#loader');
  const bar = document.querySelector('#loader-bar');
  const percent = document.querySelector('#loader-percent');
  const intro = document.querySelector('#intro');
  if (!overlay) return Promise.resolve();

  document.body.classList.add('intro-active');
  return new Promise(resolve => {
    const start = performance.now();
    const tick = now => {
      const progress = Math.min(100, Math.round((now - start) / duration * 100));
      if (bar) bar.style.width = `${progress}%`;
      if (percent) percent.textContent = `${String(progress).padStart(2, '0')}%`;
      if (progress < 100) {
        requestAnimationFrame(tick);
      } else {
        // Show OQ centered on solid backdrop before revealing the page
        intro?.classList.add('mark-on');
        overlay.classList.add('is-hidden');

        // Hold OQ in the center for a moment so it never overlaps the hero content
        setTimeout(() => {
          intro?.classList.add('mark-move');
          setTimeout(() => {
            intro?.classList.add('is-hidden');
            document.body.classList.remove('intro-active');
            resolve();
          }, moveDuration + 80);
        }, markHold);
      }
    };
    requestAnimationFrame(tick);
  });
}
