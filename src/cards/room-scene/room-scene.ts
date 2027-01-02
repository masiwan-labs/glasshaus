import { html, nothing } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { safeCall } from '../../core/confirm.ts';
import { withoutRoom } from '../../core/device-names.ts';
import { domainOf } from '../../core/domain.ts';
import { B, E, F, find, G, LIST, N, SELECT, SPAN, T, X, opts, sel, areaOf, type EditorDef } from '../../core/editor.ts';
import { pct, plural, t } from '../../core/i18n.ts';
import { lightColor } from '../../core/light-color.ts';
import { press } from '../../core/lit.ts';
import { entIcon, icon, isActive, num } from '../../core/utils.ts';
import { openPopup } from '../../details/popup.ts';
import type { CardConfig, Hass } from '../../types.ts';
import { drawingOf, entitiesOf, sceneOf, type Kind, type Lamp, type Scene } from './devices.ts';
import { DRAWINGS } from './rooms.ts';
import type { K, Light } from './draw.ts';
/* ------------------------------------------------------------------ */
/* Drawn room: the room as a picture, lit by its real lamps            */
/* ------------------------------------------------------------------ */
/* devices.ts finds what the room has, rooms.ts draws it. The drawing is a picture with things to tap; for a keyboard or
   a screen reader, the same lamps and shutters are the round buttons below. */
const KINDS = opts([['ceiling', 'object|Ceiling light'], ['pendant', 'object|Pendant'], ['floor', 'object|Floor lamp'], ['table', 'object|Table or bedside lamp'], ['wall', 'object|Wall lamp or mirror'], ['strip', 'object|Light strip'], ['spot', 'object|Ceiling spot'],
  ['roller', 'object|Roller shutter'], ['curtain', 'object|Curtain'], ['window', 'object|Window sensor'], ['tv', 'object|Television'], ['speaker', 'object|Speaker'], ['radiator', 'object|Radiator'], ['ac', 'object|Air conditioner'], ['fan', 'object|Fan'],
  ['purifier', 'object|Air purifier'], ['hood', 'object|Cooker hood'], ['extractor', 'object|Extractor fan'], ['coffee', 'object|Coffee maker'], ['towel', 'object|Towel warmer'], ['robot', 'object|Robot vacuum'], ['hidden', 'object|Do not draw it']] satisfies [Kind, string][]);
const ROOM_OPTS = opts([['auto', 'Automatic (from the room\'s name)'], ['living', 'drawing|Living room'], ['kitchen', 'drawing|Kitchen'], ['bedroom', 'drawing|Bedroom'], ['bathroom', 'drawing|Bathroom'], ['garden', 'drawing|Outside'], ['plain', 'drawing|Any other room']]);
const LAMP_ICON: Record<Lamp, string> = { ceiling: 'mdi:ceiling-light-outline', pendant: 'mdi:ceiling-light-outline', floor: 'mdi:floor-lamp-outline', table: 'mdi:lamp-outline', wall: 'mdi:wall-sconce-flat-outline', strip: 'mdi:led-strip-variant', spot: 'mdi:light-recessed' };

const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (a: string, b: string, f: number) => `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * f).toString(16).padStart(2, '0')).join('')}`;
const LOST = ['unavailable', 'unknown'];
let count = 0;

