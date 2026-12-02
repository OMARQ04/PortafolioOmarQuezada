// === SERVICIO DE CONTACTO (INTEGRACIÓN CON WEB3FORMS) ===
// Adapta los datos del formulario local al formato esperado por POST https://api.web3forms.com/submit
// e incluye las capas de seguridad del plan gratuito:
// 1. Honeypot oculto (`botcheck`)
// 2. Verificación de token hCaptcha (`h-captcha-response`)
// 3. Control anti-bots por tiempo mínimo de llenado y rate-limit local
// 4. Sanitización y validación estricta de campos

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const MIN_FILL_TIME_MS = 2500;
const COOLDOWN_MS = 15000;

let lastSubmissionTimestamp = 0;

function sanitizeInput(value = '', maxLength = 2000) {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/**
 * Adapta los datos del formulario y valida las reglas de seguridad antes de enviar a Web3Forms.
 */
export function buildWeb3FormsPayload(rawFields, config = {}) {
  const accessKey = sanitizeInput(config.accessKey || '', 128);
  if (!accessKey || accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY') {
    throw new Error('Configura tu Access Key de Web3Forms en data/profile.json.');
  }

  // 1. Seguridad Honeypot: si un bot llenó el campo oculto, bloquear envío
  if (rawFields.botcheck) {
    throw new Error('Spam detectado.');
  }

  // 2. Seguridad por tiempo de llenado (evita envíos automatizados instantáneos)
  const formLoadedAt = Number(rawFields.formLoadedAt || 0);
  if (formLoadedAt && Date.now() - formLoadedAt < MIN_FILL_TIME_MS) {
    throw new Error('Por favor espera un momento antes de enviar el mensaje.');
  }

  // 3. Cooldown local anti-flood / doble envío
  if (Date.now() - lastSubmissionTimestamp < COOLDOWN_MS) {
    throw new Error('Ya enviaste un mensaje recientemente. Espera unos segundos.');
  }

  const name = sanitizeInput(rawFields.name, 120);
  const email = sanitizeInput(rawFields.email, 160);
  const subjectInput = sanitizeInput(rawFields.subject, 160);
  const message = sanitizeInput(rawFields.message, 4000);
  const hCaptchaToken = sanitizeInput(rawFields.hCaptchaResponse, 4096);

  if (name.length < 2) {
    throw new Error('Ingresa tu nombre completo.');
  }
  if (!isValidEmail(email)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  if (message.length < 10) {
    throw new Error('El mensaje debe tener al menos 10 caracteres.');
  }

  // 4. Validación obligatoria de hCaptcha (plan gratuito de Web3Forms)
  if (!hCaptchaToken) {
    throw new Error('Completa la verificación hCaptcha antes de enviar.');
  }

  return {
    access_key: accessKey,
    subject: subjectInput || config.subject || 'New Portfolio Contact Message',
    from_name: config.fromName || 'OQ Portfolio',
    replyto: email,
    name,
    email,
    message,
    botcheck: false,
    'h-captcha-response': hCaptchaToken
  };
}

/**
 * Envía el formulario adaptado a la API de Web3Forms.
 */
export async function submitContactForm(rawFields, config = {}) {
  const payload = buildWeb3FormsPayload(rawFields, config);

  const response = await fetch(WEB3FORMS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success) {
    throw new Error(data.message || `No se pudo enviar el mensaje (${response.status}).`);
  }

  lastSubmissionTimestamp = Date.now();
  return data;
}
