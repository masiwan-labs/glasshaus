// Lisibilité : mesure le contraste entre chaque texte visible et ce qu'il y a vraiment derrière.
// On prend deux captures de l'écran : telle quelle, puis avec tout le texte rendu invisible.
// La seconde donne le fond réel (dégradés, transparence, flou compris) sous chaque texte.
// Contraste (formule WCAG, de 1 à 21) : sous 1,5, le texte est illisible et la vérification échoue
// (menus transparents, champs blancs sur blanc : 1,0 à 1,3) ; sous 3, il est signalé comme faible (à surveiller).
// L'ombre portée du texte n'est pas comptée : un texte blanc ombré sur un ciel clair (carte Météo, vers 1,9) reste lisible.

const SEUIL_ILLISIBLE = 1.5, SEUIL_FAIBLE = 3;

// Exécuté dans la page : liste les morceaux de texte visibles (dans tous les shadow DOM) avec leur couleur effective.
function textesVisibles() {
  const res = [];
  const opaciteEffective = (el) => {
    let o = 1;
    for (let n = el; n; n = n.parentElement || n.getRootNode()?.host) o *= Number(getComputedStyle(n).opacity || 1);
    return o;
  };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [r, g, b, a]; };
  const fouiller = (racine) => {
    const it = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    for (let t = it.nextNode(); t; t = it.nextNode()) {
      const texte = t.textContent.trim();
      // Un texte placé dans un composant (slot) prend la couleur de l'emplacement où il s'affiche
      const el = t.parentElement;
      const style = t.assignedSlot || el;
      if (!texte || texte.length < 2 || !el || ['STYLE', 'SCRIPT', 'TEMPLATE', 'TITLE'].includes(el.tagName)) continue;
      if (el.closest('[disabled], [aria-disabled="true"], [inert]')) continue;
      if (!el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) continue;
      const s = getComputedStyle(style);
      const couleur = parse(s.webkitTextFillColor && s.webkitTextFillColor !== s.color && !/rgba\(0, 0, 0, 0\)/.test(s.webkitTextFillColor) ? s.webkitTextFillColor : s.color);
      if (!couleur || couleur[3] === 0) continue;
      const opacite = opaciteEffective(style);
      if (opacite < 0.15) continue; // élément volontairement effacé (animation, état caché)
      const range = document.createRange(); range.selectNodeContents(t);
      // Zone visible : on coupe ce qui dépasse d'un parent qui masque son contenu (texte tronqué « … », défilement)
      let [gauche, haut, droite, bas] = [0, 0, innerWidth, innerHeight];
      for (let n: any = style, i = 0; n && i < 12; n = n.parentElement || n.getRootNode()?.host, i++) {
        const cs = getComputedStyle(n);
        if ((n === style && n.localName !== 'slot') || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
          const b = n.getBoundingClientRect();
          [gauche, haut, droite, bas] = [Math.max(gauche, b.left), Math.max(haut, b.top), Math.min(droite, b.right), Math.min(bas, b.bottom)];
        }
      }
      // Le centre de chaque morceau doit bien montrer ce texte (pas un élément posé dessus : barre, fenêtre…)
      const visible = (x, y) => {
        let d = document.elementFromPoint(x, y);
        while (d?.shadowRoot) { const e = d.shadowRoot.elementFromPoint(x, y); if (!e || e === d) break; d = e; }
        return !d || d === el || el.contains(d) || d.contains(el) || d === t.assignedSlot || t.assignedSlot?.contains(d);
      };
      const rects = [...range.getClientRects()]
        .map((r) => { const x = Math.max(r.left, gauche), y = Math.max(r.top, haut); return [x, y, Math.min(r.right, droite) - x, Math.min(r.bottom, bas) - y]; })
        .filter(([x, y, w, h]) => w > 2 && h > 4 && visible(x + w / 2, y + h / 2));
      if (!rects.length) continue;
      const taille = parseFloat(s.fontSize), gras = Number(s.fontWeight) >= 700;
      res.push({ texte: texte.slice(0, 40), couleur, opacite, grand: taille >= 24 || (taille >= 18.5 && gras),
        rects, chemin: `${el.getRootNode().host?.localName || 'document'} › ${el.localName}${el.className && typeof el.className === 'string' ? `.${el.className.split(' ')[0]}` : ''}` });
    }
    racine.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) fouiller(e.shadowRoot); });
  };
  fouiller(document);
  return res;
}

