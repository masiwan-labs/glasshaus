// Made-up houses for the tests of the air and of the phone alerts (test-air.ts, test-phone.ts).
import type { Hass, HassEntity } from '../../src/types.ts';

export type Entity = [id: string, state: string | number, attributes?: Record<string, unknown>, entry?: Record<string, unknown>];
export const sensor = (id: string, state: string | number, device_class: string, unit: string, area: string | null = 'bedroom', device = id): Entity =>
  [`sensor.${id}`, state, { device_class, unit_of_measurement: unit }, { area_id: area, device_id: device }];
export const co2 = (v: number | string, area: string | null = 'bedroom') => sensor(`${area}_co2`, v, 'carbon_dioxide', 'ppm', area);
export const pm = (v: number, area: string | null = 'bedroom') => sensor(`${area}_pm25`, v, 'pm25', 'µg/m³', area, `${area}_purifier`);
export const humidity = (v: number, area = 'bedroom') => sensor(`${area}_humidity`, v, 'humidity', '%', area);
export const window = (state: 'on' | 'off'): Entity => ['binary_sensor.bedroom_window', state, { device_class: 'window' }, { area_id: 'bedroom' }];
export const purifier = (state: string): Entity => ['fan.bedroom_purifier', state, {}, { area_id: 'bedroom', device_id: 'bedroom_purifier' }];
export const weather = (temperature: number, h: number): Entity => ['weather.home', 'cloudy', { temperature, humidity: h, temperature_unit: '°C' }];
export const now = new Date().toISOString();
export const house = (...list: Entity[]) => ({
  states: Object.fromEntries(list.map(([id, state, attributes = {}]) => [id, { entity_id: id, state: String(state), attributes, last_changed: now, last_updated: now } as HassEntity])),
  entities: Object.fromEntries(list.map(([id, , , entry = {}]) => [id, { entity_id: id, ...entry }])),
  areas: Object.fromEntries([['bedroom', 'Bedroom'], ['kitchen', 'Kitchen'], ['garden', 'Garden']].map(([area_id, name]) => [area_id, { area_id, name }])), devices: {},
}) as unknown as Hass;
export const cold = weather(5, 80);
