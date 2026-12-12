// Prépare le site de démo publié sur Cloudflare : la démo autonome devient la page d'accueil.
import { copyFileSync, mkdirSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
mkdirSync(new URL('_site/', racine), { recursive: true });
copyFileSync(new URL('demo/glass-cards-demo.html', racine), new URL('_site/index.html', racine));
console.log('_site/index.html prêt');
