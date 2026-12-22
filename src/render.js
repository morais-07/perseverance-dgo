// Constrói o HTML de todas as secções a partir de src/content/*.json (a equipa só edita os JSON).
import site from './content/site.json';
import historia from './content/historia.json';
import objetivo from './content/objetivo.json';
import porque from './content/porque.json';
import m0 from './content/m0.json';
import m1 from './content/m1.json';
import m2 from './content/m2.json';
import m2s from './content/m2_suspensao.json';
import m2Aval from './content/m2_avaliacoes.json';
import equipa from './content/equipa.json';
import partes from './content/partes.json';
import ia from './content/ia.json';
import subs from './content/subsistemas.json';
import roverFinal from './content/rover_final.json';
import destinos from './content/destinos.json';
import { esc, tbc, slot, icon, asset, fmt } from './lib/util.js';

// Uma semana = um ficheiro em src/content/semanas/sNN.json
const weekFiles = import.meta.glob('./content/semanas/*.json', { eager: true, import: 'default' });
const semanas = Object.values(weekFiles).sort((a, b) => a.semana - b.semana);



const sectionHead = (id, eyebrow, title, lead = '') => `
  <header class="sec-head rv">
    <p class="eyebrow">${esc(eyebrow)}</p>
    <h2 id="${id}-t">${esc(title)}</h2>
    ${lead ? `<p class="lead">${tbc(lead)}</p>` : ''}
  </header>`;

/** Texto com **negrito**, *variável* em itálico e índice_{descritivo}. */
const rico = (t) =>
  esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/_\{(.+?)\}/g, '<sub>$1</sub>');
/** O mesmo texto sem marcação, para `alt` e etiquetas. */
const simples = (t) => String(t).replace(/\*/g, '').replace(/_\{(.+?)\}/g, '$1');
/** O que ainda falta: fica só no código da página. */
const falta = (t) => (t ? `<!-- FALTA: ${esc(t)} -->` : '');

const titleblock = (code, folha) => `
  <div class="titleblock" aria-hidden="true"><span>DOC</span><span>${esc(code)}</span><span>FOLHA</span><span>${esc(folha)}</span><span>REV</span><span>A</span></div>`;

const figs = (numeros) =>
  numeros.length
    ? `<div class="figs">${numeros
        .map((n) => `<div class="fig"><span class="v">${esc(n.valor)}<small>${esc(n.unidade)}</small></span><span class="l">${esc(n.rotulo)}</span></div>`)
        .join('')}</div>`
    : '';

/* ───────── Barra de topo ───────── */
export function renderTopbar() {
  return `
    <a class="brand" href="#/" aria-label="Início — DGO"><span class="logo-slot" aria-hidden="true"></span><b>PRV·2026</b></a>
    <nav class="nav" id="nav" aria-label="Principal">
      ${site.nav.map((n) => `<a href="#${n.rota}" data-sec="${n.id}">${esc(n.rotulo)}</a>`).join('')}
    </nav>
    <span class="sol-chip" aria-live="off">SOL <b data-sol>—</b></span>`;
}

/* ───────── Hero ───────── */
export function renderHero() {
  return `
    <div class="hero-pin">
      <div class="hero-grid" aria-hidden="true"></div>
      <img class="hero-fallback" src="./media/m2/rover_final.webp" alt="Render do rover final da equipa, com a suspensão e o chassis otimizados." width="1600" height="900" fetchpriority="high" />
      <canvas aria-hidden="true"></canvas>
      <div class="hero-labels" aria-hidden="true"></div>
      <div class="hero-corner tl" aria-hidden="true">PRV-000 · ESC 1:20 · FOLHA 1/8</div>
      <div class="hero-corner tr" aria-hidden="true">${esc(site.modeloInicio.toUpperCase())}</div>
      <div class="hero-copy">
        <h1><span>${esc(site.titulo)}</span><span>${esc(site.tituloLinha2)}</span></h1>
        <p class="sub">${esc(site.subtitulo)}</p>
        <p class="meta"><span>${esc(site.curso)}</span><span>${esc(site.instituicao)}</span><span>${esc(site.ano)}</span></p>
      </div>
      <div class="hero-actions">
        <a class="btn" href="#/m2">${esc(site.botoes.explorar)}</a>
        ${roverButton(site.botoes.descarregarRover, 'ghost')}
      </div>
      <div class="hero-tele" aria-hidden="true">
        <span class="t-title">${esc(site.telemetria.rotulo)}</span>
        <span>${esc(site.telemetria.rotacao)} <b data-tele="rot">000°</b></span>
        <span>${esc(site.telemetria.zoom)} <b data-tele="zoom">1.0×</b></span>
        <span>${esc(site.telemetria.explosao)} <b data-tele="ex">0 %</b></span>
        <span>SOL <b data-sol>—</b></span>
      </div>
      <div class="hero-status" role="status" hidden></div>
      <button type="button" class="hero-motion" hidden></button>
      <div class="hero-cue" aria-hidden="true"><span>SCROLL</span><i></i></div>
    </div>`;
}

export function downloadButton(variant = '') {
  const d = site.download;
  const dis = !d.disponivel;
  return `<a class="btn ${variant}" href="${dis ? '#/equipa' : esc(d.ficheiro)}" ${dis ? 'aria-disabled="true" data-nodownload="1"' : 'download'} title="${esc(dis ? d.nota : 'Descarregar o pacote CAD')}">
      ${icon.down}<span>${esc(site.botoes.descarregar)}<span class="btn-meta">${tbc(d.formato)} · ${tbc(d.tamanho)}</span></span></a>`;
}

/** Botão do rover do M2 em Fusion. Só aparece quando o ficheiro estiver em public/downloads (site.json → downloadRover.disponivel). */
const roverButton = (rotulo, variant = '') => {
  const d = site.downloadRover;
  return d.disponivel
    ? `<a class="btn ${variant}" href="${asset(d.ficheiro)}" download>${icon.down}<span>${esc(rotulo)}<span class="btn-meta">${esc(d.meta)}</span></span></a>`
    : falta(`${d.ficheiro} (depois de o pôr na pasta, muda downloadRover.disponivel para true em site.json)`);
};

/* ───────── Sobre este projeto ───────── */
const bold = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
export function renderSobre() {
  const o = site.sobre;
  const r = site.resultados;
  return `<div class="wrap">
    <div class="sobre-duas">
      <div class="sobre">
        <p class="eyebrow rv">${esc(o.rotulo)}</p>
        <p class="sobre-txt rv">${bold(o.texto)}</p>
        <p class="sobre-uc rv mono">${esc(o.uc)}</p>
      </div>
      <a class="sobre-img rv" href="#${r.rota}" aria-label="Ver o rover final"><img src="${asset(r.imagem.file)}" alt="${esc(r.imagem.alt)}" width="1920" height="1080" loading="lazy" /></a>
    </div>
  </div>`;
}

/* ───────── História ───────── */
export function renderHistoria() {
  const h = historia;
  return `<div class="wrap">
    ${titleblock('PRV-HIS-002', '2/8')}
    ${sectionHead('historia', 'História e contexto', h.titulo, h.intro)}
    <h3 class="rv">${esc(h.timelineTitulo)}</h3>
    <div class="tl rv" data-tl>
      <div class="tl-rail" role="tablist" aria-label="Eventos da missão">
        ${h.eventos.map((e, i) => `<button class="tl-tab" role="tab" id="tl-t${i}" aria-controls="tl-p" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}"><span class="d">${esc(e.rotulo)}</span><span class="t">${esc(e.titulo)}</span></button>`).join('')}
      </div>
      <div class="tl-panel" id="tl-p" role="tabpanel" aria-live="polite" aria-labelledby="tl-t0"></div>
    </div>
    <div class="numbers rv" aria-label="Números-chave">
      ${h.numeros.map((n) => `<div class="num"><div class="v"><span data-count="${n.valor}">0</span>${n.unidade ? `<small>${esc(n.unidade)}</small>` : ''}</div><div class="l">${esc(n.rotulo)}</div></div>`).join('')}
    </div>
    <div class="edl rv">
      <div class="edl-lead">
        <h3>${esc(h.edl.titulo)}</h3>
        <p>${esc(h.edl.texto)}</p>
        <p class="ext-link"><a href="${esc(h.edl.video.link)}" target="_blank" rel="noopener noreferrer">${icon.play}<span>${esc(h.edl.video.titulo)}</span><span class="ext-arrow" aria-hidden="true">↗</span></a></p>
        <p class="note">${esc(h.edl.video.nota)}</p>
      </div>
      </div>
      <ol class="edl-steps" style="list-style:none;margin:0;padding:0">
        ${h.edl.passos.map((p) => `<li class="edl-step"><div><h4>${esc(p.rotulo)}</h4><p>${esc(p.texto)}</p></div><span class="val">${esc(p.valor)}</span></li>`).join('')}
      </ol>
    </div>
    <div class="mve rv" id="mve">
      <div>
        <h3>O mesmo rover, pesos diferentes</h3>
        <p>Em Marte a gravidade à superfície é cerca de 38 % da terrestre: o mesmo rover de 1025 kg pesa muito menos. É por isso que a suspensão e o braço não precisam de ser dimensionados como se estivessem na Terra.</p>
        <p class="tiny">g<sub>Terra</sub> = 9,81 m/s² · g<sub>Marte</sub> ≈ 3,73 m/s² · peso = m·g</p>
      </div>
      <div class="bars" data-mve></div>
    </div>
    <div class="sources rv">
      <h3>${esc(h.fontesTitulo)}</h3>
      <ol>${h.fontes.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.rotulo)}</a></li>`).join('')}</ol>
      <p class="note">${tbc(h.verificar)}</p>
    </div>
  </div>`;
}

