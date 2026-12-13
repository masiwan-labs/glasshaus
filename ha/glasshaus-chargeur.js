// Chargeur Glasshaus : la ressource du tableau de bord pointe ici une fois pour toutes.
// Il lit le numéro de la version installée (écrit par le bouton « Installer la version »)
// et charge glasshaus.js avec ce numéro : plus besoin de changer ?v= après une mise à jour.
let version = '';
try {
  const r = await fetch('/local/glasshaus-version.txt', { cache: 'no-store' });
  if (r.ok) version = (await r.text()).trim();
} catch (e) { /* pas de fichier de version : on charge quand même */ }
await import(`/local/glasshaus.js?v=${encodeURIComponent(version || Date.now())}`);
