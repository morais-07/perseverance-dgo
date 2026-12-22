// Configurador do rover final: troca o chassis e a suspensão sem mexer na câmara nem na escala.
// Cada peça é um GLB no referencial do CAD (metros, frente em +Z), por isso todas encaixam sem ajustes próprios.
import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createStage, loadGLB } from '../lib/rover.js';
import { asset, clamp, esc, hasWebGL, reducedMotion } from '../lib/util.js';
import { onLeave } from '../lib/lifecycle.js';

const CENTRO = new THREE.Vector3(0, 0.42, 0.37); // centro comum às 9 combinações
const CHAO = -0.687; // ponto mais baixo das rodas
const RAIO = 2.05;
// No BeeGraphy, o braço e o mastro estão noutro sítio: (0, +191, −67) e (+11, −442, −8) mm no CAD (X para trás, Y para a esquerda, Z para cima).
const DESVIO = { beegraphy: { braco: [-0.191, -0.067, 0], mastro: [0.442, -0.008, -0.011] } };
const ficheiro = (p) => `models/config/${p}.glb`;

export function initConfigurador(root, c, pedido) {
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const canvas = $('canvas');
  const img = $('.cfg-img');
  const estado = $('.cfg-estado');
  const existe = (l, id) => l.some((x) => x.id === id);
  let [chassis, suspensao] = c.inicial;
  let palco = null;
  let vez = 0;

  const ler = (extra) => {
    const [a, b] = String(extra || '').split('-');
    if (!existe(c.chassis, a) || !existe(c.suspensoes, b)) return false;
    [chassis, suspensao] = [a, b];
    return true;
  };

  function dados() {
    const a = c.chassis.find((x) => x.id === chassis);
    const b = c.suspensoes.find((x) => x.id === suspensao);
    const ficha = (t, x) => `<div class="cfg-ficha"><h4>${esc(t)}</h4><p>${esc(x.texto)}</p>
      ${x.dados.length ? `<dl>${x.dados.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div>`;
    $('.cfg-dados').innerHTML = `${ficha(`Chassis ${a.nome}`, a)}${ficha(`Suspensão do ${b.nome}`, b)}`;
    root.querySelectorAll('[data-chassis]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.chassis === chassis)));
    root.querySelectorAll('[data-susp]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.susp === suspensao)));
    canvas.setAttribute('aria-label', `Modelo 3D do rover com o chassis ${a.nome} e a suspensão do ${b.nome}. As setas rodam, + e − ampliam e 0 repõe a vista.`);
    return c.alt.replace('{chassis}', a.nome).replace('{suspensao}', b.nome);
  }

  const imagem = (alt) => {
    img.src = asset(`media/m2/config_${chassis}_${suspensao}.webp`);
    img.alt = alt;
  };
  const semGL = () => {
    root.classList.add('nogl');
    estado.hidden = true;
    imagem(dados());
  };

  async function mostrar() {
    const alt = dados();
    if (root.classList.contains('nogl')) return imagem(alt);
    if (!palco) return;
    const minha = ++vez;
    const pecas = [`chassis_${chassis}`, `suspensao_${suspensao}`, 'diferencial', 'braco', 'mastro'];
    const espera = setTimeout(() => (estado.hidden = false), 150); // só avisa se a peça demorar
    try {
      const glbs = await Promise.all(pecas.map((p) => loadGLB(ficheiro(p))));
      if (minha !== vez || !palco) return; // entretanto escolheram outra
      palco.grupo.clear();
      pecas.forEach((p, i) => {
        const o = glbs[i].scene;
        o.position.fromArray(DESVIO[chassis]?.[p] || [0, 0, 0]);
        palco.grupo.add(o);
      });
      root.dataset.pronto = `${chassis}-${suspensao}`;
    } catch (e) {
      console.warn('[configurador] falha ao carregar uma peça', e);
      if (minha === vez) semGL();
    } finally {
      clearTimeout(espera);
      if (minha === vez) estado.hidden = true;
    }
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chassis], [data-susp]');
    if (!b) return;
    if (b.dataset.chassis) chassis = b.dataset.chassis;
    else suspensao = b.dataset.susp;
    history.replaceState(null, '', `#/m2/rover/${chassis}-${suspensao}`);
    mostrar();
  });
  // O endereço também muda a escolha, sem recarregar a página.
  root.addEventListener('configurar', (e) => ler(e.detail) && mostrar());

  ler(pedido);
  if (!hasWebGL()) return semGL();

  function criarPalco() {
    const stage = createStage(canvas, { floorY: CHAO - CENTRO.y - 0.01, envIntensity: 0.4 });
    const grupo = new THREE.Group();
    grupo.position.copy(CENTRO).negate();
    stage.scene.add(grupo);
    const { camera } = stage;
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = RAIO * 1.1;
    controls.maxDistance = RAIO * 9;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.enableZoom = false; // a roda do rato só amplia depois de se clicar no rover, para não prender o scroll da página
    canvas.style.touchAction = 'pan-y'; // no telemóvel, deslizar na vertical continua a descer a página
    const casa = () => {
      const meio = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect);
      return new THREE.Vector3(1, 0.5, 1.25).normalize().multiplyScalar(RAIO / Math.sin(Math.atan(meio)) * 0.92);
    };
    camera.position.copy(casa());
    controls.update();

    // Enquanto ninguém mexer na câmara, a vista ajusta-se ao tamanho da janela.
    let mexida = false;
    controls.addEventListener('start', () => (mexida = true));
    const ajustar = new ResizeObserver(() => requestAnimationFrame(() => !mexida && camera.position.copy(casa())));
    ajustar.observe(canvas);
    onLeave(() => ajustar.disconnect());

    const repor = () => {
      mexida = false;
      const p0 = camera.position.clone();
      const p1 = casa();
      const o = { k: 0 };
      gsap.to(o, { k: 1, duration: reducedMotion() ? 0 : 0.8, ease: 'power3.inOut', onUpdate: () => camera.position.lerpVectors(p0, p1, o.k) });
    };
    const zoom = (f) => (mexida = true) && camera.position.setLength(clamp(camera.position.length() * f, controls.minDistance, controls.maxDistance));
    const rodar = (dt, dp) => {
      mexida = true;
      const s = new THREE.Spherical().setFromVector3(camera.position);
      s.theta += dt;
      s.phi = clamp(s.phi + dp, 0.15, controls.maxPolarAngle);
      camera.position.setFromSpherical(s);
    };
    const ACOES = { repor, mais: () => zoom(0.82), menos: () => zoom(1.22) };
    root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => ACOES[b.dataset.act]()));
    const TECLAS = {
      ArrowLeft: () => rodar(-0.12, 0), ArrowRight: () => rodar(0.12, 0), ArrowUp: () => rodar(0, -0.12), ArrowDown: () => rodar(0, 0.12),
      '+': ACOES.mais, '=': ACOES.mais, '-': ACOES.menos, _: ACOES.menos, 0: repor,
    };
    canvas.addEventListener('keydown', (e) => {
      if (!TECLAS[e.key] || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      TECLAS[e.key]();
    });
    canvas.addEventListener('pointerdown', () => (controls.enableZoom = true));
    canvas.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !e.buttons && (controls.enableZoom = false));
    return { stage, grupo, controls, camera };
  }

  let visivel = false;
  let acabou = false;
  const ciclo = () => {
    if (acabou || !visivel) return;
    requestAnimationFrame(ciclo);
    palco.controls.update();
    palco.stage.render();
  };
  const io = new IntersectionObserver(
    ([e]) => {
      const antes = visivel;
      visivel = e.isIntersecting;
      if (visivel && !palco) {
        try {
          palco = criarPalco();
        } catch (err) {
          console.warn('[configurador] sem WebGL', err);
          return semGL();
        }
        root.__cfg = palco; // útil para depuração na consola
        mostrar();
      }
      if (visivel && !antes && palco) ciclo();
    },
    { rootMargin: '300px 0px' },
  );
  dados();
  io.observe(root);
  onLeave(() => {
    acabou = true;
    io.disconnect();
    palco?.grupo.clear();
    palco?.controls.dispose();
    palco?.stage.dispose();
    palco = null;
  });
}
