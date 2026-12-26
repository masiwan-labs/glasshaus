import type { CardConfig, Hass } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { byTheme, fullWidth, group, inColumns, shortType, themeRank, title, type Block, type Group } from './arrange.ts';
import { HEADER_CARDS } from './generator.ts';
import { oneLine, type Dashboard } from './rearrange.ts';
import { doubleTap, isTemplate, keep, plain, text, type Any, type Page, type Report } from './convert-parts.ts';
import { PREFIX, TITLE, chips, hasMushroom, isGreeting, isMushroom, one } from './mushroom.ts';
import { CLOSE, GROUP, conditionsOf, inGroup, isButtons, standard } from './standard.ts';
/* ------------------------------------------------------------------ */
/* A dashboard you already have, in Glasshaus cards                    */
/* ------------------------------------------------------------------ */
/* Reads a dashboard made with Mushroom cards (mushroom.ts), with Home Assistant's own (standard.ts), or with both, and gives the
   same one in Glasshaus cards: same pages, same groups, same order, same actions. A card that Glasshaus can't match (a computed text,
   a pop-up of another extension…) stays as it is: nothing disappears without being told.
   Pure functions: the Glasshaus panel reads the dashboard and creates the new one. */

/* Cards that only hold others. Their cards join the page, which lays them out itself */
const BOXES = new Set(['vertical-stack', 'horizontal-stack', 'grid', 'stack-in-card', 'vertical-stack-in-card', 'layout-card']);

/* ---------- A list of cards ---------- */
const hidden = (c: Any, more: Any[]): Any[] => [...more, ...(c.visibility || [])];
const withRule = (c: CardConfig, visibility: Any[]): CardConfig => (visibility.length ? { ...c, visibility } : c);
/* A width chosen in numbers stays, unless it is too narrow for a Glasshaus card. A height was made for another card */
const widthOf = (c: Any): Any => { const n = c.grid_options?.columns ?? c.layout_options?.grid_columns * 3; return typeof n === 'number' && n > 0 && n <= 12 ? { grid_options: { columns: n < 4 ? 6 : n } } : {}; };

/* Buttons that follow each other share one row */
const joinButtons = (cards: CardConfig[]): CardConfig[] => {
  const out: CardConfig[] = [];
  cards.forEach((c) => {
    const last = out[out.length - 1];
    if (isButtons(c) && !c.visibility && last && isButtons(last) && !last.visibility) out[out.length - 1] = { ...last, chips: [...last.chips, ...c.chips] };
    else out.push(c);
  });
  return out.map((c) => { if (!isButtons(c)) return c; const { buttons_only: _, ...card } = c; return card as CardConfig; });
};

/** Every card of the list converted, those of the stacks too, as one list. `inPlace`: inside a card that isn't ours, where a title and a stack stay */
const convertCards = (cards: Any[], page: Page, rules: Any[] = [], inPlace = false): CardConfig[] => (cards || []).filter(Boolean).flatMap((c): CardConfig[] => {
  const type = shortType(c), rule = hidden(c, rules);
  if (type === `${PREFIX}chips-card`) return chips(c, page).map((x) => withRule(x, rule));
  if (isMushroom(c)) {
    const r = one(c, page.hass);
    if (r === null) return [];
    if (typeof r === 'string' || (inPlace && r.type === TITLE)) { keep(c, typeof r === 'string' ? r : 'other', page); return [withRule(c, rule)]; }
    page.report.converted += 1;
    doubleTap(c, page);
    return [withRule({ ...r, ...(r.type === TITLE ? {} : widthOf(c)) }, rule)];
  }
  if (!inPlace && BOXES.has(type) && Array.isArray(c.cards)) {
    const inside = convertCards(c.cards, page, rule);
    return inside.length ? inGroup(c.title, inside) : [];
  }
  if (!inPlace && type === 'conditional' && c.card) return convertCards([c.card], page, [...rule, ...conditionsOf(c)]);
  const known = standard(c, page);
  /* A list becomes several cards: inside a card that isn't ours, it stays whole */
  if (typeof known === 'string' || (inPlace && Array.isArray(known))) { keep(c, typeof known === 'string' ? known : 'other', page); return [withRule(c, rule)]; }
  if (known) {
    page.report.converted += 1;
    doubleTap(c, page);
    const made = Array.isArray(known) ? known : [isButtons(known) ? known : { ...known, ...widthOf(c) }];
    return (inPlace ? joinButtons(made) : made).map((x) => withRule(x, [...rule, ...(x.visibility || [])]));
  }
  /* Another card that holds some: they are converted where they are */
  const { view_layout: _, ...own } = c;
  const next: Any = { ...own };
  if (Array.isArray(c.cards)) next.cards = convertCards(c.cards, page, [], true);
  if (c.card?.type) { const inside = convertCards([c.card], page, [], true); if (inside.length === 1) [next.card] = inside; }
  /* Cards written elsewhere (the options of auto-entities…): they stay */
  if (hasMushroom({ ...own, cards: null, card: null })) keep(c, 'other', page);
  return [withRule(next as CardConfig, rule)];
});