// Exécuté dans la page : rend tout le texte invisible (ou le rétablit), shadow DOM compris.
function masquerTexte(masquer) {
  const css = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}';
  const feuille = (window.__feuilleMasque ||= new CSSStyleSheet());
  feuille.replaceSync(masquer ? css : '');
  const appliquer = (racine) => {
    if (!racine.adoptedStyleSheets.includes(feuille)) racine.adoptedStyleSheets = [...racine.adoptedStyleSheets, feuille];
    racine.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) appliquer(e.shadowRoot); });
  };
  appliquer(document);
}

// Exécuté dans la page : pour chaque texte, contraste le plus faible entre sa couleur et les pixels du fond.
async function mesurer({ textes, fond, echelle }) {
  const img = new Image(); img.src = fond; await img.decode();
  const c = new OffscreenCanvas(img.width, img.height); const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  return textes.map((t) => {
    const pixels = [];
    for (const [x, y, w, h] of t.rects) {
      const d = ctx.getImageData(Math.max(0, Math.round(x * echelle)), Math.max(0, Math.round(y * echelle)), Math.max(1, Math.round(w * echelle)), Math.max(1, Math.round(h * echelle))).data;
      for (let i = 0; i < d.length; i += 4 * 7) pixels.push([d[i], d[i + 1], d[i + 2]]);
    }
    if (!pixels.length) return null;
    // Couleur réellement affichée : couleur du texte mélangée au fond selon sa transparence et celle de ses parents
    const alpha = t.couleur[3] * t.opacite;
    const valeurs = pixels.map((p) => contraste(p, t.couleur.slice(0, 3).map((v, i) => v * alpha + p[i] * (1 - alpha)))).sort((a, b) => a - b);
    const pire = valeurs[Math.floor(valeurs.length * 0.1)]; // on ignore les 10 % de pixels extrêmes (bords, icônes)
    return { ...t, contraste: Math.round(pire * 100) / 100 };
  }).filter(Boolean);
}

// Mesure la lisibilité de l'écran actuel. Renvoie { illisibles, faibles, total }.
export async function verifierLisibilite(page) {
  const textes = await page.evaluate(textesVisibles);
  if (!textes.length) return { illisibles: [], faibles: [], total: 0 };
  await page.evaluate(masquerTexte, true);
  await page.waitForTimeout(150);
  const fond = `data:image/png;base64,${(await page.screenshot({ type: 'png' })).toString('base64')}`;
  await page.evaluate(masquerTexte, false);
  const echelle = await page.evaluate(() => devicePixelRatio);
  const mesures = await page.evaluate(mesurer, { textes, fond, echelle });
  const illisibles = mesures.filter((m) => m.contraste < SEUIL_ILLISIBLE);
  const faibles = mesures.filter((m) => !illisibles.includes(m) && m.contraste < SEUIL_FAIBLE);
  return { illisibles, faibles, total: mesures.length };
}

// Entoure en rouge les textes illisibles sur l'écran actuel (pour la capture), puis renvoie une fonction pour les retirer.
export async function entourer(page, illisibles) {
  await page.evaluate((zones) => {
    const calque = document.createElement('div');
    calque.id = '__zones-illisibles';
    calque.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
    for (const [x, y, w, h] of zones) {
      const z = document.createElement('div');
      z.style.cssText = `position:absolute;left:${x - 3}px;top:${y - 3}px;width:${w + 6}px;height:${h + 6}px;border:2px solid #ff2d55;border-radius:6px`;
      calque.append(z);
    }
    document.body.append(calque);
  }, illisibles.flatMap((m) => m.rects));
  return () => page.evaluate(() => document.getElementById('__zones-illisibles')?.remove());
}
