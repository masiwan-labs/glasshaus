import type { Hass, HassEntity } from '../types.ts';
import { domainOf } from './domain.ts';
/* ------------------------------------------------------------------ */
/* What a media player plays                                           */
/* ------------------------------------------------------------------ */
/* A TV is often there twice in Home Assistant: the player of its brand only knows the open app ("YouTube"), the Google Cast
   one knows the title of the video. The title and the artwork are then read from the second, the first is still the one controlled. */

const ACTIVE = ['playing', 'paused', 'buffering'];
const same = (a: unknown, b: unknown): boolean => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
/** A title that says more than the name of the open app or source */
const hasTitle = (st: HassEntity | undefined): boolean => {
  const a = st?.attributes;
  return !!a?.media_title && ![a.app_name, a.source].some((x) => x && same(x, a.media_title));
};

let cache: { entities: unknown; players: Map<string, string[]> } | undefined;
/** The other players of the same device (kept until Home Assistant's registry changes) */
const twins = (hass: Hass, id: string): string[] => {
  if (!cache || cache.entities !== hass.entities) cache = { entities: hass.entities, players: new Map() };
  let ids = cache.players.get(id);
  if (!ids) {
    const device = hass.entities?.[id]?.device_id;
    ids = device ? Object.entries(hass.entities!).filter(([x, e]) => x !== id && e.device_id === device && domainOf(x) === 'media_player').map(([x]) => x) : [];
    cache.players.set(id, ids);
  }
  return ids;
};

/** The players to follow for this one. from: the one chosen in the card's settings (title_entity) */
export const playerIds = (hass: Hass | undefined, id: string, from?: string): string[] => [id, ...(from ? [from] : hass ? twins(hass, id) : [])];

export interface NowPlaying { title?: string; artist?: string; picture?: string; playing: boolean }
/** What this player plays, completed by another player of the same TV when it doesn't know the title itself */
export const nowPlaying = (hass: Hass, st: HassEntity, from?: string): NowPlaying => {
  const read = (x: HassEntity): NowPlaying => ({ title: x.attributes.media_title, artist: x.attributes.media_artist,
    picture: x.attributes.entity_picture_local || x.attributes.entity_picture, playing: x.state === 'playing' });
  const own = read(st);
  if (hasTitle(st) || ['off', 'standby', 'unavailable'].includes(st.state)) return own;
  const others = playerIds(hass, st.entity_id, from).slice(1).map((id) => hass.states[id]).filter((x) => hasTitle(x) && ACTIVE.includes(x.state));
  const other = others.find((x) => x.state === 'playing') || others[0];
  if (!other) return own;
  const o = read(other);
  return { title: o.title, artist: o.artist || other.attributes.app_name || st.attributes.app_name, picture: o.picture || own.picture, playing: o.playing };
};
