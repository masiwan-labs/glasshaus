import type { Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* To-do lists (todo.*)                                                */
/* ------------------------------------------------------------------ */
export interface TodoItem { uid?: string; summary: string; status: 'needs_action' | 'completed'; due?: string | null }

/* What the list allows (Home Assistant's TodoListEntityFeature) */
export const canAdd = (st: HassEntity | undefined): boolean => !!((st?.attributes.supported_features || 0) & 1);
export const canUpdate = (st: HassEntity | undefined): boolean => !!((st?.attributes.supported_features || 0) & 4);

/** Follows a list: its items now, then at each change */
export const followList = (hass: Hass, entity: string, cb: (items: TodoItem[]) => void): Promise<() => void> =>
  hass.connection!.subscribeMessage<{ items?: TodoItem[] | null }>((msg) => { if (msg && 'items' in msg) cb(msg.items || []); }, { type: 'todo/item/subscribe', entity_id: entity });
export const tick = (hass: Hass, entity: string, item: TodoItem, done: boolean) =>
  hass.callService('todo', 'update_item', { item: item.uid || item.summary, status: done ? 'completed' : 'needs_action' }, { entity_id: entity });
export const addItem = (hass: Hass, entity: string, summary: string) => hass.callService('todo', 'add_item', { item: summary }, { entity_id: entity });
