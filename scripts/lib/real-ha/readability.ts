// Readability: measures the contrast between each visible text and what is really behind it.
// Two screenshots are taken: as is, then with all the text made invisible.
// The second gives the real background (gradients, transparency, blur included) under each text.
// Contrast (WCAG formula, from 1 to 21): below 1.5 the text is unreadable and the check fails
// (transparent menus, white-on-white fields: 1.0 to 1.3); below 3 it is reported as weak (to watch).
// Text shadow is not counted: white shadowed text on a light sky (Weather card, around 1.9) stays readable.

const UNREADABLE_THRESHOLD = 1.5, WEAK_THRESHOLD = 3;

// Run in the page: lists the visible text pieces (in every shadow DOM) with their effective colour.
function visibleTexts() {
  const res = [];
  const effectiveOpacity = (el) => {
    let o = 1;
    for (let n = el; n; n = n.parentElement || n.getRootNode()?.host) o *= Number(getComputedStyle(n).opacity || 1);
    return o;
  };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [r, g, b, a]; };
  const walkTree = (root) => {
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = it.nextNode(); t; t = it.nextNode()) {
      const text = t.textContent.trim();
      // A text placed in a component (slot) takes the colour of the place where it is displayed
      const el = t.parentElement;
      const style = t.assignedSlot || el;
      if (!text || text.length < 2 || !el || ['STYLE', 'SCRIPT', 'TEMPLATE', 'TITLE'].includes(el.tagName)) continue;
      if (el.closest('[disabled], [aria-disabled="true"], [inert]')) continue;
      if (!el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) continue;
      const s = getComputedStyle(style);
      const colour = parse(s.webkitTextFillColor && s.webkitTextFillColor !== s.color && !/rgba\(0, 0, 0, 0\)/.test(s.webkitTextFillColor) ? s.webkitTextFillColor : s.color);
      if (!colour || colour[3] === 0) continue;
      const opacityOf = effectiveOpacity(style);
      if (opacityOf < 0.15) continue; // element deliberately hidden (animation, hidden state)
      const range = document.createRange(); range.selectNodeContents(t);
      // Visible area: clip what overflows a parent that hides its content (truncated "…" text, scrolling)
      let [leftSide, topPart, rightSide, bottomPart] = [0, 0, innerWidth, innerHeight];
      for (let n: any = style, i = 0; n && i < 12; n = n.parentElement || n.getRootNode()?.host, i++) {
        const cs = getComputedStyle(n);
        if ((n === style && n.localName !== 'slot') || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
          const b = n.getBoundingClientRect();
          [leftSide, topPart, rightSide, bottomPart] = [Math.max(leftSide, b.left), Math.max(topPart, b.top), Math.min(rightSide, b.right), Math.min(bottomPart, b.bottom)];
        }
      }
      // The centre of each piece must really show that text (not an element on top of it: bar, dialog…)
      const visible = (x, y) => {
        let d = document.elementFromPoint(x, y);
        while (d?.shadowRoot) { const e = d.shadowRoot.elementFromPoint(x, y); if (!e || e === d) break; d = e; }
        return !d || d === el || el.contains(d) || d.contains(el) || d === t.assignedSlot || t.assignedSlot?.contains(d);
      };
      const rects = [...range.getClientRects()]
        .map((r) => { const x = Math.max(r.left, leftSide), y = Math.max(r.top, topPart); return [x, y, Math.min(r.right, rightSide) - x, Math.min(r.bottom, bottomPart) - y]; })
        .filter(([x, y, w, h]) => w > 2 && h > 4 && visible(x + w / 2, y + h / 2));
      if (!rects.length) continue;
      const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
      res.push({ text: text.slice(0, 40), colour, opacityOf, large: size >= 24 || (size >= 18.5 && bold),
        rects, path: `${el.getRootNode().host?.localName || 'document'} › ${el.localName}${el.className && typeof el.className === 'string' ? `.${el.className.split(' ')[0]}` : ''}` });
    }
    root.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) walkTree(e.shadowRoot); });
  };
  walkTree(document);
  return res;
}

// Run in the page: makes all text invisible (or restores it), shadow DOM included.
function maskText(mask) {
  const css = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}';
  const sheet = (window.__maskSheet ||= new CSSStyleSheet());
  sheet.replaceSync(mask ? css : '');
  const apply = (root) => {
    if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    root.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) apply(e.shadowRoot); });
  };
  apply(document);
}

// Run in the page: for each text, the lowest contrast between its colour and the background pixels.
async function measure({ texts, background, scale }) {
  const img = new Image(); img.src = background; await img.decode();
  const c = new OffscreenCanvas(img.width, img.height); const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
  const lightEnt = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const [x, y] = [lightEnt(a), lightEnt(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  return texts.map((t) => {
    const pixels = [];
    for (const [x, y, w, h] of t.rects) {
      const d = ctx.getImageData(Math.max(0, Math.round(x * scale)), Math.max(0, Math.round(y * scale)), Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))).data;
      for (let i = 0; i < d.length; i += 4 * 7) pixels.push([d[i], d[i + 1], d[i + 2]]);
    }
    if (!pixels.length) return null;
    // Colour really displayed: text colour blended with the background according to its transparency and its parents'
    const alpha = t.colour[3] * t.opacityOf;
    const valuesList = pixels.map((p) => contrast(p, t.colour.slice(0, 3).map((v, i) => v * alpha + p[i] * (1 - alpha)))).sort((a, b) => a - b);
    const worst = valuesList[Math.floor(valuesList.length * 0.1)]; // ignore the 10% most extreme pixels (edges, icons)
    return { ...t, contrast: Math.round(worst * 100) / 100 };
  }).filter(Boolean);
}

// Measures the readability of the current screen. Returns { unreadable, weak, total }.
export async function checkReadability(page) {
  const texts = await page.evaluate(visibleTexts);
  if (!texts.length) return { unreadable: [], weak: [], total: 0 };
  await page.evaluate(maskText, true);
  await page.waitForTimeout(150);
  const background = `data:image/png;base64,${(await page.screenshot({ type: 'png' })).toString('base64')}`;
  await page.evaluate(maskText, false);
  const scale = await page.evaluate(() => devicePixelRatio);
  const measures = await page.evaluate(measure, { texts, background, scale });
  const unreadable = measures.filter((m) => m.contrast < UNREADABLE_THRESHOLD);
  const weak = measures.filter((m) => !unreadable.includes(m) && m.contrast < WEAK_THRESHOLD);
  return { unreadable, weak, total: measures.length };
}

// Circles unreadable texts in red on the current screen (for the screenshot), then returns a function that removes the circles.
export async function outline(page, unreadable) {
  await page.evaluate((zones) => {
    const layer = document.createElement('div');
    layer.id = '__zones-illisibles';
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
    for (const [x, y, w, h] of zones) {
      const z = document.createElement('div');
      z.style.cssText = `position:absolute;left:${x - 3}px;top:${y - 3}px;width:${w + 6}px;height:${h + 6}px;border:2px solid #ff2d55;border-radius:6px`;
      layer.append(z);
    }
    document.body.append(layer);
  }, unreadable.flatMap((m) => m.rects));
  return () => page.evaluate(() => document.getElementById('__zones-illisibles')?.remove());
}
