// Rutas comunes de las pruebas: la raíz del repositorio y la carpeta de capturas.
const path = require('path'), fs = require('fs'), os = require('os');
const RAIZ = path.resolve(__dirname, '..');
const BASE = 'file://' + RAIZ + '/';
const OUT = path.resolve(process.env.CAPTURAS || path.join(os.tmpdir(), 'curza-stic-capturas')) + '/';
fs.mkdirSync(OUT, { recursive: true });
module.exports = { RAIZ, BASE, OUT };
