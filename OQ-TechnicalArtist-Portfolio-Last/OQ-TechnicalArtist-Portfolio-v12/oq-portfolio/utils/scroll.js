export function smoothScrollTo(selector) { document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
export function getScrollProgress() { const max = document.documentElement.scrollHeight - window.innerHeight; return max <= 0 ? 0 : Math.min(100, Math.round(window.scrollY / max * 100)); }
