/* ------------------------------------------------------------------ */
/* The apps of a TV                                                    */
/* ------------------------------------------------------------------ */
/* Android TV often gives the app's identifier (com.netflix.ninja) in place of its name */
const APPS: [RegExp, string][] = [
  [/youtube\.tvkids|youtube\.kids/, 'YouTube Kids'], [/youtube\.tvmusic/, 'YouTube Music'], [/youtube\.tvunplugged/, 'YouTube TV'],
  [/\.youtube(\.|$)|^com\.liskovsoft\./, 'YouTube'], [/^com\.netflix\./, 'Netflix'],
  [/^com\.amazon\.(amazonvideo|avod|firebat)/, 'Prime Video'], [/^com\.disney\.disneyplus/, 'Disney+'], [/^com\.apple\.atve\./, 'Apple TV'],
  [/^com\.(hbo|wbd)\./, 'HBO Max'], [/^com\.cbs\.ott|^com\.cbs\.ca/, 'Paramount+'], [/^com\.hulu\./, 'Hulu'], [/^com\.peacocktv\./, 'Peacock'],
  [/^com\.canal\.|^com\.canalplus\./, 'Canal+'], [/^tv\.molotov\./, 'Molotov'], [/^fr\.francetv\./, 'France TV'], [/^com\.orange\.ocsgo/, 'OCS'],
  [/^com\.spotify\./, 'Spotify'], [/^deezer\./, 'Deezer'], [/^com\.plexapp\./, 'Plex'], [/^org\.jellyfin\./, 'Jellyfin'], [/^tv\.emby\./, 'Emby'],
  [/^org\.xbmc\.kodi/, 'Kodi'], [/^org\.videolan\./, 'VLC'], [/^tv\.twitch\./, 'Twitch'], [/^com\.valvesoftware\.steamlink/, 'Steam Link'],
];
/* The home screen, the settings and the Cast receiver are not apps someone watches */
const NOT_APPS = /launcher|\.settings|mediashell|^backdrop$|^default media receiver$/i;

/** The name to show for an app: nothing when it is not one, or when only an unknown identifier is given */
export const appName = (raw: unknown): string | undefined => {
  const app = typeof raw === 'string' ? raw.trim() : '';
  if (!app || NOT_APPS.test(app)) return undefined;
  if (!/^[a-z][\w-]*(\.[\w-]+)+$/i.test(app)) return app;
  return APPS.find(([re]) => re.test(app.toLowerCase()))?.[1];
};

const ICONS: [RegExp, string][] = [[/^youtube/i, 'mdi:youtube'], [/^netflix/i, 'mdi:netflix'], [/^spotify/i, 'mdi:spotify'], [/^plex/i, 'mdi:plex'], [/^kodi/i, 'mdi:kodi'],
  [/^twitch/i, 'mdi:twitch'], [/^vlc/i, 'mdi:vlc'], [/^hdmi/i, 'mdi:hdmi-port']];
export const appIcon = (app: string): string => ICONS.find(([re]) => re.test(app))?.[1] || 'mdi:apps';
