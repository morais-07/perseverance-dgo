// Três painéis, um por pessoa: os botões trocam o painel e o endereço, sem recarregar a página.
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initPessoas(root) {
  if (!root) return;
  const botoes = [...root.querySelectorAll('[role="tab"]')];
  const paineis = [...root.querySelectorAll('[role="tabpanel"]')];
  const barra = root.querySelector('[role="tablist"]');
  const mostrar = (id) => {
    botoes.forEach((b) => {
      const on = b.getAttribute('aria-controls') === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    paineis.forEach((p) => {
      if (p.id !== id) p.querySelectorAll('video').forEach((v) => v.pause());
      p.hidden = p.id !== id;
    });
    ScrollTrigger.refresh();
  };
  const escolher = (b) => {
    const presa = barra.getBoundingClientRect().top <= parseFloat(getComputedStyle(barra).top) + 2;
    mostrar(b.getAttribute('aria-controls'));
    history.replaceState(null, '', b.dataset.rota);
    if (presa) root.scrollIntoView({ block: 'start', behavior: 'instant' }); // a meio de uma suspensão, a outra começa do início
  };
  botoes.forEach((b, i) => {
    b.addEventListener('click', () => escolher(b));
    b.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const x = botoes[(i + d + botoes.length) % botoes.length];
      x.focus({ preventScroll: true });
      escolher(x);
    });
  });
  root.addEventListener('mostrar', (e) => mostrar(e.detail));
}

/** Abre o painel onde está o elemento pedido pelo endereço, se estiver escondido. */
export function revelar(el) {
  const p = el?.closest('[role="tabpanel"][hidden]');
  if (p) p.dispatchEvent(new CustomEvent('mostrar', { bubbles: true, detail: p.id }));
}
