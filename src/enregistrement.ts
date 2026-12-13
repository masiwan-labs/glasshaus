import { weatherArt } from './cards/weather/weather.ts';
import { openPopup } from './details/popup.ts';
import { EDITORS, LABELS, suggestCard, type Editeur } from './socle/editeur.ts';
import { stateLabel } from './socle/outils.ts';
import type { Hass } from './types.ts';
import { VERSION } from './version.ts';
/* ------------------------------------------------------------------ */
/* Enregistrement                                                      */
/* ------------------------------------------------------------------ */

/** Une card à enregistrer : [balise, classe, nom, description, aperçu dans « Ajouter une carte »] */
export type EntreeCard = [string, CardClass, string, string, boolean?];
/** Ce que Home Assistant attend d'une classe de card, en plus d'être un élément HTML */
export type CardClass = CustomElementConstructor & {
  getStubConfig?: (hass: Hass) => unknown;
  getConfigElement?: () => HTMLElement;
  /** Éditeur propre à la card (créé par « npm run nouvelle-card ») */
  editeur?: Editeur;
};

/* La liste des cards est générée au build depuis les fiches src/cards/<nom>/fiche.ts (voir scripts/lib/bundle.ts) */
export const enregistrer = (CARDS: EntreeCard[]) => {
  window.customCards = window.customCards || [];
  CARDS.forEach(([tag, cls, name, description, preview = true]) => {
    /* Une card peut porter son propre éditeur (static get editeur) : c'est ce que crée « npm run nouvelle-card » */
    if (cls.editeur && !EDITORS[tag]) {
      const { libelles, ...def } = cls.editeur;
      EDITORS[tag] = def;
      Object.entries(libelles || {}).forEach(([k, v]) => { if (!LABELS[k]) LABELS[k] = v; });
    }
    if (EDITORS[tag] && !cls.getConfigElement) {
      cls.getConfigElement = () => { const e = document.createElement('glasshaus-card-editor'); e.cardType = tag; return e; };
    }
    if (!customElements.get(tag)) customElements.define(tag, cls);
    /* Proposée dans « Ajouter une carte » quand on part d'une entité (Home Assistant 2026.6+) */
    const getEntitySuggestion = (hass: Hass, id: string) => {
      const list = [].concat(suggestCard(hass, id) || []).filter((s) => s.config.type === `custom:${tag}`);
      return list.length ? list.map((s) => ({ ...s, label: name })) : null;
    };
    if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview, getEntitySuggestion });
  });
  window.Glasshaus = Object.assign(window.Glasshaus || {}, { VERSION, weatherArt, stateLabel, openPopup });
  console.info(`%c GLASSHAUS %c v${VERSION} `, 'background:#7cc4ff;color:#0c1322;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#1b2233;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
};
