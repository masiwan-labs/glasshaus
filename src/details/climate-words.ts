import { t } from '../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* Modes and presets of the heating, in words                          */
/* ------------------------------------------------------------------ */
export const HVAC_MODES: Record<string, [string, string]> = { off: ['Off', 'mdi:power'], heat: ['Heat', 'mdi:fire'], cool: ['hvac|Cool', 'mdi:snowflake'], heat_cool: ['Auto', 'mdi:sun-snowflake-variant'], auto: ['Auto', 'mdi:thermostat-auto'], dry: ['moisture|Dry', 'mdi:water-percent'], fan_only: ['Ventilation', 'mdi:fan'] };
export const PRESETS: Record<string, string> = { eco: 'Eco', comfort: 'Comfort', away: 'Away', sleep: 'Night', boost: 'Boost', home: 'My home', none: 'None', activity: 'Activity' };
export const presetText = (m: string): string => (PRESETS[m] ? t(PRESETS[m]) : m);
