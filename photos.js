/* =====================================================================================================
   photos.js — IMAGES D'ILLUSTRATION PAR DÉFAUT
   À quoi ça sert : quand un emplacement n'a pas encore de photo (tuile, machine, tuto, étape, fiche, jeu, mot-clé…),
   on montre une image du dossier img/illus/ au lieu d'un cadre vide. Dès qu'une vraie photo est ajoutée dans l'appli,
   c'est elle qui s'affiche : ces images ne remplacent jamais une photo.
   Ce sont des images de synthèse (Blender, à partir des modèles 3D des trieurs), pas des photos du site.
   Pour en changer une : remplacer le fichier img/illus/<nom>.jpg (même nom, 720 x 450).
   Pour ajouter une règle : ILL_REGLES, « mots cherchés dans le texte » -> « nom de l'image ». La première règle qui correspond gagne.
   Ce fichier est chargé AVANT app.js : il ne doit rien appeler d'app.js au chargement.
   ===================================================================================================== */
const ILL_DIR = 'img/illus/';
const illU = n => n ? ILL_DIR + n + '.jpg' : '';
const illN = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const ILL_TUILES = { depan: 'outils', machines: 'trio', flowsheet: 'flowsheet', tutos: 'carnet', constructeur: 'docs', consommables: 'pieces', presentation: 'redwave_tri', glossaire: 'calcin' };
const ILL_JEUX = { sort: 'bouteilles', quiz: 'quiz', vf: 'vraifaux', link: 'chaine', order: 'ordre' };
const ILL_TECH = { vis: 'tec_vis', uv: 'tec_uv', nir: 'tec_nir', ind: 'tec_ind' };

/* Étapes : du plus précis au plus général. Une étape sans correspondance reste sans image. */
const ILL_REGLES = [
  [/deconsign/, 'ecran'],
  [/absence de tension|\bvat\b/, 'vat'],
  [/sectionneur|cadenas personnel/, 'cadenas'],
  [/encrassee|purger l.air|isoler et purger|quart de tour, purger/, 'vanne'],
  [/unite de maintenance d.air|regulateurs? de pression avec/, 'frl_air'],
  [/pression d.arrivee \(avant/, 'mano7'],
  [/pression de service|4,5 a 5 bar/, 'mano5'],
  [/fuites?,|sifflement|detection sur les raccords/, 'fuite'],
  [/essuie-glace|camera et miroir/, 'essuie'],
  [/controler le filtre|filtres? \/ purgeurs|cartouche/, 'filtre'],
  [/noter |gmao|cahier de maintenance|lire le tutoriel/, 'carnet'],
  [/test d.ejection|test des vannes/, 'buse_test'],
  [/remplacer les buses|buses defaillantes/, 'buse_neuve'],
  [/pression d.air|manometre/, 'mano'],
  [/aspirateur/, 'aspirateur'],
  [/chiffon|nettoyer delicatement/, 'optique'],
  [/absence de traces|zone optique est propre|rayures/, 'vitre'],
  [/vider le tapis|vider la goulotte/, 'goulotte'],
  [/verre connu|qualite de tri/, 'testverre'],
  [/calibration|valeurs obtenues/, 'calibration'],
  [/4 zones/, 'redwave_tri'],
  [/dangers/, 'dangers'],
  [/savoir arreter/, 'arret'],
  [/regles d.or|consigner la machine|consign/, 'cadenas'],
  [/principe|nappe fine|calcin/, 'calcin'],
  [/ecran|alarme|arret normale|poste de conduite|menu/, 'ecran']
];
const illEtape = s => { if (!s || s.img || s.video || String(s.vurl || '').trim()) return ''; const t = illN(s.text), r = ILL_REGLES.find(x => x[0].test(t)); return r ? illU(r[1]) : ''; };
/* sous l'image d'une étape : on dit clairement que ce n'est pas une photo de la machine */
const illLeg = () => `<div class="illleg">${typeof lang !== 'undefined' && lang === 'en' ? 'Illustration – not a photo of your machine' : 'Image d’illustration, pas une photo de votre machine'}</div>`;

/* Marque citée dans un texte -> image du trieur */
const illMarque = (t, ouvert) => { t = illN(t); const n = /redwave|\brw ?\d/.test(t) ? 'redwave' : /binder|clarity/.test(t) ? 'binder' : /mogensen/.test(t) ? 'mogensen' : ''; return n ? illU(n + (ouvert ? '_tri' : '')) : ''; };

function illTuto(t) {
  const x = illN(t.title), c = illN(t.category);
  const n = /obligatoire|bases du trieur|epi\b/.test(x) ? 'epi' : /consign|loto/.test(x) ? 'cadenas' : /pneumat|air comprime/.test(x) && !/buse/.test(x) ? 'frl_air' : /buse|ejection|vanne/.test(x) ? 'buses'
    : /calibr|reglage/.test(x) ? 'calibration' : /nettoy|vitre|optique/.test(x) ? 'optique' : /filtre/.test(x) ? 'filtre' : /overband|aimant/.test(x) ? 'overband' : /arret d.urgence/.test(x) ? 'arret' : '';
  if (n) return illU(n);
  return illMarque(t.title + ' ' + t.machine, true) || illU(/secur/.test(c) ? 'epi' : /nettoy/.test(c) ? 'optique' : /calibr|reglage/.test(c) ? 'calibration' : /control/.test(c) ? 'mano' : 'outils');
}
function illFiche(f) {
  const x = illN(f.title);
  return illU(/principe/.test(x) ? 'tec_vis' : /buse/.test(x) ? 'buse_neuve' : /filtre/.test(x) ? 'filtre' : /calcin|verre/.test(x) ? 'calcin' : '') || (f.type === 'presentation' ? illMarque(f.title + ' ' + f.machine, true) : '') || illU({ constructeur: 'docs', consommables: 'pieces', presentation: 'trio' }[f.type] || '');
}
function illMot(g) {
  const x = illN(g.word);
  return illU(/calcin/.test(x) ? 'calcin' : /trieur/.test(x) ? 'redwave' : /refus|infusible|indesirable/.test(x) ? 'refus' : /overband|aimant|magnet/.test(x) ? 'overband' : /granulo|crible|calibre/.test(x) ? 'granulo' : /buse|ejection|vanne/.test(x) ? 'buses'
    : /camera|optique/.test(x) ? 'vitre' : /consign|loto/.test(x) ? 'cadenas' : /filtre/.test(x) ? 'filtre' : /pression|manometre|regulateur/.test(x) ? 'mano' : /calibration/.test(x) ? 'calibration' : /goulotte/.test(x) ? 'goulotte' : /\bepi\b/.test(x) ? 'epi' : /\bvis\b/.test(x) ? 'tec_vis' : /\buv\b/.test(x) ? 'tec_uv' : /\bnir\b|infrarouge/.test(x) ? 'tec_nir' : /induct/.test(x) ? 'tec_ind' : '');
}
/* Équipement du flowsheet : seulement quand le type est sûr */
function illEquip(i) {
  const x = illN([i.name, i.kind].join(' '));
  return illMarque([x, i.model].join(' ')) || illU(/overband|aimant|magnet/.test(x) ? 'overband' : /trieur|optique/.test(x) ? 'redwave' : /crible|tamis/.test(x) ? 'granulo' : '');
}
