// Info for glasshaus-weather-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 30, group: 'Home',
  tag: 'glasshaus-weather-card', className: 'GlassWeatherCard',
  name: 'Weather',
  summary: 'Illustrated weather with hourly and daily forecast',
  description: 'Illustrated weather (six backgrounds that change with the weather and the time of day), forecasts',
  example: `type: custom:glasshaus-weather-card
entity: weather.home
scene: sky              # background: sky, mountains, house, sea, forest or city
show_daily: true        # forecast for several days (hidden on small screens)
days: 3
images:                 # optional: your own photos for each condition
  sunny: /local/weather/sunny.jpg
  sunny-night: /local/weather/night.jpg`,
  notes: `Six drawn backgrounds (\`scene\`): \`sky\` (the default), \`mountains\`, \`house\` (a glass house that lights up in the evening and in the rain), \`sea\`, \`forest\` and \`city\`.
Each one follows the weather, from fog to snow, and the sun: dawn, day, dusk and night. Your own photos (\`images\`) come first.

\`compact: true\` keeps the weather in two lines, or a single one on a wide card: the current weather, then the next hours.
With \`show_hourly: false\`, the next days take their place (\`show_daily: true\`), or nothing at all.`,
  images: [{
    file: 'weather', caption: 'Weather', width: 420, tagline: 'Six backgrounds that change with the weather and the time of day, plus the forecast.',
    example: `type: custom:glasshaus-weather-card
entity: weather.home
scene: house
show_daily: true
days: 3`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes, num }) => ({ position: 3, init: { entity: 'weather.home', scene: 'house' }, fields: [
    ent('entity', 'Weather entity', ['weather']), txt('name', 'Name'),
    { n: 'scene', label: 'Background', k: 'select', opts: [['sky', 'Sky'], ['mountains', 'Mountains'], ['house', 'Glass house'], ['sea', 'Seaside'], ['forest', 'Forest'], ['city', 'City']] },
    num('hours', 'Number of hours', 2, 12), num('days', 'Number of days', 1, 7),
    yes('show_hourly', 'Hourly forecast', true), yes('show_curve', 'Temperature curve', true),
    yes('show_daily', 'Forecast for several days'), yes('compact', 'Compact version')] }),
} satisfies CardInfo;
