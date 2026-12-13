// Info for glasshaus-setup-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 110, group: 'Mise en place',
  tag: 'glasshaus-setup-card', className: 'GlassSetupCard',
  name: 'Assistant de démarrage',
  summary: 'Détecte tes pièces et appareils, puis crée un tableau de bord complet en quelques clics',
  description: 'Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)',
  example: `type: custom:glasshaus-setup-card
title: Maison       # nom proposé pour le tableau de bord
url_path: maison    # adresse proposée
theme: Glasshaus Midnight`,
  notes: 'Ajoutez-la sur n’importe quel tableau de bord : trois étapes (pièces, style, récapitulatif), sans écrire de YAML. Chaque page créée est une vue en sections : en mode modification, on glisse les cards pour les déplacer et on les touche pour les modifier. Un tableau de bord fait avec l’ancienne Mise en page se convertit depuis le premier écran (bouton **Convertir**). [Essayer l’assistant](/demo/?assistant) sur une maison fictive.',
  images: [{ file: 'setup', caption: 'Assistant de démarrage', width: 420, showcase: false,
    tagline: 'Crée tout le tableau de bord depuis vos pièces, sans YAML.', config: { type: 'custom:glasshaus-setup-card' } }],
} satisfies CardInfo;
