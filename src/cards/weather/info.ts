// Info for glasshaus-weather-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 30, group: 'Home',
  tag: 'glasshaus-weather-card', className: 'GlassWeatherCard',
  name: 'Weather',
  summary: 'Illustrated weather with hourly and daily forecast',
  description: 'Illustrated weather (a landscape that changes with the weather and the time of day), forecasts',
  example: `type: custom:glasshaus-weather-card
entity: weather.home
show_daily: true        # forecast for several days (hidden on small screens)
days: 3
images:                 # optional: your own photos for each condition
  sunny: /local/weather/sunny.jpg
  sunny-night: /local/weather/night.jpg`,
  notes: `\`compact: true\` keeps the weather in two lines, or a single one on a wide card: the current weather, then the next hours.
With \`show_hourly: false\`, the next days take their place (\`show_daily: true\`), or nothing at all.`,
  images: [{
    file: 'weather', caption: 'Weather', width: 420, tagline: 'A landscape that changes with the weather and the time of day, plus the forecast.',
    example: `type: custom:glasshaus-weather-card
entity: weather.home
show_daily: true
days: 3`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes, num }) => ({ position: 3, init: { entity: 'weather.home' }, fields: [
    ent('entity', 'Weather entity', ['weather']), txt('name', 'Name'),
    num('hours', 'Number of hours', 2, 12), num('days', 'Number of days', 1, 7),
    yes('show_hourly', 'Hourly forecast', true), yes('show_curve', 'Temperature curve', true),
    yes('show_daily', 'Forecast for several days'), yes('compact', 'Compact version')] }),
} satisfies CardInfo;
