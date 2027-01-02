// The pieces shared by the pages of the example dashboard (home.ts, rooms.ts): one way to write a tile, a heading, a section.
export const BASE = '/my-home';
export const card = (type: string, o = {}) => ({ type: `custom:glasshaus-${type}-card`, ...o });
export const wide = (columns: number | 'full', c: object) => ({ ...c, grid_options: { columns } });
/** A card as wide as its section */
export const full = (type: string, o = {}) => wide('full', card(type, o));
/** A low tile, half a column wide */
export const tile = (entity: string, o = {}) => wide(6, card('tile', { entity, height: 100, ...o }));
/** The same, a whole column wide */
export const line = (entity: string, o = {}) => wide(12, card('tile', { entity, height: 100, ...o }));
export const heading = (text: string, icon: string) => ({ type: 'heading', heading: text, icon });
export const section = (span: number, ...cards: object[]) => ({ type: 'grid', column_span: span, cards });
export const view = (path: string, title: string, icon: string, sections: object[]) => ({ title, path, icon, type: 'sections', max_columns: 3, sections });
/* Seen on several pages, always the same */
export const MACHINES = [{ entity: 'sensor.washing_machine', name: 'Washer' }, 'sensor.dryer', 'sensor.dishwasher'];
export const CALENDARS = ['calendar.family', 'calendar.work'];
