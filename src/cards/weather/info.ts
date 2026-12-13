// Info for glasshaus-weather-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 30, group: 'Accueil',
  tag: 'glasshaus-weather-card', className: 'GlassWeatherCard',
  name: 'Météo',
  summary: 'Météo illustrée avec prévisions horaires et journalières',
  description: "Météo illustrée (paysage qui change selon le temps et l'heure), prévisions",
  example: `type: custom:glasshaus-weather-card
entity: weather.maison
show_daily: true        # prévisions sur plusieurs jours (masquées sur petit écran)
days: 3
images:                 # optionnel : vos propres photos par condition
  sunny: /local/meteo/soleil.jpg
  sunny-night: /local/meteo/nuit.jpg`,
  images: [{
    file: 'weather', caption: 'Météo', width: 420, tagline: 'Un paysage qui change avec le temps et l’heure, et les prévisions.',
    example: `type: custom:glasshaus-weather-card
entity: weather.maison
show_daily: true
days: 3`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes, num }) => ({ position: 3, init: { entity: 'weather.maison' }, fields: [
    ent('entity', 'Entité météo', ['weather']), txt('name', 'Nom'),
    num('hours', 'Nombre d’heures', 2, 12), num('days', 'Nombre de jours', 1, 7),
    yes('show_hourly', 'Prévisions horaires', true), yes('show_curve', 'Courbe de température', true),
    yes('show_daily', 'Prévisions sur plusieurs jours'), yes('compact', 'Version compacte')] }),
} satisfies CardInfo;
