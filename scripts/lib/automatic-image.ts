// docs/images/ha/automatic.webp (and -fr): the Rooms page the automatic dashboard builds for a larger made-up house.
// The page is really built by the strategy (src/strategy/), only the house is invented.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { openDemo } from './page-demo.ts';

type Device = [id: string, state: string, attributes?: Record<string, unknown>];
type Room = { id: string; name: [en: string, fr: string]; temperature?: number; humidity?: number; devices: Device[] };
const on = (id: string, brightness: number, rgb_color?: number[]): Device => [`light.${id}`, 'on', { brightness, supported_color_modes: ['hs'], ...(rgb_color ? { rgb_color } : {}) }];
const off = (id: string): Device => [`light.${id}`, 'off', { supported_color_modes: ['brightness'] }];
const shutter = (id: string, open: boolean): Device => [`cover.${id}`, open ? 'open' : 'closed', { device_class: 'shutter', current_position: open ? 100 : 0 }];
const FLOORS: { id: string; name: [string, string]; rooms: Room[] }[] = [
  { id: 'ground', name: ['Ground floor', 'Rez-de-chaussée'], rooms: [
    { id: 'living', name: ['Living room', 'Salon'], temperature: 21.4, humidity: 48, devices: [on('living_lamp', 190, [255, 176, 96]), off('living_ceiling'), shutter('living', false), ['media_player.living_tv', 'playing', { device_class: 'tv' }]] },
    { id: 'kitchen', name: ['Kitchen', 'Cuisine'], temperature: 22.1, humidity: 52, devices: [on('kitchen_island', 210, [255, 200, 130]), off('kitchen_ceiling'), ['fan.kitchen_hood', 'off']] },
    { id: 'dining', name: ['Dining room', 'Salle à manger'], temperature: 21.2, humidity: 47, devices: [on('dining', 150, [255, 184, 108]), shutter('dining', false)] },
    { id: 'entrance', name: ['Entrance', 'Entrée'], temperature: 19.6, devices: [off('entrance'), ['switch.entrance_outlet', 'off', { device_class: 'outlet' }]] },
    { id: 'office', name: ['Office', 'Bureau'], temperature: 20.8, humidity: 45, devices: [on('office', 160, [120, 165, 255]), shutter('office', true), ['switch.office_outlet', 'on', { device_class: 'outlet' }]] },
    { id: 'laundry', name: ['Laundry', 'Buanderie'], temperature: 19.1, humidity: 58, devices: [off('laundry'), ['switch.dryer', 'on', { device_class: 'outlet' }]] }] },
  { id: 'upstairs', name: ['Upstairs', 'Étage'], rooms: [
    { id: 'bedroom', name: ['Bedroom', 'Chambre'], temperature: 19.2, humidity: 51, devices: [on('bedside', 80, [255, 150, 90]), off('bedroom'), shutter('bedroom', false)] },
    { id: 'kids', name: ['Kids', 'Enfants'], temperature: 20.3, humidity: 49, devices: [on('kids', 110, [178, 128, 255]), shutter('kids', false), ['media_player.kids', 'paused']] },
    { id: 'bathroom', name: ['Bathroom', 'Salle de bain'], temperature: 23, humidity: 63, devices: [off('mirror'), ['fan.bathroom', 'on', { percentage: 50 }], off('bathroom')] },
    { id: 'guest', name: ['Guests', 'Amis'], temperature: 18.4, humidity: 50, devices: [off('guest'), shutter('guest', false)] },
    { id: 'attic', name: ['Attic', 'Grenier'], temperature: 18.9, devices: [off('attic'), ['switch.attic_outlet', 'off', { device_class: 'outlet' }]] }] },
  { id: 'outside', name: ['Outside', 'Extérieur'], rooms: [
    { id: 'terrace', name: ['Terrace', 'Terrasse'], temperature: 17.2, humidity: 58, devices: [on('terrace', 170, [255, 190, 110]), shutter('awning', true)] },
    { id: 'garden', name: ['Garden', 'Jardin'], temperature: 16.8, devices: [on('garden', 120, [110, 220, 160]), ['switch.sprinklers', 'off']] },
    { id: 'garage', name: ['Garage', 'Garage'], temperature: 15.9, devices: [off('garage'), ['cover.garage', 'closed', { device_class: 'garage' }], ['switch.car', 'on', { device_class: 'outlet' }]] },
    { id: 'pool', name: ['Pool', 'Piscine'], temperature: 24.6, devices: [on('pool', 200, [70, 180, 255]), ['switch.pool_pump', 'on']] },
    { id: 'workshop', name: ['Workshop', 'Atelier'], temperature: 17.4, humidity: 55, devices: [off('workshop'), ['switch.workshop', 'off', { device_class: 'outlet' }]] }] },
];

export async function automaticImages(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-'));
  try {
    await Promise.all((['en', 'fr'] as const).map(async (lang, l) => {
      const { page, context } = await openDemo(browser, { width: 1240, height: 775 }, { format: 'desktop', calm: true, lang });
      const states: Record<string, [string, Record<string, unknown>]> = {}; const entities: Record<string, unknown> = {};
      for (const r of FLOORS.flatMap((f) => f.rooms)) {
        const add = (id: string, state: string, attributes: Record<string, unknown> = {}) => { states[id] = [state, { friendly_name: r.name[l], ...attributes }]; entities[id] = { entity_id: id, area_id: r.id }; };
        if (r.temperature !== undefined) add(`sensor.${r.id}_t`, String(r.temperature), { device_class: 'temperature', unit_of_measurement: '°C' });
        if (r.humidity !== undefined) add(`sensor.${r.id}_h`, String(r.humidity), { device_class: 'humidity', unit_of_measurement: '%' });
        r.devices.forEach((d) => add(...d));
      }
      const areas = Object.fromEntries(FLOORS.flatMap((f) => f.rooms.map((r) => [r.id, { area_id: r.id, name: r.name[l], floor_id: f.id }])));
      const floors = Object.fromEntries(FLOORS.map((f, level) => [f.id, { floor_id: f.id, name: f.name[l], level }]));
      await page.addStyleTag({ content: 'body[data-layout] .view{max-width:none}' });
      await page.evaluate(async ([made, house, home]) => {
        const hass = { ...house, language: home[1], callWS: () => Promise.resolve({}), states: Object.fromEntries(Object.entries(made).map(([id, [state, attributes]]) => [id, { entity_id: id, state, attributes, last_changed: new Date().toISOString() }])) };
        const dash = await (customElements.get('ll-strategy-dashboard-glasshaus') as any).generate({ type: 'custom:glasshaus', title: home[0] }, hass);
        const rooms = dash.views.find((v: { path: string }) => v.path === 'rooms');
        (window as any).__glasshausDemo.show({ ...rooms, path: 'home' }, made);
        (window as any).__glasshausDemo.navigate(rooms.footer.card.items[1].path); // the bar shows where we are
      }, [states, { areas, floors, entities, devices: {} }, [l ? 'Ma maison' : 'My home', lang]] as const);
      await page.waitForTimeout(1500);
      const png = join(tmp, `${lang}.png`);
      writeFileSync(png, await page.screenshot());
      await context.close();
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=1440:-2:flags=lanczos', '-c:v', 'libwebp', '-frames:v', '1', '-quality', '86', new URL(`ha/automatic${l ? '-fr' : ''}.webp`, output).pathname]);
    }));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
