// Fiche de la card glasshaus-weather-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 30, groupe: 'Accueil',
  tag: 'glasshaus-weather-card', classe: 'GlassWeatherCard',
  nom: 'Météo',
  resume: 'Météo illustrée avec prévisions horaires et journalières',
  description: "Météo illustrée (paysage qui change selon le temps et l'heure), prévisions",
  exemple: `type: custom:glasshaus-weather-card
entity: weather.maison
show_daily: true        # prévisions sur plusieurs jours (masquées sur petit écran)
days: 3
images:                 # optionnel : vos propres photos par condition
  sunny: /local/meteo/soleil.jpg
  sunny-night: /local/meteo/nuit.jpg`,
  images: [{
    fichier: 'weather', legende: 'Météo', largeur: 420, accroche: 'Un paysage qui change avec le temps et l’heure, et les prévisions.',
    exemple: `type: custom:glasshaus-weather-card
entity: weather.maison
show_daily: true
days: 3`,
  }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ ent, txt, oui, nb }) => ({ position: 3, init: { entity: 'weather.maison' }, champs: [
    ent('entity', 'Entité météo', ['weather']), txt('name', 'Nom'),
    nb('hours', 'Nombre d’heures', 2, 12), nb('days', 'Nombre de jours', 1, 7),
    oui('show_hourly', 'Prévisions horaires', true), oui('show_curve', 'Courbe de température', true),
    oui('show_daily', 'Prévisions sur plusieurs jours'), oui('compact', 'Version compacte')] }),
} satisfies Fiche;
