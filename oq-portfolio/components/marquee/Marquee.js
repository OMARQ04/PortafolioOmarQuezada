export function renderMarquee(items = []) {
  const track = document.querySelector('#marquee-track');
  if (!track) return;
  const basePhrases = ['OMAR QUEZADA', 'TECHNICAL ARTIST', 'CHARACTER RIGGING', 'REAL-TIME TOOLS', ...items];
  const repeated = [...basePhrases, ...basePhrases];
  track.innerHTML = repeated
    .map(item => `<span>${String(item).toUpperCase()}</span><span class="marquee-sep">®</span>`)
    .join('');
}
