import { GlassBase } from '../../core/base.ts';
import { ACTIONS, B, E, G, N, SPAN, T, X, type EditorDef } from '../../core/editor.ts';
import { html, svg } from 'lit';
import { icon } from '../../core/utils.ts';
import { locale, pct, t } from '../../core/i18n.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Energy flow (glasshaus-energy-flow-card)                            */
/* ------------------------------------------------------------------ */
/* Solar, grid, battery and home in four glass bubbles, linked by thin lines where small dots
   travel slowly in the direction of the power. Signs follow Home Assistant's energy dashboard:
   grid > 0 = taken from the grid, battery > 0 = the battery discharges. Two-sensor setups
   (grid_import / grid_export, battery_charge / battery_discharge) and inverted signs are supported.
   Home: its own sensor, or worked out from the others. Tapping a bubble opens its details panel. */

/** Power of a sensor in W (kW and MW converted); null when unknown */
export const watts = (hass: Hass | undefined, id: string | undefined): number | null => {
  const st = id && hass ? hass.states[id] : undefined;
  if (!st) return null;
  const v = Number(st.state);
  if (!Number.isFinite(v)) return null;
  const unit = String(st.attributes.unit_of_measurement || 'W').toLowerCase();
  return v * (unit === 'kw' ? 1e3 : unit === 'mw' ? 1e6 : 1);
};

/** "640 W", "2.8 kW" in the user's language */
export const powerText = (w: number): string => {
  const a = Math.abs(w);
  if (a < 1000) return `${Math.round(a).toLocaleString(locale())} W`;
  return `${(a / 1000).toLocaleString(locale(), { maximumFractionDigits: a < 10e3 ? 1 : 0 })} kW`;
};

export interface Powers { solar: number; grid: number; battery: number; home: number }
export interface Flows { solarHome: number; solarBattery: number; solarGrid: number; gridHome: number; gridBattery: number; batteryHome: number; batteryGrid: number }

/** Splits the power between the seven possible paths (solar first, then battery, then grid) */
export const flows = ({ solar, grid, battery, home }: Powers): Flows => {
  const pos = (x: number) => Math.max(0, x);
  const imp = pos(grid); const exp = pos(-grid);
  const dis = pos(battery); const chg = pos(-battery);
  const solarGrid = Math.min(exp, solar);
  const solarBattery = Math.min(chg, solar - solarGrid);
  const solarHome = Math.min(pos(solar - solarGrid - solarBattery), home);
  const gridBattery = pos(chg - solarBattery);
  const batteryGrid = pos(exp - solarGrid);
  const batteryHome = pos(dis - batteryGrid);
  const gridHome = pos(imp - gridBattery);
  return { solarHome, solarBattery, solarGrid, gridHome, gridBattery, batteryHome, batteryGrid };
};

/* Bubble centres in the 300 × 280 drawing (bubble radius R), and the lines between them (from → to):
   straight between opposite bubbles, a curve bowing towards the corner between neighbours */
const W = 300; const H = 280; const R = 33; const NAME = 22;
const AT: Record<string, [number, number]> = { solar: [150, 58], grid: [40, 140], home: [260, 140], battery: [150, 222] };
const edge = ([x, y]: [number, number], [tx, ty]: [number, number]): string => {
  const d = Math.hypot(tx - x, ty - y) || 1;
  return `${(x + ((tx - x) / d) * R).toFixed(1)} ${(y + ((ty - y) / d) * R).toFixed(1)}`;
};
const line = (a: string, b: string): string => `M${edge(AT[a], AT[b])} L${edge(AT[b], AT[a])}`;
const curve = (a: string, b: string): string => {
  const A = AT[a]; const B = AT[b];
  const k: [number, number] = A[0] === 150 ? [B[0], A[1]] : [A[0], B[1]];
  /* Going down from the grid or the home, the line starts under the name written there */
  const end = (p: [number, number]) => edge(p[0] === k[0] && k[1] > p[1] ? [p[0], p[1] + NAME] : p, k);
  return `M${end(A)} Q${k[0]} ${k[1]} ${end(B)}`;
};
const PATHS: Record<string, string> = {
  solarHome: curve('solar', 'home'), solarGrid: curve('solar', 'grid'), solarBattery: line('solar', 'battery'),
  gridHome: line('grid', 'home'), gridBattery: curve('grid', 'battery'), batteryHome: curve('battery', 'home'), batteryGrid: curve('battery', 'grid'),
};
/* Battery icon by tens of percent (0 % … 100 %) */
const BATTERY_ICONS = ['mdi:battery-outline', 'mdi:battery-10', 'mdi:battery-20', 'mdi:battery-30', 'mdi:battery-40', 'mdi:battery-50',
  'mdi:battery-60', 'mdi:battery-70', 'mdi:battery-80', 'mdi:battery-90', 'mdi:battery'];
/* Colour of each path: the colour of where the energy comes from */
const FROM: Record<keyof Flows, 'solar' | 'grid' | 'battery'> = {
  solarHome: 'solar', solarGrid: 'solar', solarBattery: 'solar', gridHome: 'grid', gridBattery: 'grid', batteryHome: 'battery', batteryGrid: 'battery',
};

