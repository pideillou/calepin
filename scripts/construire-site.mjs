// Assemble le site à mettre en ligne dans le dossier dist/ :
//   dist/index.html       page de téléchargement
//   dist/app/             l'app web (PWA pour iPhone)
//   dist/calepin.apk      l'APK Android, s'il a été construit
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const dist = join(racine, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(racine, 'site'), dist, { recursive: true });
cpSync(join(racine, 'www'), join(dist, 'app'), { recursive: true });

const apks = [
  'android/app/release/app-release.apk',
  'android/app/build/outputs/apk/release/app-release.apk',
  'android/app/build/outputs/apk/debug/app-debug.apk'
].map(p => join(racine, p));
const apk = apks.find(p => existsSync(p));

if (apk) {
  cpSync(apk, join(dist, 'calepin.apk'));
  console.log(`APK copié : ${apk}`);
} else {
  console.warn("Aucun APK trouvé. Construisez-le d'abord (voir README.md), puis relancez npm run site.");
}
console.log(`Site prêt dans ${dist}`);
