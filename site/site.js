// Glasshaus showcase site: menu, gallery, theme of the embedded demo, YAML copy, reveal on scroll.
// Also loaded by the card pages (cards/<name>/), which only use the shared part (icons, menu, glass light).
{
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${window.ICONS[n] || ''}"/></svg>`;

  /* ---------------- Shared: navigation bar and glass ---------------- */
  const nav = document.querySelector('.nav');
  // Denser bar once the page has scrolled
  const scrolled = () => nav.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', scrolled, { passive: true });
  scrolled();
  // Menu on phones: the button opens the sections, choosing one closes it
  const menuButton = nav.querySelector('.menu-btn');
  const setMenu = (open) => { nav.classList.toggle('open', open); menuButton.setAttribute('aria-expanded', String(open)); };
  menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  // Soft light that follows the mouse over a glass panel (see .glass-panel::after)
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const panel = e.target.closest?.('.glass-panel');
    if (!panel) return;
    const r = panel.getBoundingClientRect();
    panel.style.setProperty('--mx', `${e.clientX - r.left}px`);
    panel.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
  // Icons declared in the HTML
  document.querySelectorAll('i[data-i]').forEach((el) => { el.outerHTML = el.className ? `<span class="${el.className}">${icon(el.dataset.i)}</span>` : icon(el.dataset.i); });
}

