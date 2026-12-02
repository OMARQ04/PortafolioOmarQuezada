export function safeText(value = '') { return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
export function externalLink(url) { return /^https?:\/\//i.test(url || ''); }
