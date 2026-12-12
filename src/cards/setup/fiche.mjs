// Fiche de la card glass-setup-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.mjs)
export default {
  ordre: 110,
  // Ordre d'assemblage des fichiers du dossier (sinon : ordre alphabétique)
  modules: ['generateur.js', 'assistant.js'],
  tag: 'glass-setup-card', classe: 'GlassSetupCard',
  nom: 'Assistant de démarrage',
  resume: 'Détecte tes pièces et appareils, puis crée un tableau de bord complet en quelques clics',
  description: 'Assistant de démarrage : détecte pièces et appareils, puis crée un tableau de bord complet (accueil + une page par pièce)',
  exemple: `type: custom:glass-setup-card
title: Maison       # nom proposé pour le tableau de bord
url_path: maison    # adresse proposée
theme: Glass Midnight`,
  notes: 'Ajoutez-la sur n’importe quel tableau de bord : trois étapes (pièces, style, récapitulatif), sans écrire de YAML. Chaque page créée est une vue en sections : en mode modification, on glisse les cards pour les déplacer et on les touche pour les modifier. Un tableau de bord fait avec l’ancienne Mise en page se convertit depuis le premier écran (bouton **Convertir**). [Essayer l’assistant](/demo/?assistant) sur une maison fictive.',
  images: [],
};
