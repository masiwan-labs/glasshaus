import type { CardConfig, Hass, HassEntity } from '../../types.ts';
import { lampIcon } from '../../core/device-names.ts';
import { domainOf } from '../../core/domain.ts';
import { areaOf, dcOf, deviceOf, find } from '../../core/editor.ts';
import { findAppliances, mainEntity, plain, type ApplianceKind } from '../../core/appliances.ts';
import { roomIcon } from '../setup/generator.ts';
/* ------------------------------------------------------------------ */
/* What a drawn room shows: the devices of the area, each as an object */
/* ------------------------------------------------------------------ */
/* Pure functions (tested in scripts/test-room-scene.ts). Nothing is asked: an object is guessed from the type and the name of
   the device, and `devices` in the card's settings corrects it. What the home does not have is not drawn. */

export type Lamp = 'ceiling' | 'pendant' | 'floor' | 'table' | 'wall' | 'strip' | 'spot';
export const LAMPS: Lamp[] = ['ceiling', 'pendant', 'floor', 'table', 'wall', 'strip', 'spot'];
type Single = 'tv' | 'speaker' | 'radiator' | 'ac' | 'fan' | 'purifier' | 'hood' | 'extractor' | 'coffee' | 'towel' | 'robot';
export type Kind = Lamp | Single | 'roller' | 'curtain' | 'window' | 'hidden';
export type Drawing = 'living' | 'kitchen' | 'bedroom' | 'bathroom' | 'garden' | 'plain';
/** A window of the room: its shutter or curtain, and the sensor that says it is open */
export interface Bay { id?: string; as?: 'roller' | 'curtain'; sensor?: string }
export interface Scene extends Partial<Record<Single, string>>, Partial<Record<Exclude<ApplianceKind, 'other'>, string>> {
  lamps: { id: string; as: Lamp }[];
  /** Groups whose lamps are already there: a button, not an object */
  groups: string[];
  bays: Bay[];
  fridge?: string; temperature?: string; humidity?: string;
}

const BY_ICON: [RegExp, Lamp][] = [[/strip|string-lights/, 'strip'], [/floor-lamp/, 'floor'], [/desk-lamp|mdi:lamp/, 'table'], [/chandelier/, 'pendant'], [/recessed|spotlight|track-light/, 'spot'], [/sconce|mirror/, 'wall'], [/ceiling/, 'ceiling']];
const WORD = {
  pendant: /\b(suspensions?|pendants?|ilot|island|isla|colgante|bar)\b|hangelampe|hangeleuchte|kochinsel/,
  mirror: /\b(mirror|miroir|espejo)\b|spiegel/,
  lamp: /\b(lamp|lampe|lampara)\b/,
  curtain: /\b(curtains?|drapes?|rideaux?|voilages?|cortinas?|visillos?)\b|vorhang|gardine/,
  tv: /\b(tv|tele|television|televiseur|televisor|projector|projecteur|videoprojecteur|beamer|proyector)\b|fernseh/,
  hood: /\b(hood|hotte|campana)\b|dunstabzug/,
  extractor: /\b(extractor|extracteur|vmc|ventilation|exhaust)\b|lufter|abluft/,
  purifier: /purifi|luftreinig/,
  coffee: /\b(coffee|cafe|cafetiere|expresso|espresso|cafetera)\b|kaffee/,
  towel: /\b(towel|serviettes?|toallero)\b|handtuch/,
  radiator: /\b(radiat\w*|convecteurs?|heater|chauffage|calefactor)\b|heizkorper|heizung/,
  fan: /\b(fan|ventilateur|ventilador)\b|ventilator/,
  fridge: /\b(fridge|refrigerator|frigo|refrigerateur|nevera|frigorifico)\b|kuhlschrank/,
};
const says = (word: keyof typeof WORD, st: HassEntity): boolean => [st.attributes.friendly_name, st.entity_id.split('.')[1]].some((x) => WORD[word].test(plain(x)));

