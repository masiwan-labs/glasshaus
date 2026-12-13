// Vérification dans un vrai Home Assistant (Docker), avec les appareils fictifs de l'intégration « demo ».
// Lancer : npm run site && npm run vrai-ha        (Docker doit tourner ; HA_VERSION=beta pour la prochaine version)
//
//  1. Installation : Home Assistant neuf avec le paquet ha/glasshaus.yaml ; le bouton « Installer la version »
//     télécharge cards et thèmes depuis _site/ (servi ici comme l'aperçu Cloudflare d'une PR).
//  2. Chargement : thèmes présents, ressource /local/glasshaus-chargeur.js, cards chargées.
//  3. Tableau de bord de test (chaque card Glasshaus + quelques cards de HA) : aucune card en erreur.
//  4. Captures et lisibilité, dans chaque thème (Glasshaus + thème de HA, clair et sombre), mobile et PC :
//     tableau de bord, fenêtre d'un appareil, menu et réglages, éditeur. Un texte illisible fait échouer.
//  5. Vraies actions (appui, glisser, +/−, lecture, appui long, navigation) vérifiées dans HA.
//  6. « Ajouter une carte » et l'éditeur visuel de chaque card ; assistant de démarrage de bout en bout.
// Sortie : captures-ha/*.jpg, captures-ha/captures.json, rapport-ha.md. Code de sortie 1 en cas de problème.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { chromium } from 'playwright';
import { testerActions } from './lib/vrai-ha/actions.ts';
import { testerAssistant } from './lib/vrai-ha/assistant.ts';
import { ouvrirSelecteur, testerEditeur } from './lib/vrai-ha/editeur.ts';
import { entourer, verifierLisibilite } from './lib/vrai-ha/lisibilite.ts';

const RACINE = new URL('../', import.meta.url).pathname;
const SITE = join(RACINE, '_site');
const TRAVAIL = join(RACINE, '.vrai-ha');
const SORTIE = join(RACINE, process.env.CAPTURES_HA || 'captures-ha');
const RAPPORT = join(RACINE, process.env.RAPPORT_HA || 'rapport-ha.md');
const IMAGE = `homeassistant/home-assistant:${process.env.HA_VERSION || 'stable'}`;
const PORT_HA = Number(process.env.PORT_HA || 8123), PORT_SITE = Number(process.env.PORT_SITE || 8099);
const HA = `http://localhost:${PORT_HA}`, CONTENEUR = 'glasshaus-vrai-ha', TABLEAU = 'glasshaus-test', VUE = `${HA}/${TABLEAU}/0`;
const RAPIDE = process.env.RAPIDE === '1'; // pour développer : un seul thème, sans éditeur ni assistant

// Thèmes vérifiés : identifiant, nom dans HA, mode clair/sombre de l'appareil, libellé
const THEMES = [
  ['midnight', 'Glasshaus Midnight', 'dark', 'Midnight'], ['frost', 'Glasshaus Frost', 'light', 'Frost'], ['pastel', 'Glasshaus Pastel', 'light', 'Pastel'],
  ['auto-clair', 'Glasshaus Auto', 'light', 'Auto (clair)'], ['auto-sombre', 'Glasshaus Auto', 'dark', 'Auto (sombre)'],
  ['ha-clair', 'default', 'light', 'Thème HA (clair)'], ['ha-sombre', 'default', 'dark', 'Thème HA (sombre)'],
].slice(0, RAPIDE ? 1 : undefined);
// Heure figée, pour que deux vérifications du même code donnent les mêmes captures (l'avant/après ne montre alors
// que de vrais changements) : le navigateur vit 2 jours après le démarrage, à l'heure pile, dans un fuseau où il est
// toujours 14 h. Anciennetés (« il y a 2 j »), message d'accueil, horaires de départ et scène de la météo ne bougent plus.
const HEURE = new Date(Math.ceil(Date.now() / 3600e3) * 3600e3 + 48 * 3600e3);
const DECALAGE = (((14 - HEURE.getUTCHours()) % 24) + 24 + 12) % 24 - 12;
const FUSEAU = DECALAGE ? `Etc/GMT${DECALAGE > 0 ? '-' : '+'}${Math.abs(DECALAGE)}` : 'Etc/UTC';
const FORMATS = { mobile: { width: 412, height: 860 }, pc: { width: 1440, height: 900 } };

