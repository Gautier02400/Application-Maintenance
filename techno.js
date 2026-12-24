/* =====================================================================================================
   techno.js — FICHES PRÉSENTATION > « Les technologies en détail »
   Une page par technologie (VIS, UV, NIR, inductif) + l'éjection : principe, formule, courbes calculées, réglages et simulation du flux.
   Ouverture : renderTechno('vis' | 'uv' | 'nir' | 'ind' | 'ej').
   IMPORTANT : les courbes viennent de modèles physiques SIMPLIFIÉS (fonctions « MODÈLES » ci-dessous). Elles montrent l'allure et les effets
   des réglages, elles ne servent PAS à régler une machine. Pour changer une matière : modifier les constantes des modèles.
   ===================================================================================================== */
(function () {
  const $id = i => document.getElementById(i), H = s => esc(s), G = (x, m, s) => Math.exp(-((x - m) * (x - m)) / (2 * s * s)), cl = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const nf = (v, d) => Number(v).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: d === undefined ? 1 : d, minimumFractionDigits: 0 });

  /* ---------- RÉGLAGES (valeurs de départ des curseurs) ---------- */
  const DEF0 = { e: 4, dirt: 0, thr: 30, led: 365, thu: 40, mat: 'PET', noise: 2, f: 100, d: 10, D: 20, met: 'fe', v: 2, L: 200, op: 4, err: 0, sz: 22, q: 45, mix: 25, slow: 10 };
  let DEF = Object.assign({}, DEF0), P = Object.assign({}, DEF), TAB = 'vis', SIM = null, VUE = 'm', PAN = 's';
  // nombres des modèles que l'on peut changer depuis « Réglages et matières » : [clé, français, anglais, valeur d'origine]
  const NUM = {
    vis: [['a_fl', 'Absorption du verre blanc (100 = origine)', 'Clear glass absorption (100 = original)', 100], ['a_ve', 'Absorption du verre vert (100 = origine)', 'Green glass absorption (100 = original)', 100], ['a_br', 'Absorption du verre brun (100 = origine)', 'Amber glass absorption (100 = original)', 100]],
    uv: [['b_sc', 'Verre d’emballage : coupure UV (nm)', 'Container glass: UV cut-off (nm)', 335], ['b_vc', 'Vitrocéramique : coupure UV (nm)', 'Glass-ceramic: UV cut-off (nm)', 392], ['b_pb', 'Verre au plomb : coupure UV (nm)', 'Lead glass: UV cut-off (nm)', 350], ['f_pb', 'Verre au plomb : fluorescence (%)', 'Lead glass: fluorescence (%)', 80]],
    nir: [],
    ind: [['seuil', 'Seuil de détection', 'Detection threshold', .05], ['r_fe', 'Acier : résistivité (10⁻⁸ Ω·m)', 'Steel: resistivity (10⁻⁸ Ω·m)', 15], ['r_al', 'Aluminium : résistivité (10⁻⁸ Ω·m)', 'Aluminium: resistivity (10⁻⁸ Ω·m)', 2.8], ['r_cu', 'Cuivre : résistivité (10⁻⁸ Ω·m)', 'Copper: resistivity (10⁻⁸ Ω·m)', 1.7], ['r_ix', 'Inox : résistivité (10⁻⁸ Ω·m)', 'Stainless: resistivity (10⁻⁸ Ω·m)', 72]],
    ej: [['dev', 'Déviation minimale pour éjecter (mm)', 'Minimum deflection to reject (mm)', 50]]
  };
  const KV = {}; Object.values(NUM).flat().forEach(a => { KV[a[0]] = a[3]; });
  const TKC = () => { try { return (window.mxCfg && mxCfg().home.tk) || {}; } catch (e) { return {}; } }, LG = () => lang === 'en' ? 'en' : 'fr';
  const tkT = k => ((TKC()[k] || {})[LG()]) || {}, tkX = k => (TKC()[k] || {}).x || {};
  function applyCfg() {
    const d = tkX('_d'), k = tkX('_k'), old = DEF; DEF = Object.assign({}, DEF0); Object.keys(d).forEach(i => { if (i in DEF0) DEF[i] = d[i]; });
    Object.keys(DEF).forEach(i => { if (P[i] === old[i]) P[i] = DEF[i]; });
    Object.values(NUM).flat().forEach(a => { KV[a[0]] = isFinite(k[a[0]]) ? +k[a[0]] : a[3]; });
    ['sc', 'vc', 'pb'].forEach(i => { EDGE[i][0] = KV['b_' + i]; }); FLU.pb = KV.f_pb / 100; ['fe', 'al', 'cu', 'ix'].forEach(i => { MET[i][0] = KV['r_' + i] * 1e-8; }); SEUIL = KV.seuil;
  }

  /* ---------- MODÈLES ---------- */
  // VIS : Beer-Lambert. a(l) = absorption par mm ; 0,92 = pertes par réflexion sur les deux faces
  const ABS = { fl: l => .006 + .05 * Math.exp((370 - l) / 14), ve: l => .015 + .34 * G(l, 440, 46) + .2 * G(l, 655, 42), br: l => .035 + .7 * Math.exp(-(l - 410) / 75) };
  const AB = (k, l) => ABS[k](l) * KV['a_' + k] / 100, Tv = (k, l, e) => ABS[k] ? .92 * Math.exp(-AB(k, l) * e) : 0;
  const rgbT = (k, e, dirt) => [620, 540, 455].map(l => Tv(k, l, e) * (1 - dirt / 100));
  function visClass(c, thr) { const m = (c[0] + c[1] + c[2]) / 3, mx = Math.max(...c), mn = Math.min(...c); return m * 100 < thr ? 'op' : (mx - mn) / mx < .15 ? 'fl' : c[1] >= c[0] ? 've' : 'br'; }
  // UV : bord d'absorption (le verre coupe les longueurs d'onde plus courtes), décalé quand l'épaisseur augmente ; fluorescence du verre au plomb
  const EDGE = { sc: [335, 7], vc: [392, 8], pb: [350, 7] }, FLU = { sc: .04, vc: .06, pb: .8 };
  const Tu = (k, l, e) => .91 / (1 + Math.exp(-(l - EDGE[k][0] - 6 * Math.log(e / 4)) / EDGE[k][1]));
  // NIR : réflexion = fond - bandes d'absorption [position nm, profondeur, largeur]
  const NIR = { PET: [.78, [[1130, .1, 16], [1415, .09, 18], [1660, .34, 18]]], PE: [.8, [[1210, .27, 20], [1395, .11, 24], [1730, .4, 28]]], PVC: [.76, [[1195, .13, 18], [1420, .09, 20], [1715, .27, 24]]], PAP: [.74, [[1200, .06, 34], [1490, .3, 58]]], VER: [.36, [[1050, .03, 130]]], NOI: [.045, []] };
  const Rn = (k, l) => NIR[k][1].reduce((a, b) => a - b[1] * G(l, b[0], b[2]), NIR[k][0]);
  const WL = []; for (let l = 900; l <= 1700; l += 10) WL.push(l);
  const LIB = ['PET', 'PE', 'PVC', 'PAP'];
  const snv = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, s = Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / a.length) || 1; return a.map(v => (v - m) / s); };
  const REF = {}; LIB.forEach(k => { REF[k] = snv(WL.map(l => Rn(k, l))); });
  const gau = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  const measure = (k, n) => { const r = WL.map(l => Rn(k, l) + gau() * n / 100); return r.map((v, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(r.length - 1, i + 2); j++) { s += r[j]; c++; } return s / c; }); };
  function nirId(m) {
    const mean = m.reduce((a, b) => a + b, 0) / m.length, sd = Math.sqrt(m.reduce((a, b) => a + (b - mean) * (b - mean), 0) / m.length), z = snv(m);
    const c = LIB.map(k => [k, Math.max(0, z.reduce((a, v, i) => a + v * REF[k][i], 0) / z.length)]).sort((a, b) => b[1] - a[1]);
    return { c, id: mean < .1 ? 'NOI' : sd < .022 || c[0][1] < .6 ? 'VER' : c[0][0], sd };
  }
  // INDUCTIF : [résistivité ohm.m, perméabilité relative, épaisseur mm]
  const MET = { fe: [1.5e-7, 200, .25], al: [2.8e-8, 1, .2], cu: [1.7e-8, 1, .5], ix: [7.2e-7, 1, 1] };
  const COIL = 12; let SEUIL = .05;
  const skin = (k, f) => 503 * Math.sqrt(MET[k][0] / (MET[k][1] * f * 1000)) * 1000;                       // mm, f en kHz
  const ampl = (k, f, D) => { const x = Math.sqrt(D * MET[k][2]) / skin(k, f), q = x * x; return Math.pow(D / 20, 3) * q / (1 + q); };
  const sInd = (k, f, D, d, x) => ampl(k, f, D) / Math.pow(1 + (d * d + x * x) / (COIL * COIL), 3);
  const dMax = (k, f, D) => { const r = Math.pow(ampl(k, f, D) / SEUIL, 1 / 3) - 1; return r > 0 ? COIL * Math.sqrt(r) : 0; };
  // ÉJECTION : chute entre le capteur et les buses
  const vol = () => { const g = 9.81, L = P.L / 1000, v2 = Math.sqrt(P.v * P.v + 2 * g * L); return { t: (v2 - P.v) / g * 1000, v2 }; };
  // déviation (mm) donnée par le jet au niveau de la cloison ; il faut 50 mm. Même poussée (520 m/s²) que dans la simulation
  const devi = () => { const v = vol().v2, w = (P.sz + 8) / v, ov = Math.max(0, Math.min(w / 2, P.err + P.op / 2) - Math.max(-w / 2, P.err - P.op / 2)); return .52 * ov * (Math.sqrt(v * v + 2 * 9.81 * .13) - v) / 9.81 * 1000; };

  /* ---------- TEXTES ---------- */
  const TX0 = () => ({
    vis: { c: 'VIS', t: L('VIS : la lumière traverse-t-elle ?', 'VIS: does light pass through?'), img: 'tec_vis',
      p: [L('Une rampe LED éclaire le verre par derrière. Une caméra ligne mesure, pour chaque point, la lumière qui a traversé la pièce dans le rouge, le vert et le bleu.', 'An LED bar lights the glass from behind. A line camera measures, for each point, the light that passed through the piece in red, green and blue.'),
        L('Le verre laisse passer la lumière, la céramique, la pierre et le métal la bloquent. La couleur vient des oxydes : chrome et fer pour le vert, association fer-soufre pour le brun (forte absorption vers 410 nm).', 'Glass lets light through; ceramic, stone and metal block it. Colour comes from oxides: chromium and iron for green, an iron-sulphur complex for amber (strong absorption near 410 nm).')],
      m: [L('Vitre sale : tout paraît plus sombre, la machine éjecte du bon verre.', 'Dirty window: everything looks darker, the machine rejects good glass.'), L('Verre très épais ou très foncé : il peut être pris pour de la céramique.', 'Very thick or very dark glass can be mistaken for ceramic.'), L('LED faible : même effet qu’une vitre sale, refaire la calibration du blanc.', 'Weak LED: same effect as a dirty window, redo the white calibration.')] },
    uv: { c: 'UV', t: L('UV : reconnaître les verres spéciaux', 'UV: recognising special glass'), img: 'tec_uv',
      p: [L('À l’œil, une vitrocéramique ou un verre au plomb ressemble à du verre d’emballage. Dans l’ultraviolet, leur composition les trahit.', 'To the eye, glass-ceramic or lead glass looks like container glass. In ultraviolet, their composition gives them away.'),
        L('Chaque verre coupe les UV à partir d’une longueur d’onde qui lui est propre : le bord d’absorption. En plus, le verre au plomb peut absorber l’UV et réémettre une lueur visible : la fluorescence.', 'Each glass cuts UV below its own wavelength: the absorption edge. In addition, lead glass can absorb UV and re-emit a visible glow: fluorescence.')],
      m: [L('Les verres verts et bruns absorbent aussi l’UV : le trieur combine toujours UV et VIS.', 'Green and amber glass also absorb UV: the sorter always combines UV and VIS.'), L('Une vitrocéramique fond mal : elle laisse des défauts dans les bouteilles neuves.', 'Glass-ceramic melts poorly: it leaves defects in new bottles.'), L('Ne jamais regarder une lampe UV allumée : danger pour les yeux.', 'Never look at a lit UV lamp: eye hazard.')] },
    nir: { c: 'NIR', t: L('NIR : l’empreinte des plastiques et du papier', 'NIR: the fingerprint of plastics and paper'), img: 'tec_nir',
      p: [L('Une lampe halogène envoie du proche infrarouge. Les liaisons chimiques de la matière (C–H, O–H) vibrent et absorbent certaines longueurs d’onde : il manque des « morceaux » dans la lumière renvoyée.', 'A halogen lamp emits near infrared. Chemical bonds in the material (C–H, O–H) vibrate and absorb certain wavelengths: “pieces” are missing in the returned light.'),
        L('La position de ces creux est une empreinte. La machine compare le spectre mesuré à sa bibliothèque et garde la meilleure ressemblance. Le verre n’a pas de creux marqué.', 'The position of these dips is a fingerprint. The machine compares the measured spectrum with its library and keeps the best match. Glass shows no marked dip.')],
      m: [L('Plastique noir : il absorbe tout, le capteur ne reçoit presque rien. C’est la limite connue du NIR.', 'Black plastic: it absorbs everything, the sensor receives almost nothing. This is a known NIR limit.'), L('Lampe halogène vieillie : plus de bruit, donc plus d’erreurs.', 'Ageing halogen lamp: more noise, therefore more errors.'), L('Eau sur le verre : elle absorbe vers 1 450 nm et peut masquer le papier.', 'Water on the glass absorbs near 1,450 nm and can hide paper.')] },
    ind: { c: L('Inductif', 'Inductive'), t: L('Inductif : sentir le métal sans le voir', 'Inductive: sensing metal without seeing it'), img: 'tec_ind',
      p: [L('Des bobines alignées sous le flux créent un champ magnétique alternatif. Quand un métal passe, des courants de Foucault naissent dans la pièce et créent un champ opposé : la bobine le ressent.', 'Coils aligned under the stream create an alternating magnetic field. When metal passes, eddy currents appear in the piece and create an opposing field: the coil senses it.'),
        L('Le verre et la céramique ne conduisent pas : aucun signal. La couleur, la saleté et la poussière ne changent rien.', 'Glass and ceramic do not conduct: no signal. Colour, dirt and dust make no difference.')],
      m: [L('La distance compte énormément : une plaque de protection usée ou mal remontée change la sensibilité.', 'Distance matters enormously: a worn or badly refitted cover plate changes sensitivity.'), L('Une petite agrafe donne un signal très faible : diviser la taille par 2 divise le signal par environ 8.', 'A small staple gives a very weak signal: halving the size divides the signal by about 8.'), L('Pas d’outil ni de vis oubliés près des bobines : ils créent un signal permanent.', 'No tools or screws left near the coils: they create a permanent signal.')] },
    ej: { c: L('Éjection', 'Ejection'), t: L('Éjection : souffler au bon endroit, au bon moment', 'Ejection: blowing at the right place and time'), img: 'tec_ej',
      p: [L('Entre le capteur et les buses, la pièce tombe pendant quelques dizaines de millisecondes. La machine calcule ce temps de vol, puis ouvre seulement les vannes en face de la pièce.', 'Between the sensor and the nozzles, the piece falls for a few tens of milliseconds. The machine computes this flight time, then opens only the valves facing the piece.'),
        L('Un décalage de quelques millisecondes suffit pour souffler à côté, ou pour emporter le bon verre voisin.', 'A shift of a few milliseconds is enough to blow beside it, or to take the good glass next to it.')],
      m: [L('Goulotte encrassée : la vitesse change, le jet arrive trop tôt ou trop tard.', 'Dirty chute: speed changes, the jet arrives too early or too late.'), L('Vanne lente ou pression trop basse : la pièce est déviée trop peu.', 'Slow valve or low pressure: the piece is not deflected enough.'), L('Ouverture trop longue : plus de sécurité, mais plus de bon verre perdu et plus d’air consommé.', 'Opening too long: safer, but more good glass lost and more air used.')] }
  });
  // textes modifiés par l'admin par-dessus les textes d'origine
  const CAP = () => ({ vis: L('Verre et indésirables devant la dalle lumineuse.', 'Glass and contaminants in front of the light panel.'), uv: L('Sous lumière UV : verre au plomb en bleu clair, vitrocéramique en orange. Couleurs accentuées pour bien les repérer.', 'Under UV light: lead glass in light blue, glass-ceramic in orange. Colours enhanced to make them easy to spot.'), nir: L('Bouchons, plastiques et papier sous les lampes halogènes.', 'Caps, plastics and paper under the halogen lamps.'), ind: L('Capsules et métaux au-dessus des bobines en cuivre.', 'Caps and metals above the copper coils.'), ej: L('Seules les vannes en face de la pièce s’ouvrent.', 'Only the valves facing the piece open.') });
  const lines = s => String(s).split(/\n+/).map(x => x.trim()).filter(Boolean);
  function TX() {
    const b = TX0(), c = CAP(); Object.keys(b).forEach(k => { const o = tkT(k), x = tkX(k), t = b[k]; t.cap = o.cap || c[k] + ' ' + L('Image de synthèse.', 'Computer-generated image.'); if (o.c) t.c = o.c; if (o.t) t.t = o.t; if (o.p) t.p = lines(o.p); if (o.m) t.m = lines(o.m); t.plus = o.plus ? lines(o.plus) : []; t.pt = o.pt || ''; t.src = x.img ? (typeof imgUrl === 'function' && !/^data:/.test(x.img) ? imgUrl(x.img) : x.img) : illU(t.img); t.hide = x.hide === '1'; }); return b;
  }
  const GT = () => Object.assign(GT0(), tkT('_g')), GT0 = () => ({ h: L('Les technologies en détail', 'The technologies in detail'), lab: L('Simulation et réglages', 'Simulation and settings'), key: L('À retenir pour la maintenance', 'Key points for maintenance'), box: L('Courbes calculées avec des modèles simplifiés, pour comprendre les phénomènes. Elles ne remplacent pas la notice du constructeur et ne servent pas à régler une machine.', 'Curves computed with simplified models, to understand the phenomena. They do not replace the manufacturer’s manual and must not be used to set up a machine.'), ct: L('Les technologies en détail : courbes et simulations', 'The technologies in detail: curves and simulations'), cs: 'VIS · UV · NIR · ' + L('inductif', 'inductive') + ' · ' + L('éjection', 'ejection') });
  const NM = () => Object.assign(NM0(), tkT('_n')), NM0 = () => ({ fl: L('Verre blanc', 'Clear glass'), ve: L('Verre vert', 'Green glass'), br: L('Verre brun', 'Amber glass'), ce: L('Céramique', 'Ceramic'), op: L('Opaque : éjecté', 'Opaque: rejected'), sc: L('Verre d’emballage', 'Container glass'), vc: L('Vitrocéramique', 'Glass-ceramic'), pb: L('Verre au plomb', 'Lead glass'), PET: 'PET', PE: 'PE', PVC: 'PVC', PAP: L('Papier', 'Paper'), VER: L('Verre', 'Glass'), NOI: L('Plastique noir', 'Black plastic'), fe: L('Capsule acier', 'Steel cap'), al: 'Aluminium', cu: L('Cuivre', 'Copper'), ix: L('Vis inox', 'Stainless screw'), st: L('Pierre', 'Stone') });

  /* ---------- COURBES (SVG) ---------- */
  const CH = {};
  function chart(id, o) {
    const box = $id(id); if (!box) return; CH[id] = o;
    const W = Math.max(280, box.clientWidth), h = innerWidth <= 760 ? Math.round(cl(($id('tkLab') ? $id('tkLab').querySelector('.tk-lv').clientHeight : 300) - 95, 170, 360)) : Math.round(cl(($id('tkLab') ? $id('tkLab').querySelector('.tk-lv').clientHeight : 400) - ({ ind: 262, ej: 185, nir: 210 }[TAB] || 130), 170, 380)), wide = W > 520, m = { l: 14 + 7 * Math.max(...o.yt.map(v => o.fy(v).length)), r: wide && o.series.length > 1 ? 118 : 14, t: 14, b: 44 };
    const lx = v => o.logx ? Math.log10(v) : v, ly = v => o.logy ? Math.log10(v) : v;
    const X = v => m.l + (lx(v) - lx(o.x[0])) / (lx(o.x[1]) - lx(o.x[0])) * (W - m.l - m.r), Y = v => h - m.b - (ly(cl(v, o.y[0], o.y[1])) - ly(o.y[0])) / (ly(o.y[1]) - ly(o.y[0])) * (h - m.t - m.b);
    const N = 160, xs = Array.from({ length: N + 1 }, (_, i) => { const a = lx(o.x[0]) + (lx(o.x[1]) - lx(o.x[0])) * i / N; return o.logx ? Math.pow(10, a) : a; });
    o.g = { W, h, m, X, Y, inv: px => { const a = lx(o.x[0]) + (px - m.l) / (W - m.l - m.r) * (lx(o.x[1]) - lx(o.x[0])); return o.logx ? Math.pow(10, a) : a; } };
    let s = o.yt.map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" class="tk-gr"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${o.fy(v)}</text>`).join('') + o.xt.map(v => `<text x="${X(v)}" y="${h - m.b + 18}" text-anchor="middle">${o.fx(v)}</text>`).join('');
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${h - m.b}" y2="${h - m.b}" class="tk-ax"/><text x="${(m.l + W - m.r) / 2}" y="${h - 6}" text-anchor="middle">${H(o.xl)}</text>`;
    if (o.thr) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(o.thr.v)}" y2="${Y(o.thr.v)}" class="tk-th"/><text x="${m.l + 6}" y="${Y(o.thr.v) - 6}" class="tk-tl">${H(o.thr.t)}</text>`;
    if (o.mark) { const x = X(o.mark.v), rt = x > W * .6; s += `<line x1="${x}" x2="${x}" y1="${m.t}" y2="${h - m.b}" class="tk-mk"/><text x="${x + (rt ? -6 : 6)}" y="${m.t + 10}" text-anchor="${rt ? 'end' : 'start'}" class="tk-tl">${H(o.mark.t)}</text>`; }
    const ends = [];
    o.series.forEach(r => { s += `<path d="${xs.map((x, i) => (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(r.f(x)).toFixed(1)).join('')}" fill="none" stroke="${r.c}" stroke-width="2"${r.dash ? ' stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>`; ends.push([Y(r.f(o.x[1])), r]); });
    if (wide && o.series.length > 1) { ends.sort((a, b) => a[0] - b[0]); let p = -99; ends.forEach(e => { const y = Math.max(e[0], p + 16); p = y; s += `<circle cx="${W - m.r + 8}" cy="${y}" r="4" fill="${e[1].c}"/><text x="${W - m.r + 16}" y="${y + 4}" class="tk-tl">${H(e[1].n)}</text>`; }); }
    box.innerHTML = `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${H(o.title)}">${s}<g class="tk-hv"></g></svg><div class="tk-tip" hidden></div>`;
    const lg = $id(id + 'L'); if (lg) lg.innerHTML = o.series.length > 1 ? o.series.map(r => `<span><i style="background:${r.c}"></i>${H(r.n)}</span>`).join('') : '';
    const tb = $id(id + 'T'); if (tb) tb.innerHTML = `<table><tr><th>${H(o.xl)}</th>${o.series.map(r => `<th>${H(r.n)}</th>`).join('')}</tr>${o.xt.map(v => `<tr><td>${o.fx(v)}</td>${o.series.map(r => `<td>${o.fy(r.f(v), 1)}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  function hover(e) {
    const box = e.target.closest && e.target.closest('.tk-ch'); document.querySelectorAll('.tk-ch').forEach(b => { if (b !== box) hide(b); }); if (!box) return;
    const o = CH[box.id], sv = box.querySelector('svg'); if (!o || !sv) return; const r = sv.getBoundingClientRect(), g = o.g, px = (e.clientX - r.left) * g.W / r.width;
    if (px < g.m.l || px > g.W - g.m.r) { hide(box); return; }
    const x = g.inv(px); box.querySelector('.tk-hv').innerHTML = `<line x1="${px}" x2="${px}" y1="${g.m.t}" y2="${g.h - g.m.b}" class="tk-ax"/>` + o.series.map(s => `<circle cx="${px}" cy="${g.Y(s.f(x))}" r="4.5" fill="${s.c}" class="tk-pt"/>`).join('');
    const t = box.querySelector('.tk-tip'); t.hidden = false; t.innerHTML = `<b>${o.fx(x, 1)} ${H(o.xu || '')}</b>` + o.series.map(s => `<span><i style="background:${s.c}"></i>${H(s.n)}<em>${o.fy(s.f(x), 1)}</em></span>`).join('');
    t.style.left = cl(px + (px > g.W * .55 ? -t.offsetWidth - 12 : 12), 0, g.W - t.offsetWidth) + 'px';
  }
  const hide = b => { const t = b.querySelector('.tk-tip'), g = b.querySelector('.tk-hv'); if (t) t.hidden = true; if (g) g.innerHTML = ''; };
  document.addEventListener('pointermove', e => { if (state.view === 'techno') hover(e); }, { passive: true });
  document.addEventListener('pointerdown', e => { if (state.view === 'techno') hover(e); }, { passive: true });
  const chBox = (id, t, sub) => `<figure class="tk-fig"><figcaption><b>${H(t)}</b><span>${H(sub)}</span></figcaption><div class="tk-lg" id="${id}L"></div><div class="tk-ch" id="${id}"></div><details class="tk-tab"><summary>${L('Voir les valeurs', 'See the values')}</summary><div id="${id}T"></div></details></figure>`;
  const sl = (k, t, a, b, st, u) => `<label class="tk-sl"><span>${H(t)}</span><output id="tko_${k}"></output><input type="range" id="tki_${k}" min="${a}" max="${b}" step="${st}" value="${P[k]}" data-u="${H(u)}" oninput="tkSet('${k}',this.value)"></label>`;
  const chips = (k, l) => `<div class="tk-chips" role="group">${l.map(v => `<button type="button" class="chip" data-tk="${k}" data-v="${v}" aria-pressed="${P[k] === v}" onclick="tkSet('${k}','${v}')">${H(NM()[v])}</button>`).join('')}</div>`;
  const tile = (v, t) => `<div><b>${v}</b><span>${H(t)}</span></div>`;
  const pc = (v, d) => nf(v * 100, d ? 0 : 0) + ' %';
  const C = i => `var(--tk${i})`;

  /* ---------- CONTENU DE CHAQUE ONGLET ---------- */
  const V2 = (a, t, id) => a + `<div class="tk-dc"><p class="tk-h">${t}</p><div id="${id || 'tkR'}"></div></div>`;
  const BODY = {
    vis: () => ({ s: `${sl('e', L('Épaisseur du verre', 'Glass thickness'), 1, 15, .5, 'mm')}${sl('dirt', L('Encrassement de la vitre', 'Dirt on the window'), 0, 70, 5, '%')}${sl('thr', L('Seuil « opaque »', '“Opaque” threshold'), 5, 60, 1, '%')}`, v: V2(chBox('tkA', L('Lumière transmise selon la couleur', 'Light transmitted by colour'), L('Part de lumière qui traverse, vitre comprise', 'Share of light passing through, window included')), L('Ce que décide la machine', 'What the machine decides')) }),
    uv: () => ({ s: `${sl('led', L('Longueur d’onde de la LED', 'LED wavelength'), 320, 420, 5, 'nm')}${sl('e', L('Épaisseur du verre', 'Glass thickness'), 1, 15, .5, 'mm')}${sl('thu', L('Seuil de transmission UV', 'UV transmission threshold'), 5, 80, 5, '%')}`, v: V2(chBox('tkA', L('Bord d’absorption des verres incolores', 'Absorption edge of clear glasses'), L('À gauche du bord, le verre bloque les UV', 'Left of the edge, the glass blocks UV')), L('Ce que décide la machine', 'What the machine decides')) }),
    nir: () => ({ s: `${sl('noise', L('Bruit du capteur (lampe usée, poussière)', 'Sensor noise (worn lamp, dust)'), 0, 20, 1, '%')}`, v: V2(`<div class="tk-wd"><p class="tk-h">${L('Matière placée sous le capteur', 'Material placed under the sensor')}</p>${chips('mat', ['PET', 'PE', 'PVC', 'PAP', 'VER', 'NOI'])}</div>` + chBox('tkA', L('Spectre mesuré et référence la plus proche', 'Measured spectrum and closest reference'), L('Part de lumière infrarouge renvoyée', 'Share of infrared light returned')), L('Ressemblance avec la bibliothèque', 'Match with the library')) }),
    ind: () => ({ s: `${sl('D', L('Diamètre de la pièce', 'Piece diameter'), 3, 40, 1, 'mm')}${sl('d', L('Distance à la bobine', 'Distance to the coil'), 2, 40, 1, 'mm')}${sl('f', L('Fréquence du champ', 'Field frequency'), 10, 1000, 10, 'kHz')}`, v: `<div class="tk-wd">${chips('met', ['fe', 'al', 'cu', 'ix'])}<div class="tk-tiles" id="tkR"></div></div>${chBox('tkA', L('Signal pendant le passage de la pièce', 'Signal while the piece passes'), L('0 mm = pièce juste au-dessus de la bobine', '0 mm = piece right above the coil'))}${chBox('tkB', L('Épaisseur de peau selon la fréquence', 'Skin depth by frequency'), L('Plus la fréquence monte, plus les courants restent en surface', 'The higher the frequency, the closer to the surface the currents stay'))}` }),
    ej: () => ({ s: `${sl('v', L('Vitesse devant le capteur', 'Speed at the sensor'), .5, 4, .1, 'm/s')}${sl('L', L('Distance capteur-buses', 'Sensor-to-nozzle distance'), 50, 500, 10, 'mm')}${sl('sz', L('Taille de la pièce', 'Piece size'), 5, 40, 1, 'mm')}${sl('op', L('Durée d’ouverture', 'Opening time'), 1, 15, .5, 'ms')}${sl('err', L('Erreur de réglage', 'Timing error'), -15, 15, .5, 'ms')}`, v: `<div class="tk-wd tk-tiles q4" id="tkR"></div>` + V2(chBox('tkA', L('Chute entre le capteur et les buses', 'Fall between sensor and nozzles'), L('Distance parcourue au fil du temps', 'Distance travelled over time')), L('Le jet et la pièce, dans le temps', 'Jet and piece, over time'), 'tkG') })
  };
  const verdict = (ok, t) => `<span class="tk-v ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${H(t)}</span>`;
  let MES = null;
  function draw() {
    const n = NM(), nm = v => nf(v, 0), y01 = { y: [0, 1], yt: [0, .25, .5, .75, 1], fy: pc };
    if (TAB === 'vis') {
      const k = 1 - P.dirt / 100;
      chart('tkA', Object.assign({ title: 'VIS', x: [400, 750], xt: [400, 450, 500, 550, 600, 650, 700], fx: nm, xu: 'nm', xl: L('Longueur d’onde (nm)', 'Wavelength (nm)'), thr: { v: P.thr / 100, t: L('seuil', 'threshold') }, series: [['fl', 1], ['br', 2], ['ve', 3]].map(a => ({ n: n[a[0]], c: C(a[1]), f: l => Tv(a[0], l, P.e) * k })) }, y01));
      $id('tkR').innerHTML = ['fl', 've', 'br', 'ce'].map(m => { const c = rgbT(m, P.e, P.dirt), r = visClass(c, P.thr), good = m === 'ce' ? r === 'op' : r === m; const px = c.map(v => Math.round(255 * Math.pow(cl(v / .92, 0, 1), 1 / 2.2)));
        return `<div class="tk-row"><i class="tk-sw" style="background:rgb(${px})"></i><div><b>${H(n[m])}</b><span>${L('R', 'R')} ${pc(c[0])} · ${L('V', 'G')} ${pc(c[1])} · B ${pc(c[2])}</span></div>${verdict(good, good ? (m === 'ce' ? L('éjectée', 'rejected') : L('reconnu', 'recognised')) : r === 'op' ? L('éjecté à tort', 'wrongly rejected') : L('confondu : ', 'confused: ') + n[r])}</div>`; }).join('');
    } else if (TAB === 'uv') {
      chart('tkA', Object.assign({ title: 'UV', x: [300, 450], xt: [300, 330, 360, 390, 420, 450], fx: nm, xu: 'nm', xl: L('Longueur d’onde (nm)', 'Wavelength (nm)'), mark: { v: P.led, t: 'LED ' + P.led + ' nm' }, thr: { v: P.thu / 100, t: L('seuil', 'threshold') }, series: [['sc', 1], ['vc', 2], ['pb', 3]].map(a => ({ n: n[a[0]], c: C(a[1]), f: l => Tu(a[0], l, P.e) })) }, y01));
      $id('tkR').innerHTML = ['sc', 'vc', 'pb'].map((m, i) => { const t = Tu(m, P.led, P.e), ej = t * 100 < P.thu || FLU[m] > .4, good = (m !== 'sc') === ej;
        return `<div class="tk-row"><i class="tk-sw" style="background:${['#7a5ad0', '#ff9a1f', '#35e0f5'][i]}"></i><div><b>${H(n[m])}</b><span>${L('Transmission', 'Transmission')} ${pc(t)} · ${L('Fluorescence', 'Fluorescence')} ${pc(FLU[m])}</span></div>${verdict(good, ej ? (m === 'sc' ? L('éjecté à tort', 'wrongly rejected') : L('éjecté', 'rejected')) : m === 'sc' ? L('accepté', 'accepted') : L('non détecté', 'missed'))}</div>`; }).join('') + `<p class="meta">${L('Le verre au plomb est trahi par sa fluorescence, même quand il laisse passer l’UV.', 'Lead glass is given away by its fluorescence, even when it lets UV through.')}</p>`;
    } else if (TAB === 'nir') {
      MES = measure(P.mat, P.noise); const r = nirId(MES), at = l => MES[cl(Math.round((l - 900) / 10), 0, WL.length - 1)], b = r.id;
      chart('tkA', Object.assign({ title: 'NIR', x: [900, 1700], xt: [900, 1100, 1300, 1500, 1700], fx: nm, xu: 'nm', xl: L('Longueur d’onde (nm)', 'Wavelength (nm)'), series: [{ n: L('Mesure', 'Measured'), c: C(1), f: at }, { n: L('Réf. ', 'Ref. ') + n[b], c: C(2), dash: 1, f: l => Rn(b, l) }] }, y01));
      const good = b === P.mat && b !== 'NOI', un = b === 'NOI';
      $id('tkR').innerHTML = LIB.map(k => { const v = r.c.find(x => x[0] === k)[1], on = k === b; return `<div class="tk-bar"><span>${H(n[k])}</span><div><i style="width:${v * 100}%;background:${on ? C(1) : 'var(--tkm)'}"></i></div><em>${nf(v, 2)}</em></div>`; }).join('') + `<p class="tk-res">${un ? verdict(false, L('Signal trop faible : non identifié, la pièce passe', 'Signal too weak: not identified, the piece gets through')) : verdict(good, b === 'VER' ? L('Aucune empreinte : traité comme du verre', 'No fingerprint: treated as glass') : L('Identifié : ', 'Identified: ') + n[b] + L(', éjecté', ', rejected'))}</p>`;
    } else if (TAB === 'ind') {
      const s0 = sInd(P.met, P.f, P.D, P.d, 0), mx = dMax(P.met, P.f, P.D), top = Math.max(.1, Math.ceil(s0 * 12) / 10), ok = s0 >= SEUIL;
      chart('tkA', { title: 'signal', x: [-40, 40], xt: [-40, -20, 0, 20, 40], fx: (v, d) => nf(v, 0), xu: 'mm', xl: L('Position de la pièce (mm)', 'Piece position (mm)'), y: [0, top], yt: [0, top / 2, top], fy: v => nf(v, 2), thr: { v: SEUIL, t: L('seuil de détection', 'detection threshold') }, series: [{ n: n[P.met], c: C(1), f: x => sInd(P.met, P.f, P.D, P.d, x) }] });
      chart('tkB', { title: 'peau', x: [10, 1000], logx: 1, logy: 1, xt: [10, 100, 1000], fx: v => nf(v, 0), xu: 'kHz', xl: L('Fréquence (kHz)', 'Frequency (kHz)'), y: [.01, 10], yt: [.01, .1, 1, 10], fy: v => nf(v, 2) + ' mm', mark: { v: P.f, t: P.f + ' kHz' }, series: [['ix', 1], ['al', 2], ['cu', 3], ['fe', 4]].map(a => ({ n: n[a[0]], c: C(a[1]), f: f => skin(a[0], f) })) });
      $id('tkR').innerHTML = tile(verdict(ok, ok ? L('Détecté', 'Detected') : L('Non détecté', 'Missed')), L('avec ces réglages', 'with these settings')) + tile(nf(mx, 0) + ' mm', L('distance maximale de détection', 'maximum detection distance')) + tile(nf(skin(P.met, P.f), 2) + ' mm', L('épaisseur de peau', 'skin depth'));
    } else {
      const q = vol(), hh = devi(), nb = Math.ceil(P.sz / 6) + 1, ok = hh >= KV.dev, w = P.sz / q.v2;
      chart('tkA', { title: 'chute', x: [0, Math.ceil(q.t * 1.25 / 10) * 10], xt: [0, .25, .5, .75, 1].map(a => Math.round(a * Math.ceil(q.t * 1.25 / 10) * 10)), fx: (v, d) => nf(v, d ? 1 : 0), xu: 'ms', xl: L('Temps après le capteur (ms)', 'Time after the sensor (ms)'), y: [0, Math.ceil(P.L * 1.3 / 50) * 50], yt: [0, .5, 1].map(a => a * Math.ceil(P.L * 1.3 / 50) * 50), fy: v => nf(v, 0) + ' mm', thr: { v: P.L, t: L('buses', 'nozzles') }, mark: { v: q.t, t: nf(q.t, 1) + ' ms' }, series: [{ n: L('Distance', 'Distance'), c: C(1), f: t => P.v * t + .5 * 9.81 * t * t / 1000 }] });
      $id('tkR').innerHTML = tile(nf(q.t, 1) + ' ms', L('temps de vol à programmer', 'flight time to program')) + tile(nf(q.v2, 1) + ' m/s', L('vitesse devant les buses', 'speed at the nozzles')) + tile(nb, L('buses à ouvrir (pas de 6 mm)', 'nozzles to open (6 mm pitch)')) + tile(verdict(ok, ok ? L('Éjectée', 'Rejected') : L('Ratée', 'Missed')), L('déviation ', 'deflection ') + nf(hh, 0) + L(' mm, il faut ', ' mm, needed: ') + nf(KV.dev, 0));
      const R = 30, xp = t => (t + R) / (2 * R) * 100, bar = (a, b, c, t) => `<div class="tk-gl"><span>${H(t)}</span><div><i style="left:${xp(Math.max(-R, a))}%;width:${xp(Math.min(R, b)) - xp(Math.max(-R, a))}%;background:${c}"></i><u></u></div></div>`;
      $id('tkG').innerHTML = bar(-w / 2, w / 2, C(1), L('Pièce devant la buse', 'Piece at the nozzle')) + bar(P.err - P.op / 2, P.err + P.op / 2, C(2), L('Jet d’air', 'Air jet')) + `<p class="meta">${L('Le trait vertical est l’instant idéal. Les deux barres doivent se recouvrir. Échelle : 30 ms de chaque côté.', 'The vertical line is the ideal moment. Both bars must overlap. Scale: 30 ms on each side.')}</p>`;
    }
    const eb = $id('tkE'); if (eb) { eb.innerHTML = eqHTML(); eb.querySelectorAll('math').forEach(m => { const b = m.parentElement; for (let i = 0, q; i < 3 && (q = b.clientWidth / b.scrollWidth) < 1; i++) m.style.fontSize = Math.max(11, parseFloat(getComputedStyle(m).fontSize) * q * .97) + 'px'; }); }   // réduit une équation trop large
    document.querySelectorAll('.tk-sl input').forEach(i => { const k = i.id.slice(4); $id('tko_' + k).textContent = nf(P[k], 1) + ' ' + i.dataset.u; });
  }
  window.tkSet = (k, v) => { P[k] = k === 'mat' || k === 'met' ? v : +v; document.querySelectorAll(`[data-tk="${k}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); draw(); if (k === 'q' || k === 'slow') return; simReset(); };
  window.tkDef = () => { P = Object.assign({}, DEF); renderTechno(TAB, true); };

  /* ---------- SIMULATION DU TRIEUR (canvas) ----------
     À gauche : la machine vue de côté (couloir, capteur, buses, cloison, bacs), en mètres et en secondes, avec de vraies lois de chute.
     À droite : l'image que le capteur construit ligne par ligne, la rampe de vannes et le signal en direct.
     Rien n'est décidé d'avance : le jet pousse les pièces qui sont devant lui pendant l'ouverture ; un mauvais réglage fait donc vraiment rater.
     Morceaux : img/illus/morceaux.webp (18 lignes de 4 images de 128 px, ordre = SPR). */
  const SPR = ['fl', 've', 'br', 'ce', 'sc', 'vc', 'pb', 'VER', 'PET', 'PE', 'PVC', 'PAP', 'NOI', 'fe', 'al', 'cu', 'ix', 'st'];
  // [matière, fréquence, indésirable, couleur dans la vue du capteur]
  const KIND = {
    vis: [['fl', 4, 0, '#dff1f4'], ['ve', 3, 0, '#3fae62'], ['br', 2, 0, '#b8701f'], ['ce', 3, 1, '#16181d'], ['st', 2, 1, '#16181d'], ['fe', 1, 1, '#16181d']],
    uv: [['sc', 6, 0, '#a58cf0'], ['vc', 1, 1, '#1a0b3a'], ['pb', 1, 1, '#35e0f5']],
    nir: [['VER', 6, 0, '#2a5f9e'], ['PET', 1, 1, '#ff6a3a'], ['PE', 1, 1, '#ffc928'], ['PVC', 1, 1, '#e86bd0'], ['PAP', 1, 1, '#3fe07a'], ['NOI', .7, 1, '#1b2430']],
    ind: [['VER', 6, 0, '#35606a'], ['fe', 2, 1, '#ffd93b'], ['al', 1, 1, '#ffd93b'], ['ix', 1, 1, '#ffd93b']],
    ej: [['fl', 4, 0, '#dff1f4'], ['ve', 2, 0, '#3fae62'], ['ce', 3, 1, '#16181d'], ['st', 1, 1, '#16181d']]
  };
  const NAMEK = k => NM()[k], TCOL = { vis: '#ffe9b0', uv: '#8f5bff', nir: '#ff7a3d', ind: '#2fe0c4', ej: '#ffe9b0' };
  let ATL = null, MSK = {};
  function atlas() {
    if (ATL) return; ATL = new Image(); ATL.src = 'img/illus/morceaux.webp';
    ATL.onload = () => { SPR.forEach((k, r) => { for (let i = 0; i < 4; i++) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ATL, i * 128, r * 128, 128, 128, 0, 0, 128, 128); const d = g.getImageData(0, 0, 128, 128); for (let j = 3; j < d.data.length; j += 4) d.data[j] = d.data[j] > 14 ? 255 : 0; g.putImageData(d, 0, 0); MSK[k + i] = c; } }); ATL.ok = 1; };
  }
  // silhouette de la pièce remplie avec la couleur mesurée
  function shape(p, col) { const m = MSK[p.k + p.i]; if (!m) return null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = '#0a1420'; g.fillRect(0, 0, 128, 128); g.globalAlpha = 1; const q = shape.q || (shape.q = document.createElement('canvas')); q.width = q.height = 128; const h = q.getContext('2d'); h.drawImage(m, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = col; h.fillRect(0, 0, 128, 128); g.drawImage(q, 9, 9, 110, 110); g.globalAlpha = .16; g.drawImage(ATL, p.i * 128, SPR.indexOf(p.k) * 128, 128, 128, 0, 0, 128, 128); return c; }
  const g255 = v => Math.round(255 * Math.pow(cl(v / .92, 0, 1), 1 / 2.2));
  // mesure d'une pièce : s = signal (0..1), ej = décision, col = couleur vue, why = explication
  function judge(k, u, D) {
    const n = NM();
    if (TAB === 'vis' || TAB === 'ej') { const dr = TAB === 'ej' ? 0 : P.dirt, th = TAB === 'ej' ? 30 : P.thr, c = rgbT(k, (TAB === 'ej' ? 4 : P.e) * (.6 + .8 * u), dr), s = cl((c[0] + c[1] + c[2]) / 3 + gau() * .012, 0, 1); return { s, ej: s * 100 < th, col: `rgb(${c.map(v => Math.max(18, g255(v)))})`, why: L('lumière transmise ', 'light passed ') + pc(s) + L(', seuil ', ', threshold ') + th + ' %' }; }
    if (TAB === 'uv') { const t = cl(Tu(k, P.led, P.e * (.6 + .8 * u)) + gau() * .02, 0, 1), f = FLU[k]; return { s: t, ej: t * 100 < P.thu || f > .4, col: f > .4 ? '#35e0f5' : `rgb(${[26 + 139 * t, 11 + 129 * t, 58 + 182 * t].map(Math.round)})`, why: f > .4 ? L('fluorescence ', 'fluorescence ') + pc(f) : L('UV transmis ', 'UV passed ') + pc(t) + L(', seuil ', ', threshold ') + P.thu + ' %' }; }
    if (TAB === 'nir') { const m = measure(k, P.noise), r = nirId(m), b = r.id, e = b !== 'VER' && b !== 'NOI'; return { s: cl(r.sd * 8, 0, 1), ej: e, spec: m, id: b, tag: e ? n[b] : '', col: KIND.nir.find(q => q[0] === b)[3], why: e ? L('reconnu comme ', 'recognised as ') + n[b] + ', r = ' + nf(r.c[0][1], 2) : '' }; }
    if (k === 'VER') return { s: 0, ej: false, col: '#123039', why: '' };
    const s = sInd(k, P.f, D, P.d, 0); return { s, ej: s >= SEUIL, col: '#ffd93b', why: L('signal ', 'signal ') + nf(s, 2) + L(', seuil ', ', threshold ') + nf(SEUIL, 2) };
  }
  function simReset() { if (SIM) { SIM.n = { b: 0, be: 0, g: 0, ge: 0 }; SIM.stat(); SIM.size(); } }
  const G9 = 9.81, NV = 32, PITCH = .00625, LARG = .2;
  function simStart() {
    const cv = $id('tkSim'); if (!cv) return; atlas();
    const x = cv.getContext('2d'), bg = document.createElement('canvas'), S = SIM = { cv, run: !matchMedia('(prefers-reduced-motion: reduce)').matches, p: [], bins: [[], []], n: { b: 0, be: 0, g: 0, ge: 0 }, t: 0, nx: 0, jets: [], last: 0 };
    let W, Hh, z, A, C, G, sc, geo;   // A = zone machine, C = image du capteur, G = signal ; sc = pixels par mètre
    const kin = () => TAB === 'ej' ? P : DEF, hard = () => TAB === 'ej' || TAB === 'vis' ? ['#e9edf2', '#10131a'] : null;
    function size() {
      W = cv.clientWidth; Hh = cv.clientHeight; if (!W) return; z = Math.min(2, devicePixelRatio || 1); cv.width = bg.width = Math.round(W * z); cv.height = bg.height = Math.round(Hh * z);
      const nar = W < 520, cap = nar && VUE === 'c'; S.vue = VUE; A = nar ? { x: cap ? -3 * W : 0, y: 0, w: W, h: Hh } : { x: 0, y: 0, w: Math.round(W * .57), h: Hh };
      const ox = nar ? (cap ? 14 : W + 60) : A.w + 18, oy = 38, ow = nar ? W - 28 : W - ox - 14, oh = Hh - oy - 14, gh = Hh < 300 ? 44 : Hh < 430 ? 62 : 96;
      C = { x: ox, y: oy, w: ow, h: oh - gh - 62 }; G = { x: ox, y: oy + oh - gh, w: ow, h: gh };
      const k = kin(), Lm = k.L / 1000, ys = .30, yn = ys + Lm, hm = yn + .33; sc = A.h / hm; const wm = A.w / sc, xs = wm * .44, v = k.v, fall = y => (Math.sqrt(v * v + 2 * G9 * (y - ys)) - v) / G9, ysp = yn + .13;
      geo = { ys, yn, hm, wm, xs, v, fall, ysp, xn: xs + .12 * v * fall(yn), xsp: xs + .12 * v * fall(ysp) + .05, vB: Math.sqrt(Math.max(.09, v * v - 2 * G9 * .05)), tf: fall(yn) };
      geo.B = [xs - .12 * v * .05 / ((geo.vB + v) / 2), ys - .05]; geo.A = [geo.B[0] - .085, .055]; const dx = geo.B[0] - geo.A[0], dy = geo.B[1] - geo.A[1]; geo.Lc = Math.hypot(dx, dy); geo.u = [dx / geo.Lc, dy / geo.Lc];
      S.p = []; S.jets = []; S.bins = [[], []]; S.warm = 0; decor();
    }
    S.size = size;
    const X = m => A.x + m * sc, Y = m => A.y + m * sc;
    const steel = (c, x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a || '#e6ebf0'); g.addColorStop(.45, b || '#aab4be'); g.addColorStop(1, '#6d7883'); return g; };
    const rr = (c, a, b, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(a, b, w, h, r) : c.rect(a, b, w, h); };
    const lab = (c, t, a, b, al, col) => { c.font = '600 12.5px Segoe UI, system-ui, sans-serif'; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.fillStyle = col || '#dfe9f3'; c.fillText(t, a, b); };
    /* décor fixe, dessiné une seule fois */
    function decor() {
      const c = bg.getContext('2d'), g = geo; c.setTransform(z, 0, 0, z, 0, 0);
      let q = c.createLinearGradient(0, 0, 0, Hh); q.addColorStop(0, '#14202c'); q.addColorStop(1, '#0b131b'); c.fillStyle = q; c.fillRect(0, 0, W, Hh);
      // tôle du fond
      q = c.createRadialGradient(X(g.xs), Y(g.ys), 10, X(g.xs), Y(g.ys), A.w * .8); q.addColorStop(0, '#2c3c4b'); q.addColorStop(1, '#16222d'); c.fillStyle = q; c.fillRect(A.x, A.y, A.w, A.h);
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let a = 0; a < A.w; a += 64) { c.beginPath(); c.moveTo(A.x + a + .5, A.y); c.lineTo(A.x + a + .5, A.y + A.h); c.stroke(); }
      // alimentateur vibrant et couloir
      const ty = Y(g.A[1]) + 9, bx = X(g.B[0]) - 11, by = Y(g.B[1]) + 6, ax = X(g.A[0]) - 9;
      c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#4d5964'; c.beginPath(); c.moveTo(A.x - 10, ty + 3); c.lineTo(ax, ty + 3); c.lineTo(bx, by); c.stroke();
      c.lineWidth = 4; c.strokeStyle = steel(c, 0, ty, 0, by, '#f1f5f8', '#c3ccd4'); c.beginPath(); c.moveTo(A.x - 10, ty); c.lineTo(ax + 1, ty); c.lineTo(bx + 3, by - 1); c.stroke();
      // capteur
      const sy = Y(g.ys), xl = X(g.xs), col = TCOL[TAB], hs = Math.max(20, .042 * sc);
      if (TAB === 'ind') {
        const cx = xl - .05 * sc; c.fillStyle = '#20272e'; rr(c, cx - 34, sy - hs, 44, hs * 2, 5); c.fill(); c.strokeStyle = '#46525d'; c.lineWidth = 1; c.stroke();
        for (let i = -4; i <= 4; i++) { q = c.createLinearGradient(cx - 26, 0, cx + 6, 0); q.addColorStop(0, '#6b3215'); q.addColorStop(.5, '#f0a36c'); q.addColorStop(1, '#8a4520'); c.fillStyle = q; rr(c, cx - 26, sy + i * hs * .19 - hs * .07, 32, hs * .14, 2); c.fill(); }
        c.fillStyle = '#cfd8df'; c.fillRect(cx + 10, sy - hs, 3, hs * 2); lab(c, L('Bobines', 'Coils'), cx - 12, sy + hs + 14, 'center');
      } else {
        const src = TAB === 'nir' ? 1 : -1, lx = xl + src * .13 * sc, cxm = X(g.xs) + .26 * sc > A.w - 40 ? A.w - 52 : X(g.xs) + .26 * sc;
        const lamp = (px, py) => { c.fillStyle = steel(c, px, py - hs, px, py + hs, '#59656f', '#39434c'); rr(c, px - 15, py - hs, 30, hs * 2, 5); c.fill(); const e = px < xl ? px + 12 : px - 16; c.shadowColor = col; c.shadowBlur = 22; c.fillStyle = col; rr(c, e, py - hs * .8, 5, hs * 1.6, 2); c.fill(); c.fill(); c.shadowBlur = 0; };
        // faisceau
        const beam = (x0, y0, h0, x1, y1, h1, a0, a1) => { const gb = c.createLinearGradient(x0, 0, x1, 0); gb.addColorStop(0, col + a0); gb.addColorStop(1, col + a1); c.fillStyle = gb; c.beginPath(); c.moveTo(x0, y0 - h0); c.lineTo(x1, y1 - h1); c.lineTo(x1, y1 + h1); c.lineTo(x0, y0 + h0); c.fill(); };
        if (src < 0) { beam(lx + 16, sy, hs * .75, xl, sy, 5, '70', '88'); beam(xl, sy, 5, cxm - 16, sy, 5, '88', '40'); lamp(lx, sy); }
        else { beam(lx - 6, sy - hs * 1.9, hs * .5, xl, sy, 5, '99', '66'); beam(xl, sy, 4, cxm - 16, sy, 5, '66', '33'); lamp(lx, sy - hs * 1.9); }
        // caméra
        c.fillStyle = steel(c, cxm, sy - 20, cxm, sy + 20, '#5d6a75', '#333d46'); rr(c, cxm - 2, sy - 19, 60, 38, 5); c.fill(); c.fillStyle = '#11161b'; rr(c, cxm - 16, sy - 13, 16, 26, 3); c.fill(); q = c.createRadialGradient(cxm - 15, sy - 3, 1, cxm - 15, sy, 12); q.addColorStop(0, '#9cc8ff'); q.addColorStop(1, '#0b1830'); c.fillStyle = q; c.beginPath(); c.ellipse(cxm - 16, sy, 4, 11, 0, 0, 7); c.fill();
        // vitre de protection, avec sa saleté
        const gx = TAB === 'nir' ? cxm - 32 : (xl + cxm) / 2 + 6; c.fillStyle = 'rgba(190,225,255,.28)'; c.fillRect(gx, sy - hs, 5, hs * 2); c.fillStyle = '#7d8993'; c.fillRect(gx - 2, sy - hs - 6, 9, 6); c.fillRect(gx - 2, sy + hs, 9, 6);
        if (TAB === 'vis' && P.dirt) { c.fillStyle = 'rgba(120,96,64,.8)'; for (let i = 0; i < P.dirt; i++) { const a = Math.sin(i * 12.9) * 43758.5, f = a - Math.floor(a); c.beginPath(); c.arc(gx + 2 + (i % 3) - 1, sy - hs + f * hs * 2, 1.2 + (i % 4) * .5, 0, 7); c.fill(); } }
        lab(c, src < 0 ? L('Lampe', 'Lamp') + (TAB === 'uv' ? ' UV' : ' LED') : L('Halogène', 'Halogen'), lx, (src < 0 ? sy + hs + 14 : sy - hs * 2.9 - 12), 'center'); lab(c, TAB === 'nir' ? L('Spectromètre', 'Spectrometer') : L('Caméra', 'Camera'), Math.min(cxm + 22, A.w - 44), sy + 34, 'center');
      }
      // buses
      const ny = Y(g.yn), nx = X(g.xn) - .045 * sc; c.fillStyle = steel(c, 0, ny - 15, 0, ny + 15); rr(c, nx - 40, ny - 15, 32, 30, 3); c.fill(); q = c.createLinearGradient(0, ny - 6, 0, ny + 6); q.addColorStop(0, '#ffe2a0'); q.addColorStop(1, '#9a6a1e'); c.fillStyle = q; c.beginPath(); c.moveTo(nx - 8, ny - 7); c.lineTo(nx + 2, ny - 4); c.lineTo(nx + 2, ny + 4); c.lineTo(nx - 8, ny + 7); c.fill();
      c.fillStyle = '#1b2126'; rr(c, nx - 76, ny - 12, 36, 24, 3); c.fill(); c.fillStyle = '#2677c9'; rr(c, nx - 70, ny - 17, 20, 6, 2); c.fill(); c.strokeStyle = '#0e1216'; c.lineWidth = 6; c.beginPath(); c.moveTo(nx - 76, ny); c.quadraticCurveTo(nx - 112, ny + 2, nx - 118, ny + 60); c.stroke(); lab(c, L('Vanne et buse', 'Valve and nozzle'), nx - 38, ny + 30, 'center'); geo.nx = nx; geo.ny = ny;
      // cloison et bacs
      const px = X(g.xsp), py = Y(g.ysp), fl = A.y + A.h; c.fillStyle = steel(c, px - 5, 0, px + 5, 0); c.beginPath(); c.moveTo(px, py - 4); c.lineTo(px + 5, py + 14); c.lineTo(px + 5, fl); c.lineTo(px - 5, fl); c.lineTo(px - 5, py + 14); c.fill();
      const bin = (x0, x1, cc) => { c.fillStyle = cc; c.globalAlpha = .16; c.fillRect(x0, py + 22, x1 - x0, fl - py - 22); c.globalAlpha = 1; c.fillStyle = cc; c.fillRect(x0, fl - 6, x1 - x0, 6); }; geo.b0 = [Math.max(6, X(g.xs) - .16 * sc), px - 8]; geo.b1 = [px + 8, Math.min(A.w - 8, px + .24 * sc)]; bin(...geo.b0, '#2fa862'); bin(...geo.b1, '#e0593a');
      lab(c, L('Bon verre', 'Good glass'), geo.b0[0] + 4, py + 36, 'left', '#9be8b8'); lab(c, L('Refus', 'Reject'), geo.b1[1] - 4, py + 36, 'right', '#ffb7a2');
      if (TAB === 'ej') { const mx = Math.min(A.w - 70, px + 30); c.strokeStyle = '#8fb7dd'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(mx, sy + 46); c.lineTo(mx, ny); c.moveTo(mx - 5, ny); c.lineTo(mx + 5, ny); c.moveTo(mx - 5, sy + 46); c.lineTo(mx + 5, sy + 46); c.stroke(); lab(c, 'L = ' + P.L + ' mm', mx + 9, (sy + 46 + ny) / 2); }
      // cadres de droite
      if (A.x < 0) { c.fillStyle = '#101b26'; c.fillRect(0, 0, W, Hh); }   // téléphone, vue du capteur seule
      lab(c, { vis: L('Ce que voit la caméra', 'What the camera sees'), uv: L('Ce que voit la caméra UV', 'What the UV camera sees'), nir: L('Matières reconnues (fausses couleurs)', 'Identified materials (false colours)'), ind: L('Carte du signal des bobines', 'Coil signal map'), ej: L('Image et ordres de tir', 'Image and fire orders') }[TAB], C.x, C.y - 16);
      lab(c, { vis: L('Lumière reçue sur la largeur', 'Light received across the width'), uv: L('UV reçus sur la largeur', 'UV received across the width'), nir: L('Spectre de la dernière pièce', 'Spectrum of the last piece'), ind: L('Signal de chaque bobine', 'Signal of each coil'), ej: L('Lumière reçue sur la largeur', 'Light received across the width') }[TAB], G.x, G.y - 13);
    }
    S.stat = () => { const e = $id('tkSt'), n = S.n, ok = n.g - n.ge, out = ok + n.b - n.be; if (e) e.innerHTML = tile(n.b ? pc(n.be / n.b) : '–', L('indésirables éjectés', 'contaminants rejected') + ` (${n.be}\u00a0/\u00a0${n.b})`) + tile(n.g ? nf(n.ge / n.g * 100, 1) + ' %' : '–', L('bon verre perdu', 'good glass lost') + ` (${n.ge}\u00a0/\u00a0${n.g})`) + tile(out ? nf(ok / out * 100, 1) + ' %' : '–', L('pureté du verre trié', 'purity of sorted glass')); };
    S.stat();
    S.add = k => { const ks = KIND[TAB]; if (!k) { const bad = Math.random() * 100 < P.mix ? 1 : 0, l = ks.filter(q => q[2] === bad); let r = Math.random() * l.reduce((a, q) => a + q[1], 0); k = l[0]; for (const q of l) if ((r -= q[1]) < 0) { k = q; break; } } else k = ks.find(q => q[0] === k); const D = TAB === 'ej' ? P.sz * rnd(.85, 1.15) : TAB === 'ind' && k[2] ? P.D * rnd(.6, 1.2) : rnd(17, 29); S.p.push({ k: k[0], bad: k[2], i: Math.random() * 4 | 0, D, r: Math.max(.011, D / 2000 * 1.65), u: Math.random(), z: rnd(.02, LARG - .02), st: 0, s: 0, x: geo.A[0] - .13, y: geo.A[1] - .006, vx: .55, vy: 0, a: rnd(0, 6), w: rnd(-9, 9), dv: 1 + gau() * .012, f: rnd(.85, 1.15) }); };
    function step(dt) {
      const g = geo, k = kin(); S.t += dt; if ((S.nx -= dt) < 0) { S.add(); S.nx = -Math.log(1 - Math.random() * .95) / P.q; }
      S.jets = S.jets.filter(j => S.t < j.t1 + .02);
      for (const p of S.p) {
        if (p.st === 0) { p.x += p.vx * dt; if (p.x >= g.A[0]) { p.st = 1; p.s = 0; p.v = .55; } }
        else if (p.st === 1) { p.v += (g.vB * g.vB - .3) / (2 * g.Lc) * dt; p.v = Math.max(.25, p.v); p.s += p.v * dt; p.x = g.A[0] + g.u[0] * p.s; p.y = g.A[1] - .006 + g.u[1] * p.s; p.a += p.w * .3 * dt; if (p.s >= g.Lc) { p.st = 2; p.vx = .12 * g.v; p.vy = g.vB; } }
        else if (p.st === 2) {
          const oy = p.y; p.vy += G9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
          if (oy < g.ys && p.y >= g.ys) { p.vy = g.v * p.dv; p.tc = S.t; p.m = judge(p.k, p.u, p.D); p.im = shape(p, p.m.col); if (p.m.spec) S.sp = p; if (p.m.ej) { const c = S.t + g.tf + k.err / 1000, h = p.D / 2000 + PITCH * .5; S.jets.push({ a: Math.max(0, Math.floor((p.z - h) / PITCH)), b: Math.min(NV - 1, Math.floor((p.z + h) / PITCH)), t0: c - k.op / 2000, t1: c + k.op / 2000 }); info(p); } }
          for (const j of S.jets) if (S.t >= j.t0 && S.t <= j.t1 && Math.abs(p.y - g.yn) < p.D / 2000 + .004 && p.z + p.D / 2000 > j.a * PITCH && p.z - p.D / 2000 < (j.b + 1) * PITCH) { p.vx += 520 * p.f * dt; p.w += 900 * dt; p.hit = 1; }
          if (oy < g.ysp && p.y >= g.ysp) { p.side = p.x > g.xsp ? 1 : 0; if (p.bad) { S.n.b++; S.n.be += p.side; } else { S.n.g++; S.n.ge += p.side; } S.stat(); }
          if (p.side !== undefined) { const b = p.side ? g.b1 : g.b0, bx = [(b[0] - A.x) / sc + p.r, (b[1] - A.x) / sc - p.r]; if (p.x < bx[0]) { p.x = bx[0]; p.vx = Math.abs(p.vx) * .3; } if (p.x > bx[1]) { p.x = bx[1]; p.vx = -Math.abs(p.vx) * .3; } const n = S.bins[p.side].length, fl = g.hm - .012 - Math.min(n, 22) * .0021 - p.r * .5; if (p.y > fl) { p.y = fl; p.st = 3; p.vx = 0; S.bins[p.side].push(p); if (n > 22) S.bins[p.side].shift().dead = 1; } }
        }
      }
      S.p = S.p.filter(p => !p.dead && p.y < g.hm + .1);
    }
    let it = 0; const info = p => { const e = $id('tkIn'); if (!e || performance.now() - it < 900) return; it = performance.now(); e.innerHTML = `<i style="${spr(p.k, p.i)}"></i><span><b>${H(NAMEK(p.k))}</b>${H(p.m.why)}${p.bad ? '' : ' — ' + L('éjecté à tort', 'wrongly rejected')}</span>`; };
    const piece = (p, s) => { if (!ATL.ok) return; x.save(); x.translate(X(p.x), Y(p.y)); x.rotate(p.a); x.drawImage(ATL, p.i * 128, SPR.indexOf(p.k) * 128, 128, 128, -s, -s, 2 * s, 2 * s); x.restore(); };
    function paint() {
      const g = geo; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(bg, 0, 0); x.setTransform(z, 0, 0, z, 0, 0);
      x.save(); x.beginPath(); x.rect(A.x, A.y, A.w, A.h); x.clip();
      if (TAB === 'ind') { const cx = X(g.xs) - .05 * sc + 13, t = performance.now() / 900; x.strokeStyle = '#2fe0c4'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const r = ((i + t) % 4) / 4; x.globalAlpha = .5 * (1 - r); x.beginPath(); x.ellipse(cx, Y(g.ys), r * .13 * sc, r * .06 * sc + 12, 0, -1.57, 1.57); x.stroke(); } x.globalAlpha = 1; }
      S.bins[0].concat(S.bins[1]).forEach(p => piece(p, p.r * sc));
      S.p.forEach(p => { if (p.st !== 3) piece(p, p.r * sc); });
      S.p.forEach(p => { if (p.st === 2 && p.m && p.m.ej && p.side === undefined) { x.strokeStyle = '#ff8a5c'; x.lineWidth = 2; x.beginPath(); x.arc(X(p.x), Y(p.y), p.r * sc + 5, 0, 7); x.stroke(); } });
      // jets d'air
      S.jets.forEach(j => { if (S.t < j.t0) return; const on = S.t <= j.t1, a = on ? 1 : Math.max(0, 1 - (S.t - j.t1) / .016), w = .11 * sc * Math.min(1, (S.t - j.t0) / .003); for (let i = 0; i < 9; i++) { const f = (i + Math.random()) / 9, r = 3 + f * .026 * sc, px = g.nx + 2 + f * w, py = g.ny + (Math.random() - .5) * r * .7, q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(226,242,255,${.5 * a * (1 - f * .7)})`); q.addColorStop(1, 'rgba(226,242,255,0)'); x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } if (on) { x.fillStyle = '#4dff8e'; x.beginPath(); x.arc(g.nx - 47, g.ny, 4, 0, 7); x.fill(); } });
      x.restore();
      // image du capteur, construite ligne par ligne : une pièce arrive en bas quand elle est devant les buses
      const zc = C.w / LARG, sp = (C.h - 16) / g.tf, d = 1 - (TAB === 'vis' ? P.dirt : 0) / 100, wv = g255(.92 * d);
      x.save(); x.beginPath(); x.rect(C.x, C.y, C.w, C.h); x.clip(); x.fillStyle = TAB === 'vis' || TAB === 'ej' ? `rgb(${wv},${wv},${Math.round(wv * .97)})` : TAB === 'uv' ? '#c3b2ff' : TAB === 'nir' ? '#0a121c' : '#071d21'; x.fillRect(C.x, C.y, C.w, C.h);
      if (TAB === 'ind') { const cw = C.w / 16, rh = 9; for (let r = 0; r * rh < C.h; r++) for (let i = 0; i < 16; i++) { let v = 0; for (const p of S.p) if (p.m && p.m.s && p.tc !== undefined) { const dy = ((S.t - p.tc) * sp - r * rh) / zc * 1000; if (Math.abs(dy) < 45) { const dx = p.z * 1000 - (i + .5) * 12.5; v = Math.max(v, p.m.s * Math.pow((1 + P.d * P.d / 144) / (1 + (P.d * P.d + dx * dx + dy * dy) / 144), 3)); } } if (v > .004) { const h = cl(v / .25, 0, 1); x.fillStyle = `rgb(${Math.round(20 + 235 * h)},${Math.round(60 + 150 * Math.sqrt(h))},${Math.round(70 - 20 * h)})`; x.fillRect(C.x + i * cw + .5, C.y + r * rh, cw - 1, rh - 1); } } }
      S.p.forEach(p => { if (p.tc === undefined) return; const cy = C.y + (S.t - p.tc) * sp, cx = C.x + p.z * zc, r = p.r * zc * .66; if (cy > C.y + C.h + r) return; if (TAB !== 'ind' && p.im) { x.save(); x.translate(cx, cy); x.rotate(p.z * 40); x.drawImage(p.im, -r, -r, 2 * r, 2 * r); x.restore(); } if (p.m.ej) { x.strokeStyle = '#ff5a2a'; x.lineWidth = 2; x.strokeRect(cx - r - 2, cy - r - 2, 2 * r + 4, 2 * r + 4); if (p.m.tag) { x.font = '700 11px Segoe UI, system-ui, sans-serif'; x.textAlign = 'center'; const w = x.measureText(p.m.tag).width + 8; x.fillStyle = '#ff5a2a'; x.fillRect(cx - w / 2, cy - r - 17, w, 15); x.fillStyle = '#1a0a04'; x.fillText(p.m.tag, cx, cy - r - 9); } } });
      x.restore();
      // rampe de vannes
      const vw = C.w / NV, vy = C.y + C.h + 4; for (let i = 0; i < NV; i++) { const on = S.jets.some(j => S.t >= j.t0 && S.t <= j.t1 && i >= j.a && i <= j.b); x.fillStyle = on ? '#4dff8e' : '#33414e'; x.fillRect(C.x + i * vw + .75, vy, vw - 1.5, 9); }
      lab(x, L('Vannes (vert = ouverte)', 'Valves (green = open)'), C.x, vy + 20, 'left', '#a9bccd');
      // signal en direct
      x.fillStyle = '#0a121a'; x.fillRect(G.x, G.y, G.w, G.h); x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 1; x.strokeRect(G.x + .5, G.y + .5, G.w - 1, G.h - 1); const gy = v => G.y + G.h - 5 - cl(v, 0, 1) * (G.h - 12);
      const curve = (n, f, c, ds) => { x.strokeStyle = c; x.lineWidth = 2; x.setLineDash(ds || []); x.beginPath(); for (let i = 0; i <= n; i++) x[i ? 'lineTo' : 'moveTo'](G.x + i / n * G.w, gy(f(i / n))); x.stroke(); x.setLineDash([]); };
      if (TAB === 'nir') { if (S.sp) { const m = S.sp.m; curve(80, u => m.spec[Math.round(u * 80)], '#8fc4ff'); curve(80, u => Rn(m.id, 900 + 800 * u), '#ff9a63', [5, 4]); lab(x, NAMEK(m.id), G.x + 8, G.y + 14, 'left', '#fff'); } }
      else {
        const near = S.p.filter(p => p.st === 2 && Math.abs(p.y - g.ys) < p.r); let th;
        if (TAB === 'ind') { th = SEUIL / .25; const cw = G.w / 16; for (let i = 0; i < 16; i++) { let v = 0; for (const p of S.p) if (p.st === 2 && p.k !== 'VER') { const dx = p.z * 1000 - (i + .5) * 12.5, dy = (p.y - g.ys) * 1000; v = Math.max(v, sInd(p.k, P.f, p.D, P.d, Math.hypot(dx, dy))); } x.fillStyle = v >= SEUIL ? '#ffd93b' : '#2fa08f'; const y1 = gy(v / .25); x.fillRect(G.x + i * cw + 2, y1, cw - 4, G.y + G.h - 4 - y1); } }
        else { const b0 = TAB === 'uv' ? .91 : .92 * d; th = (TAB === 'ej' ? 30 : TAB === 'uv' ? P.thu : P.thr) / 100; curve(160, u => { const zz = u * LARG; let v = b0; for (const p of near) { const r = p.r * .66, dy = p.y - g.ys, h = r * r - dy * dy; if (h > 0 && Math.abs(zz - p.z) < Math.sqrt(h)) v = Math.min(v, p.m ? p.m.s : ((TAB === 'uv') ? Tu(p.k, P.led, P.e) : rgbT(p.k, 4, TAB === 'ej' ? 0 : P.dirt).reduce((a, q) => a + q, 0) / 3)); } return v; }, '#8fd0ff'); }
        const ty = gy(th); x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(G.x, ty); x.lineTo(G.x + G.w, ty); x.stroke(); x.setLineDash([]); lab(x, L('seuil', 'threshold'), G.x + G.w - 6, ty - 9, 'right', '#fff');
      }
    }
    const loop = now => {
      if (SIM !== S || !document.body.contains(cv)) return; requestAnimationFrame(loop);
      if (now - S.last < 15) return; const el = Math.min(.05, (now - S.last) / 1000); S.last = now;
      const r = cv.getBoundingClientRect(); if (document.hidden || r.bottom < 0 || r.top > innerHeight) return; if (cv.clientWidth !== W || cv.clientHeight !== Hh || (W < 520 && (S.vue === 'c') !== (VUE === 'c'))) size(); if (!W) return;
      if (!S.warm && ATL.ok) { S.warm = 1; if (S.run) for (let i = 0; i < 600; i++) step(.0008); }   // flux déjà en place à l'ouverture
      if (S.run) { let t = el / P.slow; const h = .0006; while (t > 0) { step(Math.min(h, t)); t -= h; } } paint();
    };
    size(); S.step = step; S.paint = paint; requestAnimationFrame(loop);
  }
  const spr = (k, i) => `background-image:url(img/illus/morceaux.webp);background-size:400% ${SPR.length * 100}%;background-position:${(i || 0) / 3 * 100}% ${SPR.indexOf(k) / (SPR.length - 1) * 100}%`;
  window.tkRun = b => { if (!SIM) return; SIM.run = !SIM.run; b.textContent = SIM.run ? L('Pause', 'Pause') : L('Lancer', 'Play'); };
  // vue affichée (machine, capteur, courbes, équations), panneau du téléphone, plein écran
  window.tkVue = v => { VUE = v; const l = $id('tkLab'); if (!l) return; l.dataset.v = v; l.querySelectorAll('.tk-vw button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v)); fitLab(); };
  window.tkPan = v => { PAN = v; const l = $id('tkLab'); if (!l) return; l.dataset.p = v; fitLab(); l.querySelectorAll('.tk-pn button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v)); };
  // Le panneau de réglages se resserre tout seul (data-f = 1 à 3) pour tenir sans barre de défilement ; s'il manque encore de la place, le poste s'agrandit.
  const fitLab = () => { const l = $id('tkLab'), p = l && l.querySelector('.tk-ls'); if (!p) return; delete p.dataset.f; l.style.minHeight = ''; if (!p.clientHeight) return;
    const over = () => p.scrollHeight - p.clientHeight; for (let k = 1; k < 4 && over() > 0; k++) p.dataset.f = k;
    // Courbes et équations : un peu réduites (80 % au minimum) si l'écran est bas, puis le poste s'agrandit.
    l.querySelectorAll('.tk-pv').forEach(e => { e.style.zoom = ''; }); if (innerWidth <= 760) return;
    const pv = VUE === 'g' ? l.querySelector('.tk-pg') : VUE === 'e' ? l.querySelector('.tk-pe') : null, ov = () => pv.scrollHeight - pv.clientHeight; let plus = Math.max(0, over());
    if (pv) { for (let z = 96; z >= 80 && ov() > 1; z -= 4) pv.style.zoom = z / 100; if (ov() > 1) plus = Math.max(plus, ov()); }
    if (plus && !l.classList.contains('tk-full')) l.style.minHeight = l.offsetHeight + plus + 'px'; };
  window.tkFull = on => { const l = $id('tkLab'); if (!l) return; on = on === undefined ? !l.classList.contains('tk-full') : on; l.classList.toggle('tk-full', on); document.documentElement.classList.toggle('tk-lock', on); $id('tkFu').textContent = on ? innerWidth <= 760 ? L('Fermer', 'Close') : L('Quitter le plein écran', 'Exit full screen') : L('Plein écran', 'Full screen'); fitLab(); if (!on) goLab(); };
  const goLab = twice => { const l = $id('tkLab'); if (!l) return; const b = document.querySelector('.tk-tabs'), hd = document.querySelector('header').offsetHeight; window.scrollTo(0, Math.max(0, scrollY + l.getBoundingClientRect().top - hd - b.offsetHeight - 10)); const y = scrollY; if (twice !== 1) setTimeout(() => { if (Math.abs(scrollY - y) < 60 && $id('tkLab') === l && !l.classList.contains('tk-full')) goLab(1); }, 260); };
  window.tkGo = () => innerWidth <= 760 ? tkFull(true) : goLab();   // téléphone : directement en plein écran
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.documentElement.classList.contains('tk-lock') && !document.getElementById('mxForm')) tkFull(false); });
  window.tkSimu = () => SIM;   // pour les essais
  window.tkAdd = k => { if (SIM && SIM.add) { SIM.add(k); if (!SIM.run) { SIM.run = true; const b = $id('tkRn'); if (b) b.textContent = 'Pause'; } } };

  /* ---------- ÉQUATIONS (MathML : dessinées par le navigateur comme dans un livre) ---------- */
  const mi = (t, up) => `<mi${up ? ' mathvariant="normal"' : ''}>${t}</mi>`, mn = t => `<mn>${t}</mn>`, mo = t => `<mo>${t}</mo>`, mr = (...a) => `<mrow>${a.join('')}</mrow>`, fr = (a, b) => `<mfrac>${mr(a)}${mr(b)}</mfrac>`, sq = (...a) => `<msqrt>${a.join('')}</msqrt>`, up = (a, b) => `<msup>${mr(a)}${mr(b)}</msup>`, dn = (a, b) => `<msub>${mr(a)}${mr(b)}</msub>`, mt = t => `<mtext>${t}</mtext>`, pa = (...a) => mr(mo('('), ...a, mo(')')), eqn = '=', M = (...a) => `<math display="block">${a.join('')}</math>`, U = t => mt('\u00a0' + t), EQ = mo('='), X_ = mo('×'), DOT = mo('·');
  const sum = (a, b) => `<munder>${mo('∑')}${mi('λ')}</munder>`;
  // chaque équation : [titre, formule, avec les réglages du moment, symboles]
  function EQS() {
    const n = nf;
    if (TAB === 'vis') { const a = AB('ve', 540), T = Tv('ve', 540, P.e), c = rgbT('ve', P.e, P.dirt), m = (c[0] + c[1] + c[2]) / 3; return [
      [L('Lumière qui traverse le verre (Beer-Lambert)', 'Light passing through glass (Beer-Lambert)'), M(mi('T'), pa(mi('λ')), EQ, fr(mi('I'), dn(mi('I'), mn(0))), EQ, up(pa(mn(1), mo('−'), mi('R')), mn(2)), DOT, up(mi('e', 1), mr(mo('−'), mi('α'), pa(mi('λ')), DOT, mi('d')))), M(dn(mi('T'), mt(L('vert, 540 nm', 'green, 540 nm'))), EQ, mn(n(.92, 2)), X_, up(mi('e', 1), mr(mo('−'), mn(n(a, 3)), X_, mn(n(P.e)))), EQ, mn(n(T * 100, 0)), U('%')), [['T', L('part de lumière transmise', 'share of light transmitted')], ['I₀, I', L('lumière avant et après la pièce', 'light before and after the piece')], ['R', L('réflexion sur une face, environ 4 %', 'reflection on one face, about 4%')], ['α', L('absorption du verre, par mm', 'absorption of the glass, per mm')], ['d', L('épaisseur, en mm', 'thickness, in mm')]]],
      [L('Décision : éjecter si la pièce est trop sombre', 'Decision: reject if the piece is too dark'), M(fr(mr(dn(mi('T'), mi('R')), mo('+'), dn(mi('T'), mi(L('V', 'G'))), mo('+'), dn(mi('T'), mi('B'))), mn(3)), X_, pa(mn(1), mo('−'), mi('s')), mo('<'), mi('S')), M(mt(L('verre vert\u00a0:\u00a0', 'green glass:\u00a0')), mn(n(m * 100, 0)), U('%'), mo(m * 100 < P.thr ? '<' : '≥'), mn(P.thr), U('%'), mo('⇒'), mt(m * 100 < P.thr ? L('éjecté', 'rejected') : L('accepté', 'accepted'))), [['s', L('encrassement de la vitre', 'dirt on the window')], ['S', L('seuil « opaque »', '“opaque” threshold')]]]]; }
    if (TAB === 'uv') { const T = Tu('vc', P.led, P.e), lc = EDGE.vc[0] + 6 * Math.log(P.e / 4); return [
      [L('Bord d’absorption', 'Absorption edge'), M(mi('T'), pa(mi('λ')), EQ, fr(mn(n(.91, 2)), mr(mn(1), mo('+'), up(mi('e', 1), mr(mo('−'), fr(mr(mi('λ'), mo('−'), dn(mi('λ'), mi('c'))), mi('w'))))))), M(dn(mi('T'), mt(L('vitrocéramique', 'glass-ceramic'))), EQ, fr(mn(n(.91, 2)), mr(mn(1), mo('+'), up(mi('e', 1), mr(mo('−'), fr(mr(mn(P.led), mo('−'), mn(n(lc, 0))), mn(EDGE.vc[1])))))), EQ, mn(n(T * 100, 0)), U('%')), [['λ', L('longueur d’onde de la LED, en nm', 'LED wavelength, in nm')], ['λc', L('coupure propre à chaque verre', 'cut-off specific to each glass')], ['w', L('raideur du bord, en nm', 'steepness of the edge, in nm')]]],
      [L('Énergie d’un photon UV', 'Energy of a UV photon'), M(mi('E'), EQ, fr(mr(mi('h'), DOT, mi('c')), mi('λ')), mo('≈'), fr(mn(n(1240, 0)), mi('λ')), U('eV')), M(mi('E'), EQ, fr(mn(n(1240, 0)), mn(P.led)), EQ, mn(n(1240 / P.led, 2)), U('eV')), [['h', L('constante de Planck', 'Planck constant')], ['c', L('vitesse de la lumière', 'speed of light')], [L('Fluorescence', 'Fluorescence'), L('la lumière réémise a moins d’énergie : elle devient visible', 'the re-emitted light has less energy: it becomes visible')]]]]; }
    if (TAB === 'nir') { const r = MES ? nirId(MES) : null; return [
      [L('Vibration d’une liaison chimique', 'Vibration of a chemical bond'), M(mi('ν'), EQ, fr(mn(1), mr(mn(2), mi('π'))), sq(fr(mi('k'), mi('μ'))), mo('&#8195;'), mi('μ'), EQ, fr(mr(dn(mi('m'), mn(1)), DOT, dn(mi('m'), mn(2))), mr(dn(mi('m'), mn(1)), mo('+'), dn(mi('m'), mn(2))))), M(mt('C–H\u00a0:\u00a0'), mi('μ'), EQ, fr(mr(mn(12), X_, mn(1)), mr(mn(12), mo('+'), mn(1))), EQ, mn(n(12 / 13, 2)), U('u')), [['ν', L('fréquence de vibration', 'vibration frequency')], ['k', L('raideur de la liaison', 'stiffness of the bond')], ['m₁, m₂', L('masses des deux atomes', 'masses of the two atoms')]]],
      [L('Ressemblance avec la bibliothèque', 'Match with the library'), M(mi('r'), EQ, fr(mr(sum(), pa(mi('x'), mo('−'), `<mover>${mi('x')}${mo('¯')}</mover>`), pa(mi('y'), mo('−'), `<mover>${mi('y')}${mo('¯')}</mover>`)), mr(sq(sum(), up(pa(mi('x'), mo('−'), `<mover>${mi('x')}${mo('¯')}</mover>`), mn(2))), sq(sum(), up(pa(mi('y'), mo('−'), `<mover>${mi('y')}${mo('¯')}</mover>`), mn(2)))))), r ? M(mt(NM()[P.mat] + '\u00a0: '), dn(mi('r'), mt(NM()[r.c[0][0]])), EQ, mn(n(r.c[0][1], 2))) : '', [['x', L('spectre mesuré', 'measured spectrum')], ['y', L('spectre de référence', 'reference spectrum')], ['r', L('1 = identique, 0 = aucun rapport', '1 = identical, 0 = unrelated')]]]]; }
    if (TAB === 'ind') { const m = MET[P.met], d = skin(P.met, P.f), s = sInd(P.met, P.f, P.D, P.d, 0), e10 = v => { const k = Math.floor(Math.log10(v)); return mr(mn(n(v / Math.pow(10, k), 1)), X_, up(mn(10), mn(String(k).replace('-', '−')))); }; return [
      [L('Épaisseur de peau', 'Skin depth'), M(mi('δ'), EQ, sq(fr(mi('ρ'), mr(mi('π'), DOT, mi('f'), DOT, dn(mi('μ'), mn(0)), DOT, dn(mi('μ'), mi('r')))))), M(mi('δ'), EQ, sq(fr(e10(m[0]), mr(mi('π'), X_, e10(P.f * 1000), X_, mn(4), mi('π'), DOT, up(mn(10), mn('−7')), X_, mn(m[1])))), EQ, mn(n(d, 2)), U('mm')), [['ρ', L('résistivité du métal, en Ω·m', 'resistivity of the metal, in Ω·m')], ['f', L('fréquence, en Hz', 'frequency, in Hz')], ['μ₀, μᵣ', L('perméabilité du vide, du métal', 'permeability of vacuum, of the metal')]]],
      [L('Signal de la bobine (modèle simplifié)', 'Coil signal (simplified model)'), M(mi('S'), mo('∝'), fr(up(mi('D'), mn(3)), up(pa(mn(1), mo('+'), up(pa(fr(mi('d'), mi('a'))), mn(2))), mn(3)))), M(mi('S'), pa(mi('D'), EQ, mn(P.D), mo(','), mi('d'), EQ, mn(P.d)), EQ, mn(n(s, 3)), mo(s >= SEUIL ? '≥' : '<'), mn(n(SEUIL, 2)), mo('⇒'), mt(s >= SEUIL ? L('détecté', 'detected') : L('non détecté', 'missed'))), [['D', L('diamètre de la pièce', 'piece diameter')], ['d', L('distance à la bobine', 'distance to the coil')], ['a', L('rayon de la bobine, 12 mm ici', 'coil radius, 12 mm here')]]]]; }
    const q = vol(), Lm = P.L / 1000; return [
      [L('Temps de vol entre le capteur et les buses', 'Flight time between sensor and nozzles'), M(mi('t'), EQ, fr(mr(sq(up(mi('v'), mn(2)), mo('+'), mn(2), mi('g'), mi('L')), mo('−'), mi('v')), mi('g'))), M(mi('t'), EQ, fr(mr(sq(up(mn(n(P.v)), mn(2)), mo('+'), mn(2), X_, mn(n(9.81, 2)), X_, mn(n(Lm, 2))), mo('−'), mn(n(P.v))), mn(n(9.81, 2))), EQ, mn(n(q.t, 1)), U('ms')), [['v', L('vitesse devant le capteur, en m/s', 'speed at the sensor, in m/s')], ['L', L('distance capteur-buses, en m', 'sensor-to-nozzle distance, in m')], ['g', L('pesanteur, 9,81 m/s²', 'gravity, 9.81 m/s²')]]],
      [L('Chemin parcouru pendant l’ouverture', 'Distance travelled while the valve is open'), M(mi('Δ', 1), mi('y'), EQ, sq(up(mi('v'), mn(2)), mo('+'), mn(2), mi('g'), mi('L')), DOT, mi('Δ', 1), mi('t')), M(mi('Δ', 1), mi('y'), EQ, mn(n(q.v2, 2)), X_, mn(n(P.op)), EQ, mn(n(q.v2 * P.op, 1)), U('mm')), [['Δt', L('durée d’ouverture, en ms', 'opening time, in ms')], ['Δy', L('longueur soufflée par le jet', 'length swept by the jet')]]]];
  }
  // petite écriture de formule -> équation : / fraction, ^ puissance, _ indice, sqrt( ) racine, * multiplié, noms grecs (lambda, delta, pi…)
  const GREC = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', nu: 'ν', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', omega: 'ω' };
  function formule(src) {
    const tk = String(src).match(/\d+(?:[.,]\d+)?|"[^"]*"|[A-Za-zÀ-ÿΑ-ω]+|<=|>=|!=|\S/g) || []; let i = 0;
    const bare = a => a.in !== undefined ? a.in : a.h, node = h => ({ h });
    function atom() {
      const t = tk[i++]; if (t === undefined) return node('');
      if (t === '(') { const a = expr(')'); i++; return { h: mr(mo('('), a, mo(')')), in: mr(a) }; }
      if (t === 'sqrt' || t === 'racine') { if (tk[i] === '(') { i++; const a = expr(')'); i++; return node(sq(a)); } return node(sq(atom().h)); }
      if (t === '-' || t === '+') return node(mr(mo(t === '-' ? '−' : '+'), fac().h));
      if (/^\d/.test(t)) return node(mn(H(t))); if (t[0] === '"') return node(mt(H(t.slice(1, -1)))); if (/^[A-Za-zÀ-ÿΑ-ω]/.test(t)) return node(mi(H(GREC[t] || t))); return node(mo(H(t)));
    }
    function fac() { let a = atom(); while (tk[i] === '_' || tk[i] === '^') { const o = tk[i++], b = atom(); a = node(o === '_' ? dn(a.h, bare(b)) : up(a.h, bare(b))); } return a; }
    const OPS = ['+', '-', '=', '<', '>', '<=', '>=', '!=', ',', ';', ':', '≈', '≥', '≤', '∝', '⇒', '±'], SYM = { '-': '−', '<=': '≤', '>=': '≥', '!=': '≠' };
    function term(end) { let a = fac(), out = ''; while (i < tk.length && tk[i] !== end && tk[i] !== ')' && !OPS.includes(tk[i])) { if (tk[i] === '/') { i++; const b = fac(); a = node(fr(bare(a), bare(b))); } else if (tk[i] === '*' || tk[i] === '×') { i++; out += a.h + X_; a = fac(); } else { out += a.h; a = fac(); } } return out + a.h; }
    function expr(end) { let o = ''; while (i < tk.length && tk[i] !== end) { if (OPS.includes(tk[i]) && o) { o += mo(H(SYM[tk[i]] || tk[i])); i++; continue; } if (tk[i] === ')') { i++; continue; } o += term(end); } return o; }
    return M(expr());
  }
  function eqList() {
    const l = EQS(), o = tkT(TAB).eq || []; return l.map((q, i) => { const e = o[i] || {}; if (e.h === '1') return null; return [e.t || q[0], e.f ? formule(e.f) : q[1], e.f ? '' : q[2], e.s ? symb(e.s) : q[3]]; }).concat(o[2] && (o[2].t || o[2].f) ? [[o[2].t || '', o[2].f ? formule(o[2].f) : '', '', symb(o[2].s || '')]] : []).filter(Boolean);
  }
  const symb = s => lines(s).map(x => { const i = x.search(/[=:]/); return i < 0 ? ['', x] : [H(x.slice(0, i).trim()), x.slice(i + 1).trim()]; });
  const eqHTML = () => eqList().map(q => `<div class="tk-eq"><h4>${H(q[0])}</h4><div class="tk-f">${q[1]}</div>${q[2] ? `<div class="tk-n"><span>${L('Avec les réglages choisis', 'With the chosen settings')}</span>${q[2]}</div>` : ''}<dl>${q[3].map(s => `<div><dt>${s[0]}</dt><dd>${H(s[1])}</dd></div>`).join('')}</dl></div>`).join('');

  /* ---------- PAGE ---------- */
  function renderTechno(id, keep) {
    applyCfg(); const ed = typeof canEditTutos === 'function' && canEditTutos(), all = TX(), T_ = {}; Object.keys(all).forEach(k => { if (ed || !all[k].hide) T_[k] = all[k]; });
    const old = $id('tkLab'), was = state.view === 'techno' && old && old.getBoundingClientRect().top < 260, full = !!old && old.classList.contains('tk-full');
    TAB = T_[id] ? id : Object.keys(T_)[0] || 'vis'; const t = all[TAB], y = scrollY, g = GT(), B = BODY[TAB](), seg = (l, cur, f) => l.map(a => `<button type="button" role="tab" data-v="${a[0]}"${a[2] ? ` class="${a[2]}"` : ''} aria-selected="${a[0] === cur}" onclick="${f}('${a[0]}')">${H(a[1])}</button>`).join('');
    if (typeof m3Stop === 'function') try { m3Stop(); } catch (e) { }
    state.section = 'presentation'; state.view = 'techno'; state.id = TAB; $id('filters').classList.add('hidden'); buildNav();
    $id('app').innerHTML = `<div class="row noprint" style="margin:12px 0"><button onclick="go('presentation')">← ${L('Retour', 'Back')}</button></div>
     <div class="tk"><h2>${H(g.h)}</h2>
      <div class="tk-tabs" role="tablist">${Object.keys(T_).map(k => `<button type="button" role="tab" aria-selected="${k === TAB}" onclick="renderTechno('${k}')">${H(T_[k].c)}${T_[k].hide ? ' (' + L('caché', 'hidden') + ')' : ''}</button>`).join('')}</div>
      ${ed ? `<div class="tk-adm noprint"><b>${L('Modifier', 'Edit')}</b><button type="button" class="small" onclick="tkEdit('f')">${L('Textes et photo', 'Texts and picture')}</button><button type="button" class="small" onclick="tkEdit('e')">${L('Équations', 'Equations')}</button><button type="button" class="small" onclick="tkEdit('r')">${L('Réglages et matières', 'Settings and materials')}</button><button type="button" class="small" onclick="tkEdit('g')">${L('Titres de la page', 'Page titles')}</button></div>` : ''}
      <section class="tk-top"><div><h3>${H(t.t)}</h3>${t.p.map(p => `<p>${H(p)}</p>`).join('')}<button type="button" class="primary noprint" onclick="tkGo()">${L('Ouvrir la simulation', 'Open the simulation')}</button></div>
       <figure><img src="${H(t.src)}" alt="" onclick="zoomImg(this.src)"><figcaption>${H(t.cap)}</figcaption></figure></section>
      <section class="tk-lab" id="tkLab" data-v="${VUE}" data-p="${PAN}">
       <div class="tk-lh"><h3>${H(g.lab)}</h3><div class="tk-vw tk-seg" role="tablist">${seg([['m', 'Machine'], ['c', L('Capteur', 'Sensor'), 'tk-tel'], ['g', L('Courbes', 'Curves')], ['e', L('Équations', 'Equations')]], VUE, 'tkVue')}</div>
        <div class="tk-la noprint"><button type="button" class="small" id="tkRn" onclick="tkRun(this)">${matchMedia('(prefers-reduced-motion: reduce)').matches ? L('Lancer', 'Play') : 'Pause'}</button><button type="button" class="small" onclick="tkDef()" title="${L('Remettre les réglages de départ', 'Reset the settings')}">${L('Réinitialiser', 'Reset')}</button><button type="button" class="small" id="tkFu" onclick="tkFull()">${L('Plein écran', 'Full screen')}</button></div></div>
       <div class="tk-lv"><canvas id="tkSim" class="tk-sim" role="img" aria-label="${L('Simulation du tri', 'Sorting simulation')}"></canvas><div class="tk-pv tk-pg">${B.v}</div><div class="tk-pv tk-pe"><div class="tk-eqs" id="tkE"></div></div></div>
       <div class="tk-pn tk-seg" role="tablist">${seg([['s', L('Réglages', 'Settings')], ['d', L('Pièces', 'Pieces')], ['r', L('Résultats', 'Results')]], PAN, 'tkPan')}</div>
       <div class="tk-ls"><div class="tk-ss"><p class="tk-h">${L('Réglages', 'Settings')}</p><div class="tk-ctl${SLT[TAB].length > 3 ? ' n8' : ''}">${B.s}${sl('q', L('Débit', 'Feed rate'), 5, 150, 5, L('pièces/s', 'pieces/s'))}${sl('mix', L('Part d’indésirables', 'Share of contaminants'), 5, 60, 5, '%')}${sl('slow', L('Ralenti', 'Slow motion'), 4, 30, 1, L('fois', 'times'))}</div></div>
        <div class="tk-sd noprint"><p class="tk-h">${L('Faire tomber une pièce', 'Drop a piece')}</p><div class="tk-drop${KIND[TAB].length < 5 ? ' q4' : ''}">${KIND[TAB].map(k => `<button type="button" onclick="tkAdd('${k[0]}')"><i style="${spr(k[0], 0)}"></i><span>${H(NAMEK(k[0]))}</span></button>`).join('')}</div></div></div>
       <div class="tk-lr"><div class="tk-tiles" id="tkSt"></div><div class="tk-in" id="tkIn"><span>${L('Dernier tir : aucun pour le moment', 'Last shot: none yet')}</span></div></div>
      </section>
      <section><h3>${H(g.key)}</h3><ul>${t.m.map(m => `<li>${H(m)}</li>`).join('')}</ul></section>
      ${t.plus.length || t.pt ? `<section>${t.pt ? `<h3>${H(t.pt)}</h3>` : ''}${t.plus.map(p => `<p>${H(p)}</p>`).join('')}</section>` : ''}
      <p class="box">${H(g.box)}</p></div>`;
    fitLab(); draw(); simStart(); RO.disconnect(); RO.observe($id('tkA')); RO.observe($id('tkLab')); RO.observe($id('tkE')); if (full) tkFull(true); else document.documentElement.classList.remove('tk-lock');
    if (keep) window.scrollTo(0, y); else if (was) goLab(); else window.scrollTo(0, 0); if (typeof histPush === 'function') histPush();
  }

  /* ---------- MODIFIER LES FICHES (classes 3 et 4) ----------
     Rangé dans la configuration du site (home.tk) : sauvegardé et publié avec le reste.
     tk[onglet].fr / .en = textes, .x = photo et onglet caché ; _g titres, _n noms des matières, _d réglages de départ, _k nombres des modèles.
     Une case vide ou inchangée garde le texte d'origine. */
  function tkSave(f) { const c = mxCfg(); c.home.tk = c.home.tk || {}; f((k, p) => { const o = c.home.tk[k] = c.home.tk[k] || {}; return o[p] = o[p] || {}; }, c.home.tk); if (!mxCfgSave(c)) return false; toast(L('Fiche enregistrée', 'Sheet saved')); return true; }
  const put = (o, k, v, base) => { if (v === '' || v == null || String(v) === String(base)) delete o[k]; else o[k] = v; };
  const LGN = () => L('Vous modifiez la version française. Une case vide remet le texte d’origine.', 'You are editing the English version. An empty box restores the original text.');
  const SLN = { e: ['Épaisseur du verre (mm)', 'Glass thickness (mm)', 1, 15], dirt: ['Encrassement de la vitre (%)', 'Dirt on the window (%)', 0, 70], thr: ['Seuil « opaque » (%)', '“Opaque” threshold (%)', 5, 60], led: ['Longueur d’onde de la LED (nm)', 'LED wavelength (nm)', 320, 420], thu: ['Seuil de transmission UV (%)', 'UV transmission threshold (%)', 5, 80], noise: ['Bruit du capteur (%)', 'Sensor noise (%)', 0, 20], D: ['Diamètre de la pièce (mm)', 'Piece diameter (mm)', 3, 40], d: ['Distance à la bobine (mm)', 'Distance to the coil (mm)', 2, 40], f: ['Fréquence du champ (kHz)', 'Field frequency (kHz)', 10, 1000], v: ['Vitesse devant le capteur (m/s)', 'Speed at the sensor (m/s)', .5, 4], L: ['Distance capteur-buses (mm)', 'Sensor-to-nozzle distance (mm)', 50, 500], sz: ['Taille de la pièce (mm)', 'Piece size (mm)', 5, 40], op: ['Durée d’ouverture (ms)', 'Opening time (ms)', 1, 15], err: ['Erreur de réglage (ms)', 'Timing error (ms)', -15, 15], q: ['Débit (pièces/s)', 'Feed rate (pieces/s)', 5, 150], mix: ['Part d’indésirables (%)', 'Share of contaminants (%)', 5, 60], slow: ['Ralenti (fois)', 'Slow motion (times)', 4, 30] };
  const SLT = { vis: ['e', 'dirt', 'thr'], uv: ['led', 'e', 'thu'], nir: ['noise'], ind: ['D', 'd', 'f'], ej: ['v', 'L', 'sz', 'op', 'err'] };
  window.tkEdit = w => {
    if (!(typeof canEditTutos === 'function' && canEditTutos()) || !window.mxForm) return; const k = TAB, b = TX0()[k], cur = TX()[k], x = tkX(k), lg = LG(), redo = () => renderTechno(k, true), back = L('Remettre l’original', 'Restore the original'), num = v => parseFloat(String(v).replace(',', '.'));
    if (w === 'f') { const capb = CAP()[k] + ' ' + L('Image de synthèse.', 'Computer-generated image.'); return mxForm(L('Fiche ', 'Sheet ') + cur.c, [
      { k: 'c', label: L('Nom de l’onglet', 'Tab name'), val: cur.c, help: LGN() }, { k: 't', label: L('Titre', 'Title'), val: cur.t }, { k: 'p', label: L('Explication (une ligne = un paragraphe)', 'Explanation (one line = one paragraph)'), type: 'textarea', val: cur.p.join('\n') },
      { k: 'img', label: L('Photo (sinon : image d’origine)', 'Picture (otherwise: original image)'), type: 'image', val: x.img || '', max: 1100 }, { k: 'cap', label: L('Légende de la photo', 'Picture caption'), val: cur.cap }, { k: 'm', label: L('À retenir (une ligne = un point)', 'Key points (one line = one point)'), type: 'textarea', val: cur.m.join('\n') },
      { k: 'pt', label: L('Partie en plus : titre', 'Extra part: title'), val: cur.pt }, { k: 'plus', label: L('Partie en plus : texte', 'Extra part: text'), type: 'textarea', val: cur.plus.join('\n') },
      { k: 'hide', label: L('Montrer cet onglet aux utilisateurs', 'Show this tab to users'), type: 'select', opts: [['', L('Oui', 'Yes')], ['1', L('Non, le cacher', 'No, hide it')]], val: x.hide || '' }],
      v => { if (v.hide && Object.values(TX()).filter(q => !q.hide).length < 2 && !cur.hide) { toast(L('Il faut garder au moins un onglet visible', 'At least one tab must stay visible')); return false; }
        const ok = tkSave(o => { const t = o(k, lg), z = o(k, 'x'); put(t, 'c', v.c, b.c); put(t, 't', v.t, b.t); put(t, 'p', v.p, b.p.join('\n')); put(t, 'cap', v.cap, capb); put(t, 'm', v.m, b.m.join('\n')); put(t, 'pt', v.pt, ''); put(t, 'plus', v.plus, ''); put(z, 'img', v.img, ''); put(z, 'hide', v.hide, ''); }); if (ok) redo(); return ok; },
      () => { if (tkSave((o, a) => { const e = (a[k] && a[k][lg] || {}).eq; if (a[k]) { a[k][lg] = e ? { eq: e } : {}; delete a[k].x; } })) redo(); }, back); }
    if (w === 'e') { const q = EQS(), o = tkT(k).eq || [], F = []; [0, 1, 2].forEach(i => { const e = o[i] || {}, n = i < 2 ? L('Équation ', 'Equation ') + (i + 1) : L('Équation en plus', 'Extra equation');
        F.push({ k: 't' + i, label: n + L(' : titre', ': title'), val: e.t || (q[i] ? q[i][0] : ''), help: i ? '' : LGN() }, { k: 'f' + i, label: n + L(' : formule', ': formula'), val: e.f || '', ph: 'T = (I/I_0)^2', help: i === 0 ? L('Laisser vide = formule d’origine. Écriture : / fraction, ^ puissance, _ indice, * multiplié, sqrt( ) racine, lambda delta pi pour les lettres grecques.', 'Leave empty = original formula. Writing: / fraction, ^ power, _ subscript, * times, sqrt( ) root, lambda delta pi for Greek letters.') : '' },
          { k: 's' + i, label: n + L(' : symboles (un par ligne, « T : explication »)', ': symbols (one per line, “T: meaning”)'), type: 'textarea', val: e.s || (q[i] ? q[i][3].map(s => s[0] + ' : ' + s[1]).join('\n') : '') }); if (i < 2) F.push({ k: 'h' + i, label: n + L(' : affichage', ': display'), type: 'select', opts: [['', L('Montrer', 'Show')], ['1', L('Cacher', 'Hide')]], val: e.h || '' }); });
      return mxForm(L('Équations ', 'Equations ') + cur.c, F, v => { const ok = tkSave(o2 => { const t = o2(k, lg); t.eq = [0, 1, 2].map(i => { const e = {}; put(e, 't', v['t' + i], q[i] ? q[i][0] : ''); put(e, 'f', v['f' + i], ''); put(e, 's', v['s' + i], q[i] ? q[i][3].map(s => s[0] + ' : ' + s[1]).join('\n') : ''); put(e, 'h', v['h' + i], ''); return e; }); if (!t.eq.some(e => Object.keys(e).length)) delete t.eq; }); if (ok) { VUE = 'e'; redo(); } return ok; },
        o.length ? () => { if (tkSave(o2 => { delete o2(k, lg).eq; })) redo(); } : null, back); }
    if (w === 'r') { const n = NM(), n0 = NM0(), ks = KIND[k].map(a => a[0]), sls = SLT[k].concat('q', 'mix', 'slow');
      return mxForm(L('Réglages et matières ', 'Settings and materials ') + cur.c, sls.map((s, i) => ({ k: 'd_' + s, label: L('Départ : ', 'Start: ') + L(SLN[s][0], SLN[s][1]), val: DEF[s], help: i ? '' : L('Position des curseurs à l’ouverture de la page.', 'Slider positions when the page opens.') })).concat(NUM[k].map(a => ({ k: 'k_' + a[0], label: L(a[1], a[2]), val: KV[a[0]] })), ks.map(m => ({ k: 'n_' + m, label: L('Nom de la matière : ', 'Material name: ') + n0[m], val: n[m] }))),
        v => { let bad = ''; sls.forEach(s => { const a = num(v['d_' + s]); if (v['d_' + s] !== '' && !(a >= SLN[s][2] && a <= SLN[s][3])) bad = bad || L(SLN[s][0], SLN[s][1]) + ' : ' + SLN[s][2] + ' – ' + SLN[s][3]; }); NUM[k].forEach(a => { if (v['k_' + a[0]] !== '' && !(num(v['k_' + a[0]]) > 0)) bad = bad || L(a[1], a[2]) + ' > 0'; }); if (bad) { toast(bad); return false; }
          const ok = tkSave(o => { const d = o('_d', 'x'), z = o('_k', 'x'), t = o('_n', lg); sls.forEach(s => put(d, s, v['d_' + s] === '' ? '' : num(v['d_' + s]), DEF0[s])); NUM[k].forEach(a => put(z, a[0], v['k_' + a[0]] === '' ? '' : num(v['k_' + a[0]]), a[3])); ks.forEach(m => put(t, m, v['n_' + m], n0[m])); }); if (ok) { applyCfg(); sls.forEach(s => { P[s] = DEF[s]; }); redo(); } return ok; },
        () => { if (tkSave(o => { const d = o('_d', 'x'), z = o('_k', 'x'), t = o('_n', lg); sls.forEach(s => delete d[s]); NUM[k].forEach(a => delete z[a[0]]); ks.forEach(m => delete t[m]); })) { applyCfg(); sls.forEach(s => { P[s] = DEF[s]; }); redo(); } }, back); }
    const g = GT(), s0 = tkT('_g'), gx = tkX('_g'); mxForm(L('Titres de la page', 'Page titles'), [{ k: 'h', label: L('Titre de la page', 'Page title'), val: g.h, help: LGN() }, { k: 'lab', label: L('Titre de la simulation', 'Simulation title'), val: g.lab }, { k: 'key', label: L('Titre de la partie « À retenir »', 'Title of the “Key points” part'), val: g.key }, { k: 'box', label: L('Avertissement en bas de page', 'Notice at the bottom'), type: 'textarea', val: g.box }, { k: 'ct', label: L('Carte dans Présentation : titre', 'Card in Presentation: title'), val: g.ct }, { k: 'cs', label: L('Carte dans Présentation : sous-titre', 'Card in Presentation: subtitle'), val: g.cs }, { k: 'img', label: L('Carte dans Présentation : photo', 'Card in Presentation: picture'), type: 'image', val: gx.img || '', max: 900 }],
      v => { const ok = tkSave(o => { const t = o('_g', lg); Object.keys(t).forEach(i => delete t[i]); const b0 = GT0(); ['h', 'lab', 'key', 'box', 'ct', 'cs'].forEach(i => put(t, i, v[i], b0[i])); put(o('_g', 'x'), 'img', v.img, ''); }); if (ok) redo(); return ok; }, Object.keys(s0).length || gx.img ? () => { if (tkSave((o, a) => { if (a._g) { delete a._g[lg]; delete a._g.x; } })) redo(); } : null, back);
  };
  // cartes des 4 technologies sur l'accueil (anim.js) : titre, sous-titre, mots-clés
  window.tkCardTx = (id, o) => { const c = tkT('_c')[id] || {}; return { t: c.t || o.t, s: c.s || o.s, d: c.d ? c.d.split(',').map(z => z.trim()).filter(Boolean) : o.d }; };
  window.tkEditCard = (id, o) => { if (!window.mxForm || !(typeof canEditTutos === 'function' && canEditTutos())) return; const c = window.tkCardTx(id, o), lg = LG(), redo = () => { const g = document.querySelector('.sl-tgrid'); if (g && window.slTechCards) g.innerHTML = slTechCards(); };
    mxForm(L('Carte ', 'Card ') + c.t, [{ k: 't', label: L('Titre', 'Title'), val: c.t, help: LGN() }, { k: 's', label: L('Phrase', 'Sentence'), type: 'textarea', val: c.s }, { k: 'd', label: L('Mots-clés (séparés par des virgules)', 'Keywords (comma-separated)'), val: c.d.join(', ') }],
      v => { const ok = tkSave(f => { const t = f('_c', lg), e = t[id] = {}; put(e, 't', v.t, o.t); put(e, 's', v.s, o.s); put(e, 'd', v.d, o.d.join(', ')); if (!Object.keys(e).length) delete t[id]; }); if (ok) redo(); return ok; }, tkT('_c')[id] ? () => { if (tkSave(f => { delete f('_c', lg)[id]; })) redo(); } : null, L('Remettre l’original', 'Restore the original')); };
  window.renderTechno = renderTechno;
  window.technoCard = () => `<div class="card tcard" onclick="renderTechno('vis')"><div class="cover c-presentation fill"><img src="${H(tkX('_g').img || illU('tec_ej'))}" alt="" loading="lazy"></div><h3>${H(GT().ct)}</h3><div class="meta"><span>${H(GT().cs)}</span><span>${L('Interactif', 'Interactive')}</span></div></div>`;
  // redessine quand la largeur disponible change (rotation du téléphone, menu ouvert, polices chargées)
  let rz; let lh = 0; const RO = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { const b = $id('tkA'), l = $id('tkLab'); if (state.view === 'techno') fitLab(); if (state.view === 'techno' && b && CH.tkA && (Math.abs(Math.max(280, b.clientWidth) - CH.tkA.g.W) > 2 || Math.abs(l.clientHeight - lh) > 4)) { lh = l.clientHeight; draw(); } }, 120); });
})();