/** The lamp a name or an icon describes; undefined when they say nothing */
const lampOf = (st: HassEntity): Lamp | undefined => {
  const name = st.attributes.friendly_name, id = st.entity_id.split('.')[1].replace(/_/g, ' ');
  const icon = [st.attributes.icon, lampIcon(name), lampIcon(id)].find((x) => x && BY_ICON.some(([re]) => re.test(x)));
  const as = icon && BY_ICON.find(([re]) => re.test(icon))![1];
  if (as && as !== 'ceiling') return as;
  return says('pendant', st) ? 'pendant' : as || (says('mirror', st) ? 'wall' : says('lamp', st) ? 'table' : undefined);
};

/** The object a device becomes. null: it has no place in the drawing. undefined: a lamp nothing describes */
export const guess = (st: HassEntity): Kind | null | undefined => {
  const d = domainOf(st.entity_id), dc = st.attributes.device_class;
  if (d === 'light') return lampOf(st);
  if (d === 'cover') return ['garage', 'gate', 'door', 'awning', 'damper'].includes(dc) ? null : dc === 'curtain' || says('curtain', st) ? 'curtain' : 'roller';
  if (d === 'binary_sensor') return dc === 'window' ? 'window' : null;
  if (d === 'media_player') return dc === 'tv' || (!dc && says('tv', st)) ? 'tv' : 'speaker';
  if (d === 'vacuum') return 'robot';
  if (d === 'climate') return says('towel', st) ? 'towel' : (st.attributes.hvac_modes || []).some((m: string) => ['cool', 'dry'].includes(m)) ? 'ac' : 'radiator';
  if (d === 'fan' || d === 'switch') {
    const named = (['hood', 'purifier', 'extractor', 'towel', 'coffee', 'radiator', 'fan'] as const).find((k) => says(k, st));
    return d === 'fan' ? (named === 'hood' || named === 'purifier' || named === 'extractor' ? named : 'fan') : named || null;
  }
  return null;
};

/** The drawing that suits a room, from its name and icon */
export const drawingOf = (name: string, icon?: string | null): Drawing => {
  const i = icon && /sofa|bed|shower|bath|silverware|stove|tree|flower/.test(icon) ? icon : roomIcon(name);
  return /sofa/.test(i) ? 'living' : /silverware|stove/.test(i) ? 'kitchen' : /shower|bath/.test(i) ? 'bathroom' : /bed/.test(i) ? 'bedroom' : /tree|flower/.test(i) ? 'garden' : 'plain';
};

/** The best sensor of the air of a room: a plausible value, and a name that speaks of it rather than of a machine */
const ambient = (hass: Hass, ids: string[], dc: string, min: number, max: number): string | undefined => {
  const rank = (id: string) => { const v = Number(hass.states[id].state); return (Number.isFinite(v) && v >= min && v <= max ? 2 : 0) + (/temp|humid|ambian|climat/.test(id) ? 1 : 0) - (says('fridge', hass.states[id]) ? 4 : 0); };
  return ids.filter((id) => domainOf(id) === 'sensor' && dcOf(hass, id) === dc && rank(id) >= 0).sort((a, b) => rank(b) - rank(a))[0];
};

/* A window sensor goes with the shutter that shares most of its name; the others take the windows left, in order */
const pairWindows = (hass: Hass, bays: Bay[], sensors: string[]): Bay[] => {
  const words = (id: string) => plain(hass.states[id].attributes.friendly_name || id).split(' ').filter((w) => !/^(window|fenetre|fenster|ventana|volet|shutter|rollladen|persiana|rideau|curtain|roulant|contact|sensor|capteur)$/.test(w));
  const common = (sensor: string, bay: Bay) => { const mine = words(bay.id!); return words(sensor).filter((w) => mine.includes(w)).length; };
  const best = sensors.map((s) => bays.map((b) => common(s, b)));
  const left = sensors.filter((s, i) => {
    /* Only a word of its own tells a shutter from the others: "living room" is in all of them */
    const top = Math.max(0, ...best[i]), at = best[i].indexOf(top);
    if (!top || bays[at].sensor || best[i].filter((n) => n === top).length > 1) return true;
    bays[at].sensor = s; return false;
  });
  left.forEach((s) => { const free = bays.find((b) => !b.sensor); if (free) free.sensor = s; else if (!bays.some((b) => b.id)) bays.push({ sensor: s }); });
  return bays;
};

