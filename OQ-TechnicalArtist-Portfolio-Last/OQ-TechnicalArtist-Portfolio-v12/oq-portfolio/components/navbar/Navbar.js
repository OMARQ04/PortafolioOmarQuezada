export function initNavbar(profile = {}) {
  const toggle = document.querySelector('#nav-toggle');
  const panel = document.querySelector('#nav-panel');
  const close = document.querySelector('#nav-close');
  const socials = document.querySelector('#nav-socials');
  const contact = document.querySelector('#contact-link');
  if (contact && profile.email) contact.href = `mailto:${profile.email}`;
  if (socials) socials.innerHTML = (profile.socials || []).map(s => `<a href="${s.url}" target="_blank" rel="noreferrer">${s.label} ↗</a>`).join('');

  const setOpen = open => {
    panel?.classList.toggle('open', open);
    panel?.setAttribute('aria-hidden', String(!open));
    toggle?.setAttribute('aria-expanded', String(open));
  };
  toggle?.addEventListener('click', () => setOpen(!panel?.classList.contains('open')));
  close?.addEventListener('click', () => setOpen(false));
  panel?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', e => { if (panel?.classList.contains('open') && !panel.contains(e.target) && !toggle?.contains(e.target)) setOpen(false); });
}
