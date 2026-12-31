/* ------------------------------------------------------------------ */
/* What the name of a device says: its room, the kind of lamp          */
/* ------------------------------------------------------------------ */
const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const LINKS = "(?:(?:du|de la|de l['’]|de|des|dans le|dans la|in the|of the|in|im|in der|vom|von|del|de los|en el|en la)\\s*)";

/** "Living room motion" on the page of the living room: "Motion". The whole name when nothing meaningful is left */
export const withoutRoom = (name: string, room: string): string => {
  /* Accents and capitals don't count, but the letters keep their place: one plain letter for each written one */
  const flat = [...name].map((c) => plain(c)[0] ?? c).join(''), r = plain(room).trim();
  if (!r || [...name].length !== name.length || flat.length !== name.length) return name;
  const found = new RegExp(`(^|[\\s,(–-])(${LINKS}?${r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:['’]s)?)(?=$|[\\s,)–-])`).exec(flat);
  if (!found) return name;
  const start = found.index + found[1].length;
  const rest = `${name.slice(0, start)} ${name.slice(start + found[2].length)}`.replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').replace(/^[\s,–-]+|[\s,–-]+$/g, '');
  /* "Bedroom 2": a number alone says nothing */
  return /\p{L}{2}/u.test(rest) ? rest[0].toUpperCase() + rest.slice(1) : name;
};

/** Short names for the devices of a room; two devices that would share one keep their own */
export const shortNames = (names: Map<string, string>, room: string): Map<string, string> => {
  const short = new Map([...names].map(([id, n]) => [id, withoutRoom(n, room)]));
  const count = new Map<string, number>();
  short.forEach((n) => count.set(plain(n), (count.get(plain(n)) || 0) + 1));
  return new Map([...short].filter(([id, n]) => n !== names.get(id) && count.get(plain(n)) === 1));
};

/* The kind of lamp, in the four languages of the cards. In this order: "LED strip under the desk lamp" is a strip */
const LAMPS: [RegExp, string][] = [
  [/\b(led strip|light strip|strip|ruban|bandeau|tira)\b|lichtband|led-?streifen|lichtstreifen/, 'mdi:led-strip-variant'],
  [/\b(string lights?|fairy lights?|guirlandes?|guirnaldas?)\b|lichterkette/, 'mdi:string-lights'],
  [/\b(floor lamp|standing lamp|lampadaire|lampara de pie)\b|stehlampe|stehleuchte/, 'mdi:floor-lamp-outline'],
  [/\b(desk lamp|lampe de bureau|flexo)\b|schreibtischlampe/, 'mdi:desk-lamp'],
  [/\b(bedside|chevet|mesita|table lamp|lampe de table)\b|nachttisch|tischlampe/, 'mdi:lamp-outline'],
  [/\b(chandelier|lustre|arana)\b|kronleuchter/, 'mdi:chandelier'],
  [/\b(spots?|spotlights?|downlights?|recessed|encastres?|focos?)\b|einbaustrahler/, 'mdi:light-recessed'],
  [/\b(wall light|wall lamp|sconce|appliques?|aplique)\b|wandlampe|wandleuchte/, 'mdi:wall-sconce-flat-outline'],
  [/\b(ceiling|plafonniers?|plafond|suspension|pendant|techo)\b|deckenlampe|deckenleuchte|deckenlicht|hangelampe/, 'mdi:ceiling-light-outline'],
];
/** The icon of a lamp that Home Assistant gives none, from its name; undefined when it says nothing */
export const lampIcon = (name: unknown): string | undefined => { const n = plain(String(name || '')); return LAMPS.find(([re]) => re.test(n))?.[1]; };