export const sceneOf = (hass: Hass, config: CardConfig): Scene => {
  const areas = new Set<string>([config.area, ...(config.more_areas || [])].filter(Boolean));
  const own = new Map<string, Kind | undefined>((config.devices || []).map((x: string | { entity: string; as?: Kind }) => (typeof x === 'string' ? [x, undefined] : [x.entity, x.as])));
  const ids = [...new Set([...(areas.size ? find(hass, (id) => areas.has(areaOf(hass, id) || '')) : []), ...own.keys()])].filter((id) => hass.states[id] && own.get(id) !== 'hidden');
  const out: Scene = { lamps: [], groups: [], bays: [] };
  const sensors: string[] = [], unnamed: string[] = [], lights = ids.filter((id) => domainOf(id) === 'light');

  /* A group and its lamps in the same room: the group is a button */
  out.groups = lights.filter((id) => { const a = hass.states[id].attributes;
    return !own.get(id) && lights.some((x) => x !== id && ((Array.isArray(a.entity_id) && a.entity_id.includes(x)) || (a.is_hue_group && !hass.states[x].attributes.is_hue_group))); });

  /* The TV said to be one comes before its other players on the same device */
  const tvFirst = (id: string) => (own.get(id) ? 0 : dcOf(hass, id) === 'tv' ? 1 : guess(hass.states[id]) === 'tv' ? 2 : 3);
  for (const id of [...ids].sort((a, b) => tvFirst(a) - tvFirst(b) || ids.indexOf(a) - ids.indexOf(b))) {
    if (out.groups.includes(id)) continue;
    const as = own.get(id) || guess(hass.states[id]);
    if (as === undefined) unnamed.push(id);
    else if (!as || as === 'hidden') continue;
    else if (LAMPS.includes(as as Lamp)) out.lamps.push({ id, as: as as Lamp });
    else if (as === 'roller' || as === 'curtain') out.bays.push({ id, as });
    else if (as === 'window') sensors.push(id);
    else if (as === 'speaker' && out.tv && deviceOf(hass, id) && deviceOf(hass, id) === deviceOf(hass, out.tv)) continue;
    else out[as as Single] ||= id;
  }
  /* A lamp nothing describes: the ceiling light when the room has none, a spot otherwise */
  for (const id of unnamed) out.lamps.push({ id, as: out.lamps.some((x) => x.as === 'ceiling' || x.as === 'pendant') ? 'spot' : 'ceiling' });
  out.lamps.sort((a, b) => LAMPS.indexOf(a.as) - LAMPS.indexOf(b.as));
  pairWindows(hass, out.bays, sensors);

  for (const a of findAppliances(hass)) { const id = mainEntity(a); if (a.kind !== 'other' && own.get(id) !== 'hidden' && (ids.includes(id) || areas.has(areaOf(hass, id) || ''))) out[a.kind] ||= id; }
  const ha = hass.areas?.[config.area];
  out.temperature = config.temperature || ha?.temperature_entity_id || ambient(hass, ids, 'temperature', 5, 35);
  out.humidity = config.humidity || ha?.humidity_entity_id || ambient(hass, ids, 'humidity', 10, 95);
  out.fridge = ids.find((id) => domainOf(id) === 'sensor' && dcOf(hass, id) === 'temperature' && says('fridge', hass.states[id]));
  return out;
};

/** Every entity of the drawing */
export const entitiesOf = (s: Scene): string[] => {
  const { lamps, groups, bays, ...others } = s;
  return [...lamps.map((x) => x.id), ...groups, ...bays.flatMap((b) => [b.id, b.sensor]), ...(Object.values(others) as (string | undefined)[])].filter(Boolean) as string[];
};
