import fs from 'fs';
import {feature} from 'topojson-client';
const land50 = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'));
const c50 = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const LAND = feature(land50, land50.objects.land);
const TURKEY = feature(c50, c50.objects.countries).features.find(f => f.id === '792');
const TIMING = JSON.parse(fs.readFileSync('zamanlama.json'));
fs.writeFileSync('data.js', `window.LAND=${JSON.stringify(LAND)};\nwindow.TURKEY=${JSON.stringify(TURKEY)};\nwindow.TIMING=${JSON.stringify(TIMING)};\n`);
console.log('turkey', TURKEY.properties, 'bytes', fs.statSync('data.js').size);