if (!existsSync(join(SITE, 'ha', 'glasshaus.js'))) { console.error('Lancez d’abord « npm run site ».'); process.exit(1); }
const docker = (...args) => spawnSync('docker', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const tests = [], problemes = [], captures = [], lisibilite = [];
let versionHA = '';

// Site local (comme l'aperçu Cloudflare)
const TYPES = { '.js': 'text/javascript', '.yaml': 'text/yaml', '.txt': 'text/plain', '.html': 'text/html' };
const serveur = createServer((req, res) => {
  const chemin = join(SITE, decodeURIComponent(req.url.split('?')[0]));
  if (!chemin.startsWith(SITE) || !existsSync(chemin)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(chemin)] || 'application/octet-stream' }).end(readFileSync(chemin));
}).listen(PORT_SITE);

rmSync(TRAVAIL, { recursive: true, force: true });
for (const d of ['packages', 'themes', 'www']) mkdirSync(join(TRAVAIL, 'config', d), { recursive: true }); // /local n'existe que si www/ est là au démarrage
rmSync(SORTIE, { recursive: true, force: true });
mkdirSync(SORTIE, { recursive: true });
writeFileSync(join(TRAVAIL, 'config', 'configuration.yaml'), `homeassistant:
  name: Maison
  packages: !include_dir_named packages
default_config:
demo:
frontend:
  themes: !include_dir_merge_named themes
`);
cpSync(join(RACINE, 'ha', 'glasshaus.yaml'), join(TRAVAIL, 'config', 'packages', 'glasshaus.yaml'));

docker('rm', '-f', CONTENEUR);
const lancement = docker('run', '-d', '--name', CONTENEUR, '--network', 'host', '-e', 'TZ=Europe/Paris', '-v', `${join(TRAVAIL, 'config')}:/config`, IMAGE);
if (lancement.status !== 0) { console.error(lancement.stderr); process.exit(1); }

// Journal court : une ligne par étape et par vérification (le détail complet est dans rapport-ha.md)
const court = (t: unknown) => { const x = String(t).replace(/\s+/g, ' '); return x.length > 140 ? `${x.slice(0, 139)}…` : x; };
const etape = (nom: string) => console.log(`▸ ${nom}`);
const test = (nom, ok, detail = '') => {
  tests.push([nom, ok, detail]);
  if (!ok) problemes.push(`${nom} : ${detail}`);
  console.log(`  ${ok ? '✓' : '✗'} ${nom}${detail ? ` : ${court(detail)}` : ''}`);
};

