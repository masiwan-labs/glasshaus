// Fiche de la card glasshaus-media-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 40, groupe: 'Appareils',
  tag: 'glasshaus-media-card', classe: 'GlassMediaCard',
  nom: 'Média',
  resume: 'Lecteur multimédia avec pochette et volume',
  description: 'Lecteur multimédia : titre, pochette, commandes, volume',
  exemple: `type: custom:glasshaus-media-card
entity: media_player.salon`,
  images: [{ fichier: 'media', legende: 'Média', largeur: 420, geste: { type: 'appui', x: 0.208, y: 0.756 }, accroche: 'Titre, pochette, commandes et volume du lecteur.' }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ ent, txt, oui }) => ({ position: 4, init: { entity: 'media_player.salon' }, champs: [
    ent('entity', 'Lecteur', ['media_player']), txt('name', 'Nom'), oui('large_art', 'Grande pochette')] }),
} satisfies Fiche;
