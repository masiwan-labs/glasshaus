// What the names of devices say (src/core/device-names.ts): shorter on the page of their room, and the icon of a lamp. Pure functions, no browser.
import { lampIcon, shortNames, withoutRoom } from '../src/core/device-names.ts';

const errors: string[] = [];
const is = (what: string, got: unknown, want: unknown) => { if (got !== want) errors.push(`${what}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}`); };

for (const [name, room, want] of [
  ['Living room motion', 'Living room', 'Motion'], ['Bedroom CO₂', 'Bedroom', 'CO₂'], ['Lamp in the kitchen', 'Kitchen', 'Lamp'],
  ['Thermostat salon', 'Salon', 'Thermostat'], ['Lampe du salon', 'Salon', 'Lampe'], ['Fenêtre de la chambre', 'Chambre', 'Fenêtre'],
  ["Lumière de l'entrée", 'Entrée', 'Lumière'], ['Volet Entree', 'Entrée', 'Volet'], ['Prise du bureau gauche', 'Bureau', 'Prise gauche'],
  ['Lampe im Wohnzimmer', 'Wohnzimmer', 'Lampe'], ['Lámpara del salón', 'Salón', 'Lámpara'], ['Temperatur (Bad)', 'Bad', 'Temperatur'],
  // Nothing meaningful left, or the room is only a part of a word: the name stays
  ['Salon', 'Salon', 'Salon'], ['Bedroom 2', 'Bedroom', 'Bedroom 2'], ['Wohnzimmerlampe', 'Wohnzimmer', 'Wohnzimmerlampe'], ['Badge reader', 'Bad', 'Badge reader'], ['Lamp', '', 'Lamp'],
]) is(`"${name}" in "${room}"`, withoutRoom(name, room), want);

const twins = shortNames(new Map([['a', 'Lampe salon'], ['b', 'Lampe'], ['c', 'Volet salon'], ['d', 'Prise']]), 'Salon');
is('two devices that would share a name', twins.has('a'), false);
is('the others are shortened', twins.get('c'), 'Volet');
is('nothing to shorten', twins.has('d'), false);

for (const [name, want] of [
  ['Floor lamp', 'mdi:floor-lamp-outline'], ['Lampadaire', 'mdi:floor-lamp-outline'], ['Stehlampe', 'mdi:floor-lamp-outline'], ['Ruban TV', 'mdi:led-strip-variant'], ['TV strip', 'mdi:led-strip-variant'],
  ['Plafonnier', 'mdi:ceiling-light-outline'], ['Lampe de chevet', 'mdi:lamp-outline'], ['Applique gauche', 'mdi:wall-sconce-flat-outline'], ['Deckenleuchte Flur', 'mdi:ceiling-light-outline'],
  ['Lampe', undefined], ['Kitchen', undefined], [undefined, undefined],
] as const) is(`icon of "${name}"`, lampIcon(name), want);

if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log('✓ Names of the devices: shortened on the page of their room, lamps recognised');
