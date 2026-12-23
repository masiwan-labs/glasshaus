import { mainEntity, type Appliance } from './appliances.ts';
import { t } from './i18n.ts';
import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* "Notify me when it's done"                                          */
/* ------------------------------------------------------------------ */
/* Asked from an appliance, kept and sent by the Glasshaus integration (custom_components/glasshaus/reminders.py), so the
   notification reaches the person's phone even with the page closed. Without the integration, nothing is offered. */

let waiting: Set<string> = new Set();
let available = false;
let asked: unknown; // the connection already subscribed to
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((fn) => fn());

/** Follows this person's pending reminders (once per connection) */
export const followReminders = (hass: Hass): void => {
  if (!hass.connection || asked === hass.connection) return;
  asked = hass.connection;
  hass.connection.subscribeMessage<{ entities?: string[]; all?: boolean }>((msg) => {
    if (!Array.isArray(msg?.entities)) return;
    available = !msg.all; waiting = new Set(msg.entities); tell();
  }, { type: 'glasshaus/reminders/subscribe' }).catch(() => { available = false; });
};
export const onReminders = (fn: () => void): (() => void) => { listeners.add(fn); return () => listeners.delete(fn); };
/** Can reminders be asked for? (the integration answered, and this person isn't already told of every machine: panel, For me) */
export const remindersAvailable = (): boolean => available;
export const isWaiting = (a: Appliance): boolean => waiting.has(mainEntity(a));

/** Asks for the reminder, or takes it back. The change shows at once; Home Assistant confirms it. */
export const setReminder = async (hass: Hass, a: Appliance, on: boolean): Promise<void> => {
  const id = mainEntity(a);
  if (on) waiting.add(id); else waiting.delete(id);
  tell();
  try {
    await hass.callWS({
      type: 'glasshaus/reminders/set', entity_id: id, on,
      ...(on ? { title: a.name, message: t('{name}: it\'s done.', { name: a.name }) } : {}),
      ...(on && !a.state && a.power ? { threshold: a.threshold, off_minutes: a.offMinutes } : {}),
    });
  } catch { if (on) waiting.delete(id); else waiting.add(id); tell(); }
};
