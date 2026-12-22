// Rover final a montar-se com o scroll: cada passo do texto traz as suas peças para o lugar.
// Usa os mesmos GLB do configurador, no referencial do CAD (metros, frente em +Z, lado direito em +X).
import * as THREE from 'three';
import { createStage, loadGLB } from '../lib/rover.js';
import { clamp, hasWebGL, reducedMotion } from '../lib/util.js';
import { onLeave } from '../lib/lifecycle.js';

const CENTRO = new THREE.Vector3(0, 0.42, 0.37);
const CHAO = -0.687;
const RAIO = 2.05;
const LARANJA = new THREE.Color('#ff7a00');
const lado = (n) => (n.includes('_esq') ? -1 : 1);
// Ficheiro → passo em que entra e de onde vem cada objeto.
const PECAS = {
  chassis_solidworks: { passo: 0, de: () => [0, 1.6, 0] },
  suspensao_nuno: { passo: 1, de: (n) => [lado(n) * (n.startsWith('rodas') ? 2.6 : 1.5), 0, 0] },
  diferencial: { passo: 1, de: () => [0, 1.3, 0] },
  braco: { passo: 2, de: () => [0, 0.2, 2.2] },
  mastro: { passo: 2, de: () => [0, 1.8, 0] },
};
const suave = (t) => 1 - (1 - t) ** 3;

export function initRoverFinal(root) {
  if (!root) return;
  const semGL = () => root.classList.add('nogl');
  if (!hasWebGL()) return semGL();
  const canvas = root.querySelector('canvas');
  const passos = [...root.querySelectorAll('[data-passo]')];
  let stage;
  try {
    stage = createStage(canvas, { floorY: CHAO - CENTRO.y - 0.01, envIntensity: 0.4 });
  } catch (e) {
    console.warn('[rover final] sem WebGL', e);
    return semGL();
  }
  const grupo = new THREE.Group();
  grupo.position.copy(CENTRO).negate();
  stage.scene.add(grupo);
  const itens = [];
  const atual = passos.map(() => 0);
  let volta = 0;
  let visivel = false;
  let acabou = false;

  const alvo = (i) => {
    const h = innerHeight;
    return clamp((h * 0.92 - passos[i].getBoundingClientRect().top) / (h * 0.5), 0, 1);
  };
  const ciclo = () => {
    if (acabou || !visivel) return;
    requestAnimationFrame(ciclo);
    const calmo = reducedMotion();
    passos.forEach((_, i) => (atual[i] += (alvo(i) - atual[i]) * (calmo ? 1 : 0.12)));
    for (const { o, base, de, passo, mats } of itens) {
      const t = suave(atual[passo]);
      o.visible = t > 0.001;
      o.position.copy(base).addScaledVector(de, 1 - t);
      // As 7 peças otimizadas ficam a laranja enquanto se fala da suspensão.
      if (mats) mats.forEach((m) => m.color.copy(m.userData.cor).lerp(LARANJA, atual[1] * (1 - (atual[2] || 0))));
    }
    const total = atual.reduce((a, b) => a + b, 0) / atual.length;
    if (!calmo && total > 0.97) volta += 0.0025;
    const { camera } = stage;
    // No computador, o texto ocupa a esquerda da caixa: o rover fica centrado no espaço que sobra.
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const texto = innerWidth > 860 ? 0.26 : 0;
    camera.setViewOffset(w, h, (-w * texto) / 2, 0, w, h);
    const meio = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect * (1 - texto));
    const d = RAIO / Math.sin(Math.atan(meio));
    const a = -0.6 + total * 1.35 + volta;
    camera.position.set(Math.sin(a) * d * 0.94, d * 0.33, Math.cos(a) * d * 0.94);
    camera.lookAt(0, 0, 0);
    stage.render();
  };

  Promise.all(Object.keys(PECAS).map((p) => loadGLB(`models/config/${p}.glb`)))
    .then((glbs) => {
      if (acabou) return;
      Object.entries(PECAS).forEach(([p, { passo, de }], i) => {
        const cena = glbs[i].scene.clone(true);
        grupo.add(cena);
        const objetos = p === 'suspensao_nuno' ? [...cena.children] : [cena];
        objetos.forEach((o) => {
          let mats = null;
          if (/^(barras|joelho)/.test(o.name)) {
            mats = [];
            o.traverse((m) => {
              if (!m.isMesh) return;
              m.material = m.material.clone();
              m.material.userData.cor = m.material.color.clone();
              mats.push(m.material);
            });
          }
          itens.push({ o, passo, mats, base: o.position.clone(), de: new THREE.Vector3(...de(o.name)) });
        });
      });
      root.dataset.pronto = '1';
    })
    .catch((e) => {
      console.warn('[rover final] falha ao carregar uma peça', e);
      semGL();
    });

  const io = new IntersectionObserver(([e]) => {
    const antes = visivel;
    visivel = e.isIntersecting;
    if (visivel && !antes) ciclo();
  });
  io.observe(root);
  onLeave(() => {
    acabou = true;
    io.disconnect();
    grupo.clear();
    stage.dispose();
  });
}
