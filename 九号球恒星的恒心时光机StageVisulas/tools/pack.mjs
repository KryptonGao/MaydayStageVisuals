// Bundle image byte streams for local WebGL. file:// images can't be bound directly to a texture.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const sources = {};
for (const id of ['studio','cover-night','cover-original','cover-wide']) {
  sources[id] = 'data:image/jpeg;base64,' + readFileSync('assets/'+id+'.jpg').toString('base64');
}
writeFileSync('assets/textures.js','window.STAGE_TEXTURES='+JSON.stringify(sources)+';\n');
