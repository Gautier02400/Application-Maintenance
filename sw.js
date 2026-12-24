/* ============================================================================
   sw.js : "SERVICE WORKER" de l'appli Tutos Maintenance (Sibelco)
   ----------------------------------------------------------------------------
   Un service worker est un petit programme que le navigateur garde en arrière-plan.
   Ici il sert à 2 choses :
     1) garder une copie des fichiers de l'appli (le "cache") pour qu'elle s'ouvre HORS CONNEXION ;
     2) permettre l'installation de l'appli comme une vraie application (PWA).
   ============================================================================ */

// Nom du cache. IMPORTANT : à chaque fois que vous modifiez index.html, app.js, style.css (ou un autre fichier de la liste),
// changez ce numéro pour que les appareils affichent « Nouvelle version disponible ».
// Le plus simple : lancez le script  maj-version.ps1  (clic droit > Exécuter avec PowerShell) qui augmente le numéro tout seul.
const CACHE = 'tutos-maintenance-v135';

// Fichiers de l'appli à mettre en cache dès l'installation (ils doivent tous exister dans le dossier).
const FILES = ['./', './index.html', './style.css', './design.css', './photos.js', './app.js', './machines.js', './techno.js', './gestion.js', './depannage.js', './autopub.js', './confort.js', './anim.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

// Fichiers OPTIONNELS : mis en cache si présents. Si l'un d'eux manque (flowsheet retiré, pas de bibliothèque locale...),
// cela ne bloque PAS l'installation de l'appli.
const OPTIONAL = [
  // Flowsheets interactifs (un fichier .js par site : plan + équipements)
  './flowsheets/saint-romain.js', './flowsheets/Reims.js',
  // Données partagées (Paramètres > Exporter pour le site, publiées sur Git)
  './donnees.json',
  // Photo de fond du site (Paramètres > Fond d'écran)
  './fond-verre.jpg',
  // Images 3D du process (rendus Blender)
  './img/process/process-01.jpg', './img/process/process-02.jpg', './img/process/process-03.jpg', './img/process/process-04.jpg', './img/process/process-05.jpg', './img/process/process-06.jpg', './img/process/process-07.jpg', './img/process/process-08.jpg', './img/process/process-09.jpg', './img/process/process-10.jpg',
  // Images d'illustration par défaut (photos.js)
  './img/illus/arret.jpg', './img/illus/tec_vis.jpg', './img/illus/tec_uv.jpg', './img/illus/tec_nir.jpg', './img/illus/tec_ind.jpg', './img/illus/tec_ej.jpg', './img/illus/morceaux.webp', './img/illus/aspirateur.jpg', './img/illus/binder.jpg', './img/illus/binder_tri.jpg', './img/illus/bouteilles.jpg', './img/illus/buse_neuve.jpg', './img/illus/buse_test.jpg', './img/illus/buses.jpg', './img/illus/cadenas.jpg', './img/illus/calcin.jpg', './img/illus/calibration.jpg', './img/illus/carnet.jpg', './img/illus/chaine.jpg', './img/illus/dangers.jpg', './img/illus/docs.jpg', './img/illus/ecran.jpg', './img/illus/epi.jpg', './img/illus/essuie.jpg', './img/illus/filtre.jpg', './img/illus/flowsheet.jpg', './img/illus/frl_air.jpg', './img/illus/fuite.jpg', './img/illus/goulotte.jpg', './img/illus/granulo.jpg', './img/illus/mano.jpg', './img/illus/mano5.jpg', './img/illus/mano7.jpg', './img/illus/mogensen.jpg', './img/illus/mogensen_tri.jpg', './img/illus/optique.jpg', './img/illus/ordre.jpg', './img/illus/outils.jpg', './img/illus/overband.jpg', './img/illus/pieces.jpg', './img/illus/quiz.jpg', './img/illus/redwave.jpg', './img/illus/redwave_tri.jpg', './img/illus/refus.jpg', './img/illus/tas.jpg', './img/illus/testverre.jpg', './img/illus/trio.jpg', './img/illus/vanne.jpg', './img/illus/vat.jpg', './img/illus/vitre.jpg', './img/illus/vraifaux.jpg',
  // Copies locales des bibliothèques (dossier lib/)
  './lib/pdf.min.js', './lib/pdf.worker.min.js', './lib/jszip.min.js', './lib/qrcode.min.js',
  // Visionneuse 3D et modèles Blender (.glb)
  './lib/model-viewer.min.js', './modeles3d/redwave.glb', './modeles3d/binder-clarity.glb', './modeles3d/mogensen.glb'];


// Au-delà de ce délai sans réponse d'Internet (réseau d'usine lent, wifi faible), on sert la copie du cache.
const NETWORK_TIMEOUT_MS = 4000;

// INSTALLATION : téléchargement des fichiers ci-dessus. skipWaiting() = la nouvelle version prend la place
// de l'ancienne sans attendre la fermeture des onglets (l'appli affiche alors "Nouvelle version disponible").
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES).then(() => Promise.allSettled(OPTIONAL.map(u => c.add(u)))))
      .then(() => self.skipWaiting())
  );
});

// ACTIVATION : suppression des anciens caches puis prise de contrôle des pages ouvertes.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// On ne garde en cache QUE les fichiers de l'appli (même site).
// Tout le reste (sites externes, liens ouverts depuis l'appli...) passe directement par Internet : le cache ne grossit pas sans fin.
const cacheable = url => url.origin === self.location.origin;

// REQUETES : "réseau d'abord, avec délai limite".
//   - Internet répond vite : on sert la version la plus récente et on en garde une copie.
//   - Internet absent ou trop lent (> 4 s) : on sert la copie du cache (ou index.html à défaut).
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !/^https?:/.test(req.url)) return;
  const url = new URL(req.url);
  if (!cacheable(url)) return;                     // laissé au navigateur, sans passer par le cache
  const nav = req.mode === 'navigate';
  e.respondWith((async () => {
    const net = fetch(req).then(r => {
      if (r && r.ok && r.type !== 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return r;
    });
    // ignoreSearch pour les pages : "index.html?source=pwa" retrouve bien la copie de "index.html"
    const fromCache = async () => (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true })) || (nav ? await caches.match('./index.html') : undefined);
    let timer;
    try {
      return await Promise.race([net, new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), NETWORK_TIMEOUT_MS); })]);
    } catch (err) {
      const hit = await fromCache();
      if (hit) return hit;
      return net;           // rien en cache : on attend quand même la réponse d'Internet
    } finally { clearTimeout(timer); }
  })());
});
