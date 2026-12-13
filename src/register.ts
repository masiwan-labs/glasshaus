import { weatherArt } from './cards/weather/weather.ts';
import { openPopup } from './details/popup.ts';
import { EDITORS, LABELS, suggestCard, type EditorDef } from './core/editor.ts';
import { stateLabel } from './core/utils.ts';
import type { Hass } from './types.ts';
import { VERSION } from './version.ts';
import { t } from './core/i18n.ts';
/* ------------------------------------------------------------------ */
/* Registration                                                        */
/* ------------------------------------------------------------------ */

/** A card to register: [tag, class, name, description, preview in "Add card"] (English: translated here) */
export type CardEntry = [string, CardClass, string, string, boolean?];
/** What Home Assistant expects from a card class, besides being an HTML element */
export type CardClass = CustomElementConstructor & {
  getStubConfig?: (hass: Hass) => unknown;
  getConfigElement?: () => HTMLElement;
  /** The card's own editor (created by `npm run new-card`) */
  editor?: EditorDef;
};

/* The card list is generated at build time from the info files src/cards/<name>/info.ts (see scripts/lib/bundle.ts) */
export const register = (CARDS: CardEntry[]) => {
  window.customCards = window.customCards || [];
  CARDS.forEach(([tag, cls, englishName, englishDescription, preview = true]) => {
    const name = `Glasshaus · ${t(englishName)}`;
    const description = t(englishDescription);
    /* A card can carry its own editor (static get editor): that's what `npm run new-card` creates */
    if (cls.editor && !EDITORS[tag]) {
      const { labels, ...def } = cls.editor;
      EDITORS[tag] = def;
      Object.entries(labels || {}).forEach(([k, v]) => { if (!LABELS[k]) LABELS[k] = v; });
    }
    if (EDITORS[tag] && !cls.getConfigElement) {
      cls.getConfigElement = () => { const e = document.createElement('glasshaus-card-editor'); e.cardType = tag; return e; };
    }
    if (!customElements.get(tag)) customElements.define(tag, cls);
    /* Offered in "Add card" when starting from an entity (Home Assistant 2026.6+) */
    const getEntitySuggestion = (hass: Hass, id: string) => {
      const list = [].concat(suggestCard(hass, id) || []).filter((s) => s.config.type === `custom:${tag}`);
      return list.length ? list.map((s) => ({ ...s, label: name })) : null;
    };
    if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview, getEntitySuggestion });
  });
  window.Glasshaus = Object.assign(window.Glasshaus || {}, { VERSION, weatherArt, stateLabel, openPopup });
  console.info(`%c GLASSHAUS %c v${VERSION} `, 'background:#7cc4ff;color:#0c1322;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#1b2233;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
};
