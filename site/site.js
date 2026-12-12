// Site vitrine Glass Cards : galerie, thème de la démo intégrée, copie du YAML, apparition au défilement.
{
  const CARDS = [
    { nom: 'En-tête', tag: 'glass-header-card', img: 'header', texte: 'Salutation selon l’heure, titre et badges d’alerte.',
      yaml: `type: custom:glass-header-card
title: Maison
badges:
  - domain: lock
    icon: mdi:lock-open-variant` },
    { nom: 'Pastilles', tag: 'glass-chips-card', img: 'chips', texte: 'Résumé en un coup d’œil : lumières allumées, présence, températures.',
      yaml: `type: custom:glass-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance` },
    { nom: 'Météo', tag: 'glass-weather-card', img: 'weather', texte: 'Un paysage qui change avec le temps et l’heure, et les prévisions.',
      yaml: `type: custom:glass-weather-card
entity: weather.maison
show_daily: true
days: 3` },
    { nom: 'Média', tag: 'glass-media-card', img: 'media', texte: 'Titre, pochette, commandes et volume du lecteur.',
      yaml: `type: custom:glass-media-card
entity: media_player.salon` },
    { nom: 'Tuile · lumière', tag: 'glass-tile-card', img: 'tile', etroit: true, texte: 'Lumière, serrure, volet, prise, capteur : on touche, on glisse.',
      yaml: `type: custom:glass-tile-card
entity: light.lampe_salon` },
    { nom: 'Tuile · thermostat', tag: 'glass-tile-card', img: 'tile-thermostat', etroit: true, texte: 'Consigne réglable avec + et −, état du chauffage.',
      yaml: `type: custom:glass-tile-card
entity: climate.salon
image: /local/appareils/thermostat.png   # optionnel` },
    { nom: 'Pièce', tag: 'glass-room-card', img: 'room', texte: 'Température, humidité et boutons rapides d’une pièce.',
      yaml: `type: custom:glass-room-card
name: Salon
icon: mdi:sofa-outline
temperature: sensor.temperature_salon
humidity: sensor.humidite_salon
navigation_path: /maison/salon
buttons:
  - light.lampe_salon
  - media_player.tv_salon
  - fan.salon` },
    { nom: 'Graphique', tag: 'glass-graph-card', img: 'graph', texte: 'Une valeur et son historique en barres : consommation, température…',
      yaml: `type: custom:glass-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24` },
    { nom: 'Alertes', tag: 'glass-alerts-card', img: 'alerts', texte: 'Fuites, fumée, ouvertures oubliées, batteries faibles, règles perso.',
      yaml: `type: custom:glass-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    message: Fenêtre ouverte, chauffage allumé` },
    { nom: 'Transports', tag: 'glass-transport-card', img: 'transport', texte: 'Prochains départs métro, RER, train, tram et bus en Île-de-France, perturbations et temps de marche.',
      yaml: `type: custom:glass-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0` },
    { nom: 'Navigation', tag: 'glass-nav-card', img: 'nav', texte: 'Barre flottante pour passer d’une vue à l’autre.',
      yaml: `type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }` },
  ];

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icone = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${window.ICONES[n] || ''}"/></svg>`;
  const bloc = (code) => `<div class="code"><button type="button" class="copier" aria-label="Copier">${icone('copy')}</button><pre><code>${esc(code)}</code></pre></div>`;

  document.getElementById('galerie').innerHTML = CARDS.map((c, i) => `
    <article class="carte verre-panneau anime">
      <div class="visuel${c.etroit ? ' etroit' : ''}"><img src="images/cards/${c.img}.png" alt="${esc(c.nom)}" loading="lazy"></div>
      <header><h3>${esc(c.nom)}</h3><code>${c.tag}</code></header>
      <p>${esc(c.texte)}</p>
      <button type="button" class="bascule" aria-expanded="false" aria-controls="yaml-${i}">YAML</button>
      <div id="yaml-${i}" hidden>${bloc(c.yaml)}</div>
    </article>`).join('');

  // Icônes déclarées dans le HTML
  document.querySelectorAll('i[data-i]').forEach((el) => { el.outerHTML = el.className ? `<span class="${el.className}">${icone(el.dataset.i)}</span>` : icone(el.dataset.i); });

  // Afficher ou masquer le YAML, copier
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.bascule');
    if (b) {
      const ouvert = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', String(!ouvert));
      document.getElementById(b.getAttribute('aria-controls')).hidden = ouvert;
      return;
    }
    const c = e.target.closest('.copier');
    if (c) {
      try {
        await navigator.clipboard.writeText(c.parentElement.querySelector('code').textContent);
        c.innerHTML = icone('check');
        setTimeout(() => { c.innerHTML = icone('copy'); }, 1500);
      } catch { /* presse-papiers refusé : rien à faire */ }
    }
  });

  // Thème de la démo intégrée (sans la recharger) et teinte du fond
  const frame = document.getElementById('demo');
  document.querySelectorAll('.choix button').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.theme;
    document.querySelectorAll('.choix button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.body.dataset.themeDemo = t;
    frame.contentWindow?.postMessage({ glassTheme: `Glass ${t}` }, '*');
  }));

  // Démo à la taille d'un vrai téléphone : 390 px de large, mise à l'échelle du cadre
  const ecran = frame.parentElement;
  const ajuster = new ResizeObserver(() => {
    const k = ecran.clientWidth / 390;
    frame.style.setProperty('--echelle', k);
    frame.style.height = `${ecran.clientHeight / k}px`;
  });
  ajuster.observe(ecran);

  // Apparition douce au défilement
  const vus = new IntersectionObserver((entrees) => entrees.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('vu'); vus.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.anime').forEach((el) => vus.observe(el));
}
