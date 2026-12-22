// Gera docs/conteudo-em-falta.md: lista de todos os slots de media (ficheiro → secção → descrição → dimensões),
// com o estado atual (existe / em falta). Corre com:  npm run slots
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const C = 'src/content';
const read = (f) => JSON.parse(readFileSync(join(C, f), 'utf8'));
const rows = [];
const add = (secao, s) => s && s.file && rows.push({ secao, file: s.file, desc: s.desc || s.alt || '', size: s.size || '', kind: s.kind || 'image' });

const m0 = read('m0.json');
const m1 = read('m1.json');
const m2 = read('m2.json');
const wipM1 = m1.wip?.ativo;
const wipM2 = m2.wip?.ativo;

// M0
add('M0 · Render do rover (imagem)', m0.renderRover.imagem);
add('M0 · Render do rover (vídeo)', m0.renderRover.video);
for (const p of read('partes.json').partes) {
  add(`M0 · ${p.nome} (CAD 3D)`, { kind: 'image', file: `media/m0/${p.id}_cad.webp`, desc: `CAD 3D: ${p.nome.toLowerCase()} (render ou captura do Fusion).`, size: '1600×900' });
}
rows.push({ secao: 'M0 · Montagem completa (CAD da equipa)', file: read('subsistemas.json').modeloFinal.ficheiro, desc: 'GLB do rover completo com nós nomeados: mastro, braco, suspensao, chassis, mmrtg. < 15 MB. Ver docs/exportar-modelo.md.', size: '< 15 MB', kind: 'modelo' });

// Semanas (M1 e M2 só quando deixam de estar «em desenvolvimento»)
for (const f of readdirSync(join(C, 'semanas')).sort()) {
  const w = read(join('semanas', f));
  if ((w.fase === 'M1' && wipM1) || (w.fase === 'M2' && wipM2)) continue;
  add(`Semana ${w.semana} (${w.fase})`, w.slot);
  if (w.fase === 'M2') (w.galeria || []).forEach((x) => add(`Semana ${w.semana} (M2)`, x));
}

// M2: figuras de cada secção
for (const s of m2.seccoes) {
  const blocos = [s, ...(s.partes || []).flatMap((q) => q.itens)];
  for (const p of blocos) [p.capa, p.formula, p.lado, ...(p.figuras?.itens || []), ...(p.figuras2?.itens || []), ...(p.detalhe || [])].forEach((f) => f && add(`M2 · ${s.rotulo}`, { file: f.file, desc: f.alt.replace(/\*|_\{|\}/g, '') }));
  for (const b of s.relato ? [...s.relato.abertura, ...s.relato.partes.flatMap((q) => q.blocos), ...s.relato.fecho] : []) (b.imagens || []).forEach((i) => add(`M2 · ${s.rotulo}`, { file: i.file, desc: i.alt }));
  (s.duas?.imagens || []).forEach((i) => add(`M2 · ${s.rotulo}`, { file: i.file, desc: i.alt }));
  if (s.video) add(`M2 · ${s.rotulo}`, { kind: 'video', file: s.video.file, desc: s.video.alt });
}

// Equipa
read('equipa.json').membros.forEach((m) => add(`Equipa · ${m.nome}`, m.foto));

rows.push({ secao: 'Download CAD', file: 'downloads/perseverance_cad.zip', desc: 'Pacote com os ficheiros STEP e nativos. Se > 50 MB, usar GitHub Releases ou Git LFS (ver README).', size: '—', kind: 'zip' });

const state = (f) => (existsSync(join('public', f)) ? '✅ existe' : '⬜ em falta');
const out = [
  '# Conteúdo em falta',
  '',
  'Lista **gerada automaticamente** (`npm run slots`) a partir dos ficheiros em `src/content/`. Cada espaço do site mostra, **a vermelho**, o que falta e o nome exato do ficheiro esperado; basta pôr o ficheiro na pasta `public/` indicada e ele aparece sozinho (sem alterar código).',
  '',
  `Total: ${rows.length} · já preenchidos: ${rows.filter((r) => existsSync(join('public', r.file))).length}`,
  '',
  '| Estado | Ficheiro (dentro de `public/`) | Secção | Descrição | Dimensões |',
  '|---|---|---|---|---|',
  ...rows.map((r) => `| ${state(r.file)} | \`${r.file}\` | ${r.secao} | ${r.desc.replace(/\|/g, '/')} | ${r.size} |`),
  '',
  '## Formatos recomendados',
  '',
  '- **Imagens e slides:** WebP (qualidade 80–85), ≤ 300 KB cada. Largura mínima 1600 px nas imagens 16:9. Para converter PNG/JPG: `npm run imagens`.',
  '- **Vídeos:** MP4 (H.264), 10–20 s, sem áudio, ≤ 8 MB.',
  '- **Modelos:** GLB com Draco ou Meshopt; texturas WebP/KTX2.',
  '',
  '## Texto em falta',
  '',
  'Procura `FALTA` e `A CONFIRMAR` em `src/content/`. No site, tudo o que falta aparece **a vermelho**.',
  '',
].join('\n');
writeFileSync('docs/conteudo-em-falta.md', out);
console.log(`[slots] docs/conteudo-em-falta.md gerado (${rows.length} entradas)`);
