// === RENDERIZADO DE MULTIMEDIA (IMÁGENES Y VIDEOS EN DETALLE DE PROYECTO) ===
// Lee los elementos de `media` de cada sección en `data/projects.json`.
// Aquí puedes usar URLs públicas de Supabase Storage en `item.src` (y en `item.poster` para videos).
import { safeText } from '../../utils/helpers.js';

export function renderMedia(mediaList = []) {
  return mediaList.map(item => {
    const caption = item.caption ? `<p>${safeText(item.caption)}</p>` : '';
    if (item.type === 'video') {
      // Video: coloca aquí la URL de Supabase en `item.src` y la miniatura en `item.poster`
      return `<figure class="media-item"><video src="${safeText(item.src)}" poster="${safeText(item.poster || '')}" controls playsinline preload="metadata"></video>${caption}</figure>`;
    }
    // Imagen: coloca aquí la URL de Supabase en `item.src`
    return `<figure class="media-item"><img src="${safeText(item.src)}" alt="${safeText(item.alt || item.caption || 'Project media')}" loading="lazy">${caption}</figure>`;
  }).join('');
}
