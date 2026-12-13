import { aConvertir, compterCards, convertirTableau, detecterPieces, genererTableau, nbAppareils, resumePiece, slug, tableauEnYaml } from './generateur.ts';
import { GlassBase } from '../../socle/base.ts';
import { G, SELECT, T, sel } from '../../socle/editeur.ts';
import { html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { icon, navigate, num } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 13. Assistant de démarrage                                          */
/* ------------------------------------------------------------------ */
/* Une card qui détecte les pièces et appareils, puis crée un tableau de
   bord Glasshaus complet en quatre étapes, sans écrire de YAML. */
export const THEMES_ASSISTANT = [
  ['Glasshaus Auto', 'Auto', 'Clair le jour, sombre la nuit', 'linear-gradient(135deg,#e9eef7 0 50%,#101a2e 50% 100%)'],
  ['Glasshaus Midnight', 'Midnight', 'Sombre et profond', 'radial-gradient(circle at 20% 15%,#2c4f86 0,transparent 55%),radial-gradient(circle at 90% 70%,#7a4a2e 0,transparent 50%),#0c1322'],
  ['Glasshaus Frost', 'Frost', 'Clair et lumineux', 'radial-gradient(circle at 20% 20%,#ffffff 0,transparent 55%),radial-gradient(circle at 85% 80%,#c9d8ee 0,transparent 55%),#e4ebf5'],
  ['Glasshaus Pastel', 'Pastel', 'Doux et coloré', 'radial-gradient(circle at 15% 20%,#f8c8dc 0,transparent 55%),radial-gradient(circle at 85% 30%,#c8d8ff 0,transparent 55%),radial-gradient(circle at 50% 95%,#d4f2e2 0,transparent 55%),#f3eef8'],
];
export const ETAPES = ['Bienvenue', 'Pièces', 'Style', 'Récapitulatif'];

export class GlassSetupCard extends GlassBase {
  declare _anciens: any;
  declare _choix: any;
  declare _converti: any;
  declare _det: any;
  declare _erreur: any;
  declare _etape: any;
  declare _statut: any;
  static getStubConfig() { return {}; }
  /* Éditeur visuel : les valeurs proposées au départ de l'assistant (toutes facultatives) */
  static get editeur() {
    return {
      schema: [G([T('title'), T('url_path')]), sel('theme', SELECT(THEMES_ASSISTANT.map(([value, label]) => ({ value, label }))))],
      libelles: { title: 'Nom proposé', url_path: 'Adresse proposée (ex. maison)', theme: 'Thème proposé' },
    };
  }
  constructor() {
    super();
    this._etape = 0;
    this._choix = null;
    this._statut = null; // null | 'travail' | 'conflit' | 'ok' | 'erreur'
  }
  aRedessiner(o, n) { return !this._choix || super.aRedessiner(o, n); }
  getCardSize() { return 8; }

  _init() {
    if (this._choix || !this._hass) return;
    const det = detecterPieces(this._hass);
    this._det = det;
    const avecPieces = det.pieces.filter((p) => nbAppareils(p));
    const titre = this._config.title || 'Maison';
    this._choix = {
      titre,
      url: this._config.url_path || slug(titre),
      theme: this._config.theme || 'Glasshaus Auto',
      actives: new Set(avecPieces.length ? avecPieces.map((p) => p.id) : (nbAppareils(det.sansPiece) ? ['_autres'] : [])),
    };
    this._chercherAnciens();
  }
  /* Tableaux de bord faits avec l'ancienne « Mise en page » : on propose de les convertir */
  async _chercherAnciens() {
    const h = this._hass;
    if (!h.callWS || (h.user && h.user.is_admin === false)) return;
    try {
      const liste = ((await h.callWS({ type: 'lovelace/dashboards/list' })) || []).filter((d) => d.mode !== 'yaml');
      const tous = [{ url_path: null, title: 'Vue d’ensemble' }, ...liste];
      const trouves = [];
      for (const d of tous) {
        try {
          const config = await h.callWS({ type: 'lovelace/config', url_path: d.url_path });
          if (aConvertir(config)) trouves.push({ url: d.url_path, titre: d.title || config.title || d.url_path, config });
        } catch (err) { /* tableau de bord vide ou automatique : rien à convertir */ }
      }
      this._anciens = trouves;
      if (trouves.length && !this._etape && !this._statut) this.redessiner();
    } catch (err) { /* liste indisponible : on n'insiste pas */ }
  }
  async convertir(i) {
    const a = this._anciens[i];
    this._converti = a;
    this._statut = 'travail'; this.redessiner();
    try {
      await this._hass.callWS({ type: 'lovelace/config/save', url_path: a.url, config: convertirTableau(a.config) });
      this._anciens.splice(i, 1);
      this._statut = 'ok';
    } catch (err) {
      this._statut = 'erreur';
      this._erreur = (err && (err.message || err.code)) || 'Erreur inconnue';
    }
    this.redessiner();
  }
  _liste() {
    const det = this._det;
    return [...det.pieces.filter((p) => nbAppareils(p)), ...(nbAppareils(det.sansPiece) ? [det.sansPiece] : [])];
  }
  _config2() {
    const ids = this._liste().map((p) => p.id).filter((id) => this._choix.actives.has(id));
    return genererTableau(this._hass, { ...this._choix, pieces: ids });
  }

  css() {
    return `.card{padding:22px;display:flex;flex-direction:column;gap:20px}
    .prog{display:flex;gap:6px}.prog i{flex:1;height:4px;border-radius:4px;background:var(--_chip);overflow:hidden;position:relative}
    .prog i::after{content:'';position:absolute;inset:0;background:var(--_accent);transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
    .prog i.on::after{transform:scaleX(1)}
    .step{display:flex;flex-direction:column;gap:18px;animation:as-in .4s cubic-bezier(.2,.8,.2,1)}
    @keyframes as-in{from{opacity:0;transform:translateY(6px)}}
    .eyebrow{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--_muted)}
    h2{margin:4px 0 0;font-size:22px;line-height:1.2;font-weight:700}
    p{margin:0;font-size:14px;line-height:1.5}
    .hero{width:64px;height:64px;border-radius:22px;display:flex;align-items:center;justify-content:center;background:var(--_chip);color:var(--_accent);border:1px solid var(--_stroke)}
    .hero ha-icon{--mdc-icon-size:30px}
    .stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
    .stat{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:var(--_chip)}
    .stat .ic{width:34px;height:34px}.stat .ic ha-icon{--mdc-icon-size:18px}
    .stat b{display:block;font-size:16px;line-height:1.1}.stat span{font-size:12px}
    .rows{display:flex;flex-direction:column;gap:8px}
    .row{display:flex;align-items:center;gap:12px;padding:10px 12px 10px 10px;border-radius:20px;background:var(--_chip);cursor:pointer;
      border:1px solid transparent;transition:opacity .25s,border-color .25s,background .25s;font:inherit;color:inherit;text-align:left;width:100%}
    .row.off{opacity:.55}.row:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .row .ic{width:40px;height:40px}.row .t{flex:1;min-width:0}
    .sw{width:44px;height:26px;border-radius:999px;background:var(--_btn);border:1px solid var(--_stroke);position:relative;flex:none;transition:background .25s}
    .sw::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:var(--_text);opacity:.8;transition:transform .3s cubic-bezier(.2,.8,.2,1),background .25s}
    .row:not(.off) .sw{background:var(--_accent);border-color:transparent}.row:not(.off) .sw::after{transform:translateX(18px);background:#fff;opacity:1}
    .hint{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;padding:12px 14px;border-radius:18px;border:1px dashed var(--_stroke)}
    .hint ha-icon{--mdc-icon-size:18px;flex:none;margin-top:1px;color:var(--_accent)}
    .themes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .th{display:flex;flex-direction:column;gap:8px;padding:8px 8px 12px;border-radius:22px;background:var(--_chip);border:1.5px solid transparent;cursor:pointer;font:inherit;color:inherit;text-align:left;transition:border-color .25s,transform .15s}
    .th[aria-pressed="true"]{border-color:var(--_accent)}.th:active{transform:scale(.98)}.th:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .sample{height:64px;border-radius:15px;position:relative;overflow:hidden;border:1px solid var(--_stroke)}
    .sample::after{content:'';position:absolute;left:10px;right:34%;bottom:10px;height:16px;border-radius:8px;background:rgba(255,255,255,.28);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.35)}
    .th b{font-size:14px;padding:0 4px}.th span{font-size:12px;padding:0 4px;line-height:1.3}
    .rec{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;background:var(--_accent);color:var(--_accentT);margin-left:4px;vertical-align:1px}
    label.f{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;color:var(--_muted)}
    input{font:inherit;font-size:15px;font-weight:600;color:var(--_text);background:var(--_chip);border:1px solid var(--_stroke);border-radius:16px;padding:12px 14px;outline:none;transition:border-color .2s}
    input:focus{border-color:var(--_accent)}
    .url{font-size:12px;font-weight:600}
    .views{display:flex;flex-wrap:wrap;gap:6px}
    .views span{display:flex;align-items:center;gap:6px;padding:6px 12px 6px 8px;border-radius:999px;background:var(--_chip);font-size:13px;font-weight:600}
    .views ha-icon{--mdc-icon-size:16px}
    .acts{display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap}
    .acts .r{display:flex;gap:8px;margin-left:auto}
    .btn{font:inherit;font-size:14px;font-weight:700;border:1px solid var(--_stroke);border-radius:999px;padding:12px 20px;cursor:pointer;background:var(--_btn);color:var(--_btnT);
      display:inline-flex;align-items:center;gap:8px;transition:transform .15s,background .25s,opacity .25s}
    .btn ha-icon{--mdc-icon-size:18px}.btn:active{transform:scale(.97)}.btn:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .btn.p{background:var(--_accent);color:var(--_accentT);border-color:transparent;box-shadow:0 8px 24px -10px var(--_accent)}
    .btn.g{background:none;border-color:transparent;padding-left:6px;padding-right:6px;color:var(--_muted)}
    .btn[disabled]{opacity:.45;pointer-events:none}
    .center{align-items:center;text-align:center}
    .spin8{width:42px;height:42px;border-radius:50%;border:3px solid var(--_chip);border-top-color:var(--_accent);animation:gh-spin 1s linear infinite}
    .check{width:64px;height:64px}.check circle{fill:none;stroke:var(--_accent);stroke-width:2.5;stroke-dasharray:180;stroke-dashoffset:180;animation:as-draw .7s ease-out forwards}
    .check path{fill:none;stroke:var(--_accent);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:as-draw .45s .45s ease-out forwards}
    @keyframes as-draw{to{stroke-dashoffset:0}}
    .err{color:var(--_heatI)}
    .conv{display:flex;flex-direction:column;gap:10px;align-items:flex-start}`;
  }

  template() {
    this._init();
    const e = this._etape;
    const prog = e ? html`<div class="prog" aria-hidden="true">${ETAPES.slice(1).map((_, i) => html`<i class=${i < e ? 'on' : ''}></i>`)}</div>` : '';
    const corps = this._statut ? this.tStatut() : [this.t0, this.t1, this.t2, this.t3][e].call(this);
    /* Chaque étape (et chaque thème choisi) a son propre bloc : il apparaît en douceur (animation as-in) */
    return html`<div class="card">${this._statut === 'ok' ? '' : prog}${keyed(`${e}|${this._statut}|${this._choix.theme}`, html`<div class="step" role="group" aria-label=${this._statut ? 'Création' : `Étape ${e + 1} sur 4 : ${ETAPES[e]}`}>${corps}</div>`)}</div>`;
  }
  titre(eyebrow: string, h: string, p?: unknown) { return html`<div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div>${p ? html`<p class="m">${p}</p>` : ''}`; }
  acts(gauche: unknown, droite: unknown) { return html`<div class="acts">${gauche || html`<span></span>`}<div class="r">${droite}</div></div>`; }
  /* Boutons d'étape : aller à l'étape e */
  aller(e: number) { return () => { this._etape = e; this._statut = null; this._converti = null; this.redessiner(); }; }
  retour(e: number, texte = 'Retour') { return html`<button class="btn g" data-go=${e} @click=${this.aller(e)}>${texte}</button>`; }
  boutonCopier(texte: string) {
    const copier = async (ev: Event) => {
      const lbl = (ev.currentTarget as HTMLElement).querySelector<HTMLElement>('span');
      try { await navigator.clipboard.writeText(tableauEnYaml(this._config2())); if (lbl) lbl.textContent = 'Copié'; } catch (err) { if (lbl) lbl.textContent = 'Copie impossible'; }
    };
    return html`<button class="btn" data-copier @click=${copier}>${icon('mdi:content-copy')}<span .textContent=${live(texte)}></span></button>`;
  }

  /* 1. Bienvenue */
  t0() {
    const liste = this._liste();
    const pieces = liste.filter((p) => p.id !== '_autres');
    const somme = (k) => liste.reduce((n, p) => n + p[k].length, 0);
    const stats = [
      ['mdi:floor-plan', pieces.length, pieces.length > 1 ? 'pièces' : 'pièce'],
      ['mdi:lightbulb-group-outline', somme('lumieres'), 'lumières'],
      ['mdi:window-shutter', somme('volets'), 'volets'],
      ['mdi:thermometer', liste.reduce((n, p) => n + p.capteurs.length + p.autres.length + (p.temperature ? 1 : 0) + (p.humidite ? 1 : 0) + p.climat.length, 0), 'capteurs'],
    ].filter(([, n], i) => n || i === 0);
    const nom = this._hass.user && this._hass.user.name;
    const vide = !liste.length;
    return html`<div class="hero">${icon('mdi:creation-outline')}</div>
      ${this.titre('Assistant de démarrage', nom ? `Bonjour ${nom}, créons ton tableau de bord` : 'Créons ton tableau de bord',
        vide ? "Je n'ai trouvé aucun appareil pour l'instant. Ajoute tes appareils dans Home Assistant, puis reviens ici."
          : html`J'ai trouvé <b>${this._det.total} appareils</b>${pieces.length ? html` répartis dans <b>${pieces.length} ${pieces.length > 1 ? 'pièces' : 'pièce'}</b>` : ''}. En trois choix, ton tableau de bord Glasshaus sera prêt.`)}
      ${vide ? '' : html`<div class="stats">${stats.map(([ic, n, l]) => html`<div class="stat"><div class="ic">${icon(ic as string)}</div><div><b>${n}</b><span class="m">${l}</span></div></div>`)}</div>`}
      ${(this._anciens || []).map((a, i) => html`<div class="conv"><div class="hint">${icon('mdi:cursor-move')}<span class="m">Ton tableau de bord <b>${a.titre}</b> utilise l’ancienne mise en page : ses cards ne se déplacent pas une par une. Convertis-le pour les déplacer et les modifier simplement, en gardant tout leur contenu.</span></div>
        <button class="btn" data-convertir=${i} @click=${() => this.convertir(i)}>${icon('mdi:auto-fix')}Convertir « ${a.titre} »</button></div>`)}
      ${this.acts('', html`<button class="btn p" data-go="1" ?disabled=${vide} @click=${this.aller(1)}>Commencer ${icon('mdi:arrow-right')}</button>`)}`;
  }

  /* 2. Pièces */
  t1() {
    const liste = this._liste();
    const act = this._choix.actives;
    const basculer = (id: string) => () => { if (act.has(id)) act.delete(id); else act.add(id); this.redessiner(); };
    const rows = liste.map((p) => {
      const on = act.has(p.id);
      const t = p.temperature && this.st(p.temperature);
      const info = [resumePiece(p), t && `${num(t.state, 1)}°`].filter(Boolean).join(' · ');
      return html`<button class="row ${on ? '' : 'off'}" data-p=${p.id} role="switch" aria-checked=${String(on)} @click=${basculer(p.id)}>
        <div class="ic">${icon(p.icone)}</div><div class="t"><div class="name">${p.nom}</div><div class="lbl m">${info}</div></div><span class="sw"></span></button>`;
    });
    const n = liste.filter((p) => act.has(p.id)).length;
    const sans = this._det.pieces.length && nbAppareils(this._det.sansPiece);
    return html`${this.titre('Étape 1 sur 3', 'Quelles pièces afficher ?', 'Chaque pièce aura sa propre page, et une carte sur l’accueil.')}
      <div class="rows">${rows}</div>
      ${sans ? html`<div class="hint">${icon('mdi:information-outline')}<span class="m">${nbAppareils(this._det.sansPiece)} appareils n’ont pas de pièce. Attribue-leur une pièce dans Paramètres › Zones et pièces pour mieux les ranger.</span></div>` : ''}
      ${this.acts(this.retour(0), html`<button class="btn p" data-go="2" ?disabled=${!n} @click=${this.aller(2)}>Continuer ${icon('mdi:arrow-right')}</button>`)}`;
  }

  /* 3. Style */
  t2() {
    const c = this._choix;
    const installes = this._hass.themes && this._hass.themes.themes;
    const manque = installes && !installes[c.theme];
    /* Le nom se tape sans redessiner la card (le curseur reste en place) : seule l'adresse suit */
    const saisie = (ev: Event) => {
      const champ = ev.currentTarget as HTMLInputElement;
      c.titre = champ.value.trim() || 'Maison';
      c.url = slug(c.titre);
      const url = this.shadowRoot.getElementById('url');
      if (url) url.textContent = c.url;
    };
    return html`${this.titre('Étape 2 sur 3', 'Choisis ton style', '')}
      <div class="themes" role="group" aria-label="Thème">${THEMES_ASSISTANT.map(([id, nom, desc, bg]) => html`<button class="th" data-th=${id} aria-pressed=${String(c.theme === id)} @click=${() => { c.theme = id; this.redessiner(); }}>
        <div class="sample" style="background:${bg}"></div><b>${nom}${id === 'Glasshaus Auto' ? html`<span class="rec">Conseillé</span>` : ''}</b><span class="m">${desc}</span></button>`)}</div>
      ${manque ? html`<div class="hint">${icon('mdi:palette-outline')}<span class="m">Les thèmes Glasshaus ne sont pas encore installés : le tableau de bord gardera ton thème actuel jusqu’à leur installation (voir le guide).</span></div>` : ''}
      <label class="f">Nom du tableau de bord<input id="titre" .value=${c.titre} maxlength="40" autocomplete="off" @input=${saisie}></label>
      <div class="url m">Adresse : /<span id="url" .textContent=${live(c.url)}></span></div>
      ${this.acts(this.retour(1), html`<button class="btn p" data-go="3" @click=${this.aller(3)}>Continuer ${icon('mdi:arrow-right')}</button>`)}`;
  }

  /* 4. Récapitulatif */
  t3() {
    const cfg = this._config2();
    const nbCards = compterCards(cfg);
    const theme = THEMES_ASSISTANT.find(([id]) => id === this._choix.theme);
    const admin = !this._hass.user || this._hass.user.is_admin !== false;
    return html`${this.titre('Étape 3 sur 3', 'Tout est prêt', html`Le tableau de bord <b>${this._choix.titre}</b> aura ${cfg.views.length} pages et ${nbCards} cartes, avec le thème ${theme ? theme[1] : this._choix.theme}.`)}
      <div class="views">${cfg.views.map((v) => html`<span>${icon(v.icon)}${v.title}</span>`)}</div>
      ${admin ? '' : html`<div class="hint">${icon('mdi:shield-account-outline')}<span class="m">Seul un administrateur peut créer un tableau de bord. Tu peux copier sa configuration et la transmettre.</span></div>`}
      ${this.acts(this.retour(2), html`${this.boutonCopier('YAML')}
        <button class="btn p" data-creer ?disabled=${!admin} @click=${() => this.creer(false)}>Créer ${icon('mdi:check')}</button>`)}`;
  }

  tStatut(): TemplateResult {
    const s = this._statut;
    if (s === 'travail') return html`<div class="step center"><div class="spin8"></div><p class="m">${this._converti ? 'Conversion' : 'Création'} de ton tableau de bord…</p></div>`;
    if (s === 'ok' && this._converti) {
      return html`<div class="step center"><svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M21 33l7 7 15-16"/></svg>
        <div><h2>C’est converti</h2></div><p class="m">En mode modification (crayon), maintiens une card pour la déplacer, touche-la pour la modifier, et règle sa taille dans l’onglet Disposition.</p>
        <div class="acts">${this.retour(0)}<div class="r"><button class="btn p" data-ouvrir-conv @click=${() => navigate(`/${this._converti.url || 'lovelace'}`)}>Ouvrir ${icon('mdi:arrow-right')}</button></div></div></div>`;
    }
    if (s === 'conflit') {
      return html`${this.titre('Adresse déjà prise', 'Ce tableau de bord existe déjà', html`Un tableau de bord utilise déjà l’adresse <b>/${this._choix.url}</b>. Tu peux remplacer son contenu ou choisir un autre nom.`)}
        ${this.acts(this.retour(2, 'Changer le nom'), html`<button class="btn p" data-remplacer @click=${() => this.creer(true)}>Remplacer</button>`)}`;
    }
    if (s === 'erreur') {
      return html`${this.titre('Oups', 'La création n’a pas abouti', html`<span class="err">${this._erreur}</span>`)}
        ${this.acts(this.retour(this._converti ? 0 : 3), this._converti ? '' : this.boutonCopier('Copier le YAML'))}`;
    }
    return html`<div class="step center"><svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M21 33l7 7 15-16"/></svg>
      <div><h2>Ton tableau de bord est prêt</h2></div><p class="m">Il apparaît aussi dans la barre latérale, sous le nom « ${this._choix.titre} ».</p>
      <button class="btn p" data-ouvrir @click=${() => navigate(`/${this._choix.url}/accueil`)}>Ouvrir ${icon('mdi:arrow-right')}</button></div>`;
  }

  async creer(remplacer) {
    const h = this._hass; const url = this._choix.url;
    this._statut = 'travail'; this.redessiner();
    try {
      const liste = await h.callWS({ type: 'lovelace/dashboards/list' });
      const existant = (liste || []).find((d) => d.url_path === url);
      if (existant && existant.mode === 'yaml') throw new Error(`Le tableau de bord /${url} est géré en YAML : choisis un autre nom.`);
      if (existant && !remplacer) { this._statut = 'conflit'; this.redessiner(); return; }
      if (!existant) {
        await h.callWS({ type: 'lovelace/dashboards/create', url_path: url, title: this._choix.titre, icon: 'mdi:home-variant-outline',
          show_in_sidebar: true, require_admin: false, mode: 'storage', ...(url.includes('-') ? {} : { allow_single_word: true }) });
      }
      await h.callWS({ type: 'lovelace/config/save', url_path: url, config: this._config2() });
      this._statut = 'ok';
    } catch (err) {
      this._statut = 'erreur';
      this._erreur = (err && (err.message || err.code)) || 'Erreur inconnue';
    }
    this.redessiner();
  }
}