export const historiaEvents = historia.eventos;
export const historiaNumbers = historia.numeros;

/* ───────── Objetivo ───────── */
export function renderObjetivo() {
  const o = objetivo;
  return `<div class="wrap">
    ${titleblock('PRV-PRJ-003', '3/8')}
    ${msHead('objetivo', { codigo: site.inicio.cartoes.find((c) => c.rota === '/projeto').codigo, titulo: o.titulo, intro: o.texto }, 'Objetivo')}
    <div class="obj-grid">
      ${o.cartoes.map((c) => `<article class="obj rv"><span class="code">${esc(c.codigo)} · ${esc(c.fase)}</span><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p>
        <div class="crit"><h4>${esc(o.criteriosTitulo)}</h4><ul>${c.criterios.map((k) => `<li><span>${tbc(k)}</span></li>`).join('')}</ul></div></article>`).join('')}
    </div>
  </div>`;
}

/* ───────── O Nosso Projeto ───────── */
export function renderProjetoIntro() {
  return `<div class="wrap">
    ${sectionHead('projeto', 'O nosso projeto', 'Uma história em quatro atos', 'Do problema ao resultado: a escolha do rover, a modelação e montagem, a parametrização e a otimização da suspensão e do chassis. É assim que contamos o semestre.')}
    <div class="arc rv">
      <a href="#/projeto/porque"><span class="k">ATO I</span><span class="h">O problema</span><span class="p">Porquê o Perseverance?</span></a>
      <a href="#/m0"><span class="k">ATO II</span><span class="h">Modelação e montagem</span><span class="p">M0 · modelar tudo e montar o rover</span></a>
      <a href="#/m1"><span class="k">ATO III</span><span class="h">Parametrização</span><span class="p">M1 · estratégias computacionais</span></a>
      <a href="#/m2"><span class="k">ATO IV</span><span class="h">Otimização</span><span class="p">M2 · otimizar a suspensão e o chassis</span></a>
    </div>
  </div>`;
}

export function renderSubnav() {
  return site.subnav.map((s) => `<a href="#${s.rota}" data-sec="${s.id}">${esc(s.rotulo)}</a>`).join('');
}

export function renderPorque() {
  const p = porque;
  return `<div class="wrap">
    ${sectionHead('porque', 'Ato I — o problema', p.titulo)}
    <h3 class="rv">${esc(p.caminhoTitulo)}</h3>
    <ol class="path rv">${p.caminho.map((c) => `<li><span class="n">${esc(c.passo)}</span><h4>${esc(c.titulo)}</h4><p>${esc(c.texto)}</p></li>`).join('')}</ol>
    <h3 class="rv">${esc(p.razoesTitulo)}</h3>
    <div class="why rv">${p.texto.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    <div class="reasons rv">${p.razoes.map((r) => `<div class="reason"><h4>${esc(r.titulo)}</h4><p>${esc(r.texto)}</p></div>`).join('')}</div>
    <h3 class="rv">${esc(p.comparacaoTitulo)}</h3>
    <div class="table-wrap rv"><table>
      <caption>Comparação de alternativas</caption>
      <thead><tr>${p.colunas.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${p.alternativas.map((a) => `<tr class="${a.vencedora ? 'win' : ''}"><th scope="row">${esc(a.nome)}</th><td>${esc(a.motivo)}</td><td>${esc(a.decisao)}</td></tr>`).join('')}</tbody>
    </table></div>
  </div>`;
}

/* semanas */
const galeria = (w) => `<div class="gal" role="group" aria-label="Slides da apresentação (${w.galeria.length})">${w.galeria
  .map((g, i) => `<button type="button" class="gal-t" data-gal="semana-${w.semana}" data-full="${esc(g.file)}" data-alt="${esc(g.alt)}" aria-label="Ampliar slide ${i + 1}: ${esc(g.alt)}"><img src="${asset(g.file.replace('.webp', '_t.webp'))}" alt="${esc(g.alt)}" loading="lazy" decoding="async" width="480" height="270" /><span>${i + 1}</span></button>`)
  .join('')}</div>`;

function weekHtml(w) {
  const tag = w.etiqueta ? `<span class="tag ${w.etiqueta === 'Dificuldade' ? 'dificuldade' : 'decisao'}">${esc(w.etiqueta)}</span>` : '';
  const apres = w.apresentacao ? '<span class="tag apres">Apresentação</span>' : '';
  return `<article class="week rv ${w.apresentacao ? 'pres' : ''}" id="semana-${w.semana}">
    <div>
      <div class="wk-top"><b>SEMANA ${String(w.semana).padStart(2, '0')}</b><span class="dt">${esc(w.data)} · ${esc(w.fase)}</span>${tag}${apres}</div>
      <h4>${esc(w.titulo)}</h4>
      <p class="tema">Tema da aula: ${esc(w.tema)}</p>
      ${w.texto.map((t) => `<p>${tbc(t)}</p>`).join('')}${falta(w.falta)}
      ${(w.ligacoes || [w.ligacao]).filter(Boolean).map((l) => `<p class="ext-link"><a href="${asset(l.ficheiro)}" target="_blank" rel="noopener noreferrer">${esc(l.rotulo)}</a></p>`).join('')}
    </div>
    ${w.galeria ? galeria(w) : w.slot ? slot(w.slot) : `<div class="noslide">${esc(w.semSlide || 'Sem slide nesta semana')}</div>`}
  </article>`;
}
const weeksOf = (fase) => `<div class="weeks">${semanas.filter((w) => w.fase === fase).map(weekHtml).join('')}</div>`;

const msHead = (id, d, ato) => `
  <header class="ms-head rv">
    <div class="ms-code" aria-hidden="true">${esc(d.codigo)}</div>
    <div><p class="per">${esc(ato)}${d.periodo ? ` · ${esc(d.periodo)}` : ''}</p><h2 id="${id}-t">${esc(d.titulo)}</h2></div>
  </header>
  <p class="lead rv">${tbc(d.intro)}</p>`;

function partCard(p) {
  const cad = { kind: 'image', file: `media/m0/${p.id}_cad.webp`, desc: `CAD 3D: ${p.nome.toLowerCase()} (render ou captura do Fusion).`, size: '1600×900', alt: `CAD 3D: ${p.nome}.` };
  return `<article class="part rv" id="sub-${p.id}">
    <div class="part-media">${slot(cad, { cota: p.cota })}</div>
    <div class="part-body">
      <div class="sub-id"><span>${esc(p.codigo)}</span><a class="metodo-tag" href="#/m0/estrategia/metodo-${p.metodo}" title="Ver o método de modelação">MÉTODO ${esc(p.metodo)}</a></div>
      <h3>${esc(p.nome)}</h3>
      <p class="real">${esc(p.nomeReal)}</p>
      <p class="who"><b>${esc(partes.responsavelRotulo)}:</b> ${esc(p.responsavel)}</p>
      <p>${esc(p.funcao)}</p>
      ${figs(p.numeros)}
    </div>
    ${p.demo ? `<div class="part-demo"><h4>${esc(p.demo.titulo)}</h4><p>${esc(p.demo.texto)}</p><div class="rb" data-rb></div></div>` : ''}
  </article>`;
}

const metodoCard = (mt) => `<article class="metodo rv" id="metodo-${esc(mt.id)}">
  <header><span class="mt-id">MÉTODO ${esc(mt.id)}</span><h4>${esc(mt.nome)}</h4><p class="mt-quem">${esc(mt.quem)}</p></header>
  <p class="mt-resumo">${esc(mt.resumo)}</p>
  <ol class="mt-passos">${mt.passos.map((s) => `<li><div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div></li>`).join('')}</ol>
  <p class="mt-van">${esc(mt.vantagem)}</p>
</article>`;

export const m0Head = () => `${titleblock('PRV-M00-004', '4/8')}${msHead('m0', m0, 'Ato II — modelação e montagem')}<div class="m1-botoes rv">${downloadButton('ghost')}</div>`;

export const m0Semanas = () => `<div class="block"><h3 class="rv">${esc(m0.semanasTitulo)}</h3>${weeksOf('M0')}</div>`;

