import type { CardConfig } from '../../types.ts';
import { byTheme, inColumns, isByTheme, shortType, title, type ClassOf, type Group } from './arrange.ts';
import { HEADER_CARDS } from './generator.ts';
/* ------------------------------------------------------------------ */
/* "Rearrange": tidies up a dashboard that already exists               */
/* ------------------------------------------------------------------ */
/* Same cards, same settings: only their places, widths and headings change, as if the wizard had just laid them out.
   Pure functions: the Glasshaus panel reads and saves the dashboard (src/panel/panel.ts). */

type Section = { type?: string; title?: string; cards?: CardConfig[]; visibility?: unknown[]; [key: string]: unknown };
type View = { type?: string; sections?: Section[]; [key: string]: any };
export interface Dashboard { views?: View[]; [key: string]: any }

/* The width is decided again; a height, or a width chosen in numbers for a small card, stays */
const withoutWidth = (c: CardConfig): CardConfig => {
  const { grid_options: g, ...card } = c as CardConfig & { grid_options?: Record<string, unknown> };
  if (!g) return c;
  const { columns, ...others } = g;
  const kept = typeof columns === 'number' && columns <= 6 ? g : others;
  return Object.keys(kept).length ? { ...card, grid_options: kept } as CardConfig : card as CardConfig;
};

/* Sections with something this can't carry over (a background, a strategy…): their view is left alone */
const KNOWN = new Set(['type', 'title', 'cards', 'column_span', 'row_span', 'visibility']);
export const canRearrange = (v: View) => v.type === 'sections' && !v.strategy && !!v.sections?.length
  && v.sections.every((s) => (!s.type || s.type === 'grid') && Object.keys(s).every((k) => KNOWN.has(k)));

/* A header over its columns, as the wizard lays it out */
const inShape = (v: View) => {
  const spans = v.sections!.map((s) => Number(s.column_span) || 1), max = Number(v.max_columns) || 4;
  const columns = spans.length === max + 1 && spans[0] === max ? spans.slice(1) : spans;
  return columns.length === max && columns.every((n) => n === 1);
};
const isHeader = (c: CardConfig) => HEADER_CARDS.has(shortType(c));

const rearrangeView = (v: View, classOf: ClassOf): View => {
  if (!canRearrange(v)) return v;
  const top: CardConfig[] = [], groups: Group[] = [];
  v.sections!.forEach((s) => {
    let g: Group = { heading: null, cards: [] };
    const close = () => { if (g.heading || g.cards.length) groups.push(g); };
    ([...(s.title ? [title(s.title)] : []), ...(s.cards || [])] as CardConfig[]).forEach((c) => {
      /* What hides a section now hides each of its cards */
      const card = s.visibility?.length ? { ...c, visibility: [...s.visibility, ...((c.visibility as unknown[]) || [])] } as CardConfig : c;
      if (isHeader(c)) top.push(withoutWidth(card));
      else if (c.type === 'heading') { close(); g = { heading: card, cards: [] }; } else g.cards.push(withoutWidth(card));
    });
    close();
  });
  /* Already sorted and in its columns: moving the cards again would only shuffle them */
  if (inShape(v) && isByTheme(groups, classOf)) return v;
  const blocks = byTheme(groups, classOf);
  if (!blocks.length) return v;
  const { dense_section_placement: _, ...rest } = v;
  return { ...rest, ...inColumns(top, blocks) };
};

export const rearrange = (config: Dashboard, classOf: ClassOf): Dashboard => (config.views ? { ...config, views: config.views.map((v) => rearrangeView(v, classOf)) } : config);
/** Would "Rearrange" change something? */
export const isUntidy = (config: Dashboard, classOf: ClassOf) => !!config.views?.some((v) => rearrangeView(v, classOf) !== v);
/** A dashboard with Glasshaus cards, whose views can be rearranged (not one that builds itself) */
export const isOurs = (config: Dashboard) => !config.strategy && !!config.views?.some(canRearrange) && JSON.stringify(config.views).includes('"custom:glasshaus-');
