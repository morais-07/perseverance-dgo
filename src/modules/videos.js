// Vídeos com [data-auto]: tocam quando estão à vista e param quando saem. Com movimento reduzido, só tocam a pedido.
import { reducedMotion } from '../lib/util.js';
import { onLeave } from '../lib/lifecycle.js';

export function initVideos(root) {
  const videos = [...root.querySelectorAll('video[data-auto]')];
  if (!videos.length || reducedMotion() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (es) => es.forEach(({ target, isIntersecting }) => (isIntersecting ? target.play().catch(() => {}) : target.pause())),
    { threshold: 0.4 },
  );
  videos.forEach((v) => io.observe(v));
  onLeave(() => io.disconnect());
}
