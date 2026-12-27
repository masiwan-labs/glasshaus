// Shared types: what Home Assistant gives the cards (hass, entities) and their configuration.
// Only the fields used by the cards are described; the rest of the hass object is ignored.

/** A Home Assistant entity (hass.states[entity_id]) */
export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed: string;
  last_updated: string;
  /** What caused this state: the person, and the script or scene */
  context?: { id: string; user_id?: string | null; parent_id?: string | null };
}

/** Home Assistant registries: room and device of each entity */
export interface HassEntityRegistryEntry {
  entity_id?: string;
  area_id?: string | null;
  device_id?: string | null;
  hidden?: boolean;
  entity_category?: string | null;
  /** The integration it comes from */
  platform?: string;
  /** The name its integration gives this kind of entity, the same in every language */
  translation_key?: string | null;
  name?: string | null;
  icon?: string | null;
}
export interface HassDevice { id?: string; area_id?: string | null; name?: string | null; name_by_user?: string | null; /** 'service': not a thing, an online service or a program */ entry_type?: string | null }
export interface HassArea {
  area_id: string;
  name: string;
  icon?: string | null;
  floor_id?: string | null;
  picture?: string | null;
  temperature_entity_id?: string | null;
  humidity_entity_id?: string | null;
}

/** The "hass" object Home Assistant passes to every card */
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
  formatEntityAttributeValue?(st: HassEntity, attribute: string, value?: unknown): string;
  [k: string]: any;
}

/** Press action (tap_action, hold_action), like in Home Assistant's cards */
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

/** A card's configuration (the dashboard YAML) */
export interface CardConfig {
  type?: string;
  [k: string]: any;
}

/** An entry of Home Assistant's "Add card" list */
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
    /** Settings and tools exposed by the library (window.Glasshaus) */
    Glasshaus?: { VERSION?: string; animations?: boolean; nativeMoreInfo?: boolean; [k: string]: any };
    /** Present in the demo: simulated navigation */
    __glasshausDemo?: { navigate(path: string): void; [k: string]: any };
    loadCardHelpers?: () => Promise<any>;
  }
  interface HTMLElement {
    /** Set by bindPress: the finger dragged (no click), and cancellation of the long press */
    _slid?: boolean;
    _cancelHold?: () => void;
  }
}

/* ------------------------------------------------------------------ */
/* A card's info (src/cards/<name>/info.ts), read at build time      */
/* ------------------------------------------------------------------ */

/** A setting of the showcase site's configurator (see site/configurator.js) */
export type SiteSetting = Record<string, any>;
/** The configurator helpers: entity, text, yes/no, number, several entities */
export interface ConfiguratorHelpers {
  ent(n: string, label: string, dom?: string[], extra?: Record<string, any>): SiteSetting;
  txt(n: string, label: string, extra?: Record<string, any>): SiteSetting;
  yes(n: string, label: string, def?: boolean): SiteSetting;
  num(n: string, label: string, min: number, max: number, extra?: Record<string, any>): SiteSetting;
  multi(n: string, label: string, dom?: string[], extra?: Record<string, any>): SiteSetting;
}
/** A site gallery screenshot (docs/images/cards/<file>.png) */
export interface InfoImage {
  file: string;
  caption: string;
  tagline?: string;
  width?: number;
  config?: CardConfig;
  example?: string;
  narrow?: boolean;
  /** false: not in the gallery of the site's home page */
  showcase?: false;
  /** Gesture shown by the README animation (docs/images/anim/): drag on the card, or tap at point (x, y),
   *  as fractions of its width and height. Without a gesture: still screenshot. */
  gesture?: { type: 'drag' | 'tap'; x?: number; y?: number };
}
/** A card's info: fields described in src/catalog.ts */
export interface CardInfo {
  tag: string;
  className: string;
  order?: number;
  /** The card's group in the README gallery (no group: "And also") */
  group?: 'Home' | 'Devices' | 'Setup';
  name: string;
  summary: string;
  description: string;
  example: string;
  notes?: string;
  images: InfoImage[];
  preview?: false;
  shortcut?: string;
  configurator?: (helpers: ConfiguratorHelpers) => {
    position?: number;
    init: Record<string, any>;
    fields: SiteSetting[];
    toConfig?: (valuesList: Record<string, any>) => CardConfig;
  };
  /** Fake entities added to the demo: [entity_id, state, attributes] */
  demo?: [string, string, Record<string, any>?][];
}

/** A card test case (src/cards/<name>/test.ts) */
export interface TestCase {
  name: string;
  config: CardConfig;
  /** Fake entities of this case only: [entity_id, state, attributes, device] */
  states?: [string, string, Record<string, any>, string?][];
  /** Texts that must appear */
  contains?: string[];
  /** Texts that must not appear */
  excludes?: string[];
  /** Elements that must be drawn (CSS selectors), and those that must not */
  draws?: string[];
  hides?: string[];
  /** The configuration must be rejected with a message containing this text */
  error?: string;
}
