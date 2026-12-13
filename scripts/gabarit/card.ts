import { GlassBase } from '../../socle/base.ts';
import { ACTIONS, E, G, I, T, type Editeur } from '../../socle/editeur.ts';
import { defaultIcon, esc, icon, isActive, stateLabel } from '../../socle/outils.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* __NOM__ (__TAG__)                                                   */
/* ------------------------------------------------------------------ */
/* Créée par « npm run nouvelle-card ». C'est un point de départ qui fonctionne déjà :
 * une entité, son icône, son nom et son état. Adaptez-la, les endroits à revoir sont marqués « À FAIRE ».
 * Outils disponibles (src/socle/) : esc, icon, stateLabel, defaultIcon, isActive, domainOf, num…
 * Styles communs : .card (verre), .ic (icône ronde, .on allumée), .name, .lbl, .m (texte atténué), .press. */
export class __CLASSE__ extends GlassBase {
  /* Configuration proposée quand on ajoute la card depuis Home Assistant */
  static getStubConfig(hass?: Hass): CardConfig {
    const entity = hass && Object.keys(hass.states).find((id) => id.startsWith('__DOMAINE__.'));
    return { entity: entity || '__DOMAINE__.exemple' };
  }

  /* Éditeur visuel : champs ha-form (E entité, T texte, I icône, B oui/non, N nombre, G grille)
   * et libellés des champs qui n'en ont pas encore dans src/socle/editeur.ts. */
  static get editeur(): Editeur {
    return {
      schema: [E('entity', '__DOMAINE__'), G([T('name'), I('icon')]), ACTIONS],
      libelles: {},
    };
  }

  validate(c: CardConfig) { if (!c.entity) throw new Error('Choisissez une entité (« entity »)'); }

  /* Entités suivies : la card se redessine quand l'une d'elles change */
  watched() { return [this._config.entity]; }

  /* À FAIRE : le style propre à la card. Couleurs : variables du thème (--_on, --_muted…), jamais en dur. */
  css() {
    return `.card{padding:14px;display:flex;align-items:center;gap:12px}
    .t{min-width:0;flex:1}`;
  }

  /* À FAIRE : le contenu. Échappez toujours le texte venant de Home Assistant avec esc(). */
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) {
      return `<div class="card"><div class="ic">${icon('mdi:help-circle-outline')}</div>
        <div class="t"><div class="lbl m">Entité introuvable</div><div class="name">${esc(c.entity)}</div></div></div>`;
    }
    return `<div class="card press" tabindex="0" role="button">
      <div class="ic${isActive(st) ? ' on' : ''} ${this.anim(c.entity)}">${icon(c.icon || defaultIcon(st))}</div>
      <div class="t"><div class="lbl m">${esc(stateLabel(this._hass, st))}</div>
      <div class="name">${esc(c.name || st.attributes.friendly_name || c.entity)}</div></div></div>`;
  }

  /* Appui court : allume / éteint (ou l'action « tap_action »). Appui long : panneau de détails glass. */
  bind() {
    const el = this.shadowRoot.querySelector<HTMLElement>('.press');
    if (el) this.press(el, this._config.entity, this._config.tap_action, this._config.hold_action);
  }

  getCardSize() { return 1; }
}

