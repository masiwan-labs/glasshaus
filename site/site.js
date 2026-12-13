// Site vitrine Glasshaus : galerie, thème de la démo intégrée, copie du YAML, apparition au défilement.
{
  // Galerie et liste des cards : générées depuis les fiches des cards par scripts/build-site.ts (catalogue.js)
  const CARDS = window.GLASS_CATALOGUE.galerie;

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
      <a class="doc-lien" href="${c.page}">Toutes les options →</a>
    </article>`).join('');
  document.getElementById('liste-cards').innerHTML = window.GLASS_CATALOGUE.cartes.map((c) => `
    <li><a href="${c.page}"><strong>Glasshaus · ${esc(c.nom)}</strong><span>${esc(c.texte)}</span></a></li>`).join('');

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
    document.querySelectorAll('iframe').forEach((f) => f.contentWindow?.postMessage({ glassTheme: `Glasshaus ${t}` }, '*'));
  }));

  // Démo à la taille d'un vrai téléphone : 390 px de large, mise à l'échelle du cadre
  const ecran = frame.parentElement;
  const ajuster = new ResizeObserver(() => {
    const k = ecran.clientWidth / 390;
    frame.style.setProperty('--echelle', k);
    frame.style.height = `${ecran.clientHeight / k}px`;
  });
  ajuster.observe(ecran);

  /* ---------------- Configurateur ---------------- */
  // Réglages proposés pour chaque card : site/configurateur.js (vérifiés contre l'éditeur visuel par npm test)
  const CONF = window.GLASS_CONFIGURATEUR;

  let entites = [];
  let actif = CONF[0];
  const valeurs = {};
  CONF.forEach((c) => { valeurs[c.type] = structuredClone(c.init); });
  const apercu = document.getElementById('apercu');
  const form = document.getElementById('champs');
  const sortie = document.querySelector('#yaml-config code');

  // YAML simple : valeurs, listes et listes d'objets à une clé
  const scal = (v) => {
    if (typeof v !== 'string') return String(v);
    return /^$|^[\d.+-]|^(on|off|yes|no|true|false|null)$|[:#{}[\],&*!|>'"%@`]/i.test(v) && !/^[a-z_]+\.[a-z0-9_]+$/.test(v) && !/^(mdi|custom):[a-z0-9-]+$/.test(v) && !/^\/[\w/-]*$/.test(v)
      ? JSON.stringify(v) : v;
  };
  const enYaml = (cfg) => Object.entries(cfg).map(([k, v]) => {
    if (!Array.isArray(v)) return `${k}: ${scal(v)}`;
    return `${k}:\n` + v.map((x) => {
      if (typeof x !== 'object') return `  - ${scal(x)}`;
      return Object.entries(x).map(([a, b], i) => `${i ? '    ' : '  - '}${a}: ${Array.isArray(b) ? `[${b.map(scal).join(', ')}]` : scal(b)}`).join('\n');
    }).join('\n');
  }).join('\n');

  const config = () => {
    const v = valeurs[actif.type];
    const brut = actif.vers ? actif.vers(v) : v;
    const cfg = { type: `custom:${actif.type}` };
    actif.champs.forEach((f) => { if (f.k === 'bool' && !actif.vers) { if (v[f.n] !== undefined && v[f.n] !== f.def) cfg[f.n] = v[f.n]; } });
    Object.entries(brut).forEach(([k, x]) => {
      const f = actif.champs.find((c) => c.n === k);
      if (f && f.k === 'bool' && !actif.vers) return;
      if (k === 'scroll' && !x) return;
      if (x === '' || x === undefined || x === null || (Array.isArray(x) && !x.length)) return;
      cfg[k] = x;
    });
    return cfg;
  };

  const mettreAJour = () => {
    const cfg = config();
    sortie.textContent = enYaml(cfg);
    apercu.contentWindow?.postMessage({ glassCard: cfg }, '*');
  };

  const options = (f) => entites.filter(([id, , dc]) => f.dom.includes(id.split('.')[0]) && (!f.dc || dc === f.dc) && (!f.filtre || f.filtre.test(id)));
  const champHtml = (f) => {
    const v = valeurs[actif.type][f.n];
    const cls = `champ${f.plein ? ' plein' : ''}`;
    const id = `f-${f.n}`;
    if (f.k === 'bool') return `<label class="${cls} interrupteur"><input type="checkbox" id="${id}" data-n="${f.n}" ${(v ?? f.def) ? 'checked' : ''}>${esc(f.label)}</label>`;
    if (f.k === 'text') return `<label class="${cls}">${esc(f.label)}<input type="text" id="${id}" data-n="${f.n}" value="${esc(v ?? '')}" placeholder="${esc(f.ph || '')}"></label>`;
    if (f.k === 'num') return `<label class="${cls}">${esc(f.label)}<input type="number" inputmode="numeric" id="${id}" data-n="${f.n}" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${v ?? ''}" placeholder="par défaut"></label>`;
    if (f.k === 'select') return `<label class="${cls}">${esc(f.label)}<select id="${id}" data-n="${f.n}">${f.opts.map(([o, l]) => `<option value="${o}" ${o === (v || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    if (f.k === 'entity') return `<label class="${cls}">${esc(f.label)}<select id="${id}" data-n="${f.n}"><option value="">—</option>${options(f).map(([e, nom]) => `<option value="${esc(e)}" ${e === v ? 'selected' : ''}>${esc(e)} · ${esc(nom)}</option>`).join('')}</select></label>`;
    const liste = f.k === 'checks' ? f.opts : options(f).map(([e, nom]) => [e, nom, e]);
    return `<div class="${cls}" role="group" aria-label="${esc(f.label)}">${esc(f.label)}<div class="liste">${liste.map(([val, nom, petit]) =>
      `<label><input type="checkbox" data-m="${f.n}" value="${esc(val)}" ${(v || []).includes(val) ? 'checked' : ''}>${esc(nom)}${petit ? `<small>${esc(petit)}</small>` : ''}</label>`).join('')}</div></div>`;
  };

  const dessiner = () => {
    document.getElementById('types').innerHTML = CONF.map((c) => `<button type="button" data-type="${c.type}" aria-pressed="${c === actif}">${esc(c.nom)}</button>`).join('');
    form.innerHTML = actif.champs.map(champHtml).join('');
    mettreAJour();
  };

  document.getElementById('types').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-type]');
    if (!b) return;
    actif = CONF.find((c) => c.type === b.dataset.type);
    dessiner();
  });
  form.addEventListener('input', (e) => {
    const t = e.target;
    const v = valeurs[actif.type];
    if (t.dataset.m) {
      v[t.dataset.m] = [...form.querySelectorAll(`input[data-m="${t.dataset.m}"]:checked`)].map((x) => x.value);
    } else if (t.dataset.n) {
      v[t.dataset.n] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? undefined : Number(t.value)) : t.value.trim();
    }
    mettreAJour();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  document.getElementById('reinit').addEventListener('click', () => { valeurs[actif.type] = structuredClone(actif.init); dessiner(); });

  // La démo de l'aperçu envoie ses fausses entités quand elle est prête
  window.addEventListener('message', (e) => {
    if (e.source !== apercu.contentWindow || !e.data?.glassEntities) return;
    entites = e.data.glassEntities.sort((a, b) => a[1].localeCompare(b[1], 'fr'));
    apercu.contentWindow.postMessage({ glassTheme: `Glasshaus ${document.body.dataset.themeDemo}` }, '*');
    dessiner();
  });
  dessiner();

  // Aperçu : la démo garde la largeur d'un téléphone (430 px au plus), réduite si la place manque
  const cadre = apercu.parentElement;
  const ajusterApercu = new ResizeObserver(() => {
    const k = Math.min(1, cadre.clientWidth / 390);
    apercu.style.transform = k < 1 ? `scale(${k})` : '';
    apercu.style.width = k < 1 ? '390px' : '100%';
    apercu.style.height = `${cadre.clientHeight / k}px`;
  });
  ajusterApercu.observe(cadre);

  // Apparition douce au défilement
  const vus = new IntersectionObserver((entrees) => entrees.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('vu'); vus.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.anime').forEach((el) => vus.observe(el));
}