export function m0Estrategia() {
  const e = m0.estrategia;
  return `<div class="block"><h3 class="rv">${esc(m0.estrategiaTitulo)}</h3>
      <div class="estrategia-intro lead rv">${e.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      <div class="metodos">${e.metodos.map(metodoCard).join('')}</div>
    </div>
    <div class="block"><h3 class="rv">${esc(partes.titulo)}</h3><p class="rv">${esc(partes.texto)}</p>
      <div class="parts">${partes.partes.map(partCard).join('')}</div>
    </div>`;
}

export function m0Montagem() {
  const d = m0;
  return `<div class="block" id="viewer-bloco"><h3 class="rv">${esc(d.montagemTitulo)}</h3><p class="rv">${esc(d.montagemTexto)}</p>
      ${d.montagemFalta ? `<p class="rv">${tbc(d.montagemFalta)}</p>` : ''}
      ${renderViewer()}
      <p class="note rv" style="margin-top:12px">${esc(subs.modeloFinal.nota)}</p>
    </div>
    <div class="block"><h3 class="rv">${esc(d.renderRover.titulo)}</h3>
      <div class="slots-2 rv">${slot(d.renderRover.imagem)}${slot(d.renderRover.video)}</div></div>`;
}

export function m0Processo() {
  const d = m0;
  const g = d.generativo;
  return `<div class="block"><h3 class="rv">${esc(d.processoTitulo)}</h3>
      <ol class="flow rv" style="list-style:none;padding:0;margin:0 0 var(--s7)">${d.fluxo.map((f) => `<li><span class="n">${esc(f.codigo)}</span><span class="r">${esc(f.rotulo)}</span></li>`).join('')}</ol>
      <div class="two-col rv">
        <div><h3>${esc(d.divisaoTitulo)}</h3>
          <div class="table-wrap"><table><thead><tr><th>Nome</th><th>Contacto</th><th>Subsistemas</th></tr></thead>
            <tbody>${equipa.membros.map((m) => `<tr><th scope="row">${esc(m.nome)} <span class="mono">(${esc(m.mec)})</span></th><td><a href="mailto:${esc(m.email)}" style="color:inherit">${esc(m.email)}</a></td><td>${esc(m.subsistemas.join(', '))}</td></tr>`).join('')}</tbody></table></div>
          <p class="note">${esc(d.divisaoNota)}</p></div>
        <div><h3>${esc(d.ferramentasTitulo)}</h3>
          <div class="table-wrap"><table><tbody>${d.ferramentas.map((f) => `<tr><th scope="row">${esc(f.tipo)}</th><td>${esc(f.nome)}</td></tr>`).join('')}</tbody></table></div></div>
      </div>
    </div>
    <div class="block" id="generativo"><h3 class="rv">${esc(g.titulo)}</h3>
      <p class="rv">${esc(g.intro)}</p><p class="note rv">${esc(g.credito)}</p>
      <h4 class="rv sub-titulo">${esc(g.pilaresTitulo)}</h4>
      <div class="pilares rv">${g.pilares.map((p, i) => `<div class="pilar"><span class="pl-n">0${i + 1}</span><h4>${esc(p.titulo)}</h4><span class="pl-sub">${esc(p.sub)}</span><p>${esc(p.texto)}</p></div>`).join('')}</div>
      <div class="reestrut rv"><h4>${esc(g.reestruturacaoTitulo)}</h4><p>${esc(g.reestruturacao)}</p></div>
      <h4 class="rv sub-titulo">${esc(g.proximosTitulo)}</h4>
      <ol class="wip-list rv">${g.proximos.map((x) => `<li><span><b>${esc(x.titulo)}.</b> ${esc(x.texto)}</span></li>`).join('')}</ol>
    </div>`;
}

/** Rota (#/…) de uma semana, para ligações antigas do tipo #semana-5. */
export function weekRoute(n) {
  const w = semanas.find((x) => x.semana === Number(n));
  return w ? `/${w.fase.toLowerCase()}/semanas/semana-${w.semana}` : null;
}

/* M1 */
export const m1Head = () => `${titleblock('PRV-M01-005', '5/8')}${msHead('m1', m1, 'Ato III — parametrização')}`;

/** Caixa «Decisão e porquê», para mostrar as escolhas da equipa. */
const decisaoBox = (d) => `<aside class="m1-decisao"><h5>${esc(m1.suspensao.decisaoTitulo)}${d.data ? ` <span class="mono">${esc(d.data)}</span>` : ''}</h5>${[].concat(d.texto).map((t) => `<p>${rico(t)}</p>`).join('')}</aside>`;

/** Botões de download ou de ligação de uma secção. Sem `destino`, ficam desativados e avisam que ainda não estão disponíveis. */
function botoes(lista) {
  const t = m1.transferencias;
  return `<div class="m1-botoes rv">${lista
    .map((b) => {
      const ic = b.tipo === 'link' ? '<span class="ext-arrow" aria-hidden="true">↗</span>' : icon.down;
      if (!b.destino) return `<a class="btn ghost" href="#/m1" aria-disabled="true" data-nodownload="1" data-aviso="${esc(t.aviso)}">${ic}<span>${esc(b.rotulo)}<span class="btn-meta">${esc(t.estado)}</span></span></a>`;
      const alvo = b.tipo === 'link' ? `href="${esc(b.destino)}" target="_blank" rel="noopener noreferrer"` : `href="${asset(b.destino)}" download`;
      return `<a class="btn ghost" ${alvo}>${ic}<span>${esc(b.rotulo)}${b.meta ? `<span class="btn-meta">${esc(b.meta)}</span>` : ''}</span></a>`;
    })
    .join('')}</div>`;
}

/** Figura que se pode ampliar (usa a mesma caixa de luz das galerias). */
const fig = (grupo, file, alt, legenda = '') => `<figure class="m1-fig rv">
    <button type="button" class="gal-t" data-gal="${grupo}" data-full="${esc(file)}" data-alt="${esc(simples(alt))}" aria-label="Ampliar: ${esc(simples(alt))}"><img src="${asset(file)}" alt="${esc(simples(alt))}" loading="lazy" decoding="async" /></button>
    ${legenda ? `<figcaption>${rico(legenda)}</figcaption>` : ''}
  </figure>`;