/* ---------------- Home page only ---------------- */
if (document.getElementById('gallery')) {
  // Gallery and card list: generated from the cards' info by scripts/build-site.ts (catalog.js)
  // The most telling cards come first; the others wait behind "See all"
  const FIRST = ['weather', 'room', 'energy-flow', 'media', 'security', 'heating'];
  const rank = (c) => { const i = FIRST.indexOf(c.img); return i < 0 ? FIRST.length : i; };
  const CARDS = [...window.GLASSHAUS_CATALOG.gallery].sort((a, b) => rank(a) - rank(b));
  // English site at the root, French site in fr/ (same script, texts below)
  const FR = document.documentElement.lang === 'fr';
  const ROOT = FR ? '../' : '';
  const TEXT = FR
    ? { copy: 'Copier', options: 'Toutes les options →', byDefault: 'par défaut' }
    : { copy: 'Copy', options: 'All options →', byDefault: 'default' };

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${window.ICONS[n] || ''}"/></svg>`;
  const block = (code) => `<div class="code"><button type="button" class="copy" aria-label="${TEXT.copy}">${icon('copy')}</button><pre><code>${esc(code)}</code></pre></div>`;

  document.getElementById('gallery').innerHTML = CARDS.map((c, i) => `
    <article class="gallery-card glass-panel reveal${rank(c) < FIRST.length ? '' : ' extra'}">
      <div class="visual${c.narrow ? ' narrow' : ''}"><img src="${ROOT}images/cards/${c.img}.png" alt="${esc(c.name)}" loading="lazy"></div>
      <header><h3>${esc(c.name)}</h3><code>${c.tag}</code></header>
      <p>${esc(c.text)}</p>
      <div class="card-actions">
        <button type="button" class="toggle" aria-expanded="false" aria-controls="yaml-${i}">YAML</button>
        <a class="doc-link" href="${c.page}">${TEXT.options}</a>
      </div>
      <div id="yaml-${i}" hidden>${block(c.yaml)}</div>
    </article>`).join('');
  // Phones: the gallery is a carousel, the dots show where you are
  const gallery = document.getElementById('gallery');
  const dots = document.createElement('div');
  dots.className = 'dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.innerHTML = CARDS.map((c, i) => `<span class="${i ? '' : 'on '}${rank(c) < FIRST.length ? '' : 'extra'}"></span>`).join('');
  gallery.after(dots);
  gallery.addEventListener('scroll', () => {
    const step = gallery.children[0].offsetWidth + 12;
    const at = Math.round(gallery.scrollLeft / step);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at));
  }, { passive: true });
  // Every card, as a row of chips: thumbnail and name, the description on hover
  const thumbs = `${ROOT}images/thumbnails/${FR ? 'fr/' : ''}`;
  document.getElementById('card-list').innerHTML = window.GLASSHAUS_CATALOG.cardCfgs.map((c) => `
    <li><a href="${c.page}" title="${esc(c.text)}"><img src="${thumbs}${c.page.split('/')[1]}.webp" alt="" width="30" height="30" loading="lazy"><strong>${esc(c.name)}</strong></a></li>`).join('');

  /* "See all": the rest of a section, unfolded in place. The configurator also opens from its menu link */
  const unfold = (id, open) => {
    const b = document.querySelector(`[data-unfold="${id}"]`), part = document.getElementById(id);
    const label = b.querySelector('span');
    b.dataset.more ||= label.textContent;
    part.classList.toggle('open', open);
    b.setAttribute('aria-expanded', String(open));
    label.textContent = open ? b.dataset.less : b.dataset.more;
  };
  document.querySelectorAll('[data-unfold]').forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    unfold(b.dataset.unfold, open);
    if (!open) b.closest('section').scrollIntoView();
  }));
  const fromMenu = () => { if (location.hash === '#configurator') unfold('config', true); };
  window.addEventListener('hashchange', fromMenu); fromMenu();

  // The section on screen is highlighted in the menu
  const sectionLinks = [...document.querySelectorAll('.nav nav a[href^="#"]')];
  const onScreen = new IntersectionObserver((entryList) => entryList.forEach((en) => {
    if (en.isIntersecting) sectionLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === `#${en.target.id}`)));
  }), { rootMargin: '-45% 0px -50% 0px' });
  sectionLinks.forEach((a) => { const section = document.querySelector(a.getAttribute('href')); if (section) onScreen.observe(section); });

  // Show or hide the YAML, copy
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.toggle');
    if (b) {
      const opened = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', String(!opened));
      document.getElementById(b.getAttribute('aria-controls')).hidden = opened;
      return;
    }
    const c = e.target.closest('.copy');
    if (c) {
      try {
        await navigator.clipboard.writeText(c.parentElement.querySelector('code').textContent);
        c.innerHTML = icon('check');
        setTimeout(() => { c.innerHTML = icon('copy'); }, 1500);
      } catch { /* clipboard refused: nothing to do */ }
    }
  });

  // Theme of the embedded demo (without reloading it) and background tint
  const frame = document.getElementById('demo');
  const demoTheme = () => ({ glasshausTheme: `Glasshaus ${document.body.dataset.themeDemo || 'Midnight'}`, glasshausLook: document.body.dataset.lookDemo || 'dark' });
  document.querySelectorAll('.theme-picker button').forEach((b) => b.addEventListener('click', () => {
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (b.dataset.look) document.body.dataset.lookDemo = b.dataset.look;
    else document.body.dataset.themeDemo = b.dataset.theme;
    document.querySelectorAll('iframe').forEach((f) => f.contentWindow?.postMessage(demoTheme(), '*'));
  }));

  // Morning and evening, before and after the theme: the line follows the slider
  document.querySelectorAll('.compare').forEach((box) => {
    const range = box.querySelector('input');
    const moveLine = () => box.style.setProperty('--at', `${range.value}%`);
    range.addEventListener('input', moveLine);
    moveLine(); // the browser may restore the position after a reload
  });

  // Demo at a real phone's size: 390 px wide, scaled to the frame
  const screen = frame.parentElement;
  const adjust = new ResizeObserver(() => {
    const k = screen.clientWidth / 390;
    frame.style.setProperty('--scale', k);
    frame.style.height = `${screen.clientHeight / k}px`;
  });
  adjust.observe(screen);

  /* ---------------- Configurateur ---------------- */
  // Settings offered for each card: site/configurator.js (checked against the visual editor by npm test)
  const CONF = window.GLASSHAUS_CONFIGURATOR;

  let entityList = [];
  let activeCard = CONF[0];
  const valuesList = {};
  CONF.forEach((c) => { valuesList[c.type] = structuredClone(c.init); });
  const preview = document.getElementById('preview');
  const form = document.getElementById('fields');
  const output = document.querySelector('#yaml-config code');

  // Simple YAML: values, lists and lists of one-key objects
  const scal = (v) => {
    if (typeof v !== 'string') return String(v);
    return /^$|^[\d.+-]|^(on|off|yes|no|true|false|null)$|[:#{}[\],&*!|>'"%@`]/i.test(v) && !/^[a-z_]+\.[a-z0-9_]+$/.test(v) && !/^(mdi|custom):[a-z0-9-]+$/.test(v) && !/^\/[\w/-]*$/.test(v)
      ? JSON.stringify(v) : v;
  };
  const asYaml = (cfg) => Object.entries(cfg).map(([k, v]) => {
    if (!Array.isArray(v)) return `${k}: ${scal(v)}`;
    return `${k}:\n` + v.map((x) => {
      if (typeof x !== 'object') return `  - ${scal(x)}`;
      return Object.entries(x).map(([a, b], i) => `${i ? '    ' : '  - '}${a}: ${Array.isArray(b) ? `[${b.map(scal).join(', ')}]` : scal(b)}`).join('\n');
    }).join('\n');
  }).join('\n');

  const config = () => {
    const v = valuesList[activeCard.type];
    const raw = activeCard.toConfig ? activeCard.toConfig(v) : v;
    const cfg = { type: `custom:${activeCard.type}` };
    activeCard.fields.forEach((f) => { if (f.k === 'bool' && !activeCard.toConfig) { if (v[f.n] !== undefined && v[f.n] !== f.def) cfg[f.n] = v[f.n]; } });
    Object.entries(raw).forEach(([k, x]) => {
      const f = activeCard.fields.find((c) => c.n === k);
      if (f && f.k === 'bool' && !activeCard.toConfig) return;
      if (k === 'scroll' && !x) return;
      if (x === '' || x === undefined || x === null || (Array.isArray(x) && !x.length)) return;
      cfg[k] = x;
    });
    return cfg;
  };

  const refreshAll = () => {
    const cfg = config();
    output.textContent = asYaml(cfg);
    preview.contentWindow?.postMessage({ glasshausCard: cfg }, '*');
  };

  const options = (f) => entityList.filter(([id, , dc]) => f.dom.includes(id.split('.')[0]) && (!f.dc || dc === f.dc) && (!f.filterFn || f.filterFn.test(id)));
  const fieldHtml = (f) => {
    const v = valuesList[activeCard.type][f.n];
    const cls = `field${f.full ? ' full' : ''}`;
    const id = `f-${f.n}`;
    if (f.k === 'bool') return `<label class="${cls} switch-field"><input type="checkbox" id="${id}" data-n="${f.n}" ${(v ?? f.def) ? 'checked' : ''}>${esc(f.label)}</label>`;
    if (f.k === 'text') return `<label class="${cls}">${esc(f.label)}<input type="text" id="${id}" data-n="${f.n}" value="${esc(v ?? '')}" placeholder="${esc(f.ph || '')}"></label>`;
    if (f.k === 'num') return `<label class="${cls}">${esc(f.label)}<input type="number" inputmode="numeric" id="${id}" data-n="${f.n}" min="${f.min}" max="${f.max}" step="${f.step || 1}" value="${v ?? ''}" placeholder="${TEXT.byDefault}"></label>`;
    if (f.k === 'select') return `<label class="${cls}">${esc(f.label)}<select id="${id}" data-n="${f.n}">${f.opts.map(([o, l]) => `<option value="${o}" ${o === (v || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    if (f.k === 'entity') return `<label class="${cls}">${esc(f.label)}<select id="${id}" data-n="${f.n}"><option value="">—</option>${options(f).map(([e, name]) => `<option value="${esc(e)}" ${e === v ? 'selected' : ''}>${esc(e)} · ${esc(name)}</option>`).join('')}</select></label>`;
    const list = f.k === 'checks' ? f.opts : options(f).map(([e, name]) => [e, name, e]);
    return `<div class="${cls}" role="group" aria-label="${esc(f.label)}">${esc(f.label)}<div class="option-list">${list.map(([val, name, small]) =>
      `<label><input type="checkbox" data-m="${f.n}" value="${esc(val)}" ${(v || []).includes(val) ? 'checked' : ''}>${esc(name)}${small ? `<small>${esc(small)}</small>` : ''}</label>`).join('')}</div></div>`;
  };

  const draw = () => {
    document.getElementById('card-types').innerHTML = CONF.map((c) => `<button type="button" data-type="${c.type}" aria-pressed="${c === activeCard}">${esc(c.name)}</button>`).join('');
    form.innerHTML = activeCard.fields.map(fieldHtml).join('');
    refreshAll();
  };

  document.getElementById('card-types').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-type]');
    if (!b) return;
    activeCard = CONF.find((c) => c.type === b.dataset.type);
    draw();
  });
  form.addEventListener('input', (e) => {
    const t = e.target;
    const v = valuesList[activeCard.type];
    if (t.dataset.m) {
      v[t.dataset.m] = [...form.querySelectorAll(`input[data-m="${t.dataset.m}"]:checked`)].map((x) => x.value);
    } else if (t.dataset.n) {
      v[t.dataset.n] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? undefined : Number(t.value)) : t.value.trim();
    }
    refreshAll();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  document.getElementById('reset').addEventListener('click', () => { valuesList[activeCard.type] = structuredClone(activeCard.init); draw(); });

  // The preview demo sends its fake entities when it's ready
  window.addEventListener('message', (e) => {
    if (e.source !== preview.contentWindow || !e.data?.glasshausEntities) return;
    entityList = e.data.glasshausEntities.sort((a, b) => a[1].localeCompare(b[1], FR ? 'fr' : 'en'));
    preview.contentWindow.postMessage(demoTheme(), '*');
    draw();
  });
  draw();

  // Preview: the demo keeps a phone's width (430 px at most), shrunk if space runs short
  const previewBox = preview.parentElement;
  const previewResizer = new ResizeObserver(() => {
    const k = Math.min(1, previewBox.clientWidth / 390);
    preview.style.transform = k < 1 ? `scale(${k})` : '';
    preview.style.width = k < 1 ? '390px' : '100%';
    preview.style.height = `${previewBox.clientHeight / k}px`;
  });
  previewResizer.observe(previewBox);

  // Soft fade-in on scroll
  const seen = new IntersectionObserver((entryList) => entryList.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('seen'); seen.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => seen.observe(el));
}
