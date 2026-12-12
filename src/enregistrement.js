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
    ['glass-setup-card', GlassSetupCard, 'Glass · Assistant de démarrage', 'Détecte tes pièces et appareils, puis crée un tableau de bord complet en quelques clics'],
    ['glass-layout-card', GlassLayoutCard, 'Glass · Mise en page', 'Grille responsive (mobile / desktop) pour composer une vue complète', false],
  ];
  if (!GlassLayoutCard.getStubConfig) GlassLayoutCard.getStubConfig = () => ({ columns: 4, mobile_columns: 2, cards: [] });
  window.customCards = window.customCards || [];
  CARDS.forEach(([tag, cls, name, description, preview = true]) => {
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
    /* Proposée dans « Ajouter une carte » quand on part d'une entité (Home Assistant 2026.6+) */
    const getEntitySuggestion = (hass, id) => {
      const list = [].concat(suggestCard(hass, id) || []).filter((s) => s.config.type === `custom:${tag}`);
      return list.length ? list.map((s) => ({ ...s, label: name })) : null;
    };
    if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview, getEntitySuggestion });
  });
  window.GlassCards = Object.assign(window.GlassCards || {}, { VERSION, weatherArt, stateLabel, openPopup });
  console.info(`%c GLASS-CARDS %c v${VERSION} `, 'background:#7cc4ff;color:#0c1322;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#1b2233;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
