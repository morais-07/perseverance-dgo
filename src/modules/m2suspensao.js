// M2 · Suspensão: seletor de peça, comparador M1/M2 e explorador das avaliações dos quatro algoritmos.
import { asset, esc, fmt } from '../lib/util.js';

const CORES = { C: '#ff7a00', A: '#f2c14e', B: '#6fa8dc', E: '#a3a6b3' };

function initSeletor(root, dados) {
  const botoes = [...root.querySelectorAll('[data-peca]')];
  const img = root.querySelector('[data-peca-img]');
  const txt = root.querySelector('[data-peca-txt]');
  const escolher = (id) => {
    const p = dados.pecas.find((x) => x.id === id);
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.peca === id)));
    img.src = asset(p.imagem);
    img.alt = `Suspensão final com a peça «${p.nome}» a laranja.`;
    txt.innerHTML = `<h5>${esc(p.nome)}</h5><p>${esc(p.funcao)}</p>
      <dl class="m2-dados">
        <div><dt>Massa</dt><dd>${fmt(p.massa, 2)} kg <small>M1: ${fmt(p.massaM1, 2)} kg</small></dd></div>
        <div><dt>FS na queda de 150 mm</dt><dd>${fmt(p.fs150, 2)} <small>M1: ${fmt(p.fs150M1, 2)}</small></dd></div>
        <div><dt>FS nas 50 missões</dt><dd>${fmt(p.fs50, 2)}</dd></div>
        <div><dt>Material</dt><dd>${esc(p.material)}</dd></div>
      </dl>
      <ul class="m2-genes">${p.genes.map(([n, v]) => `<li><span>${esc(n)}</span><b class="mono">${esc(v)}</b></li>`).join('')}</ul>`;
  };
  botoes.forEach((b) => b.addEventListener('click', () => escolher(b.dataset.peca)));
  escolher(dados.pecas[0].id);
}

function initComparador(root) {
  const r = root.querySelector('input');
  const pos = () => root.style.setProperty('--corte', `${r.value}%`);
  r.addEventListener('input', pos);
  pos();
}

function initExplorador(root, dados) {
  const area = root.querySelector('[data-grafico]');
  const range = root.querySelector('input[type="range"]');
  const info = root.querySelector('[data-info]');
  const botoes = [...root.querySelectorAll('[data-alg]')];
  let alg = 'C';
  const W = 720, H = 420, L = 58, R = 16, T = 18, B = 50;
  const x = (m) => L + ((m - 20.5) / (30.5 - 20.5)) * (W - L - R);
  const y = (l) => T + (1 - (l - 0.6) / (2.1 - 0.6)) * (H - T - B);
  const desenhar = () => {
    const g = Number(range.value);
    const pts = dados[alg].pontos;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Massa e margem de carga das suspensões testadas até à geração ${g}">`;
    for (let m = 22; m <= 30; m += 2) s += `<line class="gridl" x1="${x(m)}" x2="${x(m)}" y1="${T}" y2="${H - B}"/><text x="${x(m)}" y="${H - B + 20}" text-anchor="middle">${m}</text>`;
    for (const l of [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2]) s += `<line class="gridl" x1="${L}" x2="${W - R}" y1="${y(l)}" y2="${y(l)}"/><text x="${L - 8}" y="${y(l) + 4}" text-anchor="end">${fmt(l, 1)}</text>`;
    s += `<line class="m2-limite" x1="${L}" x2="${W - R}" y1="${y(1)}" y2="${y(1)}"/><text class="m2-limite-t" x="${W - R}" y="${y(1) - 6}" text-anchor="end">FS = 2</text>`;
    let melhor = null;
    pts.forEach(([ger, m, l, ok]) => {
      if (ger > g || m == null || l == null) return;
      if (ok && (!melhor || m < melhor[1])) melhor = [ger, m, l];
      const o = ger === g ? 1 : 0.35;
      s += ok
        ? `<circle cx="${x(m)}" cy="${y(l)}" r="6" fill="${CORES[alg]}" opacity="${o}"/>`
        : `<path d="M${x(m) - 5} ${y(l) - 5}l10 10m0-10l-10 10" stroke="${CORES[alg]}" stroke-width="2" opacity="${o}"/>`;
    });
    if (melhor) s += `<circle cx="${x(melhor[1])}" cy="${y(melhor[2])}" r="11" fill="none" stroke="#fff" stroke-width="2"/>`;
    s += `<text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle">massa (kg por lado)</text><text transform="rotate(-90 14 ${(T + H - B) / 2})" x="14" y="${(T + H - B) / 2}" text-anchor="middle">margem de carga λ</text></svg>`;
    area.innerHTML = s;
    const ate = pts.filter((p) => p[0] <= g);
    const semFs = ate.filter((p) => p[2] == null).length;
    info.textContent = `Geração ${g} de 7: ${ate.length} tentativas, ${ate.filter((p) => p[3]).length} válidas. ${melhor ? `Melhor: ${fmt(melhor[1], 2)} kg.` : 'Ainda sem suspensão válida.'} ${semFs} foram rejeitadas antes dos elementos finitos e não aparecem no gráfico.`;
  };
  botoes.forEach((b) =>
    b.addEventListener('click', () => {
      alg = b.dataset.alg;
      botoes.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      desenhar();
    }),
  );
  range.addEventListener('input', desenhar);
  desenhar();
}

export function initM2Suspensao(root, conteudo, avaliacoes) {
  if (!root) return;
  initSeletor(root.querySelector('[data-seletor-peca]'), conteudo.final);
  initComparador(root.querySelector('[data-comparador]'));
  initExplorador(root.querySelector('[data-explorador]'), avaliacoes);
}
