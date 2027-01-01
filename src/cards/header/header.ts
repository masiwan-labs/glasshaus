import { cardOnPage, GlassBase } from '../../core/base.ts';
import { html, type PropertyValues } from 'lit';
import { press, stopEvents } from '../../core/lit.ts';
import { countMatching, defaultIcon, domainOf, icon, num, runAction, stateIcon, stateLabel, WEATHER_ICON, weatherText } from '../../core/utils.ts';
import { language, locale, plural, t } from '../../core/i18n.ts';
import { addBanner, bannerCount, explainedByBanner, giveReasons, houseAlerts, inPill, onBanners, removeBanner, toldByBanner } from '../../core/alerts.ts';
import { isOutside } from '../../core/air.ts';
import { beside, reasonsIn, summary, type Sentence, type Topic } from '../../core/summary.ts';
import type { HassEntity } from '../../types.ts';
import type { GlassAlertsCard } from '../alerts/alerts.ts';
import { FactsReader } from './facts.ts';
import { chipIds, chipParts, chipsCss, chipsRow, isButton } from '../chips/chips.ts';
/* ------------------------------------------------------------------ */
/* 1. Home header                                                      */
/* ------------------------------------------------------------------ */
/* Every state of the house can change the summary: it is worked out once a second at most */
const PAUSE = 1000;
const nameOf = (st: HassEntity): string => String(st.attributes.friendly_name || st.entity_id);
/* Time left to the forecast and the calendars to arrive, before saying that all is quiet */
const PATIENCE = 4000;

interface HeaderAlert { id: string; sev: string; icon: string; title: string; sub: string }

