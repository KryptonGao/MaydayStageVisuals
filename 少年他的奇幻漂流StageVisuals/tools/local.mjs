// Browsers block fetch and WebGL image uploads from file://. Keep the
// same artwork available for offline, double-click playback.
import {readFileSync,writeFileSync} from 'node:fs';
const dir=new URL('../assets/',import.meta.url);
const files=['weather.bin','dynamics.bin','earth.jpg','earth-clouds.jpg','foam.jpg'];
const local=Object.fromEntries(files.map(name=>[name,readFileSync(new URL(name,dir)).toString('base64')]));
writeFileSync(new URL('local.js',dir),'window.embedded='+JSON.stringify(local)+';\n');
