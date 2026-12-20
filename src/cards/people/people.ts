import { GlassBase } from '../../core/base.ts';
import { ACTION_FIELDS, B, F, LIST, SPAN, T, asCompact, asObjects, dcOf, deviceOf, find, onDevice, type EditorDef } from '../../core/editor.ts';
import { html, svg } from 'lit';
import { domainOf, icon, num, runAction } from '../../core/utils.ts';
import { press } from '../../core/lit.ts';
import { pct, plural, t } from '../../core/i18n.ts';
import type { CardConfig, Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* People (glasshaus-people-card)                                      */
/* ------------------------------------------------------------------ */
/* Who is home: a glass avatar per person (their Home Assistant picture, or their initial),
 * their zone, how long they have been there, their phone battery and, with the Proximity
 * integration, their distance from home. Without "entities", every person.* entity is shown.
 * The phone battery is found on its own (the phone of the person's tracker); "battery" sets it by hand.
 * One micro-animation only: the ring lights up softly when someone arrives home. */

/** A person of the card, as written in its configuration */
interface Person { entity: string; name?: string; battery?: string; distance?: string; tap_action?: any; hold_action?: any }

/* Zone icon when the zone has none of its own (Home Assistant gives every zone mdi:map-marker) */
const ZONE_GUESS: [RegExp, string][] = [
  [/work|office|bureau|travail|boulot/i, 'mdi:briefcase-outline'], [/school|[ée]cole|coll[èe]ge|lyc[ée]e|universit/i, 'mdi:school-outline'],
  [/gym|sport|salle/i, 'mdi:dumbbell'], [/shop|store|magasin|courses|supermarch/i, 'mdi:cart-outline'],
];
const DIRECTION: Record<string, string> = { towards: 'heading home', away_from: 'moving away' };

/** "for 25 min", "for 3 h", "for 2 days": how long someone has been where they are */
export const sinceText = (iso: string | undefined, now = Date.now()): string => {
  const min = Math.floor((now - Date.parse(iso || '')) / 60e3);
  if (!Number.isFinite(min)) return '';
  if (min < 1) return t('just now');
  if (min < 60) return t('for {n} min', { n: min });
  if (min < 24 * 60) return t('for {n} h', { n: Math.floor(min / 60) });
  const d = Math.floor(min / 1440);
  return plural(d, 'for {n} day', 'for {n} days');
};

export class GlasshausPeopleCard extends GlassBase {
  declare _tick: ReturnType<typeof setInterval>;
  /* Configuration offered when the card is added from Home Assistant: everyone */
  static getStubConfig(): CardConfig { return {}; }
  static columnCount = 6;

  /* Visual editor */
  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'people-list', label: 'List', config: { compact: false } },
        { id: 'people-compact', label: 'Side by side', config: { compact: true } },
      ],
      schema: [T('title'), B('compact'),
        LIST('entities', {
          entity: F('Person', { entity: { domain: 'person' } }, { required: true }),
          name: F('Name', { text: {} }),
          battery: F('Phone battery (found automatically)', { entity: { domain: 'sensor', device_class: 'battery' } }),
          distance: F('Distance from home (Proximity)', { entity: { domain: 'sensor', device_class: 'distance' } }),
          ...ACTION_FIELDS,
        }, { label_field: 'name', description_field: 'entity' }), SPAN],
      toForm: (c) => ({ ...c, entities: asObjects(c.entities) }),
      fromForm: (v) => ({ ...v, entities: asCompact(v.entities) }),
      note: 'Leave the list empty to show everyone. The phone battery is found automatically when the phone is the person\'s tracker.',
      labels: { entities: 'People (everyone if empty)', compact: 'Avatars side by side' },
    };
  }

  validate(c: CardConfig) {
    if (c.entities !== undefined && !Array.isArray(c.entities)) throw new Error(t('"{option}" must be a list', { option: 'entities' }));
    (c.entities || []).forEach((p, i) => {
      const id = typeof p === 'string' ? p : p && p.entity;
      if (!id) throw new Error(t('Person {n}: "entity" is required', { n: i + 1 }));
    });
  }
  connectedCallback() { super.connectedCallback(); clearInterval(this._tick); this._tick = setInterval(() => this.redraw(), 60e3); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); }

  people(): Person[] {
    const list = this._config.entities;
    if (list && list.length) return list.map((p) => (typeof p === 'string' ? { entity: p } : p));
    return Object.keys(this._hass.states).filter((id) => domainOf(id) === 'person').sort().map((entity) => ({ entity }));
  }
  /* The phone battery: the "battery" option, or the battery sensor of the person's tracker (same device,
     or the Companion app's sensor.<phone>_battery_level) */
  battery(p: Person, st: HassEntity | undefined): string | undefined {
    if (p.battery) return p.battery;
    const hass = this._hass;
    const sources: string[] = [].concat(st && st.attributes.source || [], st && st.attributes.device_trackers || []);
    for (const src of sources) {
      const dev = deviceOf(hass, src);
      const same = dev ? find(hass, (id) => domainOf(id) === 'sensor' && dcOf(hass, id) === 'battery' && onDevice(hass, dev)(id))[0] : undefined;
      if (same) return same;
      const obj = String(src).split('.')[1];
      const named = [`sensor.${obj}_battery_level`, `sensor.${obj}_battery`].find((id) => hass.states[id]);
      if (named) return named;
    }
    return undefined;
  }
  /* Charging: the Companion app's sibling sensor (…_battery_state) or binary sensor (…_is_charging) */
  charging(battery: string | undefined): boolean {
    if (!battery) return false;
    const base = battery.split('.')[1].replace(/_battery(_level)?$/, '');
    const state = this.st(`sensor.${base}_battery_state`);
    const plugged = this.st(`binary_sensor.${base}_is_charging`);
    return (!!state && /^(charging|full)$/i.test(state.state)) || (!!plugged && plugged.state === 'on');
  }
  related(p: Person): string[] {
    const bat = this.battery(p, this.st(p.entity));
    const base = bat && bat.split('.')[1].replace(/_battery(_level)?$/, '');
    return [p.entity, bat, base && `sensor.${base}_battery_state`, base && `binary_sensor.${base}_is_charging`,
      p.distance, p.distance && p.distance.replace(/_distance$/, '_direction_of_travel')].filter(Boolean) as string[];
  }
  watched() { return this.people().flatMap((p) => this.related(p)); }

  /* Zone of a person: its name and icon. Home, Away, or the zone's own name ("Work"). */
  zone(st: HassEntity): { text: string; icon: string; kind: 'home' | 'zone' | 'away' | 'unknown' } {
    const s = st.state;
    if (s === 'home') return { text: t('Home'), icon: 'mdi:home', kind: 'home' };
    if (s === 'not_home') return { text: t('Away'), icon: 'mdi:map-marker-outline', kind: 'away' };
    if (s === 'unknown' || s === 'unavailable') return { text: t('Unknown'), icon: 'mdi:help', kind: 'unknown' };
    const z = Object.values(this._hass.states).find((x) => domainOf(x.entity_id) === 'zone' && x.attributes.friendly_name === s);
    const own = z && z.attributes.icon && z.attributes.icon !== 'mdi:map-marker' ? z.attributes.icon : undefined;
    const guess = ZONE_GUESS.find(([re]) => re.test(s));
    return { text: s, icon: own || (guess ? guess[1] : 'mdi:map-marker'), kind: 'zone' };
  }

  css() {
    const compact = !!this._config.compact;
    return `.card{padding:14px 14px ${compact ? '16px' : '6px'}}
    .hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 2px 8px}
    .hd .lbl{white-space:nowrap}
    .row{display:flex;align-items:center;gap:12px;padding:10px 2px;border-radius:18px}
    .row+.row{border-top:1px solid var(--_stroke);border-radius:0}
    .t{min-width:0;flex:1}
    .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
    .sub b{font-weight:700;color:var(--_text)}
    .av{--_ring:var(--_stroke);position:relative;width:46px;height:46px;flex:none;border-radius:50%;padding:2px;
      border:2px solid var(--_ring);transition:border-color .5s}
    .av.home{--_ring:var(--_okI)}.av.zone{--_ring:var(--_accent)}
    .av .in{width:100%;height:100%;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;
      background:var(--_chip);font-size:16px;font-weight:800;letter-spacing:-.3px;color:var(--_text)}
    .av img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;transition:filter .5s}
    .av.away img,.av.unknown img{filter:grayscale(.7)}
    .av.away .in,.av.unknown .in{color:var(--_muted)}
    .bdg{position:absolute;right:-6px;bottom:-5px;width:19px;height:19px;border-radius:50%;display:flex;align-items:center;justify-content:center;
      background:var(--_ring);box-shadow:0 2px 6px var(--_shadow)}
    .av.away .bdg,.av.unknown .bdg{background:var(--_glass);border:1px solid var(--_stroke)}
    .bdg ha-icon{--mdc-icon-size:11px;color:var(--_accentT)}
    .av.away .bdg ha-icon,.av.unknown .bdg ha-icon{color:var(--_muted)}
    .av.arrive::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid var(--_ring);animation:gh-arrive 1.6s cubic-bezier(.2,.8,.2,1) both;pointer-events:none}
    @keyframes gh-arrive{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.35)}}
    .bat{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--_muted);flex:none}
    .bat svg{display:block}.bat .lvl{transition:width .6s ease}
    .bat.low{color:var(--_heatI)}
    .bat.chg{color:var(--_okI)}
    .grid{display:flex;flex-wrap:wrap;justify-content:space-around;gap:14px 8px;padding-top:4px}
    .p{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;min-width:72px;max-width:110px;flex:1 1 0;padding:4px 2px;border-radius:18px}
    .p .av{width:58px;height:58px}.p .av .in{font-size:21px}
    .p .name{font-size:14px;max-width:100%}
    .p .sub{font-size:11.5px;max-width:100%;margin-top:-4px}
    .p .bat{font-size:11px;margin-top:-2px}
    .empty{padding:12px 2px 16px}`;
  }

  /* A small drawn battery: its fill follows the level, a bolt when charging */
  batteryIcon(level: number, charging: boolean) {
    const w = Math.max(1.5, Math.round((Math.min(100, Math.max(0, level)) / 100) * 13 * 10) / 10);
    return html`<svg viewBox="0 0 22 12" width="20" height="11" aria-hidden="true">${svg`
      <rect x=".75" y=".75" width="17.5" height="10.5" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.5"/>
      <rect x="19.5" y="4" width="1.75" height="4" rx=".8" fill="currentColor" fill-opacity=".55"/>
      <rect class="lvl" x="2.75" y="2.75" height="6.5" rx="1.5" fill="currentColor" fill-opacity=${charging ? '.35' : '1'} width=${w}/>
      ${charging ? svg`<path d="M11 1.2 6.6 6.7h3.1L8.4 10.8l4.6-6h-3.1z" fill="currentColor"/>` : ''}`}</svg>`;
  }
  batteryBlock(p: Person, st: HassEntity) {
    const id = this.battery(p, st);
    const b = this.st(id);
    const level = b ? Number(b.state) : NaN;
    if (!Number.isFinite(level)) return '';
    const chg = this.charging(id);
    const low = !chg && level <= 20;
    return html`<span class="bat${low ? ' low' : ''}${chg ? ' chg' : ''}" title=${chg ? t('Charging') : t('Phone battery')}
      aria-label=${`${t('Phone battery')} ${pct(Math.round(level))}${chg ? `, ${t('Charging')}` : ''}`}>${this.batteryIcon(level, chg)}${pct(Math.round(level))}</span>`;
  }
  /* Away with a Proximity sensor: "12 km · heading home" */
  distanceText(p: Person, st: HassEntity): string {
    if (!p.distance || st.state === 'home') return '';
    const d = this.st(p.distance);
    if (!d || Number.isNaN(Number(d.state))) return '';
    let v = Number(d.state); let unit = d.attributes.unit_of_measurement || 'km';
    if (unit === 'm' && v >= 1000) { v /= 1000; unit = 'km'; }
    const dir = this.st(p.distance.replace(/_distance$/, '_direction_of_travel'));
    const way = dir && DIRECTION[dir.state] ? ` · ${t(DIRECTION[dir.state])}` : '';
    return `${num(v, v < 10 && unit === 'km' ? 1 : 0)} ${unit}${way}`;
  }
  avatar(p: Person, st: HassEntity, kind: string, zoneIcon: string, name: string) {
    const pic = st.attributes.entity_picture;
    const arrive = this._chg && this._chg.has(p.entity) && st.state === 'home' ? ' arrive' : '';
    const initial = Array.from(name.trim())[0] || '?';
    return html`<div class="av ${kind}${arrive}"><div class="in">${pic ? html`<img src=${pic} alt="" loading="lazy">` : initial.toUpperCase()}</div>
      <div class="bdg">${icon(zoneIcon)}</div></div>`;
  }

  template() {
    const c = this._config;
    const people = this.people();
    const compact = !!c.compact;
    const items = people.map((p) => {
      const st = this.st(p.entity);
      const tap = () => runAction(this, this._hass, p.tap_action || c.tap_action || { action: 'more-info' }, p.entity);
      const hold = () => runAction(this, this._hass, p.hold_action || c.hold_action || { action: 'more-info' }, p.entity);
      if (!st) {
        return html`<div class=${compact ? 'p' : 'row'}><div class="av unknown"><div class="in">?</div></div>
          <div class="t"><div class="name">${p.name || p.entity}</div><div class="lbl m sub">${t('Entity not found')}</div></div></div>`;
      }
      const name = p.name || st.attributes.friendly_name || p.entity;
      const z = this.zone(st);
      const since = sinceText(st.last_changed);
      const dist = this.distanceText(p, st);
      const label = `${name}, ${z.text}${since ? `, ${since}` : ''}`;
      if (compact) {
        return html`<div class="p press" tabindex="0" role="button" aria-label=${label} ${press(tap, hold)}>
          ${this.avatar(p, st, z.kind, z.icon, name)}<div class="name">${name}</div>
          <div class="lbl m sub">${z.text}</div>${this.batteryBlock(p, st)}</div>`;
      }
      return html`<div class="row press" tabindex="0" role="button" aria-label=${label} ${press(tap, hold)}>
        ${this.avatar(p, st, z.kind, z.icon, name)}
        <div class="t"><div class="name">${name}</div>
          <div class="lbl m sub"><b>${z.text}</b>${dist ? ` · ${dist}` : since ? ` · ${since}` : ''}</div></div>
        ${this.batteryBlock(p, st)}</div>`;
    });
    const known = people.map((p) => this.st(p.entity)).filter(Boolean) as HassEntity[];
    const home = known.filter((s) => s.state === 'home').length;
    const summary = !known.length ? '' : home === known.length ? (known.length === 1 ? t('Home') : t("Everyone's home"))
      : home === 0 ? t('Nobody home') : t('{n} of {total} home', { n: home, total: known.length });
    const title = c.title ?? t('People');
    return html`<div class="card">${title || summary ? html`<div class="hd"><div class="name">${title}</div><div class="lbl m">${summary}</div></div>` : ''}
      ${people.length ? html`<div class=${compact ? 'grid' : 'list'}>${items}</div>` : html`<div class="lbl m empty">${t('No person in Home Assistant yet.')}</div>`}</div>`;
  }
  getCardSize() { return this._config.compact ? 3 : 1 + this.people().length; }
}