export class GlassHeaderCard extends GlassBase {
  declare _reader: FactsReader;
  declare _list: Sentence[];
  declare _more: boolean;
  /** The Alerts card drawn inside this one (show_alerts) */
  declare _alerts: GlassAlertsCard | undefined;
  /** All in one card: the capsule is unfolded */
  declare _open: boolean;
  /** The alerts of the card, the most serious first */
  declare _told: HeaderAlert[];
  /** The chip whose list is unfolded (chips_icons) */
  declare _unfolded: number | undefined;
  declare _alertsFor: unknown;
  declare _stops: (() => void)[];
  declare _computedAt: number;
  declare _later: ReturnType<typeof setTimeout> | undefined;
  declare _since: number;
  declare _withSummary: boolean;
  constructor() { super(); this._reader = new FactsReader(() => this.redraw()); this._list = []; this._more = false; this._open = false; this._told = []; this._stops = []; this._computedAt = 0; this._since = 0; }
  static getStubConfig() { return { title: t('My home') }; }
  shows() { return false; }
  watched() {
    return [...(this._config.badges || []).flatMap((b) => (b.entity ? [b.entity] : countMatching(this._hass, b).ids)), ...chipIds(this._hass, this._config.chips)];
  }
  /* ---- The summary of the day (src/core/summary.ts) ---- */
  connectedCallback() { super.connectedCallback(); this.followHouse(); }
  disconnectedCallback() {
    super.disconnectedCallback(); this.stopFollowing();
    clearTimeout(this._later); this._later = undefined;
  }
  setConfig(config) { super.setConfig(config); this._computedAt = 0; this._unfolded = undefined; this.setAlerts(); if (this.isConnected) this.followHouse(); }
  hassChanged() { this.setAlerts(); this.followHouse(); }
  /* The alerts, in the same glass: the Alerts card itself, with its options */
  setAlerts() {
    const c = this._config;
    if (!c?.show_alerts) { this._alerts = undefined; return; }
    if (!this._hass) return;
    if (!this._alerts) { this._alerts = document.createElement('glasshaus-alerts-card') as GlassAlertsCard; this._alerts.setAttribute('inside', ''); }
    if (this._alertsFor !== c) {
      this._alertsFor = c;
      this._alerts.setConfig(Object.fromEntries(Object.entries({ open_minutes: c.open_minutes, battery_threshold: c.battery_threshold, battery_exclude: c.battery_exclude, batteries: c.batteries, silent: c.silent, air: c.air, exclude: c.exclude, alerts: c.alerts }).filter(([, v]) => v !== undefined)));
    }
    this._alerts.hass = this._hass;
  }
  needsRedraw(o, n) {
    if (super.needsRedraw(o, n)) return true;
    if (!(this._config?.summary || this._config?.show_alerts) || o.states === n.states) return false;
    const wait = this._computedAt + PAUSE - Date.now();
    if (wait <= 0) return true;
    this._later ??= setTimeout(() => { this._later = undefined; this.redraw(); }, wait);
    return false;
  }
  stopFollowing() { this._stops.forEach((off) => off()); this._stops = []; }
  followHouse() {
    const c = this._config, withSummary = !!c?.summary;
    if (this._withSummary !== withSummary) this.stopFollowing();
    this._withSummary = withSummary;
    if (!withSummary && !c?.show_alerts) return;
    if (!this._hass || !this.isConnected) return;
    if (withSummary) this._reader.follow(this._hass, c.summary_calendars);
    if (this._stops.length) return;
    /* An alert comes after a while (a door open for ten minutes): looked at every minute, even in a quiet house */
    const tick = setInterval(() => { if (withSummary) this._reader.follow(this._hass, this._config.summary_calendars); this.redraw(); }, 60e3);
    this._stops = [() => clearInterval(tick), onBanners(() => this.redraw())];
    if (!withSummary) return;
    this._since = Date.now();
    addBanner(this);
    const patience = setTimeout(() => this.redraw(), PATIENCE);
    this._stops.push(() => removeBanner(this), () => giveReasons(new Map()), () => clearTimeout(patience), () => this._reader.stop());
  }
  /** The live pill leaves out what is read here */
  tells(id: string): boolean { return this.shown().some((s) => s.id === id || !!s.about?.includes(id)); }
  shown(): Sentence[] {
    if (this.whole && !this._open) { const s = this.headline()?.sentence; return [...(s ? [s] : []), ...this.also(s).slice(0, this.beneath)]; }
    return this._more ? this._list : this._list.slice(0, this.most);
  }
  /** Sentences before "+2": unfolded, the capsule has more room */
  get most(): number { return this._config.summary_lines ?? (this.whole ? 3 : 2); }
  protected willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this._computedAt = Date.now();
    this._told = this._alerts?.hass ? this._alerts.alerts() : [];
    if (!this._config.summary) { this._list = []; return; }
    const all = summary(this._hass, this._reader.facts, { topics: this._config.summary_topics as Topic[] | undefined, told: (id) => toldByBanner(id, this), changed: () => this.redraw() });
    if (this._stops.length) giveReasons(reasonsIn(all));
    this._list = beside(all, { explained: explainedByBanner, pill: inPill, alert: () => (bannerCount() ?? houseAlerts(this._hass, { batteries: false, silent: false }).length) > 0 });
    if (this._list[0]?.tone === 'calm' && Date.now() - this._since < PATIENCE && !this._reader.facts.daily.length) this._list = [];
  }
  sentences(first: unknown[] = []) {
    const quiet = !this._config.summary || (!this._list.length && Date.now() - this._since >= PATIENCE); // what matters is told by the alerts below
    if (quiet && !first.length) return '';
    const list = quiet ? [] : this.shown(), rest = quiet ? 0 : this._list.length - list.length;
    const toggle = () => { this._more = !this._more; this.redraw(); };
    const lines = [...first, ...list.map((s) => {
      const inside = html`${icon(s.icon)}<span>${s.parts.map(([text, detail]) => (detail ? html`<em>${text}</em>` : text))}</span>`;
      return s.action ? html`<div class="s press ${s.tone}" data-rule=${s.rule} tabindex="0" role="button" ${press(() => runAction(this, this._hass, s.action))}>${inside}</div>` : html`<div class="s ${s.tone}" data-rule=${s.rule}>${inside}</div>`;
    })];
    const plus = rest > 0 || (!quiet && this._more && this._list.length > this.most) ? html`<button class="s plus" type="button" aria-expanded=${String(this._more)} aria-label=${this._more ? t('Show less') : plural(rest, '+ {n} other', '+ {n} others')} @click=${toggle}>${this._more ? t('Show less') : `+${rest}`}</button>` : '';
    /* "+2" stays beside the last sentence */
    return html`<div class="sum" role="group" aria-label=${t('Summary of the day')}>${plus ? lines.slice(0, -1) : lines}${plus ? html`<div class="end">${lines.at(-1)}${plus}</div>` : ''}</div>`;
  }
  /* ---- All in one card: the badges are lines too, before the sentences; the weather outside comes first, unless a Weather card tells it ---- */
  facts() {
    const c = this._config, h = this._hass, w = c.summary && (!c.summary_topics?.length || c.summary_topics.includes('weather')) ? this.st(this._reader.facts.weather) : undefined;
    const sky = w && !['unavailable', 'unknown'].includes(w.state) ? w : undefined;
    const badges = c.badges || [], temperature = (id?: string) => !!id && this.st(id)?.attributes.device_class === 'temperature' && Number.isFinite(Number(this.st(id)!.state)) && isOutside(h, id);
    const line = (b, ic, value, detail, warn = '') => ({ warn: !!warn, text: html`${ic}<span>${value}${detail ? html` <em>${detail}</em>` : ''}</span>`, row: html`<div class="s press ${warn}" data-rule="badge" tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${ic}<span>${value}${detail ? html` <em>${detail}</em>` : ''}</span></div>` });
    const outside = (b, v) => line(b, icon((sky && WEATHER_ICON[sky.state]) || b.icon || 'mdi:thermometer'), t('{value} outside', { value: `${num(v, 0)}°` }), sky ? language() === 'de' ? weatherText(sky.state) : weatherText(sky.state).toLocaleLowerCase() : '');
    const out = badges.map((b) => {
      if (temperature(b.entity)) return outside(b, this.st(b.entity)!.state);
      if (b.entity) {
        const st = this.st(b.entity);
        return line(b, stateIcon(st, b.icon || (st && defaultIcon(st))), b.show_state === false ? nameOf(st!) : stateLabel(h, st), b.show_state === false ? '' : st && nameOf(st), this.warns(b.entity) ? 'now' : '');
      }
      const { n } = countMatching(h, b);
      if (!n && b.hide_if_zero !== false) return '';
      const { name, value, ic } = chipParts(this, b);
      return line(b, icon(b.icon || ic), value, b.domain || b.name ? name : '', n && (b.color || 'warn') === 'warn' ? 'now' : '');
    });
    if (sky?.attributes.temperature != null && !cardOnPage('glasshaus-weather-card') && !badges.some((b) => temperature(b.entity))) out.unshift(outside({ entity: sky.entity_id }, sky.attributes.temperature));
    return out.filter((x) => !!x);
  }
  /* ---- All in one card: one thing at a time beside the greeting, the most important ---- */
  headline(): { tone: string; text: unknown; sentence?: Sentence } | undefined {
    const [alert] = this._told, [first] = this._list, facts = this.facts(), warning = facts.find((f) => f.warn);
    const say = (s: Sentence) => ({ tone: s.tone, sentence: s, text: html`${icon(s.icon)}<span>${s.parts.map(([text, detail]) => (detail ? html`<em>${text}</em>` : text))}</span>` });
    if (first?.tone === 'danger' && alert?.sev !== 'critical') return say(first);
    if (alert) return { tone: alert.sev, text: html`${icon(alert.icon)}<span>${alert.title}</span>` };
    if (warning) return { tone: 'now', text: warning.text };
    if (first && first.tone !== 'calm') return say(first);
    return facts.length ? { tone: '', text: facts[0].text } : first && say(first);
  }
  /** Folded, the day stays in view under the line: the sentences it does not already say, two at most, then "+3" for what is left */
  get beneath(): number { return Math.min(2, this._config.summary_lines ?? 2); }
  also(told?: Sentence): Sentence[] { return this._list.filter((s) => s !== told && s.tone !== 'calm'); }
  today(told: Sentence | undefined, left: number) {
    const all = this.also(told), list = all.slice(0, this.beneath), rest = all.length - list.length + left;
    if (!list.length) return '';
    return html`<div class="today">${list.map((s, i) => html`<div class="also ${s.tone}" data-rule=${s.rule}>${icon(s.icon)}<span>${s.parts.map(([text, detail]) => (detail ? html`<em>${text}</em>` : text))}</span>${rest > 0 && i === list.length - 1 ? html`<b class="rest" aria-label=${plural(rest, '+ {n} other', '+ {n} others')}>+${rest}</b>` : ''}</div>`)}</div>`;
  }
  capsule(home: unknown) {
    const c = this._config, open = this._open, n = this._told.length, line = this.headline(), facts = this.facts(), chips = !!c.chips?.length;
    /* Nothing more to show than the line: no button */
    const more = n > 0 || chips || facts.length + this._list.length > 1;
    const toggle = () => { this._open = !open; if (open) { this._more = false; this._unfolded = undefined; } this.redraw(); };
    const count = n ? plural(n, '{n} alert', '{n} alerts') : '';
    const act = !more && line?.sentence?.action;
    const day = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    const said = open && more ? html`<div class="say">${count || day}</div>` : !line ? '' : act
      ? html`<div class="say press ${line.tone}" tabindex="0" role="button" ${press(() => runAction(this, this._hass, act))}>${line.text}</div>` : html`<div class="say ${line.tone}">${line.text}</div>`;
    return html`<div class="card one ${open && more ? 'open' : ''}"><div class="hd ${more ? 'more' : ''}" @click=${more ? toggle : undefined}>
        <div class="t">${home ? html`<h1><span class="press" id="home" tabindex="0" role="button" ${stopEvents()} ${home}>${this.greeting()}</span></h1>` : html`<h1>${this.greeting()}</h1>`}${said}${open ? '' : this.today(line?.sentence, n ? facts.filter((f) => f.warn).length : 0)}</div>
        ${more ? html`<button type="button" class="go ${n ? this._told[0].sev : ''}" aria-expanded=${String(open)} aria-label=${[count, t('Summary of the day')].filter(Boolean).join(', ')}>${n && !open ? n : icon('mdi:chevron-down')}</button>` : ''}</div>
      <div class="in" ?hidden=${!open || !more}>${this._alerts || ''}${open ? html`${this.sentences(facts.map((f) => f.row))}
        ${chips ? html`<div class="house">${c.chips_icons ? html`${this.icons()}${this.unfolded()}` : chipsRow(this, c.chips)}</div>` : ''}` : ''}</div></div>`;
  }
  /* ---- The chips as figures with their icon: a tap unfolds what is behind one, in the card ---- */
  icons() {
    const chips = this._config.chips || [];
    /* A few stay together on the left, none is alone on a second line */
    const n = chips.length, columns = n < 4 ? 4 : n < 6 ? n : n === 6 ? 3 : n < 9 ? 4 : 5;
    return html`<div class="stats" style="grid-template-columns:repeat(${columns},minmax(0,1fr))">${chips.map((c, i) => {
      if (isButton(c)) return html`<div class="st press" tabindex="0" role="button" aria-label=${c.name || t('Button')} title=${c.name || ''} ${this.press(undefined, c.tap_action, c.hold_action || { action: 'none' })}>${icon(c.icon || 'mdi:gesture-tap')}<span>${c.name || t('Button')}</span></div>`;
      const { name, value, short, ic, on, st, ids } = chipParts(this, c), open = this._unfolded === i;
      const label = `${name}${t(': ')}${value}`, inside = html`${stateIcon(st, ic)}<b>${short}</b><span>${name}</span>`;
      /* An action of its own, or a single device: opened at once */
      if (c.tap_action || c.entity || (c.temperature && ids.length === 1)) return html`<div class="st press ${on ? 'on' : ''}" tabindex="0" role="button" aria-label=${label} title=${label} ${this.press(ids[0], c.tap_action, c.hold_action, { action: 'more-info' })}>${inside}</div>`;
      return html`<button type="button" class="st ${on ? 'on' : ''} ${open ? 'open' : ''}" aria-expanded=${String(open)} aria-label=${label} title=${label} @click=${() => { this._unfolded = open ? undefined : i; this.redraw(); }}>${inside}</button>`;
    })}</div>`;
  }
  unfolded() {
    const c = this._unfolded === undefined ? undefined : this._config.chips?.[this._unfolded];
    if (!c) return '';
    const { name, value, ids } = chipParts(this, c);
    const rows = ids.map((id) => this.st(id)).filter((st) => !!st).sort((a, b) => nameOf(a!).localeCompare(nameOf(b!)));
    return html`<div class="behind" role="group" aria-label=${name}><div class="what"><b>${name}</b><span class="m">${value}</span></div>
      ${rows.map((st) => html`<div class="row press" tabindex="0" role="button" ${this.press(st!.entity_id, { action: 'more-info' })}>${stateIcon(st!, defaultIcon(st!))}<span>${nameOf(st!)}</span><span class="m">${stateLabel(this._hass, st!)}</span></div>`)}</div>`;
  }
  greeting() {
    const h = new Date().getHours();
    const base = t(h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
    const name = this._config.name || (this._hass.user && this._hass.user.name);
    return this._config.subtitle || this._config.greeting || (name ? `${base}, ${name}` : base);
  }
  /** All in one card: a low capsule, the greeting and one line; a tap unfolds the alerts, the day and the house */
  get whole(): boolean { return !!(this._config.show_alerts || this._config.chips_icons); }
  warns(id: string): boolean { return ['unlocked', 'open', 'on'].includes(this.st(id)?.state || '') && ['lock', 'binary_sensor', 'cover'].includes(domainOf(id)); }
  css() {
    const sentences = `.s{display:flex;align-items:center;gap:8px;min-height:32px;max-width:100%;border-radius:8px;animation:said .4s both}.s span{min-width:0;text-wrap:pretty}.s em{font-style:normal;color:var(--_muted)}
    .s ha-icon{--mdc-icon-size:17px;flex:none;color:var(--_muted)}.now ha-icon{color:var(--_heatI)}.calm ha-icon{color:var(--_okI)}.danger ha-icon{color:var(--error-color,#e5484d)}
    .end{display:flex;align-items:center;gap:8px;max-width:100%}.end .s{min-width:0}.end .plus{flex:none;justify-content:center}
    .plus{border:0;background:none;color:var(--_muted);font:inherit;font-weight:700;font-size:13px;min-width:32px;padding:0 6px;cursor:pointer}
    @media (hover:hover){.s.press:hover span{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}}
    @keyframes said{from{opacity:0}}@media (prefers-reduced-motion:reduce){.s{animation:none}}:host(.noanim) .s{animation:none}`;
    if (this.whole) return `:host{container-type:inline-size}
    /* The glass of the other cards, without their shadow */
    .card.one{padding:calc(10px * var(--ghs-pad, 1)) 12px calc(10px * var(--ghs-pad, 1)) 22px;border-radius:calc(var(--_r) + 12px);box-shadow:none}.one.open{padding-bottom:14px}
    .hd{display:flex;align-items:center;gap:14px;min-height:46px;-webkit-tap-highlight-color:transparent}.hd.more{cursor:pointer}.t{flex:1;min-width:0}
    h1{margin:0;font-size:24px;font-weight:600;letter-spacing:-.02em;line-height:1.15;overflow-wrap:anywhere}#home{border-radius:10px}
    .say{display:flex;align-items:center;gap:7px;margin-top:3px;font-size:14px;line-height:1.35;font-weight:600;color:var(--_muted);animation:said .4s both}.say em{font-style:normal;font-weight:500}
    .say span{min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.say ha-icon{--mdc-icon-size:17px;flex:none}
    .today{display:flex;flex-direction:column;gap:3px;margin-top:3px;font-size:14px;line-height:1.35;font-weight:600;color:var(--_muted);animation:said .4s both}
    .also{display:flex;align-items:center;gap:7px;min-width:0}.also span{min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.also ha-icon{--mdc-icon-size:17px;flex:none}.also em{font-style:normal;font-weight:500}
    .rest{flex:none;margin-left:3px;padding:0 7px;border-radius:999px;background:var(--_chip);font-size:12px;line-height:18px;font-weight:700}
    .say:is(.now,.danger,.critical,.warning){color:var(--_text)}.say.warning ha-icon{color:var(--_onI)}.say:is(.danger,.critical) ha-icon{color:var(--error-color,#e5484d)}.say.info ha-icon{color:var(--_coolI)}
    .go{flex:none;width:46px;height:46px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:var(--_chip);box-shadow:var(--_ring);color:var(--_text);font:inherit;font-size:16px;font-weight:700;cursor:pointer}
    .go.warning{background:var(--_on);color:var(--_onT);box-shadow:none}.go.critical{background:#c62828;color:#fff;box-shadow:none}.go.info{color:var(--_coolI)}
    .go ha-icon{--mdc-icon-size:22px;transition:transform .25s}.open .go ha-icon{transform:rotate(180deg)}.go:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .in{display:flex;flex-direction:column;gap:8px;margin:10px 10px 0 0;animation:unfold .25s both}.in[hidden]{display:none}.in>*{border-top:1px solid var(--_line);padding-top:8px}
    .sum{display:flex;flex-direction:column;font-size:14px;line-height:1.35;font-weight:600}.s em{font-weight:500}.in .s{gap:12px;min-height:40px}.in .s ha-icon{--mdc-icon-size:20px}.end{justify-content:space-between}
    .stats{display:grid;gap:8px 4px;padding-top:4px}
    .st{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;min-height:44px;padding:4px 2px;border:0;border-radius:14px;background:none;color:var(--_text);font:inherit;font-size:14px;line-height:1.3;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .st ha-icon{--mdc-icon-size:20px}.st.on ha-icon{color:var(--_onI)}.st b{font-weight:700;white-space:nowrap}.st span{max-width:100%;font-size:12px;font-weight:500;color:var(--_muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .st.open{background:var(--_chip)}.st:focus-visible{outline:2px solid var(--_accent);outline-offset:-2px}
    .behind{margin-top:8px;border-top:1px solid var(--_line);padding-top:6px;font-size:14px;font-weight:500;max-height:300px;overflow-y:auto;animation:unfold .25s both}
    .what{display:flex;gap:8px;align-items:baseline;padding:4px 0}.what .m{font-size:13px}
    .row{display:flex;align-items:center;gap:12px;min-height:40px;min-width:0;border-radius:10px}.row ha-icon{--mdc-icon-size:18px;color:var(--_muted);flex:none}.row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.row .m{margin-left:auto;flex:none}
    /* Room for it: the line beside the greeting, and the unfolded parts side by side */
    @container (min-width:760px){.card.one{padding-left:26px}.t{display:flex;align-items:center;gap:20px}.t h1{flex:none;max-width:60%}.say{margin:2px 0 0;flex:none;max-width:45%}.t:has(.today){flex-wrap:wrap;row-gap:4px}.today{flex:1 0 100%;flex-direction:row;gap:20px;margin:0;min-width:0}.also span{-webkit-line-clamp:1}
    .in{flex-direction:row;align-items:flex-start;gap:32px;border-top:1px solid var(--_line);padding-top:10px;margin-right:14px}.in>*{flex:1 1 0;min-width:0;border-top:0;padding-top:0}}
    ${this._config.chips?.length && !this._config.chips_icons ? chipsCss() : ''}
    ${sentences}
    @container (min-width:1040px){.t:has(.today){flex-wrap:nowrap}.today{flex:0 1 auto;margin-top:2px;padding-left:20px;border-left:1px solid var(--_line)}}
    @keyframes unfold{from{opacity:0;transform:translateY(-6px)}}@media (prefers-reduced-motion:reduce){.in,.behind,.say,.today{animation:none}.go ha-icon{transition:none}}:host(.noanim) :is(.in,.behind,.say,.today){animation:none}`;
    return `.card{display:flex;align-items:center;gap:12px;padding:calc(12px * var(--ghs-pad, 1));border-radius:calc(var(--_r) - 2px)}
    .t{flex:1;min-width:0} h1{margin:0;font-size:20px;font-weight:700;line-height:1.2}
    .badges{display:flex;gap:6px}
    .badge{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:var(--_chip);box-shadow:var(--_ring);font-weight:700;font-size:14px}
    .badge ha-icon{--mdc-icon-size:18px}.badge.warn ha-icon{color:var(--_heatI)}.badge.ok ha-icon{color:var(--_okI)}
    /* Status chips: beside the title when there is room for all of them on one line, otherwise under it */
    ${this._config.chips?.length ? `.line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.line>.card{flex:1 1 300px;box-sizing:border-box}.line>.wrap{flex:1 1 auto;min-width:0;max-width:100%}${chipsCss()}` : ''}
    ${this._config.summary ? `:host{container-type:inline-size}.card{flex-wrap:wrap}.line>.card{flex:1 0 100%}
    .sum{flex:1 0 100%;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:0 20px;min-height:37px;margin-top:-2px;padding:4px 4px 0;border-top:1px solid var(--_line);font-size:14px;line-height:1.4;font-weight:500}
    ${sentences}
    /* Room for it: on the title's line */
    @container (min-width:900px){.card{flex-wrap:nowrap}.card>.t{flex:0 0 auto}.sum{order:1;flex:1 1 0;min-width:0;min-height:32px;margin:0 6px 0 10px;padding:0 0 0 20px;border-top:0;border-left:1px solid var(--_line)}.badges{order:2}}` : ''}`;
  }
  template() {
    const c = this._config;
    const home = press(() => runAction(this, this._hass, c.tap_action || { action: 'navigate', navigation_path: c.home_path || '/lovelace/0' }));
    /* In the capsule, the greeting only leads somewhere else: on the home page itself, a tap unfolds */
    if (this.whole) return this.capsule(c.tap_action || (c.home_path && c.home_path !== location.pathname) ? home : undefined);
    const badges = (c.badges || []).map((b, i) => {
      if (b.entity) {
        const st = this.st(b.entity);
        const warn = this.warns(b.entity);
        return html`<div class="badge press ${warn ? 'warn' : ''}" data-i=${i} tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${stateIcon(st, b.icon)}${b.show_state === false ? '' : stateLabel(this._hass, st)}</div>`;
      }
      const { n } = countMatching(this._hass, b);
      if (!n && b.hide_if_zero !== false) return '';
      return html`<div class="badge press ${b.color || 'warn'}" data-i=${i} tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${icon(b.icon || 'mdi:alert-circle-outline')}${n}</div>`;
    });
    const head = html`<div class="card">
      <div class="ic press" id="home" tabindex="0" role="button" aria-label=${t('Home page')} ${home}>${icon(c.icon || 'mdi:home')}</div>
      <div class="t"><div class="lbl m">${this.greeting()}</div><h1>${c.title || t('My home')}</h1></div>
      <div class="badges">${badges}</div>${this.sentences()}</div>`;
    return c.chips?.length ? html`<div class="line">${head}${chipsRow(this, c.chips)}</div>` : head;
  }
  getCardSize() { return 1; }
}

