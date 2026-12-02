// === COMPONENTE DE FORMULARIO DE CONTACTO CON WEB3FORMS + HCAPTCHA ===
import { submitContactForm } from '../../services/contactService.js';
import { triggerCursorCelebrate } from '../graffiti-cursor/GraffitiCursor.js';

export function initContactForm(profile = {}) {
  const form = document.querySelector('#contact-form');
  if (!form) return;

  const statusEl = form.querySelector('#contact-status');
  const submitBtn = form.querySelector('#contact-submit');
  const fallbackMail = document.querySelector('#about-email');
  const loadedAt = Date.now();

  if (fallbackMail && profile.email) {
    fallbackMail.textContent = `${profile.email} ↗`;
    fallbackMail.href = `mailto:${profile.email}`;
  }

  const setStatus = (text, type = '') => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = `contact-status ${type}`.trim();
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    setStatus('');

    const formData = new FormData(form);
    const hCaptchaField = form.querySelector('textarea[name="h-captcha-response"]');

    const rawFields = {
      name: formData.get('name') || '',
      email: formData.get('email') || '',
      subject: formData.get('subject') || '',
      message: formData.get('message') || '',
      botcheck: Boolean(formData.get('botcheck')),
      hCaptchaResponse: hCaptchaField?.value || formData.get('h-captcha-response') || '',
      formLoadedAt: loadedAt
    };

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.textContent;
        submitBtn.textContent = 'SENDING...';
      }

      await submitContactForm(rawFields, profile.web3forms || {});

      setStatus('Message sent successfully. I will get back to you soon.', 'is-success');
      triggerCursorCelebrate(2200);
      form.reset();
      if (window.hcaptcha && typeof window.hcaptcha.reset === 'function') {
        window.hcaptcha.reset();
      }
    } catch (error) {
      setStatus(error.message || 'Error sending message. Please try again.', 'is-error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitBtn.dataset.originalText || 'SEND MESSAGE ↗';
      }
    }
  });
}
