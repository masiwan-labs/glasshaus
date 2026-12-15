import { needsConversion, countCards, convertDashboard, detectRooms, generateDashboard, deviceCount, roomSummary, slug, dashboardToYaml } from './generator.ts';
import { GlassBase } from '../../core/base.ts';
import { G, SELECT, T, sel } from '../../core/editor.ts';
import { html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { esc, icon, navigate, num } from '../../core/utils.ts';
import { plural, t } from '../../core/i18n.ts';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
/* ------------------------------------------------------------------ */
/* 13. Setup wizard                                                    */
/* ------------------------------------------------------------------ */
/* A card that detects rooms and devices, then builds a complete
   Glasshaus dashboard in four steps, without writing any YAML. */
/* Opens the Glasshaus Themes page of the Marketplace in the user's Home Assistant (My Home Assistant link) */
const THEMES_LINK = 'https://my.home-assistant.io/redirect/hacs_repository/?owner=masiwan-labs&repository=glasshaus-themes&category=theme';

export const WIZARD_THEMES = [
  ['Glasshaus Auto', 'Auto', 'Light by day, dark at night', 'linear-gradient(135deg,#e9eef7 0 50%,#101a2e 50% 100%)'],
  ['Glasshaus Midnight', 'Midnight', 'Dark and deep', 'radial-gradient(circle at 20% 15%,#2c4f86 0,transparent 55%),radial-gradient(circle at 90% 70%,#7a4a2e 0,transparent 50%),#0c1322'],
  ['Glasshaus Frost', 'Frost', 'Light and bright', 'radial-gradient(circle at 20% 20%,#ffffff 0,transparent 55%),radial-gradient(circle at 85% 80%,#c9d8ee 0,transparent 55%),#e4ebf5'],
  ['Glasshaus Pastel', 'Pastel', 'Soft and colourful', 'radial-gradient(circle at 15% 20%,#f8c8dc 0,transparent 55%),radial-gradient(circle at 85% 30%,#c8d8ff 0,transparent 55%),radial-gradient(circle at 50% 95%,#d4f2e2 0,transparent 55%),#f3eef8'],
  ['Glasshaus Aurora', 'Aurora', 'Northern lights, green and violet', 'radial-gradient(circle at 20% 15%,#1f7a63 0,transparent 55%),radial-gradient(circle at 90% 60%,#5b3a9e 0,transparent 50%),#0a0f1c'],
  ['Glasshaus Dune', 'Dune', 'Warm sand', 'radial-gradient(circle at 20% 20%,#f6e7cc 0,transparent 55%),radial-gradient(circle at 85% 75%,#e6c39b 0,transparent 55%),#efe4d2'],
  ['Glasshaus Graphite', 'Graphite', 'Matte black, sober', 'radial-gradient(circle at 20% 15%,#2c2c30 0,transparent 60%),#111112'],
  ['Glasshaus Sage', 'Sage', 'Calm plant green', 'radial-gradient(circle at 20% 20%,#eef2e6 0,transparent 55%),radial-gradient(circle at 85% 75%,#c3d5bb 0,transparent 55%),#e4eadf'],
];
export const STEPS = ['Welcome', 'Rooms', 'Style', 'Summary'];

export class GlassSetupCard extends GlassBase {
  declare _legacy: any;
  declare _choice: any;
  declare _converted: any;
  declare _detected: any;
  declare _error: any;
  declare _step: any;
  declare _status: any;
  static getStubConfig() { return {}; }
  /* Visual editor: the values offered when the wizard starts (all optional) */
  static get editor() {
    return {
      schema: [G([T('title'), T('url_path')]), sel('theme', SELECT(WIZARD_THEMES.map(([value, label]) => ({ value, label }))))],
      labels: { title: 'Suggested name', url_path: 'Suggested address (e.g. home)', theme: 'Suggested theme' },
    };
  }
  constructor() {
    super();
    this._step = 0;
    this._choice = null;
    this._status = null; // null | 'working' | 'conflict' | 'ok' | 'error'
  }
  /* Also redrawn when the themes change: once Glasshaus Themes is installed, the hint goes away by itself */
  needsRedraw(o, n) { return !this._choice || o.themes?.themes !== n.themes?.themes || super.needsRedraw(o, n); }
  getCardSize() { return 8; }

  _init() {
    if (this._choice || !this._hass) return;
    const detected = detectRooms(this._hass);
    this._detected = detected;
    const withRooms = detected.rooms.filter((p) => deviceCount(p));
    const title = this._config.title || t('My home');
    this._choice = {
      title,
      url: this._config.url_path || slug(title),
      theme: this._config.theme || 'Glasshaus Auto',
      activeOnes: new Set(withRooms.length ? withRooms.map((p) => p.id) : (deviceCount(detected.withoutRoom) ? ['_others'] : [])),
    };
    this._findLegacy();
  }
  /* Dashboards built with the old "Layout" card: offer to convert them */
  async _findLegacy() {
    const h = this._hass;
    if (!h.callWS || (h.user && h.user.is_admin === false)) return;
    try {
      const list = ((await h.callWS({ type: 'lovelace/dashboards/list' })) || []).filter((d) => d.mode !== 'yaml');
      const everyone = [{ url_path: null, title: t('Overview') }, ...list];
      const foundOnes = [];
      for (const d of everyone) {
        try {
          const config = await h.callWS({ type: 'lovelace/config', url_path: d.url_path });
          if (needsConversion(config)) foundOnes.push({ url: d.url_path, title: d.title || config.title || d.url_path, config });
        } catch (err) { /* empty or automatic dashboard: nothing to convert */ }
      }
      this._legacy = foundOnes;
      if (foundOnes.length && !this._step && !this._status) this.redraw();
    } catch (err) { /* list unavailable: don't insist */ }
  }
  async convert(i) {
    const a = this._legacy[i];
    this._converted = a;
    this._status = 'working'; this.redraw();
    try {
      await this._hass.callWS({ type: 'lovelace/config/save', url_path: a.url, config: convertDashboard(a.config) });
      this._legacy.splice(i, 1);
      this._status = 'ok';
    } catch (err) {
      this._status = 'error';
      this._error = (err && (err.message || err.code)) || t('Unknown error');
    }
    this.redraw();
  }
  _items() {
    const detected = this._detected;
    return [...detected.rooms.filter((p) => deviceCount(p)), ...(deviceCount(detected.withoutRoom) ? [detected.withoutRoom] : [])];
  }
  _config2() {
    const ids = this._items().map((p) => p.id).filter((id) => this._choice.activeOnes.has(id));
    return generateDashboard(this._hass, { ...this._choice, rooms: ids });
  }

  css() {
    return `.card{padding:22px;display:flex;flex-direction:column;gap:20px}
    .prog{display:flex;gap:6px}.prog i{flex:1;height:4px;border-radius:4px;background:var(--_chip);overflow:hidden;position:relative}
    .prog i::after{content:'';position:absolute;inset:0;background:var(--_accent);transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
    .prog i.on::after{transform:scaleX(1)}
    .step{display:flex;flex-direction:column;gap:18px;animation:as-in .4s cubic-bezier(.2,.8,.2,1)}
    @keyframes as-in{from{opacity:0;transform:translateY(6px)}}
    .eyebrow{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--_muted)}
    h2{margin:4px 0 0;font-size:22px;line-height:1.2;font-weight:700}
    p{margin:0;font-size:14px;line-height:1.5}
    .hero{width:64px;height:64px;border-radius:22px;display:flex;align-items:center;justify-content:center;background:var(--_chip);color:var(--_accent);border:1px solid var(--_stroke)}
    .hero ha-icon{--mdc-icon-size:30px}
    .stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
    .stat{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:var(--_chip)}
    .stat .ic{width:34px;height:34px}.stat .ic ha-icon{--mdc-icon-size:18px}
    .stat b{display:block;font-size:16px;line-height:1.1}.stat span{font-size:12px}
    .rows{display:flex;flex-direction:column;gap:8px}
    .row{display:flex;align-items:center;gap:12px;padding:10px 12px 10px 10px;border-radius:20px;background:var(--_chip);cursor:pointer;
      border:1px solid transparent;transition:opacity .25s,border-color .25s,background .25s;font:inherit;color:inherit;text-align:left;width:100%}
    .row.off{opacity:.55}.row:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .row .ic{width:40px;height:40px}.row .t{flex:1;min-width:0}
    .sw{width:44px;height:26px;border-radius:999px;background:var(--_btn);border:1px solid var(--_stroke);position:relative;flex:none;transition:background .25s}
    .sw::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:var(--_text);opacity:.8;transition:transform .3s cubic-bezier(.2,.8,.2,1),background .25s}
    .row:not(.off) .sw{background:var(--_accent);border-color:transparent}.row:not(.off) .sw::after{transform:translateX(18px);background:#fff;opacity:1}
    .hint .link{display:block;margin-top:6px;color:var(--_accent);font-weight:600;text-decoration:none}
    .hint{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;padding:12px 14px;border-radius:18px;border:1px dashed var(--_stroke)}
    .hint ha-icon{--mdc-icon-size:18px;flex:none;margin-top:1px;color:var(--_accent)}
    .themes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .th{display:flex;flex-direction:column;gap:8px;padding:8px 8px 12px;border-radius:22px;background:var(--_chip);border:1.5px solid transparent;cursor:pointer;font:inherit;color:inherit;text-align:left;transition:border-color .25s,transform .15s}
    .th[aria-pressed="true"]{border-color:var(--_accent)}.th:active{transform:scale(.98)}.th:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .sample{height:64px;border-radius:15px;position:relative;overflow:hidden;border:1px solid var(--_stroke)}
    .sample::after{content:'';position:absolute;left:10px;right:34%;bottom:10px;height:16px;border-radius:8px;background:rgba(255,255,255,.28);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.35)}
    .th b{font-size:14px;padding:0 4px}.th span{font-size:12px;padding:0 4px;line-height:1.3}
    .rec{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;background:var(--_accent);color:var(--_accentT);margin-left:4px;vertical-align:1px}
    label.f{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;color:var(--_muted)}
    input{font:inherit;font-size:15px;font-weight:600;color:var(--_text);background:var(--_chip);border:1px solid var(--_stroke);border-radius:16px;padding:12px 14px;outline:none;transition:border-color .2s}
    input:focus{border-color:var(--_accent)}
    .url{font-size:12px;font-weight:600}
    .views{display:flex;flex-wrap:wrap;gap:6px}
    .views span{display:flex;align-items:center;gap:6px;padding:6px 12px 6px 8px;border-radius:999px;background:var(--_chip);font-size:13px;font-weight:600}
    .views ha-icon{--mdc-icon-size:16px}
    .acts{display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap}
    .acts .r{display:flex;gap:8px;margin-left:auto}
    .btn{font:inherit;font-size:14px;font-weight:700;border:1px solid var(--_stroke);border-radius:999px;padding:12px 20px;cursor:pointer;background:var(--_btn);color:var(--_btnT);
      display:inline-flex;align-items:center;gap:8px;transition:transform .15s,background .25s,opacity .25s}
    .btn ha-icon{--mdc-icon-size:18px}.btn:active{transform:scale(.97)}.btn:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .btn.p{background:var(--_accent);color:var(--_accentT);border-color:transparent;box-shadow:0 8px 24px -10px var(--_accent)}
    .btn.g{background:none;border-color:transparent;padding-left:6px;padding-right:6px;color:var(--_muted)}
    .btn[disabled]{opacity:.45;pointer-events:none}
    .center{align-items:center;text-align:center}
    .spin8{width:42px;height:42px;border-radius:50%;border:3px solid var(--_chip);border-top-color:var(--_accent);animation:gh-spin 1s linear infinite}
    .check{width:64px;height:64px}.check circle{fill:none;stroke:var(--_accent);stroke-width:2.5;stroke-dasharray:180;stroke-dashoffset:180;animation:as-draw .7s ease-out forwards}
    .check path{fill:none;stroke:var(--_accent);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:as-draw .45s .45s ease-out forwards}
    @keyframes as-draw{to{stroke-dashoffset:0}}
    .err{color:var(--_heatI)}
    .conv{display:flex;flex-direction:column;gap:10px;align-items:flex-start}`;
  }

  template() {
    this._init();
    const e = this._step;
    const prog = e ? html`<div class="prog" aria-hidden="true">${STEPS.slice(1).map((_, i) => html`<i class=${i < e ? 'on' : ''}></i>`)}</div>` : '';
    const bodyText = this._status ? this.tStatus() : [this.t0, this.t1, this.t2, this.t3][e].call(this);
    /* Each step (and each chosen theme) has its own block: it fades in (animation as-in) */
    return html`<div class="card">${this._status === 'ok' ? '' : prog}${keyed(`${e}|${this._status}|${this._choice.theme}`, html`<div class="step" role="group" aria-label=${this._status ? t('Creation') : t('Step {n} of {total}: {name}', { n: e + 1, total: 4, name: t(STEPS[e]) })}>${bodyText}</div>`)}</div>`;
  }
  stepTitle(eyebrow: string, h: string, p?: unknown) { return html`<div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div>${p ? html`<p class="m">${p}</p>` : ''}`; }
  acts(leftSide: unknown, rightSide: unknown) { return html`<div class="acts">${leftSide || html`<span></span>`}<div class="r">${rightSide}</div></div>`; }
  /* Step buttons: go to step e */
  goTo(e: number) { return () => { this._step = e; this._status = null; this._converted = null; this.redraw(); }; }
  back(e: number, text = t('Back')) { return html`<button class="btn g" data-go=${e} @click=${this.goTo(e)}>${text}</button>`; }
  copyButton(text: string) {
    const copy = async (ev: Event) => {
      const lbl = (ev.currentTarget as HTMLElement).querySelector<HTMLElement>('span');
      try { await navigator.clipboard.writeText(dashboardToYaml(this._config2())); if (lbl) lbl.textContent = t('Copied'); } catch (err) { if (lbl) lbl.textContent = t('Copy failed'); }
    };
    return html`<button class="btn" data-copy @click=${copy}>${icon('mdi:content-copy')}<span .textContent=${live(text)}></span></button>`;
  }

  /* 1. Welcome */
  t0() {
    const list = this._items();
    const rooms = list.filter((p) => p.id !== '_others');
    const sum = (k) => list.reduce((n, p) => n + p[k].length, 0);
    const stats = [
      ['mdi:floor-plan', rooms.length, plural(rooms.length, 'room:one|rooms', 'room:many|rooms')],
      ['mdi:lightbulb-group-outline', sum('lights'), t('lights')],
      ['mdi:window-shutter', sum('covers'), t('shutters')],
      ['mdi:thermometer', list.reduce((n, p) => n + p.sensorList.length + p.others.length + (p.temperature ? 1 : 0) + (p.humidityEntity ? 1 : 0) + p.climateList.length, 0), t('sensors')],
    ].filter(([, n], i) => n || i === 0);
    const name = this._hass.user && this._hass.user.name;
    const empty = !list.length;
    return html`<div class="hero">${icon('mdi:creation-outline')}</div>
      ${this.stepTitle(t('Setup wizard'), name ? t('Hi {name}, let’s build your dashboard', { name }) : t('Let’s build your dashboard'),
        empty ? t('I haven’t found any device yet. Add your devices in Home Assistant, then come back here.')
          : html`${unsafeHTML(rooms.length ? plural(rooms.length, 'I found <b>{devices} devices</b> in <b>{n} room</b>.', 'I found <b>{devices} devices</b> in <b>{n} rooms</b>.', { devices: this._detected.total }) : t('I found <b>{devices} devices</b>.', { devices: this._detected.total }))} ${t('Three choices, and your Glasshaus dashboard is ready.')}`)}
      ${empty ? '' : html`<div class="stats">${stats.map(([ic, n, l]) => html`<div class="stat"><div class="ic">${icon(ic as string)}</div><div><b>${n}</b><span class="m">${l}</span></div></div>`)}</div>`}
      ${(this._legacy || []).map((a, i) => html`<div class="conv"><div class="hint">${icon('mdi:cursor-move')}<span class="m">${unsafeHTML(t('Your dashboard <b>{title}</b> uses the old layout: its cards can’t be moved one by one. Convert it to move and edit them easily, keeping all their content.', { title: esc(a.title) }))}</span></div>
        <button class="btn" data-convert=${i} @click=${() => this.convert(i)}>${icon('mdi:auto-fix')}${t('Convert "{title}"', { title: a.title })}</button></div>`)}
      ${this.acts('', html`<button class="btn p" data-go="1" ?disabled=${empty} @click=${this.goTo(1)}>${t('Start')} ${icon('mdi:arrow-right')}</button>`)}`;
  }

  /* 2. Rooms */
  t1() {
    const list = this._items();
    const act = this._choice.activeOnes;
    const toggleOne = (id: string) => () => { if (act.has(id)) act.delete(id); else act.add(id); this.redraw(); };
    const rows = list.map((p) => {
      const on = act.has(p.id);
      const temp = p.temperature && this.st(p.temperature);
      const info = [roomSummary(p), temp && `${num(temp.state, 1)}°`].filter(Boolean).join(' · ');
      return html`<button class="row ${on ? '' : 'off'}" data-p=${p.id} role="switch" aria-checked=${String(on)} @click=${toggleOne(p.id)}>
        <div class="ic">${icon(p.icon)}</div><div class="t"><div class="name">${p.name}</div><div class="lbl m">${info}</div></div><span class="sw"></span></button>`;
    });
    const n = list.filter((p) => act.has(p.id)).length;
    const without = this._detected.rooms.length && deviceCount(this._detected.withoutRoom);
    return html`${this.stepTitle(t('Step {n} of {total}', { n: 1, total: 3 }), t('Which rooms to show?'), t('Each room gets its own page, and a card on the home page.'))}
      <div class="rows">${rows}</div>
      ${without ? html`<div class="hint">${icon('mdi:information-outline')}<span class="m">${t('{n} devices have no room. Give them a room in Settings › Areas to sort them better.', { n: deviceCount(this._detected.withoutRoom) })}</span></div>` : ''}
      ${this.acts(this.back(0), html`<button class="btn p" data-go="2" ?disabled=${!n} @click=${this.goTo(2)}>${t('Continue')} ${icon('mdi:arrow-right')}</button>`)}`;
  }

  /* 3. Style */
  t2() {
    const c = this._choice;
    const installedOnes = this._hass.themes && this._hass.themes.themes;
    const missing = installedOnes && !installedOnes[c.theme];
    /* The name is typed without redrawing the card (the caret stays in place): only the address follows */
    const typed = (ev: Event) => {
      const field = ev.currentTarget as HTMLInputElement;
      c.title = field.value.trim() || t('My home');
      c.url = slug(c.title);
      const url = this.shadowRoot.getElementById('url');
      if (url) url.textContent = c.url;
    };
    return html`${this.stepTitle(t('Step {n} of {total}', { n: 2, total: 3 }), t('Pick your style'), '')}
      <div class="themes" role="group" aria-label=${t('Theme')}>${WIZARD_THEMES.map(([id, name, desc, bg]) => html`<button class="th" data-th=${id} aria-pressed=${String(c.theme === id)} @click=${() => { c.theme = id; this.redraw(); }}>
        <div class="sample" style="background:${bg}"></div><b>${name}${id === 'Glasshaus Auto' ? html`<span class="rec">${t('Recommended')}</span>` : ''}</b><span class="m">${t(desc)}</span></button>`)}</div>
      ${missing ? html`<div class="hint">${icon('mdi:palette-outline')}<span class="m">${t('The Glasshaus themes are not installed yet: the dashboard keeps your current theme until they are.')}
        <a class="link" href=${THEMES_LINK} target="_blank" rel="noopener">${t('Install them from the Marketplace')}</a></span></div>` : ''}
      <label class="f">${t('Dashboard name')}<input id="title" .value=${c.title} maxlength="40" autocomplete="off" @input=${typed}></label>
      <div class="url m">${t('Address:')} /<span id="url" .textContent=${live(c.url)}></span></div>
      ${this.acts(this.back(1), html`<button class="btn p" data-go="3" @click=${this.goTo(3)}>${t('Continue')} ${icon('mdi:arrow-right')}</button>`)}`;
  }

  /* 4. Summary */
  t3() {
    const cfg = this._config2();
    const cardCount = countCards(cfg);
    const theme = WIZARD_THEMES.find(([id]) => id === this._choice.theme);
    const admin = !this._hass.user || this._hass.user.is_admin !== false;
    return html`${this.stepTitle(t('Step {n} of {total}', { n: 3, total: 3 }), t('All set'), unsafeHTML(t('The <b>{title}</b> dashboard will have {views} pages and {cards} cards, with the {theme} theme.', { title: esc(this._choice.title), views: cfg.views.length, cards: cardCount, theme: theme ? theme[1] : this._choice.theme })))}
      <div class="views">${cfg.views.map((v) => html`<span>${icon(v.icon)}${v.title}</span>`)}</div>
      ${admin ? '' : html`<div class="hint">${icon('mdi:shield-account-outline')}<span class="m">${t('Only an administrator can create a dashboard. You can copy its configuration and pass it on.')}</span></div>`}
      ${this.acts(this.back(2), html`${this.copyButton('YAML')}
        <button class="btn p" data-create ?disabled=${!admin} @click=${() => this.create(false)}>${t('Create')} ${icon('mdi:check')}</button>`)}`;
  }

  tStatus(): TemplateResult {
    const s = this._status;
    if (s === 'working') return html`<div class="step center"><div class="spin8"></div><p class="m">${this._converted ? t('Converting your dashboard…') : t('Creating your dashboard…')}</p></div>`;
    if (s === 'ok' && this._converted) {
      return html`<div class="step center"><svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M21 33l7 7 15-16"/></svg>
        <div><h2>${t('Converted')}</h2></div><p class="m">${t('In edit mode (pencil), hold a card to move it, tap it to edit it, and set its size in the Layout tab.')}</p>
        <div class="acts">${this.back(0)}<div class="r"><button class="btn p" data-open-conv @click=${() => navigate(`/${this._converted.url || 'lovelace'}`)}>${t('Open')} ${icon('mdi:arrow-right')}</button></div></div></div>`;
    }
    if (s === 'conflict') {
      return html`${this.stepTitle(t('Address already taken'), t('This dashboard already exists'), unsafeHTML(t('A dashboard already uses the address <b>/{url}</b>. You can replace its content or pick another name.', { url: esc(this._choice.url) })))}
        ${this.acts(this.back(2, t('Change the name')), html`<button class="btn p" data-replace @click=${() => this.create(true)}>${t('Replace')}</button>`)}`;
    }
    if (s === 'error') {
      return html`${this.stepTitle(t('Oops'), t('The creation failed'), html`<span class="err">${this._error}</span>`)}
        ${this.acts(this.back(this._converted ? 0 : 3), this._converted ? '' : this.copyButton(t('Copy the YAML')))}`;
    }
    return html`<div class="step center"><svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M21 33l7 7 15-16"/></svg>
      <div><h2>${t('Your dashboard is ready')}</h2></div><p class="m">${t('It also shows in the sidebar, as "{title}".', { title: this._choice.title })}</p>
      <button class="btn p" data-open @click=${() => navigate(`/${this._choice.url}/home`)}>${t('Open')} ${icon('mdi:arrow-right')}</button></div>`;
  }

  async create(replaceIn) {
    const h = this._hass; const url = this._choice.url;
    this._status = 'working'; this.redraw();
    try {
      const list = await h.callWS({ type: 'lovelace/dashboards/list' });
      const existing = (list || []).find((d) => d.url_path === url);
      if (existing && existing.mode === 'yaml') throw new Error(t('The /{url} dashboard is managed in YAML: pick another name.', { url }));
      if (existing && !replaceIn) { this._status = 'conflict'; this.redraw(); return; }
      if (!existing) {
        await h.callWS({ type: 'lovelace/dashboards/create', url_path: url, title: this._choice.title, icon: 'mdi:home-variant-outline',
          show_in_sidebar: true, require_admin: false, mode: 'storage', ...(url.includes('-') ? {} : { allow_single_word: true }) });
      }
      await h.callWS({ type: 'lovelace/config/save', url_path: url, config: this._config2() });
      this._status = 'ok';
    } catch (err) {
      this._status = 'error';
      this._error = (err && (err.message || err.code)) || t('Unknown error');
    }
    this.redraw();
  }
}