/* The People card, with its avatars: all of them on one. Someone shown only sometimes has a card of their own */
const together = (cards: CardConfig[]): CardConfig[] => {
  const isPerson = (c: CardConfig) => shortType(c) === 'glasshaus-tile-card' && domainOf(c.entity) === 'person';
  const people = cards.filter((c) => isPerson(c) && !c.visibility);
  const card = (list: CardConfig[]): CardConfig => ({ type: 'custom:glasshaus-people-card', compact: true, entities: list.map(({ type: _, icon: __, grid_options: ___, visibility: ____, ...p }) => p) });
  return cards.flatMap((c) => (!isPerson(c) ? [c] : c.visibility ? [{ ...card([c]), visibility: c.visibility }] : c === people[0] ? [card(people)] : []));
};
/* A Mushroom card that stays is lower than a tile: they go together, after the others, two by two */
const keptLast = (cards: CardConfig[]): CardConfig[] => {
  const low = cards.filter((c) => isMushroom(c) && shortType(c) !== `${PREFIX}chips-card` && !c.grid_options);
  return [...cards.filter((c) => !low.includes(c)), ...low.map((c, i) => ({ ...c, grid_options: { columns: i === low.length - 1 && low.length % 2 ? 12 : 6 } }))];
};
/** `inner`: the title of a list or of a stack, inside the page. What follows the list isn't under it */
interface Part extends Group { inner?: boolean }
const grouped = (g: Group) => {
  const cards = keptLast(together(g.cards)), { heading: h } = g;
  /* The People card alone under a title carries it: two titles on top of each other say the same thing */
  const named = cards.length === 1 && shortType(cards[0]) === 'glasshaus-people-card' && !cards[0].title && h?.heading && !isTemplate(h.heading) && !h.tap_action && !h.visibility && !h.badges;
  return named ? group(null, [{ ...cards[0], title: h.heading }]) : group(h, cards);
};

/* ---------- Titles ---------- */
const toHeading = (c: Any, page: Page): CardConfig => {
  if (c.source && [c.title, c.subtitle].some(isTemplate)) { page.report.converted -= 1; keep(c.source, 'text', page); return withRule(fullWidth(c.source), c.visibility || []); }
  return withRule({ ...title([text(c.title), text(c.subtitle)].filter(Boolean).join(' · ')), ...(c.tap_action ? { tap_action: c.tap_action } : {}) }, c.visibility || []);
};
const isTitle = (c: CardConfig | undefined) => c?.type === TITLE;
const isChips = (c: CardConfig | undefined) => !!c && /^(glasshaus|mushroom)-chips-card$/.test(shortType(c));
/** The title at the top is the page's when another title, or the chips, follow it, when it says the page's name, when it greets, or when it is alone. Otherwise it is the first group's */
const isPageTitle = (list: CardConfig[], view: Any): boolean => {
  const first = list.find((c) => !isChips(c)) as Any;
  if (!isTitle(first)) return false;
  if (isGreeting(first.title) || isGreeting(first.subtitle)) return true;
  if (isTemplate(first.title) || !text(first.title)) return false;
  const next = list[list.indexOf(first) + 1];
  return isTitle(next) || isChips(next) || (!!view.title && plain(String(view.title)) === plain(first.title)) || list.filter(isTitle).length === 1;
};

