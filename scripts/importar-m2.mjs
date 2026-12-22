// Converte as imagens do M2 para WebP (mesmos nomes) e cria as miniaturas dos slides das semanas.
// Uso: node scripts/importar-m2.mjs <pasta img/ do material do M2>
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const origem = process.argv[2];
const SAIDA = 'public/media/m2';
// O fluxo e a tabela da metodologia são HTML na página, por isso estas duas imagens ficam de fora.
const FORA = ['01_workflow_rafael.png', '02_metodologia_tabela.png'];
const pngs = async (d) => (await readdir(d)).filter((f) => f.endsWith('.png') && !FORA.includes(f));

await mkdir(path.join(SAIDA, 'semanas'), { recursive: true });
for (const f of await pngs(origem)) {
  await sharp(path.join(origem, f)).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 84, effort: 5 }).toFile(path.join(SAIDA, f.replace('.png', '.webp')));
}
for (const f of await pngs(path.join(origem, 'semanas'))) {
  const base = path.join(SAIDA, 'semanas', f.replace('.png', ''));
  const img = path.join(origem, 'semanas', f);
  await sharp(img).webp({ quality: 80, effort: 5 }).toFile(`${base}.webp`);
  await sharp(img).resize(480).webp({ quality: 68, effort: 5 }).toFile(`${base}_t.webp`);
}
console.log('ok');
