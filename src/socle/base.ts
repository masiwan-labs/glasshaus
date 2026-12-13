import { LitElement, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { POPUP } from '../details/popup.ts';
import { domainOf, isActive, runAction } from './outils.ts';
import { appui } from './lit.ts';
import { BASE_CSS } from './styles.ts';
import type { ActionConfig, CardConfig, Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Classe de base des cards (Lit)                                      */
/* ------------------------------------------------------------------ */
/* Chaque card décrit son contenu (template, un gabarit Lit) et son style (css). Le style commun (BASE_CSS) est
   partagé par toutes les cards ; celui de la card peut dépendre de sa configuration (hauteur…) : il est mis dans
   une feuille de style propre à chaque card, recalculée à chaque affichage. Lit ne redessine que ce qui change. */
export class GlassBase extends LitElement {
  static styles = unsafeCSS(BASE_CSS);
  /** Taille par défaut dans une vue en sections (voir getGridOptions) */
  static colonnes?: number;
  declare _config: CardConfig;
  declare _hass: Hass;
  /** Entités qui viennent de changer d'état : [ancien, nouveau] */
  declare _chg: Map<string, [string, string]>;
  /** Dernier état connu de chaque entité suivie */
  declare _last: Record<string, string | undefined>;
  /** Un doigt glisse sur la card : l'affichage attend la fin du geste (_pending) */
  declare _drag: boolean;
  declare _pending: boolean;
  declare _entered: boolean;
  /** Largeurs des remplissages animés (fillW) */
  declare _fw: Record<string, number>;
  /** Feuille de style propre à la card (css()) et son dernier texte */
  declare _feuille: CSSStyleSheet | undefined;
  declare _cssTexte: string;
  /** Éléments qui tournaient déjà (animation continue) au dernier affichage */
  declare _tournent: WeakSet<Element>;

  setConfig(config: CardConfig) {
    if (!config) throw new Error('Configuration manquante');
    this.validate(config);
    this._config = { ...config };
    this.requestUpdate();
  }
  validate(_config: CardConfig): void {}
  set hass(hass: Hass) {
    const old = this._hass;
    this._hass = hass;
    if (!old || this.aRedessiner(old, hass)) this.requestUpdate();
    if (POPUP && POPUP.isOpen) POPUP.hass = hass;
    this.hassChanged(old, hass);
  }
  get hass() { return this._hass; }
  hassChanged(_old: Hass | undefined, _hass: Hass): void {}
  watched(): string[] { return []; }
  /** La card doit-elle être redessinée pour ce nouvel état de Home Assistant ? */
  aRedessiner(o: Hass, n: Hass): boolean {
    return this.watched().some((id) => o.states[id] !== n.states[id]) || !!(o.themes && n.themes && o.themes.darkMode !== n.themes.darkMode);
  }
  st(id: string | undefined): HassEntity | undefined { return id && this._hass ? this._hass.states[id] : undefined; }
  getCardSize(): number { return 2; }
  /* Taille par défaut dans une vue en sections (grille de 12 colonnes) : pleine largeur,
     sauf les petites cards (static colonnes = 6). Réglable ensuite dans l'onglet Disposition. */
  getGridOptions() { return { columns: (this.constructor as typeof GlassBase).colonnes || 12 }; }
  /** Le style propre à la card (CSS), qui peut dépendre de sa configuration */
  css(): string { return ''; }
  /** Le contenu de la card : chaque card le définit */
  template(): TemplateResult | typeof nothing { return nothing; }
  /** Après chaque affichage : ce que le gabarit ne peut pas faire seul */
  bind(): void {}

  /* Rien à afficher sans configuration ni Home Assistant ; pendant un glissé, l'affichage attend la fin du geste */
  protected shouldUpdate(): boolean {
    if (!this._config || !this._hass) return false;
    if (this._drag) { this._pending = true; return false; }
    return true;
  }
  protected willUpdate(_changed: PropertyValues) {
    const ids = this.watched();
    const last = this._last || {};
    this._chg = new Map();
    if (this._last) ids.forEach((id) => { const st = this._hass.states[id]; if (st && last[id] !== undefined && last[id] !== st.state) this._chg.set(id, [last[id]!, st.state]); });
    this._last = Object.fromEntries(ids.map((id) => [id, this._hass.states[id] && this._hass.states[id].state]));
  }
  protected render() {
    const texte = this.css();
    if (texte !== this._cssTexte) {
      this._cssTexte = texte;
      if (!this._feuille) {
        this._feuille = new CSSStyleSheet();
        this.shadowRoot!.adoptedStyleSheets = [...this.shadowRoot!.adoptedStyleSheets, this._feuille];
      }
      this._feuille.replaceSync(texte);
    }
    return this.template();
  }
  protected updated(_changed: PropertyValues) {
    const R = this.shadowRoot!;
    this.bind();
    if (window.GlassCards && window.GlassCards.animations === false) this.classList.add('noanim');
    if (!this._entered) {
      this._entered = true;
      this.classList.add('gc-enter');
      setTimeout(() => this.classList.remove('gc-enter'), 1200);
    }
    /* Les animations continues suivent l'horloge de la page : une icône qui se met à tourner reprend la même phase
       que si elle avait toujours tourné (comme celles d'à côté) */
    const ph = `-${Math.round(performance.now())}ms`;
    const tournent = new WeakSet<Element>();
    R.querySelectorAll<HTMLElement>('.spin,.moving').forEach((el) => {
      if (!this._tournent || !this._tournent.has(el)) el.style.setProperty('--ph', ph);
      tournent.add(el);
    });
    this._tournent = tournent;
    /* Transitions qui partent de la valeur précédente (volet, remplissage) : la nouvelle valeur est appliquée après l'affichage */
    R.querySelectorAll<HTMLElement>('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf!; })));
    R.querySelectorAll<HTMLElement>('[data-w]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = el.dataset.w!; })));
  }
  /** Redessine la card tout de suite (après un geste, une minuterie, des données chargées…) */
  redessiner() { this.requestUpdate(); }
  /** Après un glissé : affiche ce qui a changé pendant le geste */
  finGlisse() {
    this._drag = false;
    if (this._pending) { this._pending = false; this.requestUpdate(); }
  }

  /* Classe d'animation pour une entité qui vient de changer d'état */
  anim(id: string): string {
    const st = this.st(id);
    if (!st) return '';
    const d = domainOf(id); const a = st.attributes;
    let c = '';
    if (d === 'fan' && st.state === 'on') c += ` spin${(a.percentage ?? 50) >= 67 ? ' fast' : (a.percentage ?? 50) < 34 ? ' slow' : ''}`;
    if (d === 'vacuum' && st.state === 'cleaning') c += ' moving';
    const ch = this._chg && this._chg.get(id);
    if (!ch) return c;
    if (d === 'lock') return `${c} chg-lock`;
    if (d === 'cover') return c;
    return `${c} ${isActive(st) ? 'chg-on' : 'chg-off'}`;
  }
  /* Largeur animée : part de la valeur précédente (from), puis rejoint la nouvelle (w, appliquée après l'affichage) */
  fillW(key: string, w: number): { from: number; w: number } {
    this._fw = this._fw || {};
    const from = this._fw[key] ?? w;
    this._fw[key] = w;
    return { from, w };
  }
  /* Appui court / appui long sur un élément : directive à placer dans le gabarit (${this.appui(…)}) */
  appui(entityId: string | undefined, tap?: ActionConfig, hold?: ActionConfig, defTap?: ActionConfig) {
    return appui(
      () => runAction(this, this._hass, tap || defTap, entityId),
      () => runAction(this, this._hass, hold || { action: 'more-info' }, entityId),
    );
  }
}
