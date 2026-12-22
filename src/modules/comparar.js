// Cursor de comparação: o controlo deslizante (rato, dedo ou teclado) destapa uma imagem sobre a outra.
export function initComparar(root) {
  const r = root.querySelector('input');
  const aplicar = () => root.style.setProperty('--x', `${r.value}%`);
  r.addEventListener('input', aplicar);
  aplicar();
}
