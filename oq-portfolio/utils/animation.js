export function prefersReducedMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
export function revealOnScroll(root = document) {
  const elements = root.querySelectorAll('.reveal:not([data-reveal-observed])');
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) { elements.forEach(el => el.classList.add('visible')); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), { threshold: .12 });
  elements.forEach(el => { el.dataset.revealObserved = 'true'; observer.observe(el); });
}
export function setStagger(elements, delay = 80) { elements.forEach((el, i) => { el.style.transitionDelay = `${i * delay}ms`; }); }
