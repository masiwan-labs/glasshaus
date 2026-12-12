  /* ------------------------------------------------------------------ */
  /* Enregistrement                                                      */
  /* ------------------------------------------------------------------ */
  const CARDS = [
    ['glass-header-card', GlassHeaderCard, 'Glass · En-tête', "Salutation, titre et badges d'alerte"],
    ['glass-chips-card', GlassChipsCard, 'Glass · Pastilles', "Résumés rapides : lumières allumées, présence, climat…"],
    ['glass-weather-card', GlassWeatherCard, 'Glass · Météo', 'Météo illustrée avec prévisions horaires et journalières'],
    ['glass-media-card', GlassMediaCard, 'Glass · Média', 'Lecteur multimédia avec pochette et volume'],
    ['glass-tile-card', GlassTileCard, 'Glass · Tuile', 'Lumière, serrure, thermostat, volet, prise ou capteur'],
    ['glass-room-card', GlassRoomCard, 'Glass · Pièce', 'Pièce avec température, humidité et boutons rapides'],
    ['glass-scenes-card', GlassScenesCard, 'Glass · Scènes', 'Raccourcis de scènes et scripts'],
    ['glass-graph-card', GlassGraphCard, 'Glass · Graphique', 'Valeur et historique en barres (énergie, température…)'],
    ['glass-nav-card', GlassNavCard, 'Glass · Navigation', 'Barre de navigation flottante entre les vues'],
    ['glass-alerts-card', GlassAlertsCard, 'Glass · Alertes', "Bandeau d'alertes : fuites, fumée, portes ouvertes, batteries faibles…"],
    ['glass-transport-card', GlassTransportCard, 'Glass · Transports', 'Prochains départs : métro, RER, train, tram et bus (Île-de-France Mobilités)'],
  ];
  window.customCards = window.customCards || [];
  CARDS.forEach(([tag, cls, name, description]) => {
    /* Une card peut porter son propre éditeur (static get editeur) : c'est ce que crée « npm run nouvelle-card » */
    if (cls.editeur && !EDITORS[tag]) {
      const { libelles, ...def } = cls.editeur;
      EDITORS[tag] = def;
      Object.entries(libelles || {}).forEach(([k, v]) => { if (!LABELS[k]) LABELS[k] = v; });
    }
    if (EDITORS[tag] && !cls.getConfigElement) {
      cls.getConfigElement = () => { const e = document.createElement('glass-card-editor'); e.cardType = tag; return e; };
    }
    if (!customElements.get(tag)) customElements.define(tag, cls);
    if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview: true });
  });
  window.GlassCards = Object.assign(window.GlassCards || {}, { VERSION, weatherArt, stateLabel, openPopup });
  window.customCards.push({ type: 'glass-layout-card', name: 'Glass · Mise en page', description: 'Grille responsive (mobile / desktop) pour composer une vue complète' });
  console.info(`%c GLASS-CARDS %c v${VERSION} `, 'background:#7cc4ff;color:#0c1322;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#1b2233;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