async function fin() {
  // Les échecs de téléchargement du bouton (shell_command) sont vérifiés par ses notifications, pas ici
  const journal = `${docker('logs', CONTENEUR).stdout}${docker('logs', CONTENEUR).stderr}`;
  const erreursJournal = [...new Set(journal.split('\n').filter((l) => /ERROR/.test(l) && /glass|packages|themes|lovelace/i.test(l) && !/shell_command/.test(l)).map((l) => l.replace(/^\S+ \S+ /, '')))];
  if (erreursJournal.length) test('Journal de Home Assistant sans erreur liée à Glasshaus', false, erreursJournal.slice(0, 5).join(' ; '));
  docker('rm', '-f', CONTENEUR);
  serveur.close();
  const ok = !problemes.length;
  const lignes = [
    `## ${ok ? '✅' : '❌'} Vrai Home Assistant${versionHA ? ` ${versionHA}` : ''}`, '',
    '| | Vérification | Détail |', '|---|---|---|',
    ...tests.map(([n, o, d]) => `| ${o ? '✅' : '❌'} | ${n} | ${String(d).replace(/\|/g, '/').replace(/\n/g, ' ')} |`),
  ];
  if (lisibilite.length) {
    lignes.push('', '**Lisibilité** : contraste de chaque texte avec ce qu’il y a vraiment derrière (de 1 à 21 ; sous 1,5 : illisible, la vérification échoue ; sous 3 : faible, à surveiller).', '',
      '| Thème | Textes mesurés | Illisibles | Faibles |', '|---|---|---|---|');
    for (const [, , , libelle] of THEMES) {
      const l = lisibilite.filter((x) => x.theme === libelle);
      if (!l.length) continue;
      const somme = (k) => l.reduce((s, x) => s + x[k], 0);
      lignes.push(`| ${libelle} | ${somme('total')} | ${somme('illisibles') ? `❌ ${somme('illisibles')}` : '0'} | ${somme('faibles')} |`);
    }
    const pires = lisibilite.flatMap((x) => x.details.map((d) => `${x.theme}, ${x.ecran} : « ${d.texte} » (contraste ${d.contraste}) dans ${d.chemin}`));
    if (pires.length) lignes.push('', '<details open><summary>Textes illisibles</summary>', '', ...pires.slice(0, 40).map((p) => `- ${p}`), '', '</details>');
    const faibles = [...new Set(lisibilite.flatMap((x) => x.aSurveiller.map((d) => `« ${d.texte} » (${d.contraste}) dans ${d.chemin}, ${x.theme}`)))];
    if (faibles.length) lignes.push('', `<details><summary>Textes faibles, à surveiller (${faibles.length})</summary>`, '', ...faibles.slice(0, 60).map((p) => `- ${p}`), '', '</details>');
  }
  const rapport = lignes.join('\n');
  writeFileSync(RAPPORT, `${rapport}\n`);
  writeFileSync(join(SORTIE, 'captures.json'), JSON.stringify({ versionHA, ok, captures }, null, 1));
  const reussis = tests.filter(([, o]) => o).length;
  console.log(`${ok ? '✓' : '✗'} Vrai Home Assistant${versionHA ? ` ${versionHA}` : ''} : ${reussis}/${tests.length} vérifications réussies, ${captures.length} captures. Détail : ${relative(RACINE, RAPPORT)}`);
  process.exit(ok ? 0 : 1);
}

const api = async (chemin: string, options: RequestInit & { headers?: Record<string, string> } = {}) => {
  const r = await fetch(HA + chemin, { ...options, headers: { 'content-type': 'application/json', ...(options.headers || {}) } });
  if (!r.ok) throw new Error(`${chemin} : HTTP ${r.status} ${await r.text()}`);
  return r.headers.get('content-type')?.includes('json') ? r.json() : r.text();
};

// Exécuté dans la page : cards en erreur et cards Glasshaus affichées
function compterErreursDansPage() {
  const tout = []; const f = (r) => r.querySelectorAll('*').forEach((el) => { tout.push(el); if (el.shadowRoot) f(el.shadowRoot); });
  f(document);
  return {
    erreurs: tout.filter((el) => el.localName === 'hui-error-card').map((el) => (el._config?.error || el.config?.error || el.shadowRoot?.textContent || 'erreur').toString().trim().slice(0, 80)),
    glass: [...new Set(tout.map((el) => el.localName).filter((t) => /^glasshaus-.*-card$/.test(t)))],
  };
}