/* ---------- A page ---------- */
interface House { title: string; home: string }
const emptyReport = (): Report => ({ converted: 0, kept: [], doubleTaps: 0, buttons: 0, switches: 0 });
const convertView = (v: Any, i: number, hass: Hass, house: House, report: Report): Any => {
  if (v.strategy || !(v.cards?.length || v.sections?.length)) return v;
  const page: Page = { hass, name: String(v.title || i + 1), report: emptyReport() }, next = layView(v, i, page, house), { report: r } = page;
  report.converted += r.converted; report.kept.push(...r.kept); report.doubleTaps += r.doubleTaps; report.buttons += r.buttons; report.switches += r.switches;
  /* A page without anything to convert stays as it is */
  return r.converted ? next : v;
};
const layView = (v: Any, i: number, page: Page, house: House): Any => {
  const { hass } = page;
  (v.badges || []).filter(isMushroom).forEach((b: Any) => keep(b, 'other', page));
  /* In a sections view, each section is a group already */
  const sections = (v.sections || []) as Any[];
  const lists = [...(v.cards?.length ? [joinButtons(convertCards(v.cards, page))] : []), ...sections.map((s) => [...(s.title ? [title(s.title)] : []), ...joinButtons(convertCards(s.cards, page, s.visibility || []))])];
  const all = lists.flat();
  const top: CardConfig[] = [];
  const taken = new Set<CardConfig>();
  if (isPageTitle(all, v)) {
    const first = all.find((c) => !isChips(c)) as Any;
    taken.add(first);
    const name = text(first.title) || (i ? text(v.title) : undefined) || house.title, sub = text(first.subtitle);
    top.push(withRule({ type: 'custom:glasshaus-header-card', title: name, ...(sub ? { subtitle: sub } : i ? { subtitle: house.title } : {}), ...(i ? { icon: 'mdi:chevron-left' } : {}), home_path: house.home, ...(first.tap_action ? { tap_action: first.tap_action } : {}) }, first.visibility || []));
  }
  /* The chips at the very top, and a Glasshaus header already there, go over the columns */
  const start = all.filter((c) => !taken.has(c));
  for (const c of start) { if (!isChips(c) && !HEADER_CARDS.has(shortType(c))) break; top.push(c); taken.add(c); }

  /* No title of its own: a header says where you are, and carries the buttons at the top (a sections view can have Home Assistant's own header) */
  const isHeader = (c: CardConfig) => shortType(c) === 'glasshaus-header-card';
  if (!all.some(isHeader) && !top.some(isHeader) && !v.header) {
    const name = (i ? text(v.title) : undefined) || house.title;
    top.unshift({ type: 'custom:glasshaus-header-card', title: name, ...(i ? { subtitle: house.title, icon: 'mdi:chevron-left' } : {}), home_path: house.home });
  }

  /* A title, or Home Assistant's own heading, opens a group. A list opens its own, and what follows it goes back to the group around it */
  const groupsOf = (list: CardConfig[]): Part[] => {
    const out: Part[] = [];
    let now: Part | undefined, loose: Part | undefined, around: (Part | undefined)[] = [];
    list.filter((c) => !taken.has(c)).forEach((c) => {
      if (isTitle(c) || c.type === 'heading') { out.push(now = { heading: isTitle(c) ? toHeading(c, page) : c, cards: [] }); around = []; }
      else if (c.type === GROUP) { around.push(now); out.push(now = { heading: toHeading(c, page), cards: [], inner: true }); }
      else if (c.type === CLOSE.type) { if (around.length) now = around.pop(); }
      else {
        /* Cards under no title come first */
        if (!now) { if (!loose) out.unshift(loose = { heading: null, cards: [] }); now = loose; }
        now.cards.push(c);
      }
    });
    return out.filter((g) => !g.inner || g.cards.length);
  };
  const { cards: _c, sections: _s, type: _t, layout: _l, theme: _th, max_columns: columns, dense_section_placement: dense, ...rest } = v;
  if (sections.length) {
    /* A sections view keeps its sections: their width, their background */
    const max = Number(columns) || 4, own = lists.slice(lists.length - sections.length);
    const filled = own.flatMap((list, n) => {
      const { cards: _1, title: _2, visibility: _3, ...section } = sections[n], cards = groupsOf(list).flatMap((g) => grouped(g).cards);
      return cards.length ? [{ type: 'grid', ...section, cards }] : [];
    });
    return { ...rest, type: 'sections', max_columns: max, ...(dense ? { dense_section_placement: true } : {}),
      sections: [...(top.length ? [{ type: 'grid', column_span: max, cards: oneLine(top).map(fullWidth) }] : []), ...filled] };
  }
  /* The page's own groups stay, in their order. Cards under no title are sorted by theme, as the wizard does */
  const groups = groupsOf(lists.flat());
  if (groups.some((g) => g.heading && !g.inner)) return { ...rest, ...inColumns(oneLine(top), groups.map(grouped)) };
  const cards = groups.filter((g) => !g.inner).flatMap((g) => g.cards), row = cards.filter(isChips);
  const classOf = (id: string): string | undefined => hass.states[id]?.attributes.device_class;
  const sorted = byTheme([{ heading: null, cards: keptLast(together(cards.filter((c) => !row.includes(c)))) }], classOf);
  /* "Lights" above a list, and "Lights" above the other lamps: one group */
  const titled = groups.filter((g) => g.inner), own: Block[] = [];
  const same = (b: Block) => titled.find((g) => plain(String(g.heading!.heading)) === plain(String(b.cards[0].heading)));
  sorted.forEach((b) => { const g = same(b); if (g) g.cards.push(...b.cards.slice(1)); else own.push(b); });
  /* The lists join the other groups where their theme is, without passing each other: the columns come out more even */
  const placed = own.map((block) => ({ block, rank: themeRank(block.cards[block.cards.length - 1], classOf) }));
  let after = 0;
  titled.forEach((g) => {
    const rank = themeRank(g.cards[0], classOf), found = placed.findIndex((p, n) => n >= after && p.rank > rank);
    after = (found < 0 ? placed.length : found) + 1;
    placed.splice(after - 1, 0, { block: grouped(g), rank });
  });
  return { ...rest, ...inColumns(oneLine([...top, ...row]), placed.map((p) => p.block), true) };
};