export function m1Estrategia() {
  const e = m1.estrategia;
  return `<div class="block"><h3 class="rv">${esc(e.titulo)}</h3>
    <p class="m1-destaque rv">${esc(e.destaque)}</p><p class="rv">${esc(e.texto)}</p>
    <div class="m1-equipa">${e.equipa
      .map((m) => `<article class="rv"><h4>${esc(m.parte)}</h4><p class="m1-quem">${esc(m.nome)}</p><p class="m1-ferr">${esc(m.ferramenta)}</p><ul>${m.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></article>`)
      .join('')}</div>
    <p class="m1-fecho rv">${esc(e.fecho)}</p></div>`;
}

/** Texto com `nomes de variáveis` em código. */
const cod = (t) => tbc(t).replace(/`([^`]+)`/g, '<code>$1</code>');
const comTitulo = (itens) => itens.map(([t, x]) => `<li><b>${esc(t)}</b> ${cod(x)}</li>`).join('');
const lista = (x) => `<ul>${x.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

/** Imagem com legenda: mostra o aviso habitual enquanto o ficheiro não existir. */
const imgLeg = (i) => `<figure class="m1-slot rv">${slot(i)}<figcaption>${cod(i.legenda)}</figcaption></figure>`;
const tabela = (legenda, colunas, linhas) => `<div class="table-wrap"><table>
    <caption class="sr">${esc(legenda)}</caption>
    <thead><tr>${colunas.map((c) => `<th scope="col">${rico(c)}</th>`).join('')}</tr></thead>
    <tbody>${linhas.map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
const subt = (t) => `<h4 class="m1-lista-t m1-sep-p">${esc(t)}</h4>`;

/** Início de cada componente: o mesmo em todos, para se ver logo que a página mudou de componente. */
const parteHead = (titulo, responsavel, botoesLista) => `<header class="m1-parte rv"><h3>${esc(titulo)}</h3><p class="m1-quem">${esc(responsavel)}</p>${botoes(botoesLista)}</header>`;

/** Um passo numerado, com a mesma estrutura em todos os componentes. */
const pilula = (n, t) => `<h4 class="m1-pilula"><span>${n}</span>${esc(t)}</h4>`;
function passoM1(n, { titulo, resumo, decisao = '', lado = '', abaixo = '', detalhe = '' }) {
  const texto = `${resumo}${decisao}`;
  return `<li class="m1-passo rv">
    ${pilula(n, titulo)}
    ${lado ? `<div class="m1-duas m1-duas-topo"><div>${texto}</div>${lado}</div>` : texto}
    ${abaixo}
    ${detalhe ? `<details class="m1-det"><summary>${esc(m1.suspensao.detalheBotao)}</summary>${detalhe}</details>` : ''}
  </li>`;
}
const p = (t) => `<p>${t}</p>`;

export function m1Braco() {
  const b = m1.braco;
  const v = b.valores;
  const t = b.passosTitulos;
  const destinosB = destinos.destinos;
  const passos = [
    { titulo: t[0], resumo: p(esc(b.texto)), lado: fig('m1-braco', 'media/m1/braco/modelo.webp', 'Modelo do braço no Fusion.') },
    { titulo: t[1], resumo: p(esc(b.desafio)), decisao: decisaoBox({ texto: b.decisao }) },
    {
      titulo: t[2],
      resumo: p(esc(b.regras)),
      lado: `<div class="m1-braco-foto">
        <figure class="m1-fig m1-foto"><button type="button" class="gal-t" data-gal="m1-braco" data-full="media/m1/braco/componentes.webp" data-alt="${esc(b.fotoAlt)}" aria-label="Ampliar: ${esc(b.fotoAlt)}"><img src="${asset('media/m1/braco/componentes.webp')}" alt="" loading="lazy" /></button></figure>
        <div><h5 class="m1-lista-t">${esc(b.legendaTitulo)}</h5><ul class="m1-legenda">${b.legenda.map(([n, c, cor]) => `<li><i style="background:${cor}" aria-hidden="true"></i><b>${esc(n)}:</b> ${esc(c)}</li>`).join('')}</ul><p class="note">${esc(b.legendaNota)}</p></div>
      </div>`,
      detalhe: `<div class="m1-listas"><div><h4>Para variar o alcance</h4>${lista(b.alcance)}<p class="note">${esc(b.alcanceNota)}</p></div><div><h4>Para variar a robustez</h4>${lista(b.robustez)}</div></div>${p(cod(b.furos))}`,
    },
    {
      titulo: t[3],
      resumo: p(esc(b.variantesTexto)),
      abaixo: `<div class="m1-grade m1-grade-braco">${destinosB.map((x) => fig('m1-bracos', `media/m1/braco/${x.id}.webp`, `Braço do rover para ${x.nome}.`, x.nome)).join('')}</div>`,
      detalhe: `${subt(v.titulo)}${p(esc(v.texto))}
        ${tabela(v.titulo, [v.coluna, ...destinosB.map((x) => x.nome)], v.linhas.map(([k, rot, dec]) => [esc(rot), ...destinosB.map((x) => `<span class="mono">${fmt(x.braco[k], dec && x.braco[k] % 1 ? dec : 0)}</span>`)]))}
        ${subt(v.justificacaoTitulo)}<p class="note">${esc(v.justificacaoNota)}</p>
        ${tabela(v.justificacaoTitulo, v.justificacaoColunas, destinosB.map((x) => [esc(x.nome), esc(v.justificacao[x.id])]))}`,
    },
  ];
  return `<div class="block">${parteHead(b.titulo, b.responsavel, m1.transferencias.braco)}
    <ol class="m1-passos">${passos.map((x, i) => passoM1(i + 1, x)).join('')}</ol></div>`;
}

export function m1Chassis() {
  const c = m1.chassis;
  const d = c.fusionDetalhe;
  const t = c.passosTitulos;
  const seeds = [['original', 'Design original (seed 0)'], ['6', 'Seed 6'], ['10', 'Seed 10'], ['846', 'Seed 846']];
  const comValores = destinos.destinos.filter((x) => x.chassis);
  const v = c.valores;
  const r = c.seeds.randomizer;
  const passos = [
    { titulo: t.dois, resumo: p(esc(c.texto)), abaixo: fig('m1-chassis', 'media/m1/chassis/fusion_e_beegraphy.webp', 'À esquerda, o chassis paramétrico do Fusion; à direita, o chassis orgânico do BeeGraphy.', 'À esquerda, o chassis do Fusion; à direita, o do BeeGraphy.') },
    {
      titulo: c.fusion.titulo,
      resumo: `${p(esc(d.intro))}${p(esc(c.fusion.texto))}`,
      lado: fig('m1-chassis', 'media/m1/chassis/fusion.webp', 'Chassis no Fusion, com o painel de parâmetros.'),
      detalhe: `${subt(d.valores.titulo)}<div class="m1-duas m1-duas-topo">${p(cod(d.valores.texto))}${imgLeg(d.valores.img)}</div>
        ${subt(d.alterar.titulo)}${p(esc(d.alterar.texto))}`,
    },
    {
      titulo: t.painel,
      resumo: p(esc(d.painel.texto)),
      lado: imgLeg(d.painel.img),
      detalhe: `${subt(d.painel.comandosLegenda)}${tabela(d.painel.comandosLegenda, d.painel.colunas, d.painel.comandos.map(([x, y]) => [esc(x), esc(y)]))}
        ${subt(d.painel.faixasTitulo)}${tabela(d.painel.faixasTitulo, d.painel.faixasColunas, d.painel.faixas.map(([x, y, z]) => [`<code>${esc(x)}</code>`, esc(y), esc(z)]))}`,
    },
    { titulo: t.configuracoes, resumo: p(esc(d.configuracoes.texto)), abaixo: `<div class="m1-grade m1-grade-det">${d.configuracoes.par.map(imgLeg).join('')}</div>` },
    {
      titulo: c.beegraphy.titulo,
      resumo: p(esc(c.beegraphy.texto)),
      lado: fig('m1-chassis', 'media/m1/chassis/nos.webp', 'Grafo de nós do chassis no BeeGraphy.'),
      detalhe: `${subt(c.construcao.titulo)}<ol class="m1-fluxo">${c.construcao.passos.map(([x, y]) => `<li><b>${esc(x)}</b><span>${esc(y)}</span></li>`).join('')}</ol>
        <p class="m1-sep-p">${esc(c.construcao.formulaTexto)}</p><pre class="m1-codigo"><code>${esc(c.construcao.formula)}</code></pre>`,
    },
    {
      titulo: t.difícil,
      resumo: p(esc(c.dificil.resumo)),
      decisao: `<aside class="m1-decisao"><h5>${esc(m1.suspensao.decisaoTitulo)}</h5><ul class="m1-marcas">${comTitulo(c.decisoes)}</ul></aside>`,
      detalhe: `<ul class="m1-marcas">${comTitulo(c.dificil.itens)}</ul>`,
    },
    {
      titulo: t.valores,
      resumo: p(esc(v.texto)),
      lado: fig('m1-chassis', 'media/m1/chassis/sliders.webp', 'Chassis no BeeGraphy, com os sliders dos parâmetros.'),
      detalhe: `<div class="m1-listas"><div><h4>O que pode mudar</h4>${lista(c.muda)}</div><div><h4>O que fica sempre igual</h4>${lista(c.fixo)}<p class="note">${esc(c.fixoNota)}</p></div></div>
        ${subt(v.titulo)}${tabela(v.titulo, ['Slider', ...comValores.map((x) => x.nome)], v.linhas.map(([k, rot, dec]) => [esc(rot), ...comValores.map((x) => `<span class="mono">${fmt(x.chassis[k], dec)}</span>`)]))}
        <p class="note m1-sep-p">${cod(v.iguais)}</p>
        ${subt(v.justificacaoTitulo)}<p class="note">${esc(v.justificacaoNota)}</p>
        ${tabela(v.justificacaoTitulo, ['Destino', v.justificacaoTitulo], comValores.map((x) => [esc(x.nome), esc(v.justificacao[x.id])]))}`,
    },
    {
      titulo: t.seeds,
      resumo: p(esc(c.seeds.texto)),
      abaixo: `<div class="m1-grade m1-grade-4">${seeds.map(([f, rot]) => fig('m1-seeds', `media/m1/chassis/seed_${f}.webp`, `Chassis gerado no BeeGraphy: ${rot}.`, rot)).join('')}</div>`,
      detalhe: `<div class="m1-duas m1-duas-topo">
          <div>${subt(r.titulo)}${p(cod(r.texto))}<pre class="m1-codigo"><code>${esc(r.passo)}</code></pre><ul class="m1-marcas">${r.notas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div class="m1-fig-pequena">${fig('m1-randomizer', 'media/m1/chassis/randomizer.webp', r.alt, r.legenda)}</div>
        </div>
        ${tabela('Intervalos do randomizer', ['Variável', 'Mínimo', 'Máximo', 'Passo'], r.intervalos.map(([n, a, b, x]) => [esc(n), `<span class="mono">${esc(a)}</span>`, `<span class="mono">${esc(b)}</span>`, `<span class="mono">${esc(x)}</span>`]))}
        ${subt(r.codigoBotao)}<pre class="m1-codigo"><code>${esc(r.codigo)}</code></pre>`,
    },
  ];
  return `<div class="block">${parteHead(c.titulo, c.responsavel, m1.transferencias.chassis)}
    <ol class="m1-passos">${passos.map((x, i) => passoM1(i + 1, x)).join('')}</ol></div>`;
}

export function m1Suspensao() {
  const s = m1.suspensao;
  const ordem = [...destinos.destinos].sort((a, b) => a.rover.massa - b.rover.massa);
  const maxM = Math.max(...ordem.map((x) => x.rover.massa));
  const orig = destinos.massaSuspensaoOriginal;
  const sinal = (v) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`);
  const r = s.resultados;
  const c = s.conclusoes;
  const passo = (x, i) => {
    const [princ, ...resto] = x.media;
    return passoM1(i + 1, {
      titulo: x.titulo,
      resumo: p(esc(x.resumo)),
      decisao: decisaoBox(x.decisao),
      lado: fig(`m1-passo${i}`, princ.file, princ.alt, princ.legenda),
      detalhe: `<ul>${x.detalhe.map((y) => `<li>${esc(y)}</li>`).join('')}</ul>
        ${resto.length ? `<div class="m1-grade m1-grade-det">${resto.map((f) => fig(`m1-passo${i}`, f.file, f.alt, f.legenda)).join('')}</div>` : ''}`,
    });
  };
  return `<div class="block">${parteHead(s.titulo, s.responsavel, m1.transferencias.suspensao)}
    <p class="m1-destaque m1-apoio rv">${esc(s.apoio)}</p>
    <p class="rv">${esc(s.m0m1)} <a href="#/m0">${esc(s.m0m1Link)}</a>.</p>
    <ol class="m1-passos">${s.passos.map(passo).join('')}
      <li class="m1-passo rv">
        ${pilula(5, r.titulo)}
        <p>${esc(r.resumo)}</p>
        <div class="m1-duas m1-duas-topo" data-suspensao>
          <div>
            <p class="note">${esc(r.seletor)}</p>
            <div class="susp-sel" role="group" aria-label="Escolher o destino">
              <div class="susp-ref" aria-hidden="true"><span>${esc(r.original)}</span></div>
              ${ordem
                .map(
                  (x) => `<button type="button" class="susp-l" data-susp="${x.id}" data-nome="${esc(x.nome)}" data-legenda="${esc(`${x.nome}: ${fmt(x.rover.massa, 1)} kg, ${sinal(x.rover.delta)} % face ao original. Material: ${x.rover.material}.`)}" aria-pressed="false">
                  <span class="susp-n">${esc(x.nome)}</span><span class="susp-t" aria-hidden="true"><i style="width:${((x.rover.massa / maxM) * 100).toFixed(2)}%"></i></span><span class="susp-v mono">${fmt(x.rover.massa, 1)}</span><span class="susp-d mono">${sinal(x.rover.delta)} %</span></button>`,
                )
                .join('')}
            </div>
          </div>
          <figure class="m1-susp-fig"><img data-susp-img alt="" width="1653" height="1140" /><figcaption data-susp-cap aria-live="polite"></figcaption><p class="note">${esc(r.legenda)}</p></figure>
        </div>
        <details class="m1-det"><summary>${esc(s.detalheBotao)}</summary>
          <ul>${r.notas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <div class="table-wrap"><table>
            <caption class="sr">Resultados da suspensão por destino</caption>
            <thead><tr><th scope="col">Destino</th><th scope="col">Massa</th><th scope="col">Face aos ${fmt(orig, 1)} kg</th><th scope="col">Material</th><th scope="col">Família do joelho</th><th scope="col">Braço do joelho</th><th scope="col">FS 3D do joelho</th></tr></thead>
            <tbody>${ordem.map((x) => `<tr><th scope="row">${esc(x.nome)}</th><td class="mono">${fmt(x.rover.massa, 1)} kg</td><td class="mono">${sinal(x.rover.delta)} %</td><td>${esc(x.rover.material)}</td><td>${esc(x.rover.familia)}</td><td class="mono">${fmt(x.rover.braco, 2)} kg</td><td class="mono">${fmt(x.rover.fs, 2)}</td></tr>`).join('')}</tbody>
          </table></div>
          <div class="m1-grade m1-grade-det">${fig('m1-passo5', r.tabelaFig.file, r.tabelaFig.alt, r.tabelaFig.legenda)}</div>
        </details>
      </li>
      <li class="m1-passo rv">
        ${pilula(6, c.titulo)}
        <p>${esc(c.resumo)}</p>
        <div class="m1-limites"><h5>${esc(c.limitesTitulo)}</h5><ul>${c.limites.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <details class="m1-det"><summary>${esc(s.detalheBotao)}</summary>
          <ul class="m1-conc">${c.itens.map(([t, x]) => `<li><b>${esc(t)}</b> ${esc(x)}</li>`).join('')}</ul>
        </details>
        <p><a href="#/m2">${esc(c.proximo)}</a></p>
      </li>
    </ol></div>`;
}