try {
  // 1. Démarrage et premier compte
  etape(`Démarrage de Home Assistant (${IMAGE})`);
  let pret = false;
  for (let i = 0; i < 150 && !pret; i++) { await attendre(2000); pret = await fetch(`${HA}/api/onboarding`).then((r) => r.ok, () => false); }
  if (!pret) throw new Error('Home Assistant n’a pas démarré en 5 minutes');
  const client = `${HA}/`;
  const { auth_code: code } = await api('/api/onboarding/users', { method: 'POST', body: JSON.stringify({ client_id: client, name: 'Masiwan', username: 'test', password: 'glasshaus-test-1234', language: 'fr' }) });
  const jetons = await fetch(`${HA}/auth/token`, { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: client }) }).then((r) => r.json());
  const auth = { authorization: `Bearer ${jetons.access_token}` };
  for (const etape of ['core_config', 'analytics']) await api(`/api/onboarding/${etape}`, { method: 'POST', headers: auth, body: '{}' });
  await api('/api/onboarding/integration', { method: 'POST', headers: auth, body: JSON.stringify({ client_id: client, redirect_uri: client }) });
  for (let i = 0; i < 90; i++) { const c = await api('/api/config', { headers: auth }); versionHA = c.version; if (c.state === 'RUNNING') break; await attendre(2000); }
  for (let i = 0; i < 30; i++) { const e = await api('/api/states', { headers: auth }); if (e.some((x) => x.entity_id === 'weather.demo_weather_south')) break; await attendre(1000); }
  const etat = (id) => api(`/api/states/${id}`, { headers: auth });

  // Soleil figé (jour) : l'intégration « sun » est retirée et sun.sun devient un état fixe
  for (const e of await api('/api/config/config_entries/entry', { headers: auth })) {
    if (e.domain === 'sun') await api(`/api/config/config_entries/entry/${e.entry_id}`, { method: 'DELETE', headers: auth });
  }
  await api('/api/states/sun.sun', { method: 'POST', headers: auth, body: JSON.stringify({ state: 'above_horizon', attributes: { friendly_name: 'Soleil', elevation: 40, rising: false } }) });


  // 2. Navigateur connecté
  etape(`Home Assistant ${versionHA} prêt : installation par le bouton`);
  const navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const contexte = await navigateur.newContext({ viewport: FORMATS.mobile, deviceScaleFactor: 2, locale: 'fr-FR', timezoneId: FUSEAU });
  await contexte.addInitScript((t) => localStorage.setItem('hassTokens', JSON.stringify({ ...t, hassUrl: location.origin, clientId: `${location.origin}/`, expires: Date.now() + 3600e3 })), jetons);
  const page = await contexte.newPage();
  await page.clock.setFixedTime(HEURE);
  const erreursConsole = [];
  page.on('console', (m) => { if (m.type() === 'error' && /glass/i.test(m.text())) erreursConsole.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => { if (/glass/i.test(`${e.message}${e.stack}`)) erreursConsole.push(e.message.slice(0, 160)); });
  await page.goto(`${HA}/config/dashboard`);
  await page.waitForFunction(() => document.querySelector('home-assistant')?.hass?.connection, null, { timeout: 60000 });
  const ws = async (message) => {
    const r = await page.evaluate((m) => document.querySelector('home-assistant').hass.connection.sendMessagePromise(m).then((resultat) => ({ resultat }), (erreur) => ({ erreur: erreur?.message || JSON.stringify(erreur) })), message);
    if ('erreur' in r) throw new Error(`${message.type} : ${r.erreur}`);
    return r.resultat;
  };

  // Bouton « Installer la version » avec le champ jamais rempli (HA le dit « unknown ») : doit viser la version principale
  const champ = (await etat('input_text.glasshaus_adresse')).state;
  const notification = () => page.evaluate(() => new Promise((ok) => {
    const c = document.querySelector('home-assistant').hass.connection;
    setTimeout(() => ok(''), 90000);
    c.subscribeMessage((e) => { const n = e.notifications?.glasshaus; if (n) ok(`${n.title} : ${n.message}`); }, { type: 'persistent_notification/subscribe' });
  }));
  await api('/api/services/script/glasshaus_installer', { method: 'POST', headers: auth, body: '{}' });
  const message = (await notification()) as string;
  const vise = /installé/.test(message) || /glasshaus\.[^ ]*workers\.dev/.test(message);
  test('Bouton avec le champ vide ou « unknown » : version principale', vise && !/Adresse invalide/.test(message), `champ « ${champ} » → ${message || 'aucune notification'}`);
  await api('/api/services/persistent_notification/dismiss', { method: 'POST', headers: auth, body: JSON.stringify({ notification_id: 'glasshaus' }) });

  // Bouton « Installer la version », avec l'adresse de l'aperçu
  await api('/api/services/input_text/set_value', { method: 'POST', headers: auth, body: JSON.stringify({ entity_id: 'input_text.glasshaus_adresse', value: `http://localhost:${PORT_SITE}` }) });
  await api('/api/services/script/glasshaus_installer', { method: 'POST', headers: auth, body: '{}' });
  const attendue = readFileSync(join(SITE, 'ha', 'version.txt'), 'utf8').trim();
  let installee = '';
  for (let i = 0; i < 30 && installee !== attendue; i++) { await attendre(1000); installee = (await fetch(`${HA}/local/glasshaus-version.txt`).then((r) => (r.ok ? r.text() : ''))).trim(); }
  test('Bouton « Installer la version »', installee === attendue, installee === attendue ? `${attendue} téléchargée depuis l’aperçu` : `trouvé « ${installee || 'rien'} » au lieu de ${attendue}`);
  if (installee !== attendue) throw new Error('installation impossible, arrêt');
  const themesHA = await page.evaluate(() => Object.keys(document.querySelector('home-assistant').hass.themes.themes));
  const manquants = ['Glasshaus Midnight', 'Glasshaus Frost', 'Glasshaus Pastel', 'Glasshaus Auto'].filter((t) => !themesHA.includes(t));
  test('Thèmes Glasshaus installés et rechargés', !manquants.length, manquants.length ? `absents : ${manquants.join(', ')}` : '4 thèmes');

  // Pièces, pour l'assistant et les cards de pièce
  const pieces = { Salon: ['light.living_room_rgbww_lights', 'media_player.living_room', 'fan.living_room_fan', 'cover.living_room_window', 'climate.hvac'],
    Cuisine: ['light.kitchen_lights', 'media_player.kitchen', 'cover.kitchen_window', 'lock.kitchen_door'], Chambre: ['light.bed_light', 'media_player.bedroom', 'cover.bedroom_curtains', 'climate.ecobee'] };
  const zones = await ws({ type: 'config/area_registry/list' });
  for (const [nom, entites] of Object.entries(pieces)) {
    const zone = zones.find((z) => z.name.toLowerCase() === nom.toLowerCase()) || await ws({ type: 'config/area_registry/create', name: nom });
    for (const id of entites) await ws({ type: 'config/entity_registry/update', entity_id: id, area_id: zone.area_id }).catch(() => {});
  }

  // Capteurs de départs, comme ceux de l'intégration « Île-de-France Mobilités » (absente de l'intégration demo)
  for (const [i, min] of [3, 7, 12, 18].entries()) {
    await api(`/api/states/sensor.idfm_gare_de_lyon_saint_denis_pleyel_${i}`, { method: 'POST', headers: auth, body: JSON.stringify({
      state: new Date(HEURE.getTime() + min * 60e3).toISOString(),
      attributes: { friendly_name: `Départ ${i + 1}`, device_class: 'timestamp', destination: 'Saint-Denis Pleyel', direction: 'Saint-Denis Pleyel', at_stop: false, platform: '', details: '', status: i === 1 ? 'delayed' : 'onTime' } }) });
  }
  await api('/api/states/binary_sensor.idfm_14_gare_de_lyon', { method: 'POST', headers: auth, body: JSON.stringify({ state: 'off', attributes: { friendly_name: 'Métro 14', device_class: 'problem', severity: 0, description: '' } }) });

  // 3. Ressource et tableau de bord de test
  etape('Chargement des cards');
  await ws({ type: 'lovelace/resources/create', res_type: 'module', url: '/local/glasshaus-chargeur.js' });
  await ws({ type: 'lovelace/dashboards/create', url_path: TABLEAU, title: 'Glasshaus', icon: 'mdi:home', show_in_sidebar: true, require_admin: false, mode: 'storage' });
  const cards = [
    { type: 'custom:glasshaus-header-card', title: 'Maison', badges: [{ domain: 'lock', icon: 'mdi:lock-open-variant' }] },
    { type: 'custom:glasshaus-chips-card', chips: [{ temperature: ['sensor.outside_temperature'] }, { domain: 'light' }, { domain: 'person' }, { entity: 'sensor.power_consumption' }] },
    { type: 'custom:glasshaus-weather-card', entity: 'weather.demo_weather_south', show_daily: true, days: 3 },
    { type: 'custom:glasshaus-tile-card', entity: 'light.ceiling_lights' },
    { type: 'custom:glasshaus-tile-card', entity: 'climate.hvac' },
    { type: 'custom:glasshaus-room-card', name: 'Salon', icon: 'mdi:sofa-outline', temperature: 'sensor.outside_temperature', humidity: 'sensor.outside_humidity', active_entity: 'binary_sensor.movement_backyard', buttons: ['light.living_room_rgbww_lights', 'media_player.living_room', 'fan.living_room_fan'] },
    { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room' },
    { type: 'custom:glasshaus-graph-card', entity: 'sensor.power_consumption', secondary_entity: 'sensor.total_energy_kwh', hours: 24 },
    { type: 'custom:glasshaus-alerts-card', open_minutes: 10, battery_threshold: 20 },
    { type: 'custom:glasshaus-transport-card', title: 'Gare de Lyon', lines: [{ line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', traffic: 'binary_sensor.idfm_14_gare_de_lyon' }] },
    { type: 'custom:glasshaus-setup-card' },
    { type: 'tile', entity: 'cover.living_room_window' },
    { type: 'entities', title: 'Cartes de Home Assistant', entities: ['light.kitchen_lights', 'switch.decorative_lights', 'lock.front_door'] },
    { type: 'custom:glasshaus-nav-card', items: [{ icon: 'mdi:home', path: `/${TABLEAU}/0`, name: 'Accueil' }, { icon: 'mdi:cog', path: '/config/dashboard', name: 'Réglages' }] },
  ];
  await ws({ type: 'lovelace/config/save', url_path: TABLEAU, config: { views: [{ title: 'Accueil', path: '0', cards }] } });

  const ouvrirTableau = async () => {
    await page.goto(VUE);
    const charge = await page.waitForFunction(() => window.Glasshaus?.VERSION, null, { timeout: 30000 }).then(() => true, () => false);
    await page.waitForTimeout(2500);
    return charge;
  };
  const charge = await ouvrirTableau();
  const version = await page.evaluate(() => window.Glasshaus?.VERSION);
  test('Cards chargées par le chargeur (ressource /local/glasshaus-chargeur.js)', charge, charge ? `glasshaus.js ${version}` : 'glasshaus.js ne s’est pas chargé');
  const premier = await page.evaluate(compterErreursDansPage);
  const glassAttendues = [...new Set(cards.filter((c) => c.type.startsWith('custom:')).map((c) => c.type.slice(7)))];
  const absentes = glassAttendues.filter((t) => !premier.glass.includes(t));
  test(`Tableau de bord de test (${cards.length} cards) sans card en erreur`, !premier.erreurs.length && !absentes.length,
    [premier.erreurs.length ? `${premier.erreurs.length} en erreur : ${premier.erreurs.join(' ; ')}` : '', absentes.length ? `non affichées : ${absentes.join(', ')}` : '',
      !premier.erreurs.length && !absentes.length ? `${premier.glass.length} sortes de cards Glasshaus affichées` : ''].filter(Boolean).join(' ; '));

  // 4. Captures et lisibilité
  const photographier = async (themeId, libelle, format, ecran, nomEcran) => {
    const l = await verifierLisibilite(page);
    lisibilite.push({ theme: libelle, ecran: `${format} · ${nomEcran}`, total: l.total, illisibles: l.illisibles.length, faibles: l.faibles.length, details: l.illisibles, aSurveiller: l.faibles });
    const retirer = l.illisibles.length ? await entourer(page, l.illisibles) : null;
    const fichier = `${format}-${themeId}-${ecran}.jpg`;
    await page.screenshot({ path: join(SORTIE, fichier), type: 'jpeg', quality: 80, animations: 'disabled' });
    if (retirer) await retirer();
    captures.push({ fichier, theme: libelle, format, ecran: nomEcran, illisibles: l.illisibles.length });
  };
  const ouvrirInfos = (id) => page.evaluate((e) => document.querySelector('home-assistant').dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: e }, bubbles: true, composed: true })), id);
  const erreursParTheme = [];
  for (const [themeId, nom, schema, libelle] of THEMES) {
    etape(`Captures et lisibilité : ${libelle}`);
    await page.emulateMedia({ colorScheme: schema as 'light' | 'dark' });
    await page.evaluate((name) => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name }), nom);
    for (const [format, taille] of Object.entries(FORMATS)) {
      await page.setViewportSize(taille);
      await ouvrirTableau();
      const { erreurs } = await page.evaluate(compterErreursDansPage);
      if (erreurs.length) erreursParTheme.push(`${libelle} ${format} : ${erreurs.length}`);
      await photographier(themeId, libelle, format, '1-tableau', 'tableau de bord');
      if (format === 'mobile') {
        await page.mouse.move(200, 500); await page.mouse.wheel(0, 1500); await page.waitForTimeout(900);
        await photographier(themeId, libelle, format, '2-tableau-suite', 'tableau de bord (suite)');
      }
      await ouvrirInfos('climate.hvac'); await page.waitForTimeout(1500);
      await photographier(themeId, libelle, format, '3-fenetre', 'fenêtre d’un appareil');
      await page.keyboard.press('Escape');
      if (format === 'mobile') {
        await page.goto(`${HA}/config/entities`); await page.waitForTimeout(2500);
        await page.locator('ha-dropdown ha-icon-button, ha-button-menu ha-icon-button, ha-md-button-menu ha-icon-button').last().click({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(900);
        await photographier(themeId, libelle, format, '4-reglages', 'réglages et menu');
        await page.keyboard.press('Escape');
        await ouvrirSelecteur(page, VUE).catch(() => {});
        await page.locator('hui-card-picker .card').filter({ hasText: 'Glasshaus · Pièce' }).first().locator('button.overlay').click({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(2000);
        await photographier(themeId, libelle, format, '5-editeur', 'éditeur d’une card');
        await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      }
    }
  }
  test('Aucune card en erreur, dans chaque thème et format', !erreursParTheme.length, erreursParTheme.join(' ; ') || `${THEMES.length} thèmes × 2 formats`);

  // 5. Vraies actions (Midnight, mobile)
  etape('Vraies actions');
  await page.setViewportSize(FORMATS.mobile);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.evaluate(() => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name: 'Glasshaus Midnight' }));
  await ouvrirTableau();
  for (const [n, o, d] of await testerActions(page, etat)) test(n, o, d);

  // 6. Éditeur et assistant
  if (!RAPIDE) {
    etape('Éditeur visuel et assistant de démarrage');
    for (const [n, o, d] of await testerEditeur(page, VUE, ws, TABLEAU)) test(n, o, d);
    await page.evaluate(() => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name: 'Glasshaus Frost' }));
    await page.emulateMedia({ colorScheme: 'light' });
    const resultat = await testerAssistant(page, VUE, ws, () => page.evaluate(compterErreursDansPage));
    for (const [n, o, d] of resultat) test(n, o, d);
    if (resultat[0][1]) await photographier('frost', 'Frost', 'mobile', '6-assistant', 'tableau créé par l’assistant');
  }
  const nbIllisibles = lisibilite.reduce((s, x) => s + x.illisibles, 0);
  test('Lisibilité : aucun texte illisible', !nbIllisibles, nbIllisibles ? `${nbIllisibles} textes illisibles (entourés en rouge sur les captures)` : `${lisibilite.reduce((s, x) => s + x.total, 0)} textes mesurés sur ${lisibilite.length} écrans`);
  test('Console du navigateur sans erreur liée à Glasshaus', !erreursConsole.length, [...new Set(erreursConsole)].slice(0, 5).join(' ; '));
  await navigateur.close();
} catch (e) {
  test('Déroulement', false, e.message.split('\n')[0]);
}
await fin();
