import type { Hass, HassEntity } from '../types.ts';
import { domainOf } from './domain.ts';
import { appName } from './media-apps.ts';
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
  return !!a?.media_title && ![a.app_name, appName(a.app_name), a.source].some((x) => x && same(x, a.media_title));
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

/** What a player can do (Home Assistant's MediaPlayerEntityFeature) */
const FEATURE = { pause: 1, seek: 2, volume: 4, mute: 8, previous: 16, next: 32, step: 1024, play: 16384, turnOn: 128 } as const;
/** Can this player do it? Without the information, everything but the volume by steps is assumed */
export const playerCan = (st: HassEntity | undefined, what: keyof typeof FEATURE): boolean => {
  const f = st?.attributes.supported_features;
  return f == null ? what !== 'step' : (Number(f) & FEATURE[what]) !== 0;
};

/** Where the playback is, in seconds. Nothing for a live stream, or when the player doesn't say it */
export const progressOf = (st: HassEntity, now = Date.now()): { position: number; duration: number } | null => {
  const a = st.attributes, duration = Number(a.media_duration), position = Number(a.media_position);
  if (!(duration > 0) || a.media_position == null || !Number.isFinite(position)) return null;
  const since = st.state === 'playing' ? (now - Date.parse(a.media_position_updated_at)) / 1000 : 0;
  return { duration, position: Math.max(0, Math.min(duration, position + (since > 0 ? since : 0))) };
};
/** 75 -> "1:15", 3675 -> "1:01:15" */
export const clock = (seconds: number): string => {
  const s = Math.max(0, Math.round(seconds)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
};

/** from: the entity it was read from; app: the one open on the TV, unless the title already says it */
export interface NowPlaying { title?: string; artist?: string; picture?: string; app?: string; playing: boolean; from: HassEntity }
/** What this player plays, completed by another player of the same TV when it doesn't know the title itself */
export const nowPlaying = (hass: Hass, st: HassEntity, from?: string): NowPlaying => {
  const read = (x: HassEntity): NowPlaying => ({ title: x.attributes.media_title, artist: x.attributes.media_artist,
    picture: x.attributes.entity_picture_local || x.attributes.entity_picture, playing: x.state === 'playing', from: x });
  const own = read(st);
  if (['off', 'standby', 'unavailable'].includes(st.state)) return own;
  const active = playerIds(hass, st.entity_id, from).slice(1).map((id) => hass.states[id]).filter((x) => x && ACTIVE.includes(x.state));
  /* The app: as the TV says it, otherwise its other player; without an app, the TV's source (HDMI 1…) */
  const app = [st, ...active].map((x) => appName(x.attributes.app_name)).find(Boolean) || (st.attributes.device_class === 'tv' ? appName(st.attributes.source) : undefined);
  if (app && !(own.title && same(app, own.title))) own.app = app;
  if (hasTitle(st)) return own;
  const others = active.filter(hasTitle);
  const other = others.find((x) => x.state === 'playing') || others[0];
  if (!other) return own;
  const o = read(other);
  return { title: o.title, artist: o.artist, app, picture: o.picture || own.picture, playing: o.playing, from: other };
};