/* ---------- The dashboard ---------- */
/** Links from one page to another lead to the new dashboard's pages, wherever they are written */
const moved = <T>(x: T, from: string, to: string): T => {
  if (typeof x === 'string') return (x === from || x.startsWith(`${from}/`) || x.startsWith(`${from}?`) ? to + x.slice(from.length) : x) as T;
  if (Array.isArray(x)) return x.map((y) => moved(y, from, to)) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, moved(y, from, to)])) as T;
  return x;
};
export interface Choice { /** The dashboard's address now (Home Assistant's first one: "lovelace") */ from: string; /** Its address once converted */ to: string; title: string }
export const convertCopy = (config: Dashboard, hass: Hass, choice: Choice): { config: Dashboard; report: Report } => {
  const report = emptyReport();
  const views = config.views || [];
  const house: House = { title: choice.title, home: `/${choice.to}/${views[0]?.path || 0}` };
  return { config: { ...config, views: moved(views.map((v, i) => convertView(v, i, hass, house, report)), `/${choice.from}`, `/${choice.to}`) }, report };
};
/** Something to convert here? A dashboard that builds itself has no cards of its own */
export const conversionReport = (config: Dashboard | null, hass: Hass): Report | null => {
  if (!config || config.strategy) return null;
  const { report } = convertCopy(config, hass, { from: 'lovelace', to: 'lovelace', title: '' });
  /* A Glasshaus dashboard with a few cards of Home Assistant: it was made that way */
  const ours = (JSON.stringify(config.views || []).match(/"custom:glasshaus-/g) || []).length;
  return report.converted && (hasMushroom(config.views) || report.converted > ours) ? report : null;
};
