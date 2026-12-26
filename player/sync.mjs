// Refresh the two UI blocks in the existing self-contained files without
// rebuilding the renderers or requiring any of their original media inputs.
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const assets = [
  ['style', 'controls.css', '<link rel="stylesheet" href="../player/controls.css">'],
  ['script', 'controls.js', name => `<script src="../player/controls.js" data-player="${name}"></script>`]
];

export function embedControls(html, name) {
  for (const [tag, file, reference] of assets) {
    const code = readFileSync(new URL(file, import.meta.url), 'utf8');
    const open = `<${tag} data-player="${name}">`;
    const close = `</${tag}>`;
    const link = typeof reference === 'function' ? reference(name) : reference;
    const start = html.indexOf(open);
    const end = html.indexOf(close, start);
    const block = open + '\n' + code + close;
    if (start !== -1 && end !== -1) {
      html = html.slice(0, start) + block + html.slice(end + close.length);
    } else if (html.includes(link)) {
      html = html.replace(link, () => block);
    } else {
      throw new Error(`Missing ${file} in ${name}`);
    }
  }
  return html;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const files = {
    oaoa: 'OAOASatgeVisulas/五月天 5525 · 开场 + OAOA.html',
    cangjie: '第二人生+星空StageVisuals/第二人生＋星空.html',
    time: '九号球恒星的恒心时光机StageVisulas/五月天组曲-16x9.html',
    lennon: '有些事+约翰蓝侬StageVisuals/五月天组曲_16x9.html',
    forget: '忘词StageVisulas/index.html'
  };
  for (const [name, path] of Object.entries(files)) {
    const file = new URL('../' + path, import.meta.url);
    const html = readFileSync(file, 'utf8');
    const updated = embedControls(html, name);
    if (updated !== html) writeFileSync(file, updated);
  }
}
