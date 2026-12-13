// Affiche A4 « Flashez, c'est installé » (13/12/2026) : QR vers la page d'installation d'Elvanys.
// Usage : node outils/affiche-installer.mjs <adresse de la page> <sortie.pdf> [libellé en bas, ex. « Version de démonstration »]
// Dépendances de l'atelier : qrcode (boost/node_modules) et playwright (réglés par les variables QRCODE_DIR / PLAYWRIGHT).
// Pour Blaye (plus tard) : node outils/affiche-installer.mjs https://blaye-hub.elvanys.fr/installer.html outils/affiche-installer-blaye.pdf "E.Leclerc Blaye"
import fs from 'fs';
import { createRequire } from 'module';
const [url, sortie, libelle = ''] = process.argv.slice(2);
if (!url || !sortie) { console.error('Usage : node affiche-installer.mjs <url> <sortie.pdf> [libellé]'); process.exit(1); }
const require = createRequire(import.meta.url);
const QRCode = require(process.env.QRCODE_DIR || process.env.HOME + '/elvanys/boost/node_modules/qrcode');
const { chromium } = await import(process.env.PLAYWRIGHT || '/home/ubuntu/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright/index.mjs');
const svg = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0a3f66', light: '#ffffff' } });
const icone = 'data:image/png;base64,' + fs.readFileSync(new URL('../assets/installer/icone-512.png', import.meta.url)).toString('base64');
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
html, body { margin: 0; width: 210mm; height: 297mm; overflow: hidden }
body { font-family: Manrope, "DejaVu Sans", Arial, sans-serif; color: #1d1b3a; background: #f2f6fb; display: flex; flex-direction: column; break-inside: avoid }
.haut { background: linear-gradient(135deg, #0e70b5, #0a5489); color: #fff; text-align: center; padding: 20mm 15mm 16mm; }
.haut img { width: 34mm; height: 34mm; border-radius: 8mm; background: #fff; box-shadow: 0 2mm 5mm rgba(0,0,0,.3) }
.haut h1 { margin: 7mm 0 0; font-size: 21mm; line-height: 1.05; font-weight: 800 }
.haut p { margin: 4mm 0 0; font-size: 7mm; opacity: .95 }
.milieu { flex: 1; display: flex; align-items: center; justify-content: center; flex-direction: column; padding: 8mm }
.qr { background: #fff; padding: 9mm; border-radius: 9mm; width: 112mm; height: 112mm; border: 2.5mm solid #e8891c; box-shadow: 0 2mm 8mm rgba(14,60,100,.15) }
.qr svg { width: 100%; height: 100% }
.consigne { margin-top: 9mm; font-size: 7.5mm; font-weight: 700; text-align: center; line-height: 1.35 }
.consigne small { display: block; margin-top: 3mm; font-size: 5.6mm; font-weight: 500; color: #5b5880 }
.bas { background: #0e70b5; color: #fff; text-align: center; padding: 6mm; font-size: 5mm; font-weight: 700 }
</style><body>
<div class="haut"><img src="${icone}" alt=""><h1>Flashez,<br>c’est installé</h1><p>Elvanys : toutes vos applications du magasin</p></div>
<div class="milieu"><div class="qr">${svg}</div>
<div class="consigne">Ouvrez l’appareil photo de votre téléphone<br>et visez ce carré.<small>iPhone ou Android · moins d’une minute</small></div></div>
<div class="bas">${libelle || ' '}</div>
</body></html>`;
const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(html, { waitUntil: 'load' });
await p.pdf({ path: sortie, format: 'A4', printBackground: true, preferCSSPageSize: true });
await b.close();
console.log('Affiche écrite :', sortie);
