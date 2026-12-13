// Glasshaus loader: the dashboard resource points here once and for all.
// It reads the installed version number (written by the "Install version" button)
// and loads glasshaus.js with that number: no need to change ?v= after an update.
let version = '';
try {
  const r = await fetch('/local/glasshaus-version.txt', { cache: 'no-store' });
  if (r.ok) version = (await r.text()).trim();
} catch (e) { /* no version file: load anyway */ }
await import(`/local/glasshaus.js?v=${encodeURIComponent(version || Date.now())}`);
