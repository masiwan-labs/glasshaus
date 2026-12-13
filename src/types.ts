// Types partagés : ce que Home Assistant donne aux cards (hass, entités) et leur configuration.
// Seuls les champs utilisés par les cards sont décrits ; le reste de l'objet hass est ignoré.

/** Une entité de Home Assistant (hass.states[entity_id]) */
export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed: string;
  last_updated: string;
}

/** Registres de Home Assistant : pièce et appareil de chaque entité */
export interface HassEntityRegistryEntry {
  entity_id?: string;
  area_id?: string | null;
  device_id?: string | null;
  hidden?: boolean;
  entity_category?: string | null;
  name?: string | null;
  icon?: string | null;
}
export interface HassDevice { id?: string; area_id?: string | null; name?: string | null; name_by_user?: string | null }
export interface HassArea {
  area_id: string;
  name: string;
  icon?: string | null;
  floor_id?: string | null;
  picture?: string | null;
  temperature_entity_id?: string | null;
  humidity_entity_id?: string | null;
}

/** L'objet « hass » que Home Assistant passe à chaque card */
export interface Hass {
  states: Record<string, HassEntity>;
  entities?: Record<string, HassEntityRegistryEntry>;
  devices?: Record<string, HassDevice>;
  areas?: Record<string, HassArea>;
  themes?: { darkMode?: boolean; theme?: string; [k: string]: any };
  selectedTheme?: { theme?: string; dark?: boolean } | null;
  language?: string;
  locale?: Record<string, any>;
  user?: { name?: string; is_admin?: boolean; [k: string]: any };
  callService(domain: string, service: string, data?: Record<string, any>, target?: Record<string, any>): Promise<unknown>;
  callWS<T = any>(msg: Record<string, any>): Promise<T>;
  callApi?<T = any>(method: string, path: string, data?: Record<string, any>): Promise<T>;
  connection?: { subscribeMessage<T = any>(cb: (msg: T) => void, msg: Record<string, any>): Promise<() => void>; [k: string]: any };
  formatEntityState?(st: HassEntity, state?: string): string;
  [k: string]: any;
}

/** Action d'appui (tap_action, hold_action), comme dans les cards de Home Assistant */
export interface ActionConfig {
  action?: string;
  entity?: string;
  navigation_path?: string;
  url_path?: string;
  perform_action?: string;
  service?: string;
  target?: Record<string, any>;
  data?: Record<string, any>;
  service_data?: Record<string, any>;
  native?: boolean;
  [k: string]: any;
}

/** Configuration d'une card (le YAML du tableau de bord) */
export interface CardConfig {
  type?: string;
  [k: string]: any;
}

/** Une entrée de la liste « Ajouter une carte » de Home Assistant */
export interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  getEntitySuggestion?: (hass: Hass, id: string) => unknown;
}

declare global {
  interface Window {
    customCards?: CustomCardEntry[];
    /** Réglages et outils exposés par la bibliothèque (window.GlassCards) */
    GlassCards?: { VERSION?: string; animations?: boolean; nativeMoreInfo?: boolean; [k: string]: any };
    /** Présent dans la démo : navigation simulée */
    __glassDemo?: { navigate(path: string): void; [k: string]: any };
    loadCardHelpers?: () => Promise<any>;
  }
  interface HTMLElement {
    /** Posés par bindPress : le doigt a glissé (pas de clic), et annulation de l'appui long */
    _slid?: boolean;
    _cancelHold?: () => void;
  }
}

/* ------------------------------------------------------------------ */
/* Fiche d'une card (src/cards/<nom>/fiche.ts), lue au build           */
/* ------------------------------------------------------------------ */

/** Un réglage du configurateur du site vitrine (voir site/configurateur.js) */
export type ReglageSite = Record<string, any>;
/** Les aides du configurateur : entité, texte, oui/non, nombre, plusieurs entités */
export interface AidesConfigurateur {
  ent(n: string, label: string, dom?: string[], extra?: Record<string, any>): ReglageSite;
  txt(n: string, label: string, extra?: Record<string, any>): ReglageSite;
  oui(n: string, label: string, def?: boolean): ReglageSite;
  nb(n: string, label: string, min: number, max: number, extra?: Record<string, any>): ReglageSite;
  multi(n: string, label: string, dom?: string[], extra?: Record<string, any>): ReglageSite;
}
/** Une capture de la galerie du site (docs/images/cards/<fichier>.png) */
export interface ImageFiche {
  fichier: string;
  legende: string;
  accroche?: string;
  largeur?: number;
  config?: CardConfig;
  exemple?: string;
  etroit?: boolean;
  /** false : pas dans la galerie de la page d'accueil du site */
  vitrine?: false;
  /** Geste montré par l'animation du README (docs/images/anim/) : glisser sur la card, ou appuyer au point (x, y),
   *  en fractions de sa largeur et de sa hauteur. Sans geste : capture fixe. */
  geste?: { type: 'glisser' | 'appui'; x?: number; y?: number };
}
/** La fiche d'une card : champs décrits dans src/catalogue.ts */
export interface Fiche {
  tag: string;
  classe: string;
  ordre?: number;
  /** Groupe de la card dans la galerie du README (sans groupe : « Et aussi ») */
  groupe?: 'Accueil' | 'Appareils' | 'Se déplacer' | 'Mise en place';
  nom: string;
  resume: string;
  description: string;
  exemple: string;
  notes?: string;
  images: ImageFiche[];
  apercu?: false;
  raccourci?: string;
  configurateur?: (aides: AidesConfigurateur) => {
    position?: number;
    init: Record<string, any>;
    champs: ReglageSite[];
    vers?: (valeurs: Record<string, any>) => CardConfig;
  };
  /** Fausses entités ajoutées à la démo : [entity_id, état, attributs] */
  demo?: [string, string, Record<string, any>?][];
}

/** Un cas de test d'une card (src/cards/<nom>/test.ts) */
export interface CasDeTest {
  nom: string;
  config: CardConfig;
  /** Textes qui doivent apparaître */
  contient?: string[];
  /** La configuration doit être refusée avec un message contenant ce texte */
  erreur?: string;
}
