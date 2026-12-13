// Info for glasshaus-room-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 60, group: 'Appareils',
  tag: 'glasshaus-room-card', className: 'GlassRoomCard',
  name: 'Pièce',
  summary: 'Pièce avec température, humidité et boutons rapides',
  description: 'Pièce : température, humidité et boutons rapides',
  example: `type: custom:glasshaus-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
active_entity: binary_sensor.mouvement_salon   # teinte la carte quand c'est actif
navigation_path: /maison/salon
buttons:
  - entity: light.lampe_salon
    icon: mdi:floor-lamp-outline
  - media_player.tv_salon
  - fan.salon`,
  notes: 'Dans l’éditeur visuel, choisir la pièce Home Assistant (`area`) remplit le nom, l’icône, les capteurs de température et d’humidité, la présence et les boutons.',
  images: [{
    file: 'room', caption: 'Pièce', width: 420, gesture: { type: 'tap', x: 0.087, y: 0.72 }, tagline: 'Température, humidité et boutons rapides d’une pièce.',
    example: `type: custom:glasshaus-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
navigation_path: /maison/salon
buttons:
  - light.lampe_salon
  - media_player.tv_salon
  - fan.salon`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, multi }) => ({ position: 2, init: { name: 'Salon', icon: 'mdi:sofa-outline', temperature: 'sensor.temperature_salon', humidity: 'sensor.humidite_salon',
    active_entity: 'binary_sensor.mouvement_salon', buttons: ['light.lampe_salon', 'media_player.tv_salon', 'fan.salon'] }, fields: [
    txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:sofa-outline' }),
    ent('temperature', 'Capteur de température', ['sensor'], { dc: 'temperature' }), ent('humidity', "Capteur d'humidité", ['sensor'], { dc: 'humidity' }),
    ent('active_entity', 'Entité qui teinte la carte', ['binary_sensor']), txt('navigation_path', 'Vue de la pièce', { ph: '/maison/salon' }),
    multi('buttons', 'Boutons rapides', ['light', 'fan', 'media_player', 'cover', 'switch', 'lock'])] }),
} satisfies CardInfo;