export class GlasshausEnergyFlowCard extends GlassBase {
  /* Configuration offered when the card is added from Home Assistant: the power sensors whose names fit */
  static getStubConfig(hass?: Hass): CardConfig {
    const power = hass ? Object.keys(hass.states).filter((id) => id.startsWith('sensor.') && hass.states[id].attributes.device_class === 'power') : [];
    const pick = (re: RegExp) => power.find((id) => re.test(id));
    const out: CardConfig = { solar: pick(/solar|pv|photovolta/) || 'sensor.solar_power', grid: pick(/grid|meter|linky/) || 'sensor.grid_power' };
    const bat = pick(/batter/);
    if (bat) out.battery = bat;
    return out;
  }

  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'energy-ring', label: 'With self-sufficiency', config: { show_self_sufficiency: true } },
        { id: 'energy-flows', label: 'Flows only', config: { show_self_sufficiency: false } },
      ],
      schema: [T('title'),
        E('solar', 'sensor'),
        G([E('grid', 'sensor'), B('invert_grid')]),
        G([E('battery', 'sensor'), B('invert_battery')]), E('battery_level', 'sensor'),
        E('home', 'sensor'),
        X('two_sensors', 'Separate sensors (one per direction)', [G([E('grid_import', 'sensor'), E('grid_export', 'sensor')]),
          G([E('battery_discharge', 'sensor'), E('battery_charge', 'sensor')])], 'mdi:swap-horizontal'),
        X('display', 'Display', [G([N('idle_below', 0, 500, 5, 'W'), B('show_self_sufficiency')])], 'mdi:tune-variant'),
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
      labels: {
        solar: 'Solar power', grid: 'Grid power (+ taken, − sent)', invert_grid: 'Inverted grid sign',
        battery: 'Battery power (+ discharging, − charging)', invert_battery: 'Inverted battery sign', battery_level: 'Battery level (%)',
        home: 'Home consumption (worked out if empty)', grid_import: 'Taken from the grid', grid_export: 'sensor|Sent to the grid',
        battery_discharge: 'Battery discharging', battery_charge: 'Battery charging',
        idle_below: 'Ignore flows below', show_self_sufficiency: 'Show self-sufficiency',
      },
    };
  }

  validate(c: CardConfig) {
    if (!c.solar && !c.grid && !c.grid_import && !c.battery && !c.battery_discharge) {
      throw new Error(t('"{option}" is required', { option: 'solar / grid' }));
    }
  }

  watched() {
    const c = this._config;
    return [c.solar, c.grid, c.grid_import, c.grid_export, c.battery, c.battery_charge, c.battery_discharge, c.battery_level, c.home].filter(Boolean);
  }

  /** Signed power of one side: one signed sensor, or two positive sensors (in − out) */
  signed(one: string | undefined, invert: boolean | undefined, inId: string | undefined, outId: string | undefined): number | null {
    if (one) { const v = watts(this._hass, one); return v == null ? null : invert ? -v : v; }
    const a = watts(this._hass, inId); const b = watts(this._hass, outId);
    if (a == null && b == null) return null;
    return Math.abs(a || 0) - Math.abs(b || 0);
  }

  powers() {
    const c = this._config;
    const solar = c.solar ? Math.max(0, watts(this._hass, c.solar) ?? 0) : null;
    const grid = this.signed(c.grid, c.invert_grid, c.grid_import, c.grid_export);
    const battery = this.signed(c.battery, c.invert_battery, c.battery_discharge, c.battery_charge);
    const sum = Math.max(0, (solar || 0) + (grid || 0) + (battery || 0));
    const home = c.home ? Math.max(0, watts(this._hass, c.home) ?? sum) : sum;
    return { solar, grid, battery, home };
  }

  /** Height of the drawing: shorter without a battery (its row at the bottom goes away) */
  boxH(): number { const c = this._config; return c.battery || c.battery_discharge || c.battery_charge ? H : 200; }

  css() {
    return `.card{padding:calc(16px * var(--ghs-pad, 1)) calc(16px * var(--ghs-pad, 1)) calc(14px * var(--ghs-pad, 1))}
    .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:0 2px}
    .ss{text-align:right}.ss b{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}
    .box{position:relative;width:100%;max-width:340px;margin:0 auto;aspect-ratio:${W}/${this.boxH()}}
    .box>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .ln{fill:none;stroke:var(--_line);stroke-width:1.5;stroke-linecap:round}
    .fl{fill:none;stroke-width:3.2;stroke-linecap:round;stroke-dasharray:0 22;opacity:.85;
      animation:gh-flow var(--d,4s) linear infinite}
    .solar{--c:var(--_onI)}.grid{--c:var(--_coolI)}.battery{--c:var(--_okI)}.home{--c:var(--_accent)}
    .fl.solar,.fl.grid,.fl.battery{stroke:var(--c)}
    .tint.solar,.tint.grid,.tint.battery{stroke:var(--c)}
    .tint{fill:none;stroke-width:1.5;stroke-linecap:round;opacity:.28}
    .n{position:absolute;width:${((2 * R) / W) * 100}%;aspect-ratio:1;transform:translate(-50%,-50%)}
    .b{width:100%;height:100%;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;
      background:var(--_chip);border:1px solid var(--_line);box-shadow:inset 0 1px 0 var(--_hl);transition:border-color .4s,box-shadow .4s}
    .b ha-icon{--mdc-icon-size:20px;color:var(--_muted);transition:color .4s}
    .n.on .b{border-color:color-mix(in srgb,var(--c) 55%,transparent);box-shadow:inset 0 1px 0 var(--_hl),0 0 20px -8px var(--c)}
    .n.on .b ha-icon{color:var(--c)}
    .v{font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.2px}
    .n .lbl{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);white-space:nowrap}
    .n.solar .lbl{top:auto;bottom:calc(100% + 4px)}
    .lvl{font-size:11px;font-weight:700;color:var(--_muted);font-variant-numeric:tabular-nums}
    @keyframes gh-flow{to{stroke-dashoffset:-22}}`;
  }

  template() {
    const c = this._config;
    const p = this.powers();
    const idle = c.idle_below ?? 10;
    const f = flows({ solar: p.solar || 0, grid: p.grid || 0, battery: p.battery || 0, home: p.home });
    const has = { solar: p.solar != null, grid: p.grid != null, battery: p.battery != null, home: true };
    /* A slow dot speed: from about 9 s per step at low power down to 3 s at 5 kW and above */
    const dur = (w: number) => `${(9 - 6 * Math.min(1, w / 5000)).toFixed(2)}s`;
    const lines = (Object.keys(PATHS) as (keyof Flows)[]).filter((k) => {
      const [a, b] = k.replace(/([A-Z])/, ' $1').toLowerCase().split(' ');
      return has[a] && has[b];
    });
    const active = (k: keyof Flows) => f[k] >= idle;
    const draw = svg`${lines.filter((k) => k !== 'batteryGrid').map((k) => svg`<path class="ln" d=${PATHS[k]}/>`)}
      ${lines.filter(active).map((k) => svg`<path class="tint ${FROM[k]}" d=${PATHS[k]}/><path class="fl ${FROM[k]}" style=${`--d:${dur(f[k])}`} d=${PATHS[k]}/>`)}`;

    const level = c.battery_level ? Number(this.st(c.battery_level)?.state) : NaN;
    const batIcon = Number.isFinite(level) ? BATTERY_ICONS[Math.max(0, Math.min(10, Math.round(level / 10)))] : 'mdi:battery-outline';
    const gridV = p.grid || 0; const batV = p.battery || 0;
    const node = (key: string, ico: string, label: string, value: number, on: boolean, entity: string | undefined, extra: unknown = '') => {
      const [x, y] = AT[key];
      const body = html`<div class="b">${icon(ico)}<div class="v">${powerText(value)}</div>${extra}</div><div class="lbl m">${label}</div>`;
      const style = `left:${(x / W) * 100}%;top:${(y / this.boxH()) * 100}%`;
      return entity
        ? html`<div class="n ${key}${on ? ' on' : ''} press" style=${style} tabindex="0" role="button" ${this.press(entity, c.tap_action, c.hold_action, { action: 'more-info' })}>${body}</div>`
        : html`<div class="n ${key}${on ? ' on' : ''}" style=${style}>${body}</div>`;
    };
    const gridLabel = gridV <= -idle ? t('Sent to the grid') : gridV >= idle ? t('From the grid') : t('energy|Grid');
    const batLabel = batV <= -idle ? t('Charging') : batV >= idle ? t('Discharging') : t('Battery');
    const nodes = [
      has.solar ? node('solar', 'mdi:solar-power-variant', t('Solar'), p.solar!, p.solar! >= idle, c.solar) : '',
      has.grid ? node('grid', 'mdi:transmission-tower', gridLabel, gridV, Math.abs(gridV) >= idle, c.grid || c.grid_import || c.grid_export) : '',
      has.battery ? node('battery', batIcon, batLabel, batV, Math.abs(batV) >= idle, c.battery || c.battery_discharge || c.battery_charge,
        Number.isFinite(level) ? html`<div class="lvl">${pct(Math.round(level))}</div>` : '') : '',
      node('home', 'mdi:home-variant-outline', t('energy|Home'), p.home, p.home >= idle, c.home),
    ];
    const selfSuff = p.home >= idle ? Math.round((1 - Math.min(p.home, f.gridHome) / p.home) * 100) : null;
    const showSS = c.show_self_sufficiency !== false && (has.solar || has.battery) && selfSuff != null;
    return html`<div class="card"><div class="hd"><div><div class="lbl m">${t('Live power')}</div><div class="name">${c.title || t('energy|Energy')}</div></div>
      ${showSS ? html`<div class="ss"><div class="lbl m">${t('Self-sufficiency')}</div><b>${pct(selfSuff)}</b></div>` : ''}</div>
      <div class="box"><svg viewBox=${`0 0 ${W} ${this.boxH()}`} aria-hidden="true">${draw}</svg>${nodes}</div></div>`;
  }

  getCardSize() { return 5; }
}
