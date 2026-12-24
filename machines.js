/*
 ===================== SITES, MARQUES, MACHINES (machines.js) =====================
 1) CHOIX DU SITE : à l'arrivée dans l'appli (une fois par session), on choisit son site. Ensuite « Par machine », le Flowsheet,
    les listes de tutos et de fiches ne montrent que ce qui concerne ce site (+ ce qui vaut pour tous les trieurs).
    Le site se change à tout moment avec le bouton « site » du bandeau du haut.
 2) PAR MACHINE : marque → machine → tous les tutos, fiches constructeur, pièces consommables et fiches présentation de la machine.
 3) MODE ADMIN (classes 3 et 4) : boutons « Ajouter » / « Modifier » partout :
      - sites (nom, région, photo, flowsheet lié), marques (nom, abréviations, couleur, modèle), machines (repère, modèle, site) ;
      - depuis la page d'une machine : nouveau tuto, fiche constructeur, pièce consommable, fiche présentation déjà rattachés ;
      - textes de l'accueil (titre, sous-titre) et étapes du process (titre, texte, image).
    Tout est gardé dans MCFG_KEY et part dans donnees.json avec « Exporter pour le site » (comme le reste du contenu).

 COMMENT UN TUTO / UNE FICHE EST RATTACHÉ À UNE MACHINE : on lit son titre + son champ « Machine ».
   Marque + numéro (« RDW 116 », « RedWave 116 », « BINDER 76 », « BIND 80 », « MOG 635 ») ou repère (« CL4 ») → cette machine.
   Marque seule (« Binder+Co CLARITY », « Redwave 1500 CXF ») → toutes les machines de la marque. « Tous trieurs » → partout.
   Les numéros à 4 chiffres (ex. RW1405) sont des numéros de série : ils comptent pour la marque.
*/
(function () {
  if (typeof NAV === 'undefined' || typeof go !== 'function') return;

  /* ---------- VALEURS PAR DÉFAUT (modifiables ensuite dans l'appli, en mode admin) ---------- */
  const DEF_BRANDS = [
    { id: 'redwave', name: 'REDWAVE', short: 'RDW', col: '#d7261e', model: 'Redwave 1500 CXF', m3d: 'redwave', aliases: 'red wave, redwave, rdw, rw' },
    { id: 'binder', name: 'BINDER+CO', short: 'BINDER', col: '#1f6fc2', model: 'Binder+Co Clarity', m3d: 'binder', aliases: 'binder+co, binder + co, binder, bind' },
    { id: 'mogensen', name: 'MOGENSEN', short: 'MOG', col: '#2f8f4e', model: 'Mogensen', m3d: 'mogensen', aliases: 'mogensen, mog' }
  ];
  const DEF_MACHINES = [].concat(
    [116, 121].map(n => ({ k: 'redwave:' + n, brand: 'redwave', num: String(n), site: 'reims' })),
    [76, 78, 80, 93, 95, 807].map(n => ({ k: 'binder:' + n, brand: 'binder', num: String(n), site: 'reims' })),
    [63, 64, 91, 100, 251, 625, 635, 655, 657].map(n => ({ k: 'mogensen:' + n, brand: 'mogensen', num: String(n), site: 'reims' })),
    [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ k: 'binder:CL' + n, brand: 'binder', num: '', label: 'CL' + n, site: 'saint-romain-le-puy', sub: 'Binder+Co Clarity' }))
  );
  // Sites de recyclage du verre de Sibelco France (d'après sibelco.com/en/country/france). lbl = côté du nom sur la carte (l = gauche, r = droite)
  const DEF_SITES = {
    'reims': { name: 'Reims', region: 'Marne · Grand Est', photo: 'fond-verre.jpg', lat: 49.258, lon: 4.032, lbl: 'r',
      addr: '3 Rue Eugène Freyssinet, 51100 Reims', tel: '+33 3 26 85 26 34', hours: 'Lun – Ven : 7h00 – 16h30' },
    'saint-romain-le-puy': { name: 'Saint-Romain-le-Puy', region: 'Loire · Auvergne-Rhône-Alpes', photo: '', lat: 45.558, lon: 4.121, lbl: 'l',
      addr: 'ZA de Chézieu, 42610 Saint-Romain-le-Puy', tel: '+33 4 77 76 07 76', hours: 'Lun – Ven : 8h00 – 12h00 · 14h00 – 17h00' },
    'andrezieux-boutheon': { name: 'Andrézieux-Bouthéon', region: 'Loire · Auvergne-Rhône-Alpes', photo: '', lat: 45.527, lon: 4.262, lbl: 'r',
      addr: 'ZAC les Vollons, 42160 Andrézieux-Bouthéon', tel: '+33 4 77 52 73 70', hours: 'Lun – Jeu : 7h30 – 12h00 · 13h30 – 17h00' },
    'champforgeuil': { name: 'Champforgeuil', region: 'Saône-et-Loire · Bourgogne-Franche-Comté', photo: '', lat: 46.820, lon: 4.835, lbl: 'r',
      addr: 'Route de Demigny, 71530 Champforgeuil', tel: '+33 3 85 41 55 90', hours: 'Lun – Ven : 8h00 – 12h00 · 13h30 – 16h30\nChargement : mêmes horaires' },
    'chatenois': { name: 'Châtenois', region: 'Vosges · Grand Est', photo: '', lat: 48.307, lon: 5.835, lbl: 'b',
      addr: 'Zone Industrielle Le Neuilly, 88170 Châtenois', tel: '+33 3 72 60 04 20', hours: 'Lun – Ven : 8h00 – 12h00 · 14h00 – 17h00\nChargement : 8h00 – 12h00 · 13h00 – 17h00' },
    'saint-menge': { name: 'Saint-Menge', region: 'Vosges · Grand Est', photo: '', lat: 48.287, lon: 5.947, lbl: 'r',
      addr: '1 Route de Gironcourt, 88170 Saint-Menge', tel: '+33 3 29 94 96 55', hours: 'Lun – Ven : 7h00 – 12h30 · 13h30 – 17h00' },
    'crouy': { name: 'Crouy', region: 'Aisne · Hauts-de-France', photo: '', lat: 49.402, lon: 3.355, lbl: 't',
      addr: 'Chemin du Meunier Noir, 02880 Crouy', tel: '+33 3 75 00 33 20', hours: 'Lun – Ven : 8h00 – 12h00 · 14h00 – 17h00\nChargement lun – jeu : 7h30 – 12h00 · 13h30 – 17h00\nChargement ven : 7h30 – 12h00 · 13h30 – 16h00' },
    'saint-vigor-d-ymonville': { name: 'Saint-Vigor-d’Ymonville', region: 'Seine-Maritime · Normandie', photo: '', lat: 49.470, lon: 0.355, lbl: 'l',
      addr: 'Parc du Hode, Parc des Alizés n°5524, 76430 Saint-Vigor-d’Ymonville', tel: '+33 3 23 59 40 17', hours: 'Lun – Ven : 8h30 – 12h00 · 13h30 – 17h30' }
  };
  // bureau Sibelco France (point orange)
  const OFFICE = { id: '_office', name: 'Nemours', office: true, lat: 48.267, lon: 2.697, region: L('Bureau Sibelco France · Business Support', 'Sibelco France office · Business Support'),
    addr: '1 Rue Henri Nestlé, 1er étage, 77140 Nemours', tel: '+33 1 64 28 01 17', hours: '' };
  // carte de France (contour simplifié, projection équirectangulaire à 46,5° N) : x = (lon + 5,2) × cos(46,5°) × 60 ; y = (51,3 − lat) × 60
  const FR_PATH = 'M312.7 15.0 L291.2 21.0 L280.8 34.2 L280.0 54.0 L278.8 66.0 L271.3 74.4 L259.4 82.2 L230.0 92.4 L218.9 108.6 L224.3 112.8 L204.4 120.6 L171.4 114.6 L162.3 102.0 L162.7 97.8 L147.9 99.0 L134.6 94.8 L138.4 114.0 L148.7 147.6 L152.8 159.6 L132.2 159.0 L101.2 166.8 L88.8 151.2 L72.3 148.2 L50.4 154.2 L28.9 162.0 L17.8 178.2 L26.8 183.0 L35.9 192.0 L19.4 196.2 L34.3 210.0 L52.9 205.8 L75.6 214.2 L85.9 228.0 L100.8 222.0 L111.1 240.6 L123.9 241.8 L128.0 251.4 L121.8 261.0 L134.6 276.6 L141.3 288.0 L167.3 308.4 L173.5 321.0 L172.2 340.8 L170.6 343.8 L165.2 378.0 L163.1 399.0 L161.1 426.0 L155.3 459.0 L150.3 469.2 L141.3 475.8 L163.6 488.4 L183.8 501.0 L193.3 510.0 L214.8 516.0 L241.6 516.6 L274.7 522.0 L288.3 528.0 L305.6 532.8 L332.9 530.4 L345.7 531.6 L340.7 525.0 L340.3 513.0 L340.7 504.0 L346.9 489.0 L359.3 481.2 L367.6 474.0 L377.9 466.2 L388.2 471.0 L397.7 471.0 L419.2 474.0 L436.6 480.0 L443.6 485.4 L459.7 492.0 L468.8 495.0 L489.4 483.0 L493.6 472.8 L504.3 465.0 L515.0 456.0 L524.5 451.2 L531.5 432.0 L503.9 423.0 L497.7 408.0 L501.8 387.0 L488.6 372.0 L508.8 363.0 L503.9 342.0 L495.6 327.0 L501.8 321.0 L495.6 310.2 L472.1 306.0 L466.7 303.0 L466.7 282.0 L481.2 261.0 L501.8 240.0 L503.9 231.0 L527.8 223.2 L526.6 204.0 L528.7 180.0 L536.9 162.0 L554.7 139.8 L541.0 135.0 L523.7 129.0 L505.9 130.8 L492.7 127.8 L483.2 111.0 L466.7 109.8 L454.3 105.0 L440.7 108.0 L415.1 90.0 L415.1 69.0 L396.5 81.0 L386.2 79.2 L388.2 61.8 L377.9 60.0 L363.5 48.0 L351.1 48.0 L344.9 33.0 L334.5 36.0 L322.1 27.0 L318.0 13.2Z M603.0 498.0 L605.1 516.0 L609.2 540.0 L603.0 561.0 L598.0 582.0 L593.9 595.2 L578.2 585.0 L575.3 562.8 L570.0 549.0 L576.2 523.8 L590.6 514.2 L598.9 517.2 L600.9 498.0Z';
  const mapXY = (lat, lon) => [(lon + 5.2) * Math.cos(46.5 * Math.PI / 180) * 60, (51.3 - lat) * 60];
  const GENERIC = ['tous trieurs', 'all sorters'];
  const TYPES = [['constructeur', 'nav_cons'], ['consommables', 'nav_cons2'], ['presentation', 'nav_pres']];

  /* ---------- petites icônes (SVG, pas d'emoji) ---------- */
  const SV = p => `<svg class="mxi" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I_PIN = SV('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>');
  const I_DOWN = SV('<path d="M6 9l6 6 6-6"/>'), I_RIGHT = SV('<path d="M5 12h14M13 6l6 6-6 6"/>'), I_CHEV = SV('<path d="M9 6l6 6-6 6"/>');
  const I_CHECK = SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), I_PLUS = SV('<path d="M12 5v14M5 12h14"/>'), I_EDIT = SV('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>');
  window.MXI = { pin: I_PIN, down: I_DOWN, right: I_RIGHT, chev: I_CHEV, check: I_CHECK, plus: I_PLUS, edit: I_EDIT };

  /* ---------- configuration modifiable (mode admin) ---------- */
  const MCFG_KEY = 'sibelco_machcfg_v1';
  try { if (typeof SH_OBJ !== 'undefined' && !SH_OBJ.includes(MCFG_KEY)) SH_OBJ.push(MCFG_KEY); } catch (e) { }   // partagé par donnees.json
  const cfg = () => { try { const c = JSON.parse(localStorage.getItem(MCFG_KEY)) || {}; ['brands', 'machines', 'sites', 'home'].forEach(k => { c[k] = c[k] || {}; }); return c; } catch (e) { return { brands: {}, machines: {}, sites: {}, home: {} }; } };
  function cfgSave(c) {
    try { localStorage.setItem(MCFG_KEY, JSON.stringify(c)); } catch (e) { toast(L('Stockage plein : image trop lourde ?', 'Storage full: image too large?')); return false; }
    rebuild(); return true;
  }
  const ADM = () => typeof canEditTutos === 'function' && canEditTutos();
  const fold_ = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const slug = s => fold_(s).replace(/\(.*?\)/g, '').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let BRANDS = [], MACHINES = [], SITEDEF = {};
  function rebuild() {
    const c = cfg();
    BRANDS = DEF_BRANDS.map(b => Object.assign({}, b, c.brands[b.id] || {})).concat(Object.keys(c.brands).filter(id => !DEF_BRANDS.some(b => b.id === id)).map(id => Object.assign({ id: id }, c.brands[id])))
      .filter(b => !b.hidden && b.name);
    BRANDS.forEach(b => {
      const al = String(b.aliases || b.name).split(',').map(x => x.trim()).filter(Boolean).sort((x, y) => y.length - x.length).map(x => reEsc(fold_(x)).replace(/\s+/g, '\\s*'));
      b.re = new RegExp('\\b(?:' + (al.join('|') || reEsc(fold_(b.name))) + ')\\s*-?\\s*(\\d{2,4})?\\b', 'gi');
      b.short = b.short || b.name;
    });
    MACHINES = DEF_MACHINES.map(m => Object.assign({}, m, c.machines[m.k] || {})).concat(Object.keys(c.machines).filter(k => !DEF_MACHINES.some(m => m.k === k)).map(k => Object.assign({ k: k }, c.machines[k])))
      .filter(m => !m.hidden && BRANDS.some(b => b.id === m.brand));
    MACHINES.forEach(m => { if (m.label) m.re = new RegExp('\\b' + reEsc(fold_(m.label)).replace(/^([a-z]+)\s*(\d+)$/, '$1\\s*-?\\s*$2') + '\\b', 'i'); });
    SITEDEF = {};
    Object.keys(DEF_SITES).forEach(id => { SITEDEF[id] = Object.assign({}, DEF_SITES[id], c.sites[id] || {}); });
    Object.keys(c.sites).forEach(id => { if (!SITEDEF[id]) SITEDEF[id] = Object.assign({}, c.sites[id]); });
    Object.keys(SITEDEF).forEach(id => { if (SITEDEF[id].hidden) delete SITEDEF[id]; });
  }
  rebuild();

  const brandOf = id => BRANDS.find(b => b.id === id);
  const mOf = k => MACHINES.find(m => m.k === k);
  const label = k => { const m = mOf(k); if (m && m.label) return m.label; const [b, n] = String(k).split(':'); const br = brandOf(b); return (br ? br.short : b) + ' ' + n; };
  const shortNum = k => { const m = mOf(k); return m && m.label ? m.label : String(k).split(':')[1]; };

  // lit un tuto / une fiche → { keys:[machines], brands:[marques entières], generic }
  function classify(o) {
    const txt = fold_((o.title || '') + ' ' + (o.machine || '') + ' ' + (o.title_en || ''));
    const r = { keys: [], brands: [], generic: GENERIC.includes(fold_(o.machine).trim()) };
    BRANDS.forEach(b => {
      b.re.lastIndex = 0; let m, hit = false;
      while ((m = b.re.exec(txt))) {
        hit = true;
        if (m[1] && m[1].length <= 3) { const k = b.id + ':' + (+m[1]); if (!r.keys.includes(k)) r.keys.push(k); }
      }
      if (hit) r.brands.push(b.id);
    });
    MACHINES.forEach(m => { if (m.re && m.re.test(txt) && !r.keys.includes(m.k)) r.keys.push(m.k); });
    r.brands = r.brands.filter(b => !r.keys.some(k => k.startsWith(b + ':')));
    return r;
  }

  /* ---------- SITES ---------- */
  const SKEY = 'sibelco_cursite';
  function sites() {
    const out = [], c = cfg();
    const add = (id, name, flow) => { let x = out.find(o => o.id === id); if (!x) { x = { id: id, name: name, flow: '' }; out.push(x); } if (flow && (!x.flow || flow.exact)) x.flow = flow.id; return x; };
    (typeof FLOW_SITES !== 'undefined' ? FLOW_SITES : []).forEach(f => { const id = slug(f.name); if (id && SITEDEF[id]) add(id, SITEDEF[id].name, { id: f.id, exact: !/\(/.test(f.name) }); else if (id && !(c.sites[id] && c.sites[id].hidden)) add(id, f.name.replace(/\(.*?\)/g, '').trim(), { id: f.id, exact: !/\(/.test(f.name) }); });
    Object.keys(SITEDEF).forEach(id => add(id, SITEDEF[id].name));
    out.forEach(x => { const d = SITEDEF[x.id] || {}; x.name = d.name || x.name; x.region = d.region || ''; x.photo = d.photo || ''; x.lat = d.lat !== undefined && d.lat !== '' ? +d.lat : null; x.lon = d.lon !== undefined && d.lon !== '' ? +d.lon : null; x.lbl = d.lbl || ''; x.addr = d.addr || ''; x.tel = d.tel || ''; x.hours = d.hours || ''; if (d.flow !== undefined && d.flow !== 'auto') x.flow = d.flow; });
    return out;
  }
  function curSite() {
    const all = sites(); let id = ''; try { id = localStorage.getItem(SKEY) || ''; } catch (e) { }
    if (!all.some(x => x.id === id) && typeof settings !== 'undefined' && settings && settings.site) id = slug(settings.site);
    return all.find(x => x.id === id) || all.find(x => x.id === 'reims') || all[0] || { id: 'reims', name: 'Reims', flow: '' };
  }
  const siteHas = (S, k) => MACHINES.some(m => m.k === k && m.site === S);
  function onSite(o) {
    const S = curSite().id, c = classify(o);
    if (c.generic) return true;
    const known = c.keys.filter(k => mOf(k));
    if (known.length && !known.some(k => siteHas(S, k))) return false;
    if (!c.keys.length && c.brands.length && !c.brands.some(b => MACHINES.some(m => m.site === S && m.brand === b))) return false;
    return true;
  }
  function setSite(id) {
    try { localStorage.setItem(SKEY, id); sessionStorage.setItem('sib_site_ok', '1'); } catch (e) { }
    closePicker(); headerChip(); rerender();
    toast(L('Site : ', 'Site: ') + curSite().name);
  }
  function rerender() {
    try { buildNav(); } catch (e) { }
    try {
      if (state.section === 'machines') renderMachine(state.mach || 'm:');
      else if (state.section === 'flowsheet') renderFlow(curSite().flow || undefined);
      else if (state.view === 'equipe' && typeof renderOrg === 'function') renderOrg();
      else if (state.view === 'home') renderHome();
      else if (typeof renderSection === 'function') renderSection(); else renderHome();
    } catch (e) { renderHome(); }
  }
  function closePicker() { const o = document.getElementById('sitePick'); if (o) { o.classList.add('out'); setTimeout(() => o.remove(), 300); } document.body.classList.remove('sp-open'); }
  // écarte les points trop proches sur la carte (ex. Châtenois / Saint-Menge) pour qu'on puisse cliquer sur chacun
  function spread(pts, minD) {
    for (let it = 0; it < 40; it++) { let moved = false;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= minD) continue; moved = true;
        if (d < .01) { dx = 1; dy = 0; d = 1; }
        if (Math.abs(dx) < Math.abs(dy) * .4 && a.lbl !== b.lbl) { dx = (a.lbl === 'l' ? 1 : -1); dy = 0; d = 1; }   // côte à côte quand les noms sont de chaque côté
        const k = (minD - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
      }
      if (!moved) break; }
    return pts;
  }
  const telHref = t => 'tel:' + String(t).replace(/[^\d+]/g, '');
  const mapsHref = x => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Sibelco ' + (x.addr || x.name));
  function hoursHtml(h) {
    const rows = String(h || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    if (!rows.length) return `<p class="sp-na">${L('Horaires non renseignés', 'Opening hours not set')}</p>`;
    return `<dl class="sp-hours">${rows.map(l => { const i = l.indexOf(' : '); return i > 0 ? `<dt>${esc(l.slice(0, i))}</dt><dd>${esc(l.slice(i + 3))}</dd>` : `<dd class="w">${esc(l)}</dd>`; }).join('')}</dl>`;
  }
  let PICK = null;
  function siteInfo(id) {
    const o = document.getElementById('sitePick'); if (!o || !PICK) return;
    const left = o.querySelector('.sp-left');
    if (!id) { o.querySelectorAll('.sel').forEach(e => e.classList.remove('sel')); const c0 = o.querySelector('.sp-info2'); if (c0) c0.remove(); left.classList.remove('info'); return; }
    const x = id === OFFICE.id ? OFFICE : PICK.all.find(s => s.id === id); if (!x) return;
    o.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
    o.querySelectorAll(`[data-s="${id}"]`).forEach(e => e.classList.add('sel'));
    const cur = curSite().id === id, n = MACHINES.filter(m => m.site === id).length;
    let c = o.querySelector('.sp-info2'); if (!c) { c = document.createElement('div'); c.className = 'sp-info2'; left.querySelector('.sp-sub').after(c); }
    left.classList.add('info');
    c.innerHTML = `<button type="button" class="sp-back" onclick="mxSiteInfo('')">${SV('<path d="M19 12H5M11 6l-6 6 6 6"/>')}${L('Tous les sites', 'All sites')}</button>
      <p class="sp-itype${x.office ? ' off' : ''}"><i></i>${x.office ? L('Bureau', 'Office') : L('Recyclage du verre', 'Glass recycling')}${cur ? ' · ' + L('votre site', 'your site') : ''}</p>
      <h3>${esc(x.name)}</h3>${x.region ? `<p class="sp-ireg">${esc(x.region)}${n ? ' · ' + n + ' ' + L('trieurs', 'sorters') : ''}</p>` : ''}
      <ul class="sp-facts">
        <li>${I_PIN}<span>${x.addr ? esc(x.addr) : `<span class="sp-na">${L('Adresse non renseignée', 'Address not set')}</span>`}</span></li>
        <li>${SV('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>')}<span>${x.tel ? `<a href="${telHref(x.tel)}">${esc(x.tel)}</a>` : `<span class="sp-na">${L('Téléphone non renseigné', 'Phone not set')}</span>`}</span></li>
        ${x.office ? '' : `<li>${SV('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>')}<span>${hoursHtml(x.hours)}</span></li>`}
      </ul>
      <div class="sp-iact">${x.office ? '' : `<button type="button" class="sp-go" onclick="mxSetSite('${x.id}')">${cur ? L('Continuer sur ce site', 'Continue on this site') : L('Choisir ce site', 'Choose this site')}${I_RIGHT}</button>`}
        ${x.addr ? `<a class="sp-map" href="${mapsHref(x)}" target="_blank" rel="noopener">${L('Itinéraire', 'Directions')}</a>` : ''}
        ${PICK.adm && !x.office ? `<button type="button" class="sp-map" onclick="mxEditSite('${x.id}')">${I_EDIT}${L('Modifier', 'Edit')}</button>` : ''}</div>`;
    c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
    if (innerWidth < 760 || document.documentElement.classList.contains('vw-phone')) c.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function sitePicker(force) {
    const old = document.getElementById('sitePick'); if (old) old.remove();
    const all = sites().sort((a, b) => a.name.localeCompare(b.name, 'fr')), cur = curSite(), adm = ADM();
    PICK = { all: all, adm: adm };
    const onMap = spread(all.filter(x => x.lat != null && x.lon != null && !isNaN(x.lat) && !isNaN(x.lon)).map(x => { const [px, py] = mapXY(x.lat, x.lon); return Object.assign({}, x, { x: px, y: py }); }), 34);
    const o = document.createElement('div'); o.id = 'sitePick'; o.className = 'sitepick spmap'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    const dot = x => { const cx = +x.x.toFixed(1), cy = +x.y.toFixed(1), right = x.lbl ? x.lbl === 'r' : cx < 430;
      return `<g class="sp-dot${x.id === cur.id ? ' cur' : ''}" data-s="${x.id}" tabindex="0" role="button" aria-label="${esc(x.name)}" onclick="mxSiteInfo('${x.id}')" onkeydown="if(event.key==='Enter')mxSiteInfo('${x.id}')">
        <circle class="sp-halo" cx="${cx}" cy="${cy}" r="20"/>${x.id === cur.id ? `<circle class="sp-ring" cx="${cx}" cy="${cy}" r="15"/>` : ''}<circle class="sp-c" cx="${cx}" cy="${cy}" r="9.5"/>
        ${x.lbl === 't' ? `<text x="${cx}" y="${cy - 19}" text-anchor="middle">${esc(x.name)}</text>` : x.lbl === 'b' ? `<text x="${cx}" y="${cy + 32}" text-anchor="middle">${esc(x.name)}</text>` : `<text x="${right ? cx + 19 : cx - 19}" y="${cy + 5}" text-anchor="${right ? 'start' : 'end'}">${esc(x.name)}</text>`}</g>`; };
    const [ox, oy] = mapXY(OFFICE.lat, OFFICE.lon);
    o.innerHTML = `<div class="sp-grid">
      <div class="sp-left"><p class="sp-eye">Sibelco · ${L('Tri optique du verre', 'Optical glass sorting')}</p>
        <h2 class="sp-out"><span>${L('Choisissez', 'Select')}</span><span>${L('votre site', 'your site')}</span></h2>
        <p class="sp-sub">${L('Touchez un site pour voir son adresse, son téléphone et ses horaires. Machines, flowsheet, tutos et fiches s’adaptent au site choisi.', 'Tap a site to see its address, phone and opening hours. Machines, flowsheet, tutorials and sheets adapt to the chosen site.')}</p>
        <div class="sp-list">${all.map(x => `<div class="sp-row${x.id === cur.id ? ' cur' : ''}" data-s="${x.id}">
            <button type="button" class="sp-item" onclick="mxSiteInfo('${x.id}')"><i class="sp-b"></i>
            <span class="sp-itx"><span class="sp-iname">${esc(x.name)}</span><span class="sp-imeta">${esc((x.region || '').split(' · ')[0])}${MACHINES.filter(m => m.site === x.id).length ? ' · ' + MACHINES.filter(m => m.site === x.id).length + ' ' + L('trieurs', 'sorters') : ''}</span></span>${I_CHEV}</button>
            ${adm ? `<button type="button" class="sp-iedit" onclick="mxEditSite('${x.id}')" title="${L('Modifier le site', 'Edit site')}">${I_EDIT}</button>` : ''}</div>`).join('')}</div>
        <div class="sp-foot">${adm ? `<button type="button" class="sp-addl" onclick="mxEditSite('')">${I_PLUS}${L('Ajouter un site', 'Add a site')}</button>` : ''}
        ${force ? `<button type="button" class="sp-close" onclick="mxClosePicker()">${L('Fermer', 'Close')}</button>` : ''}</div></div>
      <div class="sp-right"><svg class="sp-fr" viewBox="-10 -10 630 620" aria-hidden="false"><path class="sp-land" d="${FR_PATH}"/>
        <g class="sp-office" data-s="${OFFICE.id}" tabindex="0" role="button" onclick="mxSiteInfo('${OFFICE.id}')"><circle cx="${ox}" cy="${oy}" r="9.5"/><text x="${ox - 17}" y="${oy + 5}" text-anchor="end">${esc(OFFICE.name)}</text></g>${onMap.map(dot).join('')}</svg>
        <div class="sp-legend"><span><i class="lg-off"></i>${L('Bureau', 'Office')}</span><span><i></i>${L('Recyclage du verre', 'Glass recycling')}</span><span><i class="lg-cur"></i>${L('Votre site', 'Your site')}</span></div></div></div>`;
    document.body.appendChild(o); document.body.classList.add('sp-open');
    o.addEventListener('keydown', e => { if (e.key === 'Escape' && o.querySelector('.sp-info2')) { e.stopPropagation(); siteInfo(''); } });
    // survol : la ligne de la liste et le point de la carte s'allument ensemble
    o.querySelectorAll('[data-s]').forEach(el => { const id = el.dataset.s;
      el.addEventListener('pointerenter', () => o.querySelectorAll(`[data-s="${id}"]`).forEach(z => z.classList.add('hov')));
      el.addEventListener('pointerleave', () => o.querySelectorAll(`[data-s="${id}"]`).forEach(z => z.classList.remove('hov'))); });
  }
  const imgSrc = p => (typeof imgUrl === 'function' && !/^(data:|https?:|\.?\/|[\w-]+\.(jpe?g|png|webp))/i.test(p)) ? imgUrl(p) : p;
  function headerChip() {
    const h = document.querySelector('header'); if (!h) return;
    let b = document.getElementById('bSite');
    if (!b) { b = document.createElement('button'); b.id = 'bSite'; b.type = 'button'; b.className = 'sitechip'; b.onclick = () => sitePicker(true);
      const ins = document.getElementById('bInstall'); if (ins && ins.parentNode) ins.parentNode.insertBefore(b, ins); else h.appendChild(b); }
    const nm = curSite().name;
    try { I18N.fr.app_sub = 'Trieurs optiques – verre · Sibelco ' + nm; I18N.en.app_sub = 'Optical glass sorters · Sibelco ' + nm;
      I18N.fr.footer = I18N.fr.footer.replace(/Sibelco .*$/, 'Sibelco ' + nm); I18N.en.footer = I18N.en.footer.replace(/Sibelco .*$/, 'Sibelco ' + nm);
      document.querySelectorAll('[data-i18n="app_sub"]').forEach(e => { e.textContent = T('app_sub'); }); } catch (e) { }
    b.innerHTML = I_PIN + '<span class="sc-n">' + esc(nm) + '</span>' + I_DOWN;
    b.title = L('Changer de site', 'Change site');
  }

  /* ---------- FORMULAIRE (fenêtre) pour le mode admin ---------- */
  function resizeImg(file, max) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', .82)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
  }
  // fields : [{k, label, type:'text'|'textarea'|'color'|'select'|'image', val, opts:[[val,label]], help}]
  function form(title, fields, onSave, onDel, delLabel) {
    const old = document.getElementById('mxForm'); if (old) old.remove();
    const o = document.createElement('div'); o.id = 'mxForm'; o.className = 'mx-modal'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    const fld = f => {
      const id = 'mxf_' + f.k, v = f.val == null ? '' : f.val;
      let inp;
      if (f.type === 'textarea') inp = `<textarea id="${id}" rows="5">${esc(v)}</textarea>`;
      else if (f.type === 'select') inp = `<select id="${id}">${f.opts.map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
      else if (f.type === 'color') inp = `<input id="${id}" type="color" value="${esc(v || '#2d8fe0')}">`;
      else if (f.type === 'image') inp = `<div class="mx-img"><span class="mx-imgpv" id="${id}_pv"${v ? ` style="background-image:url('${imgSrc(v)}')"` : ''}></span><label class="btn small">${L('Choisir une image…', 'Choose an image…')}<input id="${id}" type="file" accept="image/*" class="hidden"></label>${v ? `<button type="button" class="small" data-clear="${id}">${L('Retirer', 'Remove')}</button>` : ''}</div>`;
      else inp = `<input id="${id}" value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>`;
      return `<label for="${id}">${esc(f.label)}</label>${inp}${f.help ? `<p class="meta">${esc(f.help)}</p>` : ''}`;
    };
    o.innerHTML = `<div class="mx-mbox"><h3>${esc(title)}</h3><div class="mx-mbody">${fields.map(fld).join('')}</div>
      <div class="mx-mact">${onDel ? `<button type="button" class="danger" data-act="del">${delLabel ? esc(delLabel) : L('Supprimer', 'Delete')}</button>` : ''}<span style="flex:1"></span>
      <button type="button" data-act="cancel">${L('Annuler', 'Cancel')}</button><button type="button" class="primary" data-act="save">${L('Enregistrer', 'Save')}</button></div></div>`;
    document.body.appendChild(o);
    const imgs = {};
    fields.filter(f => f.type === 'image').forEach(f => {
      imgs[f.k] = f.val || '';
      const inp = o.querySelector('#mxf_' + f.k);
      inp.addEventListener('change', async () => { const fl = inp.files && inp.files[0]; if (!fl) return; try { imgs[f.k] = await resizeImg(fl, f.max || 1400); o.querySelector('#mxf_' + f.k + '_pv').style.backgroundImage = `url('${imgs[f.k]}')`; } catch (e) { toast(L('Image illisible', 'Unreadable image')); } });
      const cl = o.querySelector(`[data-clear="mxf_${f.k}"]`); if (cl) cl.onclick = () => { imgs[f.k] = ''; o.querySelector('#mxf_' + f.k + '_pv').style.backgroundImage = ''; };
    });
    const close = () => o.remove();
    o.addEventListener('click', async e => {
      const a = e.target.closest('[data-act]'); if (!a) { if (e.target === o) close(); return; }
      if (a.dataset.act === 'cancel') return close();
      if (a.dataset.act === 'del') { if (!(typeof askOk === 'function' ? await askOk(delLabel ? delLabel + ' ?' : L('Supprimer définitivement ?', 'Delete permanently?')) : confirm(L('Supprimer ?', 'Delete?')))) return; close(); onDel(); return; }
      const out = {}; fields.forEach(f => { out[f.k] = f.type === 'image' ? imgs[f.k] : (o.querySelector('#mxf_' + f.k).value || '').trim(); });
      if (onSave(out) !== false) close();
    });
    setTimeout(() => { const i = o.querySelector('input:not([type=file]),textarea,select'); if (i) i.focus(); }, 50);
  }

  /* ---------- éditeurs admin ---------- */
  function editSite(id) {
    if (!ADM()) return;
    const s = id ? sites().find(x => x.id === id) || {} : {}, flows = (typeof FLOW_SITES !== 'undefined' ? FLOW_SITES : []);
    const d = id ? (cfg().sites[id] || {}) : {};
    form(id ? L('Modifier le site', 'Edit site') + ' · ' + s.name : L('Ajouter un site', 'Add a site'), [
      { k: 'name', label: L('Nom du site', 'Site name'), val: s.name || '', ph: 'Ex : Lisieux' },
      { k: 'region', label: L('Région (petite ligne sous le nom)', 'Region (small line under the name)'), val: s.region || '' },
      { k: 'flow', label: L('Flowsheet de l’usine', 'Plant flowsheet'), type: 'select', val: d.flow !== undefined ? d.flow : 'auto',
        opts: [['auto', L('Automatique (même nom)', 'Automatic (same name)')], ['', L('Aucun', 'None')]].concat(flows.map(f => [f.id, f.name])),
        help: L('Pour ajouter le plan d’un nouveau site : onglet Convertisseur > Ajouter un flowsheet, puis choisissez-le ici.', 'To add a new site plan: Converter tab > Add a flowsheet, then pick it here.') },
      { k: 'lat', label: L('Position sur la carte : latitude', 'Map position: latitude'), val: s.lat != null ? s.lat : '', ph: 'Ex : 49.258',
        help: L('Dans Google Maps : clic droit sur l’usine, puis cliquez sur les chiffres pour les copier (ex : 49.258, 4.032).', 'In Google Maps: right-click the plant, then click the numbers to copy them (e.g. 49.258, 4.032).') },
      { k: 'lon', label: L('Position sur la carte : longitude', 'Map position: longitude'), val: s.lon != null ? s.lon : '', ph: 'Ex : 4.032' },
      { k: 'addr', label: L('Adresse', 'Address'), val: s.addr || '', ph: 'Ex : 3 Rue Eugène Freyssinet, 51100 Reims' },
      { k: 'tel', label: L('Téléphone', 'Phone'), val: s.tel || '', ph: '+33 3 26 85 26 34' },
      { k: 'hours', label: L('Horaires d’ouverture (une ligne par créneau)', 'Opening hours (one line per slot)'), type: 'textarea', val: s.hours || '', help: L('Format : « Lun – Ven : 8h00 – 12h00 · 14h00 – 17h00 »', 'Format: “Mon – Fri : 8h00 – 12h00 · 14h00 – 17h00”') },
      { k: 'photo', label: L('Photo du site', 'Site photo'), type: 'image', val: s.photo || '' }
    ], v => {
      if (v.lat && /,/.test(v.lat) && !v.lon) { const p = v.lat.split(','); v.lat = p[0].trim(); v.lon = (p[1] || '').trim(); }
      v.lat = v.lat.replace(',', '.'); v.lon = v.lon.replace(',', '.');
      if (!v.name) { toast(L('Donnez un nom au site', 'Give the site a name')); return false; }
      const c = cfg(), nid = id || slug(v.name); if (!nid) return false;
      if (!id && sites().some(x => x.id === nid)) { toast(L('Ce site existe déjà', 'This site already exists')); return false; }
      c.sites[nid] = Object.assign({}, c.sites[nid] || {}, { name: v.name, region: v.region, flow: v.flow, photo: v.photo, lat: v.lat, lon: v.lon, addr: v.addr, tel: v.tel, hours: v.hours, hidden: false });
      if (cfgSave(c)) { toast(L('Site enregistré', 'Site saved')); if (document.getElementById('sitePick')) { sitePicker(true); siteInfo(nid); } headerChip(); rerender(); }
    }, id ? () => { const c = cfg(); c.sites[id] = Object.assign({}, c.sites[id] || {}, { hidden: true }); cfgSave(c); if (curSite().id === id) { try { localStorage.removeItem(SKEY); } catch (e) { } } if (document.getElementById('sitePick')) sitePicker(true); headerChip(); rerender(); toast(L('Site supprimé', 'Site deleted')); } : null);
  }
  function editBrand(id) {
    if (!ADM()) return;
    const b = id ? brandOf(id) || {} : {};
    form(id ? L('Modifier la marque', 'Edit brand') + ' · ' + b.name : L('Ajouter une marque', 'Add a brand'), [
      { k: 'name', label: L('Nom de la marque', 'Brand name'), val: b.name || '', ph: 'Ex : TOMRA' },
      { k: 'short', label: L('Abréviation sur les cartes', 'Short name on cards'), val: b.short || '', ph: 'Ex : TOM' },
      { k: 'model', label: L('Modèle principal', 'Main model'), val: b.model || '' },
      { k: 'aliases', label: L('Façons d’écrire la marque dans les titres (séparées par des virgules)', 'Ways the brand is written in titles (comma-separated)'), val: b.aliases || '', help: L('Ex : tomra, tom. Un tuto « TOM 12 » ira alors sur la machine 12.', 'e.g. tomra, tom. A tutorial “TOM 12” then goes to machine 12.') },
      { k: 'col', label: L('Couleur', 'Colour'), type: 'color', val: b.col || '#2d8fe0' }
    ], v => {
      if (!v.name) { toast(L('Donnez un nom', 'Give a name')); return false; }
      const c = cfg(), nid = id || slug(v.name); if (!id && brandOf(nid)) { toast(L('Cette marque existe déjà', 'This brand already exists')); return false; }
      c.brands[nid] = Object.assign({}, c.brands[nid] || {}, { name: v.name, short: v.short || v.name, model: v.model, aliases: v.aliases || v.name, col: v.col, hidden: false });
      if (cfgSave(c)) { toast(L('Marque enregistrée', 'Brand saved')); id ? renderModels(nid) : renderBrands(); }
    }, id ? () => { const c = cfg(); c.brands[id] = Object.assign({}, c.brands[id] || {}, { hidden: true }); cfgSave(c); renderBrands(); } : null);
  }
  function editMachine(k, bid) {
    if (!ADM()) return;
    const m = k ? mOf(k) || {} : { brand: bid, site: curSite().id }, b = brandOf(m.brand) || {};
    form(k ? L('Modifier la machine', 'Edit machine') + ' · ' + label(k) : L('Ajouter une machine', 'Add a machine') + ' · ' + (b.name || ''), [
      { k: 'num', label: L('Numéro de la machine (repère du flowsheet)', 'Machine number (flowsheet tag)'), val: m.label || m.num || '', ph: 'Ex : 116  ou  CL4',
        help: L('Un nombre (116) s’affiche « ' + (b.short || '') + ' 116 ». Un repère avec lettres (CL4) s’affiche tel quel.', 'A number (116) shows as “' + (b.short || '') + ' 116”. A tag with letters (CL4) shows as is.') },
      { k: 'sub', label: L('Modèle / description', 'Model / description'), val: m.sub || '', ph: b.model || '' },
      { k: 'brand', label: L('Marque', 'Brand'), type: 'select', val: m.brand, opts: BRANDS.map(x => [x.id, x.name]) },
      { k: 'site', label: L('Site', 'Site'), type: 'select', val: m.site || curSite().id, opts: sites().map(x => [x.id, x.name]) },
      { k: 'photo', label: L('Photo de la machine', 'Machine photo'), type: 'image', val: m.photo || '', max: 1000 }
    ], v => {
      const raw = v.num.replace(/\s+/g, ''); if (!raw) { toast(L('Indiquez le numéro', 'Enter the number')); return false; }
      const isNum = /^\d{1,4}$/.test(raw), nk = v.brand + ':' + (isNum ? String(+raw) : raw.toUpperCase());
      const c = cfg();
      if (k && k !== nk) { if (DEF_MACHINES.some(x => x.k === k)) c.machines[k] = Object.assign({}, c.machines[k] || {}, { hidden: true }); else delete c.machines[k]; }
      if (!k && mOf(nk)) { toast(L('Cette machine existe déjà', 'This machine already exists')); return false; }
      c.machines[nk] = { brand: v.brand, num: isNum ? String(+raw) : '', label: isNum ? '' : raw.toUpperCase(), sub: v.sub, site: v.site, photo: v.photo || '', hidden: false };
      if (cfgSave(c)) { toast(L('Machine enregistrée', 'Machine saved')); k ? renderMach(nk) : renderModels(v.brand); }
    }, k ? () => { const c = cfg(); if (DEF_MACHINES.some(x => x.k === k)) c.machines[k] = Object.assign({}, c.machines[k] || {}, { hidden: true }); else delete c.machines[k]; cfgSave(c); renderModels(m.brand); } : null);
  }
  // nouveau tuto / fiche déjà rattaché à la machine
  function addDoc(kind, k) {
    const lb = label(k);
    if (kind === 'tuto') { if (typeof newTuto !== 'function') return; newTuto(); if (state.draft) { state.draft.machine = lb; renderEditor(); } return; }
    if (typeof editFiche !== 'function') return; editFiche('', kind); if (state.fd) { state.fd.machine = lb; renderFicheEditor(); }
  }

  /* ---------- index des documents par machine (site choisi) ---------- */
  const visT = () => tutos.filter(t => (typeof tutoVisible !== 'function' || tutoVisible(t)));
  function index() {
    const S = curSite().id, M = {}; MACHINES.filter(m => m.site === S).forEach(m => { M[m.k] = { t: [], f: [], sub: m.sub || '' }; });
    const B = {}; BRANDS.forEach(b => { B[b.id] = { t: [], f: [] }; });
    const G = { t: [], f: [] };
    const add = (o, kind) => {
      const c = classify(o);
      c.keys.forEach(k => { if (!M[k]) return; M[k][kind].push(o);
        const mm = String(o.machine || '').trim(); if (mm && !GENERIC.includes(fold_(mm)) && !/^non pr|^not spec|^ex|^e\.g/i.test(mm) && mm.length > label(k).length) M[k].sub = M[k].sub || mm; });
      c.brands.forEach(b => { if (B[b]) B[b][kind].push(o); });
      if (c.generic) G[kind].push(o);
    };
    visT().forEach(t => add(t, 't')); fiches.forEach(f => add(f, 'f'));
    return { M, B, G };
  }
  const num = k => +String(k.split(':')[1]).replace(/\D/g, '');
  const machinesOf = (I, bid) => Object.keys(I.M).filter(k => k.startsWith(bid + ':')).sort((a, b) => num(a) - num(b) || a.localeCompare(b));
  const pl = (n, fr, en) => n + ' ' + L(fr, en) + (n > 1 ? 's' : '');
  const nF = (arr, type) => arr.filter(f => f.type === type).length;

  /* ---------- petits morceaux d'interface ---------- */
  const ico = k => (typeof icoSVG === 'function' ? icoSVG(k) : '');
  function banner(eyebrow, title, sub, right, col) {
    return `<section class="pbanner mx-ban"${col ? ` style="--bc:${col}"` : ''}><div class="pb-txt"><p class="pb-eye">${eyebrow}</p><h2>${title}</h2>${sub ? `<p class="pb-sub">${sub}</p>` : ''}</div>${right ? `<div class="pb-right">${right}</div>` : ''}</section>`;
  }
  const crumbs = parts => `<nav class="mx-crumbs noprint">${parts.map((p, i) => i < parts.length - 1 ? `<button type="button" onclick="${p[1]}">${esc(p[0])}</button>${I_CHEV}` : `<b>${esc(p[0])}</b>`).join('')}</nav>`;
  const stats = list => `<div class="pb-stats">${list.map(s => `<div><b>${s[0]}</b><span>${esc(s[1])}</span></div>`).join('')}</div>`;
  const admBar = btns => ADM() ? `<div class="mx-adm noprint"><span class="mx-admk">${L('Mode admin', 'Admin mode')}</span>${btns.join('')}</div>` : '';
  const aBtn = (txt, js, icon) => `<button type="button" onclick="${js}">${icon || I_PLUS}${esc(txt)}</button>`;
  function ficheCard(f, badge) {
    const tl = { constructeur: T('nav_cons'), consommables: T('nav_cons2'), presentation: T('nav_pres') }[f.type] || '';
    return `<div class="card tcard" onclick="openFiche('${f.id}')"><div class="cover c-${esc(f.type)}${f.cover ? '' : ' fill'}">${f.cover || illFiche(f) ? `<img src="${f.cover ? imgUrl(f.cover) : illFiche(f)}" alt="" loading="lazy">` : ico(f.type)}</div>
      <h3>${esc(f.title)}</h3><div class="meta"><span>${esc(tl)}</span>${badge ? `<span class="mx-badge">${esc(badge)}</span>` : ''}</div></div>`;
  }
  const tutoCard = t => cardHTML(view(t));
  const setState = (mach) => { state.view = 'machine'; state.section = 'machines'; state.mach = mach; buildNav(); $('filters').classList.add('hidden'); };
  const done = mach => { window.scrollTo(0, 0); try { histPush({ view: 'machine', mach: mach }); } catch (e) { } };

  /* ---------- 1) MARQUES ---------- */
  function renderBrands() {
    setState('m:'); const I = index(), CS = curSite(), adm = ADM();
    const BL = BRANDS.filter(b => adm || machinesOf(I, b.id).length);
    // les sites se créent / modifient depuis la carte des sites (bouton du site en haut) ou l'organigramme, plus ici
    $('app').innerHTML = banner(L('Site de ', 'Site: ') + esc(CS.name), L('Par machine', 'By machine'),
      L('Choisissez la marque, puis la machine : vous aurez tous ses tutos, ses fiches et ses pièces consommables au même endroit.', 'Pick the brand, then the machine: all its tutorials, sheets and consumable parts in one place.'),
      stats([[BRANDS.filter(b => machinesOf(I, b.id).length).length, L('marques', 'brands')], [Object.keys(I.M).length, L('machines', 'machines')]])) +
      admBar([aBtn(L('Ajouter une marque', 'Add a brand'), "mxEditBrand('')"), aBtn(L('Générateur de QR codes', 'QR code generator'), 'renderQR()')]) +
      `<div class="mx-brands">${BL.map(b => {
        const ks = machinesOf(I, b.id), nt = new Set(), nf = new Set();
        ks.forEach(k => { I.M[k].t.forEach(x => nt.add(x.id)); I.M[k].f.forEach(x => nf.add(x.id)); }); I.B[b.id].t.forEach(x => nt.add(x.id)); I.B[b.id].f.forEach(x => nf.add(x.id));
        return `<div class="mx-bwrap"><button type="button" class="mx-brand" style="--bc:${b.col}" onclick="renderModels('${b.id}')">${illMarque(b.name) ? `<span class="mx-bph"><img src="${illMarque(b.name)}" alt="" loading="lazy"></span>` : ''}
          <span class="mx-bname">${esc(b.name)}</span><span class="mx-bmodel">${esc(b.model || '')}</span>
          <span class="mx-bstats"><span><b>${ks.length}</b>${L('machines', 'machines')}</span><span><b>${nt.size}</b>${L('tutos', 'tutorials')}</span><span><b>${nf.size}</b>${L('fiches', 'sheets')}</span></span>
          <span class="mx-go">${L('Choisir', 'Choose')}${I_RIGHT}</span></button>
          ${adm ? `<button type="button" class="mx-cedit" onclick="mxEditBrand('${b.id}')" title="${L('Modifier la marque', 'Edit brand')}">${I_EDIT}</button>` : ''}</div>`;
      }).join('')}</div>` +
      (!BL.length ? `<div class="mx-empty"><p>${L('Aucune machine enregistrée pour ce site.', 'No machine registered for this site.')}</p></div>` : '');
    done('m:');
  }

  /* ---------- 2) MACHINES D'UNE MARQUE ---------- */
  function renderModels(bid) {
    const b = brandOf(bid); if (!b) return renderBrands();
    setState('m:' + bid); const I = index(), ks = machinesOf(I, bid), bt = I.B[bid], adm = ADM();
    $('app').innerHTML = crumbs([[L('Par machine', 'By machine'), 'renderBrands()'], [b.name, '']]) +
      banner(L('Marque', 'Brand') + ' · ' + esc(curSite().name), esc(b.name), (b.model ? esc(b.model) + ' — ' : '') + L('choisissez la machine.', 'choose the machine.'), stats([[ks.length, L('machines', 'machines')], [bt.t.length + bt.f.length, L('docs pour toute la marque', 'docs for the whole brand')]]), b.col) +
      admBar([aBtn(L('Ajouter une machine', 'Add a machine'), `mxEditMachine('','${bid}')`), aBtn(L('Modifier la marque', 'Edit the brand'), `mxEditBrand('${bid}')`, I_EDIT)]) +
      `<div class="mx-models" style="--bc:${b.col}">${ks.map(k => {
        const m = I.M[k], nc = nF(m.f, 'consommables'), lb = mOf(k) && mOf(k).label;
        const own = (mOf(k) || {}).photo, ph = own || illMarque(b.name + ' ' + (m.sub || ''));
        return `<div class="mx-bwrap"><button type="button" class="mx-model hasph" onclick="renderMach('${k}')">${ph ? `<span class="mx-mph" style="background-image:url('${own ? imgSrc(ph) : ph}')">${!own && adm ? `<em class="mx-addph">${L('Ajouter une photo', 'Add a photo')}</em>` : ''}</span>` : `<span class="mx-mph mx-noph">${ico('machines')}${adm ? `<em>${L('Ajouter une photo', 'Add a photo')}</em>` : ''}</span>`}<span class="mx-mpre">${esc(lb ? b.name : b.short)}</span><span class="mx-mnum">${esc(shortNum(k))}</span>
          <span class="mx-msub">${esc(m.sub || b.model || '')}</span>
          <span class="mx-mstats"><span>${pl(m.t.length + bt.t.length, 'tuto', 'tutorial')}</span><span>${pl(nF(m.f, 'constructeur') + nF(m.f, 'presentation'), 'fiche', 'sheet')}</span><span>${pl(nc, 'pièce', 'part')}</span></span></button>
          ${adm && mOf(k) ? `<button type="button" class="mx-cedit" onclick="mxEditMachine('${k}')" title="${L('Modifier la machine', 'Edit machine')}">${I_EDIT}</button>` : ''}</div>`;
      }).join('')}</div>` +
      (!ks.length ? `<div class="mx-empty"><p>${L('Aucune machine de cette marque sur ce site.', 'No machine of this brand on this site.')}</p></div>` : '') +
      (b.m3d ? `<div class="row noprint" style="margin-top:22px"><button onclick="render3DModel('${b.m3d}')">${L('Voir la machine en 3D', 'See the machine in 3D')}</button></div>` : '');
    done('m:' + bid);
  }

  /* ---------- 3) UNE MACHINE ---------- */
  let TAB = 'tutos', LASTK = '';
  function renderMach(k, tab) {
    const i0 = String(k).indexOf(':'), bid = String(k).slice(0, i0), b = brandOf(bid); if (!b || i0 < 0) return renderModels(bid);
    setState(k); const I = index(), m = I.M[k] || { t: [], f: [], sub: (mOf(k) || {}).sub || '' }, bt = I.B[bid];
    const bTag = L('Toute la marque', 'Whole brand');
    const tl = m.t.map(x => [x, '']).concat(bt.t.filter(x => !m.t.includes(x)).map(x => [x, bTag]));
    const fl = type => m.f.filter(f => f.type === type).map(x => [x, '']).concat(bt.f.filter(f => f.type === type && !m.f.includes(f)).map(x => [x, bTag]));
    const tabs = [['tutos', L('Tutos', 'Tutorials'), tl.length]].concat(TYPES.map(([ty, lk]) => [ty, T(lk), fl(ty).length])).concat([['gen', L('Pour tous les trieurs', 'For all sorters'), I.G.t.length + I.G.f.length]]);
    if (tab) TAB = tab; else if (LASTK !== k) { const f = tabs.find(x => x[2] > 0 && x[0] !== 'gen'); TAB = f ? f[0] : 'tutos'; }
    LASTK = k; if (!tabs.some(x => x[0] === TAB)) TAB = 'tutos';
    const adm = ADM();
    const empty = (what, kind) => `<div class="mx-empty"><p>${L('Rien pour l’instant dans', 'Nothing yet in')} « ${esc(what)} » ${L('pour', 'for')} ${esc(label(k))}.</p>
      ${adm ? `<p><button type="button" class="primary" onclick="mxAddDoc('${kind}','${k}')">${I_PLUS}${L('Ajouter', 'Add')}</button></p>` : `<p class="meta">${L('Astuce : écrivez « ' + label(k) + ' » dans le titre ou le champ Machine d’un tuto ou d’une fiche pour qu’il apparaisse ici.', 'Tip: write “' + label(k) + '” in the title or Machine field of a tutorial or sheet so it shows up here.')}</p>`}</div>`;
    const pane = id => {
      if (id === 'tutos') return tl.length ? `<div class="grid">${tl.map(([t, bd]) => bd ? tutoCard(t).replace('<div class="meta">', `<div class="meta"><span class="mx-badge">${esc(bd)}</span>`) : tutoCard(t)).join('')}</div>` : empty(L('Tutos', 'Tutorials'), 'tuto');
      if (id === 'gen') return `<div class="grid">${I.G.t.map(tutoCard).join('')}${I.G.f.map(f => ficheCard(f)).join('')}</div>`;
      const l = fl(id); return l.length ? `<div class="grid">${l.map(([f, bd]) => ficheCard(f, bd)).join('')}</div>` : empty(T(TYPES.find(x => x[0] === id)[1]), id);
    };
    $('app').innerHTML = crumbs([[L('Par machine', 'By machine'), 'renderBrands()'], [b.name, `renderModels('${bid}')`], [label(k), '']]) +
      (() => { const ph = (mOf(k) || {}).photo; const il = ph ? '' : illMarque(b.name + ' ' + (m.sub || '')); return ph || il ? `<figure class="mx-photo" style="--bc:${b.col}"><img src="${ph ? imgSrc(ph) : il}" alt="${esc(label(k))}">${ph ? '' : illLeg()}</figure>` : ''; })() +
      banner(esc(curSite().name) + ' · ' + esc(b.name) + (m.sub || b.model ? ' · ' + esc(m.sub || b.model) : ''), esc(label(k)), '', stats([[tl.length, L('tutos', 'tutorials')], [fl('constructeur').length + fl('presentation').length, L('fiches', 'sheets')], [fl('consommables').length, L('pièces conso.', 'consumables')]]), b.col) +
      admBar([aBtn(L('Nouveau tuto', 'New tutorial'), `mxAddDoc('tuto','${k}')`), aBtn(T('nav_cons'), `mxAddDoc('constructeur','${k}')`), aBtn(T('nav_cons2'), `mxAddDoc('consommables','${k}')`), aBtn(T('nav_pres'), `mxAddDoc('presentation','${k}')`)].concat(mOf(k) ? [aBtn((mOf(k).photo ? L('Changer la photo / modifier', 'Change photo / edit') : L('Ajouter une photo / modifier', 'Add a photo / edit')), `mxEditMachine('${k}')`, I_EDIT)] : [])) +
      `<div class="mx-tabs noprint" role="tablist" style="--bc:${b.col}">${tabs.map(([id, lb, c]) => `<button type="button" role="tab" class="${id === TAB ? 'on' : ''}" aria-selected="${id === TAB}" onclick="mxTab('${id}')">${esc(lb)} <span>${c}</span></button>`).join('')}</div>
       <div class="mx-panes">${tabs.map(([id]) => `<div class="mx-pane${id === TAB ? ' on' : ''}" data-p="${id}">${pane(id)}</div>`).join('')}</div>
       <div class="row noprint" style="margin-top:22px;gap:10px">${curSite().flow ? `<button onclick="mxFlow('${k}')">${L('Voir sur le flowsheet du site', 'See on the site flowsheet')}</button>` : ''}${b.m3d ? `<button onclick="render3DModel('${b.m3d}')">${L('Voir la machine en 3D', 'See the machine in 3D')}</button>` : ''}${(adm && typeof renderQR === 'function') ? `<button onclick="renderQR(['${k}'])">${L('QR code de cette machine', 'QR code for this machine')}</button>` : ''}</div>`;
    done(k);
  }
  function mxTab(id) {
    TAB = id;
    document.querySelectorAll('.mx-tabs button').forEach(b => { const on = b.getAttribute('onclick').indexOf("'" + id + "'") > 0; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('.mx-pane').forEach(p => p.classList.toggle('on', p.dataset.p === id));
  }

  /* ---------- textes de l'accueil + étapes du process (lus par anim.js) ---------- */
  const homeCfg = () => cfg().home;
  function editHome() {
    if (!ADM()) return; const h = homeCfg();
    form(L('Textes de l’accueil', 'Home page texts'), [
      { k: 't1', label: L('Titre – ligne 1', 'Title – line 1'), val: h.t1 || '', ph: L('Tri optique', 'Optical') },
      { k: 't2', label: L('Titre – ligne 2 (en bleu)', 'Title – line 2 (blue)'), val: h.t2 || '', ph: L('du verre', 'glass sorting') },
      { k: 'sub', label: L('Phrase sous le titre (laisser vide = phrase automatique)', 'Line under the title (empty = automatic)'), type: 'textarea', val: h.sub || '' }
    ], v => { const c = cfg(); Object.assign(c.home, v); if (cfgSave(c)) { toast(L('Accueil enregistré', 'Home saved')); renderHome(); } });
  }
  function editStep(i, cur) {
    if (!ADM()) return; const st = (homeCfg().steps || {})[i] || {};
    form(L('Étape du process', 'Process step') + ' ' + (i + 1), [
      { k: 't', label: L('Titre', 'Title'), val: st.t || cur.t || '' },
      { k: 'k', label: L('Petite étiquette', 'Small tag'), val: st.k || cur.k || '' },
      { k: 'p', label: L('Explication', 'Explanation'), type: 'textarea', val: st.p || cur.p || '' },
      { k: 'e', label: L('Mots-clés (séparés par des virgules)', 'Keywords (comma-separated)'), val: st.e || (cur.e || []).join(', ') },
      { k: 'img', label: L('Image (sinon : image 3D d’origine)', 'Image (otherwise: original 3D image)'), type: 'image', val: st.img || '' }
    ], v => { const c = cfg(); c.home.steps = c.home.steps || {}; c.home.steps[i] = v; if (cfgSave(c)) { toast(L('Étape enregistrée', 'Step saved')); renderHome(); } },
      st.t ? () => { const c = cfg(); if (c.home.steps) delete c.home.steps[i]; cfgSave(c); renderHome(); } : null);
  }

  /* ---------- branchement dans l'appli ---------- */
  Object.assign(window, { renderBrands, renderModels, renderMach, mxTab, mxSetSite: setSite, mxPicker: () => sitePicker(true), mxSiteInfo: siteInfo, mxClosePicker: closePicker,
    mxSite: curSite, mxOnSite: onSite, mxEditSite: editSite, mxEditBrand: editBrand, mxEditMachine: editMachine, mxAddDoc: addDoc,
    mxCfg: cfg, mxCfgSave: cfgSave, mxForm: form, mxHome: homeCfg, mxEditHome: editHome, mxEditStep: editStep, mxAdmin: ADM });
  if (!NAV.some(n => n[0] === 'machines')) NAV.splice(Math.max(1, NAV.findIndex(n => n[0] === 'tutos') + 1), 0, ['machines', '', 'nav_mach']);
  // ORDRE DU MENU (si l'ordre n'a pas encore été personnalisé avec « Par machine ») :
  // Accueil | MON SITE : Par machine, Flowsheet | DOCUMENTATION : Tutos, Fiches constructeur, Pièces consommables, Fiches présentation | APPRENDRE : Mots-clés, Jeux | OUTILS
  const ORDER = ['home', 'depan', 'machines', 'flowsheet', 'tutos', 'constructeur', 'consommables', 'presentation', 'glossaire', 'jeux', 'convertisseur'];
  if (typeof NAVORD !== 'undefined' && !NAVORD.includes('machines')) {
    const rest = NAVORD.filter(k => !ORDER.includes(k) && k !== 'settings');
    NAVORD.splice(0, NAVORD.length, ...ORDER, ...rest, 'settings');
  }
  if (typeof NAVORD !== 'undefined' && NAVORD.length && !NAVORD.includes('depan')) NAVORD.splice(NAVORD.indexOf('home') + 1, 0, 'depan');   // ordre déjà personnalisé : Dépannage juste après Accueil
  ORDER.slice().reverse().forEach(k => { const i = NAV.findIndex(n => n[0] === k); if (i > 0) NAV.splice(1, 0, NAV.splice(i, 1)[0]); });
  const GROUPS = { machines: () => L('Mon site', 'My site') + ' · ' + curSite().name, tutos: () => L('Documentation', 'Documentation'), glossaire: () => L('Apprendre', 'Learn'), convertisseur: () => L('Outils', 'Tools') };
  const ni0 = window.navItems;
  if (typeof ni0 === 'function') window.navItems = function () {
    let h = ni0.apply(this, arguments);
    if (typeof navEdit !== 'undefined' && navEdit) return h;
    Object.keys(GROUPS).forEach(k => { h = h.replace(`<button class="nb ${state.section === k ? 'on' : ''}" onclick="go('${k}')">`, m => `<p class="nbgrp">${esc(GROUPS[k]())}</p>` + m); });
    return h;
  };
  I18N.fr.nav_mach = 'Par machine'; I18N.en.nav_mach = 'By machine';
  if (typeof ICO !== 'undefined') ICO.machines = '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 18v3M17 18v3M7 7V4h10v3"/><circle cx="8.5" cy="12.5" r="1.6"/><path d="M13 11h5M13 14h5"/>';
  const go0 = window.go; window.go = function (k) {
    if (k === 'machines' || k === 'flowsheet') { if (typeof m3Stop === 'function') m3Stop(); if (typeof isPinned === 'function' && !isPinned()) toggleNav(false);
      return k === 'machines' ? renderBrands() : renderFlow(curSite().flow || undefined); }
    return go0.apply(this, arguments);
  };
  // listes de tutos et de fiches : on cache ce qui concerne un autre site
  const hideOff = () => {
    document.querySelectorAll('#app .grid > .card[onclick]').forEach(c => {
      const a = c.getAttribute('onclick') || '', mt = /open(Tuto|Fiche)\('([^']+)'\)/.exec(a); if (!mt) return;
      const o = (mt[1] === 'Tuto' ? tutos : fiches).find(x => x.id === mt[2]); if (o && !onSite(o)) c.classList.add('mx-off');
    });
  };
  ['renderList', 'renderFiches'].forEach(n => { const f = window[n]; if (typeof f === 'function') window[n] = function () { const r = f.apply(this, arguments); try { hideOff(); } catch (e) { } return r; }; });
  // accueil : le site dans la carte de bienvenue
  const rh0 = window.renderHome; window.renderHome = function () { const r = rh0.apply(this, arguments);
    try { const c = document.querySelector('#app .homehd .homecls'); if (c && !c.querySelector('.hsite')) c.insertAdjacentHTML('beforeend', `<div class="hk hsite"><small>Site</small><b>${esc(curSite().name)}<button type="button" onclick="mxPicker()">${L('changer', 'change')}</button></b></div>`); } catch (e) { }
    return r; };
  const en0 = window.enter; window.enter = function () { const r = en0.apply(this, arguments); headerChip(); let ok = ''; try { ok = sessionStorage.getItem('sib_site_ok'); } catch (e) { } if (!ok) sitePicker(false); return r; };
  const cnt0 = window.cnt; window.cnt = function (k) { return k === 'machines' ? Object.keys(index().M).length : cnt0.apply(this, arguments); };
  const lo0 = window.logout; if (typeof lo0 === 'function') window.logout = function () { try { sessionStorage.removeItem('sib_site_ok'); } catch (e) { } const b = document.getElementById('bSite'); if (b) b.remove(); return lo0.apply(this, arguments); };
  // ancienne page machine (lien depuis un tuto, QR code #machine=...) → la bonne machine si on la reconnaît
  const rm0 = window.renderMachine;
  /* ---------- liens avec l'organigramme et le flowsheet (utilisés par app.js) ----------
     mxSites()      : liste des sites (carte + flowsheets). L'organigramme a un bloc par site : ajouter / supprimer un site ici
                      ajoute / retire son organigramme, et « Ajouter un site » depuis l'organigramme crée le site ici.
     mxEditSite(id) : formulaire d'ajout (id vide) ou de modification d'un site.
     mxInfo(tag)    : machine correspondant à un repère du flowsheet (« RDW 116 », « MOG 91 », « BINDER 76 », « CL4 »…), ou null.
     mxFlow(k)      : ouvre le flowsheet du site et zoome sur la machine k. */
  window.mxSites = () => sites();
  window.mxEditSite = id => editSite(id || null);
  window.mxInfo = function (tag) {
    if (!tag) return null;
    const c = classify({ title: String(tag), machine: '' }), known = c.keys.filter(k => mOf(k));
    if (known.length !== 1) return null;
    const k = known[0], m = mOf(k), b = brandOf(m.brand) || {};
    return { k: k, label: label(k), brand: b.name || '', model: m.sub || b.model || '', photo: m.photo || '', col: b.col || '' };
  };
  window.mxFlow = function (k) { window.FL_GOTO = k; go('flowsheet'); };
  /* QR codes : mxAll() = toutes les machines (tous sites) ; mxGo(k) = ouvre la page de la machine k en passant sur SON site
     (sans afficher la carte des sites). Renvoie false si la machine n'existe pas. */
  window.mxAll = () => MACHINES.map(m => { const b = brandOf(m.brand) || {}; return { k: m.k, label: label(m.k), brand: b.name || '', col: b.col || '', model: m.sub || b.model || '', site: m.site, siteName: (SITEDEF[m.site] || {}).name || m.site }; });
  window.mxGo = function (k) {
    const m = mOf(k); if (!m) return false;
    try { localStorage.setItem(SKEY, m.site); sessionStorage.setItem('sib_site_ok', '1'); } catch (e) { }
    closePicker(); headerChip(); renderMach(k); return true;
  };
  window.renderMachine = function (m) {
    m = String(m || '');
    if (m.startsWith('m:')) { const p = m.slice(2); const i = p.indexOf(':'); return i > 0 ? renderMach(p) : p ? renderModels(p) : renderBrands(); }
    if (/^[a-z0-9-]+:[A-Za-z0-9]+$/.test(m) && brandOf(m.split(':')[0])) return renderMach(m);
    const c = classify({ title: m, machine: m });
    if (c.keys.length === 1) return renderMach(c.keys[0]);
    if (c.brands.length === 1 && !c.keys.length) return renderModels(c.brands[0]);
    return rm0 ? rm0.apply(this, arguments) : renderBrands();
  };
  setTimeout(() => { try { if (!document.body.classList.contains('nolog') && typeof settings !== 'undefined' && settings && settings.id) { headerChip(); let ok = ''; try { ok = sessionStorage.getItem('sib_site_ok'); } catch (e) { } if (!ok) sitePicker(false); } } catch (e) { } }, 400);
  try { buildNav(); if (state.section === 'home' && typeof renderHome === 'function' && document.querySelector('#app .homehd')) renderHome(); } catch (e) { }
})();
