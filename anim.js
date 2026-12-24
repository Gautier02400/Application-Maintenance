/* ============================================================================
   anim.js : ACCUEIL « QUI SE GLISSE » (défilement fluide en sections) — chargé après app.js
   ----------------------------------------------------------------------------
   Sur la page d'accueil uniquement :
     1) défilement doux (la page glisse avec de l'inertie, comme un site vitrine) ;
     2) section 1 : grand titre + globe Sibelco. Elle reste en place pendant que la suite glisse par-dessus ;
     3) section 2 : bienvenue, recherche, reprise du dernier tuto ;
     4) section 3 : les rubriques défilent à l'horizontale quand on descend (sur téléphone : on les fait
        glisser au doigt).
   Les autres pages de l'appli ne sont pas touchées (pas de transition entre les pages).
   Rien n'est modifié dans app.js : on réorganise seulement l'accueil après qu'il a été dessiné.
   Pour tout désactiver : retirez <script src="anim.js"> et <link ... design.css> de index.html.
   ============================================================================ */
function siteNm() { try { return window.mxSite ? window.mxSite().name : 'Reims'; } catch (e) { return 'Reims'; } }
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var app = document.getElementById('app'); if (!app) return;
  var tr = function (fr, en) { try { return lang === 'en' ? en : fr; } catch (e) { return fr; } };
  var esc = function (x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var isHome = function () { return !!app.querySelector('.sl'); };

  /* ---------- 1. RÉORGANISER L'ACCUEIL EN SECTIONS ---------- */
  function buildHome() {
    var hd = app.querySelector(':scope > .homehd');
    if (!hd || app.querySelector('.sl')) return;
    var kids = Array.prototype.slice.call(app.children);
    var tiles = app.querySelector(':scope > .tiles'), foot = app.querySelector(':scope > .disclaimer');
    var HC = (window.mxHome && window.mxHome()) || {};
    var title = (HC.t1 || HC.t2) ? (HC.t1 || '') + '|' + (HC.t2 || '') : tr('Tri optique|du verre', 'Optical|glass sorting');
    var sub = HC.sub || tr('Comprendre, régler et entretenir les trieurs optiques du site de ', 'Understand, adjust and maintain the optical sorters at the ') + siteNm() + tr('.', ' site.');
    var root = document.createElement('div'); root.className = 'sl';
    root.innerHTML =
      '<section class="sl-hero"><div class="sl-in">' +
        '<div class="sl-txt"><p class="sl-k">' + tr('Tutos maintenance', 'Maintenance tutorials') + ' · Sibelco ' + esc(siteNm()) + '</p>' +
        '<h1 class="sl-t">' + title.split('|').map(function (w) { return '<span><span>' + esc(w) + '</span></span>'; }).join('') + '</h1>' +
        '<p class="sl-p">' + esc(sub) + '</p>' +
        '<div class="sl-cta"><button class="primary" type="button" onclick="go(\'tutos\')">' + tr('Ouvrir les tutos', 'Open tutorials') + '</button>' +
        '<button type="button" onclick="go(\'depan\')">' + tr('Une panne ?', 'A fault?') + '</button><button type="button" class="sl-find" onclick="searchOpen()">' + tr('Rechercher', 'Search') + '</button>' +
        '<button type="button" class="sl-down">' + tr('Découvrir', 'Discover') + ' ' + ((window.MXI && MXI.down) || '') + '</button>' + (window.mxAdmin && mxAdmin() ? '<button type="button" class="sl-admed" onclick="mxEditHome()">' + ((window.MXI && MXI.edit) || '') + tr('Modifier l’accueil', 'Edit home') + '</button>' : '') + '</div></div>' +
        '<div class="sl-globe"><div class="logo3d big"></div><div class="wordmark">SIBELCO</div></div>' +
        '<div class="sl-cue" aria-hidden="true"><i></i></div>' +
      '</div></section>' +
      '<section class="sl-sheet"><div class="sl-in sl-stack"></div></section>' +
      machineHTML() + techHTML() + procHTML() +
      '<section class="sl-rail"><div class="sl-pin"><div class="sl-head"><p class="sl-k">' + tr('Rubriques', 'Sections') + '</p>' +
        '<h2 class="sl-h2">' + tr('Tout pour', 'Everything to') + ' <em>' + tr('entretenir les trieurs', 'maintain the sorters') + '</em></h2>' +
        '<div class="sl-bar"><i></i></div></div>' +
        '<div class="sl-track"></div></div></section>' +
      safeHTML() + glossHTML() +
      '<footer class="sl-foot"><div class="sl-in">' + footHTML() + '</div></footer>';
    var stack = root.querySelector('.sl-stack'), track = root.querySelector('.sl-track');
    kids.forEach(function (k) { if (k !== tiles && k !== foot) stack.appendChild(k); });
    if (tiles) Array.prototype.slice.call(tiles.children).forEach(function (c) { track.appendChild(c); });
    if (foot) root.querySelector('.sl-foot .sl-in').appendChild(foot);
    if (tiles) tiles.remove();
    if (mobile()) {   // téléphone : les rubriques d'abord, puis tout le reste comme sur ordinateur
      root.insertBefore(root.querySelector('.sl-rail'), root.querySelector('.sl-sheet'));
    }
    app.appendChild(root);
    document.body.classList.add('sl-on');
    root.querySelector('.sl-down').addEventListener('click', function () { glideTo(root.querySelector('.sl-sheet').offsetTop - hh()); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('go'); layout(); }); });
    initMachine(root);
    initProc(root);
  }

  /* ---------- 1 bis. NOUVELLES SECTIONS (textes repris de l'appli : M3_PARTS, M3_TECH, glossaire, tutos) ---------- */
  var POI = { feed: 'alim', chute: 'goulotte', vis: 'vis', uv: 'uv', nir: 'nir', ind: 'ind', nozzle: 'buses', out: 'sorties' };
  function parts() { try { return M3_PARTS; } catch (e) { return []; } }
  function L2(o, k) { return isEN() ? (o[k + 'en'] || o[k === '' ? 'en' : k + 'en']) : o[k + 'fr']; }
  function isEN() { try { return lang === 'en'; } catch (e) { return false; } }
  function pt(o) { return { t: isEN() ? o.en : o.fr, s: isEN() ? o.sen : o.sfr, p: (isEN() ? o.pen : o.pfr) || [], d: (isEN() ? o.den : o.dfr) || [] }; }
  function techCol(id) { try { return M3_TECH[id] || '#2d8fe0'; } catch (e) { return '#2d8fe0'; } }
  function machineHTML() {
    var P = parts(); if (!P.length) return '';
    return '<section class="sl-mach" style="--n:' + P.length + '"><div class="sl-mpin"><div class="sl-in sl-mgrid">' +
      '<div class="sl-mtext"><p class="sl-k">' + tr('La machine', 'The machine') + ' · Redwave 1500 CXF</p>' +
      '<div class="sl-mstep"><span class="sl-mn">00</span><h3>' + tr('Un trieur, pièce par pièce', 'A sorter, part by part') + '</h3>' +
      '<p class="sl-ms">' + tr('Faites défiler : la machine s’ouvre et vous guide de l’alimentation jusqu’aux sorties.', 'Keep scrolling: the machine opens and walks you from the feed to the outlets.') + '</p><p class="sl-mp"></p><div class="sl-mpills"></div></div>' +
      '<div class="sl-mdots">' + P.map(function (x, i) { return '<i data-i="' + i + '"></i>'; }).join('') + '</div></div>' +
      '<div class="sl-mview"><div class="sl-mload">' + tr('Chargement de la machine 3D…', 'Loading the 3D machine…') + '</div></div>' +
      '</div></div></section>';
  }
  // les 4 cartes, avec la photo de chaque technologie (vuPick / vuDel : app.js)
  function techCards() {
    var V = vuAll(), ed = canEditTutos();
    return parts().filter(function (x) { return x.tech; }).map(function (x) {
      var o0 = pt(x), o = window.tkCardTx ? tkCardTx(x.id, o0) : o0, own = imgUrl(V[x.id]), src = own || illU(ILL_TECH[String(x.tech === true ? x.id : x.tech).toLowerCase()] || ILL_TECH[String(x.id).toLowerCase()]);
      return '<div class="sl-tc">' + (src ? '<button type="button" class="sl-tpic" onclick="zoomImg(this.firstChild.src)" aria-label="' + tr('Agrandir la photo', 'Enlarge the picture') + '"><img src="' + src + '" alt="' + esc(tr('Ce que la machine voit', 'What the machine sees') + ' : ' + o.t) + '"></button>' : '') +
        '<button type="button" class="sl-tcard" onclick="renderTechno(\'' + x.id + '\')"><b>' + esc(o.t) + '</b><span class="sl-ts">' + esc(o.s || '') + '</span>' +
        '<span class="sl-tpills">' + o.d.map(function (d) { return '<i>' + esc(d) + '</i>'; }).join('') + '</span></button>' +
        (ed ? '<div class="sl-ted noprint"><button type="button" class="small" onclick="slEditCard(\'' + x.id + '\')">' + tr('Modifier le texte', 'Edit the text') + '</button><label class="btn small">' + (own ? tr('Changer la photo', 'Change the picture') : tr('Changer la photo', 'Change the picture')) + '<input type="file" accept="image/*" class="hidden" onchange="vuPick(this,\'' + x.id + '\')"></label>' +
          (own ? '<button type="button" class="small danger" onclick="vuDel(\'' + x.id + '\')">' + tr('Retirer', 'Remove') + '</button>' : '') + '</div>' : '') + '</div>';
    }).join('');
  }
  window.slTechCards = techCards;
  window.slEditCard = function (id) { var x = parts().find(function (p) { return p.id === id; }); if (x && window.tkEditCard) tkEditCard(id, pt(x)); };
  function techHTML() {
    var h = techCards(); if (!h) return '';
    return '<section class="sl-tech"><div class="sl-in"><p class="sl-k">' + tr('Les 4 technologies', 'The 4 technologies') + '</p>' +
      '<h2 class="sl-h2 dark">' + tr('Ce que la machine', 'What the machine') + ' <em>' + tr('voit', 'sees') + '</em></h2>' +
      '<div class="sl-tgrid">' + h + '</div></div></section>';
  }

  /* ---------- PROCESS : le parcours complet du verre, le même pour tous les sites (seul le nom du site change) ---------- */
  function procSteps() {
    var C = ['#64748b', '#d23a2a', '#ff7a1a', '#2d8fe0', '#ef6c3a', '#0a5aa8', '#64748b', '#8b5cf6', '#f2b705', '#16a394'];
    var S = [
      [tr('Livraison', 'Delivery'), tr('Contenu des bennes à verre', 'Bottle-bank contents'),
        tr('Camions et chargeuses apportent le verre brut : ce que les gens jettent dans les bennes à verre (les « igloos » verts). Surtout des bouteilles, pots et bocaux, entiers ou cassés… mais aussi plein de déchets qui n’ont rien à y faire : sacs plastique, canettes, bouteilles en plastique, cartons, vaisselle, cailloux, bouchons, capsules.',
          'Trucks and loaders bring in the raw glass: whatever people throw into the bottle banks (the green “igloos”). Mostly bottles, pots and jars, whole or broken… but also lots of waste that has no business being there: plastic bags, cans, plastic bottles, cardboard, crockery, stones, stoppers, caps.'),
        [tr('Bouteilles, pots, bocaux', 'Bottles, pots, jars'), tr('Sacs plastique', 'Plastic bags'), tr('Canettes', 'Cans'), tr('Cartons', 'Cardboard'), tr('Vaisselle', 'Crockery'), tr('Cailloux', 'Stones')]],
      [tr('Tri magnétique', 'Magnetic sorting'), tr('Métaux ferreux', 'Ferrous metals'),
        tr('Un aimant suspendu au-dessus du tapis (overband) attire les métaux ferreux : capsules de bouteilles, couvercles de pots et autres ferrailles. Ils tombent dans une benne à part.',
          'A magnet hanging above the belt (overband) pulls out ferrous metals: bottle caps, jar lids and other scrap. They drop into a separate skip.'),
        [tr('Overband', 'Overband'), tr('Capsules', 'Caps'), tr('Couvercles', 'Lids')]],
      [tr('Tri manuel', 'Hand sorting'), tr('Gros déchets', 'Bulky waste'),
        tr('Dans une cabine, des opérateurs retirent à la main les gros déchets que les machines géreraient mal : journaux, cartons, magazines, bouteilles et sacs en plastique. Chacun les jette dans une goulotte qui mène à une benne.',
          'In a cabin, operators pick out by hand the bulky waste machines would struggle with: newspapers, cardboard, magazines, plastic bottles and bags. Each drops them down a chute into a skip.'),
        [tr('Cabine de tri', 'Sorting cabin'), tr('Journaux, cartons', 'Paper, cardboard'), tr('Plastiques', 'Plastics')]],
      [tr('Broyage', 'Crushing'), tr('Granulométrie', 'Size'),
        tr('Le broyeur casse les bouteilles et le verre en petits morceaux. Il ne trie rien : en brisant tout, il libère les indésirables collés au verre (bouchons, capsules, étiquettes, céramique…) pour que les cribles, les séparateurs et les trieurs optiques puissent ensuite les retirer. Le réglage de vitesse joue sur la finesse : trop vite = trop de fines, trop lent = morceaux trop gros pour les trieurs.',
          'The crusher breaks bottles and glass into small pieces. It does not sort anything: by breaking everything up, it frees the unwanted items stuck to the glass (stoppers, caps, labels, ceramics…) so that the screens, separators and optical sorters can remove them afterwards. Speed setting controls fineness: too fast = too many fines, too slow = pieces too big for the sorters.'),
        [tr('Libère les indésirables', 'Frees the rejects'), tr('Rouleaux', 'Rolls'), tr('Moteur + variateur', 'Motor + VFD')]],
      [tr('Séchage', 'Drying'), tr('Sécheur', 'Dryer'),
        tr('Un tambour rotatif chauffé par un brûleur sèche le verre. Un verre sec coule mieux sur les goulottes et les caméras le voient bien mieux.',
          'A rotary drum heated by a burner dries the glass. Dry glass flows better on the chutes and the cameras see it far better.'),
        [tr('Tambour rotatif', 'Rotary drum'), tr('Brûleur', 'Burner'), tr('Cheminée', 'Stack')]],
      [tr('Criblage par taille', 'Screening by size'), tr('Granulométrie', 'Size ranges'),
        tr('Le crible sépare le verre en plusieurs granulométries, chacune stockée dans sa trémie. Un trieur optique règle ses caméras et ses buses pour une taille de morceau : un flux homogène = un tri bien plus précis.',
          'The screen splits the glass into several size ranges, each stored in its own hopper. An optical sorter tunes its cameras and nozzles for one piece size: an even flow = a far more accurate sort.'),
        null, [['> 16', 'mm'], ['10–16', 'mm'], ['5–10', 'mm'], ['0–5', 'mm']]],
      [tr('Courants de Foucault', 'Eddy current'), tr('Non-ferreux', 'Non-ferrous'),
        tr('Un rotor magnétique tourne très vite dans le tambour de tête : il repousse les métaux non ferreux — bouchons en aluminium, plomb, cuivre, étain — qui sont projetés par-dessus un séparateur. Le verre, lui, tombe juste devant.',
          'A magnetic rotor spins very fast inside the head drum: it repels non-ferrous metals — aluminium stoppers, lead, copper, tin — which are thrown over a splitter. The glass simply drops just in front.'),
        [tr('Aluminium', 'Aluminium'), tr('Plomb, cuivre, étain', 'Lead, copper, tin'), tr('Séparateur', 'Splitter')]],
      [tr('Tri optique', 'Optical sorting'), tr('Trieur REDWAVE', 'REDWAVE sorter'),
        tr('Le trieur optique analyse chaque morceau en vol avec ses caméras et capteurs (VIS, UV, NIR, inductif), puis un jet d’air comprimé éjecte les indésirables : CSP (tasses, assiettes, pots de fleurs, cailloux, gravats) qui ne fondent pas au four, vitrocéramique (vitres de four, plaques de cuisson), verre au plomb et derniers métaux. Il sépare aussi le verre transparent du coloré.',
          'The optical sorter analyses each piece in flight with its cameras and sensors (VIS, UV, NIR, inductive), then a blast of compressed air ejects the rejects: CSP (cups, plates, flower pots, stones, rubble) that won’t melt, glass-ceramics (oven doors, hobs), lead glass and the last metals. It also splits clear glass from coloured.'),
        ['CSP', tr('Vitrocéramique', 'Glass-ceramic'), tr('Verre au plomb', 'Lead glass'), tr('Blanc / couleur', 'Clear / colour')]],
      [tr('Échantillonnage & contrôle qualité', 'Sampling & quality control'), tr('Labo', 'Lab'),
        tr('Le calcin obtenu est analysé pour vérifier sa conformité. Des échantillons sont prélevés, triés à la main et pesés au labo. Trop d’indésirables = réglage du trieur à revoir ; trop de bon verre dans les rejets = perte de matière.',
          'The resulting cullet is analysed to check it meets spec. Samples are taken, hand-sorted and weighed in the lab. Too many rejects = sorter settings to review; too much good glass in rejects = material lost.'),
        [tr('Prélèvement', 'Sampling'), tr('Tri manuel', 'Hand sort'), tr('Pesée', 'Weighing'), tr('Tamis', 'Sieves')]],
      [tr('Stockage & expédition', 'Storage & shipping'), tr('Prêt pour le four', 'Furnace-ready'),
        tr('Le calcin propre est stocké par qualité (F43, F62 High Iron Flint, F62BTF Low Iron Flint) puis chargé dans les camions vers les verreries, où il est refondu en nouvelles bouteilles.',
          'Clean cullet is stored by grade (F43, F62 High Iron Flint, F62BTF Low Iron Flint), then loaded onto trucks to glassworks, where it is remelted into new bottles.'),
        ['F43', 'F62 · High Iron Flint', 'F62BTF · Low Iron Flint']]
    ];
    var OV = ((window.mxHome && window.mxHome()) || {}).steps || {};
    return S.map(function (x, i) { var o = OV[i] || {}; return { n: (i < 9 ? '0' : '') + (i + 1), c: C[i], t: o.t || x[0], k: o.k || x[1], p: o.p || x[2], e: o.e ? String(o.e).split(',').map(function (z) { return z.trim(); }).filter(Boolean) : x[3], g: x[4], img: o.img || '' }; });
  }
  function procSrc(i, src) { return src || ('img/process/process-' + (i < 9 ? '0' : '') + (i + 1) + '.jpg'); }
  window.mxEditStepN = function (i) { var x = procSteps()[i]; if (window.mxEditStep) mxEditStep(i, x); };
  // une étape : grande image avec le titre dessus, texte et mots-clés dessous
  function procPanel(x) {
    var i = +x.n - 1, N = procSteps().length, ch = (window.MXI && MXI.chev) || '&gt;';
    return '<div class="sl-pimg"><img src="' + procSrc(i, x.img) + '" alt="' + esc(x.t) + '" decoding="async"><div class="sl-pcap"><span class="sl-pk">' + esc(x.k) + '</span><h3>' + esc(x.t) + '</h3></div>' +
      '<div class="sl-pnav"><button type="button" class="sl-pprev" aria-label="' + tr('Étape précédente', 'Previous step') + '"' + (i ? '' : ' disabled') + '><span class="flip">' + ch + '</span></button><span>' + (i + 1) + ' / ' + N + '</span>' +
      '<button type="button" class="sl-pnext" aria-label="' + tr('Étape suivante', 'Next step') + '"' + (i < N - 1 ? '' : ' disabled') + '>' + ch + '</button></div></div>' +
      '<div class="sl-ptx"><p>' + esc(x.p) + '</p><div class="sl-psd">' +
      (x.g ? '<b class="sl-pst">' + tr('Tailles obtenues', 'Sizes obtained') + '</b><div class="sl-pg">' + x.g.map(function (g, j) { return '<div style="--h:' + (34 - j * 8) + 'px"><i></i><b>' + g[0] + '</b><span>' + g[1] + '</span></div>'; }).join('') + '</div>' : '') +
      (x.e && x.e.length ? '<b class="sl-pst">' + (i ? tr('À retenir', 'Key words') : tr('On y trouve', 'What it contains')) + '</b><ul class="sl-pe">' + x.e.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' : '') +
      (window.mxAdmin && mxAdmin() ? '<button type="button" class="sl-admed small" onclick="mxEditStepN(' + i + ')">' + ((window.MXI && MXI.edit) || '') + tr('Modifier cette étape', 'Edit this step') + '</button>' : '') + '</div></div>';
  }
  function procHTML() {
    var S = procSteps();
    return '<section class="sl-proc"><div class="sl-in"><p class="sl-k">' + tr('Le process · site de ', 'The process · ') + esc(siteNm()) + tr('', ' site') + '</p>' +
      '<h2 class="sl-h2 dark">' + tr('De la benne à verre', 'From the bottle bank') + ' <em>' + tr('au calcin prêt pour le four', 'to furnace-ready cullet') + '</em></h2>' +
      '<div class="sl-pw"><ol class="sl-pl">' + S.map(function (x, i) {
        return '<li><button type="button" class="sl-pb' + (i ? '' : ' on') + '" data-i="' + i + '"><img src="' + procSrc(i, x.img) + '" alt="" loading="lazy" decoding="async"><b><span>' + (i + 1) + '</span> ' + esc(x.t) + '</b></button></li>'; }).join('') +
      '</ol><div class="sl-pd">' + procPanel(S[0]) + '</div></div>' +
      '<button type="button" class="sl-pf" onclick="go(\'flowsheet\')">' + tr('Voir le flowsheet interactif', 'Open the interactive flowsheet') + '</button>' +
      '</div></section>';
  }
  function initProc(root) {
    var w = root.querySelector('.sl-pw'); if (!w || w._ok) return; w._ok = 1;
    var S = procSteps(), d = w.querySelector('.sl-pd'), cur = 0;
    for (var k = 0; k < S.length; k++) { var im = new Image(); im.src = 'img/process/process-' + (k < 9 ? '0' : '') + (k + 1) + '.jpg'; }
    function show(i) {
      if (i < 0 || i >= S.length || i === cur) return; var cur0 = cur; cur = i; var x = S[i];
      w.querySelectorAll('.sl-pb').forEach(function (o) { var on = +o.dataset.i === i; o.classList.toggle('on', on); o.classList.toggle('ok', +o.dataset.i < i); if (on && o.parentNode.parentNode.scrollWidth > o.parentNode.parentNode.clientWidth) o.parentNode.parentNode.scrollTo({ left: o.offsetLeft - 20, behavior: 'smooth' }); });
      var dir = i > cur0 ? 'nx' : 'pv';
      d.classList.remove('nx', 'pv', 'in'); d.classList.add('out', dir);
      setTimeout(function () { d.innerHTML = procPanel(x); d.classList.remove('out'); d.classList.add('in'); }, RM ? 0 : 200);
    }
    // glisser du doigt (ou de la souris) vers la gauche / la droite = étape suivante / précédente
    var sx = 0, sy = 0, st = 0, drag = false;
    d.style.touchAction = 'pan-y';
    d.addEventListener('pointerdown', function (e) { if (e.button > 0 || e.target.closest('button,a,input')) return; sx = e.clientX; sy = e.clientY; st = Date.now(); drag = true; });
    d.addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - sx; if (Math.abs(dx) > Math.abs(e.clientY - sy)) d.style.setProperty('--dx', Math.max(-60, Math.min(60, dx * .35)) + 'px'); });
    function endDrag(e) {
      if (!drag) return; drag = false; d.style.removeProperty('--dx');
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - st < 900) { d._sw = Date.now(); show(dx < 0 ? cur + 1 : cur - 1); }
    }
    d.addEventListener('pointerup', endDrag); d.addEventListener('pointercancel', function () { drag = false; d.style.removeProperty('--dx'); });
    d.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // pavé tactile du PC : glisser à deux doigts vers la gauche / la droite
    var wacc = 0, wlock = 0;
    d.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); e.stopPropagation();
      if (Date.now() < wlock) return;
      wacc += e.deltaX;
      if (Math.abs(wacc) > 40) { show(wacc > 0 ? cur + 1 : cur - 1); wacc = 0; wlock = Date.now() + 450; }
    }, { passive: false });
    w.addEventListener('click', function (e) {
      var b = e.target.closest('.sl-pb'); if (b) return show(+b.dataset.i);
      if (e.target.closest('.sl-pprev')) return show(cur - 1);
      if (e.target.closest('.sl-pnext')) return show(cur + 1);
    });
  }

  function safeHTML() {
    var t = null; try { t = tutos.find(function (x) { return x.id === 't1'; }) || tutos.find(function (x) { return /LOTO|consignation/i.test(x.title); }); } catch (e) { }
    return '<section class="sl-safe"><div class="sl-in"><p class="sl-k">' + tr('Sécurité', 'Safety') + '</p>' +
      '<h2 class="sl-h2">' + tr('Avant toute intervention :', 'Before any intervention:') + ' <em>' + tr('on consigne.', 'lock out.') + '</em></h2>' +
      '<p class="sl-sp">' + tr('Énergies coupées, cadenas posé, absence d’énergie vérifiée. Aucune exception, même pour « juste un réglage ».', 'Energies off, padlock on, absence of energy checked. No exception, even for “just an adjustment”.') + '</p>' +
      (t ? '<button type="button" class="sl-sbtn" onclick="openTuto(\'' + esc(t.id) + '\')">' + tr('Revoir la procédure de consignation', 'Review the lockout procedure') + '</button>' : '') +
      '</div></section>';
  }
  function glossHTML() {
    var g = []; try { g = glItems().slice(0, 4); } catch (e) { }
    if (!g.length) return '';
    return '<section class="sl-gloss"><div class="sl-in"><p class="sl-k">' + tr('Mots-clés', 'Keywords') + '</p>' +
      '<h2 class="sl-h2 dark">' + tr('Le vocabulaire', 'The vocabulary') + ' <em>' + tr('du tri', 'of sorting') + '</em></h2>' +
      '<div class="sl-ggrid">' + g.map(function (x) {
        var im = x.img ? imgUrl(x.img) : illMot(x);
        return '<div class="sl-gcard' + (im ? ' hasph' : '') + '">' + (im ? '<img src="' + im + '" alt="" loading="lazy">' : '') + '<b>' + esc(isEN() ? (x.word_en || x.word) : x.word) + '</b><p>' + esc(isEN() ? (x.def_en || x.def) : x.def) + '</p></div>';
      }).join('') + '</div><button type="button" class="sl-more" onclick="go(\'glossaire\')">' + tr('Tous les mots-clés', 'All keywords') + '</button></div></section>';
  }
  function footHTML() {
    var links = ''; try { links = navList().filter(function (n) { return n[0] !== 'home'; }).map(function (n) { return '<button type="button" onclick="go(\'' + n[0] + '\')">' + esc(T(n[2])) + '</button>'; }).join(''); } catch (e) { }
    var ver = ''; try { ver = APP_VER; } catch (e) { }
    return '<div class="sl-fgrid"><div><b class="sl-fbrand">' + tr('Tri optique du verre', 'Optical glass sorting') + '</b><p class="meta">Tutos maintenance · Sibelco ' + esc(siteNm()) + (ver ? ' · ' + esc(ver) : '') + '</p></div>' +
      '<nav class="sl-flinks">' + links + '</nav></div>';
  }

  /* ---------- 1 ter. LA MACHINE 3D QUI SE DÉVOILE AU DÉFILEMENT (modèle redwave.glb de l'appli) ---------- */
  var M = null;
  function initMachine(root) {
    var sec = root.querySelector('.sl-mach'); if (!sec) return;
    M = { sec: sec, step: -2, mv: null, ready: false, t: 0, last: 0, k: 0 };
    var view = sec.querySelector('.sl-mview');
    var fail = function (msg) {
      if (view.classList.contains('ok')) return;
      view.classList.add('fail');
      view.querySelector('.sl-mload').innerHTML = '<div class="sl-mfail"><div class="logo3d nohint"></div><p>' + msg + '</p></div>';
      try { mountLogos(); } catch (e) { }
    };
    // double-clic sur index.html (adresse file://) : le navigateur interdit de lire le fichier 3D
    if (location.protocol === 'file:') {
      fail(tr('La machine 3D s’affiche quand l’appli est ouverte en ligne ou avec <b>tester-en-local.ps1</b> (pas en double-cliquant sur index.html).', 'The 3D machine shows when the app is opened online or with <b>tester-en-local.ps1</b> (not by double-clicking index.html).'));
      return;
    }
    var start = function () {
      if (M.mv || typeof loadModelViewer !== 'function') return;
      var guard = setTimeout(function () { fail(tr('La machine 3D met trop de temps à charger. Vérifiez la connexion, puis rechargez la page.', 'The 3D machine is taking too long to load. Check the connection, then reload the page.')); }, 25000);
      loadModelViewer().then(function () {
        if (!M || M.sec !== sec || !document.body.contains(sec)) return;
        var ver = ''; try { ver = APP_VER; } catch (e) { }
        var mv = document.createElement('model-viewer');
        mv.setAttribute('src', 'modeles3d/redwave.glb?' + ver); mv.setAttribute('alt', 'Redwave 1500 CXF');
        mv.setAttribute('environment-image', 'neutral'); mv.setAttribute('shadow-intensity', '0'); mv.setAttribute('exposure', '1.05');
        mv.setAttribute('interpolation-decay', '160'); mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('disable-zoom', '');
        mv.setAttribute('camera-orbit', '35deg 62deg auto');
        mv.addEventListener('progress', function (e) { var p = Math.round((e.detail && e.detail.totalProgress || 0) * 100); var l = view.querySelector('.sl-mload'); if (l && !view.classList.contains('fail')) l.textContent = tr('Chargement de la machine 3D… ', 'Loading the 3D machine… ') + p + ' %'; });
        mv.addEventListener('error', function () { clearTimeout(guard); fail(tr('Impossible de charger le fichier modeles3d/redwave.glb.', 'Could not load modeles3d/redwave.glb.')); });
        mv.addEventListener('before-render', function () { if (typeof mvWarm === 'function') mv._warm = mvWarm(mv); }, { once: true });
        mv.addEventListener('load', async function () {
          clearTimeout(guard);
          await mv._warm;
          if (!mv.isConnected) return;
          if (mv.availableAnimations && mv.availableAnimations.length) mv.animationName = mv.availableAnimations[0];
          mv.play(); var n = 0;
          (function ready() {
            if (mv.duration > 0 || n++ > 60) { mv.pause(); mv.currentTime = 0; M.ready = true; view.classList.add('ok'); M.step = -2; machineScroll(); }
            else setTimeout(ready, 50);
          })();
        });
        view.appendChild(mv); M.mv = mv;
      }).catch(function () { clearTimeout(guard); fail(tr('Le module 3D n’a pas pu être chargé (lib/model-viewer.min.js).', 'The 3D module could not be loaded (lib/model-viewer.min.js).')); });
    };
    if ('IntersectionObserver' in window) { var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 200); } }, { rootMargin: '250px 0px' }); o.observe(sec); }
    else start();
    (function flow(now) {
      if (!M || M.sec !== sec) return;
      if (!document.body.contains(sec)) { M = null; return; }
      requestAnimationFrame(flow);
      if (M.last && now - M.last < 30) return;   // 30 images par seconde suffisent
      var dt = M.last ? Math.min(.1, (now - M.last) / 1000) : 0; M.last = now;
      var vr = sec.getBoundingClientRect(), vu = vr.bottom > 0 && vr.top < window.innerHeight;   // hors de l'écran : en pause
      if (M.ready && M.step >= 0 && !document.hidden && vu) {
        var T0 = 29 / 30, T1 = 149 / 30; M.t = (M.t < T0 || M.t > T1) ? T0 : M.t + dt; if (M.t > T1) M.t = T0;
        M.mv.currentTime = M.t;
      }
    })(performance.now());
  }
  function setStep(i) {
    if (!M || M.step === i) return; M.step = i;
    var P = parts(), box = M.sec.querySelector('.sl-mstep'), dots = M.sec.querySelectorAll('.sl-mdots i');
    dots.forEach(function (d, j) { d.classList.toggle('on', j === i); d.classList.toggle('past', j < i); });
    if (i < 0) return;
    var o = pt(P[i]);
    box.classList.remove('in'); void box.offsetWidth;
    box.querySelector('.sl-mn').textContent = String(i + 1).padStart(2, '0');
    box.querySelector('h3').textContent = o.t; box.querySelector('.sl-ms').textContent = o.s || '';
    box.querySelector('.sl-mp').textContent = o.p[0] || '';
    box.querySelector('.sl-mpills').innerHTML = o.d.map(function (d) { return '<i style="--c:' + techCol(P[i].id) + '">' + esc(d) + '</i>'; }).join('');
    box.style.setProperty('--c', P[i].tech ? techCol(P[i].id) : '#2d8fe0');
    box.classList.add('in');
    if (M.ready) {
      var poi = null; try { poi = M3D_LIST[0].poi[POI[P[i].id]]; } catch (e) { }
      if (poi) { M.mv.cameraTarget = (poi[5] || 0) + 'm ' + poi[1] + 'm ' + (-poi[0]) + 'm'; M.mv.cameraOrbit = poi[2] + 'deg ' + poi[3] + 'deg ' + poi[4] + 'm'; }
    }
  }
  function machineScroll() {
    if (!M) return;
    var r = M.sec.getBoundingClientRect(), len = M.sec.offsetHeight - window.innerHeight + hh();
    var k = clamp((hh() - r.top) / Math.max(1, len), 0, 1); M.k = k;
    M.sec.style.setProperty('--mk', k.toFixed(4));
    var P = parts(), A = .1, B = .2;
    if (k < B) {
      if (M.step !== -1) { setStep(-1); M.step = -1; var box = M.sec.querySelector('.sl-mstep'); box.querySelector('.sl-mn').textContent = '00'; box.querySelector('h3').textContent = tr('Un trieur, pièce par pièce', 'A sorter, part by part'); box.querySelector('.sl-ms').textContent = tr('Faites défiler : la machine s’ouvre et vous guide de l’alimentation jusqu’aux sorties.', 'Keep scrolling: the machine opens and walks you from the feed to the outlets.'); box.querySelector('.sl-mp').textContent = ''; box.querySelector('.sl-mpills').innerHTML = ''; box.style.removeProperty('--c'); }
      if (M.ready) {
        M.mv.cameraTarget = 'auto auto auto';
        M.mv.cameraOrbit = (35 + clamp(k / A, 0, 1) * 70) + 'deg ' + (62 - clamp(k / A, 0, 1) * 6) + 'deg auto';
        M.mv.currentTime = clamp((k - A) / (B - A), 0, 1) * (27 / 30);
      }
    } else {
      setStep(Math.min(P.length - 1, Math.floor((k - B) / (1 - B) * P.length)));
    }
  }

  /* ---------- 2. MISE EN PLACE (hauteurs) ---------- */
  function hh() { var h = document.querySelector('header'); return h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0; }
  var mobile = function () { return window.innerWidth <= 600; };
  function layout() {
    var r = app.querySelector('.sl'); if (!r) return;
    r.style.setProperty('--hh', hh() + 'px');
    var rail = r.querySelector('.sl-rail'), track = r.querySelector('.sl-track');
    if (mobile() || RM) { rail.style.height = ''; return; }
    var extra = Math.max(0, track.scrollWidth - window.innerWidth + 80);
    rail.style.height = (window.innerHeight + extra) + 'px';
    rail.dataset.extra = extra;
  }

  /* ---------- 3. EFFETS LIÉS AU DÉFILEMENT ---------- */
  function onScroll() {
    var r = app.querySelector('.sl'); if (!r) return;
    machineScroll();
    var y = window.scrollY, vh = window.innerHeight;
    // section 1 : le titre monte doucement, le globe recule, la section s'assombrit sous la feuille qui glisse
    var p = clamp(y / (vh * .9), 0, 1);
    r.style.setProperty('--p', p.toFixed(4));
    // section 3 : défilement horizontal des rubriques
    var rail = r.querySelector('.sl-rail'), track = r.querySelector('.sl-track');
    if (rail && !mobile() && !RM) {
      var top = rail.offsetTop - hh(), extra = +rail.dataset.extra || 0;
      var q = extra ? clamp((y - top) / extra, 0, 1) : 0;
      track.style.transform = 'translate3d(' + (-q * extra).toFixed(1) + 'px,0,0)';
      r.style.setProperty('--q', q.toFixed(4));
    }
  }

  /* ---------- 4. DÉFILEMENT DOUX (inertie) — accueil seulement, à la molette ---------- */
  var cur = window.scrollY, target = cur, gliding = false;
  function glideTo(y) { target = clamp(y, 0, document.documentElement.scrollHeight - window.innerHeight); if (!gliding) { gliding = true; cur = window.scrollY; requestAnimationFrame(tick); } }
  function tick() {
    cur += (target - cur) * .1;
    if (Math.abs(target - cur) < .5) { cur = target; gliding = false; }
    window.scrollTo(0, cur);
    if (gliding) requestAnimationFrame(tick);
  }
  window.addEventListener('wheel', function (e) {
    if (RM || !isHome() || e.ctrlKey || mobile()) return;
    if (e.target.closest && e.target.closest('.logo3d,.gres,select,textarea,[contenteditable],.instov,.flmodal,.mx-modal,.sitepick')) return;
    // menu de gauche ouvert : s'il a de quoi défiler, la molette fait défiler le menu ; sinon elle fait défiler la page
    var sd = e.target.closest && e.target.closest('#side');
    if (sd && sd.scrollHeight > sd.clientHeight + 2) {
      var atTop = sd.scrollTop <= 0 && e.deltaY < 0, atEnd = sd.scrollTop + sd.clientHeight >= sd.scrollHeight - 1 && e.deltaY > 0;
      if (!atTop && !atEnd) return;
    }
    e.preventDefault();
    if (!gliding) target = window.scrollY;
    glideTo(target + e.deltaY * (e.deltaMode === 1 ? 40 : 1));
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (RM || !isHome() || mobile() || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target; if (t && (t.closest('input,textarea,select,[contenteditable],.logo3d') )) return;
    var vh = window.innerHeight * .85, d = { PageDown: vh, PageUp: -vh, ArrowDown: 120, ArrowUp: -120, ' ': e.shiftKey ? -vh : vh, Home: -1e7, End: 1e7 }[e.key];
    if (d == null) return; e.preventDefault(); if (!gliding) target = window.scrollY; glideTo(target + d);
  });
  window.addEventListener('scroll', function () { if (!gliding) { cur = target = window.scrollY; } onScroll(); }, { passive: true });
  window.addEventListener('resize', function () { layout(); onScroll(); });

  /* ---------- 5. AUTRES PAGES : grand titre sur la liste des tutos, couleur des cartes par catégorie ---------- */
  var CATC = { 'Sécurité': 'secu', 'Safety': 'secu', 'Nettoyage': 'nett', 'Cleaning': 'nett', 'Contrôle': 'ctrl', 'Inspection': 'ctrl',
    'Réglage / Calibration': 'regl', 'Adjustment / Calibration': 'regl', 'Remplacement': 'remp', 'Replacement': 'remp', 'Dépannage': 'depa', 'Troubleshooting': 'depa' };
  function polish() {
    var chips = app.querySelector(':scope > .chips');
    if (chips && !app.querySelector('.pg-h') && !app.querySelector('.pbanner')) {
      var n = app.querySelectorAll('.grid > .card:not(.mx-off)').length, lb = 'Tutos maintenance';
      try { lb = T('nav_tutos'); } catch (e) { }
      chips.insertAdjacentHTML('beforebegin', '<div class="pg-h"><p class="pg-k">Sibelco · ' + esc(siteNm()) + '</p><h1>' + esc(lb) + '</h1><p class="pg-c">' + n + ' ' + (n > 1 ? tr('tutoriels', 'tutorials') : tr('tutoriel', 'tutorial')) + '</p></div>');
    }
    app.querySelectorAll('.grid > .card.tcard:not([data-cat])').forEach(function (c) {
      var t = c.querySelector('.tag'); c.dataset.cat = t ? (CATC[t.textContent.trim()] || 'x') : 'x';
    });
  }


  /* ---------- Bandeau bleu en tête de chaque onglet (même style que la carte « Bienvenue ») ----------
     On reprend le titre de la page (et ses boutons s'il y en a peu), on ajoute un petit compteur. */
  var PB_VIEWS = { list: 1, depan: 1, fiches: 1, gloss: 1, jeux: 1, flow: 1, profil: 1, settings: 1, equipe: 1, conv: 1, custom: 1 };
  function pageBanner() {
    if (document.body.classList.contains('nolog')) return;   // page de connexion : pas de bandeau
    if (app.querySelector('.homehd') || app.querySelector('.pbanner')) return;
    var st = (typeof state !== 'undefined' && state) || {}, sec = st.section || '', v = st.view || '';
    if (!PB_VIEWS[v]) return;
    var title = '', sub = '', right = [], kill = [];
    try { var nv = (typeof NAV !== 'undefined' ? NAV : []).find(function (n) { return n[0] === sec; }); if (nv) title = T(nv[2]); } catch (e) { }
    var first = app.firstElementChild;
    var pgh = app.querySelector(':scope > .pg-h');
    if (pgh) { title = title || pgh.querySelector('h1').textContent; kill.push(pgh); }
    else if (first && first.classList.contains('row') && first.querySelector(':scope > h2')) {
      var h = first.querySelector(':scope > h2'); title = title || h.textContent;
      var ctr = Array.prototype.filter.call(first.children, function (c) { return c !== h; });
      if (ctr.length <= 3) { right = ctr; kill.push(first); } else h.remove();
    } else if (first && first.tagName === 'H2') {
      title = title || first.textContent; kill.push(first);
      var nx = first.nextElementSibling; if (nx && nx.tagName === 'P' && nx.classList.contains('meta')) { sub = nx.textContent; kill.push(nx); }
    }
    if (!title) return;
    var n = app.querySelectorAll('.grid > .card:not(.mx-off)').length;
    if (!sub) {
      if (v === 'list') sub = n + ' ' + (n > 1 ? tr('tutoriels', 'tutorials') : tr('tutoriel', 'tutorial'));
      else if (v === 'fiches') sub = n + ' ' + (n > 1 ? tr('fiches', 'sheets') : tr('fiche', 'sheet'));
      else if (v === 'gloss') { var g = app.querySelectorAll('.glcard,.card').length; if (g) sub = g + ' ' + tr('mots-clés', 'keywords'); }
    }
    var icon = '';   // plus de grande icône en fond du bandeau
    var b = document.createElement('section'); b.className = 'pbanner';
    b.innerHTML = icon + '<div class="pb-txt"><h2>' + esc(title) + '</h2>' + (sub ? '<p class="pb-sub">' + esc(sub) + '</p>' : '') + '</div>' + (right.length ? '<div class="pb-right"></div>' : '');
    var pr = b.querySelector('.pb-right'); right.forEach(function (c) { pr.appendChild(c); });
    kill.forEach(function (k) { if (k.parentNode) k.parentNode.removeChild(k); });
    app.insertBefore(b, app.firstChild);
  }


  /* ---------- Transition à chaque changement d'onglet / de page ----------
     Une barre bleue file sous le bandeau du haut, le bandeau de la page descend, puis les blocs et les cartes montent un par un.
     Rejouée seulement quand on change vraiment de page (pas quand on tape dans un filtre). */
  var lastKey = null, pgT = 0;
  function pageIn() {
    var st = (typeof state !== 'undefined' && state) || {};
    var key = [st.view, st.section, st.mach || '', st.id || '', st.fid || ''].join('|');
    if (key === lastKey) return; var first = lastKey === null; lastKey = key;
    // bandeau de l'onglet : animation d'entrée (photo qui se pose, trait qui se dessine, chiffres qui défilent)
    var pb = app.querySelector('.pbanner');
    if (false) {   // v127 : plus d'animation d'entrée du bandeau
      if (!pb.querySelector('.pb-sheen')) { var sh = document.createElement('span'); sh.className = 'pb-sheen'; pb.appendChild(sh); }
      pb.classList.remove('pb-anim'); void pb.offsetWidth; pb.classList.add('pb-anim');
      pb.querySelectorAll('.pb-stats b').forEach(function (el) {
        var to = parseInt(el.textContent, 10); if (!(to > 0) || String(to) !== el.textContent.trim()) return;
        var t0 = performance.now(), d = 900 + Math.min(to, 60) * 8;
        el.textContent = '0';
        (function step(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = String(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); })(t0);
      });
    }
    return;   // v127 : les pages s'affichent directement, sans défilé
    var bar = document.getElementById('pgbar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'pgbar'; document.body.appendChild(bar); }
    bar.classList.remove('go'); void bar.offsetWidth; bar.classList.add('go');
    if (app.querySelector('.homehd')) return;
    var n = 0;
    Array.prototype.forEach.call(app.children, function (c) { c.style.setProperty('--pi', Math.min(n++, 8)); });
    app.querySelectorAll('.grid > .card').forEach(function (c, i) { c.style.setProperty('--ci', Math.min(i, 14)); });
    app.classList.remove('pg-anim'); void app.offsetWidth; app.classList.add('pg-anim');
    clearTimeout(pgT); pgT = setTimeout(function () { app.classList.remove('pg-anim'); }, 1600);
  }

  /* ---------- Chef d'orchestre : quand app.js redessine une page ---------- */
  var busy = false;
  function run() {
    if (busy) return; busy = true;
    requestAnimationFrame(function () {
      busy = false;
      try {
        polish();
        if (!app.querySelector('.homehd')) { document.body.classList.remove('sl-on'); gliding = false; try { pageBanner(); } catch (e) { } try { pageIn(); } catch (e) { } return; }
        buildHome(); layout(); onScroll(); try { pageIn(); } catch (e) { }
      } catch (e) { if (window.console) console.warn('anim.js', e); }
    });
  }
  new MutationObserver(run).observe(app, { childList: true });
  run();
})();