export function m1Semanas() {
  return `<div class="block"><h3 class="rv">M1 · semana a semana</h3>${weeksOf('M1')}</div>`;
}

/* ───────── M1 · Escolhe a próxima viagem ───────── */
export function renderViagem() {
  const d = destinos;
  const first = d.destinos.find((x) => x.origem) || d.destinos[0];
  const lab = d.laboratorio;
  const hMax = d.salto.v0 ** 2 / (2 * Math.min(...d.destinos.map((x) => x.g)));
  const pista = (nome, g, id, img) => {
    const h = d.salto.v0 ** 2 / (2 * g);
    const t = (2 * d.salto.v0) / g;
    const tag = id ? 'button' : 'div';
    return `<${tag} ${id ? `type="button" data-id="${id}" style="--dc:${d.destinos.find((x) => x.id === id).cor}" aria-label="Escolher ${esc(nome)}: salto de ${fmt(h * 100, 0)} cm"` : ''} class="lab-lane ${id ? '' : 'ref'}" data-g="${g}">
      <span class="lab-track" style="--f:${(h / hMax).toFixed(3)}"><i class="lab-peak"><b>${fmt(h * 100, 0)} cm</b></i><img src="${asset(`media/m1/rovers/${img}/recorte.webp`)}" alt="" loading="lazy" /></span>
      <span class="lab-n">${esc(nome)}</span><span class="lab-t mono">${fmt(t, 2)} s no ar</span>
    </${tag}>`;
  };
  return `<div class="viagem" data-viagem>
    <div class="vg-head">
      <h3 id="viagem-t">${esc(d.titulo)}</h3>
      <p class="lead">${esc(d.intro)}</p>
    </div>

    <div class="vg-stage" data-stage>
      <div class="vg-ambient" aria-hidden="true"></div>
      <div class="vg-frame">
        <div class="vg-media" data-media></div>
        <video muted playsinline preload="metadata" aria-label="Vídeo do rover a andar neste destino."></video>
        <canvas hidden aria-label="Modelo 3D do rover. Arrasta para rodar."></canvas>
        <div class="vg-load" role="status" hidden></div>
        <p class="vg-hint" hidden>Arrasta para rodar o rover</p>
      </div>
      <div class="vg-over">
        <p class="vg-kicker" data-kicker></p>
        <h4 class="vg-nome" data-nome aria-live="polite"></h4>
        <p class="vg-leitura" data-leitura></p>
      </div>
      <div class="vg-ctrl">
        <div class="vg-modos" role="group" aria-label="Como ver o rover">
          <button type="button" data-modo="movimento">Em movimento</button>
          <button type="button" data-modo="vistas">Vistas</button>
          <button type="button" data-modo="3d">3D</button>
        </div>
        <button type="button" class="icon-btn vg-pause"></button>
      </div>
      <div class="vg-views" role="group" aria-label="Vista do render" hidden>
        ${[['principal', 'Frente'], ['lateral', 'Lado'], ['traseira', 'Trás']].map(([v, r]) => `<button type="button" data-vista="${v}">${esc(r)}</button>`).join('')}
      </div>
    </div>

    <div class="vg-rail" role="radiogroup" aria-label="${esc(d.escolhaRotulo)}">
      ${d.destinos
        .map(
          (x) => `<button type="button" role="radio" class="vg-dest" data-id="${x.id}" aria-checked="${x.id === first.id}" tabindex="${x.id === first.id ? 0 : -1}" style="--dc:${x.cor}">
        <img src="${asset(`media/m1/rovers/${x.id}/recorte.webp`)}" alt="" width="280" height="140" />
        <b>${esc(x.nome)}</b><span class="mono">${fmt(x.g, 2)} m/s²</span>
      </button>`,
        )
        .join('')}
    </div>

    <div class="vg-sheet" data-info aria-live="polite"></div>

    <div class="vg-lab">
      <div class="lab-head">
        <div><h3>${esc(lab.titulo)}</h3><p>${esc(lab.texto)}</p></div>
        <button type="button" class="btn" data-saltar>${esc(lab.botao)}</button>
      </div>
      <div class="lab-scroll"><div class="lab">
        ${pista(lab.terra, d.gTerra, null, 'marte')}
        ${d.destinos.map((x) => pista(x.nome, x.g, x.id, x.id)).join('')}
      </div></div>
      <p class="note">${esc(d.salto.nota)}</p>
    </div>

    <details class="vg-table">
      <summary>Ver a tabela completa dos destinos</summary>
      <div class="table-wrap"><table>
        <caption class="sr">Destinos da próxima viagem</caption>
        <thead><tr><th scope="col">Destino</th><th scope="col">Gravidade</th><th scope="col">Ambiente</th><th scope="col">Porque o escolhemos</th></tr></thead>
        <tbody>${d.destinos.map((x) => `<tr><th scope="row">${esc(x.nome)}</th><td class="mono">${fmt(x.g, 2)} m/s²</td><td>${esc(x.temperatura)}. ${esc(x.ambiente)}</td><td>${esc(x.porque)}</td></tr>`).join('')}</tbody>
      </table></div>
    </details>

    <details class="vg-table vg-fontes">
      <summary>${esc(d.fontesTitulo)}</summary>
      <p class="note">${esc(d.fontesNota)}</p>
      <ol>${d.fontes.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.rotulo)}</a></li>`).join('')}</ol>
    </details>
  </div>`;
}

/* M2 */
export const m2Head = () => `${titleblock('PRV-M02-006', '6/8')}${msHead('m2', m2, 'Ato IV — otimização')}<div class="m1-botoes rv">${roverButton(site.botoes.descarregarFusion)}</div>`;

const fluxo = (f) => `<ol class="flow" style="list-style:none;padding:0">${f.passos.map(([n, r]) => `<li><span class="n">${esc(n)}</span><span class="r">${esc(r)}</span></li>`).join('')}</ol>`;

const videoM2 = (v) => `<figure class="m1-fig rv"><video controls muted playsinline preload="none" poster="${asset(v.poster)}" src="${asset(v.file)}" aria-label="${esc(v.alt)}"></video><figcaption>${rico(v.legenda)}</figcaption></figure>`;

/** Cursor de comparação: duas imagens com a mesma câmara, uma por cima da outra. */
const comparar = (c) => `<figure class="m1-fig rv"><div class="comparar" data-comparar>
    <img src="${asset(c.depois.file)}" alt="${esc(c.alt)}" width="1920" height="1080" loading="lazy" />
    <img class="cmp-antes" src="${asset(c.antes.file)}" alt="" width="1920" height="1080" loading="lazy" />
    <span class="cmp-r esq mono" aria-hidden="true">${esc(c.antes.rotulo)}</span><span class="cmp-r dir mono" aria-hidden="true">${esc(c.depois.rotulo)}</span>
    <i class="cmp-linha" aria-hidden="true"></i>
    <input type="range" min="0" max="100" value="50" aria-label="Comparar ${esc(c.antes.rotulo)} com ${esc(c.depois.rotulo)}" />
  </div><figcaption>${rico(c.legenda)}</figcaption></figure>`;

/** Conteúdo de um bloco do M2 (secção ou parte técnica), a partir de m2.json. */
function m2Bloco(g, x) {
  const f = (i) => fig(g, i.file, i.alt, i.legenda);
  const grade = (itens, cols) => (itens.length === 1 ? f(itens[0]) : `<div class="m1-grade ${cols === 2 ? 'm1-grade-det' : 'm1-grade-3'}">${itens.map(f).join('')}</div>`);
  const figuras = (b) => (b ? `${grade(b.itens, b.cols)}${b.nota ? `<p class="note">${rico(b.nota)}</p>` : ''}` : '');
  const texto = [
    x.destaque ? `<p class="m1-destaque">${esc(x.destaque)}</p>` : '',
    ...(x.texto || []).map((t) => p(rico(t))),
    x.lista ? `<ul class="m1-marcas">${x.lista.map((t) => `<li>${rico(t)}</li>`).join('')}</ul>` : '',
  ].join('');
  const decisao = x.decisao ? decisaoBox({ texto: x.decisao }) : '';
  const lado = x.lado || x.formula;
  return `${lado ? (texto || decisao ? `<div class="m1-duas m1-duas-topo"><div>${texto}${decisao}</div>${f(lado)}</div>` : `<div class="m2-so">${f(lado)}</div>`) : texto}
    ${x.numeros ? `<div class="m2-numeros">${figs(x.numeros)}</div>` : ''}
    ${figuras(x.figuras)}
    ${figuras(x.figuras2)}
    ${x.tabela ? tabela(x.tabela.legenda, x.tabela.colunas, x.tabela.linhas.map((l) => l.map(rico))) : ''}
    ${x.nota ? `<p class="note">${rico(x.nota)}</p>` : ''}
    ${(x.fluxos || []).map(fluxo).join('')}
    ${x.limites ? `<div class="m1-limites">${lista(x.limites.itens)}</div>` : ''}
    ${lado ? '' : decisao}
    ${x.detalhe ? grade(x.detalhe, x.detalhe.length === 2 ? 2 : 3) : ''}`;
}


/* ───────── M2 · Suspensão evolutiva (Nuno) ───────── */
const simplesBox = (t) => `<aside class="m2-simples"><h5>${esc(m2s.simplesTitulo)}</h5><p>${esc(t)}</p></aside>`;
const m2Tabela = (t) => (t ? `<h4 class="m1-lista-t m1-sep-p">${esc(t.titulo)}</h4>${tabela(t.titulo, t.colunas, t.linhas.map((l) => l.map(esc)))}` : '');
/** Imagem (com ampliação) ou vídeo com legenda e poster. */
const m2Media = (grupo, x) =>
  x.kind === 'video'
    ? `<figure class="m1-fig m2-video rv"><video src="${asset(x.file)}" poster="${asset(x.poster)}" muted loop playsinline controls preload="none" data-auto aria-label="${esc(x.alt)}"></video><figcaption>${esc(x.legenda)}</figcaption></figure>`
    : fig(grupo, x.file, x.alt, x.legenda);

/** Um passo da suspensão do Nuno, à vista; os pormenores ficam em «Ver detalhe». */
function passoM2(n, x, { meio = '' } = {}) {
  const [princ, ...resto] = x.media || [];
  const g = `m2-${x.id}`;
  const texto = `<p>${esc(x.resumo)}</p>${x.simples ? simplesBox(x.simples) : ''}${x.decisao ? decisaoBox(x.decisao) : ''}`;
  return `<li class="m1-passo" id="m2-${x.id}">${pilula(n, x.titulo)}
    ${princ ? `<div class="m1-duas m1-duas-topo"><div>${texto}</div>${m2Media(g, princ)}</div>` : texto}
    ${meio}
    <details class="m1-det"><summary>${esc(m2s.detalheBotao)}</summary>
      <ul>${x.detalhe.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      ${resto.length ? `<div class="m1-grade m1-grade-det">${resto.map((f) => m2Media(g, f)).join('')}</div>` : ''}
    </details></li>`;
}

function m2Suspensao(sec) {
  const s = m2s;
  const f = s.final;
  const c = s.conclusoes;
  const formul = (x) => (x ? `<div class="m2-form"><h5>${esc(x.titulo)}</h5><dl>${x.linhas.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${bold(b)}</dd></div>`).join('')}</dl></div>` : '');
  const explorador = (x) =>
    x
      ? `<div class="m2-explorador" data-explorador><h4 class="m1-lista-t">${esc(x.titulo)}</h4><p>${esc(x.texto)}</p>
        <div class="m2-chips" role="group" aria-label="Escolher o algoritmo">${Object.entries(m2Aval).map(([k, a]) => `<button type="button" data-alg="${k}" aria-pressed="${k === 'C'}">${esc(a.nome)}</button>`).join('')}</div>
        <div class="chart" data-grafico></div>
        <label class="m2-range"><span>Geração</span><input type="range" min="0" max="7" step="1" value="7" aria-label="Geração" /></label>
        <p class="note" data-info aria-live="polite"></p></div>`
      : '';
  const meio = (x) => `${formul(x.formulacao)}${m2Tabela(x.tabela)}${x.notaTabela ? `<p class="note">${esc(x.notaTabela)}</p>` : ''}${explorador(x.explorador)}`;
  const kg = (x) => `${fmt(x, 2)} kg`;
  const seletor = `<div class="m2-seletor" data-seletor-peca>
      <div class="m2-chips" role="group" aria-label="${esc(f.seletorAria)}">${f.pecas.map((p) => `<button type="button" data-peca="${p.id}" aria-pressed="false">${esc(p.nome)}</button>`).join('')}</div>
      <div class="m1-duas m1-duas-topo"><figure class="m1-susp-fig"><img data-peca-img alt="" width="1600" height="1000" /></figure><div data-peca-txt aria-live="polite"></div></div></div>
    <div class="m2-comp-bloco"><h4 class="m1-lista-t m1-sep-p">${esc(f.comparadorTitulo)}</h4><p>${esc(f.comparadorTexto)}</p>
      <div class="m2-comp" data-comparador><img src="${asset('media/m2/suspensao/comparador_depois_M2.webp')}" alt="Suspensão final do M2, com as peças a laranja." width="1600" height="900" loading="lazy" />
        <img class="m2-antes" src="${asset('media/m2/suspensao/comparador_antes_M1.webp')}" alt="Suspensão de Marte do M1, com as peças a cinzento claro." width="1600" height="900" loading="lazy" />
        <span class="m2-comp-l">${esc(f.comparadorRotulos[0])}</span><span class="m2-comp-r">${esc(f.comparadorRotulos[1])}</span>
        <input type="range" min="0" max="100" value="50" aria-label="${esc(f.comparadorTexto)}" /></div></div>
    ${tabela(f.titulo, f.colunas, [...f.pecas.map((p) => [esc(p.nome), kg(p.massaM1), kg(p.massa), fmt(p.fs50, 2), fmt(p.fs150, 2)]), ['Total por lado', kg(f.total.massaM1), kg(f.total.massa), '', '']])}`;
  const nP = s.passos.length;
  return `<div data-m2-suspensao>${pessoaHead(sec)}
    <p class="m1-destaque m1-apoio rv">${esc(s.apoio)}</p>
    <p class="rv">${esc(s.m1m2)} <a href="#/m1/suspensao">${esc(s.m1m2Link)}</a>.</p>
    ${figs(s.numeros)}
    <div class="m2-minuto rv"><h4 class="m1-lista-t">${esc(s.minuto.titulo)}</h4><p>${esc(s.minuto.texto)}</p>
      <ol class="m1-fluxo m2-fluxo">${s.minuto.passos.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol>
      <details class="m1-det"><summary>${esc(s.glossarioTitulo)}</summary><dl class="m2-gloss">${s.glossario.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></details></div>
    <ol class="m1-passos">
      ${s.passos.map((x, i) => passoM2(i + 1, x, { meio: meio(x) })).join('')}
      ${passoM2(nP + 1, f, { meio: seletor })}
      ${passoM2(nP + 2, s.fabrico, { meio: meio(s.fabrico) })}
      ${passoM2(nP + 3, s.revisao, { meio: meio(s.revisao) })}
      <li class="m1-passo" id="m2-conclusoes">${pilula(nP + 4, c.titulo)}<p>${esc(c.resumo)}</p>
        <ul class="m1-conc">${c.itens.map(([t, x]) => `<li><b>${esc(t)}</b> ${esc(x)}</li>`).join('')}</ul>
        <div class="m1-limites"><h5>${esc(c.limitesTitulo)}</h5><ul>${c.limites.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></li>
    </ol></div>`;
}