export class GlassRoomSceneCard extends GlassBase {
  declare _uid: string;
  /** Every button is shown, past the first ones */
  declare _all: boolean | undefined;
  /** The devices of the room, looked up again when Home Assistant's registries, its entities or the settings change */
  declare _found: { key: unknown[]; scene: Scene } | undefined;
  /** Which way the button of several shutters went last, when none of them says where it is */
  declare _shut: boolean | undefined;
  /** How many buttons hold on one row */
  declare _fit: number | undefined;
  declare _resize: ResizeObserver | undefined;
  connectedCallback() {
    super.connectedCallback();
    this._resize ||= new ResizeObserver(([e]) => {
      const small = this._config?.compact, size = (small ? 40 : 46) + 8, fit = Math.max(3, Math.min(small ? 5 : 7, Math.floor((e.contentRect.width - (small ? 32 : 40) + 8) / size)));
      if (e.contentRect.width && fit !== this._fit) { this._fit = fit; this.redraw(); }
    });
    this._resize.observe(this);
  }
  disconnectedCallback() { super.disconnectedCallback(); this._resize?.disconnect(); }
  static getStubConfig(hass?: Hass) {
    const lit = hass && find(hass, (id) => domainOf(id) === 'light' && !!hass.areas?.[areaOf(hass, id) || '']);
    const areas = (lit || []).map((id) => areaOf(hass!, id)!);
    return { area: areas.find((a) => drawingOf(hass!.areas![a].name, hass!.areas![a].icon) === 'living') || areas[0] || '' };
  }
  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'scene-full', label: 'Full', config: { compact: false } },
        { id: 'scene-compact', label: 'Compact', config: { compact: true } },
      ],
      schema: [sel('area', { area: {} }), sel('drawing', SELECT(ROOM_OPTS)),
        LIST('devices', { entity: F('Device', { entity: {} }, { required: true }), as: F('Drawn as', SELECT(KINDS)) }, { label_field: 'entity', description_field: 'as' }),
        X('look', 'Look and controls', [G([B('compact'), B('show_buttons')]), G([B('show_window'), N('height', 150, 700, 10, 'px')])], 'mdi:tune-variant', true),
        X('content', 'Name and link', [T('name'), T('navigation_path'), T('back_path')], 'mdi:text-short'),
        X('sensors', 'Found automatically', [G([E('temperature', 'sensor', { device_class: 'temperature' }), E('humidity', 'sensor', { device_class: 'humidity' })]), sel('more_areas', { area: { multiple: true } })], 'mdi:magnify'), SPAN],
      toForm: (c) => ({ ...c, devices: (c.devices || []).map((d) => (typeof d === 'string' ? { entity: d } : d)) }),
      note: 'Pick the area: its lamps, shutters, television… take their place in the drawing, guessed from their names. Something is not right? Add the device to the list and say what it is.',
      labels: { area: 'Home Assistant area', drawing: 'Drawing', devices: 'Devices to correct, add or hide', compact: 'Compact version', show_buttons: 'Round buttons', show_window: 'The room has a window', back_path: 'Page opened by the arrow (e.g. /home/home)', more_areas: 'Other areas in the same room (open kitchen…)' },
    };
  }
  validate(c: CardConfig) {
    if (!c.area && !(c.devices || []).length) throw new Error(t('"{option}" is required', { option: 'area' }));
    if (c.devices !== undefined && !Array.isArray(c.devices)) throw new Error(t('"{option}" must be a list', { option: 'devices' }));
  }
  getCardSize() { return this._config?.compact ? 4 : 8; }
  scene(): Scene {
    const h = this._hass, key = [h.entities, h.devices, h.areas, this._config, Object.keys(h.states).length, this._config.devices?.length];
    if (!this._found || key.some((x, i) => x !== this._found!.key[i])) this._found = { key, scene: sceneOf(h, this._config) };
    return this._found.scene;
  }
  weather() { return Object.keys(this._hass.states).find((id) => domainOf(id) === 'weather'); }
  watched() { return this._hass ? [...entitiesOf(this.scene()), 'sun.sun', this.weather()!].filter(Boolean) : []; }
  shows(ids: string[]) { return entitiesOf(this.scene()).some((id) => ids.includes(id)); }
  needsRedraw(o: Hass, n: Hass) { return super.needsRedraw(o, n) || o.areas !== n.areas || o.entities !== n.entities || o.devices !== n.devices; }
  css() {
    const small = this._config.compact, px = Number(this._config.height) || (small ? 196 : 400);
    return `:host{display:block;container-type:inline-size}
    .card{position:relative;overflow:hidden;min-height:min(${px}px,${small ? 62 : 65}cqw);height:100%;padding:0;color:#fff;display:flex;flex-direction:column;justify-content:space-between;background:#141c36}
    svg.art{position:absolute;inset:0;width:100%;height:100%;display:block}
    .lt{transition:opacity .7s ease,fill .7s ease;pointer-events:none}svg ellipse.lt,svg path.lt{mix-blend-mode:screen}.hot .lt{pointer-events:auto;mix-blend-mode:normal}
    .hot{cursor:pointer;-webkit-tap-highlight-color:transparent}.hot.lost{opacity:.38}
    .slide{transition:transform 1.2s ease}
    .veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(8,13,30,.74),rgba(8,13,30,.34) 24%,transparent 52%,rgba(8,13,30,.52))}
    /* Small picture that opens a page: a tap anywhere on it opens the page, the round buttons act */
    .open{position:absolute;inset:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .top,.bot{position:relative;display:flex;align-items:center;gap:12px;padding:calc(${small ? 14 : 18}px * var(--ghs-pad, 1)) calc(${small ? 16 : 20}px * var(--ghs-pad, 1));pointer-events:none}.top>*,.bot>*{pointer-events:auto}
    .top>.deg{pointer-events:none}.top>.who{min-width:0}.bot{gap:8px;flex-wrap:wrap;${small ? 'padding-top:0;' : ''}}
    .big{font-size:${small ? 18 : 30}px;font-weight:800;line-height:1.1;letter-spacing:-.3px;text-shadow:0 1px 10px rgba(0,0,0,.35)}
    .sub{font-size:13px;font-weight:700;margin-top:4px;text-shadow:0 1px 3px rgba(8,13,30,.9),0 0 12px rgba(8,13,30,.8)}
    .rb{background:rgba(20,28,52,.46);border:1px solid rgba(255,255,255,.2);color:#fff;width:${small ? 40 : 46}px;height:${small ? 40 : 46}px;flex:none}
    .rb.on{background:#ffd28c;color:#1c1a22;border-color:transparent}.rb.lost{opacity:.65}.rb.more{font-size:14px;font-weight:700}
    .deg{margin-left:auto;text-align:right;white-space:nowrap}
    .steam path{animation:st 3.2s ease-in-out infinite alternate}.steam path:nth-child(2){animation-delay:-1.3s}@keyframes st{from{transform:translateY(5px);opacity:.3}to{transform:translateY(-5px);opacity:1}}
    .turn{animation:tu 2.4s linear infinite}@keyframes tu{to{transform:rotate(1turn)}}
    .blink,.notes{animation:bl 1.7s ease-in-out infinite alternate}@keyframes bl{from{opacity:.35}}
    .roam{animation:ro 9s ease-in-out infinite alternate}@keyframes ro{from{transform:translateX(var(--from))}to{transform:translateX(var(--to))}}
    :host(.off) svg *{animation-play-state:paused!important}`;
  }
  light(id: string): Light {
    const st = this.st(id), b = st?.attributes.brightness;
    return { id, on: st?.state === 'on', l: b == null ? 0.85 : Math.min(1, Number(b) / 255), c: `rgb(${(lightColor(st, 1) || [255, 196, 120]).join(',')})` };
  }
  gone(id: string) { const s = this.st(id)?.state; return !s || s === 'unavailable' || (domainOf(id) === 'light' && LOST.includes(s)) ? 'lost' : ''; }
  /* A device that no longer answers only opens its panel, on a long press */
  tap(id: string | undefined) { return this.press(id, !id || this.gone(id) ? { action: 'none' } : undefined, id ? undefined : { action: 'none' }); }
  /** Several shutters: all down if one is up, all up otherwise */
  allCovers(ids: string[]) {
    const up = ids.map((id) => this.st(id)).filter((s) => s && !LOST.includes(s.state));
    const close = up.length ? up.some((s) => (s!.attributes.current_position ?? (s!.state === 'closed' ? 0 : 100)) > 0) : !this._shut;
    this._shut = close;
    safeCall(this._hass, ['cover', close ? 'close_cover' : 'open_cover', { entity_id: ids }]);
  }
  buttons(s: Scene) {
    const room = this.roomName(), covers = s.bays.map((b) => b.id).filter(Boolean) as string[];
    const nameOf = (id: string) => withoutRoom(this.st(id)?.attributes.friendly_name || id, room);
    const one = (id: string, drawn?: string) => { const st = this.st(id), on = isActive(st); return html`<button class="rb ${on ? 'on' : ''} ${this.gone(id)}" title=${nameOf(id)} aria-label=${nameOf(id)} aria-pressed=${String(on)} ${this.tap(id)}>${entIcon(st, st?.attributes.icon || drawn, 21)}</button>`; };
    const list = [...s.groups.map((id) => one(id, 'mdi:lightbulb-group-outline')), ...s.lamps.map((x) => one(x.id, LAMP_ICON[x.as]))];
    if (covers.length === 1) list.push(one(covers[0]));
    else if (covers.length) {
      const on = covers.some((id) => isActive(this.st(id)));
      list.push(html`<button class="rb ${on ? 'on' : ''}" title=${t('All the shutters')} aria-label=${t('All the shutters')} aria-pressed=${String(on)} ${press(() => this.allCovers(covers), () => openPopup(this._hass, covers[0], this))}>${entIcon(this.st(covers[0]), undefined, 21)}</button>`);
    }
    const max = this._fit || (this._config.compact ? 5 : 7);
    if (this._all || list.length <= max) return list;
    const more = list.length - max + 1;
    return [...list.slice(0, max - 1), html`<button class="rb more" aria-label=${t('Show {n} more', { n: more })} @click=${() => { this._all = true; this.redraw(); }}>+${more}</button>`];
  }
  roomName(): string { const c = this._config; return c.name || this._hass.areas?.[c.area]?.name || ''; }
  template() {
    const c = this._config, s = this.scene(), uid = (this._uid ||= `rs${++count}`), area = this._hass.areas?.[c.area], name = this.roomName();
    const sky = this.st(this.weather())?.state || '', sun = this.st('sun.sun'), hour = new Date().getHours();
    const night = sun ? sun.state !== 'above_horizon' : hour < 7 || hour >= 20;
    const lit = s.lamps.map((x) => this.light(x.id)).filter((x) => x.on);
    const ambient = Math.min(1, lit.reduce((n, x) => n + x.l * 0.45, 0));
    const go = c.navigation_path ? this.press(undefined, { action: 'navigate', navigation_path: c.navigation_path }) : nothing;
    const k: K = {
      night, uid, rain: /rain|pour/.test(sky), cloudy: !!sky && !/clear|sunny|partly/.test(sky),
      lamp: (id) => this.light(id), st: (id) => this.st(id), on: (id) => isActive(this.st(id)), hot: (id) => this.tap(id), gone: (id) => this.gone(id),
      c: (day, dark = 0.55) => (night ? mix(mix(day, '#0d1430', Math.min(0.86, dark + 0.26 - ambient * 0.2)), '#d08a45', ambient * 0.15) : day),
    };
    const air = night ? ['#0a1230', '#1b2a5c', '#3d4f86'] : k.cloudy ? ['#7f92aa', '#a5b4c6', '#ced8e2'] : ['#4d8fd6', '#8cbde9', '#d8ebf7'];
    const draw = DRAWINGS[c.drawing as keyof typeof DRAWINGS] || DRAWINGS[drawingOf(name, area?.icon)];
    const number = (id: string | undefined, d: number) => { const v = this.st(id)?.state; return v && Number.isFinite(Number(v)) ? num(v, d) : ''; };
    const temp = number(s.temperature, 1), humidity = number(s.humidity, 0);
    return html`<div class="card">
      <svg class="art" viewBox="0 0 900 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
        <linearGradient id="${uid}sky" x2="0" y2="1"><stop stop-color=${air[0]}/><stop offset=".5" stop-color=${air[1]}/><stop offset="1" stop-color=${air[2]}/></linearGradient>
        <linearGradient id="${uid}wall" x2="0" y2="1"><stop stop-color="#000" stop-opacity=".24"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>
        <linearGradient id="${uid}floor" x2="0" y2="1"><stop stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".02"/></linearGradient>
        <linearGradient id="${uid}film" x2="0" y2="1"><stop stop-color="#31467f"/><stop offset="1" stop-color="#f0a877"/></linearGradient>
        <linearGradient id="${uid}mirror" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
        ${draw(k, s, c.show_window !== false)}</svg><div class="veil"></div>${c.compact && c.navigation_path ? html`<div class="open" ${go}></div>` : nothing}
      <div class="top">${c.back_path ? html`<button class="rb" aria-label=${t('Back')} ${this.press(undefined, { action: 'navigate', navigation_path: c.back_path })}>${icon('mdi:chevron-left')}</button>` : nothing}
        <div class="who ${c.navigation_path ? 'press' : ''}" tabindex=${c.navigation_path ? 0 : nothing} role=${c.navigation_path ? 'button' : nothing} ${go}><div class="big">${name}</div>
          ${s.lamps.length ? html`<div class="sub">${lit.length ? plural(lit.length, '{n} light on', '{n} lights on') : t('Lights off')}</div>` : nothing}</div>
        ${temp || humidity ? html`<div class="deg"><div class="big">${temp ? `${temp}°` : pct(humidity)}</div>${temp && humidity ? html`<div class="sub">${pct(humidity)}</div>` : nothing}</div>` : nothing}</div>
      ${c.show_buttons === false ? nothing : html`<div class="bot">${this.buttons(s)}</div>`}</div>`;
  }
}
