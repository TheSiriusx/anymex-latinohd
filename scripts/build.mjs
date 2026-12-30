import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = (process.argv[2] || 'https://raw.githubusercontent.com/TheSiriusx/anymex-latinohd/main').replace(/\/$/, '');
if (!/^https:\/\/[a-zA-Z0-9.-]+(?:\/[a-zA-Z0-9._/-]+)?$/.test(origin)) throw Error('URL HTTPS de repositorio inválida');
const approved = JSON.parse(fs.readFileSync(path.join(root, 'authorized.json'), 'utf8'));
if (!Array.isArray(approved)) throw Error('El manifiesto debe ser un array');
let seen = new Set();
for (const show of approved) {
  if (!show || !/^\/anime\/[a-z0-9-]+$/.test(show.path) || seen.has(show.path) ||
      typeof show.title !== 'string' || !show.title.trim() || !Array.isArray(show.episodes) ||
      typeof show.authorization !== 'string' || !show.authorization.trim()) throw Error('Entrada sin datos de autorización o inválida');
  seen.add(show.path);
  for (const ep of show.episodes) {
    let u; try {u = new URL(ep.url)} catch { throw Error('URL de vídeo inválida') }
    if (typeof ep.name !== 'string' || !ep.name.trim() || u.protocol !== 'https:' ||
        u.username || u.password || /(^|\.)animelatinohd\.com$/i.test(u.hostname) ||
        !/\.(mp4|webm|m3u8)$/i.test(u.pathname)) throw Error('Solo medios HTTPS directos autorizados, fuera del host del catálogo');
  }
}
const pkgPath = 'anime/src/es/animelatinohd.js';
const metadata = {
  name: 'AnimeLatinoHD (catálogo)',
  id: 1736025641,
  baseUrl: 'https://www.animelatinohd.com',
  lang: 'es', typeSource: 'single',
  iconUrl: origin + '/images/catalogo.png',
  dateFormat: '', dateFormatLocale: '', isNsfw: true, hasCloudflare: false,
  sourceCodeUrl: origin + '/javascript/' + pkgPath, apiUrl: '',
  version: '0.2.0', isManga: false, itemType: 1, isFullData: false,
  appMinVerReq: '0.5.0', additionalParams: '', sourceCodeLanguage: 1,
  notes: 'Listado de episodios. Audio según disponibilidad. Fuentes web sin reproducción nativa.'
};
const source = fs.readFileSync(path.join(root, 'src/provider.js'), 'utf8');
const out = path.join(root, 'javascript', pkgPath);
fs.mkdirSync(path.dirname(out), {recursive:true});
fs.writeFileSync(out, 'const mangayomiSources = ' + JSON.stringify([{...metadata, pkgPath}], null, 2) + ';\n\n' +
  source.replace('__AUTHORIZED_MANIFEST__', () => JSON.stringify(approved, null, 2)));
fs.writeFileSync(path.join(root, 'anime_index.json'), JSON.stringify([metadata], null, 2) + '\n');
console.log('Construido:', out);