/* ───────── M2 · Suspensão do David: o texto e as imagens dele, pela ordem original ───────── */
const foto = (i) => `<figure><button type="button" class="gal-t" data-gal="m2-david" data-full="${esc(i.file)}" data-alt="${esc(i.legenda || i.alt)}" aria-label="Ampliar: ${esc(i.legenda || i.alt)}"><img src="${asset(i.file)}" alt="${esc(i.legenda || i.alt)}" width="${i.w}" height="${i.h}" loading="lazy" decoding="async" /></button>${i.legenda ? `<figcaption>${esc(i.legenda)}</figcaption>` : ''}</figure>`;
const relato = (blocos) =>
  blocos
    .map((b) => (b.imagens ? `<div class="m2-fotos">${b.imagens.map(foto).join('')}</div>` : b.itens ? `<ul class="m1-marcas">${b.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : p(esc(b.p))))
    .join('');

/* ───────── M2 · Secções da página ───────── */
const m2Sub = (t) => `<h4 class="m2-sub">${esc(t)}</h4>`;
const cabeca = (s) => `<header class="m1-parte rv"><h3>${esc(s.titulo)}</h3>${s.responsavel ? `<p class="m1-quem">${esc(s.responsavel)}</p>` : ''}${s.botoes ? botoes(s.botoes) : ''}</header>`;

/** Início de cada suspensão: igual nas três (nome, ferramentas, downloads e o render com a mesma câmara). */
const pessoaHead = (x) => `<header class="m1-parte"><h3>${esc(x.titulo)}</h3>${x.subtitulo ? `<p class="m2-subtitulo">${esc(x.subtitulo)}</p>` : ''}<p class="m1-quem">${esc(x.responsavel)}</p>${botoes(x.botoes)}</header>
  <div class="m2-render">${fig(`m2-${x.id}`, x.render.file, x.render.alt, x.render.legenda)}</div>`;

/** Um único bloco que abre, com subtítulos lá dentro (nunca outro bloco). */
const m2Detalhe = (g, d) => `<details class="m2-abre"><summary>${esc(d.titulo)}</summary><div class="m2-dentro">${d.itens.map((x) => `<section class="m2-tema">${m2Sub(x.titulo)}${m2Bloco(g, x)}</section>`).join('')}</div></details>`;
const m2Tab = (t) => tabela(t.legenda, t.colunas, t.linhas.map((l) => l.map(rico)));

const m2Rafael = (x, g) => `${pessoaHead(x)}
  <div class="m2-geral">${x.destaque ? `<p class="m1-destaque">${esc(x.destaque)}</p>` : ''}${x.texto.map((t) => p(rico(t))).join('')}
    <div class="m2-numeros">${figs(x.numeros)}</div>
    ${m2Sub(x.comoTitulo)}
    <ol class="m2-como">${x.passos.map((q, i) => `<li>${pilula(i + 1, q.titulo)}${fig(g, q.figura.file, q.figura.alt, q.figura.legenda)}<p>${rico(q.texto)}</p></li>`).join('')}</ol>
    ${x.tabelas.map((q) => `<div>${m2Sub(q.titulo)}${m2Tab(q.tabela)}${q.nota ? `<p class="note">${rico(q.nota)}</p>` : ''}</div>`).join('')}
    <div>${m2Detalhe(g, x.detalhe)}</div></div>`;

const m2David = (x) => `${pessoaHead(x)}
  <div class="m2-geral"><p class="m1-destaque">${esc(x.destaque)}</p>
    <div class="m2-numeros">${figs(x.numeros)}</div>
    ${m2Sub(x.comoTitulo)}
    ${relato(x.relato.abertura)}
    ${x.relato.partes.map((q) => `${m2Sub(q.titulo)}${relato(q.blocos)}`).join('')}
    ${m2Sub(x.relato.fechoTitulo)}${relato(x.relato.fecho)}</div>`;

function m2Rover(s) {
  const c = s.configurador;
  const grupo = (rot, attr, itens) => `<div class="cfg-grupo"><h4 id="cfg-${attr}">${esc(rot)}</h4><div class="m2-chips" role="group" aria-labelledby="cfg-${attr}">${itens.map((x) => `<button type="button" data-${attr}="${x.id}" aria-pressed="false">${esc(x.nome)}</button>`).join('')}</div></div>`;
  return `<div class="block">${cabeca(s)}
    <div class="cfg" data-configurador>
      <div class="cfg-3d"><div class="cfg-palco"><canvas tabindex="0" role="img"></canvas><img class="cfg-img" alt="" width="1920" height="1080" />
        <div class="cfg-ferr" role="toolbar" aria-label="Vista do rover">
          <button type="button" class="icon-btn" data-act="repor" aria-label="Repor a vista" title="Repor a vista (0)">${icon.reset}</button>
          <button type="button" class="icon-btn" data-act="mais" aria-label="Ampliar" title="Ampliar (+)">${icon.plus}</button>
          <button type="button" class="icon-btn" data-act="menos" aria-label="Afastar" title="Afastar (−)">${icon.minus}</button>
        </div>
        <p class="cfg-estado" role="status" hidden>A carregar a peça…</p></div>
        <p class="cfg-ajuda">${esc(c.ajuda)}</p></div>
      <div class="cfg-lado">${grupo('Chassis', 'chassis', c.chassis)}${grupo('Suspensão', 'susp', c.suspensoes)}
        <div class="cfg-dados" aria-live="polite"></div></div>
    </div>
    <div class="m2-cursor">${comparar(s.comparar)}</div></div>`;
}

function m2Suspensoes(s) {
  return `<div class="block">${cabeca(s)}${s.texto.map((t) => `<p>${rico(t)}</p>`).join('')}
    <div class="m2-pessoas" data-pessoas>
      <div class="m2-escolha" role="tablist" aria-label="Escolher a suspensão">${s.pessoas
        .map((x, i) => `<button type="button" role="tab" id="tab-${x.id}" aria-controls="m2-${x.id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-rota="#/m2/${x.id}"><b>${esc(x.nome)}</b><span>${esc(x.resumo)}</span></button>`)
        .join('')}</div>
      ${s.pessoas
        .map((x, i) => `<div role="tabpanel" id="m2-${x.id}" aria-labelledby="tab-${x.id}"${i ? ' hidden' : ''}>${x.modulo === 'nuno' ? m2Suspensao(x) : x.relato ? m2David(x) : m2Rafael(x, `m2-${x.id}`)}</div>`)
        .join('')}
    </div></div>`;
}

const m2Chassis = (s) => `<div class="block">${cabeca(s)}
  <div class="m2-geral">${m2Bloco('m2-chassis', { ...s, nota: '' })}
    <p class="note">${rico(s.nota)}</p>
    <div class="m1-duas m1-duas-topo">${s.metodos.map((x) => `<div>${m2Sub(x.titulo)}${fig('m2-chassis', x.figura.file, x.figura.alt, x.figura.legenda)}${x.texto.map((t) => p(rico(t))).join('')}</div>`).join('')}</div>
    <div>${s.detalhes.map((d) => m2Detalhe('m2-chassis', d)).join('')}</div></div></div>`;

function m2Comparacao(s) {
  const tres = (l, g) => `<div class="m1-grade m1-grade-3">${l.map((i) => fig(g, i.file, i.alt, i.legenda)).join('')}</div>`;
  return `<div class="block">${cabeca(s)}
    <div class="m2-geral">${s.texto.map((t) => p(rico(t))).join('')}${tres(s.suspensoes, 'm2-comp-susp')}
      ${m2Sub(s.joelhosTitulo)}${tres(s.joelhos, 'm2-comp-joelhos')}
      <div>${m2Sub(s.tabelaTitulo)}${m2Tab(s.tabela)}</div>
      <div>${m2Sub(s.massasTitulo)}${m2Tab(s.massas)}<p class="note">${esc(s.massasNota)}</p></div>
      <div>${m2Sub(s.pecasTitulo)}${m2Tab(s.pecas)}<p class="note">${esc(s.nota)}</p></div>
      <div class="m2-escolhida"><h4>${esc(s.escolha.titulo)}</h4><p>${esc(s.escolha.texto)}</p>
        <ul class="m1-conc">${s.escolha.itens.map(([t, x]) => `<li><b>${esc(t)}</b> ${esc(x)}</li>`).join('')}</ul>
      </div></div></div>`;
}

/** Secções da página M2, pela ordem de m2.json, e as semanas no fim. */
const M2_TIPOS = { rover: m2Rover, suspensoes: m2Suspensoes, chassis: m2Chassis, comparacao: m2Comparacao };
export const m2Secs = [
  ...m2.seccoes.map((s) => ({ id: s.id, rotulo: s.rotulo, render: () => M2_TIPOS[s.tipo](s) })),
  { id: 'semanas', rotulo: 'Semana a semana', render: () => `<div class="block"><h3 class="rv">M2 · semana a semana</h3>${weeksOf('M2')}</div>` },
];

function renderViewer() {
  return `<div class="viewer rv" id="viewer" role="region" aria-label="Visualizador 3D do rover">
    <canvas tabindex="0" aria-label="Modelo 3D do rover. Setas rodam, + e − ampliam, 0 repõe a vista, E explode."></canvas>
    <div class="v-hotspots"></div>
    <div class="v-ui v-chips" role="group" aria-label="Subsistemas">
      ${subs.subsistemas.map((s) => `<div class="chip" data-id="${s.id}"><button type="button" data-act="select" aria-pressed="false"><span class="swatch" style="background:${s.cor}"></span><i>${String(s.n).padStart(2, '0')}</i>${esc(s.nome)}</button><button type="button" class="eye" aria-pressed="false" aria-label="Ocultar ${esc(s.nome)}">${icon.eye}</button></div>`).join('')}
      <button type="button" class="all chips-all">MOSTRAR TUDO</button>
    </div>
    <div class="v-ui v-tools" role="toolbar" aria-label="Ferramentas do visualizador">
      <button class="icon-btn" data-act="reset" aria-label="Repor vista" title="Repor vista (0)">${icon.reset}</button>
      <button class="icon-btn" data-act="explode" aria-pressed="false" aria-label="Vista explodida" title="Vista explodida (E)">${icon.explode}</button>
      <button class="icon-btn" data-act="rotate" aria-pressed="true" aria-label="Rotação automática" title="Rotação automática">${icon.rotate}</button>
      <button class="icon-btn" data-act="zoom-in" aria-label="Ampliar" title="Ampliar (+)">${icon.plus}</button>
      <button class="icon-btn" data-act="zoom-out" aria-label="Afastar" title="Afastar (−)">${icon.minus}</button>
      <button class="icon-btn" data-act="fullscreen" aria-pressed="false" aria-label="Ecrã inteiro" title="Ecrã inteiro">${icon.full}</button>
    </div>
    <p class="v-ui v-hint">Arrastar: rodar · Rolar: ampliar · Botão direito / dois dedos: deslocar · ● Hotspots: informação</p>
    <aside class="v-info" aria-live="polite" aria-label="Informação do subsistema"></aside>
    <div class="v-load" role="status"><span>A carregar o modelo 3D…</span><div class="meter"><i></i></div><span class="pct">0 %</span></div>
    <div class="v-fallback"><img src="./media/m0/render_rover.webp" alt="Render do rover Perseverance modelado pela equipa." /><p class="mono" style="font-size:.74rem;color:var(--dust)">WebGL indisponível — a mostrar imagem estática.</p></div>
  </div>`;
}

/* ───────── Rover final ───────── */
export function renderRoverFinal() {
  const r = roverFinal;
  const v = r.marte;
  return `<div class="wrap">
    ${titleblock('PRV-RVF-007', '7/8')}
    ${sectionHead('rover-final', 'O nosso projeto', r.titulo, r.texto)}
  </div>
    <div class="rf" data-rover-final>
      <div class="rf-palco"><canvas role="img" aria-label="${esc(r.alt)}"></canvas><img src="${asset(r.reserva.file)}" alt="${esc(r.reserva.alt)}" width="1600" height="900" loading="lazy" /></div>
      <ol class="rf-passos">${r.passos
        .map((x) => `<li data-passo><div class="rf-ficha"><h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p>
          ${x.dados.length ? `<dl>${x.dados.map(([k, y]) => `<div><dt>${esc(k)}</dt><dd>${esc(y)}</dd></div>`).join('')}</dl>` : ''}
          ${x.botoes ? roverButton(site.botoes.descarregarFusion) : ''}
          <a class="rf-link" href="#${x.link.rota}">${esc(x.link.rotulo)} →</a></div></li>`)
        .join('')}</ol>
    </div>
  <div class="wrap">
    <div class="block"><h3 class="rv">${esc(v.titulo)}</h3>
      <div class="m1-grade m1-grade-det">${fig('rover-final', v.imagem.file, v.imagem.alt, v.imagem.legenda)}${videoM2(v.video)}</div></div>
  </div>`;
}

/* ───────── Equipa ───────── */
export function renderEquipa() {
  const e = equipa;
  return `<div class="wrap">
    ${titleblock('PRV-EQP-008', '8/8')}
    ${sectionHead('equipa', 'Equipa', e.titulo, e.texto)}
    <div class="team">${e.membros.map((m) => `<article class="member rv">${slot(m.foto, { ar: 'ar-4-5' })}<div class="body"><span class="role">${tbc(m.funcao)}</span><h3>${tbc(m.nome)}</h3>
      <div class="meta"><span>${tbc(m.mec)}</span><span>${tbc(m.email)}</span></div><h4>Subsistemas</h4><ul class="chips">${m.subsistemas.map((s) => `<li>${tbc(s)}</li>`).join('')}</ul></div></article>`).join('')}</div>
    <div class="block"><h3 class="rv">${esc(e.matrizTitulo)}</h3>
      <div class="table-wrap rv"><table class="matrix"><thead><tr><th>Pessoa</th>${e.matrizColunas.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${e.matriz.map((row, i) => `<tr><th scope="row">${tbc(e.membros[i].nome)}</th>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="note">${esc(e.matrizNota)}</p></div>
  </div>`;
}

/* ───────── Declaração de IA (só na página inicial) ───────── */
export const renderIA = () => `<div class="wrap">
    <section class="ia rv" aria-labelledby="ia-t">
      <div><h3 id="ia-t">${esc(ia.titulo)}</h3><p>${esc(ia.texto)}</p></div>
      <dl>${ia.itens.map((i) => `<dt>${esc(i.rotulo)}</dt><dd>${tbc(i.valor)}${falta(i.falta)}${i.links ? `<span class="dl-links">${i.links.map((l) => `<a href="${asset(l.ficheiro)}" download>${icon.down}${esc(l.rotulo)}</a>`).join('')}</span>` : ''}</dd>`).join('')}</dl>
    </section>
  </div>`;

/* ───────── Rodapé ───────── */
export function renderRodape() {
  return `<div class="wrap">
    <div class="foot-row">
      <div>
        <div class="foot-logo logo-slot" aria-hidden="true"></div>
        <p style="margin-top:16px">${esc(site.rodape.texto)}</p>
        <p>${esc(site.docentes)}</p>
        <p>${esc(site.rodape.creditos)}</p>
        <p class="hint">${esc(site.rodape.dica)}</p>
      </div>
      <div class="sol" aria-label="Contador de Sol">
        <div class="big" data-sol>—</div>
        <div class="lbl">Sol marciano · missão Perseverance</div>
        <div class="sub">Dia solar contado desde a aterragem (18 fev 2021, Sol 0). 1 Sol = 24 h 39 min 35 s.</div>
      </div>
    </div>
  </div>`;
}

export function renderEgg() {
  return `<div class="card">
    <h2 id="egg-t">Dare Mighty Things</h2>
    <p>O paraquedas do Perseverance escondia uma mensagem em código binário, em faixas laranja e brancas, e as coordenadas do JPL. Aqui está a mensagem em ASCII de 7 bits, uma letra por bloco.</p>
    <div class="chute" data-chute></div>
    <button class="btn" data-egg-close>Fechar</button>
  </div>`;
}
