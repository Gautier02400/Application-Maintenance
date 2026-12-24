/* ============================================================================
   app.js : PROGRAMME de l'appli Tutos Maintenance (Sibelco). Chargé à la fin de index.html (<script src="app.js">).
   Toutes les fonctions sont globales : les onclick="..." du HTML généré les appellent directement.
   Le guide « OÙ MODIFIER QUOI ? » est en haut de index.html : les mots à chercher (Ctrl+F) se trouvent dans CE fichier.
   Après une modification : lancez maj-version.ps1 pour que les appareils récupèrent la nouvelle version.
   ============================================================================ */
/*
 Clés de stockage localStorage. Le "v1" permet de changer de version plus tard sans mélanger les anciennes données.
   KEY      = liste des tutoriels        LANG_KEY = langue choisie (fr / en)
*/
/* EXPLICATION SUPPLÉMENTAIRE : COMMENT FONCTIONNE LE SCRIPT (vue d'ensemble)
 Principe : l'appli ne recharge JAMAIS la page. Une "route" = une fonction render...() qui REMPLACE le contenu de #app :
    renderHome (accueil) | renderList (tutos) | openTuto (lecture) | renderEditor (édition) | renderSettings | renderGame...
 Navigation : go('section') -> renderSection() -> la bonne fonction render. Le menu latéral est reconstruit par buildNav().
 Données    : des tableaux/objets globaux (tutos, users, fiches, settings) relus au démarrage et réécrits par save()/saveUsers()...
 Cycle      : action de l'utilisateur (onclick="...") -> modification des données -> save() -> re-render de la page.
 Les onclick="nomFonction()" écrits dans le HTML généré appellent directement les fonctions de ce script (elles sont globales).
*/
const KEY = 'sibelco_tutos_v1';
const LANG_KEY = 'sibelco_lang';
// Réglages communs au site (validation des tutos, adresse pour les QR codes) : partagés par donnees.json
const SITE_KEY = 'sibelco_site_v1';
const siteCfg = () => { try{ return Object.assign({onlyValid:false,baseUrl:''},JSON.parse(localStorage.getItem(SITE_KEY))||{}); }catch(e){ return {onlyValid:false,baseUrl:''}; } };
function siteSet(o){ try{ localStorage.setItem(SITE_KEY,JSON.stringify(Object.assign(siteCfg(),o))); }catch(e){ toast(T('storage_full')); } try{ bkSchedule(); }catch(e){} }

/*
 TRADUCTIONS DE L'INTERFACE
 Chaque texte de l'appli existe en français (fr) et en anglais (en) sous une même clé.
 Certaines valeurs sont des fonctions (ex. steps_n) parce que le texte dépend d'un nombre.
 POUR MODIFIER UN TEXTE : changez-le ici, dans les 2 langues.
 POUR AJOUTER UN TEXTE : créez la même clé dans fr ET en, puis utilisez T('ma_cle') dans le code,
 ou data-i18n="ma_cle" sur un élément HTML fixe.
*/
/* ---------- TRADUCTIONS DE L'INTERFACE ---------- */
//  MODIFIABLE : textes de l'interface en français (fr) et en anglais (en) : changez le texte, pas le nom de la clé
const I18N = {
 fr:{
  app_title:'Tutos Maintenance', app_sub:'Trieurs optiques – verre · Sibelco Reims',
  new:'+ Nouveau tutoriel', export:'Exporter', import:'Importer',
  need_cls3:'Réservé aux classes 3 (Référent) et 4 (Administrateur).',
  search:'Rechercher (ex : buse, vitre, calibration…)',
  all_machines:'Toutes les machines', all_status:'Tous les statuts', all:'Toutes',
  none_found:'Aucun tutoriel trouvé.<br>Clique sur « + Nouveau tutoriel » pour en créer un.',
  steps_n:n=>n+' étape'+(n>1?'s':''), min:'min',
  back:'← Retour', print:'Imprimer / PDF', edit:'Modifier',
  safety:'Sécurité', tools:'Matériel / outils', progress:'Progression',
  step_done:'Étape réalisée', no_steps:'Aucune étape.',
  prog:(d,n,p)=>`${d}/${n} étapes (${p}%)`, finished:'Tutoriel terminé !',
  my_valid:'Mes validés', done_on:'Réalisé le', redo:'Refaire ce tuto', validated_toast:'Tutoriel validé ! Il est classé dans « Mes validés ».',
  new_title:'Nouveau tutoriel', edit_title:'Modifier le tutoriel',
  cancel:'← Annuler', delete:'Supprimer', save:'Enregistrer',
  f_title:'Titre', ph_title:"Ex : Remplacement d'une buse d'éjection",
  f_machine:'Machine (modèle / ligne)', ph_machine:'Ex : Trieur ligne 2',
  f_cat:'Catégorie', f_level:'Niveau', f_duration:'Durée (min)', f_status:'Statut',
  f_safety:'Consignes de sécurité (une par ligne)', f_tools:'Matériel / outils (un par ligne)',
  steps:'Étapes', add_step:'+ Ajouter une étape', step:'Étape', remove:'Suppr.',
  f_instr:'Instruction', ph_instr:"Décris précisément l'action à réaliser",
  f_warn:"Avertissement / point d'attention (facultatif)",
  f_photo:'Photo (facultatif)', rm_photo:'Retirer la photo',
  need_title:'Donne un titre au tutoriel', saved:'Tutoriel enregistré', deleted:'Tutoriel supprimé',
  confirm_del:'Supprimer définitivement ce tutoriel ?',
  export_started:'Export lancé', imported:n=>n+' tutoriel(s) importé(s)', invalid:'Fichier invalide',
  storage_full:'Stockage plein ou indisponible : pensez à exporter en JSON',
  footer:'Projet réalisé en 2026 par Lecertisseur Gautier, alternant Coordinateur Tri Optique · Sibelco Reims',
  unspecified:'Non précisée', locked_tag:'Verrouillé',
  nav_home:'Accueil', nav_tutos:'Tutos maintenance', nav_dep:'Dépannage', nav_cons:'Fiches constructeur', nav_cons2:'Pièces consommables', nav_pres:'Fiches présentation', nav_set:'Paramètres', nav_jeux:'Jeux', nav_flow:'Flowsheet',nav_conv:'Convertisseur',nav_gloss:'Mots-clés / Définitions', nav_profil:'Mon profil', nav_equipe:'Équipe / organigramme', items:'élément(s)',
  welcome:'Bienvenue', your_class:'Votre classe :', ask_level:'Quel est votre niveau sur les trieurs optiques ?',
  confirm_cls:'Je confirme avoir le niveau de cette classe (déclaratif, à valider avec le référent).',
  oblig_title:'Formation obligatoire', oblig_txt:"Vous ne connaissez pas encore les trieurs optiques : terminez d'abord la formation pour débloquer les autres tutoriels.", oblig_go:'Commencer la formation',
  trained_on:'Formation validée le', trained_ok:'Formation validée : classe 1 débloquée !',
  locked_title:'Tutoriel verrouillé', locked_txt:n=>'Ce tutoriel demande la classe '+n+' minimum.', locked_ref:'Contactez votre référent pour faire évoluer votre classe.',
  add_fiche:'+ Ajouter une fiche', no_fiche:'Aucune fiche pour le moment.', open_doc:'Ouvrir le document',
  f_text:'Contenu / description', f_url:'Lien ou fichier du document (facultatif)', ph_url:'Ex : https://… ou docs/notice.pdf',
  set_name:'Votre nom', set_class:'Votre classe', set_theme:'Thème', theme_auto:'Automatique', theme_light:'Clair', theme_dark:'Sombre',
  reset_train:'Réinitialiser ma formation', confirm_reset:'Repasser en classe 0 ?'
 },
 en:{
  app_title:'Maintenance Tutorials', app_sub:'Optical glass sorters · Sibelco Reims',
  new:'+ New tutorial', export:'Export', import:'Import',
  need_cls3:'Reserved for class 3 (Referent) and class 4 (Administrator).',
  search:'Search (e.g. nozzle, window, calibration…)',
  all_machines:'All machines', all_status:'All statuses', all:'All',
  none_found:'No tutorial found.<br>Click “+ New tutorial” to create one.',
  steps_n:n=>n+' step'+(n>1?'s':''), min:'min',
  back:'← Back', print:'Print / PDF', edit:'Edit',
  safety:'Safety', tools:'Tools / equipment', progress:'Progress',
  step_done:'Step completed', no_steps:'No steps.',
  prog:(d,n,p)=>`${d}/${n} steps (${p}%)`, finished:'Tutorial completed!',
  my_valid:'My validated', done_on:'Done on', redo:'Redo this tutorial', validated_toast:'Tutorial validated! It is now in “My validated”.',
  new_title:'New tutorial', edit_title:'Edit tutorial',
  cancel:'← Cancel', delete:'Delete', save:'Save',
  f_title:'Title', ph_title:'E.g. Replacing an ejection nozzle',
  f_machine:'Machine (model / line)', ph_machine:'E.g. Sorter line 2',
  f_cat:'Category', f_level:'Level', f_duration:'Duration (min)', f_status:'Status',
  f_safety:'Safety instructions (one per line)', f_tools:'Tools / equipment (one per line)',
  steps:'Steps', add_step:'+ Add a step', step:'Step', remove:'Delete',
  f_instr:'Instruction', ph_instr:'Describe the action to perform precisely',
  f_warn:'Warning / point of attention (optional)',
  f_photo:'Photo (optional)', rm_photo:'Remove photo',
  need_title:'Please give the tutorial a title', saved:'Tutorial saved', deleted:'Tutorial deleted',
  confirm_del:'Permanently delete this tutorial?',
  export_started:'Export started', imported:n=>n+' tutorial(s) imported', invalid:'Invalid file',
  storage_full:'Storage full or unavailable: please export to JSON',
  footer:'Project created in 2026 by Lecertisseur Gautier, work-study Optical Sorting Coordinator · Sibelco Reims',
  unspecified:'Not specified', locked_tag:'Locked',
  nav_home:'Home', nav_tutos:'Maintenance tutorials', nav_dep:'Troubleshooting', nav_cons:'Manufacturer sheets', nav_cons2:'Consumable parts', nav_pres:'Presentation sheets', nav_set:'Settings', nav_jeux:'Games', nav_flow:'Flowsheet',nav_conv:'Converter',nav_gloss:'Keywords / Definitions', nav_profil:'My profile', nav_equipe:'Team / org chart', items:'item(s)',
  welcome:'Welcome', your_class:'Your class:', ask_level:'What is your level on optical sorters?',
  confirm_cls:'I confirm I have the level of this class (self-declared, to be validated with the referent).',
  oblig_title:'Mandatory training', oblig_txt:'You do not know optical sorters yet: complete the training first to unlock the other tutorials.', oblig_go:'Start training',
  trained_on:'Training completed on', trained_ok:'Training completed: class 1 unlocked!',
  locked_title:'Tutorial locked', locked_txt:n=>'This tutorial requires class '+n+' minimum.', locked_ref:'Contact your referent to upgrade your class.',
  add_fiche:'+ Add a sheet', no_fiche:'No sheet yet.', open_doc:'Open document',
  f_text:'Content / description', f_url:'Document link or file (optional)', ph_url:'E.g. https://… or docs/manual.pdf',
  set_name:'Your name', set_class:'Your class', set_theme:'Theme', theme_auto:'Automatic', theme_light:'Light', theme_dark:'Dark',
  reset_train:'Reset my training', confirm_reset:'Go back to class 0?'
 }
};
/*
 Langue courante : lue dans localStorage, sinon français par défaut.
*/
let lang = (()=>{ try{ const l=localStorage.getItem(LANG_KEY); if(l==='fr'||l==='en') return l; }catch(e){} return 'fr'; })();
/*
 T('cle') = renvoie le texte de la clé dans la langue courante (et appelle la fonction si c'est une fonction).
*/
/* Noms d'onglets et textes modifiés dans l'onglet Convertisseur (classes 3 et 4) : { clé : {fr:'…', en:'…'} }, prioritaires sur I18N. */
const LBLKEY='sibelco_labels_v1';
let navEdit=false;   // mode « Modifier le menu » (classes 3 et 4) : flèches ▲▼ et crayon à côté de chaque onglet
const NAVKEY='sibelco_navorder_v1';
let NAVORD=(()=>{ try{ return (JSON.parse(localStorage.getItem(NAVKEY))||{}).order||[]; }catch(e){ return []; } })();
/* Onglets créés par les classes 3 et 4 (bouton « + Ajouter un onglet » du mode Modifier le menu) : [{id:'c_xxx', name, blocks:[…]}]. Gardés dans NAVKEY (donc sauvegarde + donnees.json). */
let CUST=(()=>{ try{ const a=(JSON.parse(localStorage.getItem(NAVKEY))||{}).custom; return Array.isArray(a)?a:[]; }catch(e){ return []; } })();
const isCust=k=>typeof k==='string'&&k.startsWith('c_');
let LBL=(()=>{ try{ return JSON.parse(localStorage.getItem(LBLKEY))||{}; }catch(e){ return {}; } })();
const T = (k,...a)=>{ const o=LBL[k]; if(o&&o[lang]) return o[lang]; const v=I18N[lang][k]; if(v==null&&typeof k==='string'&&k.startsWith('cn_')){ const c=CUST.find(x=>'cn_'+x.id===k); return c?c.name:''; } return typeof v==='function'?v(...a):v; };

/*
 CATEGORIES, NIVEAUX, STATUTS : les valeurs sont TOUJOURS enregistrées en français (pour rester compatibles),
 et on les traduit seulement à l'affichage grâce aux petites fonctions catL / levelL / statusL / machineL.
 POUR AJOUTER UNE CATEGORIE : l'ajouter dans CATS et sa traduction dans CAT_EN.
*/
/* Valeurs stockées en français, affichées selon la langue */
const CATS = ['Sécurité','Nettoyage','Contrôle','Réglage / Calibration','Remplacement','Dépannage'];
const CAT_EN = {'Sécurité':'Safety','Nettoyage':'Cleaning','Contrôle':'Inspection','Réglage / Calibration':'Adjustment / Calibration','Remplacement':'Replacement','Dépannage':'Troubleshooting'};
const LEVELS = ['Facile','Moyen','Avancé','Obligatoire'];
const LEVEL_EN = {'Facile':'Easy','Moyen':'Medium','Avancé':'Advanced','Obligatoire':'Mandatory'};
const STATUS_L = {fr:{brouillon:'Brouillon',avalider:'À valider',valide:'Validé'}, en:{brouillon:'Draft',avalider:'To validate',valide:'Validated'}};
const MACHINE_TR = {'Tous trieurs':'All sorters','Non précisée':'Not specified'};
const catL = c => lang==='en'?(CAT_EN[c]||c):c;
const levelL = l => lang==='en'?(LEVEL_EN[l]||l):l;
const statusL = s => STATUS_L[lang][s]||'';
const machineL = m => lang==='en'?(MACHINE_TR[m]||m):m;

/*
 TUTORIELS D'EXEMPLE
 Structure d'un tutoriel (un objet) :
   id        identifiant unique              title     titre            machine   modèle / ligne
   category  une valeur de CATS              level     une valeur de LEVELS      duration  minutes
   tools     liste du matériel (texte)       safety    liste des consignes de sécurité
   status    'brouillon' | 'avalider' | 'valide'
   cover     image de couverture (texte base64) - facultatif
   steps     liste d'étapes : { text:'instruction', warn:'avertissement', img:'photo en base64',
                                video:{key,name} (fichier gardé dans IndexedDB) , vurl:'lien YouTube ou .mp4',
                                q:'question de validation', opts:['réponse 1','réponse 2'...], ok:0 (n° de la bonne réponse, 0 = la 1re) }
   reward    récompense à la 1re réussite : { mode:'none' | 'pct' | 'class', pct:25 (% vers la classe suivante), cls:1 (classe donnée) }
   updated   date de dernière modification (0 = jamais modifié = exemple d'origine)
 TOBL = la formation obligatoire : la terminer (toutes les étapes cochées) débloque la classe 1.
*/
/* ---------- TUTORIELS D'EXEMPLE ---------- */
const TOBL={id:'tobl',mandatory:true,title:'FORMATION OBLIGATOIRE – Les bases du trieur optique verre',machine:'Tous trieurs',category:'Sécurité',level:'Obligatoire',duration:30,
 tools:['EPI : lunettes, gants, chaussures de sécurité, protection auditive','Fiche constructeur de la machine'],
 safety:['Obligatoire avant toute autre intervention si vous ne connaissez pas les trieurs optiques','Jamais d\'intervention sans consignation (voir tuto LOTO)','Dans le doute : on s\'arrête et on appelle le référent'],
 steps:[
  {text:'Principe : le verre (calcin) défile en nappe fine devant des caméras et un éclairage ; le trieur repère les indésirables (céramique, pierre, porcelaine, couleurs selon réglage).',warn:'',img:''},
  {text:'Repérer les 4 zones : alimentation / convoyeur, zone optique (caméras + éclairage + vitres), bloc d\'éjection (buses d\'air comprimé), écran / automate.',warn:'',img:''},
  {text:'Connaître les dangers : pièces en mouvement, électricité, air comprimé, éclats et poussières de verre, bruit.',warn:'EPI obligatoires en zone machine.',img:''},
  {text:'Savoir arrêter : arrêt normal depuis l\'écran ; arrêt d\'urgence uniquement en cas de danger. Repérer leur emplacement.',warn:'',img:''},
  {text:'Règles d\'or : consigner avant d\'intervenir, ne jamais souffler à l\'air comprimé sur les optiques, mains hors de la zone d\'éjection, aucun solvant non validé.',warn:'',img:''},
  {text:'Lire le tutoriel LOTO et la fiche constructeur de votre trieur, puis noter qui est le référent à appeler.',warn:'Cochez toutes les étapes : la classe 1 se débloque automatiquement.',img:''}
 ],status:'avalider',updated:0};
/*
 SEED = les tutoriels fournis au premier lancement (copiés dans le localStorage). Ensuite chacun les modifie à sa guise.
*/
// MODIFIABLE : tutoriels d'exemple : titre, machine, étapes... (une entrée = un tuto)
const SEED = [
 {id:'t1',title:'Consignation avant intervention (LOTO)',machine:'Tous trieurs',category:'Sécurité',level:'Obligatoire',duration:15,
  tools:['Cadenas personnel','Étiquettes de consignation','Fiche de consignation du site'],
  safety:['Aucune intervention sans consignation complète','Procédure à adapter aux règles de consignation du site'],
  steps:[
   {text:'Prévenir le poste de conduite et arrêter l\'alimentation en verre du trieur.',warn:'',img:''},
   {text:'Arrêter la machine par la séquence d\'arrêt normale (pas par l\'arrêt d\'urgence).',warn:'',img:''},
   {text:'Ouvrir le sectionneur général électrique et poser son cadenas personnel + étiquette.',warn:'Un cadenas = une personne.',img:''},
   {text:'Isoler et purger l\'air comprimé (vanne d\'isolement fermée et cadenassée, purge du circuit).',warn:'L\'air comprimé stocke de l\'énergie : vérifier le manomètre à 0 bar.',img:''},
   {text:'Faire un essai de démarrage (VAT : Vérification d\'Absence de Tension) pour confirmer que la machine ne démarre pas.',warn:'',img:''}
  ],status:'brouillon',updated:0},
 {id:'t2',title:'Nettoyage des vitres et de la zone optique (caméras / éclairage)',machine:'Tous trieurs',category:'Nettoyage',level:'Facile',duration:30,
  tools:['Chiffons non pelucheux','Produit de nettoyage vitres validé par le constructeur','Aspirateur industriel','EPI : lunettes, gants, masque anti-poussière'],
  safety:['Machine consignée (voir tuto LOTO)','Poussières de verre : port des EPI obligatoire','Ne jamais utiliser de solvant non validé sur les optiques'],
  steps:[
   {text:'Consigner la machine (voir tutoriel « Consignation avant intervention »).',warn:'Intervention interdite sans consignation.',img:''},
   {text:'Retirer les poussières et éclats de verre à l\'aspirateur industriel autour de la zone de détection.',warn:'Ne pas souffler à l\'air comprimé : risque de projection de particules.',img:''},
   {text:'Nettoyer délicatement les vitres de protection des caméras et de l\'éclairage avec un chiffon propre et le produit adapté.',warn:'Ne pas rayer les vitres.',img:''},
   {text:'Contrôler visuellement l\'absence de traces, de buée ou de rayures.',warn:'',img:''},
   {text:'Remettre les protections en place, déconsigner, redémarrer et vérifier l\'image / les alarmes sur l\'écran.',warn:'',img:''}
  ],status:'brouillon',updated:0},
 {id:'t3',title:'Contrôle des buses d\'éjection et de l\'air comprimé',machine:'Tous trieurs',category:'Contrôle',level:'Moyen',duration:45,
  tools:['Test d\'éjection de la machine (menu maintenance)','Manomètre','Clé / outillage selon constructeur','Buses de rechange'],
  safety:['Consignation + purge d\'air avant démontage','Lunettes de protection','Test d\'éjection : zone dégagée, protections fermées'],
  steps:[
   {text:'Vérifier la pression d\'air d\'alimentation du trieur et la comparer à la valeur préconisée par le constructeur.',warn:'',img:''},
   {text:'Contrôler l\'état des filtres / purgeurs de la ligne d\'air (eau, huile).',warn:'',img:''},
   {text:'Lancer le test d\'éjection depuis le menu maintenance et repérer les buses qui ne claquent pas ou qui fuient.',warn:'Mains et outils hors de la zone d\'éjection pendant le test.',img:''},
   {text:'Consigner et purger, puis nettoyer ou remplacer les buses défaillantes.',warn:'',img:''},
   {text:'Relancer le test d\'éjection pour valider et noter l\'intervention dans la GMAO / le cahier de maintenance.',warn:'',img:''}
  ],status:'brouillon',updated:0},
 {id:'t4',title:'Calibration du trieur (trame générale)',machine:'Tous trieurs',category:'Réglage / Calibration',level:'Avancé',duration:40,
  tools:['Procédure constructeur','Accès niveau maintenance sur la machine'],
  safety:['Réservé au personnel habilité','Suivre strictement la procédure du constructeur'],
  steps:[
   {text:'Vérifier que la zone optique est propre (voir tutoriel de nettoyage) avant toute calibration.',warn:'',img:''},
   {text:'Vider le tapis / la goulotte pour que rien ne passe devant les caméras pendant l\'apprentissage.',warn:'',img:''},
   {text:'Lancer la procédure de calibration depuis le menu prévu (à détailler selon votre machine).',warn:'',img:''},
   {text:'Contrôler les valeurs obtenues et les comparer aux valeurs habituelles / tolérances.',warn:'Valeur anormale : ne pas valider, prévenir le responsable maintenance.',img:''},
   {text:'Faire un test avec du verre connu et vérifier la qualité de tri (rejets / acceptés).',warn:'',img:''}
  ],status:'brouillon',updated:0},
 // Valeurs : description technique REDWAVE CXF / CX (chap. 03 « Exigences pour l'air comprimé ») et fiche technique RW1405 / RW1406
 {id:'tpneu',title:'Vérification pneumatique – Redwave 1500 CXF',machine:'Redwave 1500 CXF (RW1405 / RW1406)',category:'Contrôle',level:'Moyen',duration:30,
  tools:['Manomètre de contrôle 0–10 bar','Cartouche filtrante 40 µm de rechange','Produit de détection de fuites (eau savonneuse / spray)','Lampe, chiffon','EPI : lunettes, gants, protection auditive'],
  safety:['Air comprimé jusqu\'à 8 bar : ne jamais diriger un jet vers une personne','Avant tout démontage : consigner (tuto LOTO), fermer la vanne quart de tour et purger jusqu\'à 0 bar','Test des vannes : capots fermés, personne dans la zone d\'éjection','Ne jamais souffler à l\'air comprimé sur les optiques'],
  steps:[
   {text:'Repérer l\'unité de maintenance d\'air comprimé (côté commande) : vanne quart de tour (robinet à boisseau sphérique), filtre avec cartouche 40 µm, régulateurs de pression avec leurs manomètres, puis les tuyaux qui partent vers les rampes de vannes.',warn:'Raccordement de la machine : filetage extérieur 1" ; réseau du client en Ø 2".',img:''},
   {text:'Machine en marche, lire la pression d\'arrivée (avant l\'unité de maintenance) : elle doit être comprise entre 6 et 8 bar (600 à 800 kPa).',warn:'Moins de 6 bar : risque de mauvaises éjections. Vérifier le réseau et le réservoir d\'air (≈ 3 000 L conseillés près de la machine).',img:'',
    q:'Quelle pression d\'arrivée la machine doit-elle recevoir ?',opts:['Entre 6 et 8 bar','Entre 2 et 3 bar','Entre 10 et 12 bar'],ok:0},
   {text:'Lire les manomètres des régulateurs (pression de service au niveau des vannes) : 450 à 500 kPa (4,5 à 5 bar) d\'après le manuel Redwave. Comparer avec la valeur notée à la mise en service.',warn:'Ne pas modifier le réglage sans l\'accord du référent. Noter toute dérive.',img:''},
   {text:'Sur l\'écran, vérifier qu\'aucune alarme de pression n\'est affichée : des capteurs de pression surveillent l\'alimentation des rampes de vannes.',warn:'',img:''},
   {text:'Contrôler le filtre : cuve propre, sans eau ni huile, cartouche non colmatée. Purger la cuve.',warn:'L\'air doit être sec, sans huile ni poussière (classe 4 selon ISO 8573-1, point de rosée +3 °C). De l\'eau ou de l\'huile dans la cuve : prévenir le référent (sécheur / compresseur à contrôler).',img:''},
   {text:'Si la cartouche est encrassée : consigner, fermer la vanne quart de tour, purger jusqu\'à 0 bar, démonter la cuve, remplacer la cartouche 40 µm, remonter puis rouvrir la vanne doucement.',warn:'Jamais de démontage sous pression : le manomètre doit indiquer 0 bar.',img:'',
    q:'Avant de démonter un élément pneumatique, le manomètre doit indiquer :',opts:['0 bar','4,5 bar','La pression de service'],ok:0},
   {text:'Rechercher les fuites, machine sous pression et à l\'arrêt : écouter les sifflements, passer le produit de détection sur les raccords, flexibles et collecteurs des rampes. Vérifier que les tuyaux ne sont ni pincés, ni coupés, et que les colliers sont serrés.',warn:'',img:''},
   {text:'Vérifier le nettoyage à air de l\'unité caméra et miroir (balai d\'essuie-glace en caoutchouc) : il doit fonctionner et le caoutchouc ne doit pas être usé.',warn:'',img:''},
   {text:'Lancer le test des vannes depuis le menu maintenance : chaque vanne doit claquer franchement, aucune buse bouchée (voir aussi le tuto « Contrôle des buses d\'éjection »).',warn:'Capots fermés, mains et outils hors de la zone d\'éjection pendant le test.',img:''},
   {text:'Noter les valeurs relevées (pression d\'arrivée, pression des vannes, état du filtre, fuites trouvées) dans le cahier de maintenance / la GMAO.',warn:'',img:''}
  ],status:'brouillon',updated:0}

,TOBL];
// Tutoriels ajoutés après la 1re version : ils sont ajoutés une seule fois aux appareils déjà utilisés (voir plus bas, après load()).
const SEED_AJOUTS=['tpneu'];
/*
 Version anglaise des exemples. Elle ne s'affiche que tant que le tutoriel n'a jamais été modifié (updated===0) :
 dès qu'on le modifie, le texte saisi par l'utilisateur est conservé tel quel.
*/
/* Traductions anglaises des exemples (affichées tant qu'ils ne sont pas modifiés) */
const SEED_EN = {
 tobl:{title:'MANDATORY TRAINING – Optical glass sorter basics',machine:'All sorters',
  tools:['PPE: glasses, gloves, safety shoes, hearing protection','Manufacturer sheet of the machine'],
  safety:['Mandatory before any other intervention if you do not know optical sorters','Never intervene without lockout (see LOTO tutorial)','When in doubt: stop and call the referent'],
  steps:[
   ['Principle: glass cullet runs in a thin layer past cameras and lighting; the sorter detects unwanted items (ceramics, stones, porcelain, colours depending on setup).',''],
   ['Identify the 4 zones: feed / conveyor, optical area (cameras + lighting + windows), ejection block (compressed-air nozzles), screen / PLC.',''],
   ['Know the hazards: moving parts, electricity, compressed air, glass splinters and dust, noise.','PPE mandatory in the machine area.'],
   ['Know how to stop: normal stop from the screen; emergency stop only in case of danger. Locate both.',''],
   ['Golden rules: lock out before intervening, never blow compressed air on the optics, hands out of the ejection area, no unapproved solvent.',''],
   ['Read the LOTO tutorial and your sorter\'s manufacturer sheet, then note who the referent to call is.','Tick every step: class 1 unlocks automatically.']
  ]},
 t1:{title:'Lockout / tagout before intervention (LOTO)',machine:'All sorters',
  tools:['Personal padlock','Lockout tags','Site lockout form'],
  safety:['No intervention without full lockout','Adapt the procedure to the site lockout rules'],
  steps:[
   ['Inform the control room and stop the glass feed to the sorter.',''],
   ['Stop the machine using the normal stop sequence (not the emergency stop).',''],
   ['Open the main electrical disconnect and fit your personal padlock + tag.','One padlock = one person.'],
   ['Isolate and bleed the compressed air (isolation valve closed and locked, circuit purged).','Compressed air stores energy: check the pressure gauge reads 0 bar.'],
   ['Perform a start test (zero-voltage verification) to confirm the machine does not start.','']
  ]},
 t2:{title:'Cleaning the windows and optical area (cameras / lighting)',machine:'All sorters',
  tools:['Lint-free cloths','Window cleaner approved by the manufacturer','Industrial vacuum cleaner','PPE: glasses, gloves, dust mask'],
  safety:['Machine locked out (see LOTO tutorial)','Glass dust: PPE is mandatory','Never use an unapproved solvent on the optics'],
  steps:[
   ['Lock out the machine (see the “Lockout / tagout before intervention” tutorial).','No intervention without lockout.'],
   ['Remove dust and glass splinters around the detection area with an industrial vacuum cleaner.','Do not blow with compressed air: risk of particle projection.'],
   ['Gently clean the protective windows of the cameras and lighting with a clean cloth and the suitable product.','Do not scratch the windows.'],
   ['Visually check for marks, condensation or scratches.',''],
   ['Refit the guards, remove the lockout, restart and check the image / alarms on the screen.','']
  ]},
 t3:{title:'Checking the ejection nozzles and compressed air',machine:'All sorters',
  tools:['Machine ejection test (maintenance menu)','Pressure gauge','Wrench / tools as per manufacturer','Spare nozzles'],
  safety:['Lockout + air bleed before disassembly','Safety glasses','Ejection test: clear area, guards closed'],
  steps:[
   ['Check the sorter air supply pressure and compare it with the value recommended by the manufacturer.',''],
   ['Check the condition of the air line filters / drains (water, oil).',''],
   ['Run the ejection test from the maintenance menu and identify nozzles that do not fire or that leak.','Keep hands and tools out of the ejection area during the test.'],
   ['Lock out and bleed, then clean or replace the faulty nozzles.',''],
   ['Run the ejection test again to validate and record the intervention in the CMMS / maintenance log.','']
  ]},
 t4:{title:'Sorter calibration (general outline)',machine:'All sorters',
  tools:['Manufacturer procedure','Maintenance-level access on the machine'],
  safety:['Authorised personnel only','Strictly follow the manufacturer procedure'],
  steps:[
   ['Check that the optical area is clean (see the cleaning tutorial) before any calibration.',''],
   ['Empty the belt / chute so that nothing passes in front of the cameras during learning.',''],
   ['Start the calibration procedure from the relevant menu (to be detailed for your machine).',''],
   ['Check the values obtained and compare them with the usual values / tolerances.','Abnormal value: do not validate, inform the maintenance manager.'],
   ['Run a test with known glass and check the sorting quality (rejected / accepted).','']
  ]},
 tpneu:{title:'Pneumatic check – Redwave 1500 CXF',machine:'Redwave 1500 CXF (RW1405 / RW1406)',
  tools:['Test pressure gauge 0–10 bar','Spare 40 µm filter cartridge','Leak detection product (soapy water / spray)','Torch, cloth','PPE: glasses, gloves, hearing protection'],
  safety:['Compressed air up to 8 bar: never point a jet at a person','Before any disassembly: lock out (LOTO tutorial), close the quarter-turn valve and bleed down to 0 bar','Valve test: covers closed, nobody in the ejection area','Never blow compressed air on the optics'],
  steps:[
   ['Locate the compressed-air maintenance unit (control side): quarter-turn ball valve, filter with 40 µm cartridge, pressure regulators with their gauges, then the hoses going to the valve bars.','Machine connection: 1" male thread; customer network Ø 2".'],
   ['Machine running, read the inlet pressure (before the maintenance unit): it must be between 6 and 8 bar (600 to 800 kPa).','Below 6 bar: risk of poor ejection. Check the network and the air tank (≈ 3,000 L recommended near the machine).','What inlet pressure must the machine receive?',['Between 6 and 8 bar','Between 2 and 3 bar','Between 10 and 12 bar']],
   ['Read the regulator gauges (working pressure at the valves): 450 to 500 kPa (4.5 to 5 bar) according to the Redwave manual. Compare with the value noted at commissioning.','Do not change the setting without the referent\'s approval. Record any drift.'],
   ['On the screen, check that no pressure alarm is shown: pressure sensors monitor the supply of the valve bars.',''],
   ['Check the filter: clean bowl, no water or oil, cartridge not clogged. Drain the bowl.','Air must be dry, free of oil and dust (class 4 per ISO 8573-1, dew point +3 °C). Water or oil in the bowl: tell the referent (dryer / compressor to check).'],
   ['If the cartridge is dirty: lock out, close the quarter-turn valve, bleed down to 0 bar, remove the bowl, replace the 40 µm cartridge, refit and slowly reopen the valve.','Never disassemble under pressure: the gauge must read 0 bar.','Before disassembling a pneumatic part, the gauge must read:',['0 bar','4.5 bar','The working pressure']],
   ['Look for leaks, machine pressurised and stopped: listen for hissing, apply the leak detection product on fittings, hoses and valve-bar manifolds. Check hoses are not pinched or cut and clamps are tight.',''],
   ['Check the air cleaning of the camera and mirror unit (rubber wiper blade): it must work and the rubber must not be worn.',''],
   ['Run the valve test from the maintenance menu: each valve must click clearly, no blocked nozzle (see also the “Checking the ejection nozzles” tutorial).','Covers closed, hands and tools out of the ejection area during the test.'],
   ['Record the readings (inlet pressure, valve pressure, filter condition, leaks found) in the maintenance log / CMMS.','']
  ]}
};
/*
 view(t) = renvoie la version du tutoriel à AFFICHER dans la langue courante (traduction des exemples non modifiés).
*/
function view(t){
  if(lang==='en' && t.updated===0 && SEED_EN[t.id]){
    const e=SEED_EN[t.id];
    return Object.assign({},t,{title:e.title,machine:e.machine,tools:e.tools,safety:e.safety,
      steps:e.steps.map((s,i)=>Object.assign({},t.steps[i]||{},{text:s[0],warn:s[1],img:(t.steps[i]&&t.steps[i].img)||''},s[2]?{q:s[2],opts:s[3]}:{}))});
  }
  return t;
}

/*
 ETAT DE L'APPLICATION
   tutos = la liste des tutoriels en mémoire (chargée depuis le localStorage)
   state = où l'on se trouve : view (page), section (rubrique du menu), id (tutoriel ouvert),
           cat (filtre catégorie), draft (tutoriel en cours d'édition), done (étapes cochées)
*/
/* ---------- ÉTAT ---------- */
/* EXPLICATION SUPPLÉMENTAIRE : L'ETAT DE L'APPLICATION
 tutos = la liste de tous les tutoriels (chargée depuis le navigateur ; sinon copie de SEED = exemples).
 state = où l'on est : view (home/list/view/edit), section, id du tuto ouvert, catégorie filtrée, draft (brouillon en cours d'édition),
         done (étapes cochées par tuto : volontairement NON sauvegardé, la progression repart de zéro à chaque lecture).
 La ligne unshift(TOBL) garantit que le tuto "obligatoire" TOBL existe toujours, même si l'utilisateur a importé une liste sans lui.
*/
let tutos = load(); if(!tutos.some(t=>t.id==='tobl')) tutos.unshift(JSON.parse(JSON.stringify(TOBL)));
// nouveaux tutos d'exemple (SEED_AJOUTS) : ajoutés une seule fois sur les appareils déjà utilisés ; s'ils sont supprimés ensuite, ils ne reviennent pas
(()=>{ const K='sibelco_seed_ajouts'; let vus=[]; try{ vus=JSON.parse(localStorage.getItem(K))||[]; }catch(e){}
  let n=0; SEED_AJOUTS.forEach(id=>{ if(vus.includes(id)) return; vus.push(id); if(!tutos.some(t=>t.id===id)){ const s=SEED.find(t=>t.id===id); if(s){ tutos.push(JSON.parse(JSON.stringify(s))); n++; } } });
  try{ localStorage.setItem(K,JSON.stringify(vus)); }catch(e){} if(n) try{ localStorage.setItem(KEY,JSON.stringify(tutos)); }catch(e){} })();

/* askOk(message) : boîte de confirmation intégrée à l'appli (Promise -> true / false).
   Remplace confirm() du navigateur, qui peut être bloqué (« ne plus afficher de boîtes de dialogue », appli installée...) :
   dans ce cas confirm() répond « non » sans rien afficher et le bouton Supprimer semblait ne rien faire. */
function askOk(msg){
  return new Promise(ok=>{
    const o=document.createElement('div');
    o.style.cssText='position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px';
    o.innerHTML='<div role="dialog" aria-modal="true" style="background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:14px;max-width:440px;width:100%;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.35)"><p style="margin:0 0 14px;white-space:pre-line">'+esc(msg)+'</p><div style="display:flex;justify-content:flex-end;gap:8px"><button data-r="0">'+L('Annuler','Cancel')+'</button><button class="primary" data-r="1">OK</button></div></div>';
    const end=v=>{ o.remove(); document.removeEventListener('keydown',kd); ok(v); };
    const kd=e=>{ if(e.key==='Escape') end(false); };
    o.addEventListener('click',e=>{ const r=e.target.getAttribute&&e.target.getAttribute('data-r'); if(r!==null) end(r==='1'); else if(e.target===o) end(false); });
    document.addEventListener('keydown',kd); document.body.appendChild(o); o.querySelector('[data-r="1"]').focus();
  });
}

/* askVal(message, {type, ph, ok}) : même boîte avec un champ à remplir (Promise -> texte saisi, ou null si annulé). */
function askVal(msg,o){
  o=o||{};
  return new Promise(res=>{
    const d=document.createElement('div'); d.className='askbg';
    d.innerHTML='<form class="askbox" role="dialog" aria-modal="true"><label for="askIn">'+esc(msg)+'</label><input id="askIn" type="'+(o.type||'text')+'" autocomplete="'+(o.type==='password'?'off':'on')+'" placeholder="'+esc(o.ph||'')+'"><div class="askbt"><button type="button" data-c>'+L('Annuler','Cancel')+'</button><button class="primary">'+esc(o.ok||'OK')+'</button></div></form>';
    const end=v=>{ d.remove(); document.removeEventListener('keydown',kd,true); res(v); }, kd=e=>{ if(e.key==='Escape'){ e.stopPropagation(); end(null); } };
    d.querySelector('[data-c]').onclick=()=>end(null);
    d.querySelector('form').onsubmit=e=>{ e.preventDefault(); end(d.querySelector('input').value); };
    document.addEventListener('keydown',kd,true); document.body.appendChild(d); d.querySelector('input').focus();
  });
}

/* Tutos SUPPRIMÉS sur cet appareil (TDKEY) : ils ne reviennent plus quand donnees.json est fusionné (voir sharedSync plus bas). */
const TDKEY='sibelco_tutos_deleted_v1';
const lsArr=k=>{ try{ const a=JSON.parse(localStorage.getItem(k)); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
const lsPut=(k,a)=>{ try{ localStorage.setItem(k,JSON.stringify(a)); }catch(e){} };
let state = {view:'home', section:'home', id:null, cat:'', draft:null, done:{}};

/*
 load() : relit les tutoriels enregistrés ; s'il n'y en a pas (premier lancement), prend une copie de SEED.
*/
function load(){
  try{ const r = localStorage.getItem(KEY); if(r){ const d = JSON.parse(r); if(Array.isArray(d)) return d; } }catch(e){}
  return JSON.parse(JSON.stringify(SEED));
}
/*
 save() : enregistre la liste des tutoriels dans le localStorage (message d'erreur si le stockage est plein :
 les photos prennent de la place, d'où l'intérêt d'exporter en .json).
*/
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(tutos)); }
  catch(e){ toast(T('storage_full')); }
}
/*
 PETITS OUTILS
   esc(texte)  protège le texte avant de l'insérer dans la page (empêche d'injecter du HTML par erreur)
   $('id')     raccourci pour document.getElementById('id')
   uid()       fabrique un identifiant unique (date + hasard)
   toast(msg)  affiche la petite bulle de message en bas de l'écran pendant 2,6 secondes
*/
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* imgUrl(v) : adresse d'image sûre pour src="...". Accepte une photo intégrée (data:image/...;base64), une adresse https:// ou
   un fichier du dépôt (./photos/x.jpg). Tout le reste (texte piégé dans un fichier importé...) donne une image vide. */
const imgUrl = v => { v=String(v==null?'':v).trim(); return /^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/i.test(v)||/^(https?:\/\/|\.{0,2}\/)?[\w\-\/.%]+\.(png|jpe?g|gif|webp|svg)(\?[\w=&.-]*)?$/i.test(v)||/^https:\/\/[^\s"'<>]+$/i.test(v)?esc(v):''; };
/* safeId(x) : les identifiants sont écrits dans des onclick="openTuto('ID')" : on n'accepte que lettres, chiffres et . _ - :
   (un identifiant piégé dans un fichier importé pourrait sinon lancer du code). Utilisé à l'import et à la fusion de donnees.json. */
const safeId = id => typeof id==='number'||(typeof id==='string'&&/^[\w.:-]{1,100}$/.test(id));
const $ = id => document.getElementById(id);
const uid = () => 't'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function toast(m){ const t=$('toast'); t.textContent=m; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2600); }

/*
 applyStatic() remplit tous les textes fixes (data-i18n) et reconstruit le menu et le filtre de statut.
 setLang('fr'|'en') change la langue, la mémorise et réaffiche la page courante.
*/
/* ---------- LANGUE ---------- */
function applyStatic(){
  document.documentElement.lang=lang; buildNav();
  document.querySelectorAll('[data-i18n]').forEach(e=>{ e.textContent=T(e.dataset.i18n); });
  document.querySelectorAll('[data-sf-fr]').forEach(e=>{ e.textContent=lang==='en'?e.dataset.sfEn:e.dataset.sfFr; });   // pied de page (index.html)
  document.querySelectorAll('[data-i18n-ph]').forEach(e=>{ e.placeholder=T(e.dataset.i18nPh); });
  $('bFr').classList.toggle('on',lang==='fr');
  $('bEn').classList.toggle('on',lang==='en');
  const fs=$('fStatus'), cur=fs.value;
  fs.innerHTML=`<option value="">${esc(T('all_status'))}</option>`+Object.keys(STATUS_L.fr).map(k=>`<option value="${k}" ${k===cur?'selected':''}>${esc(statusL(k))}</option>`).join('');
}
function setLang(l){
  lang=(l==='en')?'en':'fr';
  try{ localStorage.setItem(LANG_KEY,lang); }catch(e){}
  $('fMachine').value='';
  applyStatic();
  if(state.view==='view' && state.id) openTuto(state.id);
  else if(state.view==='edit') renderEditor();
  else renderSection();
}

/*
 LISTE DES TUTORIELS : filtres (recherche texte, machine, statut, catégorie) puis une carte par tutoriel.
 La recherche regarde le titre, la machine, la catégorie, le matériel et le texte des étapes.
*/
/* ---------- LISTE ---------- */
function machines(){ return [...new Set(tutos.map(t=>machineL(view(t).machine)).filter(Boolean))].sort(); }
function refreshMachineFilter(){
  const sel=$('fMachine'), cur=sel.value;
  sel.innerHTML = `<option value="">${esc(T('all_machines'))}</option>`+machines().map(m=>`<option ${m===cur?'selected':''} value="${esc(m)}">${esc(m)}</option>`).join('');
}
// texte sans accents ni majuscules, pour une recherche tolérante (« securite » trouve « Sécurité »)
const fold=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const prio=t=>t.mandatory?2:(t.level==='Obligatoire'?1:0);
/* tutoVisible(t) : les classes 3 et 4 voient tout. Les classes 0 à 2 ne voient pas les tutos vides (0 étape) et, si le réglage
   « Les classes 0 à 2 ne voient que les tutos validés » est activé (Paramètres > Validation des tutos), pas les tutos non validés. */
const tutoVisible=t=>canEditTutos()||(!!(t.steps||[]).length&&(!siteCfg().onlyValid||t.status==='valide'));
function renderList(){
  state.view='list'; state.section='tutos'; buildNav();
  $('filters').classList.remove('hidden');
  refreshMachineFilter();
  const q=fold($('q').value||''), q0=q.trim(), fm=$('fMachine').value, fs=$('fStatus').value;
  const list = tutos.map(view).filter(t=>{
    if(state.cat==='__v'){ if(!isDone(t.id)) return false; }
    else if(state.cat && t.category!==state.cat) return false;
    if(state.cat!=='__v' && !q0 && isDone(t.id)) return false;   // un tuto validé quitte la liste normale (sauf recherche)
    if(fm && machineL(t.machine)!==fm) return false;
    if(fs && t.status!==fs) return false;
    if(!tutoVisible(t)) return false;   // tuto vide ou pas encore validé : visible seulement par les référents (voir tutoVisible)
    if(q){
      const hay=[t.title,machineL(t.machine),catL(t.category),(t.tools||[]).join(' '),(t.steps||[]).map(s=>s.text+' '+(s.warn||'')+' '+(s.check||'')).join(' ')].join(' '); if(!fold(hay).includes(q)) return false;
    }
    return true;
  }).sort((a,b)=>prio(b)-prio(a));   // formation obligatoire, puis tutos de niveau « Obligatoire » (consignation…), puis l'ordre habituel
  const chips = [-1,...CATS.keys()].map(i=>{
    const c = i<0?'':CATS[i];
    return `<button class="chip ${state.cat===c?'on':''}" onclick="setCat(${i})">${esc(i<0?T('all'):catL(c))}</button>`;
  }).join('')+`<button class="chip ${state.cat==='__v'?'on':''}" onclick="state.cat='__v';renderList()">${esc(T('my_valid'))} (${tutos.filter(t=>isDone(t.id)).length})</button>`;
  $('app').innerHTML = `
    <div class="chips">${chips}</div>
    ${list.length?`<div class="grid">${list.map(cardHTML).join('')}</div>`:`<div class="empty">${T('none_found')}</div>`}
    `;
  window.scrollTo(0,0);
}
/*
 ===================== ILLUSTRATIONS : LES PICTOGRAMMES (SVG) =====================
 Chaque pictogramme est un dessin vectoriel SVG dans une grille de 24 x 24 :
   - on ne met ici que le CONTENU du SVG (les traits) ; l'enveloppe <svg viewBox="0 0 24 24"> est ajoutée par icoSVG().
   - <path d="..."> = un tracé : M x y = se placer ; L / h / v = ligne ; C / Q / a = courbes ; z = fermer.
   - <circle cx cy r> = cercle ; <rect x y width height rx> = rectangle (rx = coins arrondis).
   - La couleur et l'épaisseur du trait viennent du CSS (".card .cover svg" : blanc, stroke-width 1.3).
 LA CLE (bottle, tutos, constructeur...) = le nom de la rubrique ou du jeu :
   tutos / constructeur / consommables / presentation / jeux = les 5 tuiles de l'accueil et du menu ;
   quiz / link / vf / order = les jeux ; bottle = l'icône par défaut (tutoriel sans photo).
 POUR CHANGER UN PICTOGRAMME : remplacez le contenu entre apostrophes par un autre tracé SVG 24x24
   (sources gratuites de pictogrammes : lucide.dev ou tabler-icons.io -> bouton "Copy SVG" -> ne gardez que
   les <path>, <circle>, <rect> à l'intérieur du <svg>).
 POUR AJOUTER UN PICTOGRAMME : ajoutez une ligne  monnom:'<path d="..."/>'  puis utilisez icoSVG('monnom').
 POUR UN PICTOGRAMME DIFFERENT SUR UNE RUBRIQUE : changez simplement le dessin de la clé correspondante.
*/
const ICO={
 depan:'<path d="M12 3L2.5 20h19z"/><path d="M12 10v4.5M12 17.4h.01"/>',
 custom:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>',
 bottle:'<path d="M10 2h4v4c0 1.2 2 2 2 4.5V20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9.5C8 8 10 7.2 10 6z"/><path d="M8 14h8"/>',
 tutos:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
 constructeur:'<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
 consommables:'<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
 presentation:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 12l3-3 3 2 4-4"/>',
 flowsheet:'<rect x="3" y="3" width="6" height="5" rx="1"/><rect x="15" y="9.5" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><path d="M9 5.5h3v7h3M12 12.5v6H9"/>',
 glossaire:'<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M8 8h7M8 12h5"/>',
 jeux:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
 quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 1 1 3.6 2.4c-.7.4-1.1 1-1.1 1.8M12 17h.01"/>',
 link:'<circle cx="5" cy="7" r="2.2"/><circle cx="19" cy="17" r="2.2"/><path d="M7.2 7.6C13 8 11 16 16.8 16.4"/><circle cx="5" cy="17" r="2.2"/><circle cx="19" cy="7" r="2.2"/><path d="M7.2 16.4C13 16 11 8 16.8 7.6"/>',
 vf:'<path d="M3 12l4 4 7-8"/><path d="M16 8l5 5M21 8l-5 5"/>',
 order:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'
};
/*
 icoSVG('cle') = construit le SVG complet à partir de la liste ICO (si la clé n'existe pas : la bouteille).
 PH_SVG = le pictogramme "bouteille" affiché quand un tutoriel n'a pas de photo.
 coverOf(t) = quelle image utiliser sur la carte : 1) la couverture choisie, sinon 2) la première photo
              d'étape, sinon rien (=> on affiche le pictogramme).
*/
const PEN='<svg class="pen" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>';
const icoSVG=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]||ICO.bottle}</svg>`;
const PH_SVG=icoSVG('bottle');
const coverOf=t=>t.cover||((t.steps||[]).find(s=>s.img)||{}).img||'';
/*
 cardHTML(t) = le HTML d'UNE carte de tutoriel : bandeau illustré (.cover), étiquettes catégorie/statut, titre
 (avec "Verrouillé" si la classe de l'utilisateur est trop basse), puis machine / durée / niveau / nombre d'étapes.
*/
function cardHTML(t){
  const cp=coverOf(t), cv=cp||illTuto(t), fa=t.cover?frameAttrs(t.coverFit,t.coverPos,t.coverZoom):{cls:cp?'':' fill',style:''};
  return `<div class="card tcard ${isLocked(t)?'locked':''}" onclick="openTuto('${t.id}')">
    <div class="cover${fa.cls}" style="${fa.style}">${cv?`<img src="${imgUrl(cv)}" alt="" loading="lazy">`:PH_SVG}</div>
    <div class="row" style="justify-content:space-between"><span class="tag">${esc(catL(t.category))}</span><span class="tag ${esc(t.status)}">${esc(statusL(t.status))}</span></div>
    ${isDone(t.id)?`<div><span class="tag valide">${esc(T('done_on'))} ${esc(fmtDate(doneDate(t.id)))}</span></div>`:''}
    ${rewardTxt(t)||tEn(t).length?`<div class="row" style="gap:6px">${tEn(t).length?`<span class="tag loto">${L('Consignation','Lockout')}</span>`:''}${rewardTxt(t)?`<span class="tag">${esc(rewardTxt(t))}</span>`:''}</div>`:''}
    <h3>${isLocked(t)?`<span class="tag">${esc(T('locked_tag'))}</span> `:''}${esc(t.title)}</h3>
    <div class="meta"><span>${esc(machineL(t.machine))}</span><span>${esc(t.duration)} ${T('min')}</span><span>${esc(levelL(t.level))}</span><span>${T('steps_n',(t.steps||[]).length)}</span></div>
  </div>`;
}
/*
 setCat(i) : clic sur une pastille de catégorie ; i = -1 pour "Toutes".
*/
function setCat(i){ state.cat = i<0?'':CATS[i]; renderList(); }

/*
 LECTURE D'UN TUTORIEL : page avec couverture, sécurité (encadré rouge), matériel, barre de progression
 et étapes à cocher. Les cases cochées sont gardées en mémoire (state.done) le temps de la session.
 Quand toutes les étapes de la formation obligatoire sont cochées => validateTraining() débloque la classe 1.
*/
/* ---------- LECTURE ---------- */
/*
 ===================== TUTO GUIDÉ (étape par étape) =====================
 On ne voit qu'UNE étape à la fois (texte + avertissement + photo + vidéo).
   - Si l'étape a une question : il faut choisir la bonne réponse pour la valider.
   - Sinon : bouton "J'ai réalisé cette étape".
 L'étape 2 ne peut PAS être validée avant la 1 (idem pour les suivantes) : les pastilles numérotées des étapes
 pas encore accessibles sont grisées, et gValidate() refuse aussi si on essaie de forcer.
 À la dernière étape validée : finishTuto() enregistre le tuto comme réalisé et applique la récompense (voir giveReward).
 state.done[id] = étapes validées (gardées sur l'appareil, sans limite de temps, par confort.js) ; state.cur[id] = étape affichée.
*/
const firstTodo=(id,n)=>{ const d=state.done[id]||[]; let i=0; while(i<n&&d[i]) i++; return i; };
function ytId(u){ const m=/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/.exec(u||''); return m?m[1]:''; }
/* ===================== INFOS DE SÉCURITÉ D'UN TUTO =====================
 ENERGIES = énergies à consigner avant d'intervenir (consignation / LOTO). Sur un trieur optique verre : l'électricité,
 l'air comprimé des buses d'éjection, les parties en mouvement (tapis, vibreur) et le verre stocké en trémie (gravité).
 PPE = équipements de protection individuelle (EPI) à porter.
 MODIFIABLE : ajoutez / retirez des lignes [code, texte français, texte anglais]. Ne changez pas le code d'une ligne existante
 (il est enregistré dans les tutos). */
const ENERGIES=[
 ['elec','Électrique','Electrical'],
 ['pneu','Pneumatique (air comprimé)','Pneumatic (compressed air)'],
 ['meca','Mécanique (pièces en mouvement)','Mechanical (moving parts)'],
 ['grav','Gravité (verre en trémie, charges suspendues)','Gravity (cullet in hopper, suspended loads)'],
 ['hydr','Hydraulique','Hydraulic'],
 ['therm','Thermique (surfaces chaudes)','Thermal (hot surfaces)']];
const PPE=[
 ['lunettes','Lunettes de protection','Safety glasses'],
 ['gants','Gants anti-coupure','Cut-resistant gloves'],
 ['chaussures','Chaussures de sécurité','Safety shoes'],
 ['auditif','Protection auditive','Hearing protection'],
 ['masque','Masque anti-poussière (silice)','Dust mask (silica)'],
 ['casque','Casque','Hard hat'],
 ['gilet','Gilet haute visibilité','Hi-vis vest'],
 ['harnais','Harnais (travail en hauteur)','Harness (work at height)']];
const lblOf=(list,k)=>{ const x=list.find(e=>e[0]===k); return x?L(x[1],x[2]):k; };
const tEn=t=>(t.energies||[]).filter(k=>ENERGIES.some(e=>e[0]===k));
const tPpe=t=>(t.ppe||[]).filter(k=>PPE.some(e=>e[0]===k));
// ligne "Version 3 · mise à jour le 24/11/2026 · par X"
function tVersion(t){
  const p=[L('Version','Version')+' '+(t.rev||1)];
  if(t.updated) p.push(L('mise à jour le ','updated ')+fmtDate(t.updated));
  if(t.author) p.push(L('par ','by ')+t.author);
  if(t.status==='valide'&&t.validatedBy) p.push(L('validé par ','validated by ')+t.validatedBy+(t.validatedAt?L(' le ',' on ')+fmtDate(t.validatedAt):''));
  return p.join(' · ');
}
/* ===================== VALIDATION DES TUTOS =====================
 Circuit : Brouillon -> À valider -> Validé. Seul un référent / administrateur (classes 3 et 4) valide, avec le bouton
 « Valider ce tuto » en haut du tuto : son nom et la date sont enregistrés (validatedBy / validatedAt / validatedRev).
 Idéalement, ce n'est pas l'auteur qui valide (principe des « 4 yeux ») : l'appli le rappelle.
 Un tuto validé puis MODIFIÉ repasse automatiquement « À valider » (voir saveDraft).
 Tant qu'un tuto n'est pas validé, un bandeau prévient les techniciens. Option (Paramètres > Validation des tutos) :
 cacher complètement les tutos non validés aux classes 0 à 2. */
async function validateTuto(id){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  const t=tutos.find(x=>x.id===id); if(!t) return;
  if(!(t.steps||[]).length){ toast(L('Un tuto sans étape ne peut pas être validé','A tutorial without steps cannot be validated')); return; }
  const me=settings.name||settings.id||'';
  const msg=(t.author&&t.author===me)
    ?L('Vous êtes l’auteur de ce tuto. Idéalement, un autre référent le valide. Valider quand même ?','You wrote this tutorial. Ideally another referent validates it. Validate anyway?')
    :L('Valider ce tuto ? Vous confirmez l’avoir relu et que la procédure est correcte et sûre.','Validate this tutorial? You confirm you reviewed it and the procedure is correct and safe.');
  if(!(await askOk(msg))) return;
  Object.assign(t,{status:'valide',validatedBy:me,validatedAt:Date.now(),validatedRev:t.rev||1});
  save(); toast(L('Tuto validé','Tutorial validated')); openTuto(id,state.cur&&state.cur[id]);
}
function valHTML(id,t){
  if(t.status==='valide') return '';
  return `<div class="box valbox"><b>${L('Tuto pas encore validé par un référent.','Tutorial not yet validated by a referent.')}</b> ${L('En cas de doute, demandez avant d’intervenir.','If in doubt, ask before working.')}
    ${canEditTutos()&&(t.steps||[]).length?`<div style="margin-top:8px"><button class="primary small" onclick="validateTuto('${id}')">✓ ${L('Valider ce tuto','Validate this tutorial')}</button></div>`:''}</div>`;
}
function safetyHTML(t){
  const en=tEn(t), pp=tPpe(t);
  return (en.length?`<div class="box danger"><b>${L('Consignation obligatoire','Lockout required')}</b> — ${L('énergies à couper, condamner et vérifier','energies to isolate, lock and verify')} :<div class="sfcs">${en.map(k=>`<span class="sfc en">${esc(lblOf(ENERGIES,k))}</span>`).join('')}</div></div>`:'')+
    (pp.length?`<div class="ppebox"><b>${L('EPI obligatoires','Required PPE')}</b><div class="sfcs">${pp.map(k=>`<span class="sfc ppe">${esc(lblOf(PPE,k))}</span>`).join('')}</div></div>`:'')+
    ((t.safety&&t.safety.length)?`<div class="box danger"><b>${esc(T('safety'))}</b><ul>${t.safety.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'')+
    ((t.tools&&t.tools.length)?`<div class="toolbox"><b>${esc(T('tools'))}</b><ul>${t.tools.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'');
}
/* « AVANT DE COMMENCER » : avant la 1re étape, la personne coche les consignes de sécurité, confirme les EPI et la consignation.
   Le bouton Commencer ne s'active qu'une fois tout coché. Pas affiché si le tuto a déjà été réalisé ou commencé. */
const needPre=(id,t)=>!(state.pre||{})[id]&&!isDone(id)&&(!(state.done[id]||[]).some(Boolean)||!!(state.rst||{})[id])&&!!(tEn(t).length||tPpe(t).length||(t.safety||[]).length);
function preHTML(id,t){
  const en=tEn(t), pp=tPpe(t), it=[];
  (t.safety||[]).forEach(x=>it.push(x));
  if(pp.length) it.push(L('Je porte mes EPI : ','I am wearing my PPE: ')+pp.map(k=>lblOf(PPE,k).toLowerCase()).join(', '));
  if(en.length) it.push(L('Les énergies sont consignées (coupées, cadenassées) et l’absence d’énergie est vérifiée : ','Energies are locked out (isolated, padlocked) and zero energy is verified: ')+en.map(k=>lblOf(ENERGIES,k).toLowerCase()).join(', '));
  const nd=(state.done[id]||[]).filter(Boolean).length;   // tuto repris après fermeture de l'appli : on revérifie la sécurité
  return `<div class="pre"><h3>${nd?L('Avant de reprendre','Before you resume'):L('Avant de commencer','Before you start')}</h3>${nd?`<p><b>${L(`${nd} étape${nd>1?'s':''} déjà validée${nd>1?'s':''}.`,`${nd} step${nd>1?'s':''} already done.`)}</b> ${L('L’appli a été fermée entre-temps : revérifiez la sécurité avant de continuer.','The app was closed in between: check safety again before going on.')}</p>`:''}
    <p class="meta">${L('Cochez chaque point. En cas de doute : on s’arrête et on appelle le référent.','Tick each item. If in doubt: stop and call the referent.')}</p>
    ${it.map(x=>`<label class="prechk"><input type="checkbox" onchange="preUpd()"> <span>${esc(x)}</span></label>`).join('')}
    ${(t.tools&&t.tools.length)?`<p class="meta" style="margin-top:10px">${L('Matériel à préparer','Tools to prepare')} : ${esc(t.tools.join(' · '))}</p>`:''}
    <button class="primary" id="preGo" disabled onclick="preStart('${id}')">${nd?L('Reprendre l’intervention','Resume the job'):L('Commencer l’intervention','Start the job')} →</button></div>`;
}
function preUpd(){ const b=$('preGo'); if(b) b.disabled=[...document.querySelectorAll('.prechk input')].some(c=>!c.checked); }
function preStart(id){ state.pre=state.pre||{}; state.pre[id]=true; tuStart(id); const inf=document.querySelector('.tuinfo'); if(inf) inf.open=false; renderGStep(id); const b=$('gbox'); if(b&&b.scrollIntoView) b.scrollIntoView({block:'start'}); }
/* version imprimable : fiche d'intervention à emporter (cases à cocher, contrôles, signature) */
function printHTML(t){
  const S=t.steps||[];
  return `<div class="pinfo"><b>${esc(t.title)}</b><br>${esc(machineL(t.machine))} · ${esc(t.duration)} ${T('min')} · ${esc(tVersion(t))}</div>
    ${safetyHTML(t)}
    ${S.map((s,i)=>`<div class="step pstep"><div class="pbox"></div><div class="num">${i+1}</div><div class="body"><div class="txt">${esc(s.text).replace(/\n/g,'<br>')}</div>${s.warn?`<div class="box danger">${esc(s.warn)}</div>`:''}${s.check?`<div class="box ok">${L('Contrôle','Check')} : ${esc(s.check)}</div>`:''}${(s.q&&s.opts&&s.opts.length)?`<div class="pq"><b>${L('Question','Question')} :</b> ${esc(s.q)}<div class="pqo">${s.opts.map(o=>`<span><i></i>${esc(o)}</span>`).join('')}</div></div>`:''}${s.img?`<img src="${imgUrl(s.img)}" alt="">`:''}</div></div>`).join('')}
    <table class="psign"><tr><td>${L('Réalisé par','Done by')}</td><td>${L('Date','Date')}</td><td>${L('Remise en service par','Restarted by')}</td><td>${L('Signature','Signature')}</td></tr><tr><td></td><td></td><td></td><td></td></tr></table>
    <p class="meta">${L('Remarques','Remarks')} :</p><div class="plines"></div>`;
}
function openTuto(id,at){
  const raw=tutos.find(x=>x.id===id); if(!raw) return;
  const t=view(raw), S=t.steps||[], n=S.length;
  state.view='view'; state.id=id; state.section='tutos'; buildNav();
  if(isLocked(raw)) return renderLocked(raw,t);
  if(!tutoVisible(raw)){ toast(L('Ce tuto n’est pas encore validé par un référent','This tutorial is not validated by a referent yet')); return renderList(); }
  if(!state.done[id]) state.done[id]= isDone(id) ? S.map(()=>true) : [];
  state.cur=state.cur||{}; state.msg=state.msg||{}; state.msg[id]='';
  const ft=firstTodo(id,n);
  state.cur[id]=Math.max(0,Math.min(at===undefined?(ft>=n?0:ft):at, ft, n-1));
  $('filters').classList.add('hidden');
  const rw=rewardTxt(t), rm=rmList(id), sf=safetyHTML(t);
  const started=(state.done[id]||[]).some(Boolean)||!!(state.pre||{})[id];
  $('app').innerHTML = `
    <div class="tbar noprint">
      <button class="tbq" onclick="tuQuit()" aria-label="${L('Quitter le tuto','Leave the tutorial')}">✕<span class="tbl"> ${L('Quitter','Leave')}</span></button>
      <div class="tbt"><b>${esc(t.title)}</b><span><span id="pct"></span><span id="tbTime"></span></span></div>
      <div class="tbr">
        <button onclick="tuFont(-1)" aria-label="${L('Texte plus petit','Smaller text')}">A−</button><button onclick="tuFont(1)" aria-label="${L('Texte plus grand','Larger text')}">A+</button>
        <button id="tbFs" class="tbw" onclick="tuFs()">${L('Plein écran','Full screen')}</button>
        <button class="tbw" onclick="window.print()">${esc(T('print'))}</button>
        ${canEditTutos()?`<button onclick="editTuto('${id}')">${esc(T('edit'))}</button>`:''}
      </div>
      <div class="tbprog"><div id="bar"></div></div>
    </div>
    <div class="tugrid">
    <div class="tuside">
    <div class="panel noprint tuhd">
      ${bigCover(t)}
      <div class="row"><span class="tag">${esc(catL(t.category))}</span><span class="tag ${esc(t.status)}">${esc(statusL(t.status))}</span>${rw?`<span class="tag" style="color:var(--accent);border-color:var(--accent)">${esc(rw)}</span>`:''}</div>
      <h2>${esc(t.title)}</h2>
      <div class="meta">${GENERIC_M.includes(machineL(t.machine))?`<span>${esc(machineL(t.machine))}</span>`:`<a href="#" class="mlink" onclick="event.preventDefault();renderMachine(this.dataset.m)" data-m="${esc(machineL(t.machine))}">${esc(machineL(t.machine))}</a>`}<span>${esc(t.duration)} ${T('min')}</span><span>${esc(levelL(t.level))}</span><span>${T('steps_n',n)}</span></div>
      <div class="meta tver">${esc(tVersion(t))}</div>
      ${valHTML(id,t)}
      ${sf?`<details class="tuinfo" ${started?'':'open'}><summary>${L('Sécurité, EPI et matériel','Safety, PPE and tools')}</summary>${sf}</details>`:''}
      ${canEditTutos()?logTutoHTML(id):''}
      ${canEditTutos()&&rm.length?`<div class="box"><b>${L(`${rm.length} remarque${rm.length>1?'s':''} à traiter`,`${rm.length} remark${rm.length>1?'s':''} to review`)}</b>${rm.map((r,k)=>`<div class="rmk"><span>${r.step?L('Étape ','Step ')+r.step+' · ':''}${esc(r.text)} <span class="meta">— ${esc(r.by)}, ${esc(fmtDate(r.at))}</span></span><button class="small" onclick="rmDone('${id}',${k})">${L('Traitée','Done')}</button></div>`).join('')}</div>`:''}
    </div>
    <details class="panel noprint rmform"><summary>${L('Signaler un problème sur ce tuto','Report a problem with this tutorial')}</summary>
      <p class="meta">${L('Étape fausse ou dépassée, outil manquant, photo à refaire… Le référent verra votre remarque en ouvrant ce tuto.','Wrong or outdated step, missing tool, photo to redo… The referent will see your remark when opening this tutorial.')}</p>
      <select id="rmStep" style="width:auto"><option value="">${L('Tout le tuto','Whole tutorial')}</option>${S.map((_,i)=>`<option value="${i+1}">${L('Étape','Step')} ${i+1}</option>`).join('')}</select>
      <textarea id="rmTxt" placeholder="${esc(L('Décrivez le problème','Describe the problem'))}"></textarea>
      <button class="primary" onclick="rmAdd('${id}')">${L('Envoyer la remarque','Send remark')}</button>
    </details>
    </div>
    <div class="panel noprint tumain">
      ${isDone(id)?`<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="tag valide">${esc(T('done_on'))} ${esc(fmtDate(doneDate(id)))}</span><button class="small" onclick="redoTuto('${id}')">${esc(T('redo'))}</button></div>`:''}
      <div id="gbox"></div>
    </div>
    </div>
    <div class="printonly">${printHTML(t)}</div>`;
  renderGStep(id);
  window.scrollTo(0,0);
  tuEnter(id);
}
/* ===================== MODE INTERVENTION (tuto en pleine page) =====================
 Quand un tuto est ouvert, la page entière lui est réservée : bandeau, barre d'outils et menu sont masqués (classe body.tfocus),
 une barre en haut donne : Quitter, le titre, l'étape en cours, le temps passé, la taille du texte (A− / A+), le plein écran
 (sur les navigateurs qui le permettent), Imprimer et Modifier. Sur grand écran : infos de sécurité à gauche, étape à droite.
 L'écran ne se met pas en veille pendant le tuto (Wake Lock, si le navigateur le permet).
 La classe tfocus est retirée automatiquement dès qu'une autre page s'affiche (observateur sur #app). */
const TSKEY='sibelco_tsize';
let wakeLk=null, tuTimer=null;
function tuQuit(){ if(document.fullscreenElement&&document.exitFullscreen) document.exitFullscreen().catch(()=>{}); renderList(); }
function tuFont(d){ let v=0; try{ v=+localStorage.getItem(TSKEY)||0; }catch(e){} v=Math.max(-1,Math.min(3,v+d)); try{ localStorage.setItem(TSKEY,v); }catch(e){} document.body.dataset.ts=v; }
function tuFs(){ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); else if(document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); }
async function wakeOn(){ try{ if('wakeLock' in navigator&&!wakeLk&&document.visibilityState==='visible'){ wakeLk=await navigator.wakeLock.request('screen'); wakeLk.addEventListener('release',()=>{ wakeLk=null; }); } }catch(e){} }
function wakeOff(){ try{ if(wakeLk) wakeLk.release(); }catch(e){} wakeLk=null; }
// temps passé sur le tuto (depuis le début de l'intervention), affiché dans la barre du haut
function tuTime(){ const el=$('tbTime'), t0=(state.t0||{})[state.id]; if(!el) return; el.textContent=t0?' · '+Math.max(1,Math.round((Date.now()-t0)/60000))+' min':''; }
function tuEnter(id){
  try{ document.body.dataset.ts=+localStorage.getItem(TSKEY)||0; }catch(e){}
  const fs=$('tbFs'); if(fs&&!document.fullscreenEnabled) fs.remove();
  document.body.classList.add('tfocus'); wakeOn(); tuTime();
  clearInterval(tuTimer); tuTimer=setInterval(tuTime,20000);
}
function tuStart(id){ state.t0=state.t0||{}; if(!state.t0[id]) state.t0[id]=Date.now(); tuTime(); }
new MutationObserver(()=>{
  if(document.querySelector('#app > .tbar')) return;
  if(document.body.classList.contains('tfocus')){ document.body.classList.remove('tfocus'); wakeOff(); clearInterval(tuTimer); if(document.fullscreenElement&&document.exitFullscreen) document.exitFullscreen().catch(()=>{}); }
}).observe($('app'),{childList:true});
document.addEventListener('visibilitychange',()=>{ if(document.body.classList.contains('tfocus')) wakeOn(); });
/* REMARQUES sur un tuto (bouton « Signaler un problème ») : gardées sur l'appareil (clé RMKEY, incluses dans la sauvegarde complète,
   PAS dans donnees.json car elles contiennent des noms). Le référent les voit en haut du tuto et les marque « Traitée ». */
const RMKEY='sibelco_remarks_v1';
const rmAll=()=>{ try{ return JSON.parse(localStorage.getItem(RMKEY))||{}; }catch(e){ return {}; } };
const rmList=id=>rmAll()[id]||[];
function rmSave(o){ try{ localStorage.setItem(RMKEY,JSON.stringify(o)); }catch(e){ toast(T('storage_full')); } try{ bkSchedule(); }catch(e){} }
function rmAdd(id){
  const tx=($('rmTxt').value||'').trim(); if(!tx){ toast(L('Décrivez le problème','Describe the problem')); return; }
  const o=rmAll(); (o[id]=o[id]||[]).push({text:tx.slice(0,1000),step:+$('rmStep').value||0,by:settings.name||settings.id||'?',at:Date.now()}); rmSave(o);
  $('rmTxt').value=''; $('rmStep').value=''; document.querySelector('.rmform').open=false; toast(L('Remarque enregistrée, merci','Remark saved, thank you'));
}
function rmDone(id,k){ const o=rmAll(); if(!o[id]) return; o[id].splice(k,1); if(!o[id].length) delete o[id]; rmSave(o); openTuto(id,state.cur[id]); }
/* média d'une étape : photo, vidéo (fichier gardé dans IndexedDB) ou lien (YouTube / .mp4) */
function mediaHTML(s){
  let h='';
  if(s.img) h+=`<img class="gmedia" src="${imgUrl(s.img)}" alt="">`;
  else if(illEtape(s)) h+=`<img class="gmedia illus" src="${illEtape(s)}" alt="">`+illLeg();
  if(s.video&&s.video.key) h+=`<video class="gmedia" id="gvid" controls playsinline preload="metadata"></video><div class="meta hidden" id="gvidko">${L('Vidéo indisponible sur cet appareil (les vidéos ne sont pas incluses dans l’export .json).','Video not available on this device (videos are not included in the .json export).')}</div>`;
  const u=(s.vurl||'').trim(), y=ytId(u);
  if(y) h+=`<iframe class="gmedia" style="width:100%;aspect-ratio:16/9;border:0" src="https://www.youtube-nocookie.com/embed/${y}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe>`;
  else if(/^https?:\/\//i.test(u)) h+=`<video class="gmedia" src="${esc(u)}" controls playsinline preload="metadata"></video>`;
  return h;
}
let gUrl=null;
/* UNE ÉTAPE À LA FOIS : numéro, consigne, avertissement, contrôle attendu, photo/vidéo, question éventuelle,
   puis un aperçu de l'étape suivante. Navigation : boutons, pastilles numérotées, flèches du clavier (← →, Entrée pour valider)
   ou glisser le doigt vers la gauche / la droite sur téléphone. Toucher une photo l'affiche en grand. */
function renderGStep(id){
  const box=$('gbox'); if(!box) return;
  const raw=tutos.find(x=>x.id===id), t=view(raw), S=t.steps||[], n=S.length, d=state.done[id]||[];
  const ft=firstTodo(id,n), i=state.cur[id]||0, fin=n>0&&ft>=n;
  const dn=d.filter(Boolean).length, p=n?Math.round(dn/n*100):0;
  $('bar').style.width=p+'%'; $('pct').textContent=T('prog',dn,n,p);
  if(!n){ box.innerHTML=`<div class="empty">${esc(T('no_steps'))}</div>`; return; }
  if(needPre(id,t)){ box.innerHTML=preHTML(id,t); return; }
  const s=S[i], ok=!!d[i], good=+s.ok||0, hasQ=!!(s.q&&(s.opts||[]).length>1), nx=S[i+1];
  const dots=S.map((_,k)=>`<button class="gdot ${d[k]?'done':''} ${k===i?'cur':''}" ${k>ft?'disabled':''} onclick="gGo('${id}',${k})" aria-label="${esc(T('step'))} ${k+1}">${d[k]&&k!==i?'✓':k+1}</button>`).join('');
  const q=hasQ?`<div class="gq"><b>${esc(s.q)}</b>${s.opts.map((o,k)=>`<label class="opt ${ok&&k===good?'good':''}"><input type="radio" name="gq" value="${k}" ${ok?'disabled':''} ${ok&&k===good?'checked':''}> ${esc(o)}</label>`).join('')}<div id="gbad" class="bad hidden">${L('Ce n’est pas la bonne réponse : relisez l’étape puis réessayez.','Not the right answer: re-read the step and try again.')}</div></div>`:'';
  const next= ok ? (i<n-1?`<button class="primary" onclick="gGo('${id}',${i+1})">${L('Étape suivante','Next step')} →</button>`:'')
                 : `<button class="primary" onclick="gValidate('${id}',${i})">${hasQ?L('Valider ma réponse','Check my answer'):(s.check?L('Fait et contrôlé','Done and checked'):L('Étape faite','Step done'))} ✓</button>`;
  box.innerHTML=`<div class="gnav">${dots}</div>
   <div class="gstep" id="gstep">
     <div class="ghd"><div class="num">${i+1}</div><b>${esc(T('step'))} ${i+1} / ${n}</b>${ok?`<span class="tag valide">${esc(T('step_done'))}</span>`:''}</div>
     <div class="gtxt">${esc(s.text).replace(/\n/g,'<br>')}</div>
     ${s.warn?`<div class="box danger">${esc(s.warn)}</div>`:''}
     ${s.check?`<div class="box ok"><b>${L('À contrôler','To check')} :</b> ${esc(s.check)}</div>`:''}
     ${mediaHTML(s)}
     ${q}
     <div class="gbtns"><button onclick="gGo('${id}',${i-1})" ${i===0?'disabled':''}>← ${L('Précédent','Previous')}</button>${next}</div>
     ${nx&&!fin?`<div class="gnext"><span>${L('Ensuite','Next')} :</span> ${esc(String(nx.text||'').split('\n')[0].slice(0,110))}${String(nx.text||'').length>110?'…':''}</div>`:''}
   </div>
   ${fin?`<div class="gfin"><b>${esc(T('finished'))}</b>${state.msg[id]?`<p>${esc(state.msg[id])}</p>`:''}
     <p class="meta">${L('Pensez à retirer la consignation et à vérifier le bon fonctionnement avant de remettre la machine en service.','Remember to remove the lockout and check correct operation before restarting the machine.')}</p>
     <div class="row"><button class="primary" onclick="renderList()">${L('Retour aux tutos','Back to tutorials')}</button><button onclick="document.querySelector('.rmform').open=true;document.querySelector('.rmform').scrollIntoView({block:'center'})">${L('Signaler un problème','Report a problem')}</button></div></div>`:''}`;
  if(s.video&&s.video.key) idbGet(s.video.key).then(blob=>{
    const v=$('gvid'); if(!v) return;
    if(blob){ if(gUrl) URL.revokeObjectURL(gUrl); gUrl=URL.createObjectURL(blob); v.src=gUrl; }
    else { v.classList.add('hidden'); const k=$('gvidko'); if(k) k.classList.remove('hidden'); }
  }).catch(()=>{});
}
/* aller à une étape : seulement jusqu'à la première étape pas encore validée */
function gGo(id,k){
  const n=((tutos.find(x=>x.id===id)||{}).steps||[]).length, ft=firstTodo(id,n);
  if(k<0||k>Math.min(ft,n-1)) return;
  state.cur[id]=k; renderGStep(id);
  const b=$('gbox'); if(b&&b.getBoundingClientRect().top<64) b.scrollIntoView({block:'start'});   // remonte seulement si le haut de l'étape est caché (sous la barre du haut)
}
/* clavier et glisser du doigt pendant la lecture d'un tuto */
function gKey(dir){
  if(state.view!=='view'||!$('gstep')) return;
  const id=state.id, n=((tutos.find(x=>x.id===id)||{}).steps||[]).length, i=state.cur[id]||0, d=state.done[id]||[];
  if(dir<0) gGo(id,i-1);
  else if(d[i]) gGo(id,i+1);
  else if(!document.querySelector('#gstep .gq')) gValidate(id,i);
}
document.addEventListener('keydown',e=>{
  if(state.view!=='view'||e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); gKey(1); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); gKey(-1); }
});
(function(){
  let x0=null,y0=null;
  document.addEventListener('touchstart',e=>{ const g=e.target.closest&&e.target.closest('#gstep'); x0=g?e.touches[0].clientX:null; y0=g?e.touches[0].clientY:null; },{passive:true});
  document.addEventListener('touchend',e=>{ if(x0===null) return; const dx=e.changedTouches[0].clientX-x0, dy=e.changedTouches[0].clientY-y0; x0=null;
    if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5){ const id=state.id, i=state.cur[id]||0; if(dx<0){ if((state.done[id]||[])[i]) gGo(id,i+1); } else gGo(id,i-1); } },{passive:true});
})();
/* photo en grand : toucher une photo d'étape ou de couverture */
document.addEventListener('click',e=>{
  const im=e.target.closest&&e.target.closest('#gstep img.gmedia, .tuhd img.tcover'); if(im) zoomImg(im.src);
});
function zoomImg(src){
  const o=document.createElement("div"); o.className="zoomov noprint"; o.innerHTML=`<img alt=""><button class="zoomx" aria-label="${L("Fermer","Close")}">×</button>`; o.querySelector("img").src=src;
  const close=()=>{ o.remove(); document.removeEventListener('keydown',k); };
  const k=ev=>{ if(ev.key==='Escape') close(); };
  o.addEventListener('click',close); document.addEventListener('keydown',k); document.body.appendChild(o);
}
/* valider l'étape i : refusé si l'étape précédente n'est pas validée ; si question : il faut la bonne réponse */
function gValidate(id,i){
  const t=view(tutos.find(x=>x.id===id)), S=t.steps||[], n=S.length;
  if(!state.done[id]) state.done[id]=[];
  const d=state.done[id];
  if(firstTodo(id,n)<i){ toast(L('Validez d’abord l’étape précédente','Validate the previous step first')); return; }
  const s=S[i];
  if(s.q&&(s.opts||[]).length>1){
    const r=document.querySelector('input[name=gq]:checked');
    if(!r){ toast(L('Choisissez une réponse','Pick an answer')); return; }
    if(+r.value!==(+s.ok||0)){
      const bad=$('gbad'); if(bad) bad.classList.remove('hidden');
      document.querySelectorAll('.gq label.opt').forEach(l=>l.classList.remove('ko')); r.closest('label').classList.add('ko');
      return;
    }
  }
  d[i]=true; tuStart(id);
  if(firstTodo(id,n)>=n) finishTuto(id); else state.cur[id]=i+1;
  renderGStep(id);
}
/* tuto terminé : enregistré comme réalisé ; la récompense n'est donnée qu'à la 1re réussite (voir giveReward) */
function finishTuto(id){
  const t=tutos.find(x=>x.id===id), first=!isDone(id);
  markDone(id);
  const msg=giveReward(t,first);
  logInterv(t,id); if(state.t0) delete state.t0[id];
  if(t.mandatory&&(first||!settings.trained)){ settings.chosen=true; settings.trained=Date.now(); saveSettings(); }
  state.msg[id]=msg; buildNav();
  toast(msg||T('validated_toast'));
}

/*
 EDITION : on travaille sur une COPIE (state.draft). Rien n'est enregistré tant qu'on n'a pas cliqué sur
 "Enregistrer" (saveDraft). "Annuler" jette la copie.
*/
/* ---------- ÉDITION ---------- */
function blankTuto(){
  return {id:uid(),title:'',cover:'',machine:'',category:CATS[1],level:'Facile',duration:30,tools:[],safety:[],energies:[],ppe:['lunettes','gants','chaussures'],steps:[newStep()],reward:normReward(null),status:'brouillon',updated:Date.now()};
}
const newStep=()=>({text:'',warn:'',check:'',img:'',video:null,vurl:'',q:'',opts:[],ok:0});
/* vidéos ajoutées / retirées pendant l'édition : supprimées d'IndexedDB à l'enregistrement (retirées) ou à l'annulation (ajoutées) */
const vt=()=>(state.vtmp=state.vtmp||{add:[],del:[]});
function newTuto(){ if(!canEditTutos()){ toast(T('need_cls3')); return; } state.draft=blankTuto(); state.isNew=true; state.vtmp={add:[],del:[]}; renderEditor(); }
function editTuto(id){ if(!canEditTutos()){ toast(T('need_cls3')); return; } state.draft=JSON.parse(JSON.stringify(view(tutos.find(t=>t.id===id)))); state.draft.reward=normReward(rewardOf(state.draft)); state.isNew=false; state.vtmp={add:[],del:[]}; renderEditor(); }
function renderEditor(){
  state.view='edit';
  $('filters').classList.add('hidden');
  const d=state.draft;
  const opt=(arr,v,lab)=>arr.map(x=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(lab(x))}</option>`).join('');
  $('app').innerHTML=`
   <div class="row noprint" style="margin:12px 0;justify-content:space-between">
     <button onclick="cancelEdit()">${esc(T('cancel'))}</button>
     <div class="row">
       ${state.isNew?'':`<button class="danger" onclick="delTuto()">${esc(T('delete'))}</button>`}
       <button class="primary" onclick="saveDraft()">${esc(T('save'))}</button>
     </div>
   </div>
   <div class="panel">
     <h2 style="margin-top:0">${esc(state.isNew?T('new_title'):T('edit_title'))}</h2>
     <label>${esc(T('f_title'))}</label><input value="${esc(d.title)}" oninput="state.draft.title=this.value" placeholder="${esc(T('ph_title'))}">
     <div id="coverEd">${coverEdHTML()}</div>
     <div class="row" style="align-items:flex-start">
       <div style="flex:1;min-width:200px"><label>${esc(T('f_machine'))}</label><input list="ml" value="${esc(d.machine)}" oninput="state.draft.machine=this.value" placeholder="${esc(T('ph_machine'))}"><datalist id="ml">${machines().map(m=>`<option value="${esc(m)}">`).join('')}</datalist></div>
       <div style="flex:1;min-width:160px"><label>${esc(T('f_cat'))}</label><select onchange="state.draft.category=this.value">${opt(CATS,d.category,catL)}</select></div>
       <div style="flex:1;min-width:140px"><label>${esc(T('f_level'))}</label><select onchange="state.draft.level=this.value">${opt(LEVELS,d.level,levelL)}</select></div>
       <div style="flex:1;min-width:120px"><label>${esc(T('f_duration'))}</label><input type="number" min="1" value="${esc(d.duration)}" oninput="state.draft.duration=this.value"></div>
       <div style="flex:1;min-width:140px"><label>${esc(T('f_status'))}</label><select onchange="state.draft.status=this.value">${opt(Object.keys(STATUS_L.fr),d.status,statusL)}</select></div>
     </div>
     <label>${esc(T('f_safety'))}</label>
     <textarea oninput="state.draft.safety=lines(this.value)">${esc((d.safety||[]).join('\n'))}</textarea>
     <label>${esc(T('f_tools'))}</label>
     <textarea oninput="state.draft.tools=lines(this.value)">${esc((d.tools||[]).join('\n'))}</textarea>
     <label>${L('Énergies à consigner avant d’intervenir (consignation / LOTO)','Energies to lock out before working (LOTO)')}</label>
     <div class="ckgrid">${ENERGIES.map(([k])=>`<label><input type="checkbox" ${(d.energies||[]).includes(k)?'checked':''} onchange="edToggle('energies','${k}',this.checked)"> ${esc(lblOf(ENERGIES,k))}</label>`).join('')}</div>
     <label>${L('EPI obligatoires','Required PPE')}</label>
     <div class="ckgrid">${PPE.map(([k])=>`<label><input type="checkbox" ${(d.ppe||[]).includes(k)?'checked':''} onchange="edToggle('ppe','${k}',this.checked)"> ${esc(lblOf(PPE,k))}</label>`).join('')}</div>
     <label>${L('Récompense à la 1re réussite du tuto (progression de classe)','Reward on first completion (class progression)')}</label>
     <div class="row" id="rwEd">${rwEdHTML()}</div>
     <p class="meta" style="margin:6px 0 0">${L('Seules les classes 1 et 2 s’obtiennent par les tutos ; les classes 3 et 4 restent données par un administrateur.','Only classes 1 and 2 are earned through tutorials; classes 3 and 4 are still granted by an administrator.')}</p>
   </div>
   <div class="panel">
     <div class="row" style="justify-content:space-between"><b>${esc(T('steps'))}</b><button onclick="addStep()">${esc(T('add_step'))}</button></div>
     <div id="stepsEd"></div>
   </div>`;
  renderStepsEditor();
  window.scrollTo(0,0);
}
/*
 lines(texte) = transforme un champ "une ligne par élément" en liste (lignes vides ignorées) : sécurité, matériel.
*/
const lines = v => v.split('\n').map(s=>s.trim()).filter(Boolean);
// coche / décoche une énergie ou un EPI dans le tuto en cours d'édition
function edToggle(f,k,on){ const a=state.draft[f]=(state.draft[f]||[]).filter(x=>x!==k); if(on) a.push(k); }
function rwEdHTML(){
  const r=state.draft.reward=normReward(state.draft.reward);
  const modes=[['none',L('Aucune','None')],['pct',L('Donne un pourcentage vers la classe suivante','Gives a % toward the next class')],['class',L('Fait passer directement à une classe','Promotes directly to a class')]];
  return `<select style="width:auto" onchange="setRwMode(this.value)">${modes.map(([v,l])=>`<option value="${v}" ${v===r.mode?'selected':''}>${esc(l)}</option>`).join('')}</select>`+
   (r.mode==='pct'?`<input type="number" min="1" max="100" style="width:90px" value="${r.pct}" oninput="state.draft.reward.pct=Math.max(1,Math.min(100,+this.value||1))"> %`:'')+
   (r.mode==='class'?`<select style="width:auto" onchange="state.draft.reward.cls=+this.value">${Array.from({length:MAXAUTO},(_,k)=>k+1).map(c=>`<option value="${c}" ${c===r.cls?'selected':''}>${esc(clsL(c))}</option>`).join('')}</select>`:'');
}
function setRwMode(m){ state.draft.reward.mode=m; $('rwEd').innerHTML=rwEdHTML(); }
function renderStepsEditor(){
  $('stepsEd').innerHTML = state.draft.steps.map((s,i)=>`
   <div class="edit-step" id="es${i}">
     <div class="row" style="justify-content:space-between"><b>${esc(T('step'))} ${i+1}</b>
       <div class="row">
         <button class="small" onclick="moveStep(${i},-1)" ${i===0?'disabled':''} aria-label="${L('Monter','Move up')}">↑</button>
         <button class="small" onclick="moveStep(${i},1)" ${i===state.draft.steps.length-1?'disabled':''} aria-label="${L('Descendre','Move down')}">↓</button>
         <button class="small" onclick="dupStep(${i})">${L('Dupliquer','Duplicate')}</button>
         <button class="small danger" onclick="delStep(${i})">${esc(T('remove'))}</button>
       </div></div>
     <label>${esc(T('f_instr'))}</label>
     <textarea oninput="state.draft.steps[${i}].text=this.value" placeholder="${esc(T('ph_instr'))}">${esc(s.text)}</textarea>
     <label>${esc(T('f_warn'))}</label>
     <input value="${esc(s.warn)}" oninput="state.draft.steps[${i}].warn=this.value">
     <label>${L('Contrôle attendu (facultatif) : ce qu’on doit constater pour valider l’étape','Expected check (optional): what must be observed to validate the step')}</label>
     <input value="${esc(s.check||'')}" oninput="state.draft.steps[${i}].check=this.value" placeholder="${esc(L('Ex : pression d’air à 0 bar au manomètre','e.g. air pressure at 0 bar on the gauge'))}">
     <label>${esc(T('f_photo'))}</label>
     <div class="row">
       <input type="file" accept="image/*" style="max-width:320px" onchange="addPhoto(${i},this)">
       ${s.img?`<button class="small danger" onclick="rmPhoto(${i})">${esc(T('rm_photo'))}</button>`:''}
     </div>
     ${s.img?`<img src="${imgUrl(s.img)}" alt="" style="max-width:220px;border-radius:8px;margin-top:8px">`:''}
     <details class="edmore" ${s.video||s.vurl||s.q?'open':''}><summary>${L('Vidéo et question de validation','Video and validation question')}${s.video||s.vurl||s.q?` <span class="meta">(${[s.video||s.vurl?L('vidéo','video'):'',s.q?L('question','question'):''].filter(Boolean).join(', ')})</span>`:''}</summary>
     <label>${L('Vidéo : fichier (40 Mo max, gardé sur cet appareil)','Video: file (40 MB max, kept on this device)')}</label>
     <div class="row">
       <input type="file" accept="video/*" style="max-width:320px" onchange="addVideo(${i},this)">
       ${s.video?`<span class="meta">${esc(s.video.name)}</span><button class="small danger" onclick="rmVideo(${i})">${esc(T('remove'))}</button>`:''}
     </div>
     <label>${L('ou lien vidéo (YouTube ou fichier .mp4 en ligne)','or video link (YouTube or online .mp4 file)')}</label>
     <input value="${esc(s.vurl||'')}" oninput="state.draft.steps[${i}].vurl=this.value.trim()" placeholder="https://…">
     <label>${L('Question pour valider l’étape (facultatif)','Question to validate the step (optional)')}</label>
     <input value="${esc(s.q||'')}" oninput="state.draft.steps[${i}].q=this.value" placeholder="${esc(L('Ex : Que faut-il faire avant d’ouvrir le capot ?','e.g. What must be done before opening the cover?'))}">
     <label>${L('Réponses possibles (une par ligne, 2 minimum)','Possible answers (one per line, min 2)')}</label>
     <textarea oninput="state.draft.steps[${i}].opts=lines(this.value)">${esc((s.opts||[]).join('\n'))}</textarea>
     <label>${L('N° de la bonne réponse (1 = la première ligne)','Number of the right answer (1 = first line)')}</label>
     <input type="number" min="1" style="width:100px" value="${(+s.ok||0)+1}" oninput="state.draft.steps[${i}].ok=Math.max(0,(+this.value||1)-1)">
     </details>
   </div>
   <button class="small edins" onclick="insStep(${i})">+ ${L('Insérer une étape ici','Insert a step here')}</button>`).join('');
}
function addStep(){ state.draft.steps.push(newStep()); renderStepsEditor(); edFocus(state.draft.steps.length-1); }
// insérer une étape vide après l'étape i / dupliquer l'étape i (la vidéo n'est pas dupliquée : un seul fichier par étape)
function insStep(i){ state.draft.steps.splice(i+1,0,newStep()); renderStepsEditor(); edFocus(i+1); }
function dupStep(i){ const c=JSON.parse(JSON.stringify(state.draft.steps[i])); c.video=null; state.draft.steps.splice(i+1,0,c); renderStepsEditor(); edFocus(i+1); }
function edFocus(i){ const e=$('es'+i); if(!e) return; e.scrollIntoView({block:'center'}); const ta=e.querySelector('textarea'); if(ta) ta.focus({preventScroll:true}); }
function delStep(i){ const s=state.draft.steps[i]; if(s&&s.video) vt().del.push(s.video.key); if(state.draft.steps.length<=1){ state.draft.steps=[newStep()]; } else state.draft.steps.splice(i,1); renderStepsEditor(); }
function moveStep(i,dir){ const a=state.draft.steps, j=i+dir; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; renderStepsEditor(); }
function rmPhoto(i){ state.draft.steps[i].img=''; renderStepsEditor(); }
/* vidéo d'étape : le fichier va dans IndexedDB (trop gros pour le localStorage) ; l'étape ne garde que {key,name,size} */
async function addVideo(i,inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  if(f.size>40*1024*1024){ toast(L('Vidéo trop lourde (40 Mo max)','Video too large (40 MB max)')); inp.value=''; return; }
  const s=state.draft.steps[i]; if(s.video) vt().del.push(s.video.key);
  const key='tv_'+uid();
  try{ await idbPut(key,f); }catch(e){ toast(T('storage_full')); return; }
  vt().add.push(key); s.video={key,name:f.name,size:f.size}; renderStepsEditor();
}
function rmVideo(i){ const s=state.draft.steps[i]; if(s.video) vt().del.push(s.video.key); s.video=null; renderStepsEditor(); }
/*
 ===================== ILLUSTRATIONS : LES PHOTOS AJOUTEES =====================
 readImg(fichier, tailleMax, qualité, callback)
 Quand vous choisissez une photo, elle n'est PAS envoyée quelque part : elle est
   1) lue dans le navigateur, 2) redessinée dans un <canvas> en plus petit (côté le plus long = tailleMax pixels),
   3) convertie en JPEG de qualité "q" (0.7 = 70 %), 4) transformée en texte base64 ("data:image/jpeg;base64,...")
   qui est enregistré DANS le tutoriel (champ cover ou steps[i].img).
 Réglages utilisés plus bas :
   photo d'étape  : readImg(f, 800, 0.7)   couverture : readImg(f, 720, 0.75)
 -> Plus la taille / la qualité sont grandes, plus l'image est belle MAIS plus le stockage se remplit vite
    (le navigateur limite le localStorage à environ 5 Mo).
 Le fond blanc (fillRect) évite que les PNG transparents deviennent noirs en JPEG.
*/
/* EXPLICATION SUPPLÉMENTAIRE : REDUCTION DES PHOTOS
 Une photo de téléphone pèse plusieurs Mo : elle saturerait le localStorage. readImg() la lit (FileReader), la redimensionne
 dans un canvas (côté max = max, qualité q) puis la renvoie en texte base64 via cb(). Résultat : quelques dizaines de Ko par photo.
*/
function readImg(f,max,q,cb){
  const r=new FileReader();
  r.onload=()=>{
    const im=new Image();
    im.onload=()=>{
      const k=Math.min(1,max/Math.max(im.width,im.height));
      const c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k);
      const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
      cb(c.toDataURL('image/jpeg',q));
    };
    im.onerror=()=>toast(L('Image illisible','Unreadable image'));
    im.src=r.result;
  };
  r.readAsDataURL(f);
}
/*
 addPhoto(i,input) : photo de l'étape numéro i.   addCover(input) : image de couverture du tutoriel.
 coverEdHTML() : le bloc d'édition (bouton "choisir un fichier", aperçu, "Retirer l'image").
*/
function addPhoto(i,input){
  const f=input.files&&input.files[0]; if(!f) return;
  readImg(f,800,0.7,u=>{ state.draft.steps[i].img=u; renderStepsEditor(); });
}
function coverEdHTML(){
  const d=state.draft;
  return `<label>${L('Image d’illustration (affichée sur la carte, facultatif)','Cover image (shown on the card, optional)')}</label>
   <div class="row"><input type="file" accept="image/*" style="max-width:320px" onchange="addCover(this)">${d.cover?`<button class="small" onclick="coverFrame()">${L('Cadrer / zoomer','Frame / zoom')}</button><button class="small danger" onclick="rmCover()">${L('Retirer l’image','Remove image')}</button>`:''}</div>
   ${d.cover?`<div class="card tcard" style="max-width:300px;margin-top:8px;cursor:var(--cur1,default)"><div class="cover${frameAttrs(d.coverFit,d.coverPos,d.coverZoom).cls}" style="${frameAttrs(d.coverFit,d.coverPos,d.coverZoom).style}"><img src="${imgUrl(d.cover)}" alt=""></div><span class="meta">${L('Aperçu de la carte','Card preview')}</span></div>`:''}`;
}
function addCover(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  readImg(f,720,0.75,u=>{ state.draft.cover=u; $('coverEd').innerHTML=coverEdHTML(); });
}
function rmCover(){ Object.assign(state.draft,{cover:'',coverFit:'',coverPos:'',coverZoom:100}); $('coverEd').innerHTML=coverEdHTML(); }
/*
 saveDraft() : contrôle le titre, retire les étapes vides, met à jour la date, remplace (ou ajoute en tête)
 le tutoriel dans la liste puis enregistre. delTuto() supprime après confirmation.
*/
function saveDraft(){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  const d=state.draft;
  if(!d.title.trim()){ toast(T('need_title')); return; }
  if(!d.machine.trim()) d.machine='Non précisée';
  for(const s of d.steps){
    s.opts=(s.opts||[]).map(x=>String(x).trim()).filter(Boolean);
    if(!(s.q||'').trim()){ s.q=''; s.opts=[]; s.ok=0; }
    else if(s.opts.length<2){ toast(L('Une question demande au moins 2 réponses','A question needs at least 2 answers')); return; }
    else if((+s.ok||0)>=s.opts.length){ toast(L('Le n° de la bonne réponse est trop grand','The right-answer number is too high')); return; }
  }
  d.steps=d.steps.filter(s=>s.text.trim()||s.img||s.video||(s.vurl||'').trim());
  d.reward=normReward(d.reward);
  d.updated=Date.now();
  const i=tutos.findIndex(t=>t.id===d.id);
  // version : +1 à chaque enregistrement ; auteur = la personne qui enregistre (affichés en haut du tuto)
  d.rev=(i>=0?(+tutos[i].rev||1):0)+1; d.author=settings.name||settings.id||'';
  d.steps.forEach(s=>{ s.check=(s.check||'').trim(); });
  // validation : un tuto déjà validé puis modifié doit être revalidé ; choisir « Validé » dans la liste = valider soi-même
  let reval=false;
  if(d.status==='valide'){
    if(i>=0&&tutos[i].status==='valide'){ d.status='avalider'; reval=true; }
    else Object.assign(d,{validatedBy:settings.name||settings.id||'',validatedAt:Date.now(),validatedRev:d.rev});
  }
  if(d.status!=='valide'){ delete d.validatedBy; delete d.validatedAt; delete d.validatedRev; }
  if(i>=0) tutos[i]=d; else tutos.unshift(d);
  if(reval) setTimeout(()=>toast(L('Tuto modifié : il repasse « À valider » (un référent doit le revalider)','Tutorial changed: back to “To validate” (a referent must validate it again)')),2700);
  save(); vt().del.forEach(k=>idbDel(k).catch(()=>{})); state.vtmp={add:[],del:[]};
  toast(T('saved')); openTuto(d.id);
}
function cancelEdit(){ vt().add.forEach(k=>idbDel(k).catch(()=>{})); state.vtmp={add:[],del:[]}; if(state.isNew) renderList(); else openTuto(state.draft.id); }
async function delTuto(){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  if(!(await askOk(T('confirm_del')))) return;
  const old=tutos.find(t=>t.id===state.draft.id); ((old&&old.steps)||[]).forEach(s=>{ if(s.video&&s.video.key) idbDel(s.video.key).catch(()=>{}); });
  const did=state.draft.id, dl=lsArr(TDKEY); if(!dl.includes(did)){ dl.push(did); lsPut(TDKEY,dl); }
  tutos=tutos.filter(t=>t.id!==did); save(); try{ bkSchedule(); }catch(e){} toast(T('deleted')); renderList();
}

/*
 EXPORT / IMPORT : sauvegarde de TOUS les tutoriels dans un fichier .json (photos comprises) et rechargement.
 À l'import, les tutoriels sont AJOUTES (jamais écrasés) ; un identifiant déjà pris est remplacé par un nouveau.
 C'est le moyen de partager des tutos entre appareils ou de faire une sauvegarde.
 (Les PDF / PowerPoint des fiches ne sont pas inclus dans cet export : ils restent sur l'appareil.)
*/
/* ---------- EXPORT / IMPORT ---------- */
/* saveJsonFile(nom, texte, message) : Chrome / Edge ordinateur -> on choisit le fichier du dépôt et on l'écrase ; sinon téléchargement du fichier avec le bon nom. */
async function saveJsonFile(name,txt,msg){
  try{
    if(window.showSaveFilePicker){
      const h=await showSaveFilePicker({suggestedName:name,id:name.replace(/\.json$/,''),types:[{description:'JSON',accept:{'application/json':['.json']}}]});
      const w=await h.createWritable(); await w.write(txt); await w.close();
      toast(msg); return true;
    }
  }catch(e){ if(e&&e.name==='AbortError') return false; }
  const blob=new Blob([txt],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),2000);
  toast(msg); return true;
}
function exportJSON(){ return siteExport(); }   // le bouton « Exporter » produit donnees.json (tout le contenu partagé)
function importJSON(ev){
  if(!canEditTutos()){ ev.target.value=''; toast(T('need_cls3')); return; }
  const f=ev.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    try{
      const d=JSON.parse(r.result);
      if(!Array.isArray(d)) throw 0;
      let n=0;
      d.forEach(t=>{
        if(!t||!t.title||!Array.isArray(t.steps)) return;
        t.id=t.id&&safeId(t.id)&&!tutos.some(x=>x.id===t.id)?t.id:uid();
        t.tools=t.tools||[]; t.safety=t.safety||[]; t.status=STATUS_L.fr[t.status]?t.status:'brouillon';
        tutos.push(t); n++;
      });
      save(); renderList(); toast(T('imported',n));
    }catch(e){ toast(T('invalid')); }
    ev.target.value='';
  };
  r.readAsText(f);
}


/*
 CLASSES D'UTILISATEUR (système de droits)
   Classe 0 Découverte : doit suivre la formation obligatoire      Classe 1 Opérateur : tutos Facile / Moyen
   Classe 2 Technicien : + tutos Avancé                            Classe 3 Référent : gère les comptes 0 à 3
   Classe 4 Administrateur : tous les droits (gère aussi référents et administrateurs)
 needCls(t) = classe minimale pour ouvrir un tutoriel : 0 pour la sécurité / formation, 2 pour "Avancé", 1 sinon.
 isLocked(t) = vrai si la classe de la personne connectée est trop basse (le tuto s'affiche "Verrouillé").
 ATTENTION : ces droits sont gérés dans le navigateur (utile pour l'organisation, pas une sécurité informatique forte).
*/
/* ---------- CLASSES / PARAMÈTRES / MENU ---------- */
const SKEY='sibelco_settings_v1', FKEY='sibelco_fiches_v1';
// MODIFIABLE : les 5 classes d'utilisateurs et leur description
const CLS=[
 {fr:'Classe 0 – Découverte',en:'Class 0 – Beginner',dfr:'Ne connaît pas les trieurs optiques : formation obligatoire avant les autres tutos.',den:'New to optical sorters: mandatory training before the other tutorials.'},
 {fr:'Classe 1 – Opérateur',en:'Class 1 – Operator',dfr:'Connaît les trieurs : accès aux tutos Facile / Moyen.',den:'Knows the sorters: access to Easy / Medium tutorials.'},
 {fr:'Classe 2 – Technicien',en:'Class 2 – Technician',dfr:'Autonome en maintenance : accès aux tutos Avancé.',den:'Autonomous in maintenance: access to Advanced tutorials.'},
 {fr:'Classe 3 – Référent',en:'Class 3 – Referent',dfr:'Référent : valide les tutos et forme les autres.',den:'Referent: validates tutorials and trains others.'},
 {fr:'Classe 4 – Administrateur',en:'Class 4 – Administrator',dfr:'Administrateur : tous les droits, gère aussi les comptes des référents et des administrateurs.',den:'Administrator: full rights, also manages referent and administrator accounts.'}
];
const clsL=n=>CLS[n][lang], clsD=n=>CLS[n]['d'+lang];
/* Infobulle des classes : survol (souris) ou toucher (téléphone) d'une pastille .cls => liste des 5 classes avec leur description.
   La classe de la pastille survolée est surlignée. */
function clsTipHTML(cur){
  return `<div class="cttl">${L('Les classes et leurs droits','Classes and their rights')}</div>`+
   CLS.map((c,i)=>`<div class="ctr ${i===cur?'me':''}"><span class="cls cls${i}">${esc(clsL(i))}</span>${i===cur?`<b class="you">← ${L('celle-ci','this one')}</b>`:''}<div class="d">${esc(clsD(i))}</div></div>`).join('');
}
function showClsTip(el){
  let t=document.getElementById('clstip');
  if(!t){ t=document.createElement('div'); t.id='clstip'; document.body.appendChild(t); }
  const m=/cls([0-4])/.exec(el.className); if(!m) return;
  t.innerHTML=clsTipHTML(+m[1]); t.style.visibility='hidden'; t.style.display='block';
  const r=el.getBoundingClientRect(), w=t.offsetWidth, h=t.offsetHeight, vw=window.innerWidth, vh=window.innerHeight;
  let left=Math.min(Math.max(8,r.left),vw-w-8), top=r.bottom+8;
  if(top+h>vh-8) top=Math.max(8,r.top-h-8);
  t.style.left=left+'px'; t.style.top=top+'px'; t.style.visibility='visible';
}
function hideClsTip(){ const t=document.getElementById('clstip'); if(t) t.style.display='none'; }
document.addEventListener('mouseover',e=>{ const el=e.target.closest&&e.target.closest('.cls'); if(el&&!el.closest('#clstip')) showClsTip(el); });
document.addEventListener('mouseout',e=>{ if(e.target.closest&&e.target.closest('.cls')) hideClsTip(); });
document.addEventListener('click',e=>{ const el=e.target.closest&&e.target.closest('.cls'); if(el&&!el.closest('#clstip')) showClsTip(el); else hideClsTip(); });
window.addEventListener('scroll',hideClsTip,true);
let settings={name:'',cls:0,chosen:true,trained:0,theme:'auto'};
function saveSettings(){ saveUsers(); }
function applyTheme(){ const r=document.documentElement; if(settings.theme==='light'||settings.theme==='dark') r.setAttribute('data-theme',settings.theme); else r.removeAttribute('data-theme'); }
const needCls=t=>(t.mandatory||t.category==='Sécurité')?0:(t.level==='Avancé'?2:1);
const isLocked=t=>settings.cls<needCls(t);
// Création / modification / suppression / import de tutoriels : réservés aux classes 3 (Référent) et 4 (Administrateur)
const canEditTutos=()=>!!(settings&&settings.cls>=3);
// Administration des flowsheets (renommer, vider le cache, supprimer, modifier) : réservée à la classe 4 (Administrateur)
const isAdmin=()=>!!(settings&&settings.cls>=4);
const needAdm=()=>toast(L('Réservé à l’administrateur.','Reserved for the administrator.'));
// Tutos validés PAR L'UTILISATEUR (toutes les étapes cochées) : mémorisés dans son compte (settings.doneTutos = {idTuto: date})
const doneDate=id=>(settings&&settings.doneTutos&&settings.doneTutos[id])||0;
const isDone=id=>!!doneDate(id);
const fmtDate=ts=>new Date(ts).toLocaleDateString(lang==='en'?'en-GB':'fr-FR');
function markDone(id){ settings.doneTutos=settings.doneTutos||{}; settings.doneTutos[id]=Date.now(); saveSettings(); }
function redoTuto(id){ state.done[id]=[]; if(state.t0) delete state.t0[id]; if(state.pre) delete state.pre[id]; openTuto(id); }
// Fiches : "Présentation" et "Pièces consommables" réservées aux classes 3 et 4 (les fiches constructeur restent ouvertes)
const canEditFiche=type=>type==='constructeur'||canEditTutos();
function validateTraining(){ const up=settings.cls<1; if(up){ settings.cls=1; settings.pct=0; } settings.chosen=true; settings.trained=Date.now(); saveSettings(); buildNav(); if(up) toast(T('trained_ok')); }
/*
 ===================== PROGRESSION DES CLASSES =====================
 Chaque tutoriel a une RÉCOMPENSE (réglable dans l'éditeur, réservé aux classes 3 et 4) :
   - none  : rien ;
   - pct   : donne X % vers la classe suivante (à 100 % on passe à la classe suivante, le surplus est reporté) ;
   - class : fait passer directement à la classe choisie.
 Règles :
   - la récompense n'est donnée qu'à la PREMIÈRE réussite du tuto (le refaire ne redonne rien) ;
   - on ne gagne que les classes 1 et 2 par les tutos (MAXAUTO) : les classes 3 et 4 restent données par un administrateur ;
   - si on a déjà la classe visée (ou plus), AUCUN message « classe débloquée » n'est affiché.
 Le pourcentage est enregistré dans le compte (settings.pct).
 Un tuto enregistré avant cette mise à jour n'a pas de champ "reward" : rewardOf() lui donne « aucune », sauf la formation obligatoire (→ classe 1).
*/
const MAXAUTO=2;
function normReward(r){ r=r||{}; return {mode:['none','pct','class'].includes(r.mode)?r.mode:'none', pct:Math.max(1,Math.min(100,Math.round(+r.pct)||25)), cls:Math.max(1,Math.min(MAXAUTO,Math.round(+r.cls)||1))}; }
const rewardOf=t=>t.reward||(t.mandatory?{mode:'class',cls:1}:{mode:'none'});
/* petit texte « ce que ce tuto peut vous rapporter » (vide si déjà réalisé ou sans intérêt pour votre classe) */
function rewardTxt(t){
  if(isDone(t.id)) return '';
  const r=normReward(rewardOf(t));
  if(r.mode==='pct'&&settings.cls<MAXAUTO) return '+'+r.pct+' % '+L('vers la classe suivante','toward the next class');
  if(r.mode==='class'&&settings.cls<r.cls) return ''+L('Débloque : ','Unlocks: ')+clsL(r.cls);
  return '';
}
function giveReward(t,first){
  const r=normReward(rewardOf(t)); let msg='';
  if(r.mode==='class'){
    if(settings.cls<r.cls){ settings.cls=r.cls; settings.pct=0; saveSettings(); msg=''+L('Classe débloquée : ','Class unlocked: ')+clsL(settings.cls); }
  }else if(r.mode==='pct'&&first&&settings.cls<MAXAUTO){
    const before=settings.cls; let v=(settings.pct||0)+r.pct;
    while(v>=100&&settings.cls<MAXAUTO){ v-=100; settings.cls++; }
    settings.pct=settings.cls>=MAXAUTO?0:v; saveSettings();
    msg= settings.cls>before ? ''+L('Classe débloquée : ','Class unlocked: ')+clsL(settings.cls)
                             : '+'+r.pct+' % '+L('vers ','toward ')+clsL(settings.cls+1)+' ('+Math.round(settings.pct)+' %)';
  }
  return msg;
}
/* barre « Progression vers la classe suivante » (accueil et paramètres) */
function progHTML(wrap){
  const c=settings.cls; if(c>=MAXAUTO) return '';
  const p=Math.round(settings.pct||0);
  return `<div class="${wrap?'panel':''}"><div class="row" style="justify-content:space-between"><b>${L('Progression vers','Progress toward')} ${esc(clsL(c+1))}</b><span class="meta">${p} %</span></div><div class="progress"><div style="width:${p}%"></div></div><p class="meta" style="margin:4px 0 0">${L('Chaque tuto réalisé qui donne des points vous rapproche de la classe suivante.','Each completed tutorial that gives points brings you closer to the next class.')}</p></div>`;
}
/* ===================== PHOTOS DES TUILES D'ACCUEIL =====================
 Les classes 3 et 4 peuvent mettre une photo sur chaque tuile de l'accueil (bouton ). Gardées dans le navigateur (clé sibelco_tilepics_v1). */
const TPKEY='sibelco_tilepics_v1';
let tilePics=(()=>{try{return JSON.parse(localStorage.getItem(TPKEY))||{};}catch(e){return {};}})();
function saveTilePics(){ try{localStorage.setItem(TPKEY,JSON.stringify(tilePics));}catch(e){toast(T('storage_full'));} }
function setTilePic(k,inp){ if(!canEditTutos()){ toast(T('need_cls3')); return; } const f=inp.files&&inp.files[0]; if(!f) return; readImg(f,720,0.75,u=>{ tilePics[k]=u; saveTilePics(); renderHome(); }); }
function rmTilePic(k){ delete tilePics[k]; delete tilePics[k+'::fit']; delete tilePics[k+'::pos']; saveTilePics(); renderHome(); }
/* CADRAGE DES PHOTOS : par défaut la photo est montrée ENTIÈRE (jamais coupée) sur un fond flou de la même photo (voir frameCovers plus bas).
   Bouton « Cadrer » d'une tuile : choix « Photo entière » ou « Remplir le cadre » + réglage horizontal / vertical du point visible. */
// texte du compteur d'une tuile : « 1 élément », « 18 éléments », « 8/10 éléments » (accessibles / total)
const cntTxt=k=>{ const c=String(cnt(k)), nb=parseInt(c.split('/').pop())||0; return esc(c)+' '+(lang==='en'?(nb>1?'items':'item'):(nb>1?'éléments':'élément')); };
function tileHTML(k,l){
  const own=tilePics[k], pic=own||illU(ILL_TUILES[k]), fill=own?tilePics[k+'::fit']==='fill':!!pic, pos=tilePics[k+'::pos']||'50% 50%', zm=(+tilePics[k+'::zoom']||100)/100;
  return `<div class="card tcard" onclick="go('${k}')"><div class="cover c-${k}${fill?' fill':''}"${fill?` style="--op:${esc(pos)};--oz:${zm}"`:''}>${pic?`<img src="${imgUrl(pic)}" alt="" loading="lazy">`:icoSVG(isCust(k)?'custom':k)}</div><h3>${esc(T(l))}</h3><div class="meta">${cntTxt(k)}</div>`+
   (canEditTutos()?`<div class="row noprint tpedit" onclick="event.stopPropagation()"><label class="tpbtn">${L('Photo','Photo')}<input type="file" accept="image/*" class="hidden" onchange="setTilePic('${k}',this)"></label>${own?`<button class="small" onclick="event.stopPropagation();tileFrame('${k}')">${L('Cadrer','Frame')}</button><button class="small danger" onclick="event.stopPropagation();rmTilePic('${k}')">×</button>`:''}</div>`:'')+`</div>`;
}
/* ===================== CADRAGE DES PHOTOS (zoom / dézoom / position) =====================
 Une seule fenêtre de cadrage, utilisée pour : les photos des tuiles de l'accueil, l'image d'un tuto (carte + grande image en
 haut du tuto) et l'image d'une fiche. Deux modes : « photo entière » (rien n'est coupé) ou « remplir le cadre » avec
 zoom 100 à 400 % (curseur, boutons − / +, molette) et position (curseurs, ou faire glisser la photo dans l'aperçu).
 Réglage enregistré : fit = 'fill' ou '', pos = 'x% y%', zoom = 100 à 400. */
const frameAttrs=(fit,pos,zoom)=>fit==='fill'?{cls:' fill',style:`--op:${esc(pos||'50% 50%')};--oz:${(+zoom||100)/100}`}:{cls:'',style:''};
function frameDialog(src,cfg,title,onSave){
  lbClose();
  const fill=cfg.fit==='fill', p=String(cfg.pos||'50% 50%').split(' ').map(v=>parseInt(v)||50), z=+cfg.zoom||100;
  const d=document.createElement('div'); d.id='lbModal'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${L('Cadrage de la photo','Photo framing')}</h3>
   <div class="tiles" style="grid-template-columns:1fr;margin:0 0 10px"><div class="card tcard" style="cursor:var(--cur1,default)"><div class="cover${fill?' fill':''}" id="tfPrev" style="--op:${p[0]}% ${p[1]}%;--oz:${z/100};touch-action:none"><img src="${imgUrl(src)}" alt="" draggable="false"></div><h3>${esc(title||'')}</h3></div></div>
   <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="radio" name="tfm" value="fit" ${fill?'':'checked'} onchange="tfUpd()"> ${L('Photo entière (rien n’est coupé)','Whole photo (nothing cropped)')}</label>
   <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="radio" name="tfm" value="fill" ${fill?'checked':''} onchange="tfUpd()"> ${L('Remplir le cadre (zoom et position réglables)','Fill the frame (zoom and position adjustable)')}</label>
   <div id="tfPos" style="${fill?'':'opacity:.4;pointer-events:none'}">
    <label>${L('Zoom','Zoom')} <span id="tfzv">${z} %</span></label>
    <div class="row" style="gap:8px;flex-wrap:nowrap"><button class="small" onclick="tfZoom(-20)" aria-label="${L('Dézoomer','Zoom out')}">−</button><input type="range" id="tfz" min="100" max="400" step="5" value="${z}" oninput="tfUpd()" style="flex:1"><button class="small" onclick="tfZoom(20)" aria-label="${L('Zoomer','Zoom in')}">+</button></div>
    <label>${L('Position horizontale','Horizontal position')}<input type="range" id="tfx" min="0" max="100" value="${p[0]}" oninput="tfUpd()" style="width:100%"></label>
    <label>${L('Position verticale','Vertical position')}<input type="range" id="tfy" min="0" max="100" value="${p[1]}" oninput="tfUpd()" style="width:100%"></label>
    <p class="meta">${L('Astuce : faites glisser la photo dans l’aperçu pour la déplacer, molette pour zoomer.','Tip: drag the photo in the preview to move it, mouse wheel to zoom.')}</p></div>
   <div class="row" style="margin-top:12px;gap:8px"><button class="primary" id="tfOk">${T('save')}</button><button onclick="lbClose()">${L('Annuler','Cancel')}</button></div></div>`;
  document.body.appendChild(d);
  $('tfOk').onclick=()=>{ const f=document.querySelector('input[name=tfm]:checked').value==='fill';
    onSave(f?{fit:'fill',pos:Math.round($('tfx').value)+'% '+Math.round($('tfy').value)+'%',zoom:+$('tfz').value}:{fit:'',pos:'',zoom:100}); lbClose(); };
  const pv=$('tfPrev'); let drag=null;
  pv.addEventListener('pointerdown',e=>{ if(!pv.classList.contains('fill')) return; drag={x:e.clientX,y:e.clientY,px:+$('tfx').value,py:+$('tfy').value}; pv.setPointerCapture(e.pointerId); });
  pv.addEventListener('pointermove',e=>{ if(!drag) return; const r=pv.getBoundingClientRect(), zz=+$('tfz').value/100;
    $('tfx').value=Math.max(0,Math.min(100,drag.px-(e.clientX-drag.x)/r.width*100/zz)); $('tfy').value=Math.max(0,Math.min(100,drag.py-(e.clientY-drag.y)/r.height*100/zz)); tfUpd(); });
  pv.addEventListener('pointerup',()=>{ drag=null; }); pv.addEventListener('pointercancel',()=>{ drag=null; });
  pv.addEventListener('wheel',e=>{ if(!pv.classList.contains('fill')) return; e.preventDefault(); tfZoom(e.deltaY<0?10:-10); },{passive:false});
}
function tfZoom(d){ const z=$('tfz'); if(!z) return; z.value=Math.max(100,Math.min(400,+z.value+d)); tfUpd(); }
function tfUpd(){
  const fill=document.querySelector('input[name=tfm]:checked').value==='fill', pv=$('tfPrev');
  pv.classList.toggle('fill',fill); pv.style.setProperty('--op',$('tfx').value+'% '+$('tfy').value+'%'); pv.style.setProperty('--oz',+$('tfz').value/100);
  $('tfzv').textContent=$('tfz').value+' %';
  const pp=$('tfPos'); pp.style.opacity=fill?'':'.4'; pp.style.pointerEvents=fill?'':'none';
}
// tuiles de l'accueil (réglage gardé dans tilePics : k::fit, k::pos, k::zoom)
function tileFrame(k){
  const pic=tilePics[k]; if(!pic) return;
  frameDialog(pic,{fit:tilePics[k+'::fit'],pos:tilePics[k+'::pos'],zoom:tilePics[k+'::zoom']},T(k.startsWith('c_')?'cn_'+k:(NAV.find(n=>n[0]===k)||[0,0,''])[2]),c=>{
    if(c.fit){ tilePics[k+'::fit']='fill'; tilePics[k+'::pos']=c.pos; tilePics[k+'::zoom']=c.zoom; } else { delete tilePics[k+'::fit']; delete tilePics[k+'::pos']; delete tilePics[k+'::zoom']; }
    saveTilePics(); renderHome(); });
}
// image d'un tuto (dans l'éditeur) et d'une fiche (dans l'éditeur de fiche)
function coverFrame(){ const d=state.draft; if(!d||!d.cover) return; frameDialog(d.cover,{fit:d.coverFit,pos:d.coverPos,zoom:d.coverZoom},d.title,c=>{ d.coverFit=c.fit; d.coverPos=c.pos; d.coverZoom=c.zoom; $('coverEd').innerHTML=coverEdHTML(); }); }
function fCoverFrame(){ const d=state.fd; if(!d||!d.cover) return; frameDialog(d.cover,{fit:d.coverFit,pos:d.coverPos,zoom:d.coverZoom},d.title,c=>{ d.coverFit=c.fit; d.coverPos=c.pos; d.coverZoom=c.zoom; $('fcoverEd').innerHTML=fCoverEdHTML(); }); }
// grande image en haut d'un tuto / d'une fiche : cadrée si un cadrage « remplir » a été choisi
function bigCover(o){
  if(!o||!o.cover) return '';
  if(o.coverFit!=='fill') return `<img class="tcover" src="${imgUrl(o.cover)}" alt="">`;
  const a=frameAttrs(o.coverFit,o.coverPos,o.coverZoom);
  return `<div class="tcoverbox fill" style="${a.style}"><img class="tcover" src="${imgUrl(o.cover)}" alt=""></div>`;
}
/*
 NAV = les rubriques du menu : [clé, (inutilisé), clé de traduction]. L'ordre ici = l'ordre dans le menu.
 buildNav() redessine le menu : badge de classe, boutons épingle (garder le menu ouvert sur grand écran),
 les rubriques, "Déconnexion". Le bouton de la rubrique active reçoit la classe "on" (bleu clair).
*/
/* ORDRE DES ONGLETS : réglable dans l'onglet Convertisseur (classes 3 et 4) ; navList() renvoie NAV dans l'ordre choisi (NAVORD), les onglets inconnus restent à leur place d'origine à la suite. */
function navList(){ const si=NAVORD.indexOf('settings'); const pos=k=>{ const i=NAVORD.indexOf(k), j=NAV.findIndex(n=>n[0]===k); return i>=0?i:(si>=0?si-0.5+j*0.001:1e6+j); }; return [...NAV].sort((a,b)=>pos(a[0])-pos(b[0])); }   // onglet nouveau (pas encore dans l'ordre enregistré) : placé juste avant Paramètres
const NAV=[['home','','nav_home'],['depan','','nav_dep'],['tutos','','nav_tutos'],['constructeur','','nav_cons'],['consommables','','nav_cons2'],['presentation','','nav_pres'],['flowsheet','','nav_flow'],['glossaire','','nav_gloss'],['jeux','','nav_jeux'],['profil','','nav_profil'],['equipe','','nav_equipe'],['settings','','nav_set']];

navSyncCust();
/* ===================== ONGLETS PERSONNALISÉS ET « CASES » MODULABLES =====================
   Menu > Modifier > « + Ajouter un onglet ». Dans la page de l'onglet, le bouton Modifier (classes 3 et 4) permet d'ajouter des CASES :
   texte, photo, liste, lien/bouton, titre de section. Chaque case se déplace (▲ ▼), change de largeur (1/3, 1/2, 2/3, pleine) et se modifie (✎).
   Tout est enregistré dans NAVKEY (sauvegarde automatique + « Exporter pour le site »). */
function navSyncCust(){
  for(let i=NAV.length-1;i>=0;i--) if(isCust(NAV[i][0])) NAV.splice(i,1);
  let at=NAV.findIndex(n=>n[0]==='settings'); if(at<0) at=NAV.length;
  CUST.forEach(c=>NAV.splice(at++,0,[c.id,'','cn_'+c.id]));
}
let custEdit=false, CBT;
const CB_TYPES=[['text','Texte','Text'],['photo','Photo','Photo'],['list','Liste','List'],['link','Lien / bouton','Link / button'],['title','Titre de section','Section title']];
const cbUrl=u=>{ u=(u||'').trim(); return (/^(https?:\/\/|mailto:|tel:)/i.test(u)||/^\.{0,2}\/?[\w\-\/.%]+\.(pdf|png|jpe?g|docx?|xlsx?|pptx?|html?)$/i.test(u))?u:''; };
function custAdd(){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  const name=prompt(L('Nom du nouvel onglet :','Name of the new tab:')); if(!name||!name.trim()) return;
  const c={id:'c_'+Date.now().toString(36),name:name.trim().slice(0,40),blocks:[]};
  CUST.push(c); navSyncCust();
  if(NAVORD.length){ const i=NAVORD.indexOf('settings'); NAVORD.splice(i<0?NAVORD.length:i,0,c.id); }
  navPersist(); go(c.id); custEdit=true; renderCustom(c.id); buildNav();
}
async function custDel(id){
  const c=CUST.find(x=>x.id===id); if(!c) return;
  if(!(await askOk(L('Supprimer l’onglet « '+c.name+' » et toutes ses cases ?','Delete the tab “'+c.name+'” and all its boxes?')))) return;
  CUST=CUST.filter(x=>x.id!==id); NAVORD=NAVORD.filter(k=>k!==id); delete LBL['cn_'+id];
  ['','::fit','::pos'].forEach(x=>delete tilePics[id+x]); saveTilePics(); cvLabelsPersist();
  navSyncCust(); navPersist(); custEdit=false; renderHome();
}
function custToggle(id){ custEdit=!custEdit; renderCustom(id,true); }
function cbSave_(){ navPersist(); }
function renderCustom(id,keep){
  const c=CUST.find(x=>x.id===id); if(!c){ renderHome(); return; }
  state.section=id; state.view='custom'; $('filters').classList.add('hidden'); buildNav();
  const ed=custEdit&&canEditTutos(), bl=c.blocks||(c.blocks=[]), y=window.scrollY;
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between;gap:8px;flex-wrap:wrap"><h2 style="margin:0">${esc(T('cn_'+id))}</h2>`+
   (canEditTutos()?`<button class="${ed?'primary':''}" onclick="custToggle('${id}')">${ed?L('Terminer','Done'):L('Modifier','Edit')}</button>`:'')+`</div>`+
   (ed?`<div class="panel noprint"><b>${L('Ajouter une case','Add a box')}</b><div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap">${CB_TYPES.map(t=>`<button onclick="cbAdd('${id}','${t[0]}')">+ ${esc(L(t[1],t[2]))}</button>`).join('')}</div>
     <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="small" onclick="lbEdit('cn_${id}')">${L('Renommer l’onglet','Rename the tab')}</button><button class="small danger" onclick="custDel('${id}')">${L('Supprimer l’onglet','Delete the tab')}</button></div>
     <p class="meta" style="margin:8px 0 0">${L('Chaque case se déplace (▲ ▼), change de largeur et se modifie (✎). La photo de l’onglet sur l’accueil se règle avec « Photo » / « Cadrer » sous sa tuile.','Each box can be moved (▲ ▼), resized and edited (✎). The tab’s picture on the home page is set with “Photo” / “Frame” under its tile.')}</p></div>`:'')+
   (bl.length?`<div class="cgrid">${bl.map((b,i)=>cbHTML(id,b,i,bl.length,ed)).join('')}</div>`:`<div class="empty">${canEditTutos()?L('Onglet vide. Cliquez sur « Modifier » puis ajoutez des cases.','Empty tab. Click “Edit”, then add boxes.'):L('Cet onglet est vide pour le moment.','This tab is empty for now.')}</div>`)+
   ``;
  window.scrollTo(0,keep?y:0);
}
function cbHTML(tid,b,i,n,ed){
  const t=b.type; let h='';
  const ttl=b.title?`<h3 style="margin:0 0 6px">${esc(b.title)}</h3>`:'';
  if(t==='title') h=`<h2 class="cbh">${esc(b.title||'')}</h2>`;
  else if(t==='text') h=ttl+`<p style="margin:0">${esc(b.text||'').replace(/\n/g,'<br>')}</p>`;
  else if(t==='photo') h=(b.img?`<div class="cbimg${b.fit==='fill'?' fill':''}"><img src="${imgUrl(b.img)}" alt="${esc(b.title||'')}" loading="lazy"></div>`:`<div class="cbph">${L('Photo à ajouter','Photo to add')}</div>`)+(b.title?`<div class="meta" style="margin-top:6px">${esc(b.title)}</div>`:'');
  else if(t==='list'){ const li=(b.text||'').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join(''); h=ttl+(b.ordered?`<ol style="margin:0;padding-left:20px">${li}</ol>`:`<ul style="margin:0;padding-left:20px">${li}</ul>`); }
  else if(t==='link'){ const u=cbUrl(b.url); h=ttl+(b.text?`<p style="margin:0 0 8px">${esc(b.text).replace(/\n/g,'<br>')}</p>`:'')+(u?`<a class="btn primary" href="${esc(u)}" target="_blank" rel="noopener">${esc(b.label||u)}</a>`:`<span class="meta">${L('Adresse manquante ou invalide','Missing or invalid address')}</span>`); }
  const ctl=ed?`<div class="cbctl noprint"><button class="small" onclick="cbMove('${tid}','${b.id}',-1)" ${i===0?'disabled':''} aria-label="${L('Monter','Up')}">▲</button><button class="small" onclick="cbMove('${tid}','${b.id}',1)" ${i===n-1?'disabled':''} aria-label="${L('Descendre','Down')}">▼</button>
    <select onchange="cbWidth('${tid}','${b.id}',this.value)" aria-label="${L('Largeur','Width')}">${[[4,'1/3'],[6,'1/2'],[8,'2/3'],[12,L('Pleine','Full')]].map(w=>`<option value="${w[0]}" ${+(b.w||12)===w[0]?'selected':''}>${w[1]}</option>`).join('')}</select>
    <button class="small" onclick="cbEdit('${tid}','${b.id}')">✎</button><button class="small danger" onclick="cbDel('${tid}','${b.id}')">×</button></div>`:'';
  return `<div class="cblk${ed?' cbed':''}" style="grid-column:span ${+b.w||12}">${ctl}${h}</div>`;
}
function cbFind(tid,bid){ const c=CUST.find(x=>x.id===tid); return [c,c&&c.blocks.find(b=>b.id===bid)]; }
function cbAdd(tid,type){ const c=CUST.find(x=>x.id===tid); if(!c) return; const b={id:'b'+Date.now().toString(36),type,w:(type==='title'?12:6),title:'',text:''}; c.blocks.push(b); cbEdit(tid,b.id,true); }
function cbMove(tid,bid,d){ const c=CUST.find(x=>x.id===tid); if(!c) return; const i=c.blocks.findIndex(b=>b.id===bid), j=i+d; if(i<0||j<0||j>=c.blocks.length) return; const t=c.blocks[i]; c.blocks[i]=c.blocks[j]; c.blocks[j]=t; navPersist(); renderCustom(tid,true); }
function cbWidth(tid,bid,w){ const [c,b]=cbFind(tid,bid); if(!b) return; b.w=+w; navPersist(); renderCustom(tid,true); }
async function cbDel(tid,bid){ const [c,b]=cbFind(tid,bid); if(!b) return; if(!(await askOk(L('Supprimer cette case ?','Delete this box?')))) return; c.blocks=c.blocks.filter(x=>x.id!==bid); navPersist(); renderCustom(tid,true); }
function cbClose(){ const d=$('cbModal'); if(d) d.remove(); }
function cbCancel(tid,bid,isNew){ cbClose(); if(isNew){ const c=CUST.find(x=>x.id===tid); if(c) c.blocks=c.blocks.filter(x=>x.id!==bid); } }
function cbPhoto(inp){ const f=inp.files&&inp.files[0]; if(!f) return; readImg(f,1100,0.72,u=>{ CBT=u; $('cb_pv').innerHTML=`<img src="${u}" style="max-width:100%;max-height:180px;border-radius:8px;display:block;margin-bottom:6px">`; }); }
function cbEdit(tid,bid,isNew){
  const [c,b]=cbFind(tid,bid); if(!b) return; cbClose(); CBT=undefined;
  const t=b.type, F=(id,lab,v,ta)=>`<label>${lab}</label>`+(ta?`<textarea id="${id}" rows="6">${esc(v||'')}</textarea>`:`<input id="${id}" value="${esc(v||'')}">`);
  let f='';
  if(t==='title') f=F('cb_t',L('Titre','Title'),b.title);
  else if(t==='text') f=F('cb_t',L('Titre (facultatif)','Title (optional)'),b.title)+F('cb_x',L('Texte','Text'),b.text,1);
  else if(t==='photo') f=`<label>${L('Photo','Photo')}</label><div id="cb_pv">${b.img?`<img src="${imgUrl(b.img)}" style="max-width:100%;max-height:180px;border-radius:8px;display:block;margin-bottom:6px">`:''}</div><input type="file" accept="image/*" onchange="cbPhoto(this)">`+F('cb_t',L('Légende (facultatif)','Caption (optional)'),b.title)+`<label>${L('Cadrage','Framing')}</label><select id="cb_f"><option value="fit" ${b.fit!=='fill'?'selected':''}>${L('Photo entière (rien n’est coupé)','Whole photo (nothing cropped)')}</option><option value="fill" ${b.fit==='fill'?'selected':''}>${L('Remplie (format 16/9, recadrée)','Filled (16/9, cropped)')}</option></select>`;
  else if(t==='list') f=F('cb_t',L('Titre (facultatif)','Title (optional)'),b.title)+F('cb_x',L('Éléments (un par ligne)','Items (one per line)'),b.text,1)+`<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="cb_o" ${b.ordered?'checked':''}> ${L('Liste numérotée','Numbered list')}</label>`;
  else if(t==='link') f=F('cb_t',L('Titre (facultatif)','Title (optional)'),b.title)+F('cb_x',L('Description (facultatif)','Description (optional)'),b.text,1)+F('cb_l',L('Texte du bouton','Button text'),b.label)+F('cb_u',L('Adresse (https://… ou fichier .pdf)','Address (https://… or .pdf file)'),b.url);
  const nm=CB_TYPES.find(x=>x[0]===t)||CB_TYPES[0];
  const d=document.createElement('div'); d.id='cbModal'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${esc(L(nm[1],nm[2]))}</h3>${f}<div class="row" style="margin-top:12px;gap:8px"><button class="primary" onclick="cbSave('${tid}','${bid}')">${T('save')}</button><button onclick="cbCancel('${tid}','${bid}',${!!isNew})">${L('Annuler','Cancel')}</button></div></div>`;
  document.body.appendChild(d);
  const first=d.querySelector('input:not([type=file]),textarea'); if(first) first.focus();
}
function cbSave(tid,bid){
  const [c,b]=cbFind(tid,bid); if(!b) return; const v=id=>{ const e=$(id); return e?e.value.trim():undefined; };
  const t=v('cb_t'), x=v('cb_x'), l=v('cb_l'), u=v('cb_u'), fi=v('cb_f');
  if(t!==undefined) b.title=t; if(x!==undefined) b.text=x; if(l!==undefined) b.label=l; if(u!==undefined) b.url=u; if(fi!==undefined) b.fit=fi;
  if($('cb_o')) b.ordered=$('cb_o').checked; if(CBT!==undefined) b.img=CBT;
  cbClose(); navPersist(); renderCustom(tid,true); toast(L('Enregistré','Saved'));
}
/* CADRAGE AUTOMATIQUE DES ILLUSTRATIONS : chaque photo d'une carte/tuile (.cover img) reçoit en fond une version floue d'elle-même ;
   la photo est affichée ENTIÈRE par-dessus (object-fit:contain dans le CSS). Rien n'est coupé, et le cadre est toujours plein. */
function frameCovers(){ document.querySelectorAll('.cover img:not([data-fr])').forEach(im=>{ im.dataset.fr='1'; const p=im.parentElement, sr=im.getAttribute('src'); if(!p||!sr) return; p.classList.add('hasimg'); p.style.setProperty('--bg','url("'+sr.replace(/"/g,'%22')+'")'); }); }
try{ new MutationObserver(frameCovers).observe(document.documentElement,{childList:true,subtree:true}); }catch(e){}
function buildNav(){
  document.body.classList.toggle('adm',isAdmin());
  $('side').innerHTML=`<div class="sidehd"><span class="cls cls${settings.cls}" style="width:fit-content">${esc(clsL(settings.cls))}</span><div style="display:flex;gap:2px">${canEditTutos()?`<button class="nb ib ${navEdit?'on':''}" onclick="toggleNavEdit()" aria-pressed="${navEdit}" title="${esc(L('Modifier le menu : glisser pour changer l’ordre, toucher un nom pour le renommer','Edit the menu: drag to reorder, tap a name to rename it'))}">${navEdit?L('Terminer','Done'):L('Modifier','Edit')}</button>`:''}<button class="nb ib pinbtn ${isPinned()?'on':''}" onclick="togglePin()" aria-pressed="${isPinned()}" title="${isPinned()?L('Déverrouiller le menu','Unpin the menu'):L('Garder le menu ouvert','Keep the menu open')}">${isPinned()?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-1.5"/></svg>`}</button></div></div>${settings.name?`<b style="color:#fff;padding:0 10px 10px;font-size:.9rem">${esc(settings.name)}</b>`:'<div style="height:8px"></div>'}`+
   navItems();
  document.querySelector('header').classList.toggle('big',state.section!=='tutos'); $('app').classList.toggle('flowwide',state.section==='flowsheet');
  $('actions').classList.toggle('hidden',state.section!=='tutos');
  $('btnNew').classList.toggle('hidden',!canEditTutos());
  $('btnImp').classList.toggle('hidden',!canEditTutos());
}
/*
 Menu : toggleNav() l'ouvre/ferme ; togglePin() mémorise le choix "menu épinglé" (uniquement sur écran large).
*/
const PIN_KEY='sibelco_navpin';
let navPin=false; try{ navPin=localStorage.getItem(PIN_KEY)==='1'; }catch(e){}
const isPinned=()=>navPin&&window.innerWidth>780;
function toggleNav(v){
  const o=v===undefined?!$('side').classList.contains('open'):v;
  $('side').classList.toggle('open',o); $('scrim').classList.toggle('open',o);
  document.body.classList.toggle('nav-open',o); document.body.classList.toggle('nav-pinned',o&&isPinned());
}
function togglePin(){
  navPin=!navPin; try{ localStorage.setItem(PIN_KEY,navPin?'1':'0'); }catch(e){}
  toggleNav(true); buildNav();
}
/* clic en dehors du menu (ou Échap) : il se ferme, sauf s'il est verrouillé par le cadenas */
document.addEventListener('click',e=>{
  if(!$('side').classList.contains('open')||isPinned()) return;
  if(e.composedPath().some(n=>n&&((n.id==='side')||(n.classList&&n.classList.contains('menu-btn'))))) return;
  toggleNav(false);
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('side').classList.contains('open')&&!isPinned()) toggleNav(false); });
window.addEventListener('resize',()=>{ if($('side').classList.contains('open')){ toggleNav(true); buildNav(); } });
/*
 go(k) : navigation. Selon la rubrique cliquée, appelle la bonne fonction d'affichage.
 renderSection() : réaffiche la page courante (utile après un changement de langue).
 cnt(k) : nombre d'éléments affiché sur les tuiles de l'accueil.
*/
function go(k){ m3Stop(); if(!isPinned()) toggleNav(false); if(k==='home') renderHome(); else if(k==='tutos') renderList(); else if(k==='settings') renderSettings(); else if(k==='jeux') renderGame(); else if(k==='flowsheet') renderFlow(); else if(k==='convertisseur') renderConv(); else if(k==='glossaire') renderGloss(); else if(k==='profil') renderProfile(); else if(k==='equipe') renderOrg(); else if(isCust(k)){ custEdit=false; renderCustom(k); } else renderFiches(k); }
function renderSection(){ const v=state.view;
  if(v==='home') renderHome(); else if(v==='settings') renderSettings(); else if(v==='fiches') renderFiches(state.section);
  else if(v==='jeux') renderGame();
  else if(v==='flow') renderFlow(); else if(v==='conv') renderConv(); else if(v==='del') renderDel();
  else if(v==='gloss') renderGloss();
  else if(v==='custom') renderCustom(state.section,true);
  else if(v==='machines') renderMachines3D();
  else if(v==='fiche') openFiche(state.fid); else if(v==='fedit') renderFicheEditor();
  // pages qui retombaient avant sur la liste des tutos (changement de langue ou de site, bouton Retour) : chacune se réaffiche elle-même
  else if(v==='qr') renderQR(); else if(v==='profil') renderProfile(); else if(v==='equipe') renderOrg();
  else if(v==='model3d'&&state.id) render3DModel(state.id); else if(v==='techno') renderTechno(state.id); else if(v==='machine'&&state.mach) renderMachine(state.mach);
  else if(state.section==='settings') renderSettings(); else renderList(); }
function cnt(k){ if(isCust(k)){ const c=CUST.find(x=>x.id===k); return c?(c.blocks||[]).length:0; } if(k==='jeux') return GAMES.length; if(k==='glossaire') return glItems().length; if(k==='flowsheet') return FLOW_SITES.length; if(k==='tutos') return tutos.filter(t=>!isLocked(t)).length+'/'+tutos.length; return fiches.filter(f=>f.type===k).length; }

/*
 ACCUEIL : bienvenue, classe de l'utilisateur, alerte "formation obligatoire" si classe 0, et les 5 tuiles illustrées
 (une par rubrique du menu : NAV.slice(1,6)). Chaque tuile = class="cover c-<rubrique>" + pictogramme icoSVG(<rubrique>).
 => pour changer l'illustration d'une tuile : voir ICO (dessin) et ".cover.c-<rubrique>" dans le CSS (couleurs).
*/
function renderHome(){
  state.section='home'; state.view='home'; $('filters').classList.add('hidden'); buildNav();
  const ob=tutos.find(t=>t.mandatory), c=settings.cls;
  $('app').innerHTML=`
   <div class="panel homehd"><div class="homeinfo">
     <h2>${esc(T('welcome'))}${settings.name?', '+esc(settings.name):''}</h2>
     <div class="row homecls"><div class="hk hcls cls${c}"><small>${esc(String(clsL(c)).split(' – ')[0])}</small><b>${esc(String(clsL(c)).split(' – ').slice(1).join(' – ')||clsL(c))}</b></div>${settings.trained?`<div class="hk htr"><small>${L('Formation validée','Training validated')}</small><b>${esc(fmtDate(settings.trained))}</b></div>`:''}</div>
     <p class="meta">${esc(clsD(c))}</p>
     <div class="stats"><div class="stat"><b>${tutos.filter(t=>!isLocked(t)&&tutoVisible(t)).length}</b>${L('tutos accessibles','tutorials available')}</div><div class="stat"><b>${fiches.length}</b>${L('fiches','sheets')}</div><div class="stat"><b>${GAMES.length}</b>${L('jeux','games')}</div></div></div>
     <div class="logocol"><div class="logo3d"></div><div class="wordmark sm">SIBELCO</div></div></div>
   ${!settings.chosen?`<div class="panel"><b>${esc(T('ask_level'))}</b><div class="row" style="margin-top:8px">${CLS.slice(0,4).map((x,i)=>`<button onclick="chooseCls(${i})">${esc(clsL(i))}</button>`).join('')}</div></div>`:''}
   ${(c<1&&ob)?`<div class="box danger"><b>${esc(T('oblig_title'))}</b><br>${esc(T('oblig_txt'))}<div style="margin-top:8px"><button class="primary" onclick="openTuto('${ob.id}')">${esc(T('oblig_go'))}</button></div></div>`:''}
   ${resumeHTML()}
   <div class="panel gsearch"><input id="gq" type="search" autocomplete="off" placeholder="${esc(L('Rechercher partout : tuto, fiche, mot-clé…','Search everywhere: tutorial, sheet, keyword…'))}" oninput="gSearch(this.value)" aria-label="${esc(L('Recherche globale','Global search'))}"><div id="gres" class="gres" role="list"></div></div>
   ${progHTML(true)}
   <div class="tiles">${navList().filter(n=>(NAV.slice(1,9).some(m=>m[0]===n[0])||isCust(n[0]))).map(([k,i,l])=>tileHTML(k,l)).join('')}</div>
   `;
  window.scrollTo(0,0);
}
function chooseCls(i){ if(i>=1&&!confirm(T('confirm_cls'))) return; settings.cls=i; settings.pct=0; settings.chosen=true; saveSettings(); renderHome(); }

/*
 ===================== COMPTES, CONNEXION, PARAMETRES =====================
 Les comptes sont enregistrés dans le localStorage de l'appareil (clé sibelco_users_v1).
 Le mot de passe n'est jamais gardé en clair : on stocke une empreinte PBKDF2 salée (fonctions hash() et checkPw()).
 L(fr,en) = renvoie la phrase française ou anglaise selon la langue (pour les textes écrits directement dans le code).
*/
/*SETTINGS*/

/* ---------- COMPTES / CONNEXION / PDF ---------- */
const L=(fr,en)=>lang==='en'?en:fr;
const UKEY='sibelco_users_v1', SESS='sibelco_session';
let users=(()=>{try{const r=JSON.parse(localStorage.getItem(UKEY)); if(Array.isArray(r)) return r;}catch(e){} return [];})();
function saveUsers(){ try{localStorage.setItem(UKEY,JSON.stringify(users));}catch(e){toast(T('storage_full'));} }
const validId=v=>/^[a-z0-9._-]{2,30}$/.test(v);
/* EXPLICATION SUPPLÉMENTAIRE : MOTS DE PASSE : COMMENT ILS SONT PROTEGES (ET LIMITES)
 Le mot de passe n'est jamais stocké en clair : on stocke seulement son EMPREINTE SHA-256 calculée avec un "sel" (texte aléatoire propre à
 chaque compte), donc deux personnes ayant le même mot de passe n'ont pas la même empreinte. Si le navigateur n'a pas crypto.subtle,
 un calcul de secours plus faible est utilisé (préfixe "w").
 ATTENTION : tout reste sur l'appareil. C'est un contrôle d'accès de confort, PAS une vraie sécurité serveur : quelqu'un qui maîtrise
 le navigateur peut lire/modifier les données locales. Ne pas y mettre d'informations confidentielles.
*/
/* EXPLICATION SUPPLÉMENTAIRE : PBKDF2 (version actuelle)
 Les nouveaux mots de passe sont protégés par PBKDF2 : SHA-256 recalculé 100 000 fois. Un seul essai reste instantané pour
 l'utilisateur, mais tester des milliers de mots de passe devient très lent. L'empreinte commence par "p2$".
 Les anciens comptes (SHA-256 simple, ou "w..." de secours) restent acceptés : à la connexion réussie, l'empreinte est
 automatiquement refaite en PBKDF2 (voir checkPw). Sans crypto.subtle (page ouverte en http://), on refuse de créer un mot de passe.
*/
// Décembre 2026 : 310 000 itérations (recommandation OWASP pour PBKDF2-SHA256), empreinte « p3$ ». Les empreintes « p2$ »
// (100 000 itérations) restent acceptées et sont refaites en « p3$ » à la connexion suivante. 8 caractères minimum.
const PW_MIN=8, PBKDF2_ITER=310000, PBKDF2_OLD=100000;
const hexOf=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const hasCrypto=()=>!!(window.crypto&&crypto.subtle);
async function pbkdf2Hex(pw,salt,it){
  if(!hasCrypto()) throw new Error('nocrypto');
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  return hexOf(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:it},k,256));
}
async function hash(pw,salt){ return 'p3$'+await pbkdf2Hex(pw,salt,PBKDF2_ITER); }
// comparaison en temps constant (ne révèle pas à quel caractère les empreintes diffèrent)
function sameHash(a,b){ if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length) return false; let d=0; for(let i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }
// ancien format (avant PBKDF2) : servi UNIQUEMENT à vérifier les comptes existants, jamais à en créer
async function hashLegacy(pw,salt,weak){
  if(weak||!hasCrypto()){ let h=5381; for(const c of salt+pw) h=((h<<5)+h+c.charCodeAt(0))|0; return 'w'+h; }
  return hexOf(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pw)));
}
// vérifie le mot de passe d'un compte ; si c'est un ancien format, le convertit en PBKDF2 (renvoie true/false)
async function checkPw(u,pw){
  if(!u||typeof u.pw!=='string') return false;
  if(u.pw.startsWith('p3$')) return hasCrypto()&&sameHash(await hash(pw,u.salt),u.pw);
  const ok=u.pw.startsWith('p2$')?(hasCrypto()&&sameHash('p2$'+await pbkdf2Hex(pw,u.salt,PBKDF2_OLD),u.pw)):sameHash(await hashLegacy(pw,u.salt,u.pw.startsWith('w')),u.pw);
  if(ok&&hasCrypto()){ try{ u.salt=uid(); u.pw=await hash(pw,u.salt); saveUsers(); }catch(e){} }
  return ok;
}
// fixe un nouveau mot de passe sur un compte (false + message si impossible)
async function setPw(u,pw){
  const min=u.id==='admin'?ADM_MIN:PW_MIN;         // le compte « admin » ouvre tous les appareils : 12 caractères
  if(!pw||pw.length<min){ toast(L(`${min} caractères minimum`,`${min} characters minimum`)); return false; }
  if(WEAK_PW.includes(pw.toUpperCase())){ toast(L('Mot de passe trop simple','Password too simple')); return false; }
  try{ u.salt=uid(); u.pw=await hash(pw,u.salt); u.mustChange=false;
    if(u.id===SITE_ADMIN.id) localStorage.setItem(ADM_KEY,JSON.stringify({salt:u.salt,pw:u.pw,t:Date.now()})),localStorage.setItem('sibelco_adm_new','1');
    return true; }
  catch(e){ toast(L('Ouvrez l’appli en https:// pour gérer les mots de passe','Open the app over https:// to manage passwords')); return false; }
}
// mots de passe refusés (dont l'ancien mot de passe par défaut du compte "aa")
const WEAK_PW=['AAAA','AAAAAA','123456','1234','000000','AZERTY','PASSWORD','MOTDEPASSE','SIBELCO'];
function authShell(inner){
  document.body.classList.add('nolog'); toggleNav(false);
  $('app').innerHTML=`<div class="panel authcard" style="max-width:400px;margin:24px auto"><div class="authlogo"><div class="logo3d"></div><div class="wordmark">SIBELCO</div><h2>${esc(T('app_title'))}</h2><span class="meta">${esc(T('app_sub'))}</span></div>${inner}<div id="aerr" class="box danger hidden" style="margin-top:12px"></div></div>`;
}
const aerr=m=>{ const e=$('aerr'); e.textContent=m; e.classList.remove('hidden'); };
function renderLogin(){
  authShell(`<label>${L('Identifiant','Login')}</label><input id="li" autocomplete="username" autocapitalize="none">
   <label>${L('Mot de passe','Password')}</label><input id="lp" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()">
   <div style="margin-top:14px"><button class="primary" style="width:100%" onclick="doLogin()">${L('Se connecter','Log in')}</button></div>`);
}
function renderSetup(){
  authShell(`<p class="meta">${L('Première utilisation sur cet appareil : créez le compte administrateur (classe 4). Choisissez un mot de passe que vous seul connaissez.','First use on this device: create the administrator account (class 4). Choose a password only you know.')}</p>
   <label>${L('Identifiant (a-z, 0-9)','Login (a-z, 0-9)')}</label><input id="si" autocapitalize="none">
   <label>${L('Nom Prénom','Full name')}</label><input id="sn">
   <label>${L(`Mot de passe (${PW_MIN} caractères min)`,`Password (min ${PW_MIN})`)}</label><input id="sp" type="password" autocomplete="new-password">
   <div style="margin-top:14px"><button class="primary" style="width:100%" onclick="doSetup()">${L('Créer le compte','Create account')}</button></div>`);
}
async function doSetup(){
  if(users.length){ renderLogin(); return; }           // un compte existe déjà : pas de 2e « premier administrateur »
  const id=$('si').value.trim().toLowerCase(), name=$('sn').value.trim(), pw=$('sp').value;
  if(!validId(id)||!name){ aerr(L('Identifiant (a-z, 0-9) et nom requis','Login (a-z, 0-9) and name required')); return; }
  const u={id,name,cls:4,chosen:true,trained:Date.now(),theme:'auto'};
  if(!(await setPw(u,pw))) return;
  users.push(u); saveUsers(); try{localStorage.setItem(SESS,id);}catch(e){} enter(u);
}
/* Écran « changez votre mot de passe » : affiché après la connexion si le compte a un mot de passe provisoire (réinitialisé par
   un référent, ancien mot de passe par défaut "AAAA", ou mot de passe trop court). On n'entre dans l'appli qu'une fois changé. */
function renderForcePw(u){
  FORCE_U=u;
  authShell(`<p class="meta">${L('Votre mot de passe est provisoire ou trop simple : choisissez-en un nouveau pour continuer.','Your password is temporary or too simple: choose a new one to continue.')}</p>
   <label>${L(`Nouveau mot de passe (${PW_MIN} caractères min)`,`New password (min ${PW_MIN})`)}</label><input id="fp1" type="password" autocomplete="new-password">
   <label>${L('Confirmer','Confirm')}</label><input id="fp2" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')doForcePw()">
   <div style="margin-top:14px"><button class="primary" style="width:100%" onclick="doForcePw()">${L('Enregistrer et continuer','Save and continue')}</button></div>`);
}
let FORCE_U=null;
async function doForcePw(){
  const u=FORCE_U; if(!u) return renderLogin();
  if($('fp1').value!==$('fp2').value){ aerr(L('Les deux mots de passe sont différents','The two passwords differ')); return; }
  if(!(await setPw(u,$('fp1').value))) return;
  saveUsers(); FORCE_U=null; try{localStorage.setItem(SESS,u.id);}catch(e){} enter(u); toast(L('Mot de passe modifié','Password changed'));
}
/* EXPLICATION SUPPLÉMENTAIRE : CONNEXION
 On retrouve le compte par son identifiant, on recalcule l'empreinte du mot de passe saisi avec le sel du compte et on la compare.
 Si c'est bon : l'identifiant est mémorisé (clé SESS) pour rester connecté au prochain lancement, puis enter(u) ouvre l'accueil.
*/
/* Après plusieurs erreurs, on impose une attente qui double à chaque échec (2 s, 4 s, 8 s... max 60 s) : deviner un mot de passe
   en essayant au hasard devient très long. Le compteur est gardé dans sessionStorage (remis à zéro à la fermeture de l'appli). */
let loginBusy=false;
async function doLogin(){
  if(loginBusy) return;
  // compteur d'échecs gardé dans localStorage : fermer / rouvrir l'appli ne le remet plus à zéro
  let fails=0, until=0; try{ fails=+localStorage.getItem('sibelco_lfail')||0; until=+localStorage.getItem('sibelco_lwait')||0; }catch(e){}
  if(Date.now()<until){ aerr(L(`Trop d’essais : patientez ${Math.ceil((until-Date.now())/1000)} s`,`Too many attempts: wait ${Math.ceil((until-Date.now())/1000)} s`)); return; }
  const id=$('li').value.trim().toLowerCase(), pw=$('lp').value, u=users.find(x=>x.id===id);
  loginBusy=true; let ok=false; try{ ok=await checkPw(u,pw); }catch(e){} loginBusy=false;
  if(!ok){
    fails++; try{ localStorage.setItem('sibelco_lfail',fails); if(fails>=3) localStorage.setItem('sibelco_lwait',Date.now()+Math.min(15*60000,1000*2**(fails-2))); }catch(e){}   // 2 s, 4 s, 8 s… jusqu'à 15 min
    aerr(L('Identifiant ou mot de passe incorrect','Wrong login or password')); return;
  }
  try{ localStorage.removeItem('sibelco_lfail'); localStorage.removeItem('sibelco_lwait'); }catch(e){}
  if(u.mustChange||pw.length<PW_MIN||WEAK_PW.includes(pw.toUpperCase())){ u.mustChange=true; saveUsers(); renderForcePw(u); return; }
  try{localStorage.setItem(SESS,u.id);}catch(e){} enter(u);
}
function enter(u){ settings=u; document.body.classList.remove('nolog'); applyTheme(); applyStatic(); if(isPinned()) toggleNav(true); renderHome(); }
function logout(){
  try{localStorage.removeItem(SESS);}catch(e){}
  settings={name:'',cls:0,chosen:true,trained:0,theme:'auto'}; state.done={}; document.documentElement.removeAttribute('data-theme'); renderLogin();
}
/*
 COMPTE ADMINISTRATEUR : il n'y a PLUS de compte ni de mot de passe par défaut écrits dans le code (l'ancien compte "aa" / "AAAA"
 était lisible par tous puisque le code est public).
   - Nouvel appareil sans aucun compte -> écran « Première utilisation » : la personne crée SON compte administrateur (classe 4).
   - Appareil qui a encore l'ancien compte "aa" -> il continue de marcher, mais à la connexion avec "AAAA" (ou tout mot de passe
     trop simple) l'appli oblige à choisir un nouveau mot de passe avant d'entrer (renderForcePw).
   - Garde-fou : s'il reste des comptes mais plus aucun administrateur, le compte de plus haute classe est remis administrateur.
 Mot de passe oublié par l'administrateur : un autre administrateur peut le réinitialiser (Paramètres > Travailleurs) ; sinon,
 restaurer une sauvegarde complète (.json) ou vider les données du site dans le navigateur (on repart de « Première utilisation »).
*/
/* COMPTE ADMINISTRATEUR DU SITE (identifiant « admin ») : le MÊME sur tous les appareils.
   POUR CHANGER SON MOT DE PASSE : se connecter en « admin », Paramètres > Mon compte > Mot de passe, puis Paramètres > Publier.
   Rien à modifier dans le code : la nouvelle EMPREINTE (PBKDF2, 310 000 itérations) part dans donnees.json et chaque appareil la reprend.
   Les valeurs ci-dessous ne servent que tant qu'aucun changement n'a été publié. */
const SITE_ADMIN={id:'admin',name:'Administrateur du site',cls:4,salt:'sibelco-admin-site-v1',pw:'p3$7c228a4dc2b46e10111548ae57dde516100dbf93fac75f15fdab50894926b0fd'};
const ADM_KEY='sibelco_adm_v1', ADM_MIN=12;
const admOk=a=>!!a&&typeof a.salt==='string'&&/^[\w.-]{6,80}$/.test(a.salt)&&typeof a.pw==='string'&&/^p3\$[0-9a-f]{64}$/.test(a.pw)&&Number.isFinite(a.t)&&a.t<=Date.now()+864e5;
const admGet=()=>{ try{ const a=JSON.parse(localStorage.getItem(ADM_KEY)); return admOk(a)?{salt:a.salt,pw:a.pw,t:a.t}:null; }catch(e){ return null; } };
function admTake(a){ if(!admOk(a)) return; const c=admGet(); if(c&&c.t>=a.t) return; try{ localStorage.setItem(ADM_KEY,JSON.stringify({salt:a.salt,pw:a.pw,t:a.t})); }catch(e){} }
function ensureSiteAdmin(){
  const ref=admGet()||SITE_ADMIN;
  let u=users.find(x=>x.id===SITE_ADMIN.id);
  if(!u){ u={id:SITE_ADMIN.id,name:SITE_ADMIN.name,chosen:true,trained:Date.now(),theme:'auto'}; users.push(u); }
  if(u.pw!==ref.pw||u.salt!==ref.salt||u.cls!==4||u.mustChange){ Object.assign(u,{cls:4,salt:ref.salt,pw:ref.pw,mustChange:false,fixe:true}); saveUsers(); }
}
function migrateAdmin(){
  ensureSiteAdmin();
  if(!users.length||users.some(u=>u.cls>=4)) return;
  const top=users.slice().sort((a,b)=>(b.cls||0)-(a.cls||0))[0]; top.cls=4; saveUsers();
}
/*
 boot() = DEMARRAGE : vérifie qu'un administrateur existe, traduit l'interface, puis
   - si une session est mémorisée -> on entre directement (enter) ; sinon écran de connexion (ou création du 1er compte).
*/
/* EXPLICATION SUPPLÉMENTAIRE : DEMARRAGE DE L'APPLICATION
 migrateAdmin() vérifie qu'il reste un administrateur ; applyStatic() traduit les textes fixes ; puis trois cas :
   - une session mémorisée existe -> enter(u) (accueil direct) ; - aucun compte -> renderSetup() (création du 1er compte) ;
   - sinon -> renderLogin(). boot() est lancé par safeBoot() tout en bas du fichier.
*/
/*
 ===================== FLOWSHEET INTERACTIF =====================
 Principe : le plan d'origine (PDF constructeur) est converti en SVG vectoriel, SANS le redessiner : les formes sont donc
 exactement celles du plan. Par-dessus, on pose des zones invisibles cliquables (une par équipement).
   - souris sur une zone  -> bulle avec photo + rôle de l'équipement
   - clic sur une zone    -> ouvre la fiche constructeur liée (sur téléphone : 1er toucher = bulle, bouton "Ouvrir la fiche")
 Chaque SITE = 1 fichier dans le dossier "flowsheets/" : <site>.js (contient le plan et la liste des équipements).
 POUR AJOUTER UN SITE : déposez le fichier dans "flowsheets/", ajoutez une ligne dans FLOW_SITES ci-dessous,
 puis ajoutez-le dans la liste OPTIONAL de sw.js (et lancez maj-version.ps1 pour changer le numéro de version du cache).
 POUR SUPPRIMER UN SITE : supprimez le fichier de "flowsheets/" sur Git (la ligne FLOW_SITES et celle de sw.js peuvent rester) ;
 puis, sur chaque appareil, Flowsheet > Supprimer > « Vider le cache » : le site disparaît de la liste (détection automatique aussi au démarrage).
*/
//  MODIFIABLE : liste des sites (un plan par site)
const FLOW_SITES=[
 {id:'saint-romain', name:'Saint-Romain-le-Puy', js:'./flowsheets/saint-romain.js'},
 {id:'Reims', name:'Reims', js:'./flowsheets/Reims.js'}
];
/* Flowsheets créés ou importés avec l'onglet « Convertisseur » (gardés sur cet appareil) : ajoutés à la liste au démarrage.
   Si un site publié a le même id, la version publiée (fichier) l'emporte. */
const CVKEY='sibelco_flowsites_v1';
const cvList=()=>{ try{ return JSON.parse(localStorage.getItem(CVKEY))||[]; }catch(e){ return []; } };
cvList().forEach(s=>{ if(s&&s.id&&!FLOW_SITES.some(x=>x.id===s.id)) FLOW_SITES.push({id:s.id,name:s.name||s.id,js:'',custom:true}); });
/* Flowsheets « supprimés » : retirés de la liste (le fichier publié n'est jamais effacé) et rangés dans FLOW_OFF pour pouvoir les rétablir. */
const FHKEY='sibelco_flowhidden_v1';
const fhGet=()=>{ try{ return JSON.parse(localStorage.getItem(FHKEY))||{}; }catch(e){ return {}; } };
const FLOW_OFF=[];
Object.keys(fhGet()).forEach(id=>{ const i=FLOW_SITES.findIndex(s=>s.id===id); if(i>=0&&fhGet()[id]) FLOW_OFF.push(...FLOW_SITES.splice(i,1)); });
/* Noms des flowsheets modifiés par l'administrateur : {id: nom}. Appliqués au démarrage à tous les sites (publiés, locaux, supprimés). */
const FNKEY='sibelco_flowname_v1';
const fnGet=()=>{ try{ return JSON.parse(localStorage.getItem(FNKEY))||{}; }catch(e){ return {}; } };
FLOW_SITES.concat(FLOW_OFF).forEach(s=>{ const n=fnGet()[s.id]; if(n) s.name=n; });
/* Les infos saisies dans l'appli (photo, description, fiche liée) sont gardées à part, par site et par équipement : FL.ov[site][tag] */
const FLKEY='sibelco_flow_v1';
const FL={site:null,data:null,svg:null,vb:null,full:null,ov:(()=>{try{return JSON.parse(localStorage.getItem(FLKEY))||{};}catch(e){return {};}})(),show:false,edit:false,cache:{},pin:null,ptr:new Map(),moved:0};
function flSave(){ try{localStorage.setItem(FLKEY,JSON.stringify(FL.ov));}catch(e){toast(T('storage_full'));} }
const flEq=tag=>FL.data&&FL.data.equipment.find(e=>e.tag===tag);
/* TRADUCTION des équipements du plan : les plans (flowsheets/<site>.js) sont écrits en français ; en anglais, le « type » et la
   « description » sont traduits avec ces deux tables (clé = texte français EXACT du plan). Un texte absent de la table reste en français.
   Les textes modifiés à la main dans l'appli (« Modifier les infos ») ne sont pas traduits : ils s'affichent tels que saisis.
   POUR UN NOUVEAU SITE : soit ajoutez ici les types / descriptions nouveaux, soit (plus simple) mettez directement "kind_en" et "desc_en"
   dans chaque équipement du fichier du site (c'est ce que fait Reims.js) : ils passent avant ces tables. */
const FL_EN_KIND={'Aspiration':'Dust extraction',"Vanne d'aiguillage motorisée":'Motorised diverter valve','Crible / bande vibrante':'Screen / vibrating belt','Trémie / bunker':'Hopper / bunker','Trémie tampon':'Buffer hopper','Broyeur / briseur':'Crusher / breaker','Machine C':'C machine','Trieur optique':'Optical sorter','Répartiteur / diviseur':'Splitter / divider','Équipement EC':'EC equipment','Élévateur':'Elevator','Séparateur magnétique (overband)':'Magnetic separator (overband)','Séparateur magnétique':'Magnetic separator','Séparateur métaux non ferreux':'Non-ferrous metal separator','Convoyeur à bande':'Belt conveyor','Trémie':'Hopper','Ventilation / filtration':'Ventilation / filtration','Filtre / cyclone':'Filter / cyclone'};
const FL_EN_DESC={"Point d'aspiration des poussières.":'Dust extraction point.',"Aiguille le flux de produit vers l'une ou l'autre des voies.":'Diverts the product flow to one lane or the other.','Équipement vibrant avec moteurs et détection de température.':'Vibrating equipment with motors and temperature detection.','Bunker de stockage.':'Storage bunker.','Trémie tampon avec détecteurs de niveau haut (GSH) et bas (GSL).':'Buffer hopper with high (GSH) and low (GSL) level detectors.','Équipement de réduction de granulométrie.':'Particle-size reduction equipment.','Équipement principal du circuit (à décrire).':'Main equipment of the circuit (to be described).',"Trieur optique : caméras + buses d'éjection (PT = détecteur, EJ = éjecteur).":'Optical sorter: cameras + ejection nozzles (PT = detector, EJ = ejector).','Répartit ou dévie le flux de produit entre plusieurs voies.':'Splits or diverts the product flow between several lanes.','À décrire.':'To be described.',"Élévateur qui remonte le produit vers l'étage supérieur.":'Elevator that lifts the product to the upper floor.','Retire les métaux ferreux du flux de produit.':'Removes ferrous metals from the product flow.','Séparation magnétique (à préciser).':'Magnetic separation (to be specified).','Retire les métaux non ferreux du flux de produit.':'Removes non-ferrous metals from the product flow.','Convoyeur de transport du produit (moteur, variateur de fréquence, contrôle de dérive de bande).':'Product conveyor (motor, frequency drive, belt drift control).',"Trémie d'alimentation ou de stockage.":'Feed or storage hopper.',"Organe de ventilation ou de filtration du circuit d'air.":'Ventilation or filtration component of the air circuit.',"Séparation des poussières de l'air aspiré.":'Separates dust from the extracted air.'};
const flTr=(s,m)=>(lang==='en'&&s&&m[s])||s||'';
/* infos d'un équipement = données du plan (traduites selon la langue) + corrections saisies dans l'appli */
function flInfo(tag){
  const e=flEq(tag)||{tag}, o=((FL.ov[FL.site]||{})[tag])||{};
  const f=flFiche(tag), mx=flMx(tag);
  return {tag, name:o.name||e.name||tag, kind:(lang==='en'&&e.kind_en)||flTr(e.kind,FL_EN_KIND), model:(mx&&[mx.brand,mx.model].filter(Boolean).join(' · '))||e.model||'', desc:o.desc||(lang==='en'&&e.desc_en)||flTr(e.desc,FL_EN_DESC), photo:o.photo||(mx&&mx.photo)||e.photo||(f&&f.cover)||'', fiche:f, linked:!!f, mx};
}
/* machine de la rubrique « Machines » (machines.js) qui correspond au repère : « RDW 116 », « MOG 91 », « BINDER 76 », « CL4 »…
   Le flowsheet ouvre alors la page de la machine (infos à jour, tutos et fiches de CETTE machine, vue 3D) au lieu d'une simple fiche. */
function flMx(tag){ try{ return typeof mxInfo==='function'?mxInfo(tag):null; }catch(e){ return null; } }
function flMach(tag){ const m=flMx(tag); if(!m) return; flTipHide(); renderMachine(m.k);
}
/* fiche constructeur liée : choisie à la main, sinon trouvée automatiquement si le titre/machine de la fiche contient le repère (ex. "CL4") */
function flFiche(tag){
  const o=((FL.ov[FL.site]||{})[tag])||{};
  if(o.fiche){ const f=fiches.find(x=>x.id===o.fiche); if(f) return f; }
  const re=new RegExp('(^|[^A-Za-z0-9])'+tag.replace(/[-.]/g,'\\$&')+'([^A-Za-z0-9]|$)','i');
  return fiches.find(f=>f.type==='constructeur'&&(re.test(f.title||'')||re.test(f.machine||'')))||null;
}
/* chargement par balise <script> (fonctionne en ouvrant index.html directement, sans serveur) */
window.FLOW_PACK=window.FLOW_PACK||{};
function flLoad(id){
  return new Promise((ok,ko)=>{
    if(FLOW_PACK[id]) return ok(FLOW_PACK[id]);
    const cs=FLOW_SITES.find(x=>x.id===id);
    if(cs&&cs.custom){ idbGet('flowsite:'+id).then(p=>{ if(p&&p.svg&&p.data){ FLOW_PACK[id]=p; ok(p); } else ko(); }).catch(ko); return; }
    const s=FLOW_SITES.find(x=>x.id===id), el=document.createElement('script');
    el.src=s.js; el.onload=()=>FLOW_PACK[id]?ok(FLOW_PACK[id]):ko(); el.onerror=()=>ko(); document.head.appendChild(el);
  });
}
function renderFlow(id){
  state.section='flowsheet'; state.view='flow'; $('filters').classList.add('hidden'); buildNav();
  if(!FLOW_SITES.length){ $('app').innerHTML=`<div class="row noprint" style="margin:8px 0;gap:8px"><h2 style="margin:0">${esc(T('nav_flow'))}</h2>${isAdmin()?`<button class="primary" onclick="renderConv(true)">＋ ${esc(cvT('cv_add_btn'))}</button>`:''}</div><p class="meta">${L('Aucun flowsheet.','No flowsheet.')}</p>${isAdmin()?cvOffBox('flow'):''}`; return; }
  FL.site=id||FL.site; if(!FLOW_SITES.some(x=>x.id===FL.site)) FL.site=FLOW_SITES[0].id; FL.pin=null; FL.zedit=false; FL.zd=null;
  $('app').innerHTML=`<div class="row noprint" style="margin:8px 0;gap:8px;flex-wrap:wrap">
    <h2 style="margin:0">${esc(T('nav_flow'))}</h2>
    <select id="flSite" style="width:auto" title="${esc(L('Choisir le site','Choose the site'))}" aria-label="${esc(L('Site','Site'))}" onchange="renderFlow(this.value)">${FLOW_SITES.map(s=>`<option value="${s.id}" ${s.id===FL.site?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
    <input id="flQ" type="search" list="flDl" placeholder="${esc(L('Chercher un repère (ex : CL4, T12…)','Find a tag (e.g. CL4, T12…)'))}" style="min-width:190px;flex:1;max-width:280px" onchange="flFind(this.value)" onkeydown="if(event.key==='Enter')flFind(this.value)"><datalist id="flDl"></datalist>
    <button onclick="flZoom(.6)" title="Zoom +">＋</button><button onclick="flZoom(1/.6)" title="Zoom −">−</button>
    <button onclick="flFit()">${L('Vue d’ensemble','Fit')}</button>
    <button id="flShow" onclick="flToggleShow()" aria-pressed="false">${L('Voir les zones','Show zones')}</button>
    ${isAdmin()?`<button id="flAdmBtn" onclick="flAdmToggle()" aria-pressed="false">${L('Modifier','Edit')}</button><button onclick="renderConv(true)">${esc(cvT('cv_add_btn'))}</button><button onclick="renderDel()">${esc(cvT('cv_del_btn'))}</button>`:''}
  </div>
  ${isAdmin()?flAdmHTML():''}
  <div id="flZbar" class="box noprint hidden" style="margin:6px 0"><b>${L('Modifier les cases','Edit zones')}</b> · ${L('Mode « Dessiner » : glissez sur le plan pour tracer un rectangle, puis indiquez le repère. Cliquez une case existante pour la supprimer.','“Draw” mode: drag on the plan to draw a rectangle, then enter the tag. Click an existing zone to delete it.')}
    <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button id="flZd" class="primary" onclick="flZMode(true)">${L('Dessiner','Draw')}</button><button id="flZp" onclick="flZMode(false)">${L('Déplacer le plan','Move the plan')}</button><button onclick="flZReset()">${L('Rétablir les cases d’origine','Restore original zones')}</button><button onclick="flToggleZedit()">${L('Terminer','Done')}</button></div></div>
  <div id="flBox" class="flbox"><div class="meta" style="padding:20px">${L('Chargement du flowsheet…','Loading flowsheet…')}</div><div id="flTip" class="fltip" hidden></div></div>
  <p class="meta noprint" style="margin:6px 0 0">${L('Molette / pincer : zoom · glisser : déplacer · survol : photo et rôle · clic : fiche constructeur.','Wheel / pinch: zoom · drag: pan · hover: photo and role · click: manufacturer sheet.')}</p>`;
  flLoad(FL.site).then(({svg,data})=>{
    FL.data=data; const box=$('flBox'); if(!box||state.view!=='flow') return;
    box.insertAdjacentHTML('afterbegin',svg);
    const el=box.querySelector('svg'); box.querySelector('.meta')&&box.querySelector('.meta').remove();
    FL.svg=el; el.removeAttribute('width'); el.removeAttribute('height'); el.setAttribute('class','flsvg');
    const [x,y,w,h]=data.viewBox; FL.full={x,y,w,h};
    flBuildHot();
    flDlFill();
    flBind(box); flFit();
    // venu d'une page machine (« Voir sur le flowsheet du site ») : zoom et clignotement sur cette machine
    if(window.FL_GOTO){ const k=window.FL_GOTO; window.FL_GOTO=null; const eq=(data.equipment||[]).find(q=>{ const m=flMx(q.tag); return m&&m.k===k; }); if(eq) setTimeout(()=>flFind(eq.tag),60); }
  }).catch(()=>{ const b=$('flBox'); if(b) b.innerHTML=`<div class="box danger" style="margin:12px">${L('Flowsheet introuvable (fichiers du dossier « flowsheets/ » manquants).','Flowsheet not found (missing files in the "flowsheets/" folder, ).')}</div>`; });
  window.scrollTo(0,0);
}
/* les zones qui ont une fiche liée sont repérées (liseré vert quand "Voir les zones" est actif) */
function flMarkLinks(){ document.querySelectorAll('#flHot .fh').forEach(r=>r.classList.toggle('ln',!!(flMx(r.dataset.tag)||flFiche(r.dataset.tag)))); }
/* ---- panneau « Modifier » (administrateur uniquement) : tout est regroupé ici ---- */
function flAdmHTML(){
  const s=FLOW_SITES.find(x=>x.id===FL.site)||{name:'',id:''};
  const off=FLOW_OFF.length?`<div class="fladm-line"><span class="fladm-lb">${L('Supprimés','Deleted')}</span><div class="fladm-off">`+FLOW_OFF.map(o=>`<span class="fladm-chip"><b>${esc(o.name)}</b><button class="small" onclick="flPurgeOff('${esc(o.id)}')">${L('Vider le cache','Clear cache')}</button><button class="small" onclick="cvRestore('${esc(o.id)}','flow')">${L('Rétablir','Restore')}</button></span>`).join('')+`<button class="small" onclick="flPurgeOff()">${L('Tout vider','Clear all')}</button></div></div>`:'';
  return `<div id="flAdm" class="box noprint fladm hidden">
   <div class="fladm-line" style="border-top:0"><span class="fladm-lb">${L('Nom','Name')}</span><input id="flRn" value="${esc(s.name)}" maxlength="60" aria-label="${esc(L('Nom du flowsheet','Flowsheet name'))}" onkeydown="if(event.key==='Enter')flRename()"><button class="small primary" onclick="flRename()">${L('Renommer','Rename')}</button></div>
   <div class="fladm-line"><span class="fladm-lb">${L('Plan','Plan')}</span><button class="small" id="flZ" onclick="flToggleZedit()" aria-pressed="false">${L('Modifier les cases','Edit zones')}</button><span class="meta">${L('Cliquez un équipement sur le plan pour modifier sa photo, sa description et sa fiche.','Click an item on the plan to edit its photo, description and sheet.')}</span></div>
   <div class="fladm-line"><span class="fladm-lb">${L('Gestion','Manage')}</span><button class="small" onclick="flClearCache()">${L('Vider le cache','Clear cache')}</button></div>
  </div>`;
}
function flAdmToggle(){
  if(!isAdmin()) return needAdm();
  const p=$('flAdm'); if(!p) return;
  const open=!p.classList.toggle('hidden'), b=$('flAdmBtn');
  if(b){ b.setAttribute('aria-pressed',open); b.classList.toggle('primary',open); }
  if(open){ if(!FL.edit&&!FL.zedit) flToggleEdit(true); }
  else{ if(FL.zedit) flToggleZedit(); if(FL.edit) flToggleEdit(true); }
}
function flSetName(id,n){
  const s=FLOW_SITES.concat(FLOW_OFF).find(x=>x.id===id); if(!s) return;
  s.name=n;
  try{
    const m=fnGet(); m[id]=n; localStorage.setItem(FNKEY,JSON.stringify(m));
    const l=cvList(), x=l.find(y=>y.id===id); if(x){ x.name=n; localStorage.setItem(CVKEY,JSON.stringify(l)); }
  }catch(e){ toast(T('storage_full')); }
  try{ bkSchedule(); }catch(e){}
}
function flRename(){
  if(!isAdmin()) return needAdm();
  const id=FL.site, s=FLOW_SITES.find(x=>x.id===id), inp=$('flRn'); if(!s||!inp) return;
  const n=inp.value.trim().replace(/\s+/g,' ');
  if(!n) return toast(L('Indiquez un nom.','Enter a name.'));
  if(n===s.name) return;
  flSetName(id,n);
  renderFlow(id); flAdmToggle(); toast(L('Flowsheet renommé','Flowsheet renamed'));
}
async function flClearCache(){
  if(!isAdmin()) return needAdm();
  if(!(await askOk(L('Vider le cache des flowsheets sur cet appareil ? Les plans publiés seront retéléchargés. Les flowsheets créés ici, leurs cases et leurs infos ne sont pas effacés.','Clear the flowsheet cache on this device? Published plans will be downloaded again. Flowsheets created here, their zones and info are not erased.')))) return;
  try{
    FLOW_SITES.concat(FLOW_OFF).forEach(s=>{ if(!s.custom) delete FLOW_PACK[s.id]; });
    FL.cache={};
    document.querySelectorAll('script[src*="flowsheets/"]').forEach(e=>e.remove());
    if(window.caches){
      for(const k of await caches.keys()){
        const c=await caches.open(k);
        for(const r of await c.keys()) if(/\/flowsheets\//.test(r.url)) await c.delete(r);
      }
    }
    await Promise.all(FLOW_SITES.filter(s=>!s.custom&&s.js).map(s=>fetch(s.js,{cache:'reload'}).catch(()=>{})));
    const nGone=await flPruneMissing();
    if(!nGone){ if(state.view==='del') renderDel(); else if(state.view==='conv') cvRedraw(); else { renderFlow(FL.site); flAdmToggle(); } }
    toast(nGone?L('Cache vidé : '+nGone+' flowsheet(s) supprimé(s) du dépôt retiré(s) de la liste',nGone+' flowsheet(s) deleted from the repository removed from the list'):L('Cache des flowsheets vidé','Flowsheet cache cleared'));
  }catch(e){ toast(L('Impossible de vider le cache','Could not clear the cache')); }
}
/* Vider le cache des flowsheets SUPPRIMÉS (id précis, ou tous) : le plan gardé en mémoire et la copie hors-ligne du fichier sont effacés.
   Les cases / infos ajoutées ne sont pas touchées ; si le flowsheet est rétabli, son plan est retéléchargé (connexion nécessaire). */
async function flPurgeOff(id){
  if(!isAdmin()) return needAdm();
  const list=id?FLOW_OFF.filter(x=>x.id===id):FLOW_OFF.slice();
  if(!list.length) return toast(L('Aucun flowsheet supprimé.','No deleted flowsheet.'));
  if(!(await askOk(L('Vider le cache de '+(id?'« '+list[0].name+' »':'tous les flowsheets supprimés')+' ? Le plan sera retéléchargé s’il est rétabli (connexion nécessaire). Les cases et infos ajoutées sont conservées.','Clear the cache of '+(id?'“'+list[0].name+'”':'all deleted flowsheets')+'? The plan will be downloaded again if restored (connection needed). Added zones and info are kept.')))) return;
  try{
    list.forEach(s=>{ delete FLOW_PACK[s.id]; if(s.js) document.querySelectorAll('script[src]').forEach(e=>{ if(e.getAttribute('src')===s.js) e.remove(); }); });
    if(window.caches){
      for(const k of await caches.keys()){
        const c=await caches.open(k);
        for(const r of await c.keys()) if(list.some(s=>s.js&&r.url.endsWith(s.js.replace(/^\./,'')))) await c.delete(r);
      }
    }
    toast(L('Cache des flowsheets supprimés vidé','Cache of deleted flowsheets cleared'));
  }catch(e){ toast(L('Impossible de vider le cache','Could not clear the cache')); }
}
/* Flowsheets dont le FICHIER a été supprimé du dépôt : on interroge le serveur (sans passer par le cache) ; si le fichier n'existe plus
   (erreur 404/410, ou page HTML renvoyée à la place), le flowsheet disparaît de la liste et sa copie hors-ligne est effacée.
   Hors connexion ou en cas d'erreur réseau : on ne touche à rien. Appelée au démarrage et par « Vider le cache des flowsheets ». */
async function flPruneMissing(){
  const pub=FLOW_SITES.concat(FLOW_OFF).filter(s=>!s.custom&&s.js), gone=[];
  await Promise.all(pub.map(s=>fetch(s.js,{method:'HEAD',cache:'no-store'}).then(r=>{
    const ct=(r.headers.get('content-type')||'').toLowerCase();
    if(r.status===404||r.status===410||(r.ok&&ct.includes('text/html'))) gone.push(s);
  }).catch(()=>{})));
  if(!gone.length) return 0;
  for(const s of gone){
    delete FLOW_PACK[s.id];
    document.querySelectorAll('script[src]').forEach(e=>{ if(e.getAttribute('src')===s.js) e.remove(); });
    [FLOW_SITES,FLOW_OFF].forEach(a=>{ const i=a.findIndex(x=>x.id===s.id); if(i>=0) a.splice(i,1); });
  }
  try{
    if(window.caches){
      for(const k of await caches.keys()){
        const c=await caches.open(k);
        for(const r of await c.keys()) if(gone.some(s=>r.url.endsWith(s.js.replace(/^\./,'')))) await c.delete(r);
      }
    }
  }catch(e){}
  try{
    if(state.section==='flowsheet'){ if(state.view==='del') renderDel(); else if(state.view==='conv') cvRedraw(); else renderFlow(FL.site); }
    else buildNav();
  }catch(e){}
  return gone.length;
}
window.addEventListener('load',()=>setTimeout(()=>{ flPruneMissing().catch(()=>{}); },1500));
function flDelete(){ if(!isAdmin()) return needAdm(); if(FL.site) cvDelete(FL.site,'flow'); }
function flToggleShow(){ FL.show=!FL.show; $('flBox').classList.toggle('flshow',FL.show); $('flShow').setAttribute('aria-pressed',FL.show); $('flShow').classList.toggle('primary',FL.show); }
function flToggleEdit(quiet){ if(!isAdmin()) return needAdm(); FL.edit=!FL.edit; const fe=$('flEdit'); if(fe){ fe.setAttribute('aria-pressed',FL.edit); fe.classList.toggle('primary',FL.edit); } if(quiet!==true) toast(FL.edit?L('Mode modification : cliquez un équipement pour le modifier','Edit mode: click an item to edit it'):L('Mode lecture','Read mode')); flTipHide(); }
/* ---- vue (zoom / déplacement) : on modifie le viewBox du SVG, donc le dessin reste net à tous les zooms ---- */
function flSetVB(v){
  const box=$('flBox'); if(!box||!FL.svg) return; const r=box.getBoundingClientRect(); const asp=r.height/Math.max(1,r.width);
  v.w=Math.min(FL.full.w*1.3,Math.max(110,v.w)); v.h=v.w*asp;
  v.x=Math.min(FL.full.x+FL.full.w-v.w*.15,Math.max(FL.full.x-v.w*.85,v.x)); v.y=Math.min(FL.full.y+FL.full.h-v.h*.15,Math.max(FL.full.y-v.h*.85,v.y));
  FL.vb=v; FL.svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`);
}
function flFit(){ const box=$('flBox'); if(!box||!FL.full) return; const r=box.getBoundingClientRect(); const asp=r.height/Math.max(1,r.width);
  let w=FL.full.w, h=w*asp; if(h<FL.full.h){ h=FL.full.h; w=h/asp; } flSetVB({x:FL.full.x+(FL.full.w-w)/2,y:FL.full.y+(FL.full.h-h)/2,w,h}); }
function flZoom(k,cx,cy){ const v=FL.vb; if(!v) return; if(cx===undefined){ cx=v.x+v.w/2; cy=v.y+v.h/2; }
  const nw=Math.min(FL.full.w*1.3,Math.max(110,v.w*k)), kk=nw/v.w; flSetVB({x:cx-(cx-v.x)*kk,y:cy-(cy-v.y)*kk,w:nw,h:v.h*kk}); }
function flPt(e){ const r=$('flBox').getBoundingClientRect(),v=FL.vb; return {x:v.x+(e.clientX-r.left)/r.width*v.w,y:v.y+(e.clientY-r.top)/r.height*v.h}; }
/* recherche : zoom sur l'équipement et clignotement */
function flFind(q){ q=(q||'').trim().toUpperCase(); if(!q||!FL.data) return;
  const tags=flTags(), tag=tags.find(t=>t.toUpperCase()===q)||tags.find(t=>t.toUpperCase().startsWith(q));
  const r0=tag&&[...document.querySelectorAll('#flHot .fh')].find(r=>r.dataset.tag===tag);
  if(!r0){ toast(L('Repère introuvable','Tag not found')); return; }
  const x=+r0.getAttribute('x'), y=+r0.getAttribute('y'), w=+r0.getAttribute('width'), h=+r0.getAttribute('height'), w2=380;
  flSetVB({x:x+w/2-w2/2,y:y+h/2-w2*(FL.vb.h/FL.vb.w)/2,w:w2,h:0});
  document.querySelectorAll('#flHot .fh').forEach(r=>{ if(r.dataset.tag===tag){ r.classList.add('hit'); setTimeout(()=>r.classList.remove('hit'),3200); } });
  const b=r0.getBoundingClientRect(),bx=$('flBox').getBoundingClientRect(); flTipShow(tag,b.left-bx.left+b.width/2,b.top-bx.top+b.height,true); }
/* ---- bulle (survol) ---- */
function flTipHTML(tag){
  const i=flInfo(tag);
  const ph=i.photo?`<img src="${imgUrl(i.photo)}" alt="">`:illEquip(i)?`<img src="${illEquip(i)}" alt="">${illLeg()}`:`<div class="flph">${icoSVG('flowsheet')}<span>${L('Photo à ajouter','Photo to add')}</span></div>`;
  return `${ph}<div class="flt"><b>${esc(i.tag)}</b>${i.name!==i.tag?` · ${esc(i.name)}`:''}<div class="meta">${esc(i.kind)}${i.model?' · '+esc(i.model):''}</div>
   <p>${esc(i.desc)}</p>
   <div class="flgo ${i.mx||i.linked?'ok':''}">${FL.edit?L('Clic : modifier les infos','Click: edit info'):i.mx?L('Clic : ouvrir la machine ','Click: open machine ')+esc(i.mx.label)+L(' (infos, tutos et fiches, 3D)',' (info, tutorials and sheets, 3D)'):i.linked?L('Clic : ouvrir la fiche constructeur → ','Click: open manufacturer sheet → ')+esc(i.fiche.title):L('Aucune fiche constructeur liée','No manufacturer sheet linked')}</div></div>`;
}
function flTipShow(tag,px,py,pinned){
  const t=$('flTip'),box=$('flBox'); if(!t) return; t.innerHTML=flTipHTML(tag)+(pinned?`<div class="row" style="padding:0 10px 10px;gap:6px">${(flMx(tag)&&!FL.edit)?`<button class="primary" onclick="flMach('${tag}')">${L('Ouvrir la machine','Open machine')}</button>`:''}${(flInfo(tag).linked&&!FL.edit)?`<button class="${flMx(tag)?'':'primary'}" onclick="flOpen('${tag}')">${L('Ouvrir la fiche','Open sheet')}</button>`:''}${canEditFiche('constructeur')?`<button onclick="flEditor('${tag}')">${L('Modifier','Edit')}</button>`:''}${isAdmin()&&FL.pinK?`<button class="danger" title="${esc(L('Supprimer cette case','Delete this zone'))}" onclick="flTipDelZone()">× ${L('Supprimer la case','Delete zone')}</button>`:`<button onclick="flTipHide()">×</button>`}</div>`:'');
  t.hidden=false; t.classList.toggle('pin',!!pinned);
  const bw=box.clientWidth,bh=box.clientHeight,tw=t.offsetWidth,th=t.offsetHeight;
  let x=px+16,y=py+16; if(x+tw>bw-6) x=px-tw-16; if(y+th>bh-6) y=py-th-16; t.style.left=Math.max(6,x)+'px'; t.style.top=Math.max(6,y)+'px';
}
function flTipHide(){ const t=$('flTip'); if(t){ t.hidden=true; t.classList.remove('pin'); } FL.pin=null; FL.pinK=null; }
/* croix de la bulle (administrateur) : supprime la case cliquée du plan (on peut la remettre avec « Rétablir les cases d’origine ») */
async function flTipDelZone(){ const k=FL.pinK, tag=FL.pin; if(!k) return flTipHide(); const ok=typeof askOk==='function'?await askOk(L('Supprimer la case « '+tag+' » du flowsheet ?','Delete the zone “'+tag+'” from the flowsheet?')):confirm(L('Supprimer cette case ?','Delete this zone?')); if(!ok) return; flTipHide(); flZoneDel(k); }
function flOpen(tag){ const i=flInfo(tag); if(i.fiche){ flTipHide(); openFiche(i.fiche.id); } else toast(L('Aucune fiche constructeur liée à cet équipement','No manufacturer sheet linked to this item')); }
/* ---- souris, doigts, molette ---- */
function flBind(box){
  const hot=e=>e.target.closest&&e.target.closest('.fh');
  box.addEventListener('pointermove',e=>{
    if(FL.ptr.has(e.pointerId)){
      const p=FL.ptr.get(e.pointerId), dx=e.clientX-p.x, dy=e.clientY-p.y; FL.moved+=Math.abs(dx)+Math.abs(dy); p.x=e.clientX; p.y=e.clientY;
      if(FL.ptr.size===2){ const [a,b]=[...FL.ptr.values()], d=Math.hypot(a.x-b.x,a.y-b.y); if(FL.d0){ const r=box.getBoundingClientRect(); const c=flPt({clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2}); flZoom(FL.d0/d,c.x,c.y); } FL.d0=d; return; }
      if(FL.zd&&FL.ptr.size===1&&FL.moved>6){ flDrawMove(e); return; }
      if(FL.moved>6){ const r=box.getBoundingClientRect(),v=FL.vb; flSetVB({x:v.x-dx/r.width*v.w,y:v.y-dy/r.height*v.h,w:v.w,h:v.h}); flTipHide(); return; }
    }
    if(e.pointerType==='mouse'&&!FL.ptr.size&&!FL.zedit&&!FL.pin){ const h=hot(e); if(h){ const r=box.getBoundingClientRect(); flTipShow(h.dataset.tag,e.clientX-r.left,e.clientY-r.top,false); } else if(!FL.pin) flTipHide(); }
  });
  box.addEventListener('pointerdown',e=>{ if(e.target.closest('#flTip')) return; FL.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(FL.ptr.size===1) FL.moved=0; FL.zd=(FL.zedit&&FL.zdraw&&FL.ptr.size===1)?flPt(e):null; FL.d0=0; box.setPointerCapture&&box.setPointerCapture(e.pointerId); });
  const up=e=>{
    const was=FL.ptr.has(e.pointerId); FL.ptr.delete(e.pointerId); FL.d0=0; if(!was) return;
    if(FL.zedit&&flZUp(e)) return;
    if(FL.moved<=6&&FL.ptr.size===0){
      const el=document.elementFromPoint(e.clientX,e.clientY), h=el&&el.closest&&el.closest('.fh');
      if(h){ const tag=h.dataset.tag; FL.pinK=h.dataset.k;
        if(FL.edit) flEditor(tag);
        else if(e.pointerType==='mouse'){ if(flMx(tag)&&!canEditFiche('constructeur')) flMach(tag); else if(flInfo(tag).linked&&!canEditFiche('constructeur')) flOpen(tag); else { FL.pin=tag; flTipShow(tag,e.clientX-box.getBoundingClientRect().left,e.clientY-box.getBoundingClientRect().top,true); } }
        else { const r=box.getBoundingClientRect(); FL.pin=tag; flTipShow(tag,Math.max(10,e.clientX-r.left-60),Math.max(10,e.clientY-r.top-20),true); }
      } else flTipHide();
    }
  };
  box.addEventListener('pointerup',up); box.addEventListener('pointercancel',e=>{FL.ptr.delete(e.pointerId);});
  box.addEventListener('pointerleave',e=>{ if(e.pointerType==='mouse'&&!FL.pin){ flTipHide(); } });
  // bulle épinglée (après un clic) : elle reste affichée et se ferme quand on clique ailleurs (en dehors de la bulle et du plan)
  if(!window._flDocClose){ window._flDocClose=1; document.addEventListener('pointerdown',e=>{ if(!FL.pin) return; const t=e.target; if(t.closest&&(t.closest('#flTip')||t.closest('#flBox'))) return; flTipHide(); },true); }
  box.addEventListener('wheel',e=>{ e.preventDefault(); const p=flPt(e); flZoom(e.deltaY>0?1.18:1/1.18,p.x,p.y); },{passive:false});
  box.addEventListener('dblclick',e=>{ const p=flPt(e); flZoom(.5,p.x,p.y); });
}
window.addEventListener('resize',()=>{ if(state.view==='flow'&&FL.vb&&$('flBox')){ const v=FL.vb; flSetVB({x:v.x,y:v.y,w:v.w,h:v.h}); } });
/* ---- édition d'un équipement (classes 3 et 4) : nom, description, photo, fiche constructeur liée ---- */
function flEditor(tag){
  if(!canEditFiche('constructeur')){ toast(T('need_cls3')); return; }
  flTipHide(); const i=flInfo(tag), o=((FL.ov[FL.site]||{})[tag])||{};
  FL.ed={tag,photo:o.photo||''};
  const opts=fiches.filter(f=>f.type==='constructeur').map(f=>`<option value="${f.id}" ${o.fiche===f.id?'selected':''}>${esc(f.title)}</option>`).join('');
  const d=document.createElement('div'); d.id='flEd'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${esc(tag)} · ${esc(i.kind)}</h3>
   <label>${L('Nom affiché','Display name')}</label><input id="flEn" value="${esc(o.name||'')}" placeholder="${esc(i.name)}">
   <label>${L('Rôle / description','Role / description')}</label><textarea id="flEd2" rows="3">${esc(o.desc||i.desc)}</textarea>
   <label>${L('Photo de l’équipement','Equipment photo')}</label><div id="flEp">${FL.ed.photo?`<img src="${imgUrl(FL.ed.photo)}" style="max-width:160px;border-radius:8px;display:block;margin-bottom:6px">`:''}</div>
   <input type="file" accept="image/*" onchange="flPhoto(this)"> ${FL.ed.photo?`<button onclick="FL.ed.photo='';$('flEp').innerHTML=''">${L('Retirer la photo','Remove photo')}</button>`:''}
   <label>${L('Fiche constructeur liée','Linked manufacturer sheet')}</label>
   <select id="flEf"><option value="">${L('Automatique (cherche le repère dans le titre)','Automatic (looks for the tag in the title)')}</option>${opts}</select>
   <div class="row" style="margin-top:12px;gap:8px"><button class="primary" onclick="flEdSave()">${T('save')}</button><button onclick="flEdClose()">${L('Annuler','Cancel')}</button><button onclick="flEdReset()">${L('Revenir au plan d’origine','Reset')}</button></div></div>`;
  document.body.appendChild(d);
}
function flPhoto(inp){ const f=inp.files&&inp.files[0]; if(!f) return; readImg(f,640,0.72,u=>{ FL.ed.photo=u; $('flEp').innerHTML=`<img src="${u}" style="max-width:160px;border-radius:8px;display:block;margin-bottom:6px">`; }); }
function flEdClose(){ const d=$('flEd'); if(d) d.remove(); }
function flEdSave(){ const tag=FL.ed.tag, s=(FL.ov[FL.site]=FL.ov[FL.site]||{});
  const e0=flEq(tag)||{}, dsc=$('flEd2').value.trim(), same=!dsc||dsc===(e0.desc||'')||dsc===flTr(e0.desc,FL_EN_DESC)||dsc===(e0.desc_en||'');
  s[tag]={name:$('flEn').value.trim(),desc:same?'':dsc,photo:FL.ed.photo,fiche:$('flEf').value}; flSave(); flEdClose(); flMarkLinks(); toast(L('Équipement enregistré','Equipment saved')); }
function flEdReset(){ const s=FL.ov[FL.site]||{}; delete s[FL.ed.tag]; flSave(); flEdClose(); flMarkLinks(); }

/*
 ===================== CONVERTISSEUR DE FLOWSHEET (classes 3 et 4) =====================
 Onglet « Convertisseur » du menu + bouton « Ajouter un flowsheet » de la rubrique Flowsheet (réservés aux classes 3 et 4 : canEditTutos()).
 Rôle : transformer un plan (PDF enregistré depuis Excel, SVG ou image) en flowsheet, SANS toucher au code.
   1) Création : le plan est converti en SVG ; le flowsheet est gardé sur CET appareil (IndexedDB « flowsite:<id> » + liste dans
      localStorage CVKEY) et apparaît tout de suite dans la liste des sites de la rubrique Flowsheet. On y trace ensuite les
      équipements avec le bouton existant « Modifier les cases ».
   2) Export : « Exporter .js » fabrique le fichier <id>.js (même format que Reims.js) en y intégrant les cases ajoutées / retirées
      et les noms / descriptions / photos modifiés dans l'appli. C'est ce fichier qu'on publie pour TOUS les appareils :
      dossier flowsheets/ + ligne dans FLOW_SITES + liste FILES de sw.js (l'appli affiche la ligne à copier).
   3) Import : « Importer un .js » lit un fichier au même format (par ex. exporté depuis un autre appareil) SANS l'exécuter.
 Un flowsheet local ne disparaît que si on le supprime ici ; s'il est ensuite publié (même id dans FLOW_SITES), la version publiée l'emporte.
*/
let CVE=false;   // mode « Modifier » du Convertisseur (administrateur)
const CVBOX='background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;margin:10px 0';
const CV={idTouched:false,rep:null};
const cvOk=id=>/^[A-Za-z0-9_-]{1,40}$/.test(id);
const cvSlug=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,'-').replace(/[^A-Za-z0-9_-]/g,'').slice(0,40);
const cvStem=n=>String(n||'').replace(/\.[^.]+$/,'');
const cvMo=n=>(n/1048576).toFixed(1).replace('.',',')+' Mo';
const cvR1=n=>Math.round(n*10)/10;
function cvMsg(h,bad){ const m=$('cvMsg'); if(!m) return; m.className='box'+(bad?' danger':''); m.style.display='block'; m.innerHTML=h; m.scrollIntoView({block:'nearest'}); }
function cvRead(f,how){ return new Promise((ok,ko)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>ko(r.error); how==='text'?r.readAsText(f):how==='url'?r.readAsDataURL(f):r.readAsArrayBuffer(f); }); }

/* ---- conversion d'un fichier plan -> {svg, w, h} (le plan garde ses dimensions d'origine : les cases sont dans ce repère) ---- */
async function cvConvert(f,o){
  const ext=(f.name.split('.').pop()||'').toLowerCase(), head='<?xml version="1.0" encoding="UTF-8"?>\n';
  if(['xlsx','xls','xlsm'].includes(ext)) throw new Error(L('Un fichier Excel ne peut pas être converti directement (les formes du flowsheet ne sont pas lisibles de façon fiable). Dans Excel : Fichier → Enregistrer sous → PDF (paysage, « Ajuster la feuille sur 1 page »), puis choisissez ce PDF.','An Excel file cannot be converted directly (the flowsheet shapes cannot be read reliably). In Excel: File → Save as → PDF (landscape, “Fit sheet on one page”), then choose that PDF.'));
  if(ext==='svg'){
    let t=await cvRead(f,'text'); t=t.replace(/<metadata[\s\S]*?<\/metadata>/g,'');
    const d=new DOMParser().parseFromString(t,'image/svg+xml').documentElement;
    if(d.nodeName!=='svg') throw new Error(L('SVG illisible.','Unreadable SVG.'));
    const vb=(d.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number); let w,h;
    if(vb.length===4&&vb.every(isFinite)){ w=vb[2]; h=vb[3]; } else { w=parseFloat(d.getAttribute('width')); h=parseFloat(d.getAttribute('height')); }
    if(!(w>0&&h>0)) throw new Error(L('Le SVG n’a ni viewBox ni dimensions.','The SVG has no viewBox or size.'));
    return {svg:t,w:cvR1(w),h:cvR1(h)};
  }
  if(['png','jpg','jpeg','webp'].includes(ext)){
    const url=await cvRead(f,'url');
    const im=await new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>ko(new Error(L('Image illisible.','Unreadable image.'))); i.src=url; });
    const w=im.naturalWidth,h=im.naturalHeight;
    return {svg:head+`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" xlink:href="${url}"/></svg>\n`,w,h};
  }
  if(ext==='pdf'){
    let lib; try{ lib=await loadPdfJs(); }catch(e){ throw new Error(L('pdf.js n’a pas pu être chargé : une connexion Internet est nécessaire pour convertir un PDF.','pdf.js could not be loaded: an Internet connection is needed to convert a PDF.')); }
    const doc=await lib.getDocument({data:new Uint8Array(await cvRead(f,'buf'))}).promise;
    const n=Math.min(Math.max(1,o.page||1),doc.numPages), page=await doc.getPage(n), vp1=page.getViewport({scale:1});
    const W=cvR1(vp1.width),H=cvR1(vp1.height);
    if(o.mode==='vec'){
      const ops=await page.getOperatorList(), g=new lib.SVGGraphics(page.commonObjs,page.objs); g.embedFonts=true;
      const el=await g.getSVG(ops,vp1); el.setAttribute('width',W); el.setAttribute('height',H); el.setAttribute('viewBox','0 0 '+W+' '+H);
      return {svg:head+new XMLSerializer().serializeToString(el)+'\n',w:W,h:H};
    }
    const sc=Math.min(o.res||3,15000/Math.max(W,H)), vp=page.getViewport({scale:sc});
    const c=document.createElement('canvas'); c.width=Math.ceil(vp.width); c.height=Math.ceil(vp.height);
    const ctx=c.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height);
    await page.render({canvasContext:ctx,viewport:vp}).promise;
    const url=c.toDataURL('image/png');
    return {svg:head+`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><image width="${W}" height="${H}" xlink:href="${url}"/></svg>\n`,w:W,h:H};
  }
  throw new Error(L('Format non pris en charge : ','Unsupported format: ')+f.name);
}
const cvOpts=()=>({page:+($('cvPage')||{}).value||1,mode:($('cvMode')||{}).value||'img',res:+($('cvRes')||{}).value||3});

/* ---- enregistrement d'un flowsheet local (plan dans IndexedDB, nom dans la liste) ---- */
async function cvRegister(id,name,pack){
  const ex=FLOW_SITES.find(s=>s.id===id);
  if(ex&&!ex.custom){ cvMsg(L('Cet identifiant est déjà utilisé par un flowsheet publié : choisissez-en un autre.','This id is already used by a published flowsheet: choose another one.'),true); return false; }
  if(ex&&!confirm(L('Un flowsheet « '+ex.name+' » existe déjà sur cet appareil avec cet identifiant. Le remplacer (ses cases sont conservées) ?','A flowsheet “'+ex.name+'” already exists on this device with this id. Replace it (its zones are kept)?'))) return false;
  try{ await idbPut('flowsite:'+id,pack); const l=cvList().filter(x=>x.id!==id); l.push({id,name}); localStorage.setItem(CVKEY,JSON.stringify(l)); }
  catch(e){ toast(T('storage_full')); return false; }
  if(ex) ex.name=name; else FLOW_SITES.push({id,name,js:'',custom:true});
  FLOW_PACK[id]=pack; return true;
}

/* ---- page de l'onglet ---- */
function renderConv(focusNew){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  if(state.view!=='conv'||focusNew) CVE=false;
  state.section='flowsheet'; state.view='conv'; $('filters').classList.add('hidden'); buildNav(); $('app').classList.remove('flowwide'); CV.idTouched=false;
  const rows=FLOW_SITES.map(s=>{
    const n=((FL.zn[s.id]||{}).add||[]).length, id=esc(s.id);
    return `<div style="border-top:1px solid var(--line);padding:10px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <div style="flex:1;min-width:200px"><b>${esc(s.name)}</b> <span class="meta">(${id})</span><div class="meta">${s.custom?L('Sur cet appareil uniquement','On this device only'):L('Publié (fichier flowsheets/)','Published (flowsheets/ file)')}${n?` · ${n} ${L('case(s) ajoutée(s)','added zone(s)')}`:''}</div></div>
      <button onclick="renderFlow('${id}')">${L('Ouvrir','Open')}</button>
      <button onclick="cvExport('${id}')">${L('Exporter .js','Export .js')}</button>
      ${isAdmin()?`<button onclick="cvRename('${id}')">${L('Renommer','Rename')}</button>${s.custom?`<button onclick="cvPickReplace('${id}')">${L('Remplacer le plan','Replace plan')}</button>`:''}`:''}</div>`;
  }).join('');
  $('app').innerHTML=`<div class="row noprint" style="margin:8px 0"><h2 style="margin:0">${cvEd('cv_add_btn',esc(cvT('cv_add_btn')))}</h2>${isAdmin()?`<button class="${CVE?'primary':''}" style="margin-left:auto" onclick="cvEditToggle()" aria-pressed="${CVE}">${CVE?L('Terminer','Done'):L('Modifier','Edit')}</button>`:''}<button onclick="renderFlow()">${L('Retour au flowsheet','Back to flowsheet')}</button></div>
  ${CVE&&isAdmin()?`<p class="meta noprint" style="margin:0 0 6px">${L('Cliquez sur un texte souligné pour le modifier.','Click an underlined text to edit it.')}</p>`:''}
  <div id="cvMsg" class="box" style="display:none"></div>
  <div style="${CVBOX}">
    <h3 style="margin-top:0">${cvH('cv_create_title')} ${cvPen('cv_create_title')}</h3>
    <p class="meta">${cvH('cv_create_help')} ${cvPen('cv_create_help')}</p>
    <label>${L('Fichier du plan','Plan file')}</label>
    <input id="cvFile" type="file" accept=".pdf,.svg,.png,.jpg,.jpeg,.webp,.xlsx,.xls" onchange="cvFileChosen(this)">
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <div style="flex:2;min-width:180px"><label>${L('Nom du site affiché','Site name')}</label><input id="cvName" oninput="cvNameInput()" placeholder="Reims"></div>
      <div style="flex:1;min-width:140px"><label>${L('Identifiant (nom du fichier)','Id (file name)')}</label><input id="cvId" oninput="CV.idTouched=true" placeholder="Reims"></div>
    </div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <div style="flex:1;min-width:110px"><label>${L('Page du PDF','PDF page')}</label><input id="cvPage" type="number" min="1" value="1"></div>
      <div style="flex:2;min-width:200px"><label>${L('Conversion du PDF','PDF conversion')}</label><select id="cvMode" onchange="$('cvResBox').style.display=this.value==='img'?'':'none'"><option value="img">${L('Image haute définition (fiable, recommandé)','High-definition image (reliable, recommended)')}</option><option value="vec">${L('Vectoriel (net à tout zoom, polices parfois différentes)','Vector (sharp at any zoom, fonts may differ)')}</option></select></div>
      <div id="cvResBox" style="flex:1;min-width:140px"><label>${L('Définition','Resolution')}</label><select id="cvRes"><option value="2">×2</option><option value="3" selected>×3</option><option value="4">×4 (${L('lourd','heavy')})</option></select></div>
    </div>
    <div class="row" style="margin-top:12px"><button class="primary" id="cvGo" onclick="cvCreate()">${L('Convertir et créer le flowsheet','Convert and create the flowsheet')}</button></div>
  </div>
  <div style="${CVBOX}">
    <h3 style="margin-top:0">${cvH('cv_import_title')} ${cvPen('cv_import_title')}</h3>
    <p class="meta">${cvH('cv_import_help')} ${cvPen('cv_import_help')}</p>
    <input id="cvPack" type="file" accept=".js" onchange="cvImport(this)">
  </div>
  <div style="${CVBOX}"><h3 style="margin-top:0">${cvH('cv_sites_title')} ${cvPen('cv_sites_title')}</h3>${rows||`<p class="meta">${L('Aucun flowsheet.','No flowsheet.')}</p>`}</div></div>
  <input id="cvRep" type="file" accept=".pdf,.svg,.png,.jpg,.jpeg,.webp" hidden onchange="cvReplace(this)">`;
  window.scrollTo(0,0); if(focusNew) setTimeout(()=>{ const e=$('cvFile'); if(e) e.focus(); },50);
}
function cvFileChosen(inp){ const f=inp.files&&inp.files[0]; if(!f) return; if(!$('cvName').value){ $('cvName').value=cvStem(f.name); } if(!CV.idTouched) $('cvId').value=cvSlug($('cvName').value); }
function cvNameInput(){ if(!CV.idTouched) $('cvId').value=cvSlug($('cvName').value); }
function cvBusy(b,label){ const g=$('cvGo'); if(g){ g.disabled=b; g.textContent=b?L('Conversion en cours…','Converting…'):label; } }

async function cvCreate(){
  const f=$('cvFile').files[0], name=$('cvName').value.trim(), id=$('cvId').value.trim();
  if(!f) return cvMsg(L('Choisissez d’abord un fichier de plan.','Choose a plan file first.'),true);
  if(!name) return cvMsg(L('Indiquez le nom du site.','Enter the site name.'),true);
  if(!cvOk(id)) return cvMsg(L('Identifiant : lettres, chiffres, _ ou - uniquement (ex. Reims, saint-romain).','Id: letters, digits, _ or - only (e.g. Reims, saint-romain).'),true);
  const lbl=$('cvGo').textContent; cvBusy(true);
  try{
    const r=await cvConvert(f,cvOpts());
    const old=FLOW_PACK[id]&&FLOW_SITES.find(s=>s.id===id&&s.custom)?FLOW_PACK[id]:null;
    const pack={svg:r.svg,data:{id,name,viewBox:[0,0,r.w,r.h],equipment:old?old.data.equipment:[]}};
    if(await cvRegister(id,name,pack)){ toast(L('Flowsheet créé. Utilisez « Modifier les cases » pour tracer les équipements.','Flowsheet created. Use “Edit zones” to draw the equipment.')); renderFlow(id); return; }
  }catch(e){ cvMsg(esc(e.message||String(e)),true); }
  cvBusy(false,lbl);
}
/* ---- page « Supprimer un flowsheet » (administrateur) : liste avec Supprimer, flowsheets supprimés (rétablir / vider le cache), cache général ---- */
function renderDel(){
  if(!isAdmin()){ needAdm(); return; }
  if(state.view!=='del') CVE=false;
  state.section='flowsheet'; state.view='del'; $('filters').classList.add('hidden'); buildNav(); $('app').classList.remove('flowwide');
  const rows=FLOW_SITES.map(s=>{ const id=esc(s.id);
    return `<div style="border-top:1px solid var(--line);padding:10px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><div style="flex:1;min-width:200px"><b>${esc(s.name)}</b> <span class="meta">(${id})</span><div class="meta">${s.custom?L('Sur cet appareil uniquement','On this device only'):L('Publié (fichier flowsheets/)','Published (flowsheets/ file)')}</div></div><button class="danger" onclick="cvDelete('${id}','del')">${L('Supprimer','Delete')}</button></div>`; }).join('');
  $('app').innerHTML=`<div class="row noprint" style="margin:8px 0"><h2 style="margin:0">${cvEd('cv_del_btn',esc(cvT('cv_del_btn')))}</h2>${isAdmin()?`<button class="${CVE?'primary':''}" style="margin-left:auto" onclick="cvEditToggle()" aria-pressed="${CVE}">${CVE?L('Terminer','Done'):L('Modifier','Edit')}</button>`:''}<button onclick="renderFlow()">${L('Retour au flowsheet','Back to flowsheet')}</button></div>
  ${CVE&&isAdmin()?`<p class="meta noprint" style="margin:0 0 6px">${L('Cliquez sur un texte souligné pour le modifier.','Click an underlined text to edit it.')}</p>`:''}
  <div style="${CVBOX}"><h3 style="margin-top:0">${cvH('cv_sites_title')}</h3>${rows||`<p class="meta">${L('Aucun flowsheet.','No flowsheet.')}</p>`}<div style="border-top:1px solid var(--line);padding-top:10px"><button onclick="flClearCache()">${L('Vider le cache des flowsheets','Clear flowsheet cache')}</button></div></div>
  ${cvOffBox('del')}`;
  window.scrollTo(0,0);
}
function cvEditToggle(){ if(!isAdmin()) return needAdm(); CVE=!CVE; if(state.view==='del') renderDel(); else cvRedraw(); }
function cvRename(id){
  if(!isAdmin()) return needAdm();
  const s=FLOW_SITES.find(x=>x.id===id); if(!s) return;
  const n=(prompt(L('Nouveau nom du flowsheet :','New flowsheet name:'),s.name)||'').trim().replace(/\s+/g,' ');
  if(!n||n===s.name) return;
  flSetName(id,n); cvRedraw(); toast(L('Flowsheet renommé','Flowsheet renamed'));
}
function cvPickReplace(id){ CV.rep=id; $('cvRep').value=''; $('cvRep').click(); }
async function cvReplace(inp){
  const f=inp.files&&inp.files[0], id=CV.rep; if(!f||!id) return;
  try{
    const r=await cvConvert(f,cvOpts()), p=await flLoad(id), old=p.data.viewBox;
    p.svg=r.svg; p.data.viewBox=[0,0,r.w,r.h]; await idbPut('flowsite:'+id,p); FLOW_PACK[id]=p;
    const diff=Math.abs(old[2]-r.w)>2||Math.abs(old[3]-r.h)>2;
    cvMsg(diff?L('Plan remplacé, mais ses dimensions ont changé ('+cvR1(old[2])+'×'+cvR1(old[3])+' → '+r.w+'×'+r.h+') : vérifiez la position des cases.','Plan replaced, but its size changed ('+cvR1(old[2])+'×'+cvR1(old[3])+' → '+r.w+'×'+r.h+'): check the zone positions.'):L('Plan remplacé, les cases sont conservées.','Plan replaced, zones kept.'),diff);
  }catch(e){ cvMsg(esc(e.message||String(e)),true); }
}
async function cvDelete(id,from){
  try{ await cvDelete0(id,from); }
  catch(e){ console.error(e); toast(L('Suppression impossible : '+(e&&e.message||e),'Deletion failed: '+(e&&e.message||e))); }
}
async function cvDelete0(id,from){
  if(!isAdmin()) return needAdm();
  const s=FLOW_SITES.find(x=>x.id===id); if(!s) return;
  if(s.custom){
    if(!(await askOk(L('Supprimer le flowsheet « '+s.name+' » de cet appareil, avec ses cases et infos ajoutées ? (Pensez à l’exporter avant si besoin.)','Delete the flowsheet “'+s.name+'” from this device, with its added zones and info? (Export it first if needed.)')))) return;
    try{ await idbDel('flowsite:'+id); }catch(e){}
    localStorage.setItem(CVKEY,JSON.stringify(cvList().filter(x=>x.id!==id)));
    FLOW_SITES.splice(FLOW_SITES.indexOf(s),1); delete FLOW_PACK[id]; delete FL.zn[id]; delete FL.ov[id]; flZSave(); flSave();
  }else{
    if(!(await askOk(L('Supprimer « '+s.name+' » de la liste ? Le fichier publié n’est pas effacé : vous pourrez le rétablir ici. Pour le retirer chez TOUT LE MONDE : supprimez son fichier dans flowsheets/ sur Git, puis « Vider le cache ».','Remove “'+s.name+'” from the list? The published file is not erased: you can restore it here. To remove it for EVERYONE: delete its file in flowsheets/ on Git, then “Clear cache”.')))) return;
    const h=fhGet(); h[id]=true; try{ localStorage.setItem(FHKEY,JSON.stringify(h)); }catch(e){ toast(T('storage_full')); return; }
    FLOW_OFF.push(...FLOW_SITES.splice(FLOW_SITES.indexOf(s),1));
  }
  if(FL.site===id) FL.site=null;
  try{ bkSchedule(); }catch(e){}
  if(from==='flow'){ FL.site=null; renderFlow(); } else if(from==='del') renderDel(); else cvRedraw();
  toast(L('Flowsheet supprimé','Flowsheet deleted'));
}
function cvRestore(id,from){
  if(!isAdmin()) return needAdm();
  const i=FLOW_OFF.findIndex(x=>x.id===id); if(i<0) return;
  FLOW_SITES.push(...FLOW_OFF.splice(i,1)); const h=fhGet(); h[id]=false;
  try{ localStorage.setItem(FHKEY,JSON.stringify(h)); }catch(e){ toast(T('storage_full')); }
  try{ bkSchedule(); }catch(e){}
  if(from==='flow') renderFlow(id); else if(from==='del') renderDel(); else cvRedraw();
  toast(L('Flowsheet rétabli','Flowsheet restored'));
}
function cvOffBox(from){
  if(!FLOW_OFF.length||!isAdmin()) return '';
  return `<div style="${CVBOX}"><div class="row" style="margin-bottom:6px"><h3 style="margin:0;flex:1">${cvH('cv_off_title')}</h3><button onclick="flPurgeOff()">${L('Vider le cache des supprimés','Clear cache of deleted')}</button></div>`+FLOW_OFF.map(s=>`<div style="border-top:1px solid var(--line);padding:8px 0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:140px"><b>${esc(s.name)}</b> <span class="meta">(${esc(s.id)})</span></div><button onclick="flPurgeOff('${esc(s.id)}')">${L('Vider le cache','Clear cache')}</button><button onclick="cvRestore('${esc(s.id)}'${from?`,'${from}'`:''})">${L('Rétablir','Restore')}</button></div>`).join('')+`</div>`;
}
/* réaffiche l'onglet sans remonter en haut de page et garde le bloc « Modifier les noms… » ouvert */
function cvRedraw(){ const y=window.scrollY, o=($('cvLb')||{}).open; renderConv(); const d=$('cvLb'); if(d&&o) d.open=true; window.scrollTo(0,y); }

/* ---- export : fabrique <id>.js (format de Reims.js) avec les cases / infos modifiées dans l'appli ---- */
async function cvExport(id){
  try{
    const {svg,data}=await flLoad(id), s=FLOW_SITES.find(x=>x.id===id)||{name:id}, z=FL.zn[id]||{}, hide=z.hide||[], ov=FL.ov[id]||{};
    const eq=data.equipment.map(e=>({...e,rects:e.rects.filter((r,i)=>!hide.includes(e.tag+'#'+i)).map(r=>[...r])}));
    (z.add||[]).forEach(a=>{
      let e=eq.find(x=>x.tag===a.tag);
      if(!e){ e={tag:a.tag,name:'',kind:'',kind_en:'',desc:'',desc_en:'',model:'',photo:'',fiche:'',rects:[]}; eq.push(e); }
      e.rects.push(a.r.map(cvR1));
    });
    eq.forEach(e=>{ const o=ov[e.tag]; if(!o) return; if(o.name) e.name=o.name; if(o.desc){ e.desc=o.desc; e.desc_en=''; } if(o.photo) e.photo=o.photo; });
    const out={...data,id,name:s.name,viewBox:data.viewBox,equipment:eq};
    const js=`/* Pack flowsheet ${s.name.replace(/\*\//g,'')} : plan SVG + liste des équipements (chargé par un simple <script>, sans serveur).\n   Zones cliquables = rects [x, y, largeur, hauteur] dans le repère du plan. Exporté depuis l'onglet Convertisseur. */\nwindow.FLOW_PACK=window.FLOW_PACK||{};\nFLOW_PACK[${JSON.stringify(id)}]={svg:${JSON.stringify(svg)}, data:${JSON.stringify(out)}};\n`;
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([js],{type:'text/javascript'})); a.download=id+'.js'; document.body.appendChild(a); a.click(); a.remove();
    const line=`{id:'${id}', name:'${s.name.replace(/\\/g,'\\\\').replace(/'/g,"\\'")}', js:'./flowsheets/${id}.js'}`;
    cvMsg(`<b>${esc(id)}.js</b> ${L('téléchargé','downloaded')} (${cvMo(js.length)}). ${L('Pour le publier pour tous les appareils :','To publish it for every device:')}<ol style="margin:6px 0 0 18px;padding:0"><li>${L('placez-le dans le dossier','put it in the')} <code>flowsheets/</code> ${L('de l’appli','folder of the app')} ;</li><li>${L('ajoutez cette ligne dans','add this line to')} <code>FLOW_SITES</code> (index.html) : <br><code>${esc(line)}</code></li><li>${L('ajoutez','add')} <code>./flowsheets/${esc(id)}.js</code> ${L('à la liste','to the')} <code>FILES</code> ${L('de','list in')} <code>sw.js</code> ${L('et changez le numéro de version du cache','and bump the cache version')}.</li></ol><p class="meta" style="margin:8px 0 0">${(z.add||[]).length?L('Vos cases ajoutées sont déjà incluses dans ce fichier : une fois le fichier publié, utilisez « Rétablir les cases d’origine » sur ce site pour éviter les doublons.','Your added zones are already included in this file: once it is published, use “Restore original zones” on this site to avoid duplicates.'):''}</p>`);
  }catch(e){ cvMsg(L('Export impossible : ','Export failed: ')+esc(e.message||String(e)||''),true); }
}

/* ---- import d'un .js : lecture SANS exécution (on repère svg:"..." puis data:{...} et on les décode comme du JSON) ---- */
function cvParsePack(txt){
  const m=/FLOW_PACK\[\s*(['"])([^'"]+)\1\s*\]\s*=\s*\{\s*svg\s*:\s*/.exec(txt); if(!m) throw new Error('format');
  const i=m.index+m[0].length; if(txt[i]!=='"') throw new Error('format');
  let j=i+1; while(j<txt.length){ const c=txt[j]; if(c==='\\') j+=2; else if(c==='"') break; else j++; }
  const svg=JSON.parse(txt.slice(i,j+1));
  const m2=/^\s*,\s*data\s*:\s*/.exec(txt.slice(j+1,j+80)); if(!m2) throw new Error('format');
  const k=j+1+m2[0].length; let d=0,s=false,e=k;
  for(;e<txt.length;e++){ const c=txt[e]; if(s){ if(c==='\\') e++; else if(c==='"') s=false; } else if(c==='"') s=true; else if(c==='{'||c==='[') d++; else if(c==='}'||c===']'){ d--; if(d===0) break; } }
  const data=JSON.parse(txt.slice(k,e+1));
  if(!data||!Array.isArray(data.viewBox)||!Array.isArray(data.equipment)) throw new Error('format');
  return {key:m[2],svg,data};
}
async function cvImport(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  try{
    const p=cvParsePack(await cvRead(f,'text')), id=p.data.id||p.key, name=p.data.name||id;
    if(!cvOk(id)) throw new Error(L('Identifiant du fichier invalide : ','Invalid file id: ')+id);
    if(await cvRegister(id,name,{svg:p.svg,data:{...p.data,id,name}})){ toast(p.data.equipment.length+' '+L('équipement(s) importé(s)','item(s) imported')); renderFlow(id); }
  }catch(e){ cvMsg(e.message==='format'?L('Format non reconnu : ce fichier doit être un pack flowsheet (FLOW_PACK[…]={svg:"…", data:{…}}), comme Reims.js.','Unrecognised format: this must be a flowsheet pack (FLOW_PACK[…]={svg:"…", data:{…}}), like Reims.js.'):esc(e.message||String(e)),true); }
}

/* ---- textes de l'onglet Convertisseur et noms des onglets : modifiables (classes 3 et 4) ----
   Valeurs d'origine ci-dessous : [français, anglais, description du champ en français, en anglais]. Un champ laissé vide ou identique à l'origine revient au texte d'origine. */
const CV_DEF={
 cv_create_title:['Créer un flowsheet à partir d’un plan','Create a flowsheet from a plan','Titre de la section « Créer »','“Create” section title'],
 cv_create_help:['Depuis Excel : Fichier → Enregistrer sous → PDF (paysage, « Ajuster la feuille sur 1 page », marges étroites), puis choisissez ce PDF. Un SVG ou une image (PNG / JPG) fonctionne aussi. Ensuite, dans la rubrique Flowsheet, « Modifier les cases » permet de tracer les équipements.','From Excel: File → Save as → PDF (landscape, “Fit sheet on one page”, narrow margins), then choose that PDF. An SVG or an image (PNG / JPG) also works. Then, in the Flowsheet section, “Edit zones” lets you draw the equipment.','Texte d’aide de la section « Créer »','“Create” section help text'],
 cv_import_title:['Importer un fichier .js existant','Import an existing .js file','Titre de la section « Importer »','“Import” section title'],
 cv_import_help:['Un flowsheet exporté depuis un autre appareil (même format que Reims.js). Il est ajouté à cet appareil ; le fichier n’est pas exécuté, seulement lu.','A flowsheet exported from another device (same format as Reims.js). It is added to this device; the file is only read, not executed.','Texte d’aide de la section « Importer »','“Import” section help text'],
 cv_sites_title:['Flowsheets','Flowsheets','Titre de la liste des flowsheets','Flowsheet list title'],
 cv_add_btn:['Ajouter un flowsheet','Add a flowsheet','Bouton « Ajouter » et titre de sa page','“Add” button and its page title'],
 cv_del_btn:['Supprimer un flowsheet','Delete a flowsheet','Bouton « Supprimer » et titre de sa page','“Delete” button and its page title'],
 cv_off_title:['Flowsheets supprimés','Deleted flowsheets','Titre de la liste des supprimés','Deleted list title']
};
const cvDef=(k,l)=>CV_DEF[k]?CV_DEF[k][l==='en'?1:0]:(k.startsWith('cn_')?((CUST.find(c=>'cn_'+c.id===k)||{}).name||''):(typeof (I18N[l]||{})[k]==='string'?I18N[l][k]:''));
const cvT=k=>(LBL[k]&&LBL[k][lang])||cvDef(k,lang);
const cvH=k=>cvEd(k,esc(cvT(k)).replace(/\n/g,'<br>'));
/* ---- modifier un texte / un nom d'onglet « sur place » (classes 3 et 4) ----
   Une petite icône crayon à côté de chaque texte du Convertisseur, et le mode « Modifier le menu » (crayon en haut du menu) pour les onglets,
   ouvrent la même petite fenêtre : champ français + champ anglais. Vide ou identique à l'origine = texte d'origine. */
const cvPen=k=>'';   // (plus d'icône crayon : en mode Modifier, on clique directement le texte)
const cvEd=(k,h)=>(CVE&&isAdmin())?`<span class="cvedit" role="button" tabindex="0" onclick="lbEdit('${k}')" onkeydown="if(event.key==='Enter')lbEdit('${k}')" title="${esc(L('Cliquer pour modifier ce texte','Click to edit this text'))}">${h}</span>`:h;
function cvLabelsPersist(){ try{ localStorage.setItem(LBLKEY,JSON.stringify(LBL)); }catch(e){ toast(T('storage_full')); } try{ bkSchedule(); }catch(e){} }
function lbEdit(k){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  lbClose();
  const long=k.endsWith('_help'), title=CV_DEF[k]?CV_DEF[k][lang==='en'?3:2]:L('Nom de l’onglet « ','Tab name “')+(k.startsWith('cn_')?T(k):cvDef(k,'fr'))+L(' »','”');
  const f=l=>{ const v=(LBL[k]&&LBL[k][l])||cvDef(k,l), id='lbm_'+l; return long?`<textarea id="${id}" rows="6">${esc(v)}</textarea>`:`<input id="${id}" value="${esc(v)}">`; };
  const d=document.createElement('div'); d.id='lbModal'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${esc(title)}</h3>
    <label>${L('Français','French')}</label>${f('fr')}
    <label>${L('Anglais','English')}</label>${f('en')}
    <p class="meta">${L('Laissez vide pour revenir au texte d’origine.','Leave empty to restore the original text.')}</p>
    <div class="row" style="margin-top:12px;gap:8px"><button class="primary" onclick="lbSave('${k}')">${T('save')}</button><button onclick="lbClose()">${L('Annuler','Cancel')}</button><button onclick="lbReset('${k}')">${L('Texte d’origine','Original text')}</button></div></div>`;
  document.body.appendChild(d);
  const first=$('lbm_'+lang); if(first){ first.focus(); if(first.select&&!long) first.select(); }
}
function lbClose(){ const d=$('lbModal'); if(d) d.remove(); }
function lbRefresh(){ buildNav(); if(['home','conv','del','flow','settings','gloss','jeux','fiches','custom'].includes(state.view)){ const y=window.scrollY; renderSection(); window.scrollTo(0,y); } }
function lbSave(k){
  const o=LBL[k]=LBL[k]||{};
  ['fr','en'].forEach(l=>{ const el=$('lbm_'+l); if(!el) return; const v=el.value.trim(); if(v&&v!==cvDef(k,l)) o[l]=v; else delete o[l]; });
  if(!Object.keys(o).length) delete LBL[k];
  cvLabelsPersist(); lbClose(); lbRefresh(); toast(L('Enregistré','Saved'));
}
function lbReset(k){ delete LBL[k]; cvLabelsPersist(); lbClose(); lbRefresh(); }

/* ---- menu : mode « Modifier le menu » (crayon en haut du menu) : ▲ ▼ = ordre, crayon = nom de l'onglet ---- */
function toggleNavEdit(){ navEdit=!navEdit; buildNav(); }
const GRIP='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
function navItems(){
  // Mon profil, Équipe et Paramètres (et Déconnexion) ne sont plus dans ce menu : ils sont dans le menu de la photo de profil, en haut à droite
  const arr=navList().filter(([k])=>!['profil','equipe','settings'].includes(k)&&(k!=='convertisseur'||canEditTutos())), ed=navEdit&&canEditTutos();
  return (ed?`<p class="nbhint">${L('Glissez les onglets vers le haut ou le bas. Touchez un nom pour le renommer. « Ajouter un onglet » en bas du menu.','Drag the tabs up or down. Tap a name to rename it.')}</p>`:'')+arr.map(([k,i,l])=>{
    const sp=k==='settings'?'<div class="sp"></div>':'';
    if(!ed) return sp+`<button class="nb ${state.section===k?'on':''}" onclick="go('${k}')">${esc(T(l))}</button>`;
    return sp+`<div class="nbrow nbedit" data-k="${k}"><span class="grip" onpointerdown="navDragStart(event)" aria-label="${esc(L('Glisser pour déplacer','Drag to move'))}">${GRIP}</span><button class="nb" onclick="lbEdit('${l}')" title="${esc(L('Renommer','Rename'))}">${esc(T(l))}</button>${isCust(k)?`<button class="nb ib" onclick="custDel('${k}')" title="${esc(L('Supprimer cet onglet','Delete this tab'))}">×</button>`:''}</div>`;
  }).join('')+(ed?`<button class="nb" onclick="custAdd()" style="border:1px dashed rgba(255,255,255,.5);margin-top:6px">＋ ${L('Ajouter un onglet','Add a tab')}</button>`:'');
}
/* glisser-déposer des onglets : la poignée suit le doigt / la souris ; au relâchement, l'ordre est enregistré (NAVORD) */
let ND=null;
function navDragStart(e){
  e.preventDefault();
  const g=e.currentTarget, row=g.closest('.nbrow'); if(!row) return;
  const rows=[...document.querySelectorAll('#side .nbedit')].filter(r=>r!==row).map(el=>{ const b=el.getBoundingClientRect(); return {el,k:el.dataset.k,mid:b.top+b.height/2}; });
  ND={row,g,y0:e.clientY,rows,idx:null,id:e.pointerId};
  try{ g.setPointerCapture(e.pointerId); }catch(_){}
  row.classList.add('dragging');
  g.onpointermove=navDragMove; g.onpointerup=navDragEnd; g.onpointercancel=navDragEnd;
}
function navDragMove(e){
  if(!ND) return;
  ND.row.style.transform='translateY('+(e.clientY-ND.y0)+'px)';
  let idx=0; ND.rows.forEach(r=>{ if(e.clientY>r.mid) idx++; }); ND.idx=idx;
  ND.rows.forEach((r,i)=>{ r.el.classList.toggle('dropbefore',i===idx); r.el.classList.toggle('dropafter',idx===ND.rows.length&&i===ND.rows.length-1); });
}
function navDragEnd(e){
  if(!ND) return; const d=ND; ND=null;
  try{ d.g.releasePointerCapture(d.id); }catch(_){}
  if(d.idx===null){ buildNav(); return; }
  const keys=d.rows.map(r=>r.k); keys.splice(d.idx,0,d.row.dataset.k);
  NAVORD=keys; navPersist(); buildNav(); if(state.view==='home') renderHome();
}
function navPersist(){ try{ localStorage.setItem(NAVKEY,JSON.stringify({order:NAVORD,custom:CUST})); }catch(e){ toast(T('storage_full')); } try{ bkSchedule(); }catch(e){} }
function navEditReset(){
  if(!confirm(L('Rétablir les noms et l’ordre d’origine de tous les onglets ?','Restore the original names and order of all tabs?'))) return;
  NAVORD=[]; NAV.forEach(n=>delete LBL[n[2]]); navPersist(); cvLabelsPersist(); lbRefresh();
}

/*
 ===================== MESSAGES D'AJOUT DES FICHES =====================
 fToast(type, action) : « Fiche constructeur ajoutée », « Pièce consommable modifiée »... (au lieu de « Tutoriel enregistré »).
*/
const F_NAMES={constructeur:['Fiche constructeur','Manufacturer sheet'],consommables:['Pièce consommable','Consumable part'],presentation:['Fiche présentation','Presentation sheet']};
function fToast(type,act){
  const n=F_NAMES[type]||F_NAMES.constructeur;
  const fr={add:'ajoutée',edit:'modifiée',del:'supprimée'}[act], en={add:'added',edit:'updated',del:'deleted'}[act];
  return lang==='en'?`${n[1]} ${en}`:`${n[0]} ${fr}`;
}

/*
 ===================== FLOWSHEET : AJOUTER / ENLEVER DES CASES =====================
 Réservé aux classes 3 et 4. Bouton « Modifier les cases » :
   - mode « Dessiner » : on glisse sur le plan pour tracer un rectangle, puis on indique le repère (liste des repères existants ou nouveau repère) ;
   - clic sur une case existante : on peut la supprimer ;
   - « Rétablir les cases d'origine » annule toutes les modifications du site affiché.
 Les cases d'origine (fichier flowsheets/<site>.js) ne sont jamais modifiées : les ajouts / retraits sont gardés à part (FL.zn),
 par site, dans le navigateur, et inclus dans la sauvegarde JSON.
*/
const FZKEY='sibelco_flowzones_v1';
FL.zn=(()=>{ try{ return JSON.parse(localStorage.getItem(FZKEY))||{}; }catch(e){ return {}; } })();
FL.zedit=false; FL.zdraw=true; FL.zd=null;
const flZ=()=>{ const z=(FL.zn[FL.site]=FL.zn[FL.site]||{}); z.add=z.add||[]; z.hide=z.hide||[]; return z; };
const flAdded=()=>((FL.zn[FL.site]||{}).add||[]);
const flTags=()=>[...new Set([...(FL.data?FL.data.equipment.map(e=>e.tag):[]),...flAdded().map(a=>a.tag)])];
function flZSave(){ try{ localStorage.setItem(FZKEY,JSON.stringify(FL.zn)); }catch(e){ toast(T('storage_full')); } }
function flDlFill(){
  const dl=$('flDl'); if(!dl||!FL.data) return;
  const kind=t=>{ const e=FL.data.equipment.find(x=>x.tag===t); return e?((lang==='en'&&e.kind_en)||flTr(e.kind,FL_EN_KIND)):''; };
  dl.innerHTML=flTags().map(t=>`<option value="${esc(t)}">${esc(kind(t))}</option>`).join('');
}
/* (re)dessine toutes les zones cliquables : cases d'origine moins celles retirées, plus celles ajoutées */
function flBuildHot(){
  if(!FL.svg||!FL.data) return;
  const NS='http://www.w3.org/2000/svg'; let g=FL.svg.querySelector('#flHot'); if(g) g.remove();
  g=document.createElementNS(NS,'g'); g.setAttribute('id','flHot');
  const z=FL.zn[FL.site]||{}, hide=z.hide||[];
  const mk=(tag,k,r)=>{ const el=document.createElementNS(NS,'rect'); el.setAttribute('x',r[0]); el.setAttribute('y',r[1]); el.setAttribute('width',r[2]); el.setAttribute('height',r[3]); el.setAttribute('rx',3); el.setAttribute('class','fh'); el.dataset.tag=tag; el.dataset.k=k; g.appendChild(el); };
  FL.data.equipment.forEach(e=>e.rects.forEach((r,i)=>{ const k=e.tag+'#'+i; if(!hide.includes(k)) mk(e.tag,k,r); }));
  (z.add||[]).forEach(a=>mk(a.tag,a.id,a.r));
  FL.svg.appendChild(g); flMarkLinks();
}
function flToggleZedit(){
  if(!isAdmin()){ needAdm(); return; }
  FL.zedit=!FL.zedit; FL.edit=false; FL.zd=null;
  const fe=$('flEdit'); if(fe){ fe.classList.remove('primary'); fe.setAttribute('aria-pressed','false'); }
  const adm=$('flAdm'); if(!FL.zedit&&adm&&!adm.classList.contains('hidden')) flToggleEdit(true);   // panneau Modifier ouvert : retour au mode infos
  $('flBox').classList.toggle('zedit',FL.zedit); $('flZ').setAttribute('aria-pressed',FL.zedit); $('flZ').classList.toggle('primary',FL.zedit);
  $('flZbar').classList.toggle('hidden',!FL.zedit); flZMode(true); flTipHide();
  toast(FL.zedit?L('Mode cases : dessinez ou cliquez une case','Zone mode: draw or click a zone'):L('Mode lecture','Read mode'));
}
function flZMode(d){ FL.zdraw=!!d; FL.zd=null; const a=$('flZd'),b=$('flZp'); if(a) a.classList.toggle('primary',FL.zdraw); if(b) b.classList.toggle('primary',!FL.zdraw); const x=$('flBox'); if(x) x.classList.toggle('zpan',!FL.zdraw); }
function flDrawMove(e){
  const a=FL.zd; if(!a||!FL.svg) return; const p=flPt(e); let r=$('flDraw');
  if(!r){ r=document.createElementNS('http://www.w3.org/2000/svg','rect'); r.setAttribute('id','flDraw'); r.setAttribute('class','fdraw'); FL.svg.appendChild(r); }
  r.setAttribute('x',Math.min(a.x,p.x)); r.setAttribute('y',Math.min(a.y,p.y)); r.setAttribute('width',Math.abs(p.x-a.x)); r.setAttribute('height',Math.abs(p.y-a.y));
}
/* relâchement du doigt / de la souris en mode cases : renvoie true si le geste a été traité ici */
function flZUp(e){
  const zd=FL.zd; FL.zd=null; const dr=$('flDraw'); if(dr) dr.remove();
  if(FL.ptr.size) return true;
  if(FL.moved>6){
    if(zd&&FL.zdraw){ const p=flPt(e), min=FL.vb.w*0.004, x=Math.min(zd.x,p.x), y=Math.min(zd.y,p.y), w=Math.abs(p.x-zd.x), h=Math.abs(p.y-zd.y); if(w>min&&h>min) flZoneAsk([x,y,w,h]); }
    return true;
  }
  const el=document.elementFromPoint(e.clientX,e.clientY), h=el&&el.closest&&el.closest('.fh');
  if(h) flZoneModal(h.dataset.k,h.dataset.tag);
  return true;
}
function flZmClose(){ const d=$('flZm'); if(d) d.remove(); }
function flZoneAsk(r){
  flZmClose(); FL.zr=r;
  const d=document.createElement('div'); d.id='flZm'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${L('Nouvelle case','New zone')}</h3>
   <p class="meta">${L('À quel équipement correspond ce rectangle ?','Which equipment does this rectangle belong to?')}</p>
   <label>${L('Repère (ex : CL4, T12…)','Tag (e.g. CL4, T12…)')}</label><input id="flZt" list="flZl" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key==='Enter')flZoneAdd()"><datalist id="flZl">${flTags().sort().map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
   <p class="meta">${L('Un repère qui n’existe pas encore crée un nouvel équipement : ajoutez ensuite son nom, sa photo et sa fiche avec « Modifier les infos ».','A tag that does not exist yet creates a new item: then add its name, photo and sheet with “Edit info”.')}</p>
   <div class="row" style="margin-top:12px;gap:8px"><button class="primary" onclick="flZoneAdd()">${L('Ajouter la case','Add zone')}</button><button onclick="flZmClose()">${L('Annuler','Cancel')}</button></div></div>`;
  document.body.appendChild(d); setTimeout(()=>{ const i=$('flZt'); if(i) i.focus(); },50);
}
function flZoneAdd(){
  let tag=($('flZt').value||'').trim(); if(!tag){ toast(L('Indiquez un repère','Enter a tag')); return; }
  const ex=flTags().find(t=>t.toLowerCase()===tag.toLowerCase()); if(ex) tag=ex;
  flZ().add.push({id:uid(),tag,r:FL.zr.map(v=>Math.round(v*10)/10)});
  flZSave(); flZmClose(); flBuildHot(); flDlFill(); toast(L('Case ajoutée','Zone added'));
}
function flZoneModal(k,tag){
  flZmClose();
  const d=document.createElement('div'); d.id='flZm'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${esc(tag)}</h3><p class="meta">${L('Case sélectionnée.','Selected zone.')}</p>
   <div class="row" style="gap:8px;flex-wrap:wrap"><button class="danger" onclick="flZoneDel('${esc(k)}')">${L('Supprimer cette case','Delete this zone')}</button><button onclick="flZmClose();flEditor('${esc(tag)}')">${L('Modifier les infos','Edit info')}</button><button onclick="flZmClose()">${L('Fermer','Close')}</button></div></div>`;
  document.body.appendChild(d);
}
function flZoneDel(k){
  const z=flZ();
  if(k.includes('#')){ if(!z.hide.includes(k)) z.hide.push(k); } else z.add=z.add.filter(a=>a.id!==k);
  flZSave(); flZmClose(); flBuildHot(); flDlFill(); toast(L('Case supprimée','Zone deleted'));
}
function flZReset(){
  if(!confirm(L('Rétablir toutes les cases d’origine de ce site ? Vos ajouts et suppressions seront perdus.','Restore all original zones for this site? Your additions and removals will be lost.'))) return;
  delete FL.zn[FL.site]; flZSave(); flBuildHot(); flDlFill(); toast(L('Cases d’origine rétablies','Original zones restored'));
}

/*
 ===================== MOTS-CLES / DEFINITIONS =====================
 Deux modes :
   - « Cartes »   : une carte par mot ; on la touche pour la retourner et voir la définition (idéal pour réviser) ;
   - « Standard » : liste mot + définition ; bouton « Flouter les définitions » : on touche une définition pour la révéler.
 Ajout / modification / suppression : classes 3 et 4. Les mots sont gardés dans le navigateur (clé GLKEY, incluse dans la sauvegarde JSON).
 Les mots ci-dessous (GL_SEED) ne servent que d'exemples de départ : modifiez-les ou supprimez-les depuis l'appli.
*/
const GLKEY='sibelco_gloss_v1', GLUI='sibelco_gloss_ui_v1';
const GL_SEED=[
 {id:'g1',word:'Calcin',def:'Verre recyclé broyé et nettoyé, prêt à être réintroduit dans le four verrier.',word_en:'Cullet',def_en:'Recycled glass that has been crushed and cleaned, ready to be fed back into the glass furnace.'},
 {id:'g2',word:'Trieur optique',def:'Machine qui analyse chaque particule avec une caméra et éjecte les refus avec un jet d’air.',word_en:'Optical sorter',def_en:'Machine that scans each particle with a camera and ejects rejects with an air jet.'},
 {id:'g3',word:'Refus',def:'Matière indésirable retirée du flux de verre (céramique, pierre, porcelaine, métaux, plastiques…).',word_en:'Reject',def_en:'Unwanted material removed from the glass flow (ceramic, stone, porcelain, metals, plastics…).'},
 {id:'g4',word:'Overband',def:'Séparateur magnétique à bande placé au-dessus d’un convoyeur pour retirer les métaux ferreux.',word_en:'Overband',def_en:'Belt magnetic separator placed above a conveyor to remove ferrous metals.'},
 {id:'g5',word:'Granulométrie',def:'Répartition des tailles de grains d’un produit, mesurée par tamisage.',word_en:'Particle size',def_en:'Distribution of the grain sizes of a product, measured by screening.'},
 {id:'g6',word:'Buse d’éjection',def:'Petite vanne à air comprimé qui souffle les particules à rejeter hors du flux.',word_en:'Ejection nozzle',def_en:'Small compressed-air valve that blows the particles to be rejected out of the flow.'}
];
const GL={items:null,mode:'cards',q:'',blur:true,rev:{},shuf:null};
try{ const u=JSON.parse(localStorage.getItem(GLUI)); if(u){ GL.mode=u.mode==='list'?'list':'cards'; GL.blur=u.blur!==false; } }catch(e){}
function glItems(){
  if(GL.items) return GL.items;
  try{ const r=localStorage.getItem(GLKEY); GL.items=r===null?GL_SEED.map(x=>({...x})):(JSON.parse(r)||[]); }catch(e){ GL.items=GL_SEED.map(x=>({...x})); }
  return GL.items;
}
function glSave(){ try{ localStorage.setItem(GLKEY,JSON.stringify(GL.items)); }catch(e){ toast(T('storage_full')); } }
function glUi(){ try{ localStorage.setItem(GLUI,JSON.stringify({mode:GL.mode==='list'?'list':'cards',blur:GL.blur})); }catch(e){} }
const glW=g=>(lang==='en'&&g.word_en)||g.word, glD=g=>(lang==='en'&&g.def_en)||g.def;
/*
 ===================== MODE EVALUATION (mots-clés / définitions) =====================
 Questionnaire à choix multiples : on affiche une définition, il faut retrouver le bon mot parmi 4 propositions.
 RECOMPENSE : si le score atteint le seuil de réussite, on gagne GLE.pct % vers la classe suivante (même barre de progression que les tutos).
   - un seul gain par jour et par personne (settings.glDay), pour éviter de « farmer » les points en refaisant l'évaluation ;
   - uniquement tant que la classe est inférieure à MAXAUTO (les classes 3 et 4 sont données par un administrateur) ;
   - refaire l'évaluation reste toujours possible pour s'entraîner.
 REGLAGES (classes 3 et 4, sur l'écran de départ de l'évaluation) : nombre de questions (n), seuil de réussite en % (pass), gain en % (pct).
 Gardés dans le navigateur (clé GLEKEY, incluse dans la sauvegarde JSON).
*/
const GLEKEY='sibelco_gloss_eval_v1';
const GLE=Object.assign({n:10,pass:80,pct:5},(()=>{ try{ return JSON.parse(localStorage.getItem(GLEKEY))||{}; }catch(e){ return {}; } })());
const glClamp=(v,a,b,d)=>{ v=Math.round(+v); return isNaN(v)?d:Math.max(a,Math.min(b,v)); };
function glESave(){ GLE.n=glClamp(GLE.n,3,50,10); GLE.pass=glClamp(GLE.pass,1,100,80); GLE.pct=glClamp(GLE.pct,1,100,5); try{ localStorage.setItem(GLEKEY,JSON.stringify(GLE)); }catch(e){ toast(T('storage_full')); } }
const glToday=()=>new Date().toLocaleDateString('en-CA');
const glMix=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const glById=id=>glItems().find(x=>x.id===id);

function renderGloss(){
  state.section='glossaire'; state.view='gloss'; $('filters').classList.add('hidden'); buildNav(); glItems();
  const ed=canEditTutos();
  $('app').innerHTML=`<div class="row noprint" style="margin:8px 0;gap:8px;flex-wrap:wrap">
    <h2 style="margin:0">${esc(T('nav_gloss'))}</h2>
    <input id="glQ" type="search" value="${esc(GL.q)}" placeholder="${esc(L('Chercher un mot…','Search a word…'))}" style="min-width:190px;flex:1;max-width:280px" oninput="GL.q=this.value;glRender()">
    <button id="glMc" onclick="glMode('cards')">${L('Cartes','Cards')}</button><button id="glMl" onclick="glMode('list')">${L('Standard','Standard')}</button><button id="glMe" onclick="glMode('eval')">${L('Évaluation','Evaluation')}</button>
    <button id="glBl" onclick="glBlur()" aria-pressed="false">${L('Flouter les définitions','Blur definitions')}</button>
    <button id="glShb" onclick="glShuffle()">${L('Mélanger','Shuffle')}</button>
    ${ed?`<button id="glAdd" class="primary" onclick="glEdit('')">${L('+ Ajouter un mot','+ Add a word')}</button>`:''}</div>
   <p class="meta noprint" id="glHint" style="margin:0 0 8px"></p><div id="glBox"></div>`;
  glRender(); window.scrollTo(0,0);
}
function glRender(){
  const b=$('glBox'); if(!b) return;
  const q=GL.q.trim().toLowerCase(), ed=canEditTutos(), ev=GL.mode==='eval';
  const on=(id,v)=>{ const e=$(id); if(e){ e.classList.toggle('primary',v); e.setAttribute('aria-pressed',v); } };
  on('glMc',GL.mode==='cards'); on('glMl',GL.mode==='list'); on('glMe',ev); on('glBl',GL.mode==='list'&&GL.blur);
  const hide=(id,v)=>{ const e=$(id); if(e) e.classList.toggle('hidden',v); };
  hide('glQ',ev); hide('glShb',ev); hide('glAdd',ev); hide('glBl',GL.mode!=='list');
  const h=$('glHint'); if(h) h.textContent=ev?'':GL.mode==='cards'?L('Touchez une carte pour la retourner et voir la définition.','Tap a card to flip it and see the definition.'):(GL.blur?L('Touchez une définition floutée pour la révéler.','Tap a blurred definition to reveal it.'):'');
  if(ev){ glEvalRender(); return; }
  let l=glItems().filter(g=>!q||[g.word,g.def,g.word_en,g.def_en].join(' ').toLowerCase().includes(q));
  if(GL.shuf) l=l.slice().sort((a,c)=>GL.shuf.indexOf(a.id)-GL.shuf.indexOf(c.id));
  if(!l.length){ b.innerHTML=`<div class="box">${glItems().length?L('Aucun mot ne correspond à la recherche.','No word matches your search.'):L('Aucun mot pour le moment.','No word yet.')}</div>`; return; }
  if(GL.mode==='cards'){
    b.innerHTML=`<div class="glgrid">`+l.map(g=>`<div class="glf" tabindex="0" role="button" aria-label="${esc(glW(g))}" onclick="this.classList.toggle('flip')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.classList.toggle('flip')}"><div class="glfi">
      <div class="glfa"><b class="glword">${esc(glW(g))}</b>${g.img||illMot(g)?`<img class="glimg" src="${g.img?imgUrl(g.img):illMot(g)}" alt="" loading="lazy">`:''}<span class="glhint">${L('Toucher pour voir la définition','Tap to see the definition')}</span></div>
      <div class="glfb"><div class="glbk"><h4>${esc(glW(g))}</h4><p>${esc(glD(g)).replace(/\n/g,'<br>')}</p></div>${canEditTutos()?`<button class="small noprint" onclick="event.stopPropagation();glEdit('${g.id}')">${L('Modifier','Edit')}</button>`:''}</div></div></div>`).join('')+`</div>`;
  } else {
    b.innerHTML=`<div class="gllist">`+l.map(g=>`<div class="glrow"><div class="glw"><span class="glwt">${esc(glW(g))}</span>${g.img||illMot(g)?`<img class="glimg sm" src="${g.img?imgUrl(g.img):illMot(g)}" alt="" loading="lazy">`:''}</div><div class="gld ${GL.blur&&!GL.rev[g.id]?'blur':''}" onclick="glRev('${g.id}',this)">${esc(glD(g)).replace(/\n/g,'<br>')}</div>${ed?`<button class="small noprint" onclick="glEdit('${g.id}')" title="${esc(L('Modifier','Edit'))}">${L('Modifier','Edit')}</button>`:'<span></span>'}</div>`).join('')+`</div>`;
  }
}

/* ---- évaluation : écrans (départ / question / résultat) ---- */
function glEvalRender(){
  const b=$('glBox'); if(!b) return; const e=GL.ev, ed=canEditTutos();
  const head=r=>`<div class="glband"><span style="display:flex;align-items:center;gap:10px"><img class="glogo" src="icon-192.png" alt=""><b>${L('Évaluation · mots-clés','Evaluation · keywords')}</b></span><span>${r||''}</span></div>`;
  if(!e){
    const words=glItems().filter(g=>glW(g)&&glD(g)).length, can=words>=2, n=Math.min(GLE.n,words);
    const reward=settings.cls<MAXAUTO?`${L('Score ≥','Score ≥')} ${GLE.pass} % → <b>+${GLE.pct} %</b> ${L('vers','toward')} ${esc(clsL(settings.cls+1))} <span class="meta">(${L('1 fois par jour','once a day')})</span>`:`<span class="meta">${L('Vous avez la classe maximale accessible par les tutos : l’évaluation sert d’entraînement.','You have the highest class reachable through tutorials: the evaluation is for practice.')}</span>`;
    b.innerHTML=`<div class="gle">${head('')}<div class="glbody">
      <p style="margin-top:0">${L('On vous montre une définition : retrouvez le bon mot parmi les propositions.','You are shown a definition: find the right word among the options.')}</p>
      <p><b>${can?n:0}</b> ${L('questions','questions')} · ${reward}</p>
      ${progHTML(false)}
      ${can?'':`<div class="box">${L('Il faut au moins 2 mots dans la liste pour lancer une évaluation.','At least 2 words are needed to start an evaluation.')}</div>`}
      <div class="row" style="margin-top:12px"><button class="primary" ${can?'':'disabled'} onclick="glEvalStart()">${L('Commencer l’évaluation','Start the evaluation')}</button></div>
      ${ed?`<details style="margin-top:14px"><summary class="meta">${L('Réglages (classes 3 et 4)','Settings (classes 3 and 4)')}</summary>
        <label>${L('Nombre de questions','Number of questions')}</label><input type="number" min="3" max="50" value="${GLE.n}" style="max-width:120px" onchange="GLE.n=this.value;glESave();glRender()">
        <label>${L('Seuil de réussite (%)','Pass mark (%)')}</label><input type="number" min="1" max="100" value="${GLE.pass}" style="max-width:120px" onchange="GLE.pass=this.value;glESave();glRender()">
        <label>${L('Gain vers la classe suivante (%)','Gain toward next class (%)')}</label><input type="number" min="1" max="100" value="${GLE.pct}" style="max-width:120px" onchange="GLE.pct=this.value;glESave();glRender()"></details>`:''}
    </div></div>`;
    return;
  }
  if(e.done){
    const pass=e.score>=GLE.pass;
    b.innerHTML=`<div class="gle">${head(e.ok+' / '+e.qs.length)}<div class="glbody">
      <div class="glescore" style="${pass?'':'color:#d33'}">${e.score} %</div>
      <p style="text-align:center;margin:0 0 10px"><b>${pass?L('Évaluation réussie !','Evaluation passed!'):L('Pas encore… continuez à réviser.','Not yet… keep revising.')}</b></p>
      <div class="box" style="margin:8px 0">${e.reward}</div>
      ${progHTML(false)}
      ${e.miss.length?`<h4 style="margin:14px 0 6px">${L('À revoir','To review')}</h4>`+e.miss.map(id=>{ const g=glById(id); return g?`<div class="glemiss"><b>${esc(glW(g))}</b> — ${esc(glD(g))}</div>`:''; }).join(''):`<p class="meta">${L('Aucune erreur, bravo !','No mistakes, well done!')}</p>`}
      <div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap"><button class="primary" onclick="glEvalStart()">${L('Recommencer','Try again')}</button><button onclick="glMode('cards')">${L('Revoir en cartes','Review with cards')}</button><button onclick="GL.ev=null;glRender()">${L('Quitter','Leave')}</button></div>
    </div></div>`;
    return;
  }
  const q=e.qs[e.i], g=glById(q.id); if(!g){ GL.ev=null; glRender(); return; }
  const last=e.i>=e.qs.length-1;
  b.innerHTML=`<div class="gle">${head((e.i+1)+' / '+e.qs.length)}<div class="glbody">
    <div class="progress"><div style="width:${Math.round(e.i/e.qs.length*100)}%"></div></div>
    <p class="meta" style="margin:10px 0 6px">${L('Quel mot correspond à cette définition ?','Which word matches this definition?')}</p>
    <p class="gleq">${esc(glD(g)).replace(/\n/g,'<br>')}</p>
    ${q.opts.map(id=>{ const o=glById(id); if(!o) return ''; const c=e.ans?(id===q.id?'ok':(id===e.ans?'ko':'')):''; return `<button class="gleo ${c}" ${e.ans?'disabled':''} onclick="glAnswer('${id}')">${esc(glW(o))}</button>`; }).join('')}
    ${e.ans?`<p style="margin:10px 0 0">${e.ans===q.id?''+L('Bonne réponse !','Correct!'):''+L('La bonne réponse était : ','The right answer was: ')+'<b>'+esc(glW(g))+'</b>'}</p><div class="row" style="margin-top:10px"><button class="primary" onclick="glNext()">${last?L('Voir le résultat','See the result'):L('Question suivante','Next question')}</button></div>`:''}
  </div></div>`;
}
function glEvalStart(){
  const all=glItems().filter(g=>glW(g)&&glD(g)); if(all.length<2){ toast(L('Il faut au moins 2 mots','At least 2 words needed')); return; }
  const qs=glMix(all).slice(0,Math.min(GLE.n,all.length)).map(g=>{
    const others=glMix(all.filter(x=>x.id!==g.id&&glW(x)!==glW(g))).slice(0,3);
    return {id:g.id,opts:glMix([g,...others]).map(x=>x.id)};
  });
  GL.mode='eval'; GL.ev={qs,i:0,ok:0,ans:null,miss:[],done:false,score:0,reward:''}; glRender(); window.scrollTo(0,0);
}
/* Évaluation : en répondant ou en passant à la question suivante, la page NE remonte PLUS en haut.
   On garde la position ; si le haut de la question est caché (au-dessus de l'écran), on le ramène juste sous la barre du haut. */
function glKeep(fn){
  const y=window.scrollY; fn(); window.scrollTo({top:y,behavior:'instant'});
  const g=document.querySelector('.gle'); if(!g) return; const hd=document.querySelector('header'), off=(hd?hd.getBoundingClientRect().bottom:0)+8, t=g.getBoundingClientRect().top;
  if(t<off) window.scrollTo({top:window.scrollY+t-off,behavior:'smooth'});
}
function glAnswer(id){ const e=GL.ev; if(!e||e.ans) return; const q=e.qs[e.i]; e.ans=id; if(id===q.id) e.ok++; else e.miss.push(q.id); glKeep(glEvalRender); }
function glNext(){
  const e=GL.ev; if(!e) return; e.ans=null; e.i++;
  if(e.i>=e.qs.length){ e.score=Math.round(e.ok/e.qs.length*100); e.reward=glEvalReward(e.score); e.done=true; }
  glKeep(glEvalRender);
}
/* gain de pourcentage vers la classe suivante (même mécanique que les tutos : à 100 % on passe à la classe suivante, le surplus est reporté) */
function glEvalReward(score){
  if(score<GLE.pass) return ''+L('Score insuffisant : il faut au moins '+GLE.pass+' % pour gagner des points.','Score too low: at least '+GLE.pass+' % is needed to earn points.');
  if(settings.cls>=MAXAUTO) return 'ℹ '+L('Classe maximale atteinte par les tutos : pas de points à gagner.','Highest tutorial class reached: no points to earn.');
  const today=glToday();
  if(settings.glDay===today) return 'ℹ '+L('Vous avez déjà gagné des points aujourd’hui : revenez demain pour en gagner de nouveau.','You already earned points today: come back tomorrow to earn more.');
  const before=settings.cls; let v=(settings.pct||0)+GLE.pct;
  while(v>=100&&settings.cls<MAXAUTO){ v-=100; settings.cls++; }
  settings.pct=settings.cls>=MAXAUTO?0:v; settings.glDay=today; saveSettings(); buildNav();
  return settings.cls>before?''+L('Classe débloquée : ','Class unlocked: ')+clsL(settings.cls)
                            :'+'+GLE.pct+' % '+L('vers ','toward ')+clsL(settings.cls+1)+' ('+Math.round(settings.pct)+' %)';
}
function glMode(m){ GL.mode=m; if(m==='eval') GL.ev=null; glUi(); glRender(); }
function glBlur(){ GL.blur=!GL.blur; GL.rev={}; glUi(); glRender(); }
function glRev(id,el){ if(!GL.blur) return; GL.rev[id]=!GL.rev[id]; el.classList.toggle('blur',!GL.rev[id]); }
function glShuffle(){ const a=glItems().map(g=>g.id); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } GL.shuf=a; GL.rev={}; glRender(); }
function glEdit(id){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  const g=glItems().find(x=>x.id===id)||{id:'',word:'',def:'',word_en:'',def_en:''};
  const old=$('glEd'); if(old) old.remove();
  const d=document.createElement('div'); d.id='glEd'; d.className='flmodal'; d.dataset.gid=g.id;
  d.innerHTML=`<div class="panel"><h3 style="margin-top:0">${g.id?L('Modifier le mot','Edit word'):L('Ajouter un mot','Add a word')}</h3>
   <label>${L('Mot / mot-clé','Word / keyword')}</label><input id="glEw" value="${esc(g.word)}">
   <label>${L('Définition','Definition')}</label><textarea id="glEdf" rows="4">${esc(g.def)}</textarea>
   <label>${L('Mot en anglais (facultatif)','Word in English (optional)')}</label><input id="glEwe" value="${esc(g.word_en||'')}">
   <label>${L('Définition en anglais (facultatif)','Definition in English (optional)')}</label><textarea id="glEde" rows="3">${esc(g.def_en||'')}</textarea>
   <label>${L('Image (facultatif) : photo de la pièce, schéma…','Image (optional): photo of the part, diagram…')}</label><div class="row"><input type="file" accept="image/*" onchange="glImg(this)" style="max-width:300px"><button class="small danger" id="glImgRm" onclick="glImgRm()" ${g.img?'':'hidden'}>${L('Retirer l’image','Remove image')}</button></div><div id="glImgPv">${g.img?`<img src="${imgUrl(g.img)}" alt="" class="glimgpv">`:''}</div>
   <div class="row" style="margin-top:12px;gap:8px"><button class="primary" onclick="glEdSave()">${T('save')}</button><button onclick="glEdClose()">${L('Annuler','Cancel')}</button>${g.id?`<button class="danger" onclick="glEdDel()">${T('delete')}</button>`:''}</div></div>`;
  GLIMG=g.img||''; document.body.appendChild(d); setTimeout(()=>{ const i=$('glEw'); if(i) i.focus(); },50);
}
// image d'un mot-clé : réduite (600 px) et gardée avec le mot (donc partagée par donnees.json)
let GLIMG='';
function glImg(inp){ const f=inp.files&&inp.files[0]; if(!f) return; readImg(f,600,0.72,u=>{ GLIMG=u; $('glImgPv').innerHTML=`<img src="${imgUrl(u)}" alt="" class="glimgpv">`; $('glImgRm').hidden=false; }); }
function glImgRm(){ GLIMG=''; $('glImgPv').innerHTML=''; $('glImgRm').hidden=true; }
function glEdClose(){ const d=$('glEd'); if(d) d.remove(); }
function glEdSave(){
  const d=$('glEd'); if(!d) return; const id=d.dataset.gid;
  const word=$('glEw').value.trim(), def=$('glEdf').value.trim();
  if(!word||!def){ toast(L('Le mot et sa définition sont obligatoires','Word and definition are required')); return; }
  const rec={id:id||uid(),word,def,word_en:$('glEwe').value.trim(),def_en:$('glEde').value.trim()}, a=glItems(), i=a.findIndex(x=>x.id===id);
  if(GLIMG) rec.img=GLIMG;
  if(i>=0) a[i]=rec; else a.unshift(rec);
  glSave(); glEdClose(); glRender(); toast(i>=0?L('Mot modifié','Word updated'):L('Mot ajouté','Word added'));
}
function glEdDel(){
  const d=$('glEd'); if(!d) return; const id=d.dataset.gid;
  if(!confirm(L('Supprimer ce mot ?','Delete this word?'))) return;
  GL.items=glItems().filter(x=>x.id!==id); glSave(); glEdClose(); glRender(); toast(L('Mot supprimé','Word deleted'));
}

/*
 ===================== FICHES CONSTRUCTEUR : PLUSIEURS PDF =====================
 Une fiche constructeur peut avoir PLUSIEURS PDF : f.files = [{key,name,size,label}] (key = clé IndexedDB, label = nom affiché, modifiable).
 Sur la fiche, les PDF sont d'abord présentés en LISTE (aucun PDF n'est ouvert d'office) ; on touche celui qu'on veut voir.
 Anciennes fiches (un seul PDF dans f.file, rangé sous la clé f.id) : fFiles() les reconnaît automatiquement.
 Dans l'éditeur : ajout de plusieurs PDF d'un coup, renommage, retrait. Rien n'est stocké avant « Enregistrer » (state.fdAdd / state.fdDel).
 Les autres rubriques (consommables, présentation) restent à un seul fichier.
*/
const fSize=n=>!n?'':(n>1048576?(n/1048576).toFixed(1)+' Mo':Math.round(n/1024)+' Ko');
const fFiles=f=>Array.isArray(f.files)?f.files:(f.file?[{key:f.id,name:f.file.name,size:f.file.size,label:(f.file.name||'').replace(/\.pdf$/i,'')}]:[]);
const FD_ICO='<svg class="fdic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
/* DOSSIERS DANS UNE FICHE : f.folders=[{id,name}] ; chaque PDF a un champ "folder" (id du dossier, vide = hors dossier).
   Ils sont enregistrés avec la fiche (donc aussi dans la sauvegarde et dans donnees.json). */
function fMultiEdHTML(){
  const d=state.fd, fl=d.files||[], fo=d.folders=d.folders||[];
  const inFo=x=>x.folder&&fo.some(o=>o.id===x.folder)?x.folder:'';
  const mv=x=>fo.length?`<select onchange="mvFPdf('${x.key}',this.value)" title="${esc(L('Déplacer dans un dossier','Move to a folder'))}"><option value="">${esc(L('Hors dossier','No folder'))}</option>${fo.map(o=>`<option value="${o.id}" ${inFo(x)===o.id?'selected':''}>${esc(o.name||L('(sans nom)','(unnamed)'))}</option>`).join('')}</select>`:'';
  const rows=fid=>{ const l=fl.map((x,i)=>[x,i]).filter(([x])=>inFo(x)===fid);
    return l.length?`<div class="fpdfs">${l.map(([x,i])=>`<div class="fpdfrow"><span class="fpdfic">PDF</span><input value="${esc(x.label||x.name)}" oninput="state.fd.files[${i}].label=this.value" aria-label="${esc(L('Nom affiché','Display name'))}">${mv(x)}<span class="meta">${fSize(x.size)}</span><button class="small danger" onclick="rmFPdf(${i})">${L('Retirer','Remove')}</button></div>`).join('')}</div>`:''; };
  const add=fid=>`<div class="row" style="margin-top:8px"><input type="file" accept="application/pdf,.pdf" multiple style="max-width:340px" onchange="addFPdfs(this,'${fid}')"></div>`;
  return `<label>${L('Documents PDF','PDF documents')}</label>
   ${rows('')||`<p class="meta" style="margin:4px 0">${L('Aucun PDF hors dossier.','No PDF outside folders.')}</p>`}${add('')}
   ${fo.map((o,j)=>`<div class="fdsec"><div class="fdhead">${FD_ICO}<input value="${esc(o.name)}" placeholder="${esc(L('Nom du dossier','Folder name'))}" oninput="state.fd.folders[${j}].name=this.value"><button class="small danger" onclick="rmFFolder(${j})">${L('Supprimer le dossier','Delete folder')}</button></div>
     ${rows(o.id)||`<p class="meta" style="margin:8px 0 0">${L('Dossier vide : ajoutez des PDF ci-dessous.','Empty folder: add PDFs below.')}</p>`}${add(o.id)}</div>`).join('')}
   <div class="row" style="margin-top:12px"><button onclick="addFFolder()">+ ${L('Ajouter un dossier dans cette fiche','Add a folder in this sheet')}</button></div>
   <label style="margin-top:12px"> ${L('Importer un dossier de mon ordinateur (ses PDF et sous-dossiers)','Import a folder from my computer (its PDFs and subfolders)')}</label>
   <div class="row"><input type="file" webkitdirectory directory multiple style="max-width:340px" onchange="importFFolder(this)"></div>
   <p class="meta" style="margin:6px 0 0">${L('Vous pouvez ajouter plusieurs PDF (30 Mo max chacun), les ranger dans des dossiers et changer leur nom affiché. Sur la fiche, on choisit le PDF à ouvrir dans une liste.','You can add several PDFs (30 MB max each), sort them into folders and change their display name. On the sheet, you pick the PDF to open from a list.')}</p>`;
}
function addFFolder(){
  const n=(prompt(L('Nom du dossier :','Folder name:'))||'').trim(); if(!n) return;
  const d=state.fd; (d.folders=d.folders||[]).push({id:'d'+uid(),name:n}); renderFicheEditor();
}
function rmFFolder(j){
  const d=state.fd, o=(d.folders||[])[j]; if(!o) return;
  if(!confirm(L('Supprimer le dossier « '+(o.name||'')+' » ? Ses PDF sont conservés, hors dossier.','Delete folder “'+(o.name||'')+'”? Its PDFs are kept, outside any folder.'))) return;
  (d.files||[]).forEach(x=>{ if(x.folder===o.id) x.folder=''; }); d.folders.splice(j,1); renderFicheEditor();
}
/* Import d'un dossier entier : chaque sous-dossier devient un dossier de la fiche (les PDF placés directement dans le dossier choisi
   vont dans un dossier portant son nom). Les fichiers qui ne sont pas des PDF, ou de plus de 30 Mo, sont ignorés. */
function importFFolder(inp){
  const all=[...(inp.files||[])]; if(!all.length) return;
  const d=state.fd; d.files=d.files||[]; d.folders=d.folders||[]; state.fdAdd=state.fdAdd||{};
  let bad=0, n=0;
  const list=all.filter(f=>{ const ok=(isPdfName(f.name)||f.type==='application/pdf')&&f.size<=30e6; if(!ok) bad++; return ok; })
    .sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,undefined,{numeric:true}));
  list.forEach(f=>{
    const p=(f.webkitRelativePath||f.name).split('/'), root=p[0], dirs=p.slice(1,-1);
    const name=dirs.length?dirs.join(' / '):root;
    let o=d.folders.find(x=>(x.name||'').toLowerCase()===name.toLowerCase());
    if(!o){ o={id:'d'+uid(),name}; d.folders.push(o); }
    const key=d.id+':'+uid(); state.fdAdd[key]=f; d.files.push({key,name:f.name,size:f.size,label:f.name.replace(/\.pdf$/i,''),folder:o.id}); n++;
  });
  toast(n?L(n+' PDF importé(s)'+(bad?' · '+bad+' ignoré(s) (pas PDF ou > 30 Mo)':'')+' : pensez à Enregistrer',n+' PDF imported'+(bad?' · '+bad+' skipped (not PDF or > 30 MB)':'')+': remember to Save'):L('Aucun PDF trouvé dans ce dossier','No PDF found in this folder'));
  renderFicheEditor();
}
function mvFPdf(key,fid){ const x=(state.fd.files||[]).find(y=>y.key===key); if(x){ x.folder=fid; renderFicheEditor(); } }
function addFPdfs(inp,fid){
  const d=state.fd; d.files=d.files||[]; state.fdAdd=state.fdAdd||{}; let bad=0;
  [...(inp.files||[])].forEach(f=>{
    if(!(isPdfName(f.name)||f.type==='application/pdf')||f.size>30e6){ bad++; return; }
    const key=d.id+':'+uid(); state.fdAdd[key]=f; d.files.push({key,name:f.name,size:f.size,label:f.name.replace(/\.pdf$/i,''),folder:fid||''});
  });
  if(bad) toast(L(bad+' fichier(s) refusé(s) : PDF de 30 Mo max uniquement',bad+' file(s) rejected: PDF files up to 30 MB only'));
  renderFicheEditor();
}
function rmFPdf(i){
  const d=state.fd, x=(d.files||[]).splice(i,1)[0]; if(!x) return;
  if(state.fdAdd&&state.fdAdd[x.key]) delete state.fdAdd[x.key]; else (state.fdDel=state.fdDel||[]).push(x.key);
  renderFicheEditor();
}
/* sur la fiche : liste des PDF, puis ouverture de celui qu'on choisit */
function fPdfList(f){
  const box=$('pdfBox'); if(!box||!f) return; const fl=fFiles(f); if(!fl.length){ box.innerHTML=''; return; }
  const fo=f.folders||[], inFo=x=>x.folder&&fo.some(o=>o.id===x.folder)?x.folder:'';
  const btns=fid=>fl.map((x,i)=>[x,i]).filter(([x])=>inFo(x)===fid).map(([x,i])=>`<button class="fpdfrow fpdfbtn" onclick="fPdfOpen('${f.id}',${i})"><span class="fpdfic">PDF</span><span class="fpdfn">${esc(x.label||x.name)}</span><span class="meta">${fSize(x.size)}</span><span class="fpdfgo">›</span></button>`).join('');
  const root=btns('');
  box.innerHTML=`<h3 style="margin:16px 0 8px">${L('Documents','Documents')} (${fl.length})</h3>${root?`<div class="fpdfs">${root}</div>`:''}`+
   fo.map(o=>{ const n=fl.filter(x=>inFo(x)===o.id).length; return `<details class="fdsec"><summary>${FD_ICO}<span>${esc(o.name||L('Dossier','Folder'))}</span><span class="meta">${n} PDF</span></summary>${n?`<div class="fpdfs">${btns(o.id)}</div>`:`<p class="meta" style="margin:8px 0 0">${L('Dossier vide.','Empty folder.')}</p>`}</details>`; }).join('');
}
function fPdfOpen(id,i){
  const f=fiches.find(x=>x.id===id), x=f&&fFiles(f)[i], box=$('pdfBox'); if(!x||!box) return;
  box.innerHTML=`<div class="row noprint" style="margin:12px 0;gap:10px"><button onclick="fPdfList(fiches.find(x=>x.id==='${id}'))">← ${L('Liste des PDF','PDF list')}</button><b>${esc(x.label||x.name)}</b></div><div id="pdfBox2"></div>`;
  showPdf(f,x.key,x.name,'pdfBox2'); box.scrollIntoView({behavior:'smooth',block:'start'});
}

async function boot(){
  migrateAdmin();
  applyStatic(); let sid=null; try{sid=localStorage.getItem(SESS);}catch(e){}
  const u=users.find(x=>x.id===sid); if(u&&u.mustChange) renderForcePw(u); else if(u) enter(u); else if(!users.length) renderSetup(); else renderLogin();
}

/*
 PARAMÈTRES : nom, thème (auto / clair / sombre), langue, mot de passe. Pour les classes 3 et 4 :
 adminHTML() affiche aussi la gestion des travailleurs (ajouter, changer de classe, réinitialiser le mot de passe, supprimer),
 avec des garde-fous : on ne peut pas supprimer le dernier administrateur / référent.
*/
function renderSettings(){
  state.section='settings'; state.view='settings'; $('filters').classList.add('hidden'); buildNav();
  const adm=settings.cls>=3;
  $('app').innerHTML=`<div class="panel"><h3 style="margin-top:0">${L('Mon compte','My account')}</h3>
   <p class="meta">${L('Identifiant','Login')} : ${esc(settings.id||'')}. ${L('Votre nom, votre photo et votre poste se changent dans','Your name, picture and job are changed in')} <button class="gslk" onclick="go('profil')">${L('Mon profil','My profile')}</button>.</p>
   <label>${esc(T('set_theme'))}</label><select onchange="settings.theme=this.value;saveSettings();applyTheme()">${[['auto','theme_auto'],['light','theme_light'],['dark','theme_dark']].map(([v,l])=>`<option value="${v}" ${v===settings.theme?'selected':''}>${esc(T(l))}</option>`).join('')}</select>
   <h3>${L('Mot de passe','Password')}</h3>
   <div class="gs2"><div><label for="np0">${L('Mot de passe actuel','Current password')}</label><input id="np0" type="password" autocomplete="current-password"></div>
   <div><label for="np">${L('Nouveau mot de passe','New password')} (${settings.id==='admin'?ADM_MIN:PW_MIN} ${L('caractères minimum','characters minimum')})</label><input id="np" type="password" autocomplete="new-password"></div></div>
   <button onclick="changePw()">${L('Changer le mot de passe','Change password')}</button>${settings.id==='admin'?`<p class="meta">${L('Ce compte est le même sur tous les appareils : après le changement, passez par « Publier » pour que les autres appareils le prennent.','This account is the same on every device: after changing it, use “Publish” so the other devices get it.')}</p>`:''}</div>`+(adm?adminHTML():'');
}
function adminHTML(){
  const co=sel=>CLS.map((x,i)=>i<4||settings.cls>=4?`<option value="${i}" ${i===sel?'selected':''}>${esc(clsL(i))}</option>`:'').join('');
  return `<div class="panel" id="userpanel"><h3 style="margin-top:0">${L('Travailleurs et classes','Workers and classes')}</h3>`+
   users.map(u=>u.cls>=4&&settings.cls<4?`<div class="edit-step"><div class="row" style="justify-content:space-between"><b>${esc(u.name)} <span class="meta">(${esc(u.id)})</span></b><span><span class="cls cls${u.cls}">${esc(clsL(u.cls))}</span>${u.cls<MAXAUTO?` <span class="meta">${Math.round(u.pct||0)} %</span>`:''}</span></div></div>`:`<div class="edit-step"><div class="row" style="justify-content:space-between"><b>${esc(u.name)} <span class="meta">(${esc(u.id)})</span></b><span><span class="cls cls${u.cls}">${esc(clsL(u.cls))}</span>${u.cls<MAXAUTO?` <span class="meta">${Math.round(u.pct||0)} %</span>`:''}</span></div>
    <div class="row" style="margin-top:8px"><select style="width:auto" onchange="setUserCls('${u.id}',this.value)">${co(u.cls)}</select><button class="small" onclick="resetPw('${u.id}')">${L('Mot de passe','Password')}</button>${u.id!==settings.id?`<button class="small danger" onclick="delUser('${u.id}')">${esc(T('delete'))}</button>`:''}</div></div>`).join('')+
   `<h4>${L('Ajouter un travailleur','Add a worker')}</h4>
    <div class="row"><input id="nu_id" placeholder="${L('Identifiant','Login')}" autocapitalize="none" style="flex:1;min-width:130px"><input id="nu_name" placeholder="${L('Nom Prénom','Full name')}" style="flex:1;min-width:130px"><input id="nu_pw" type="text" placeholder="${L('Mot de passe initial','Initial password')}" style="flex:1;min-width:130px"></div>
    <div class="row" style="margin-top:8px"><select id="nu_cls" style="width:auto">${co(0)}</select><button class="primary" onclick="addUser()">${L('Ajouter','Add')}</button></div></div>`;
}
async function addUser(){
  const id=$('nu_id').value.trim().toLowerCase(), name=$('nu_name').value.trim(), pw=$('nu_pw').value, cls=+$('nu_cls').value;
  if(!validId(id)||!name){ toast(L('Identifiant (a-z, 0-9) et nom requis','Login (a-z, 0-9) and name required')); return; }
  if(users.some(u=>u.id===id)){ toast(L('Identifiant déjà utilisé','Login already used')); return; }
  if(settings.cls<4&&cls>=4) return;
  const u={id,name,cls,chosen:true,trained:0,theme:'auto'};
  if(!(await setPw(u,pw))) return;
  u.mustChange=true;              // mot de passe initial donné par le référent : le travailleur le change à sa 1re connexion
  users.push(u); saveUsers(); toast(L('Travailleur ajouté','Worker added')); renderSettings();
}
function setUserCls(id,v){
  const u=users.find(x=>x.id===id); if(!u) return; v=+v;
  if(settings.cls<4&&(v>=4||u.cls>=4)){ renderSettings(); return; }
  if(v<4&&u.cls>=4&&users.filter(x=>x.cls>=4).length<2){ toast(L('Il doit rester au moins un administrateur','At least one administrator must remain')); renderSettings(); return; }
  if(v<3&&u.cls>=3&&users.filter(x=>x.cls>=3).length<2){ toast(L('Il doit rester au moins un référent','At least one referent must remain')); renderSettings(); return; }
  u.cls=v; u.pct=0; if(v===0) u.trained=0; saveUsers(); renderSettings();
}
async function resetPw(id){
  const u=users.find(x=>x.id===id); if(u&&u.cls>=4&&settings.cls<4) return;
  const p=await askVal(L(`Mot de passe provisoire (${PW_MIN} caractères min). La personne devra le changer à sa prochaine connexion.`,`Temporary password (min ${PW_MIN}). The person will have to change it at next login.`),{ph:L('Mot de passe provisoire','Temporary password')});
  if(!u||!p) return; if(!(await setPw(u,p))) return;
  if(u.id!==settings.id) u.mustChange=true;
  saveUsers(); toast(L('Mot de passe modifié','Password changed'));
}
async function delUser(id){ const t=users.find(x=>x.id===id); if(!t||(t.cls>=4&&(settings.cls<4||users.filter(x=>x.cls>=4).length<2))) return; if(!(await askOk(L(`Supprimer le compte de ${t.name} ? Son compte, son profil dans l’annuaire et ses scores seront effacés de cet appareil.`,`Delete ${t.name}’s account? Their account, directory profile and scores will be erased from this device.`)))) return; gsPurge(id,false); renderSettings(); }
async function changePw(){
  if(!(await checkPw(settings,$('np0').value))){ toast(L('Le mot de passe actuel est faux','The current password is wrong')); $('np0').focus(); return; }
  if(!(await setPw(settings,$('np').value))) return;
  saveUsers(); $('np').value=$('np0').value=''; toast(L('Mot de passe modifié','Password changed'));
}

/*
 ===================== GROS FICHIERS : IndexedDB =====================
 Les PDF et PowerPoint sont trop gros pour le localStorage. On les range dans IndexedDB (base "sibelco_files",
 magasin "f"), avec l'identifiant de la fiche comme clé. idbPut = enregistrer, idbGet = lire, idbDel = effacer.
 Dans la fiche elle-même on ne garde que { name, size, kind } (nom, taille, 'pdf' ou 'ppt').
*/
/* EXPLICATION SUPPLÉMENTAIRE : INDEXEDDB : STOCKAGE DES GROS FICHIERS
 Base "sibelco_files", magasin "f" : on y met les PDF et PowerPoint (Blob) sous une clé. idbOp(mode, clé, valeur) encapsule
 les transactions (put = écrire, get = lire, del = supprimer) et renvoie une promesse ; idbPut/idbGet/idbDel sont les raccourcis.
*/
function idb(){ return new Promise((ok,ko)=>{ const r=indexedDB.open('sibelco_files',1); r.onupgradeneeded=()=>r.result.createObjectStore('f'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ko(r.error); }); }
async function idbOp(m,k,v){
  const db=await idb();
  return new Promise((ok,ko)=>{ const tx=db.transaction('f',m==='get'?'readonly':'readwrite'), st=tx.objectStore('f'); const rq=m==='put'?st.put(v,k):m==='get'?st.get(k):st.delete(k); tx.oncomplete=()=>ok(rq.result); tx.onerror=()=>ko(tx.error); });
}
const idbPut=(k,v)=>idbOp('put',k,v), idbGet=k=>idbOp('get',k), idbDel=k=>idbOp('del',k);
/*
 pickPdf(input) : appelé quand on choisit un fichier dans l'éditeur de fiche.
   - PDF accepté partout ; PowerPoint (.pptx .ppt .ppsx .pps .odp) accepté SEULEMENT dans "Fiches présentation" ;
   - 30 Mo maximum ; le fichier n'est réellement stocké qu'au clic sur "Enregistrer" (saveFiche).
   - isPpt / fileKind : reconnaissent le type d'après l'extension du nom.
 rmPdf() : retire le fichier de la fiche (supprimé au prochain enregistrement).
*/
const isPpt=n=>/\.(pptx?|ppsx?|odp)$/i.test(n||'');                 // vrai si le nom de fichier est un PowerPoint
const isPdfName=n=>/\.pdf$/i.test(n||'');
const fileKind=file=>file&&(file.kind||(isPpt(file.name)?'ppt':'pdf')); // 'ppt' ou 'pdf' (anciennes fiches : déduit du nom)
function pickPdf(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  const okPpt=state.fd.type==='presentation';                          // PowerPoint autorisé uniquement dans les fiches présentation
  if(!(isPdfName(f.name)||f.type==='application/pdf'||(okPpt&&isPpt(f.name)))){
    toast(L(okPpt?'Choisissez un PDF ou un PowerPoint (.pptx, .ppt, .ppsx)':'Choisissez un fichier PDF','Choose a '+(okPpt?'PDF or PowerPoint (.pptx, .ppt, .ppsx) file':'PDF file'))); inp.value=''; return;
  }
  if(f.size>30e6){ toast(L('Fichier trop gros (30 Mo max)','File too large (30 MB max)')); inp.value=''; return; }
  state.fdFile=f; state.fdRm=false; state.fd.file={name:f.name,size:f.size,kind:isPpt(f.name)?'ppt':'pdf'}; renderFicheEditor();
}
function rmPdf(){ state.fdFile=null; state.fdRm=true; state.fd.file=null; renderFicheEditor(); }
/*
 AFFICHAGE DES PDF : bibliothèque pdf.js (Mozilla) (copie locale lib/) chargée seulement quand on ouvre un PDF
 (et mise en cache par sw.js pour le hors-ligne). showPdf(f) dessine chaque page dans un <canvas>
 (mise en page "à la demande" : une page n'est dessinée que quand on s'en approche - IntersectionObserver).
 Si pdf.js ne se charge pas (pas d'Internet, pas encore en cache), on se rabat sur un cadre <iframe> du navigateur.
*/
/* BIBLIOTHÈQUES : on essaie d'abord la copie LOCALE (dossier lib/ du dépôt : marche hors ligne dès la 1re ouverture, ne dépend
   pas d'Internet), puis le CDN en secours. Pour avoir la copie locale, déposez dans lib/ : pdf.min.js, pdf.worker.min.js, jszip.min.js
   (mêmes versions que ci-dessous). */
const LIB_LOCAL='./lib/';   // copies locales uniquement : l'appli ne charge plus aucun programme venant d'un autre site
function loadScriptFrom(urls,ok){                // charge le 1er script qui fonctionne parmi urls ; ok() vérifie qu'il a bien défini la bibliothèque
  return new Promise((res,rej)=>{
    const next=i=>{
      if(i>=urls.length) return rej(new Error('lib'));
      const u=urls[i], sc=document.createElement('script'); sc.src=u;
      sc.onload=()=>ok()?res(u):(sc.remove(),next(i+1)); sc.onerror=()=>{ sc.remove(); next(i+1); };
      document.head.appendChild(sc);
    };
    next(0);
  });
}
let _pdfjs=null;
function loadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(_pdfjs) return _pdfjs;
  _pdfjs=loadScriptFrom([LIB_LOCAL+'pdf.min.js'],()=>!!window.pdfjsLib).then(u=>{
    pdfjsLib.GlobalWorkerOptions.workerSrc=u.replace(/pdf\.min\.js$/,'pdf.worker.min.js'); return pdfjsLib;
  }).catch(e=>{ _pdfjs=null; throw new Error('pdfjs'); });
  return _pdfjs;
}
async function showPdf(f,key,name,boxId){
  key=key||f.id; name=name||(f.file&&f.file.name)||'document.pdf';
  let b,box; try{ b=await idbGet(key); box=$(boxId||'pdfBox'); }catch(e){}
  // Pas dans ce navigateur (PDF ajouté sur un autre appareil, ex. le PC) : on le cherche dans le dossier documents/ du site (GitHub),
  // sous le même nom de fichier. C'est ce qui permet de l'ouvrir aussi sur téléphone et tablette.
  if(!b&&box){ box.innerHTML=`<p class="meta">${L('Recherche du PDF…','Looking for the PDF…')}</p>`;
    try{ const r=await fetch('documents/'+encodeURIComponent(name)); if(r.ok&&/pdf|octet/i.test(r.headers.get('content-type')||'pdf')) b=await r.blob(); }catch(e){} }
  if(box&&!b){ box.innerHTML=`<div class="box danger">${L(`Ce PDF n’est pas encore disponible sur cet appareil. Pour qu’il s’ouvre partout (téléphone, tablette), déposez le fichier « ${esc(name)} » dans le dossier documents/ du site sur GitHub.`,`This PDF is not available on this device yet. To open it everywhere (phone, tablet), put the file “${esc(name)}” in the site’s documents/ folder on GitHub.`)}</div>`; return; }
  if(!b||!box) return;
  const u=URL.createObjectURL(b);
  box.innerHTML=`<div class="row noprint" style="margin:12px 0"><a class="btn" href="${u}" target="_blank" rel="noopener">${L('Ouvrir le PDF','Open PDF')}</a><a class="btn" href="${u}" download="${esc(name)}">${L('Télécharger','Download')}</a></div><div id="pdfPages" class="pdfpages"><div class="meta">${L('Chargement du PDF…','Loading PDF…')}</div></div>`;
  const pages=$('pdfPages');
  // secours si pdf.js n'a pas pu afficher les pages : sur ordinateur un cadre PDF du navigateur ; sur téléphone (qui ne sait pas
  // afficher un PDF dans un cadre) un gros bouton pour l'ouvrir avec l'application PDF du téléphone
  const mobile=/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  const fallback=()=>{ if(!pages.isConnected) return; pages.innerHTML=mobile
    ?`<div class="box">${L('Le PDF ne peut pas s’afficher dans la page sur ce téléphone.','The PDF cannot be shown in the page on this phone.')}<div style="margin-top:8px"><a class="btn primary" href="${u}" download="${esc(name)}">${L('Ouvrir / télécharger le PDF','Open / download the PDF')}</a></div></div>`
    :`<iframe src="${u}" title="PDF" style="width:100%;height:90vh;border:1px solid var(--line);border-radius:8px"></iframe>`; };
  try{
    const lib=await loadPdfJs();
    const doc=lib.getDocument({data:new Uint8Array(await b.arrayBuffer())});
    const pdf=await Promise.race([doc.promise,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),20000))]);
    if(!pages.isConnected) return;
    pages.innerHTML='';
    const io=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){ io.unobserve(en.target); en.target._render(); } }),{rootMargin:'900px 0px'});
    for(let n=1;n<=pdf.numPages;n++){
      const pg=await pdf.getPage(n); if(!pages.isConnected) return;
      const vp=pg.getViewport({scale:1});
      const div=document.createElement('div'); div.className='pdfpg'; div.style.aspectRatio=vp.width+' / '+vp.height;
      const cv=document.createElement('canvas'); div.appendChild(cv); pages.appendChild(div);
      div._render=async()=>{
        const w=div.clientWidth||pages.clientWidth||800;
        const v=pg.getViewport({scale:(w/vp.width)*Math.min(window.devicePixelRatio||1,2)});
        cv.width=Math.floor(v.width); cv.height=Math.floor(v.height);
        try{ await pg.render({canvasContext:cv.getContext('2d'),viewport:v}).promise; }catch(e){}
      };
      io.observe(div);
    }
  }catch(e){ fallback(); }
}



/*
 ===================== POWERPOINT (ajout dans "Fiches présentation") =====================
 Un navigateur ne sait pas dessiner un PowerPoint tout seul. Ce qu'on fait ici :
   1) le fichier est stocké dans IndexedDB (comme un PDF) ;
   2) un bouton permet de le TELECHARGER / l'ouvrir dans PowerPoint ;
   3) pour les .pptx / .ppsx : un .pptx est en réalité un ZIP de fichiers XML. La bibliothèque JSZip (chargée
      à la demande depuis lib/) l'ouvre ; on lit alors l'ordre des diapositives, le TEXTE de chacune
      (balises <a:t> regroupées par paragraphe <a:p>) et la miniature de la 1re diapo (docProps/thumbnail.jpeg) ;
   4) l'ancien format .ppt (binaire) ne peut pas être lu : seul le téléchargement est proposé.
 Pour un rendu IDENTIQUE à l'écran PowerPoint (images, mise en page, animations figées), le plus simple est
 d'exporter la présentation en PDF (PowerPoint : Fichier > Exporter > Créer un document PDF) et de l'ajouter comme PDF.
*/
/* ---------- POWERPOINT : affichage d'une présentation ajoutée dans une fiche ---------- */
let _jszip=null;
function loadJsZip(){                       // charge JSZip (lecteur de .zip) à la demande, comme pdf.js
  if(window.JSZip) return Promise.resolve(window.JSZip);
  if(_jszip) return _jszip;
  _jszip=loadScriptFrom([LIB_LOCAL+'jszip.min.js'],()=>!!window.JSZip).then(()=>window.JSZip)
    .catch(()=>{ _jszip=null; throw new Error('jszip'); });
  return _jszip;
}
async function showPpt(f){
  let b,box; try{ b=await idbGet(f.id); box=$('pdfBox'); }catch(e){} if(!b||!box) return;
  const u=URL.createObjectURL(b);           // lien temporaire vers le fichier stocké dans IndexedDB
  const kb=f.file.size?' · '+(f.file.size>1048576?(f.file.size/1048576).toFixed(1)+' Mo':Math.round(f.file.size/1024)+' Ko'):'';
  box.innerHTML=`<div class="row noprint" style="margin:12px 0"><a class="btn" href="${u}" download="${esc(f.file.name)}">${L('Télécharger / ouvrir dans PowerPoint','Download / open in PowerPoint')}</a><span class="meta">${esc(f.file.name)}${kb}</span></div><div id="pptInfo" class="meta">${L('Chargement de l’aperçu…','Loading preview…')}</div>`;
  const info=$('pptInfo');
  const none=()=>{ if(info&&info.isConnected) info.textContent=L('Aperçu indisponible (ancien format .ppt, hors ligne ou fichier non standard) : utilisez le bouton de téléchargement.','Preview unavailable (old .ppt format, offline or non-standard file): use the download button.'); };
  if(!/\.(pptx|ppsx)$/i.test(f.file.name)) return none();   // seuls les formats XML modernes (.pptx/.ppsx) sont lisibles ici
  try{
    const Z=await loadJsZip();
    const zip=await Z.loadAsync(b);          // un .pptx est un zip contenant des fichiers XML
    const parse=async p=>{ const z=zip.file(p); return z?new DOMParser().parseFromString(await z.async('string'),'application/xml'):null; };
    // ordre réel des diapositives : ppt/presentation.xml (liste des r:id) + ppt/_rels/presentation.xml.rels (r:id -> fichier)
    let order=[];
    try{
      const pres=await parse('ppt/presentation.xml'), rels=await parse('ppt/_rels/presentation.xml.rels');
      const map={}; [...rels.getElementsByTagName('Relationship')].forEach(r=>{ map[r.getAttribute('Id')]=r.getAttribute('Target'); });
      order=[...pres.getElementsByTagName('p:sldId')].map(s=>map[s.getAttribute('r:id')]).filter(Boolean)
        .map(t=>'ppt/'+t.replace(/^\/?(ppt\/)?/,''));
    }catch(e){ order=[]; }
    if(!order.length) order=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/)[0])-parseInt(b.match(/\d+/)[0]));
    const slides=[];
    for(const p of order){
      const d=await parse(p); if(!d) continue;
      // chaque paragraphe <a:p> regroupe des morceaux de texte <a:t>
      const paras=[...d.getElementsByTagName('a:p')].map(pp=>[...pp.getElementsByTagName('a:t')].map(t=>t.textContent).join('')).filter(s=>s.trim());
      slides.push(paras);
    }
    let thumb=''; const th=zip.file('docProps/thumbnail.jpeg');   // miniature de la 1re diapo (présente dans la plupart des .pptx)
    if(th) thumb=URL.createObjectURL(await th.async('blob'));
    if(!info||!info.isConnected) return;
    if(!slides.length){ return none(); }
    info.outerHTML=`<div id="pptInfo">${thumb?`<img class="pptthumb" src="${thumb}" alt="">`:''}
      <div class="meta" style="margin:6px 0">${slides.length} ${L('diapositive(s) – texte de la présentation :','slide(s) – text of the presentation:')}</div>
      ${slides.map((s,i)=>`<div class="pptslide"><b>${L('Diapo','Slide')} ${i+1}</b>${s.length?s.map((x,j)=>j===0?`<div style="font-weight:600">${esc(x)}</div>`:`<div>${esc(x)}</div>`).join(''):`<span class="meta">${L('(pas de texte – images / schémas)','(no text – images / diagrams)')}</span>`}</div>`).join('')}</div>`;
  }catch(e){ none(); }
}

/*
 renderLocked : page "Tutoriel verrouillé" quand la classe de l'utilisateur est insuffisante.
*/
function renderLocked(raw,t){
  $('filters').classList.add('hidden');
  const ob=tutos.find(x=>x.mandatory);
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0"><button onclick="renderList()">${esc(T('back'))}</button></div>
   <div class="panel"><h2 style="margin-top:0">${esc(t.title)}</h2>
    <div class="box danger"><b>${esc(T('locked_title'))}</b><br>${esc(T('locked_txt',needCls(raw)))}<br>${esc(T('locked_ref'))}</div>
    ${(settings.cls<1&&ob)?`<button class="primary" onclick="openTuto('${ob.id}')">${esc(T('oblig_go'))}</button>`:''}</div>`;
}

/*
 ===================== FICHES =====================
 3 rubriques qui partagent le MEME code, distinguées par le champ "type" :
   'constructeur' (fiches constructeur), 'consommables' (pièces consommables), 'presentation' (fiches présentation).
 Une fiche = { id, type, title, cover (image), machine, text, url (lien facultatif), file (PDF/PowerPoint) }.
 Elles sont enregistrées dans le localStorage sous la clé FKEY ; le fichier lui-même dans IndexedDB.
*/
/* ---------- FICHES (constructeur / pièces consommables / présentation) ---------- */
/*
 FSEED = fiche d'exemple fournie au départ (rubrique "présentation").
 fiches = la liste en mémoire ; saveFiches() l'enregistre.
*/
const FSEED=[{id:'f1',type:'presentation',title:'Principe du trieur optique verre',machine:'Tous trieurs',url:'',
 text:'Le verre broyé (calcin) est étalé en nappe fine sur un convoyeur ou une goulotte.\nDes caméras et un éclairage analysent chaque particule.\nLes indésirables détectés sont éjectés par des jets d\'air comprimé (buses).\nÀ compléter avec les spécificités de vos machines (modèle, ligne, réglages).'}];
let fiches=(()=>{try{const r=JSON.parse(localStorage.getItem(FKEY)); if(Array.isArray(r)) return r;}catch(e){} return JSON.parse(JSON.stringify(FSEED));})();
function saveFiches(){ try{localStorage.setItem(FKEY,JSON.stringify(fiches));}catch(e){toast(T('storage_full'));} }
/*
 renderFiches(type) : liste des fiches d'une rubrique, en cartes illustrées (class="cover c-<type>").
 Image de la carte : la photo ajoutée (f.cover) sinon le pictogramme de la rubrique (icoSVG(type)).
 L'étiquette PDF / PowerPoint apparaît à côté de la machine quand un fichier est attaché.
*/
function renderFiches(type){
  state.section=type; state.view='fiches'; $('filters').classList.add('hidden'); buildNav();
  const l=fiches.filter(f=>f.type===type);
  $('app').innerHTML=`<div class="row" style="margin:12px 0;justify-content:space-between"><h2 style="margin:0">${esc(T(type==='constructeur'?'nav_cons':type==='consommables'?'nav_cons2':'nav_pres'))}</h2>${canEditFiche(type)?`<button class="primary" onclick="editFiche('','${type}')">${esc(T('add_fiche'))}</button>`:''}</div>`+
   ((l.length||type==='presentation')?`<div class="grid">${type==='presentation'?technoCard()+m3Card()+m3dCards():''}${l.map(f=>`<div class="card tcard" onclick="openFiche('${f.id}')"><div class="cover c-${type}${f.cover?frameAttrs(f.coverFit,f.coverPos,f.coverZoom).cls:' fill'}" style="${frameAttrs(f.coverFit,f.coverPos,f.coverZoom).style}">${f.cover||illFiche(f)?`<img src="${f.cover?imgUrl(f.cover):illFiche(f)}" alt="" loading="lazy">`:icoSVG(type)}</div><h3>${esc(f.title)}</h3><div class="meta"><span>${esc(machineL(f.machine||'Non précisée'))}</span>${fFiles(f).length?`<span>${f.type==='constructeur'?fFiles(f).length+' PDF':(fileKind(f.file)==='ppt'?'PowerPoint':'PDF')}</span>`:''}</div></div>`).join('')}</div>`:`<div class="empty">${esc(T('no_fiche'))}</div>`)+``;
  window.scrollTo(0,0);
}
/*
 openFiche(id) : page d'une fiche = couverture, titre, texte, lien (si une adresse valide est saisie),
 puis le fichier attaché : PDF -> showPdf(f) ; PowerPoint -> showPpt(f). Les deux écrivent dans <div id="pdfBox">.
 La regex "ok" accepte les liens http(s) et les fichiers locaux de type pdf, images, Word, Excel, PowerPoint, html.
*/
function openFiche(id){
  const f=fiches.find(x=>x.id===id); if(!f) return;
  state.section=f.type; state.view='fiche'; state.fid=id; $('filters').classList.add('hidden'); buildNav();
  const ok=/^(https?:\/\/|\.?\/?[\w\-\/.]+\.(pdf|png|jpe?g|docx?|xlsx?|pptx?|ppsx?|html?))/i.test(f.url||'');
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between"><button onclick="renderFiches('${f.type}')">${esc(T('back'))}</button><div class="row"><button onclick="window.print()">${esc(T('print'))}</button>${canEditFiche(f.type)?`<button onclick="editFiche('${id}')">${esc(T('edit'))}</button>`:''}</div></div>
   <div class="panel">${bigCover(f)}<h2 style="margin-top:0">${esc(f.title)}</h2><div class="meta"><span>${esc(machineL(f.machine||'Non précisée'))}</span></div>
   <p>${esc(f.text).replace(/\n/g,'<br>')}</p><div id=\"pdfBox\"></div>${ok?`<a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(T('open_doc'))}</a>`:''}</div>`;
  if(f.type==='constructeur') fPdfList(f); else if(f.file) (fileKind(f.file)==='ppt'?showPpt(f):showPdf(f));
  window.scrollTo(0,0);
}
/*
 editFiche(id,type) : ouvre l'éditeur (id vide = nouvelle fiche). state.fd = la fiche en cours,
 state.fdFile = nouveau fichier choisi (pas encore enregistré), state.fdRm = demande de suppression du fichier.
 fCoverEdHTML / addFCover / rmFCover : choix de l'image d'illustration de la fiche (même principe que readImg).
*/
function editFiche(id,type){
  { const ft=id?(fiches.find(f=>f.id===id)||{}).type:type; if(!canEditFiche(ft)){ toast(T('need_cls3')); return; } }
  state.fnew=!id; state.fdFile=null; state.fdRm=false; state.fdAdd={}; state.fdDel=[]; state.fd=id?JSON.parse(JSON.stringify(fiches.find(f=>f.id===id))):{id:uid(),type,title:'',cover:'',machine:'',text:'',url:''};
  if(state.fd.type==='constructeur'){ state.fd.files=fFiles(state.fd).map(x=>({...x})); state.fd.file=null; }
  renderFicheEditor();
}
function fCoverEdHTML(){
  const d=state.fd;
  return `<label>${L('Image d’illustration (affichée sur la carte, facultatif)','Cover image (shown on the card, optional)')}</label>
   <div class="row"><input type="file" accept="image/*" style="max-width:320px" onchange="addFCover(this)">${d.cover?`<button class="small" onclick="fCoverFrame()">${L('Cadrer / zoomer','Frame / zoom')}</button><button class="small danger" onclick="rmFCover()">${L('Retirer l’image','Remove image')}</button>`:''}</div>
   ${d.cover?`<div class="card tcard" style="max-width:300px;margin-top:8px;cursor:var(--cur1,default)"><div class="cover${frameAttrs(d.coverFit,d.coverPos,d.coverZoom).cls}" style="${frameAttrs(d.coverFit,d.coverPos,d.coverZoom).style}"><img src="${imgUrl(d.cover)}" alt=""></div><span class="meta">${L('Aperçu de la carte','Card preview')}</span></div>`:''}`;
}
function addFCover(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  readImg(f,720,0.75,u=>{ state.fd.cover=u; $('fcoverEd').innerHTML=fCoverEdHTML(); });
}
function rmFCover(){ state.fd.cover=''; $('fcoverEd').innerHTML=fCoverEdHTML(); }
function renderFicheEditor(){
  const d=state.fd; state.section=d.type; state.view='fedit'; $('filters').classList.add('hidden'); buildNav();
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between"><button onclick="${state.fnew?`renderFiches('${d.type}')`:`openFiche('${d.id}')`}">${esc(T('cancel'))}</button>
   <div class="row">${state.fnew?'':`<button class="danger" onclick="delFiche()">${esc(T('delete'))}</button>`}<button class="primary" onclick="saveFiche()">${esc(T('save'))}</button></div></div>
   <div class="panel"><label>${esc(T('f_title'))}</label><input value="${esc(d.title)}" oninput="state.fd.title=this.value">
   <div id="fcoverEd">${fCoverEdHTML()}</div>
   <label>${esc(T('f_machine'))}</label><input value="${esc(d.machine)}" oninput="state.fd.machine=this.value" placeholder="${esc(T('ph_machine'))}">
   <label>${esc(T('f_text'))}</label><textarea style="min-height:160px" oninput="state.fd.text=this.value">${esc(d.text)}</textarea>
   <label>${esc(T('f_url'))}</label><input value="${esc(d.url)}" oninput="state.fd.url=this.value" placeholder="${esc(T('ph_url'))}">
   ${d.type==='constructeur'?fMultiEdHTML():`<label>${d.type==='presentation'?'PDF / PowerPoint':'PDF'}</label><div class="row"><input type="file" accept="${d.type==='presentation'?'.pdf,application/pdf,.ppt,.pptx,.pps,.ppsx,.odp,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint':'application/pdf'}" style="max-width:320px" onchange="pickPdf(this)"><span class="meta">${esc(d.file?d.file.name:'')}</span>${d.file?`<button class="small danger" onclick="rmPdf()">${d.file&&fileKind(d.file)==='ppt'?L('Retirer le PowerPoint','Remove PowerPoint'):L('Retirer le PDF','Remove PDF')}</button>`:''}</div>${d.type==='presentation'?`<p class="meta" style="margin:6px 0 0">${L('Un seul fichier par fiche (PDF ou PowerPoint, 30 Mo max). Un PowerPoint peut être téléchargé et son texte est affiché ; pour un affichage identique à l’écran, exportez-le en PDF depuis PowerPoint.','One file per sheet (PDF or PowerPoint, 30 MB max). A PowerPoint can be downloaded and its text is shown; for a pixel-perfect display, export it to PDF from PowerPoint.')}</p>`:''}`}</div>`;
}
/*
 saveFiche() : enregistre la fiche (localStorage) ET son fichier (IndexedDB), puis réaffiche la fiche.
 delFiche() : supprime la fiche et son fichier.
*/
async function saveFiche(){
  const d=state.fd; if(!canEditFiche(d.type)){ toast(T('need_cls3')); return; } if(!d.title.trim()){ toast(L('Donne un titre à la fiche','Please give the sheet a title')); return; }
  const i=fiches.findIndex(f=>f.id===d.id); if(i>=0) fiches[i]=d; else fiches.unshift(d);
  try{
    if(d.type==='constructeur'){ for(const k of Object.keys(state.fdAdd||{})) await idbPut(k,state.fdAdd[k]); for(const k of (state.fdDel||[])) await idbDel(k); state.fdAdd={}; state.fdDel=[]; }
    else if(state.fdFile) await idbPut(d.id,state.fdFile); else if(state.fdRm) await idbDel(d.id);
  }catch(e){ toast(L('Stockage du PDF impossible','Cannot store the PDF')); return; }
  saveFiches(); toast(fToast(d.type,i<0?'add':'edit')); openFiche(d.id);
}
function delFiche(){ if(!canEditFiche(state.fd.type)){ toast(T('need_cls3')); return; } if(!confirm(L('Supprimer définitivement cette fiche ?','Delete this sheet permanently?'))) return; const t=state.fd.type; idbDel(state.fd.id).catch(()=>{}); { const o=fiches.find(f=>f.id===state.fd.id); [...(o?fFiles(o):[]).map(x=>x.key),...(state.fdDel||[])].forEach(k=>idbDel(k).catch(()=>{})); } fiches=fiches.filter(f=>f.id!==state.fd.id); saveFiches(); toast(fToast(t,'del')); renderFiches(t); }


/*
 ===================== JEU 1 : TRIEUR SIBELCO (dessiné dans un <canvas>) =====================
 Des pièces tombent ; il faut les envoyer dans le bon bac avant la ligne des buses.
 GW x GH = taille du terrain (en pixels logiques) ; GLINE = hauteur de la ligne des buses.
*/
/* ---------- JEU : TRIEUR SIBELCO (tri du verre / refus) ---------- */
const GW=360, GH=380, GLINE=GH-50;
/*
 GBINS = les 4 boutons / bacs (nom FR/EN + couleur). GITEMS = les pièces possibles :
   bin = numéro du bon bac (0 vert, 1 blanc, 2 brun, 3 refus) ; shape = forme dessinée par gItem() ; col = couleur ;
   tfr / ten = phrase pédagogique affichée quand on se trompe sur un indésirable.
 POUR AJOUTER UNE PIECE : ajouter une ligne ici ET une forme correspondante dans gItem() (si c'est une nouvelle forme).
*/
const GBINS=[
 {fr:'Vert',en:'Green',col:'#2e9e4f'},
 {fr:'Blanc',en:'Clear',col:'#2f8fb5'},
 {fr:'Brun',en:'Brown',col:'#8a5a2b'},
 {fr:'Refus',en:'Reject',col:'#c0392b'}
];
// MODIFIABLE : pièces qui tombent dans le jeu Trieur (bin = bac de destination)
const GITEMS=[
 {bin:0,shape:'bottle',col:'#2e9e4f',fr:'Verre vert',en:'Green glass'},
 {bin:1,shape:'bottle',col:'#bfe6f2',fr:'Verre blanc',en:'Clear glass'},
 {bin:2,shape:'bottle',col:'#8a5a2b',fr:'Verre brun',en:'Brown glass'},
 {bin:3,shape:'stone',fr:'Pierre',en:'Stone',
  tfr:'Les pierres ne fondent pas dans le four : elles laissent des défauts dans le verre neuf.',
  ten:'Stones do not melt in the furnace: they leave defects in new glass.'},
 {bin:3,shape:'shard',fr:'Céramique',en:'Ceramic',
  tfr:'La céramique fond à plus haute température que le verre : elle laisse des inclusions dans les bouteilles.',
  ten:'Ceramic melts at a higher temperature than glass: it leaves inclusions in new bottles.'},
 {bin:3,shape:'cap',fr:'Bouchon métal',en:'Metal cap',
  tfr:'Le métal est un indésirable : il peut abîmer le four et perturber la fusion.',
  ten:'Metal is a contaminant: it can damage the furnace and disturb melting.'},
 {bin:3,shape:'pyrex',fr:'Pyrex / vitrocéramique',en:'Pyrex / glass-ceramic',
  tfr:'Le Pyrex et la vitrocéramique ressemblent à du verre blanc mais fondent à bien plus haute température : ce sont des infusibles.',
  ten:'Pyrex and glass-ceramic look like clear glass but melt at a much higher temperature: they are infusibles.'},
 {bin:3,shape:'bag',fr:'Plastique',en:'Plastic',
  tfr:'Le plastique n\'a rien à faire dans le calcin : il perturbe la fusion.',
  ten:'Plastic does not belong in cullet: it disturbs melting.'}
];
/*
 G = l'état de la partie en cours (pièces, score, vies, combo...). Scores : record personnel (gBest) et
 classement de l'appareil (gScores / gRecord / gBoard), par compte utilisateur.
*/
let G=null;
const gBestKey=()=>'sibelco_game_best_'+(settings.id||'x');
function gBest(){ try{ return +localStorage.getItem(gBestKey())||0; }catch(e){ return 0; } }
function gSetBest(v){ try{ localStorage.setItem(gBestKey(),String(v)); }catch(e){} }
const GSKEY='sibelco_game_scores_v1';
function gScores(){ try{ const r=JSON.parse(localStorage.getItem(GSKEY)); if(r&&typeof r==='object') return r; }catch(e){} return {}; }
function gRecord(g){
  const all=gScores(), id=settings.id||'x', r=all[id]||{best:0,sorted:0,games:0,date:0};
  r.games++; r.last=g.score;
  if(g.score>=r.best){ r.best=g.score; r.sorted=g.sorted; r.date=Date.now(); }
  r.best=Math.max(r.best,gBest());
  all[id]=r; try{ localStorage.setItem(GSKEY,JSON.stringify(all)); }catch(e){}
}
function gBoard(){
  const box=$('glb'); if(!box) return;
  const all=gScores();
  const rows=users.map(u=>{ const r=all[u.id]||{}; let b=r.best||0; try{ b=Math.max(b,+localStorage.getItem('sibelco_game_best_'+u.id)||0); }catch(e){}
    return {id:u.id,name:u.name||u.id,best:b,sorted:r.sorted||0,games:r.games||0,date:r.date||0}; })
    .filter(r=>r.best>0).sort((a,b)=>b.best-a.best||b.sorted-a.sorted||a.date-b.date);
  const medal=i=>(i+1);
  box.innerHTML=`<div class="panel"><h2 style="margin-top:0">${L('Classement général','Overall ranking')}</h2>`+
   (rows.length?`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.9rem">
    <thead><tr style="text-align:left;color:var(--muted,inherit);font-size:.75rem"><th style="padding:6px 4px">#</th><th style="padding:6px 4px">${L('Opérateur','Operator')}</th><th style="padding:6px 4px;text-align:right">${L('Meilleur score','Best score')}</th><th style="padding:6px 4px;text-align:right">${L('Pièces','Items')}</th><th style="padding:6px 4px;text-align:right">${L('Parties','Games')}</th></tr></thead><tbody>`+
    rows.map((r,i)=>`<tr style="border-top:1px solid var(--line);${r.id===settings.id?'font-weight:700;background:rgba(45,143,224,.15)':''}"><td style="padding:8px 4px;white-space:nowrap">${medal(i)}</td><td style="padding:8px 4px">${esc(r.name)}${r.id===settings.id?' ('+L('vous','you')+')':''}</td><td style="padding:8px 4px;text-align:right">${r.best}</td><td style="padding:8px 4px;text-align:right">${r.sorted||'–'}</td><td style="padding:8px 4px;text-align:right">${r.games||'–'}</td></tr>`).join('')+
    `</tbody></table></div>`:`<div class="empty">${L('Aucun score pour le moment. Soyez le premier !','No score yet. Be the first!')}</div>`)+
   `<p class="meta" style="margin:8px 0 0;font-size:.75rem">${L('Classement des comptes de cet appareil, selon le meilleur score.','Ranking of the accounts on this device, by best score.')}</p></div>`;
}

/*
 renderSortGame() : page du jeu (canvas + 4 gros boutons + classement). Clavier : touches 1 à 4.
*/
function renderSortGame(){
  state.section='jeux'; state.view='jeux'; $('filters').classList.add('hidden'); buildNav();
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0"><button onclick="renderGame()">${L('← Jeux','← Games')}</button></div><div class="panel"><h2 style="margin-top:0">${esc(T('nav_jeux'))} · ${L('Trieur Sibelco','Sibelco Sorter')}</h2>
   <p class="meta" style="margin:0 0 8px;font-size:.8rem">${L('Envoyez la pièce la plus basse (cerclée) dans le bon bac : verre vert, blanc, brun – ou Refus pour tout indésirable (pierre, céramique, Pyrex, métal, plastique). Clavier : touches 1 à 4.','Send the lowest (circled) piece to the right bin: green, clear, brown glass – or Reject for any contaminant (stone, ceramic, Pyrex, metal, plastic). Keyboard: keys 1 to 4.')}</p>
   <div style="width:max(240px,min(100%,420px,calc((100vh - 290px)*0.947),calc((100dvh - 290px)*0.947)));margin:0 auto">
    <div class="row" style="justify-content:space-between;margin-bottom:6px"><span id="gsc"></span><span id="gli"></span><span id="gbest" class="meta"></span></div>
    <canvas id="gcv" style="display:block;width:100%;height:auto;border-radius:12px;border:1px solid var(--line);touch-action:manipulation"></canvas>
    <div id="gmsg" style="min-height:2.6em;margin:6px 0;font-size:.8rem;line-height:1.25"></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${GBINS.map((b,i)=>`<button onclick="gSort(${i})" style="background:${b.col};color:#fff;border-color:${b.col};font-weight:700;padding:10px 2px;font-size:.85rem;touch-action:manipulation">${esc(L(b.fr,b.en))}<br><small style="opacity:.85">${i+1}</small></button>`).join('')}</div>
    <div style="text-align:center;margin-top:8px"><button id="gplay" class="primary" onclick="gameStart()" style="padding:8px 28px">${L('Jouer','Play')}</button></div>
   </div></div><div id="glb"></div>`;
  gameInit(); gBoard(); window.scrollTo(0,0);
}
function gMsg(t,col){ const m=$('gmsg'); if(m){ m.textContent=t||''; m.style.color=col||'var(--text)'; } }
function gHud(g){
  const sc=$('gsc'), li=$('gli'), be=$('gbest'); if(!sc) return;
  sc.innerHTML=`<b>Score</b> ${g.score} · ${L('Niv.','Lv.')} ${gLevel(g)}`+(g.combo>1?` · x${g.combo}`:'');
  li.innerHTML=`<span style="color:#e04b4b;letter-spacing:2px">${'●'.repeat(Math.max(0,g.lives))}${'○'.repeat(Math.max(0,3-g.lives))}</span>`;
  be.textContent=L('Record','Best')+' '+gBest();
}
/*
 MOTEUR DU JEU :
   gameInit()  prépare le canvas (netteté sur écrans haute densité : dpr)   gameStart()  lance la partie
   gLevel / gSpeed  niveau et vitesse qui augmentent avec le nombre de pièces triées
   gSpawn()  fait apparaître une pièce   gUpdate(g,dt)  fait avancer les pièces (dt = temps écoulé)
   gSort(bin)  vérifie le choix du joueur   gFail  perd une vie   gOver  fin de partie + enregistrement du score
*/
/* EXPLICATION SUPPLÉMENTAIRE : BOUCLE D'UN JEU CANVAS (Trieur Sibelco)
 gameInit() prépare le canvas (résolution adaptée aux écrans Retina via dpr) et l'objet g = tout l'état du jeu (score, vies, pièces...).
 loop() tourne à chaque image : gUpdate(g,dt) fait avancer le jeu, gRender(g) le dessine. Elle s'arrête seule quand on quitte la page
 (G!==g ou canvas détaché). Touches 1-4 = bacs de tri ; gSort() vérifie si la pièce a été mise dans le bon bac.
*/
function gameInit(){
  if(G&&G.raf) cancelAnimationFrame(G.raf);
  const cv=$('gcv'), dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=GW*dpr; cv.height=GH*dpr;
  const ctx=cv.getContext('2d'); ctx.scale(dpr,dpr);
  const g=G={cv,ctx,state:'ready',items:[],fx:[],score:0,lives:3,combo:0,sorted:0,spawn:0,off:0,last:0,raf:0,newBest:false};
  gHud(g); gMsg('');
  if(!window._gkey){ window._gkey=true; document.addEventListener('keydown',e=>{ if(!G||!G.cv.isConnected) return; const i='1234'.indexOf(e.key); if(i>=0&&e.key.length===1) gSort(i); }); }
  const loop=ts=>{
    if(G!==g||!cv.isConnected) return;
    const dt=Math.min(.05,(ts-(g.last||ts))/1000); g.last=ts;
    gUpdate(g,dt); gRender(g);
    g.raf=requestAnimationFrame(loop);
  };
  g.raf=requestAnimationFrame(loop);
}
function gameStart(){
  const g=G; if(!g) return;
  Object.assign(g,{state:'play',items:[],fx:[],score:0,lives:3,combo:0,sorted:0,spawn:.2,newBest:false});
  $('gplay').classList.add('hidden'); gMsg(''); gHud(g);
}
function gLevel(g){ return 1+Math.floor(g.sorted/8); }
/* EXPLICATION SUPPLÉMENTAIRE : DIFFICULTE PROGRESSIVE
 Plus on trie de pièces (g.sorted), plus la vitesse de chute augmente (plafonnée), plus les pièces apparaissent vite (gUpdate),
 et à partir de 6 pièces certaines dérivent latéralement (vx). gLevel() = niveau affiché (+1 toutes les 8 pièces).
*/
function gSpeed(g){ return 90+Math.min(150,g.sorted*3.5); }
function gSpawn(g){
  const glass=Math.random()<Math.max(.35,.5-g.sorted*.004), pool=GITEMS.filter(i=>glass?i.bin<3:i.bin===3);
  const t=pool[Math.floor(Math.random()*pool.length)];
  g.items.push(Object.assign({},t,{x:40+Math.random()*(GW-80),y:-30,rot:(Math.random()-.5)*.8,vr:(Math.random()-.5)*.8,vx:g.sorted>=6?(Math.random()-.5)*70:0}));
}
function gUpdate(g,dt){
  g.off=(g.off+(g.state==='play'?gSpeed(g):30)*dt)%40;
  g.fx=g.fx.filter(f=>(f.life-=dt)>0);
  if(g.state!=='play') return;
  g.spawn-=dt;
  if(g.spawn<=0){ gSpawn(g); if(g.sorted>=15&&Math.random()<.3) setTimeout(()=>{ if(G===g&&g.state==='play') gSpawn(g); },180); g.spawn=Math.max(.4,1.05-g.sorted*.022); }
  const sp=gSpeed(g);
  g.items.forEach(it=>{ it.y+=sp*dt; it.rot+=it.vr*dt; if(it.vx){ it.x+=it.vx*dt; if(it.x<24||it.x>GW-24) it.vx=-it.vx; } });
  for(let i=g.items.length-1;i>=0&&g.state==='play';i--){
    const it=g.items[i];
    if(it.y>GLINE){ g.items.splice(i,1); gFail(g,it,L('Trop tard ! ','Too late! ')+L(it.fr,it.en)+'.'); }
  }
}
function gFail(g,it,msg){
  g.lives--; g.combo=0;
  g.fx.push({x:it.x,y:Math.min(it.y,GLINE-10),life:.6,max:.6,txt:'×',col:'#e04b4b'});
  gMsg(msg,'var(--danger-line)'); gHud(g);
  if(g.lives<=0) gOver(g);
}
function gSort(bin){
  const g=G; if(!g||g.state!=='play'||!g.items.length) return;
  let k=0; g.items.forEach((it,j)=>{ if(it.y>g.items[k].y) k=j; });
  const it=g.items.splice(k,1)[0];
  if(it.bin===bin){
    g.combo++; g.sorted++;
    const pts=10*(1+Math.floor((g.combo-1)/5)); g.score+=pts+Math.floor(g.sorted/8);
    g.fx.push({x:it.x,y:it.y,life:.3,max:.3,jet:true,col:GBINS[bin].col});
    g.fx.push({x:it.x,y:it.y,life:.6,max:.6,txt:'+'+pts,col:'#4cc57f'});
    gMsg(it.bin===3?L(it.fr+' : bien rejeté !',it.en+': rightly rejected!'):'','var(--ok)'); gHud(g);
  } else {
    const nm=L(it.fr,it.en), bn=L(GBINS[bin].fr,GBINS[bin].en);
    let m;
    if(it.bin===3) m=nm+' → '+L('Refus','Reject')+'. '+L(it.tfr,it.ten);
    else if(bin===3) m=L('Du bon verre rejeté : on perd de la matière recyclable.','Good glass rejected: recyclable material is lost.');
    else m=nm+' ≠ '+bn+'. '+L('Mélanger les couleurs change la teinte du verre recyclé.','Mixing colours changes the colour of recycled glass.');
    gFail(g,it,m);
  }
}
function gOver(g){
  g.state='over'; g.items=[];
  const b=gBest(); if(g.score>b){ gSetBest(g.score); g.newBest=true; }
  gRecord(g); gBoard();
  gMsg(L('Partie terminée','Game over')+' – '+g.score+' pts · '+g.sorted+' '+L('pièces triées','items sorted')+(g.newBest?' · '+L('Nouveau record !','New best!'):'')+'\n'+L('Le saviez-vous ? Le verre se recycle à l\'infini sans perdre en qualité.','Did you know? Glass can be recycled endlessly without losing quality.'));
  $('gmsg').style.whiteSpace='pre-line';
  $('gplay').textContent=L('Rejouer','Play again'); $('gplay').classList.remove('hidden'); gHud(g);
}
/*
 ===================== ILLUSTRATIONS : LES PIECES DU JEU =====================
 Les pièces ne sont pas des images : elles sont DESSINEES à chaque image avec l'API canvas.
   gPoly(ctx,[x1,y1,x2,y2,...]) trace un polygone à partir d'une liste de points.
   gItem(ctx,it) : dessine la pièce "it" selon sa forme (it.shape). On se place au centre de la pièce
   (translate) et on la fait tourner (rotate), donc toutes les coordonnées sont relatives au CENTRE (0,0).
   fillStyle = couleur de remplissage, strokeStyle = couleur du contour, globalAlpha = transparence,
   moveTo/lineTo = lignes, quadraticCurveTo = courbes, arc = cercle.
 POUR CHANGER L'ASPECT D'UNE PIECE : modifier les couleurs (#7d7f83 ...) ou les points dans la branche de sa forme.
 POUR AJOUTER UNE PIECE : ajouter un "else if(it.shape==='monobjet'){ ... }" puis une ligne dans GITEMS.
*/
function gPoly(ctx,pts){ ctx.beginPath(); ctx.moveTo(pts[0],pts[1]); for(let i=2;i<pts.length;i+=2) ctx.lineTo(pts[i],pts[i+1]); ctx.closePath(); }
function gItem(ctx,it){
  ctx.save(); ctx.translate(it.x,it.y); ctx.rotate(it.rot); ctx.lineWidth=1.5; ctx.lineJoin='round';
  if(it.shape==='bottle'){
    ctx.globalAlpha=.92; ctx.fillStyle=it.col; ctx.strokeStyle='rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.moveTo(-5,-22); ctx.lineTo(5,-22); ctx.lineTo(5,-10); ctx.quadraticCurveTo(13,-6,13,4); ctx.lineTo(13,20); ctx.quadraticCurveTo(13,24,9,24); ctx.lineTo(-9,24); ctx.quadraticCurveTo(-13,24,-13,20); ctx.lineTo(-13,4); ctx.quadraticCurveTo(-13,-6,-5,-10); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.globalAlpha=.55; ctx.fillStyle='#fff'; ctx.fillRect(-9,0,3,18);
  } else if(it.shape==='stone'){
    ctx.fillStyle='#7d7f83'; ctx.strokeStyle='#4a4c50'; gPoly(ctx,[-16,-4,-8,-14,6,-15,16,-5,14,9,2,15,-11,12]); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#5c5e62'; ctx.fillRect(-6,-4,3,3); ctx.fillRect(4,3,3,3); ctx.fillRect(-2,8,2,2);
  } else if(it.shape==='shard'){
    ctx.fillStyle='#f1e8d6'; ctx.strokeStyle='#b9a98c'; gPoly(ctx,[-16,10,-4,-16,14,-6,10,14]); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#3b6fb0'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(-9,4); ctx.lineTo(8,-2); ctx.stroke();
  } else if(it.shape==='cap'){
    ctx.fillStyle='#aab2ba'; ctx.strokeStyle='#6b747c'; ctx.beginPath(); ctx.arc(0,0,14,0,6.2832); ctx.fill(); ctx.stroke();
    ctx.beginPath(); for(let a=0;a<12;a++){ const r=a*Math.PI/6; ctx.moveTo(Math.cos(r)*11,Math.sin(r)*11); ctx.lineTo(Math.cos(r)*14,Math.sin(r)*14); } ctx.stroke();
    ctx.beginPath(); ctx.arc(0,0,7,0,6.2832); ctx.stroke();
  } else if(it.shape==='pyrex'){
    ctx.globalAlpha=.9; ctx.fillStyle='#d9f0f7'; ctx.strokeStyle='rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.moveTo(-16,-6); ctx.lineTo(16,-6); ctx.lineTo(12,14); ctx.lineTo(-12,14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16,-6); ctx.lineTo(-20,-9); ctx.moveTo(16,-6); ctx.lineTo(20,-9); ctx.stroke();
    ctx.globalAlpha=.5; ctx.fillStyle='#fff'; ctx.fillRect(-9,-2,3,12);
  } else if(it.shape==='bag'){
    ctx.globalAlpha=.85; ctx.fillStyle='#e0638a'; ctx.strokeStyle='#a8385c';
    ctx.beginPath(); ctx.moveTo(-14,-10); ctx.quadraticCurveTo(0,-16,14,-10); ctx.quadraticCurveTo(18,0,12,12); ctx.quadraticCurveTo(0,18,-12,12); ctx.quadraticCurveTo(-18,0,-14,-10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha=.6; ctx.beginPath(); ctx.moveTo(-8,-6); ctx.lineTo(-2,8); ctx.moveTo(6,-8); ctx.lineTo(2,6); ctx.stroke();
  }
  ctx.restore();
}
/*
 gRender(g) : dessine une image complète : fond bleu, bacs, ligne des buses, pièces, effets, messages.
*/
function gRender(g){
  const c=g.ctx;
  c.clearRect(0,0,GW,GH);
  c.fillStyle='#0f2a44'; c.fillRect(0,0,GW,GH);
  c.strokeStyle='rgba(255,255,255,.07)'; c.lineWidth=2;
  for(let y=-40+g.off;y<GH;y+=40){ c.beginPath(); c.moveTo(0,y); c.lineTo(GW,y); c.stroke(); }
  c.fillStyle='#0a1d30'; c.fillRect(0,GLINE,GW,GH-GLINE);
  c.strokeStyle='#2d8fe0'; c.setLineDash([8,6]); c.lineWidth=2; c.beginPath(); c.moveTo(0,GLINE); c.lineTo(GW,GLINE); c.stroke(); c.setLineDash([]);
  c.fillStyle='#5aaeea'; for(let x=20;x<GW;x+=40){ c.beginPath(); c.arc(x,GLINE+12,4,0,6.2832); c.fill(); }
  c.fillStyle='rgba(255,255,255,.55)'; c.font='600 12px system-ui,sans-serif'; c.textAlign='center';
  c.fillText(L('ZONE D\'ÉJECTION','EJECTION ZONE'),GW/2,GLINE+38);
  g.items.forEach(it=>gItem(c,it));
  if(g.state==='play'&&g.items.length){
    let k=0; g.items.forEach((it,j)=>{ if(it.y>g.items[k].y) k=j; });
    const t=g.items[k]; c.strokeStyle='#fff'; c.lineWidth=2; c.setLineDash([5,4]); c.beginPath(); c.arc(t.x,t.y,30,0,6.2832); c.stroke(); c.setLineDash([]);
  }
  g.fx.forEach(f=>{
    const p=1-f.life/f.max;
    if(f.jet){ c.globalAlpha=1-p; c.strokeStyle=f.col; c.lineWidth=4; c.beginPath(); c.arc(f.x,f.y,12+p*34,0,6.2832); c.stroke(); c.globalAlpha=1; }
    else { c.globalAlpha=1-p; c.fillStyle=f.col; c.font='700 20px system-ui,sans-serif'; c.textAlign='center'; c.fillText(f.txt,f.x,f.y-p*30); c.globalAlpha=1; }
  });
  if(g.state!=='play'){
    c.fillStyle='rgba(10,29,48,.72)'; c.fillRect(0,0,GW,GH);
    c.fillStyle='#fff'; c.textAlign='center'; c.font='700 26px system-ui,sans-serif';
    c.fillText(g.state==='over'?L('Partie terminée','Game over'):L('Trieur Sibelco','Sibelco Sorter'),GW/2,GH/2-10);
    c.font='500 15px system-ui,sans-serif'; c.fillStyle='#c5d6ea';
    c.fillText(g.state==='over'?(g.score+' pts'):L('Appuyez sur « Jouer »','Press “Play”'),GW/2,GH/2+20);
  }
}

/*
 (Les 4 jeux suivants réutilisent le même système de comptes pour les scores.)
*/
/* ======================================================================
   JEUX : MENU + QUIZ / VRAI-FAUX / MÉMOIRE / REMETTRE DANS L’ORDRE
   (le jeu « Trieur Sibelco » est plus haut ; ceux-ci réutilisent les mêmes
   comptes pour enregistrer les scores et afficher un classement)
   ====================================================================== */
/*
 SCORES DES 4 JEUX : stockés dans le localStorage sous G2KEY, par jeu puis par utilisateur.
   g2Record(jeu,score) enregistre une partie et indique si c'est un nouveau record ;
   g2Board(jeu,idDeLaZone) affiche le classement.   shuffle(tableau) mélange un tableau.
*/
const G2KEY='sibelco_games2_v1';   // scores : { jeu : { idUtilisateur : {best,games,date,last} } }
const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const G2NAME={quiz:['Quiz maintenance','Maintenance quiz'],vf:['Vrai ou faux','True or false'],link:['Relier','Link'],order:['Dans l’ordre','Put in order']};

/* Lecture / écriture des scores (localStorage) */
function g2All(){ try{ const r=JSON.parse(localStorage.getItem(G2KEY)); if(r&&typeof r==='object') return r; }catch(e){} return {}; }
function g2Best(game){ const r=(g2All()[game]||{})[settings.id||'x']; return r?r.best:0; }
function g2Record(game,score){            // renvoie true si c’est un nouveau record personnel
  const all=g2All(), t=all[game]||(all[game]={}), id=settings.id||'x';
  const r=t[id]||(t[id]={best:0,games:0,date:0});
  r.games++; r.last=score;
  const nb=score>r.best; if(nb){ r.best=score; r.date=Date.now(); }
  try{ localStorage.setItem(G2KEY,JSON.stringify(all)); }catch(e){}
  return nb;
}
/* Classement des comptes de l’appareil pour un jeu, affiché dans #boxId */
function g2Board(game,boxId){
  const box=$(boxId); if(!box) return;
  const t=g2All()[game]||{};
  const rows=users.map(u=>({id:u.id,name:u.name||u.id,best:(t[u.id]||{}).best||0,games:(t[u.id]||{}).games||0}))
    .filter(r=>r.best>0).sort((a,b)=>b.best-a.best||a.games-b.games);
  const medal=i=>(i+1);
  box.innerHTML=`<div class="panel"><h2 style="margin-top:0">${L('Classement','Ranking')}</h2>`+
   (rows.length?`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.9rem"><thead><tr style="text-align:left;color:var(--muted);font-size:.75rem"><th style="padding:6px 4px">#</th><th style="padding:6px 4px">${L('Joueur','Player')}</th><th style="padding:6px 4px;text-align:right">${L('Meilleur score','Best score')}</th><th style="padding:6px 4px;text-align:right">${L('Parties','Games')}</th></tr></thead><tbody>`+
    rows.map((r,i)=>`<tr style="border-top:1px solid var(--line);${r.id===settings.id?'font-weight:700;background:rgba(45,143,224,.15)':''}"><td style="padding:8px 4px">${medal(i)}</td><td style="padding:8px 4px">${esc(r.name)}${r.id===settings.id?' ('+L('vous','you')+')':''}</td><td style="padding:8px 4px;text-align:right">${r.best}</td><td style="padding:8px 4px;text-align:right">${r.games}</td></tr>`).join('')+
    `</tbody></table></div>`:`<div class="empty">${L('Aucun score pour le moment. Soyez le premier !','No score yet. Be the first!')}</div>`)+
   `<p class="meta" style="margin:8px 0 0;font-size:.75rem">${L('Classement des comptes de cet appareil.','Ranking of the accounts on this device.')}</p></div>`;
}

/* Liste des jeux affichés dans le menu « Jeux » (run = fonction lancée au clic) */
/*
 GAMES = les tuiles du menu "Jeux". Pour chacune : k = nom (sert aussi à la couleur .cover.c-k), ico = pictogramme (clé de ICO),
 fr/en = titre, dfr/den = description, run = fonction lancée au clic, best = fonction qui donne le record.
 POUR AJOUTER UN JEU : ajouter un objet ici, un pictogramme dans ICO et une couleur ".cover.c-k" dans le CSS.
*/
const GAMES=[
 {k:'sort',ico:'bottle',fr:'Trieur Sibelco',en:'Sibelco Sorter',
  dfr:'Triez le verre vert, blanc, brun et rejetez les indésirables avant les buses.',den:'Sort green, clear and brown glass and reject contaminants before the nozzles.',run:'renderSortGame()',best:()=>gBest()},
 {k:'quiz',ico:'quiz',fr:'Quiz maintenance',en:'Maintenance quiz',
  dfr:'10 questions à choix sur la sécurité et la maintenance. Répondez vite pour gagner plus de points.',den:'10 multiple-choice questions on safety and maintenance. Answer fast to score more.',run:"quizStart('quiz')",best:()=>g2Best('quiz')},
 {k:'vf',ico:'vf',fr:'Vrai ou faux',en:'True or false',
  dfr:'10 affirmations : vraies ou fausses ? Réponse rapide, explication à chaque fois.',den:'10 statements: true or false? Quick answers, with an explanation each time.',run:"quizStart('vf')",best:()=>g2Best('vf')},
 {k:'link',ico:'link',fr:'Relier',en:'Link them',
  dfr:'Reliez chaque objet du trieur (caméra, buse, cadenas…) à l’expression qui le décrit.',den:'Link each sorter object (camera, nozzle, padlock…) to the expression that describes it.',run:'lnkStart()',best:()=>g2Best('link')},
 {k:'order',ico:'order',fr:'Dans l’ordre',en:'Put in order',
  dfr:'Remettez dans le bon ordre les étapes de 3 procédures (consignation, nettoyage…).',den:'Put the steps of 3 procedures in the right order (lockout, cleaning…).',run:'ordStart()',best:()=>g2Best('order')}
];
/* ---------- IMAGES DE PRÉSENTATION DES JEUX ----------
 Chaque tuile du menu « Jeux » peut avoir sa photo (bouton « Image » visible des classes 3 et 4). Gardées sous GIKEY { jeu : image }
 (une valeur '' = image retirée). Elles partent dans donnees.json avec tout le reste (Paramètres > Exporter pour le site). */
const GIKEY='sibelco_game_imgs_v1';
let G_IMG_K='';
const gLocal=()=>{ try{ const r=JSON.parse(localStorage.getItem(GIKEY)); if(r&&typeof r==='object'&&!Array.isArray(r)) return r; }catch(e){} return {}; };
const gImg=k=>gLocal()[k]||'';
function gPickImg(k){ if(!canEditTutos()){ toast(T('need_cls3')); return; } G_IMG_K=k; const i=$('gimgIn'); i.value=''; i.click(); }
function gImgChosen(inp){
  const f=inp.files&&inp.files[0], k=G_IMG_K; if(!f||!k) return;
  readImg(f,720,0.75,u=>{
    const l=gLocal(); l[k]=u;
    try{ localStorage.setItem(GIKEY,JSON.stringify(l)); }catch(e){ toast(T('storage_full')); return; }
    try{ bkSchedule(); }catch(e){}
    renderGame(); toast(L('Image ajoutée','Image added'));
  });
}
function gRmImg(k){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  const l=gLocal(); l[k]='';
  try{ localStorage.setItem(GIKEY,JSON.stringify(l)); }catch(e){ toast(T('storage_full')); return; }
  try{ bkSchedule(); }catch(e){}
  renderGame(); toast(L('Image retirée','Image removed'));
}
/* Menu « Jeux » : une tuile illustrée par jeu */
/*
 renderGame() : menu des jeux, une tuile illustrée par jeu.   gFrame() : cadre commun d'une page de jeu.
*/
function renderGame(){
  state.section='jeux'; state.view='jeux'; $('filters').classList.add('hidden'); buildNav();
  $('app').innerHTML=`<div class="row" style="margin:12px 0 4px"><h2 style="margin:0">${esc(T('nav_jeux'))}</h2></div>
   <p class="meta" style="margin:0 0 6px">${L('Jouez pour réviser les bons gestes tout en vous amusant.','Play to revise good practice while having fun.')}</p>
   <div class="tiles gametiles">${GAMES.map(g=>`<div class="card tcard" onclick="${g.run}"><div class="cover c-${g.k}${gImg(g.k)?'':' fill'}">${gImg(g.k)||(gLocal()[g.k]===undefined&&ILL_JEUX[g.k])?`<img src="${gImg(g.k)?imgUrl(gImg(g.k)):illU(ILL_JEUX[g.k])}" alt="" loading="lazy">`:icoSVG(g.ico)}</div><h3>${esc(L(g.fr,g.en))}</h3><div class="meta" style="display:block">${esc(L(g.dfr,g.den))}</div><div class="meta"><span>${L('Record','Best')} : ${g.best()}</span></div>${canEditTutos()?`<div class="noprint" style="display:flex;gap:6px;margin-top:6px" onclick="event.stopPropagation()"><button class="small" onclick="gPickImg('${g.k}')"> Image</button>${gImg(g.k)?`<button class="small danger" onclick="gRmImg('${g.k}')">${L('Retirer','Remove')}</button>`:''}</div>`:''}</div>`).join('')}</div>
   ${canEditTutos()?`<input id="gimgIn" type="file" accept="image/*" class="hidden" onchange="gImgChosen(this)">`:''}
   `;
  window.scrollTo(0,0);
}
/* Cadre commun d’une page de jeu : bouton retour, titre, zone de jeu, classement */
function gFrame(titleFr,titleEn,inner){
  state.section='jeux'; state.view='jeux'; $('filters').classList.add('hidden'); buildNav();
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0"><button onclick="renderGame()">${L('← Jeux','← Games')}</button></div>
   <div class="panel"><h2 style="margin-top:0">${esc(T('nav_jeux'))} · ${L(titleFr,titleEn)}</h2>${inner}</div><div id="g2lb"></div>`;
  window.scrollTo(0,0);
}

/* ---------- QUIZ (choix multiples) et VRAI / FAUX : même moteur ---------- */
/* q = question [fr,en] ; o = 4 réponses [fr,en] ; a = index de la bonne ; e = explication [fr,en] */
/*
 ===================== QUIZ ET VRAI / FAUX (même moteur) =====================
 QUIZ : q = question [fr,en] ; o = 4 réponses [fr,en] ; a = numéro (0 à 3) de la bonne réponse ; e = explication [fr,en].
 POUR AJOUTER UNE QUESTION : copier une entrée existante, changer les textes et le numéro de bonne réponse.
 Chaque partie tire 10 questions au hasard ; le score dépend de la rapidité de réponse (chronomètre).
*/
// MODIFIABLE : questions du quiz : q = question, o = 4 réponses, a = numéro de la bonne (0 à 3), e = explication
const QUIZ=[
 {q:['Avant de nettoyer les vitres de la zone optique, que faut-il faire en premier ?','Before cleaning the optical-area windows, what must you do first?'],
  o:[['Souffler à l’air comprimé','Blow with compressed air'],['Consigner la machine','Lock out the machine'],['Retirer les protections machine en marche','Remove guards while running'],['Appeler le fournisseur','Call the supplier']],a:1,
  e:['Aucune intervention sans consignation complète.','No intervention without a full lockout.']},
 {q:['Que signifie « VAT » ?','What does “VAT” stand for here?'],
  o:[['Vérification d’Absence de Tension','Verification of Absence of Voltage'],['Variation Automatique de Température','Automatic Temperature Variation'],['Vanne d’Air Totale','Total Air Valve'],['Validation des Alarmes Techniques','Technical Alarm Validation']],a:0,
  e:['L’essai de démarrage confirme que la machine ne démarre pas : elle est bien consignée.','The start test confirms the machine does not start: it is properly locked out.']},
 {q:['Combien de personnes peuvent utiliser le même cadenas de consignation personnel ?','How many people can use the same personal lockout padlock?'],
  o:[['Une seule','Only one'],['Deux','Two'],['Toute l’équipe','The whole team'],['Le chef d’équipe et son adjoint','The team leader and deputy']],a:0,
  e:['Un cadenas = une personne.','One padlock = one person.']},
 {q:['Pourquoi purger l’air comprimé avant de démonter quelque chose sur le circuit ?','Why bleed compressed air before dismantling part of the circuit?'],
  o:[['Pour économiser de l’énergie','To save energy'],['Parce que l’air comprimé stocke de l’énergie','Because compressed air stores energy'],['Pour refroidir les buses','To cool the nozzles'],['Ce n’est pas nécessaire si la machine est arrêtée','It is not needed if the machine is stopped']],a:1,
  e:['Vérifiez que le manomètre indique 0 bar avant d’intervenir.','Check the gauge reads 0 bar before working.']},
 {q:['Peut-on souffler à l’air comprimé sur les caméras et les vitres ?','May you blow compressed air onto the cameras and windows?'],
  o:[['Oui, c’est le plus rapide','Yes, it is the fastest'],['Oui, à faible pression seulement','Yes, at low pressure only'],['Non : risque de projection de particules','No: risk of throwing particles'],['Oui, avec un masque','Yes, wearing a mask']],a:2,
  e:['Utilisez l’aspirateur industriel puis un chiffon propre.','Use the industrial vacuum, then a clean cloth.']},
 {q:['Quels EPI sont demandés en zone machine ?','Which PPE is required in the machine area?'],
  o:[['Lunettes, gants, chaussures de sécurité, protection auditive','Glasses, gloves, safety shoes, hearing protection'],['Aucun','None'],['Seulement un casque','A helmet only'],['Seulement des gants','Gloves only']],a:0,
  e:['Poussières et éclats de verre, bruit, pièces en mouvement : les EPI sont obligatoires.','Glass dust and splinters, noise, moving parts: PPE is mandatory.']},
 {q:['Comment arrêter la machine avant une consignation ?','How do you stop the machine before a lockout?'],
  o:[['Arrêt d’urgence systématique','Always use the emergency stop'],['Séquence d’arrêt normale depuis l’écran','Normal stop sequence from the screen'],['Couper le sectionneur en marche','Open the disconnect while running'],['Débrancher un câble','Unplug a cable']],a:1,
  e:['L’arrêt d’urgence est réservé aux situations de danger.','The emergency stop is only for dangerous situations.']},
 {q:['Dans le doute sur une intervention, que faut-il faire ?','When in doubt about a task, what should you do?'],
  o:[['Continuer prudemment','Carry on carefully'],['S’arrêter et appeler le référent','Stop and call the referent'],['Essayer sur une autre machine','Try it on another machine'],['Demander à la production','Ask production']],a:1,
  e:['Dans le doute, on s’arrête et on appelle le référent.','When in doubt, stop and call the referent.']},
 {q:['Avec quoi nettoie-t-on les vitres optiques ?','What do you clean the optical windows with?'],
  o:[['Chiffon non pelucheux + produit validé par le constructeur','Lint-free cloth + manufacturer-approved product'],['Un solvant au choix','Any solvent'],['Une brosse métallique','A wire brush'],['Du papier de verre fin','Fine sandpaper']],a:0,
  e:['Aucun solvant non validé sur les optiques, et on évite de rayer les vitres.','No unapproved solvent on optics, and avoid scratching the windows.']},
 {q:['Qu’est-ce que le calcin ?','What is cullet?'],
  o:[['Du verre broyé destiné au recyclage','Crushed glass for recycling'],['Un four de fusion','A melting furnace'],['Un type de caméra','A type of camera'],['Un produit de nettoyage','A cleaning product']],a:0,
  e:['Le calcin défile en nappe fine devant les caméras du trieur.','Cullet runs in a thin layer in front of the sorter cameras.']},
 {q:['Quel est le rôle des buses d’éjection ?','What is the role of the ejection nozzles?'],
  o:[['Refroidir les caméras','Cool the cameras'],['Éjecter les indésirables par jets d’air comprimé','Eject contaminants with jets of compressed air'],['Éclairer le verre','Light the glass'],['Mesurer la pression','Measure pressure']],a:1,
  e:['Elles se trouvent dans le bloc d’éjection.','They are located in the ejection block.']},
 {q:['Où se trouvent les caméras et l’éclairage ?','Where are the cameras and lighting?'],
  o:[['Dans la zone optique','In the optical area'],['Dans le bloc d’éjection','In the ejection block'],['Uniquement dans l’armoire électrique','Only in the electrical cabinet'],['Sur le convoyeur d’alimentation','On the feed conveyor']],a:0,
  e:['Les 4 zones : alimentation, zone optique, bloc d’éjection, écran / automate.','The 4 zones: feed, optical area, ejection block, screen / PLC.']},
 {q:['Quels indésirables un trieur optique verre repère-t-il ?','Which contaminants does a glass optical sorter detect?'],
  o:[['Céramique, pierre, porcelaine','Ceramic, stone, porcelain'],['Uniquement le papier','Paper only'],['Uniquement l’eau','Water only'],['Uniquement les étiquettes','Labels only']],a:0,
  e:['Selon le réglage, il peut aussi trier des couleurs.','Depending on settings, it can also sort colours.']},
 {q:['Avant une calibration, que faut-il vérifier d’abord ?','Before a calibration, what should you check first?'],
  o:[['Que la zone optique est propre','That the optical area is clean'],['Éteindre l’éclairage','Turn the lighting off'],['Charger le convoyeur à fond','Fill the conveyor completely'],['Désactiver les alarmes','Disable the alarms']],a:0,
  e:['Une optique sale fausse la calibration.','A dirty optic spoils the calibration.']},
 {q:['Pendant la calibration, le convoyeur doit être…','During calibration, the conveyor must be…'],
  o:[['Vide','Empty'],['Plein de verre vert','Full of green glass'],['Plein de céramique','Full of ceramic'],['Démonté','Dismantled']],a:0,
  e:['Rien ne doit passer devant les caméras pendant l’apprentissage.','Nothing may pass in front of the cameras during learning.']},
 {q:['Une valeur de calibration est anormale. Que faire ?','A calibration value is abnormal. What do you do?'],
  o:[['La valider quand même','Validate it anyway'],['Ne pas valider et prévenir le responsable maintenance','Do not validate and inform the maintenance manager'],['La recopier d’une autre machine','Copy it from another machine'],['Redémarrer sans rien noter','Restart without noting anything']],a:1,
  e:['On compare toujours aux valeurs et tolérances habituelles.','Always compare with the usual values and tolerances.']},
 {q:['Que faut-il pour réaliser un test d’éjection en sécurité ?','What is needed to run an ejection test safely?'],
  o:[['Zone dégagée et protections fermées','Clear area and guards closed'],['Les mains près des buses','Hands near the nozzles'],['Protections ouvertes','Guards open'],['Capot retiré pour mieux voir','Cover removed to see better']],a:0,
  e:['Les jets d’air comprimé peuvent projeter des éclats.','Compressed-air jets can throw glass fragments.']},
 {q:['En fin d’intervention, que faut-il faire ?','At the end of the job, what must you do?'],
  o:[['Remettre les protections, déconsigner, vérifier l’écran et les alarmes','Refit guards, remove lockout, check screen and alarms'],['Partir sans rien vérifier','Leave without checking'],['Laisser les protections ouvertes','Leave the guards open'],['Garder le cadenas pour le lendemain','Keep the padlock on for tomorrow']],a:0,
  e:['On vérifie aussi l’image et les alarmes avant de rendre la machine.','Also check the image and alarms before handing the machine back.']},
 {q:['Pourquoi les pierres sont-elles un problème dans le calcin ?','Why are stones a problem in cullet?'],
  o:[['Elles ne fondent pas et laissent des défauts dans le verre neuf','They do not melt and leave defects in new glass'],['Elles colorent le verre en vert','They turn the glass green'],['Elles rendent le verre plus léger','They make glass lighter'],['Elles améliorent la fusion','They improve melting']],a:0,
  e:['Ce sont des infusibles : elles doivent être rejetées.','They are infusibles: they must be rejected.']},
 {q:['Le Pyrex mélangé au verre blanc est…','Pyrex mixed with clear glass is…'],
  o:[['Un infusible : il fond à bien plus haute température','An infusible: it melts at a much higher temperature'],['Un verre blanc comme un autre','Just another clear glass'],['Un verre brun','A brown glass'],['Un métal','A metal']],a:0,
  e:['Il ressemble à du verre blanc mais doit être rejeté.','It looks like clear glass but must be rejected.']}
];
/* q = affirmation [fr,en] ; a = true si elle est vraie ; e = explication [fr,en] */
/*
 VF : même idée mais a = true (affirmation vraie) ou false (fausse).
*/
// MODIFIABLE : affirmations vrai/faux : a = true si vraie, e = explication
const VF=[
 {q:['On peut intervenir sur la zone optique sans consigner si c’est rapide.','You may work in the optical area without lockout if it is quick.'],a:false,e:['Aucune intervention sans consignation, même courte.','No intervention without lockout, however short.']},
 {q:['L’air comprimé peut rester sous pression même machine arrêtée.','Compressed air can stay pressurised even when the machine is stopped.'],a:true,e:['C’est de l’énergie stockée : purgez et contrôlez le manomètre.','It is stored energy: bleed it and check the gauge.']},
 {q:['Le verre peut être recyclé à l’infini sans perte de qualité.','Glass can be recycled endlessly without loss of quality.'],a:true,e:['C’est un atout majeur du verre, à condition de bien trier.','A major strength of glass, provided it is well sorted.']},
 {q:['Un cadenas de consignation peut être partagé entre collègues.','A lockout padlock can be shared between colleagues.'],a:false,e:['Un cadenas = une personne.','One padlock = one person.']},
 {q:['Le Pyrex se trie avec le verre blanc.','Pyrex goes with clear glass.'],a:false,e:['C’est un infusible : il doit être rejeté.','It is an infusible: it must be rejected.']},
 {q:['Il faut porter des lunettes de protection en zone machine.','Safety glasses must be worn in the machine area.'],a:true,e:['Éclats et poussières de verre : EPI obligatoires.','Glass splinters and dust: PPE is mandatory.']},
 {q:['On peut nettoyer les optiques avec n’importe quel solvant.','Optics can be cleaned with any solvent.'],a:false,e:['Seulement un produit validé par le constructeur.','Only a manufacturer-approved product.']},
 {q:['L’arrêt d’urgence sert à l’arrêt normal de la machine.','The emergency stop is for the normal stopping of the machine.'],a:false,e:['Arrêt normal depuis l’écran ; arrêt d’urgence seulement en cas de danger.','Normal stop from the screen; emergency stop only in case of danger.']},
 {q:['Mélanger les couleurs de verre change la teinte du verre recyclé.','Mixing glass colours changes the colour of recycled glass.'],a:true,e:['D’où l’importance du tri par couleur.','Hence the importance of sorting by colour.']},
 {q:['Les buses d’éjection fonctionnent à l’air comprimé.','The ejection nozzles work with compressed air.'],a:true,e:['Un jet d’air éjecte chaque indésirable détecté.','A jet of air ejects each detected contaminant.']},
 {q:['Les bouchons métalliques sont des indésirables dans le calcin.','Metal caps are contaminants in cullet.'],a:true,e:['Le métal peut abîmer le four et perturber la fusion.','Metal can damage the furnace and disturb melting.']},
 {q:['La céramique fond plus facilement que le verre.','Ceramic melts more easily than glass.'],a:false,e:['Elle fond à plus haute température et laisse des inclusions.','It melts at a higher temperature and leaves inclusions.']},
 {q:['Après une intervention, on peut redémarrer sans remettre les protections.','After a job you may restart without refitting the guards.'],a:false,e:['On remet les protections, puis on déconsigne.','Refit the guards, then remove the lockout.']},
 {q:['En cas de doute, on continue seul pour gagner du temps.','When in doubt, carry on alone to save time.'],a:false,e:['On s’arrête et on appelle le référent.','Stop and call the referent.']},
 {q:['Le manomètre doit indiquer 0 bar avant de démonter sur le circuit d’air.','The gauge must read 0 bar before dismantling on the air circuit.'],a:true,e:['C’est la preuve que le circuit est purgé.','It proves the circuit is bled.']},
 {q:['Le plastique a sa place dans le calcin.','Plastic belongs in cullet.'],a:false,e:['Il perturbe la fusion : il doit être rejeté.','It disturbs melting: it must be rejected.']}
];
/*
 Moteur du quiz : quizStart(kind) prépare la partie, quizShow() affiche la question + lance le chrono,
 quizAnswer(i) corrige (i = -1 si le temps est écoulé), quizNext() passe à la suivante, quizEnd() affiche le résultat.
*/
let Q=null;   // état de la partie de quiz / vrai-faux en cours
/* EXPLICATION SUPPLÉMENTAIRE : MOTEUR COMMUN QUIZ / VRAI-FAUX
 Même code pour les deux jeux : on tire 10 questions au hasard (shuffle) dans la banque QUIZ ou VF. En quiz les 4 réponses sont mélangées ;
 en vrai/faux il y a 2 boutons fixes. Q = état de la partie (score, série, chrono). Les scores sont enregistrés par g2Record().
*/
function quizStart(kind){
  const bank=kind==='vf'?VF:QUIZ;
  const qs=shuffle(bank.slice()).slice(0,10).map(q=>kind==='vf'
    ?{q:q.q,e:q.e,o:[{t:['Vrai','True'],c:q.a},{t:['Faux','False'],c:!q.a}]}              // vrai/faux : 2 boutons fixes
    :{q:q.q,e:q.e,o:shuffle(q.o.map((t,i)=>({t,c:i===q.a})))});                            // quiz : réponses mélangées
  if(Q) clearInterval(Q.timer);
  Q={kind,qs,i:0,score:0,ok:0,streak:0,left:0,total:kind==='vf'?12:20,locked:false,timer:null};
  gFrame(G2NAME[kind][0],G2NAME[kind][1],'<div id="qz"></div>');
  quizShow(); g2Board(kind,'g2lb');
}
function quizShow(){                       // affiche la question courante et lance le chrono
  const me=Q, box=$('qz'); if(!me||!box) return;
  const q=me.qs[me.i]; me.locked=false; me.left=me.total;
  box.innerHTML=`<div class="row" style="justify-content:space-between"><b>${L('Question','Question')} ${me.i+1}/${me.qs.length}</b><span class="meta">Score ${me.score}${me.streak>1?' · '+L('série','streak')+' x'+me.streak:''}</span></div>
   <div class="qbar"><div id="qbar" style="width:100%"></div></div>
   <p style="font-size:1.05rem;font-weight:600;margin:10px 0">${esc(L(q.q[0],q.q[1]))}</p>
   <div id="qopts">${q.o.map((o,i)=>`<button class="qopt" onclick="quizAnswer(${i})">${esc(L(o.t[0],o.t[1]))}</button>`).join('')}</div><div id="qfb"></div>`;
  clearInterval(me.timer);
  const t0=Date.now();
  me.timer=setInterval(()=>{
    if(Q!==me||!box.isConnected){ clearInterval(me.timer); return; }   // on a quitté la page : on arrête le chrono
    me.left=Math.max(0,me.total-(Date.now()-t0)/1000);
    const b=$('qbar'); if(b) b.style.width=(me.left/me.total*100)+'%';
    if(me.left<=0) quizAnswer(-1);                                        // temps écoulé = mauvaise réponse
  },100);
}
function quizAnswer(i){                    // i = bouton choisi (-1 si temps écoulé)
  const me=Q; if(!me||me.locked) return; me.locked=true; clearInterval(me.timer);
  const q=me.qs[me.i], good=i>=0&&q.o[i].c;
  let pts=0;
  if(good){ pts=10+Math.ceil(me.left/me.total*5)+Math.min(me.streak,5)*2; me.score+=pts; me.ok++; me.streak++; }   // 10 pts + bonus rapidité + bonus série
  else me.streak=0;
  document.querySelectorAll('#qopts .qopt').forEach((b,k)=>{ b.disabled=true; if(q.o[k].c) b.classList.add('good'); else if(k===i) b.classList.add('bad'); });
  const last=me.i>=me.qs.length-1;
  $('qfb').innerHTML=`<div class="box ${good?'':'danger'}" style="${good?'border-left-color:var(--ok);background:rgba(26,138,74,.14);color:var(--text)':''}"><b>${good?L('Bonne réponse ! +'+pts,'Correct! +'+pts):(i<0?L('Temps écoulé.','Time is up.'):L('Raté.','Not quite.'))}</b><br>${esc(L(q.e[0],q.e[1]))}</div>
   <div style="margin-top:10px;text-align:right"><button class="primary" onclick="${last?'quizEnd()':'quizNext()'}">${last?L('Voir le résultat','See result'):L('Suivante →','Next →')}</button></div>`;
}
function quizNext(){ if(!Q) return; Q.i++; quizShow(); }
function quizEnd(){                        // écran de résultat + enregistrement du score
  const me=Q; if(!me) return; clearInterval(me.timer);
  const nb=g2Record(me.kind,me.score), n=me.qs.length, r=me.ok/n;
  const msg=r>=.9?L('Excellent, vous maîtrisez !','Excellent, you know your stuff!'):r>=.6?L('Bien joué, continuez à réviser.','Well done, keep revising.'):L('À revoir : relisez les tutos et rejouez !','Needs work: reread the tutorials and play again!');
  $('qz').innerHTML=`<div style="text-align:center;padding:10px 0"><div style="font-size:2.4rem;font-weight:800">${me.score} pts</div>
   <p>${me.ok}/${n} ${L('bonnes réponses','correct answers')}${nb?' · '+L('Nouveau record !','New best!'):''}</p><p class="meta">${msg}</p>
   <div class="row" style="justify-content:center"><button class="primary" onclick="quizStart('${me.kind}')">${L('Rejouer','Play again')}</button><button onclick="renderGame()">${L('Autres jeux','Other games')}</button></div></div>`;
  g2Board(me.kind,'g2lb');
}

/* ---------- RELIER : relier chaque objet (composant, équipement) à son expression (rôle) ---------- */
/*
 ===================== RELIER =====================
 LNK = les paires du jeu : [icône (laisser vide), [objet FR, objet EN], [expression FR, expression EN]].
 À chaque partie, 6 paires sont tirées au hasard parmi celles-ci. Le joueur touche un OBJET puis l'EXPRESSION qui lui correspond
 (ou l'inverse) : un trait de couleur les relie. Toucher un élément déjà relié efface son lien. Quand tout est relié : bouton « Valider ».
 POUR CHANGER / AJOUTER / RETIRER UNE PAIRE : modifier, copier ou supprimer une ligne (gardez l'expression COURTE : environ 50 caractères).
 Pour changer le nombre de paires par partie : modifier LNK_N.
*/
// MODIFIABLE : paires à relier (objet <-> rôle)
const LNK=[
 ['',['Caméra','Camera'],['Voit la couleur et les défauts du verre','Sees the glass colour and defects']],
 ['',['Éclairage','Lighting'],['Éclaire le verre pour une image nette','Lights the glass for a sharp image']],
 ['',['Buse d’éjection','Ejection nozzle'],['Souffle l’indésirable hors du flux','Blows the reject out of the stream']],
 ['',['Électrovanne','Solenoid valve'],['Commande l’air envoyé à la buse','Controls the air sent to the nozzle']],
 ['',['Écran de commande','Control screen'],['Affiche les alarmes et les réglages','Shows alarms and settings']],
 ['',['Vitre optique','Optical window'],['À nettoyer pour éviter les fausses détections','Clean it to avoid false detections']],
 ['',['Cadenas LOTO','LOTO padlock'],['Empêche tout redémarrage pendant l’intervention','Prevents any restart during the job']],
 ['',['Manomètre','Pressure gauge'],['Air à 0 bar avant tout démontage','Air at 0 bar before any dismantling']],
 ['',['Gants','Gloves'],['À porter pour manipuler le verre coupant','Wear them to handle sharp glass']],
 ['',['Lunettes de protection','Safety glasses'],['Protègent les yeux des éclats de verre','Protect the eyes from glass splinters']]
];
const LNK_N=6;
const LNK_COL=['#2d8fe0','#e8943a','#9a6be0','#2fb59a','#e0638a','#c9a400'];   // couleur du trait de chaque lien
let LK=null;   // état de la partie en cours
function lnkStart(){
  const idx=shuffle(LNK.map((_,i)=>i)).slice(0,LNK_N);
  LK={left:idx.slice(), right:shuffle(idx.slice()), links:{}, sel:null, t0:0, over:false};   // links : {positionGauche : positionDroite}
  gFrame('Relier','Link',`<p class="meta" style="margin:0 0 8px">${L('Touchez un objet puis l’expression qui lui correspond pour les relier. Touchez un élément relié pour effacer son lien. Plus vite = plus de points.','Tap an object, then the expression that matches it, to link them. Tap a linked item to remove its link. Faster = more points.')}</p>
   <div class="row" style="justify-content:space-between;margin-bottom:8px"><span id="lkhud" class="meta"></span><button class="small" onclick="lnkStart()">${L('Recommencer','Restart')}</button></div>
   <div id="lkbox" class="lkbox"></div><div id="lkact" style="margin-top:12px;text-align:center"></div><div id="lkfb"></div>`);
  lnkDraw(); g2Board('link','g2lb');
}
function lnkDraw(){
  const g=LK, box=$('lkbox'); if(!g||!box) return;
  const rOf={}; Object.keys(g.links).forEach(l=>rOf[g.links[l]]=+l);   // position droite -> position gauche
  let h='<svg id="lksvg" class="lksvg" aria-hidden="true"></svg>';
  g.left.forEach((pi,k)=>{
    const a=LNK[pi], b=LNK[g.right[k]];
    const lc=g.links[k]!==undefined, rc=rOf[k]!==undefined;
    const lcol=lc?LNK_COL[k%6]:'', rcol=rc?LNK_COL[rOf[k]%6]:'';
    const res=(i,linked)=>{ if(!g.over||!linked) return ''; return g.ok[i]?' ok':' ko'; };
    h+=`<button class="lkit${g.sel&&g.sel.s==='l'&&g.sel.i===k?' sel':''}${res(k,lc)}" data-s="l" data-i="${k}" ${lc&&!g.over?`style="border-color:${lcol}"`:''} onclick="lnkTap('l',${k})" ${g.over?'disabled':''}>${a[0]?`<span class="me">${a[0]}</span>`:''}<span>${esc(L(a[1][0],a[1][1]))}</span></button>`;
    h+=`<button class="lkit${g.sel&&g.sel.s==='r'&&g.sel.i===k?' sel':''}${g.over&&rc?(g.ok[rOf[k]]?' ok':' ko'):''}" data-s="r" data-i="${k}" ${rc&&!g.over?`style="border-color:${rcol}"`:''} onclick="lnkTap('r',${k})" ${g.over?'disabled':''}><span>${esc(L(b[2][0],b[2][1]))}</span></button>`;
  });
  box.innerHTML=h;
  const n=Object.keys(g.links).length;
  const sec=g.t0?Math.round(((g.over?g.tend:Date.now())-g.t0)/1000):0;
  $('lkhud').textContent=L('Liens','Links')+' '+n+'/'+LNK_N+(g.t0?' · '+L('Temps','Time')+' '+sec+' s':'');
  if(!g.over) $('lkact').innerHTML=`<button class="primary" onclick="lnkCheck()" ${n<LNK_N?'disabled':''}>${L('Valider','Check')}</button>`;
  lnkLines();
}
function lnkLines(){                       // trace les traits entre les éléments reliés
  const g=LK, box=$('lkbox'), svg=$('lksvg'); if(!g||!box||!svg) return;
  const bb=box.getBoundingClientRect(); let s='';
  Object.keys(g.links).forEach(l=>{
    const a=box.querySelector(`[data-s="l"][data-i="${l}"]`), b=box.querySelector(`[data-s="r"][data-i="${g.links[l]}"]`); if(!a||!b) return;
    const ra=a.getBoundingClientRect(), rb=b.getBoundingClientRect();
    const x1=ra.right-bb.left, y1=ra.top+ra.height/2-bb.top, x2=rb.left-bb.left, y2=rb.top+rb.height/2-bb.top;
    const col=g.over?(g.ok[l]?'#1a8a4a':'#c0392b'):LNK_COL[l%6];
    s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="4.5" fill="${col}"/><circle cx="${x2}" cy="${y2}" r="4.5" fill="${col}"/>`;
  });
  svg.innerHTML=s;
}
function lnkTap(side,i){
  const g=LK; if(!g||g.over) return;
  if(!g.t0) g.t0=Date.now();
  const rOf=Object.keys(g.links).find(l=>g.links[l]===i);                        // pour un élément de droite : son partenaire de gauche
  if(side==='l'&&g.links[i]!==undefined){ delete g.links[i]; g.sel=null; return lnkDraw(); }   // lien existant : on l'efface
  if(side==='r'&&rOf!==undefined){ delete g.links[rOf]; g.sel=null; return lnkDraw(); }
  if(!g.sel||g.sel.s===side){ g.sel=(g.sel&&g.sel.s===side&&g.sel.i===i)?null:{s:side,i}; return lnkDraw(); }   // (dé)sélection
  const l=side==='l'?i:g.sel.i, r=side==='r'?i:g.sel.i;                            // un objet + une expression : on crée le lien
  g.links[l]=r; g.sel=null; lnkDraw();
}
function lnkCheck(){
  const g=LK; if(!g||g.over||Object.keys(g.links).length<LNK_N) return;
  g.over=true; g.tend=Date.now(); g.ok={}; let good=0;
  g.left.forEach((pi,k)=>{ const ok=g.right[g.links[k]]===pi; g.ok[k]=ok; if(ok) good++; });
  const sec=Math.round((g.tend-g.t0)/1000), pts=Math.max(0,Math.round(good*70+Math.max(0,80-sec)*(good/LNK_N)));   // 500 pts max : 70 par bonne paire + bonus de vitesse
  const nb=g2Record('link',pts);
  const wrong=g.left.map((pi,k)=>g.ok[k]?'':`<li><b>${esc(L(LNK[pi][1][0],LNK[pi][1][1]))}</b> → ${esc(L(LNK[pi][2][0],LNK[pi][2][1]))}</li>`).join('');
  lnkDraw(); $('lkact').innerHTML='';
  $('lkfb').innerHTML=`<div class="box" style="border-left-color:${good===LNK_N?'var(--ok)':'var(--danger-line)'};background:${good===LNK_N?'rgba(26,138,74,.14)':'rgba(192,57,43,.10)'};color:var(--text);margin-top:12px"><b>${good===LNK_N?L('Bravo !','Well done!'):L('Résultat','Result')} ${pts} pts</b>${nb?' · '+L('Nouveau record !','New best!'):''}<br>${good}/${LNK_N} ${L('liens corrects','correct links')} · ${sec} s
   ${wrong?`<div style="margin-top:8px"><b>${L('À retenir :','To remember:')}</b><ul style="margin:4px 0 0;padding-left:20px">${wrong}</ul></div>`:''}
   <div style="margin-top:8px"><button class="primary" onclick="lnkStart()">${L('Rejouer','Play again')}</button> <button onclick="renderGame()">${L('Autres jeux','Other games')}</button></div></div>`;
  g2Board('link','g2lb');
}
window.addEventListener('resize',()=>{ if(LK&&$('lksvg')) lnkLines(); });

/* ---------- DANS L’ORDRE : remettre les étapes d’une procédure dans le bon ordre ---------- */
/* t = titre [fr,en] ; s = étapes dans le BON ordre [[fr,en],…] */
/*
 ===================== DANS L'ORDRE =====================
 ORD : t = titre de la procédure [fr,en] ; s = liste des étapes dans le BON ordre [[fr,en],...].
 Le jeu les mélange et le joueur doit les toucher dans l'ordre correct. POUR AJOUTER UNE PROCEDURE : copier une entrée.
*/
// MODIFIABLE : procédures à remettre dans l'ordre
const ORD=[
 {t:['Consignation (LOTO)','Lockout / tagout'],s:[
  ['Prévenir le poste de conduite et arrêter l’alimentation en verre','Warn the control room and stop the glass feed'],
  ['Arrêter la machine par la séquence d’arrêt normale','Stop the machine with the normal stop sequence'],
  ['Ouvrir le sectionneur général et poser son cadenas + étiquette','Open the main disconnect and fit your padlock + tag'],
  ['Isoler et purger l’air comprimé (manomètre à 0 bar)','Isolate and bleed compressed air (gauge at 0 bar)'],
  ['Faire l’essai de démarrage (VAT) : la machine ne doit pas démarrer','Run the start test (VAT): the machine must not start']]},
 {t:['Nettoyage de la zone optique','Cleaning the optical area'],s:[
  ['Consigner la machine','Lock out the machine'],
  ['Aspirer poussières et éclats autour de la zone de détection','Vacuum dust and splinters around the detection area'],
  ['Nettoyer les vitres avec un chiffon propre et le produit adapté','Clean the windows with a clean cloth and the right product'],
  ['Contrôler l’absence de traces, de buée ou de rayures','Check for marks, mist or scratches'],
  ['Remettre les protections, déconsigner et vérifier l’écran','Refit guards, remove lockout and check the screen']]},
 {t:['Calibration du trieur','Sorter calibration'],s:[
  ['Vérifier que la zone optique est propre','Check the optical area is clean'],
  ['Vider le convoyeur / la goulotte','Empty the belt / chute'],
  ['Lancer la procédure de calibration depuis le menu','Start the calibration from the menu'],
  ['Comparer les valeurs obtenues aux tolérances','Compare the values obtained with the tolerances'],
  ['Faire un essai avec du verre connu','Run a test with known glass']]},
 {t:['Contrôle des buses d’éjection','Ejection nozzle check'],s:[
  ['Vérifier la pression d’air d’alimentation','Check the supply air pressure'],
  ['Consigner et purger l’air avant tout démontage','Lock out and bleed the air before dismantling'],
  ['Contrôler visuellement les buses suspectes','Visually inspect the suspect nozzles'],
  ['Remplacer les buses défectueuses','Replace the faulty nozzles'],
  ['Relancer le test d’éjection et noter l’intervention','Run the ejection test again and log the job']]}
];
/*
 ordStart / ordRound / ordDraw / ordTap / ordNext / ordEnd : démarrer, préparer une procédure, dessiner la liste,
 gérer un clic, passer à la suivante, afficher le score (maximum 300 points).
*/
let O=null;   // état de la partie « Dans l’ordre » en cours
function ordStart(){
  const rounds=shuffle(ORD.slice()).slice(0,3);          // 3 procédures tirées au hasard
  O={rounds,r:0,total:0,cur:null};
  gFrame('Dans l’ordre','Put in order','<div id="ordbox"></div>');
  ordRound(); g2Board('order','g2lb');
}
function ordRound(){                       // prépare la procédure courante (étapes mélangées)
  const p=O.rounds[O.r];
  O.cur={p,order:shuffle(p.s.map((s,i)=>i)),next:0,mist:0,pts:0};
  ordDraw();
}
function ordDraw(){
  const c=O.cur, p=c.p, box=$('ordbox'); if(!box) return;
  const done=c.next>=p.s.length, last=O.r>=O.rounds.length-1;
  box.innerHTML=`<div class="row" style="justify-content:space-between"><b>${L('Procédure','Procedure')} ${O.r+1}/${O.rounds.length} : ${esc(L(p.t[0],p.t[1]))}</b><span class="meta">Score ${O.total}</span></div>
   <p class="meta" style="margin:6px 0">${L('Touchez les étapes dans le bon ordre, de la première à la dernière.','Tap the steps in the right order, from first to last.')}</p>
   <ol class="ordlist">${p.s.slice(0,c.next).map(s=>`<li>${esc(L(s[0],s[1]))}</li>`).join('')}</ol>
   ${done?'':`<div>${c.order.filter(ix=>ix>=c.next).map(ix=>`<button class="qopt" onclick="ordTap(${ix})">${esc(L(p.s[ix][0],p.s[ix][1]))}</button>`).join('')}</div>`}
   <div id="ordfb" style="min-height:1.4em;color:var(--danger-line);font-size:.9rem"></div>
   ${done?`<div class="box" style="border-left-color:var(--ok);background:rgba(26,138,74,.14);color:var(--text)"><b>${L('Procédure réussie !','Procedure complete!')} +${c.pts} pts</b> (${c.mist} ${L('erreur(s)','mistake(s)')})
     <div style="margin-top:8px"><button class="primary" onclick="${last?'ordEnd()':'ordNext()'}">${last?L('Voir le résultat','See result'):L('Procédure suivante →','Next procedure →')}</button></div></div>`:''}`;
}
function ordTap(ix){                       // ix = index de l’étape touchée (dans l’ordre correct d’origine)
  const c=O&&O.cur; if(!c||c.next>=c.p.s.length) return;
  if(ix===c.next){                         // bonne étape
    c.next++;
    if(c.next>=c.p.s.length){ c.pts=Math.max(10,100-15*c.mist); O.total+=c.pts; }   // 100 pts par procédure, -15 par erreur (min. 10)
    ordDraw();
  } else {                                 // mauvaise étape
    c.mist++; const f=$('ordfb'); if(f) f.textContent=L('Pas encore : ce n’est pas l’étape suivante.','Not yet: that is not the next step.');
  }
}
function ordNext(){ O.r++; ordRound(); }
function ordEnd(){
  const nb=g2Record('order',O.total);
  $('ordbox').innerHTML=`<div style="text-align:center;padding:10px 0"><div style="font-size:2.4rem;font-weight:800">${O.total} pts</div>
   <p class="meta">${nb?''+L('Nouveau record !','New best!')+' · ':''}${L('Maximum possible : 300 pts','Maximum possible: 300 pts')}</p>
   <div class="row" style="justify-content:center"><button class="primary" onclick="ordStart()">${L('Rejouer','Play again')}</button><button onclick="renderGame()">${L('Autres jeux','Other games')}</button></div></div>`;
  g2Board('order','g2lb');
}

/*
 ===================== DEMARRAGE =====================
 1) boot() lance l'appli (connexion ou accueil).
 2) Enregistrement du service worker sw.js : c'est lui qui permet d'ouvrir l'appli hors connexion
    et de l'installer comme une application.
*/
/*
 ============================================================================
 ===================== 4. CONFORT =====================
   - pastille Hors ligne, bouton Installer, bandeau "nouvelle version disponible"
   - afficher/masquer le mot de passe, alerte Verr. Maj, raccourci "/" pour chercher
 ============================================================================
*/

/* ============================================================================
 ===================== LOGO 3D SIBELCO (globe) =====================
 Le globe est dessiné par le code dans un canvas (aucune bibliothèque, marche hors connexion).
 Pour l'afficher à un endroit : <div class="logo3d"></div> dans une page, il devient un globe tout seul (mountLogos).
 Réglages : LOGO_CFG (vitesse, taille, éclatement, triangles, anneau), LOGO_COL et RING_COL (couleurs).
 ============================================================================ */
/* ============================ COMMENT EST FAIT LE LOGO 3D ============================
 Il n'y a AUCUNE image ni bibliothèque 3D (pas de Three.js) : tout est calculé et dessiné par le code, 60 fois par seconde,
 dans un <canvas> (une zone de dessin). Les étapes, dans l'ordre :
   1) LA FORME   : on part d'un "icosaèdre" (une boule à 20 faces triangulaires) qu'on découpe 3 fois en petits triangles
                   -> environ 1300 triangles qui forment une sphère. Chaque sommet a 3 coordonnées (x, y, z).
                   (voir LOGO_GEO ci-dessous ; calculé UNE seule fois au démarrage)
   2) LA ROTATION: à chaque image, on fait tourner tous les points avec 2 angles : "yaw" (gauche-droite) et "pitch"
                   (haut-bas). Quand vous glissez la souris, on ajoute à ces angles le déplacement de la souris.
                   Quand vous lâchez, la vitesse de rotation (vy) diminue doucement = l'inertie.
   3) LA PERSPECTIVE : les points proches de nous sont dessinés plus grands que ceux du fond (fonction prj).
   4) LA LUMIERE : chaque triangle est plus ou moins clair selon qu'il est tourné vers la lumière (en haut à gauche).
                   Couleur = mélange entre LOGO_COL.dark (bleu foncé) et LOGO_COL.light (bleu clair), + un reflet blanc.
   5) L'EFFET "LOGO SIBELCO" : chaque triangle est dessiné RETRECI vers son centre (variable s) : on voit du blanc entre
                   les triangles, comme sur votre logo. Ceux tournés vers le bord de la boule sont plus petits.
   6) L'ANNEAU   : un ruban en croissant (fin aux 2 bouts, large au milieu) tourne autour. La moitié derrière la boule est
                   dessinée AVANT elle, la moitié devant APRES -> l'anneau passe bien devant/derrière.
   7) LE CLIC    : un "ressort" (spring) pousse les triangles vers l'extérieur puis les ramène (= l'éclatement), la vitesse
                   de rotation est boostée (spin), un halo (glow) et des ondes (ripples) sont dessinés.
 Si le dessin échoue (navigateur très ancien), le code affiche simplement l'image icon-512.png à la place.

 >>> POUR MODIFIER : changez uniquement les chiffres de LOGO_CFG ci-dessous (le reste n'a pas besoin d'être touché). <<<
===================================================================================== */
// MODIFIABLE : réglages du globe 3D : changez seulement les chiffres (le commentaire à droite dit quoi mettre)
const LOGO_CFG = {
  size    : 0.25,   // taille du globe dans son cadre (0.20 = petit, 0.35 = très grand ; au-delà l'anneau est coupé)
  idle    : 0.007,  // vitesse de rotation quand on ne touche pas (0 = immobile, 0.02 = rapide)
  spin    : 0.38,   // force du tour sur lui-même au clic (0.2 = doux, 0.6 = toupie)
  explode : 0.30,   // force de l'éclatement au clic (0 = aucun, 0.5 = gros éclatement)
  detail  : 2,      // nombre de triangles : 2 = 320 (facetté, rapide), 3 = 1280 (joli), 4 = 5120 (lent sur vieux téléphone)
  tri     : 0.54,   // taille des triangles : 0.3 = beaucoup de blanc entre eux, 0.95 = globe presque plein
  ringR   : 1.25,   // rayon de l'anneau (1 = colle au globe, 1.8 = très large)
  ringW   : 0.30,   // épaisseur du croissant (0.15 = fin, 0.5 = épais)
  ringArc : 4.9,    // longueur du croissant en radians (3.1 = demi-tour, 6.28 = anneau complet)
  ringTilt: -0.5    // inclinaison de l'anneau sur le côté (0 = horizontal)
};

/* ---------- LOGO 3D ----------
 Principe : une sphère faite de ~1300 petits triangles (icosphère), un anneau en croissant autour,
 le tout éclairé et dessiné face par face. Interactions :
   - GLISSER (souris ou doigt) : fait tourner le globe, avec de l'inertie
   - CLIQUER / TAPOTER        : le globe "explose" en éclats qui reviennent, tourne vite, onde lumineuse
   - SURVOL                   : le globe s'incline légèrement vers le pointeur
   - CLAVIER                  : flèches = tourner, Entrée/Espace = éclat
 Pour changer les couleurs : voir LOGO_COL (bleu foncé -> bleu clair) et RING_COL.            */
/* Couleurs du globe (rouge,vert,bleu de 0 à 255). Pour un autre bleu, changez ces 6 chiffres. */
// MODIFIABLE : couleurs du globe [rouge, vert, bleu] de 0 à 255
const LOGO_COL = { dark:[5,48,126], light:[118,204,250] };
/* Couleurs de l'anneau (même principe) */
// MODIFIABLE : couleurs de l'anneau [rouge, vert, bleu] de 0 à 255
const RING_COL = { dark:[8,42,104], light:[38,122,212] };
const LOGO_GEO = (()=>{
  const nrm = v => { const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
  const t=(1+Math.sqrt(5))/2;
  const V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(nrm);
  let F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  const cache={};
  const mid=(a,b)=>{ const k=a<b?a+'_'+b:b+'_'+a; if(cache[k]!==undefined) return cache[k];
    V.push(nrm([(V[a][0]+V[b][0])/2,(V[a][1]+V[b][1])/2,(V[a][2]+V[b][2])/2])); return cache[k]=V.length-1; };
  for(let s=0;s<LOGO_CFG.detail;s++){ const N=[]; for(const [a,b,c] of F){ const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a); N.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]); } F=N; }
  const faces=F.map((f,i)=>({ i:f, n:nrm([V[f[0]][0]+V[f[1]][0]+V[f[2]][0],V[f[0]][1]+V[f[1]][1]+V[f[2]][1],V[f[0]][2]+V[f[1]][2]+V[f[2]][2]]),
                              r:((Math.imul(i+1,2654435761)>>>0)%10007)/10007 }));
  return { V, faces };
})();

function Logo3D(host,opt){
  opt=opt||{};
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv=document.createElement('canvas'), ctx=cv.getContext('2d');
  host.appendChild(cv);
  const sh=document.createElement('div'); sh.className='shadow'; host.appendChild(sh);
  if(opt.hint){ const h=document.createElement('div'); h.className='hint'; h.textContent=opt.hint; host.appendChild(h); host._hint=h; }
  host.setAttribute('role','img'); host.setAttribute('aria-label','Logo Sibelco 3D'); host.tabIndex=0;

  const { V, faces } = LOGO_GEO, nV=V.length;
  const PX=new Float32Array(nV), PY=new Float32Array(nV), PZ=new Float32Array(nV);
  let W=0, DPR=Math.min(2,window.devicePixelRatio||1);
  // ETAT : yaw/pitch = angles actuels ; vy/vp = vitesses (l'inertie) ; spring = éclatement ; glow/pulse = lueur du clic
  let yaw=-0.5, pitch=0.32, vy=reduce?0:LOGO_CFG.idle, vp=0, hx=0, hy=0, hxT=0, hyT=0;
  let spring=0, springV=0, glow=0, pulse=0, ringSpin=0; const ripples=[];
  let drag=false, lx=0, ly=0, moved=0, t0=0, lastT=performance.now(), running=true, ptrId=null;
  const IDLE = reduce?0:LOGO_CFG.idle;

  // fit() : adapte la résolution du canvas à la taille réelle (et aux écrans Retina) -> le dessin reste net
  function fit(){ const w=Math.max(90,Math.round(host.clientWidth)); if(w!==W){ W=w; cv.width=cv.height=Math.round(W*DPR); cv.style.width=cv.style.height=W+'px'; } }
  // burst() = ce qui se passe au CLIC : éclatement + rotation rapide + lueur + onde. Appelé aussi par Entrée/Espace.
  function burst(dir){
    if(host._hint){ host._hint.classList.add('gone'); }
    springV=reduce?0:LOGO_CFG.explode; glow=1; pulse=1; ripples.push({t:0});
    if(!reduce) vy=(dir||1)*(LOGO_CFG.spin+Math.random()*0.12);
  }
  // SOURIS / DOIGT : pointerdown = on attrape, pointermove = on tourne, pointerup = on lâche.
  // Bougé de moins de 6 px en moins de 0,45 s = c'est un CLIC (burst) et non un glissement.
  host.addEventListener('pointerdown',e=>{
    drag=true; ptrId=e.pointerId; lx=e.clientX; ly=e.clientY; moved=0; t0=performance.now();
    try{ host.setPointerCapture(e.pointerId); }catch(x){}
    vp=0; if(host._hint) host._hint.classList.add('gone');
  });
  host.addEventListener('pointermove',e=>{
    const r=host.getBoundingClientRect();
    if(drag&&e.pointerId===ptrId){
      const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
      yaw+=dx*0.011; pitch=Math.max(-1.25,Math.min(1.25,pitch+dy*0.009));
      vy=dx*0.011*0.9+vy*0.1; vp=dy*0.009*0.5;
    }else if(e.pointerType==='mouse'){
      hxT=((e.clientX-r.left)/r.width-0.5)*2; hyT=((e.clientY-r.top)/r.height-0.5)*2;
    }
  });
  const up=e=>{
    if(!drag||(e.pointerId!==undefined&&e.pointerId!==ptrId)) return; drag=false;
    if(moved<6 && performance.now()-t0<450) burst(1);
  };
  host.addEventListener('pointerup',up); host.addEventListener('pointercancel',()=>{drag=false;});
  host.addEventListener('pointerleave',()=>{ hxT=0; hyT=0; });
  host.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'){ vy-=0.05; e.preventDefault(); } else if(e.key==='ArrowRight'){ vy+=0.05; e.preventDefault(); }
    else if(e.key==='ArrowUp'){ pitch=Math.max(-1.25,pitch-0.15); e.preventDefault(); } else if(e.key==='ArrowDown'){ pitch=Math.min(1.25,pitch+0.15); e.preventDefault(); }
    else if(e.key==='Enter'||e.key===' '){ burst(1); e.preventDefault(); }
  });

  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const rgb=(c,k)=>`rgb(${Math.max(0,Math.min(255,c[0]*k|0))},${Math.max(0,Math.min(255,c[1]*k|0))},${Math.max(0,Math.min(255,c[2]*k|0))})`;
  const LX=-0.45, LY=0.62, LZ=0.64, HL=Math.hypot(LX,LY,LZ+1);           // lumière + demi-vecteur (reflet)
  const lx0=LX/Math.hypot(LX,LY,LZ), ly0=LY/Math.hypot(LX,LY,LZ), lz0=LZ/Math.hypot(LX,LY,LZ);
  const hx0=LX/HL, hy0=LY/HL, hz0=(LZ+1)/HL;
  const DCAM=3.6;

  // frame() = UNE IMAGE d'animation, appelée ~60 fois/s par le navigateur (requestAnimationFrame).
  // Elle s'arrête toute seule quand le logo disparaît de la page (host.isConnected).
  /* EXPLICATION SUPPLÉMENTAIRE : LE GLOBE : CE QUI SE PASSE A CHAQUE IMAGE
   Ordre exact dans frame() : (1) mise à jour du mouvement (inertie, ressort, lueur) -> (2) halo -> (3) moitié ARRIERE de l'anneau ->
   (4) rotation de tous les sommets -> (5) dessin des triangles du globe -> (6) moitié AVANT de l'anneau -> (7) ondes du clic.
   Dessiner dans cet ordre (peintre) donne la bonne profondeur sans moteur 3D : ce qui est derrière est peint d'abord.
  */
  function frame(now){
    if(!host.isConnected){ running=false; return; }
    requestAnimationFrame(frame);
    if(document.hidden) { lastT=now; return; }
    const dt=Math.min(3,(now-lastT)/16.667); lastT=now;
    fit(); const S=W*DPR, cx=S/2, cy=S/2, R0=S*LOGO_CFG.size*(1+pulse*0.05);

    // --- 1. MOUVEMENT : inertie (la vitesse revient doucement vers la vitesse de repos IDLE), ressort, lueur ---
    if(!drag){
      yaw+=vy*dt; pitch+=vp*dt;
      vy+=(IDLE-vy)*0.022*dt; vp*=Math.pow(0.92,dt);
      const rest=0.32+hy*0.28; pitch+=(rest-pitch)*0.03*dt;
    }
    hx+=(hxT-hx)*0.08*dt; hy+=(hyT-hy)*0.08*dt;
    springV+=(-0.05*spring-0.22*springV)*dt; spring+=springV*dt;
    glow*=Math.pow(0.95,dt); pulse*=Math.pow(0.92,dt); ringSpin+=(reduce?0:0.004)*dt;
    const Y=yaw+hx*0.4, P=pitch;
    const cY=Math.cos(Y), sY=Math.sin(Y), cP=Math.cos(P), sP=Math.sin(P);
    /* EXPLICATION SUPPLÉMENTAIRE : ROTATION D'UN POINT
     Deux rotations classiques enchaînées : autour de l'axe vertical (angle Y = yaw) puis autour de l'axe horizontal (angle P = pitch),
     avec cos/sin. Entrée : un point (x,y,z) ; sortie : le même point tourné. Appliquée à tous les sommets à chaque image.
    */
    const rot=(x,y,z)=>{ const x1=x*cY+z*sY, z1=-x*sY+z*cY; return [x1, y*cP-z1*sP, y*sP+z1*cP]; };
    /* EXPLICATION SUPPLÉMENTAIRE : PERSPECTIVE
     q = DCAM/(DCAM - z) : plus un point est proche de la caméra (z grand), plus q est grand, donc plus il s'éloigne du centre et paraît gros.
     On obtient les coordonnées 2D (écran) : x*q*R0 et y*q*R0 autour du centre du canvas (cx,cy). C'est la "vraie" 3D de ce logo.
    */
    const prj=(x,y,z)=>{ const q=DCAM/(DCAM-z); return [cx+x*q*R0, cy-y*q*R0]; };

    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,S,S);

    // halo lumineux sous le globe (s'intensifie au clic)
    const g=ctx.createRadialGradient(cx,cy,R0*0.4,cx,cy,Math.min(S*0.5,R0*(1.9+glow*0.5)));
    g.addColorStop(0,`rgba(70,170,255,${0.18+glow*0.35})`); g.addColorStop(1,'rgba(70,170,255,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,S,S);

    // --- anneau en croissant : partie ARRIERE (z<0) dessinée avant le globe ---
    const ringQuads=[];
    { const N=56, arc=LOGO_CFG.ringArc, Rr=LOGO_CFG.ringR, Wm=LOGO_CFG.ringW, tz=LOGO_CFG.ringTilt;
      const cz=Math.cos(tz), sz=Math.sin(tz);
      const pt=(a,r)=>{ const x=Math.cos(a)*r, y=0, z=Math.sin(a)*r;     // anneau à plat, puis incliné sur le côté
        return rot(x*cz-y*sz, x*sz+y*cz, z); };
      let prevO=null, prevI=null, prevU=0;
      for(let k=0;k<=N;k++){
        const u=k/N, a=ringSpin+u*arc+0.2, w=Wm*Math.pow(Math.sin(Math.PI*u),0.75);
        const o=pt(a,Rr+w*0.5), i=pt(a,Rr-w*0.5);
        if(prevO){ const z=(prevO[2]+prevI[2]+o[2]+i[2])/4; ringQuads.push({z,u:(u+prevU)/2,q:[prevO,o,i,prevI]}); }
        prevO=o; prevI=i; prevU=u;
      }
    }
    const drawRing=front=>{
      for(const r of ringQuads){ if((r.z>=0)!==front) continue;
        const k=0.55+0.55*Math.max(0,Math.min(1,(r.z+1.2)/2.4)), c=mix(RING_COL.dark,RING_COL.light,Math.pow(Math.sin(Math.PI*r.u),0.8)*0.75*k);
        ctx.fillStyle=rgb(c,0.9+0.25*k); ctx.beginPath();
        r.q.forEach((p,j)=>{ const s=prj(p[0],p[1],p[2]); j?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1]); }); ctx.closePath(); ctx.fill();
      }
    };
    drawRing(false);

    // --- 3. GLOBE : rotation de tous les sommets puis dessin des faces tournées vers nous ---
    for(let i=0;i<nV;i++){ const v=V[i], r=rot(v[0],v[1],v[2]); PX[i]=r[0]; PY[i]=r[1]; PZ[i]=r[2]; }
    const exp=Math.max(-0.04,spring);
    // pour chaque petit triangle : tourné vers nous ? quelle lumière ? quelle taille ? -> puis on le dessine
    for(const f of faces){
      const n=rot(f.n[0],f.n[1],f.n[2]);
      if(n[2]<=-0.02 && exp<0.05) continue;
      const a=f.i[0], b=f.i[1], c=f.i[2];
      const mx=(PX[a]+PX[b]+PX[c])/3, my=(PY[a]+PY[b]+PY[c])/3, mz=(PZ[a]+PZ[b]+PZ[c])/3;
      const lam=Math.max(0,n[0]*lx0+n[1]*ly0+n[2]*lz0);
      const face=Math.max(0,Math.min(1,n[2]*1.5+0.1));
      const s=(LOGO_CFG.tri+(0.98-LOGO_CFG.tri)*Math.min(1,0.4*face+0.6*lam+0.1))*(0.86+0.14*f.r);           // taille du triangle (effet "pixels")
      const off=exp*(0.5+f.r*1.1);                                                         // éclatement au clic
      const spec=Math.pow(Math.max(0,n[0]*hx0+n[1]*hy0+n[2]*hz0),28);
      let col=mix(LOGO_COL.dark,LOGO_COL.light,Math.max(0,Math.min(1,0.06+lam*0.9+(f.r-0.5)*0.26)));
      col=[col[0]+spec*140,col[1]+spec*110,col[2]+spec*70];
      ctx.fillStyle=rgb(col,0.72+0.4*face);
      ctx.beginPath();
      const ids=[a,b,c];
      for(let j=0;j<3;j++){ const id=ids[j];
        const x=mx+(PX[id]-mx)*s+n[0]*off, y=my+(PY[id]-my)*s+n[1]*off, z=mz+(PZ[id]-mz)*s+n[2]*off;
        const p=prj(x,y,z); j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]); }
      ctx.closePath(); ctx.fill();
    }
    drawRing(true);

    // --- 5. ONDES lumineuses du clic (cercles qui s'agrandissent en s'effaçant) ---
    for(let i=ripples.length-1;i>=0;i--){ const r=ripples[i]; r.t+=dt;
      if(r.t>40){ ripples.splice(i,1); continue; }
      ctx.strokeStyle=`rgba(60,160,240,${Math.pow(1-r.t/40,1.5)*0.7})`; ctx.lineWidth=Math.max(1,2.2*DPR*(1-r.t/60));
      ctx.beginPath(); ctx.arc(cx,cy,R0*(1.05+r.t*0.02),0,Math.PI*2); ctx.stroke();
    }
  }
  requestAnimationFrame(frame);
  return { burst, stop(){ running=false; } };
}

/* Monte un globe dans chaque bloc .logo3d de la page qui n'en a pas encore */
function mountLogos(){
  document.querySelectorAll('.logo3d:not([data-ok])').forEach(h=>{
    h.dataset.ok='1';
    try{ h._l3=Logo3D(h,{hint:h.classList.contains('nohint')?'':L('Cliquez ou faites glisser','Click or drag')}); }catch(e){ h.innerHTML='<img src="icon-512.png" alt="Sibelco" style="width:100%">'; }
  });
  document.querySelectorAll('[data-count]:not([data-done])').forEach(el=>{
    el.dataset.done='1'; const to=+el.dataset.count||0; if(!to){ el.textContent='0'; return; }
    const t0=performance.now(); (function tick(n){ const k=Math.min(1,(n-t0)/900), e=1-Math.pow(1-k,3); el.textContent=Math.round(to*e); if(k<1&&el.isConnected) requestAnimationFrame(tick); })(t0);
  });
}
new MutationObserver(mountLogos).observe($('app'),{childList:true});

/* Agrandir le logo : clic sur le logo du bandeau (Ctrl/Maj+clic ouvre quand même le site Sibelco) */
/* EXPLICATION SUPPLÉMENTAIRE : FENETRE "LOGO AGRANDI"
 Au clic simple sur le logo du bandeau : on bloque le lien (preventDefault) et on crée une fenêtre plein écran (#logoov)
 contenant un .logo3d.big que mountLogos() transforme en globe. Elle se ferme par ×, clic à côté ou touche Échap.
 Avec Ctrl / Cmd / Maj ou clic du milieu, la fonction rend la main : le lien Sibelco France s'ouvre normalement.
 Le bouton "sibelco.com" dans la fenêtre ouvre le même site dans un nouvel onglet. */
function openLogoViewer(e){
  if(e&&(e.ctrlKey||e.metaKey||e.shiftKey||e.button===1)) return true;
  if(e&&e.preventDefault) e.preventDefault();
  if($('logoov')) return false;
  const o=document.createElement('div'); o.id='logoov'; o.className='logoov noprint';
  o.innerHTML=`<div class="logoov-card" role="dialog" aria-modal="true" aria-label="Logo Sibelco 3D">
    <button class="logoov-x" aria-label="${L('Fermer','Close')}">×</button>
    <div class="logo3d big"></div><div class="wordmark">SIBELCO</div>
    <p class="meta" style="text-align:center;margin:6px 0 12px">${L('Faites tourner le logo avec la souris ou le doigt','Spin the logo with your mouse or finger')}</p>
    <a class="btn primary" href="https://www.sibelco.com/en/country/france" target="_blank" rel="noopener">sibelco.com ↗</a></div>`;
  const close=()=>{ o.classList.add('out'); setTimeout(()=>o.remove(),180); document.removeEventListener('keydown',esc); };
  const esc=ev=>{ if(ev.key==='Escape') close(); };
  o.addEventListener('click',ev=>{ if(ev.target===o||ev.target.closest('.logoov-x')) close(); });
  document.addEventListener('keydown',esc); document.body.appendChild(o); mountLogos();
  return false;
}

/* ---------- HORS LIGNE / INSTALLATION / MISE A JOUR ---------- */
let deferredInstall=window.__bip||null;
function netUpdate(){ const n=$('net'); if(!n) return; n.textContent='● '+L('Hors ligne','Offline'); n.classList.toggle('hidden',navigator.onLine!==false); }
function isStandalone(){ return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }
function instUpdate(){
  const b=$('bInstall'); if(!b) return;
  const st=isStandalone(), lbl=L('Installer','Install');
  if(st){ b.classList.add('hidden'); return; }   // appli déjà installée : « Désinstaller » est dans Paramètres > Application
  b.innerHTML='<span aria-hidden="true">'+(st?'×':'↓')+'</span><span class="instlbl"> '+lbl+'</span>';
  b.title=lbl; b.setAttribute('aria-label',lbl);
  b.classList.toggle('primary',!st);
  b.classList.remove('hidden');
}
window.addEventListener('online',()=>{ netUpdate(); toast(L('Connexion rétablie','Back online')); });
window.addEventListener('offline',()=>{ netUpdate(); toast(L('Mode hors ligne : l’appli reste utilisable','Offline mode: the app still works')); });
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); deferredInstall=e; window.__bip=e; instUpdate(); });
window.addEventListener('appinstalled',()=>{ deferredInstall=null; instUpdate(); toast(L('Application installée','App installed')); });
try{ matchMedia('(display-mode: standalone)').addEventListener('change',instUpdate); }catch(e){}

/* Fenêtre d'aide Installer / Désinstaller.
   Un site web ne peut pas désinstaller lui-même une appli : seul l'appareil le peut. On explique donc comment faire,
   et on propose en plus de supprimer la copie hors ligne gardée par l'appli (service worker + cache). */
function instPlatform(){
  const ua=navigator.userAgent||'';
  if(/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)) return 'ios';
  if(/android/i.test(ua)) return 'android';
  return 'desktop';
}
function instClose(){ const o=$('instov'); if(o) o.remove(); document.removeEventListener('keydown',instKey); }
function instKey(e){ if(e.key==='Escape') instClose(); }
async function instClearOffline(){
  if(!confirm(L('Supprimer la copie hors ligne de l’appli ? Vos données (comptes, tutos) ne sont pas touchées, mais l’appli ne s’ouvrira plus sans Internet tant que vous ne l’aurez pas rouverte avec une connexion.','Delete the app’s offline copy? Your data (accounts, tutorials) is not affected, but the app will not open without Internet until you reopen it while online.'))) return;
  try{
    if('serviceWorker' in navigator){ const regs=await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r=>r.unregister())); }
    if(window.caches){ const ks=await caches.keys(); await Promise.all(ks.map(k=>caches.delete(k))); }
    toast(L('Copie hors ligne supprimée','Offline copy deleted'));
  }catch(e){ toast(L('Impossible de supprimer la copie hors ligne','Could not delete the offline copy')); }
  instClose();
}
function instDialog(mode){
  instClose();
  const pf=instPlatform(), un=mode==='uninstall';
  const steps={
    install:{
      ios:L('Dans <b>Safari</b>, appuyez sur le bouton <b>Partager</b> (carré avec une flèche vers le haut), puis sur <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.','In <b>Safari</b>, tap the <b>Share</b> button (square with an up arrow), then <b>“Add to Home Screen”</b>, then <b>Add</b>.'),
      android:L('Ouvrez le <b>menu ⋮</b> du navigateur (Chrome), puis appuyez sur <b>« Installer l’application »</b> (ou « Ajouter à l’écran d’accueil »).','Open the browser <b>⋮ menu</b> (Chrome), then tap <b>“Install app”</b> (or “Add to Home screen”).'),
      desktop:L('Dans <b>Chrome</b> ou <b>Edge</b>, cliquez sur l’<b>icône d’installation</b> à droite de la barre d’adresse, ou ouvrez le <b>menu ⋮</b> puis <b>« Installer Tutos Maintenance »</b>.','In <b>Chrome</b> or <b>Edge</b>, click the <b>install icon</b> at the right of the address bar, or open the <b>⋮ menu</b> then <b>“Install Tutos Maintenance”</b>.')
    },
    uninstall:{
      ios:L('Sur l’écran d’accueil, <b>appui long</b> sur l’icône de l’appli, puis <b>« Supprimer l’app »</b> et confirmez.','On the Home Screen, <b>long-press</b> the app icon, then <b>“Remove App”</b> and confirm.'),
      android:L('Sur l’écran d’accueil ou dans la liste des applis, <b>appui long</b> sur l’icône, puis <b>« Désinstaller »</b> (ou « Supprimer »).','On the Home Screen or app list, <b>long-press</b> the icon, then <b>“Uninstall”</b> (or “Remove”).'),
      desktop:L('Dans la fenêtre de l’appli, ouvrez le <b>menu ⋮</b> en haut à droite puis <b>« Désinstaller Tutos Maintenance »</b>. Vous pouvez aussi ouvrir <b>chrome://apps</b> (ou <b>edge://apps</b>), clic droit sur l’appli puis <b>Supprimer</b>.','In the app window, open the <b>⋮ menu</b> at the top right then <b>“Uninstall Tutos Maintenance”</b>. You can also open <b>chrome://apps</b> (or <b>edge://apps</b>), right-click the app then <b>Remove</b>.')
    }
  };
  const o=document.createElement('div'); o.id='instov'; o.className='instov noprint'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
  o.innerHTML='<div class="instbox"><h2>'+(un?L('Désinstaller l’appli','Uninstall the app'):L('Installer l’appli','Install the app'))+'</h2>'
    +'<p>'+steps[mode][pf]+'</p>'
    +(un?'':'<p class="instnote">'+L('Si l’option n’apparaît pas, vérifiez que la page est ouverte en https et dans Chrome, Edge ou Safari (Firefox ne propose pas l’installation sur ordinateur).','If the option does not appear, make sure the page is opened over https in Chrome, Edge or Safari (Firefox does not offer installation on desktop).')+'</p>')
    +(un?'<p class="instnote">'+L('Un site ne peut pas se désinstaller lui-même : c’est l’appareil qui le fait avec les étapes ci-dessus.','A website cannot uninstall itself: the device does it using the steps above.')+'</p>':'')
    +'<div class="instact">'+(un?'<button type="button" id="instClr" class="small">'+L('Supprimer la copie hors ligne','Delete offline copy')+'</button>':'')
    +'<button type="button" id="instOk" class="primary small">'+L('Fermer','Close')+'</button></div></div>';
  o.addEventListener('click',e=>{ if(e.target===o) instClose(); });
  document.body.appendChild(o); document.addEventListener('keydown',instKey);
  $('instOk').onclick=instClose; if($('instClr')) $('instClr').onclick=instClearOffline;
}
$('bInstall').addEventListener('click',async()=>{
  if(isStandalone()){ instDialog('uninstall'); return; }
  const ev=deferredInstall||window.__bip;
  if(ev){
    try{ await ev.prompt(); const r=await ev.userChoice; if(r&&r.outcome==='dismissed') toast(L('Installation annulée','Installation cancelled')); }catch(e){}
    deferredInstall=null; window.__bip=null; instUpdate(); return;
  }
  instDialog('install');
});
(function(){ const _as=applyStatic; applyStatic=function(){ _as(); netUpdate(); instUpdate(); }; })();
/* EXPLICATION SUPPLÉMENTAIRE : ENREGISTREMENT DU SERVICE WORKER
 Une fois la page entièrement chargée, on enregistre sw.js : à partir de là l'appli est mise en cache et fonctionne hors connexion.
 Le catch vide est volontaire : sans service worker (navigateur ancien, http), l'appli marche quand même, seulement en ligne.
*/
if('serviceWorker' in navigator){
  let hadCtl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadCtl){ hadCtl=true; return; }
    if($('updbar')) return;
    const b=document.createElement('div'); b.id='updbar'; b.className='updbar noprint';
    b.innerHTML=`<span>${L('Nouvelle version disponible','A new version is available')}</span><button class="primary small">${L('Mettre à jour','Update')}</button>`;
    b.querySelector('button').onclick=()=>location.reload(); document.body.appendChild(b);
  });
}

/* ---------- CONFORT ---------- */
// Connexion : bouton "œil" pour voir le mot de passe + avertissement Verr. Maj
(function(){
  const _auth=authShell;
  authShell=function(inner){
    _auth(inner);
    document.querySelectorAll('#app input[type=password]').forEach(inp=>{
      const w=document.createElement('div'); w.className='pwwrap'; inp.parentNode.insertBefore(w,inp); w.appendChild(inp);
      const b=document.createElement('button'); b.type='button'; b.className='pweye'; b.setAttribute('aria-label',L('Afficher le mot de passe','Show password')); // Icônes "œil" classiques en SVG (traits). Œil ouvert = mot de passe caché ; œil barré = mot de passe visible.
      const EYE='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
      const EYEOFF='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
      b.innerHTML=EYE;
      // Sur téléphone, toucher le bouton faisait d'abord perdre le focus au champ (le clavier se ferme, la page bouge) et le « clic »
      // était perdu : on bascule donc dès l'appui (pointerdown + preventDefault, le champ garde le focus). Le clic clavier reste possible.
      const flip=()=>{ const show=inp.type==='password'; inp.type=show?'text':'password'; b.innerHTML=show?EYEOFF:EYE;
        b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');   // l'œil fait un tour sur lui-même à chaque clic
        b.setAttribute('aria-label',show?L('Masquer le mot de passe','Hide password'):L('Afficher le mot de passe','Show password')); };
      b.addEventListener('pointerdown',e=>{ e.preventDefault(); flip(); b.dataset.pd='1'; });
      b.addEventListener('click',e=>{ e.preventDefault(); if(b.dataset.pd){ delete b.dataset.pd; return; } flip(); });
      w.appendChild(b);
      const c=document.createElement('div'); c.className='meta capswarn hidden'; c.textContent=''+L('Verrouillage majuscules activé','Caps Lock is on'); w.after(c);
      inp.addEventListener('keydown',ev=>{ if(ev.getModifierState) c.classList.toggle('hidden',!ev.getModifierState('CapsLock')); });
    });
    const f=$('li')||$('si'); if(f&&!/Mobi|Android/i.test(navigator.userAgent)) f.focus();
  };
})();
// Raccourci "/" : aller dans la recherche des tutos
document.addEventListener('keydown',e=>{
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey) return;
  if(/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')) return;
  const f=$('filters'); if(!f||f.classList.contains('hidden')) return; e.preventDefault(); $('q').focus();
});

/*
 ============================================================================
 ===================== MACHINES EN 3D (rubrique "Fiches présentation") =====================
 Une visionneuse 3D des 3 marques de trieurs optiques (Redwave, Binder+Co « Clarity », Mogensen), dessinée au canvas,
 SANS bibliothèque (comme le logo 3D) -> elle marche hors connexion.
   - on fait tourner la machine au doigt / à la souris, on zoome (molette ou pincement) ;
   - « Vue interne » rend le carter transparent : goulotte, caméras, buses, sorties ;
   - le verre circule en direct : les indésirables sont repérés par la technologie qui les voit, puis soufflés ;
   - 8 repères numérotés (flux de la machine) : clic = explication. 4 d'entre eux sont les technologies VIS, UV, NIR, inductif.
 Les technologies existent sur les 3 marques : seule leur présence dépend du MODELE (voir M3_MODELS plus bas).
 Les machines sont des représentations SCHEMATIQUES inspirées de l'affiche Sibelco, pas des plans constructeur.

 POUR ADAPTER :
   - textes des explications  -> M3_PARTS (FR/EN) ;
   - couleurs / formes d'une machine -> m3Build() (une branche par marque) ;
   - modèles réels et technologies présentes sur chacun -> M3_MODELS (laisser [] tant qu'on ne les connaît pas).
 ============================================================================
*/

/* Les 3 marques : id, nom affiché, couleur de la pastille */
// MODIFIABLE : les marques de trieurs : id, nom affiché, couleur de la pastille
const M3_BRANDS=[
  {id:'redwave', name:'Redwave',               col:'#d7261e'},
  {id:'binder',  name:'Binder+Co · Clarity',   col:'#1f7ac8'},
  {id:'steinert',name:'Mogensen',              col:'#8a8f95'}   // id interne « steinert » conservé (3e schéma 3D)
];

/*
 MODELES PAR MARQUE (facultatif). Tant que la liste est vide, la page indique « selon le modèle ».
 Quand vous connaissez vos modèles, remplissez-la, par exemple :
   redwave:[{name:'Nom du modèle', tech:['vis','uv','nir','ind']}, {name:'Autre modèle', tech:['vis','nir']}]
 -> un menu « Modèle » apparaît et les technologies absentes du modèle choisi sont grisées.
 Codes : vis (visible), uv (ultraviolet), nir (proche infrarouge), ind (capteurs inductifs).
*/
// MODIFIABLE : les modèles réels de chaque marque (voir l'exemple dans le commentaire au-dessus)
const M3_MODELS={ redwave:[], binder:[], steinert:[] };

/* Les 4 technologies : couleur du faisceau / de la pastille */
// MODIFIABLE : couleur de chaque technologie
const M3_TECH={ vis:'#f2b705', uv:'#9b5cff', nir:'#ff6a3d', ind:'#0fb5a0' };

/*
 Les 8 repères, dans l'ordre du flux du verre.
   fr/en = titre ; sfr/sen = sous-titre ; pfr/pen = les paragraphes ; tech = true pour les 4 technologies ;
   dfr/den = « ce que ça détecte » (pastilles). Textes des technologies : d'après l'affiche Sibelco.
*/
// MODIFIABLE : les 8 repères de la machine : textes d'origine FR/EN (modifiables aussi dans l'appli)
const M3_PARTS=[
 {id:'feed',n:1,fr:'Alimentation',en:'Feeding',
  sfr:'Étalement du calcin en nappe fine',sen:'Spreading the cullet into a thin layer',
  pfr:['Le verre broyé (calcin) arrive par convoyeur dans la trémie d’alimentation.','Un extracteur vibrant l’étale en une nappe fine, sur une seule couche, sur toute la largeur de la machine.','Plus les particules sont séparées les unes des autres, plus la détection est fiable : une particule cachée derrière une autre ne peut pas être analysée.'],
  pen:['The crushed glass (cullet) arrives by conveyor in the feed hopper.','A vibrating feeder spreads it into a thin, single layer over the full width of the machine.','The more the particles are separated from each other, the more reliable the detection: a particle hidden behind another cannot be analysed.']},
 {id:'chute',n:2,fr:'Goulotte d’accélération',en:'Acceleration chute',
  sfr:'Une vitesse régulière devant les capteurs',sen:'A steady speed in front of the sensors',
  pfr:['Le verre glisse sur une goulotte inclinée (selon le modèle : un tapis convoyeur) qui l’accélère et régularise sa vitesse.','En sortie, les particules forment un rideau régulier qui passe devant les capteurs à vitesse constante : c’est ce qui permet à la machine de calculer l’instant exact où il faut souffler.','Une goulotte encrassée ou usée peut modifier la trajectoire des particules : à surveiller en maintenance.'],
  pen:['The glass slides down an inclined chute (depending on the model: a conveyor belt) that accelerates it and evens out its speed.','At the exit the particles form a regular curtain passing the sensors at constant speed: this is what lets the machine compute the exact moment to blow.','A dirty or worn chute can change the particles’ trajectory: keep an eye on it during maintenance.']},
 {id:'vis',n:3,tech:true,fr:'Technologie VIS',en:'VIS technology',
  sfr:'Tri du verre par blanc et couleurs',sen:'Sorting glass into clear and coloured',
  pfr:['Des caméras haute résolution dans le domaine visible trient le verre par couleur ou détectent les impuretés.','Chaque particule est examinée à la lumière pour vérifier si la lumière la traverse ou non.','La lumière ne passe pas : c’est un corps étranger (CSP, matières organiques, métal) et la machine l’élimine.','La lumière passe : c’est du verre, trié selon blanc ou couleurs.'],
  pen:['High-resolution cameras working in the visible range sort glass by colour or detect impurities.','Each particle is examined under light to check whether light passes through it or not.','Light does not pass: it is a foreign body (CSP, organic matter, metal) and the machine rejects it.','Light passes: it is glass, sorted as clear or coloured.'],
  dfr:['Blanc','Couleurs','CSP : céramique, pierre, porcelaine','Matières organiques'],den:['Clear','Coloured','CSP: ceramic, stone, porcelain','Organic matter']},
 {id:'uv',n:4,tech:true,fr:'Technologie UV',en:'UV technology',
  sfr:'Détection des matériaux invisibles à l’œil nu',sen:'Detecting materials invisible to the naked eye',
  pfr:['Elle complète la technologie VIS en fonctionnant dans le domaine ultraviolet.','Elle identifie des substances perturbatrices qui ne sont pas détectables dans le domaine visible.','Principe : on teste la réaction de différents matériaux à la lumière UV pour distinguer le verre creux ou plat des autres types de verre.','Exemple : différencier le verre au plomb et les vitrocéramiques.'],
  pen:['It complements VIS by working in the ultraviolet range.','It identifies disturbing substances that cannot be detected in the visible range.','Principle: the reaction of different materials to UV light is tested, to tell hollow or flat glass from other types of glass.','Example: telling lead glass and glass-ceramics apart.'],
  dfr:['Verre au plomb','Vitrocéramiques','Verre creux / plat'],den:['Lead glass','Glass-ceramics','Hollow / flat glass']},
 {id:'nir',n:5,tech:true,fr:'Technologie NIR',en:'NIR technology',
  sfr:'Séparation des plastiques et autres matériaux',sen:'Separating plastics and other materials',
  pfr:['Le proche infrarouge (NIR) détecte les différences entre les matériaux dans une gamme de longueurs d’onde invisible à l’œil nu.','Ces capteurs identifient le modèle de réflexion caractéristique de chaque matériau.','Cela permet de distinguer les plastiques et autres matériaux des débris de verre recyclé, et de les séparer.'],
  pen:['Near-infrared (NIR) detects differences between materials in a range of wavelengths invisible to the naked eye.','These sensors identify the characteristic reflection pattern of each material.','This makes it possible to tell plastics and other materials from recycled glass debris, and to separate them.'],
  dfr:['Verre','Plastiques','Papier','Métaux','Autres'],den:['Glass','Plastics','Paper','Metals','Others']},
 {id:'ind',n:6,tech:true,fr:'Capteurs inductifs',en:'Inductive sensors',
  sfr:'Détection et élimination des métaux',sen:'Detecting and removing metals',
  pfr:['Les capteurs inductifs détectent les pièces métalliques dans le flux de verre grâce aux variations du champ électromagnétique.','Lorsque les métaux s’approchent, la perturbation du champ magnétique est enregistrée et la position exacte des pièces métalliques est identifiée en même temps.','Détection fiable de tous types de métaux, pour un verre recyclé plus pur et conforme aux exigences du marché.','Les trieuses de verre CLARITY utilisent cette technologie pour trier efficacement tous types de matériaux métalliques.'],
  pen:['Inductive sensors detect metal pieces in the glass stream through variations in the electromagnetic field.','When metals come close, the disturbance of the magnetic field is recorded and the exact position of the metal pieces is identified at the same time.','Reliable detection of all types of metal, for purer recycled glass that meets market requirements.','CLARITY glass sorters use this technology to efficiently sort all types of metallic materials.'],
  dfr:['Bouchons couronne','Capsules aluminium','Vis / écrous','Agrafes','Fil métallique'],den:['Crown caps','Aluminium capsules','Screws / nuts','Staples','Metal wire']},
 {id:'nozzle',n:7,fr:'Buses d’éjection',en:'Ejection nozzles',
  sfr:'Un jet d’air sur la particule visée',sen:'An air jet on the targeted particle',
  pfr:['Une rangée de buses d’air comprimé couvre toute la largeur du flux.','Dès qu’une particule indésirable est repérée, le système calcule sa position exacte et déclenche la ou les buses en face d’elle, pendant quelques millisecondes.','Le jet d’air dévie uniquement la particule visée vers la sortie « refus », sans perturber le verre voisin.','Une buse bouchée ou un manque de pression d’air laisse passer des indésirables : à contrôler en priorité en maintenance.'],
  pen:['A row of compressed-air nozzles covers the full width of the stream.','As soon as an unwanted particle is spotted, the system computes its exact position and fires the nozzle(s) facing it for a few milliseconds.','The air jet deflects only the targeted particle to the “reject” outlet, without disturbing the neighbouring glass.','A blocked nozzle or low air pressure lets contaminants through: check it first during maintenance.']},
 {id:'out',n:8,fr:'Sorties : bon verre / refus',en:'Outlets: good glass / reject',
  sfr:'Deux flux séparés',sen:'Two separate streams',
  pfr:['Un séparateur (diviseur) sépare les deux flux.','Bon verre : trié en blanc et couleurs, il part vers la suite du process.','Refus : CSP, métaux, plastiques et autres indésirables sont évacués.','Objectif de l’affiche Sibelco : jusqu’à 99,9 % de précision à la fin du process.'],
  pen:['A splitter separates the two streams.','Good glass: sorted into clear and coloured, it goes on to the rest of the process.','Reject: CSP, metals, plastics and other contaminants are removed.','Target on the Sibelco poster: up to 99.9% precision at the end of the process.']}
];

/* Les « grains » qui circulent : couleur, et la technologie qui repère les indésirables (det) */
//MODIFIABLE : les grains de verre et d'indésirables qui circulent (couleur c, fréquence w)
const M3_GRAINS=[
 {c:'#cfe9f3',w:5},{c:'#47b062',w:3},{c:'#a1713b',w:3},                         // verre : blanc, vert, brun
 {c:'#6f7378',det:'vis',w:1.2},                                                   // pierre / CSP -> VIS
 {c:'#dfe0f6',det:'uv',w:1.2},                                                    // vitrocéramique / plomb -> UV
 {c:'#2f80d8',det:'nir',w:1.2},                                                   // plastique -> NIR
 {c:'#bcc3ca',det:'ind',w:1.2}                                                    // métal -> inductif
];

/* ---------- petits outils de géométrie ---------- */
const m3={
 hx(h){ h=h.replace('#',''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; },
 dist(a,b){ return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]); },
 lerp(a,b,t){ return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]; },
 mean(ps){ const c=[0,0,0]; ps.forEach(p=>{c[0]+=p[0];c[1]+=p[1];c[2]+=p[2];}); return [c[0]/ps.length,c[1]/ps.length,c[2]/ps.length]; },
 normal(p){ let x=0,y=0,z=0; for(let i=0;i<p.length;i++){ const a=p[i],b=p[(i+1)%p.length]; x+=(a[1]-b[1])*(a[2]+b[2]); y+=(a[2]-b[2])*(a[0]+b[0]); z+=(a[0]-b[0])*(a[1]+b[1]); } const l=Math.hypot(x,y,z)||1; return [x/l,y/l,z/l]; },
 /* un quadrilatère trop grand est découpé en petites cases (sinon le tri « du fond vers l'avant » se trompe) */
 splitQuad(q,max){
   const nu=Math.max(1,Math.ceil(m3.dist(q[0],q[1])/max)), nv=Math.max(1,Math.ceil(m3.dist(q[0],q[3])/max)), out=[];
   const P=(u,v)=>m3.lerp(m3.lerp(q[0],q[1],u),m3.lerp(q[3],q[2],u),v);
   for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) out.push([P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv)]);
   return out;
 },
 splitTri(t,max,out,depth){
   const e=[m3.dist(t[0],t[1]),m3.dist(t[1],t[2]),m3.dist(t[2],t[0])], k=e.indexOf(Math.max(...e));
   if(e[k]<=max||(depth||0)>6){ out.push(t); return; }
   const a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], mid=m3.lerp(a,b,.5);
   m3.splitTri([a,mid,c],max,out,(depth||0)+1); m3.splitTri([mid,b,c],max,out,(depth||0)+1);
 },
 /* transforme un ensemble de polygones en « solide » : normales tournées vers l'extérieur (pour cacher les faces de dos) */
 solid(polys,col,tag,g,T,o){
   o=o||{}; const C=m3.hx(col);
   polys=polys.map(p=>p.map(q=>T?T(q):q));
   const all=[]; polys.forEach(p=>p.forEach(q=>all.push(q))); const cen=m3.mean(all);
   return polys.map(p=>{
     const ctr=m3.mean(p); let n=m3.normal(p);
     if(n[0]*(ctr[0]-cen[0])+n[1]*(ctr[1]-cen[1])+n[2]*(ctr[2]-cen[2])<0){ p=p.slice().reverse(); n=[-n[0],-n[1],-n[2]]; }
     let c=C; if(o.top&&n[1]>.9) c=m3.hx(o.top);
     return {p,n,ctr,c,tag:tag||'',g:g||'ext',a:o.a||1,dec:!!o.dec};
   });
 },
 box(x0,x1,y0,y1,z0,z1,col,tag,g,T,o){
   const P=(x,y,z)=>[x,y,z];
   const q=[ [P(x0,y0,z0),P(x1,y0,z0),P(x1,y1,z0),P(x0,y1,z0)], [P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],
             [P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0)], [P(x1,y0,z0),P(x1,y0,z1),P(x1,y1,z1),P(x1,y1,z0)],
             [P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1)], [P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)] ];
   let polys=[]; q.forEach(f=>{ m3.splitQuad(f,(o&&o.cell)||.7).forEach(c=>polys.push(c)); });
   return m3.solid(polys,col,tag,g,T,o);
 },
 /* prisme : un contour 2D CONVEXE (prof) extrudé le long d'un axe ('z' : contour en x,y ; 'x' : contour en z,y ; 'y' : contour en x,z) */
 extrude(prof,ax,a0,a1,col,tag,g,T,o){
   const M=(u,v,a)=>ax==='z'?[u,v,a]:ax==='x'?[a,v,u]:[u,a,v], polys=[], n=prof.length, cell=(o&&o.cell)||.7;
   for(let i=0;i<n;i++){ const j=(i+1)%n; m3.splitQuad([M(prof[i][0],prof[i][1],a0),M(prof[j][0],prof[j][1],a0),M(prof[j][0],prof[j][1],a1),M(prof[i][0],prof[i][1],a1)],cell).forEach(c=>polys.push(c)); }
   [a0,a1].forEach(a=>{
     const ring=prof.map(p=>M(p[0],p[1],a)), c=m3.mean(ring);
     for(let i=0;i<n;i++) m3.splitTri([c,ring[i],ring[(i+1)%n]],cell*1.3,polys);
   });
   return m3.solid(polys,col,tag,g,T,o);
 },
 circle(cx,cy,r,n){ const o=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2; o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]); } return o; }
};

/* ---------- construction d'une machine (liste de faces + points utiles) ---------- */
const M3_SCENES={};
/* EXPLICATION SUPPLÉMENTAIRE : CONSTRUIRE UNE MACHINE 3D
 Une machine = une liste de FACES (polygones) étiquetées : tag = repère auquel elles appartiennent (feed, chute, vis...),
 g = "ext" (carter visible) ou "int" (intérieur, visible seulement en Vue interne). Les formes viennent des outils m3.box / m3.extrude,
 puis T() déplace/met à l'échelle l'intérieur pour chaque marque (tableau tf). Le résultat est mis en cache (M3_SCENES) :
 la machine n'est calculée qu'une fois par marque. S.pins = position 3D des 8 repères ; S.path = trajets du verre.
*/
function m3Build(brand){
  if(M3_SCENES[brand]) return M3_SCENES[brand];
  const F=[], add=a=>{ a.forEach(f=>F.push(f)); };
  /* réglage de l'intérieur (même principe sur les 3 marques) à l'échelle de chaque carter : s = échelle, zs = largeur, ox/oy = position */
  const tf={redwave:{s:.88,zs:1,ox:0,oy:.35}, binder:{s:.85,zs:1.15,ox:0,oy:.25,rot:true}, steinert:{s:.92,zs:1,ox:-.35,oy:.3}}[brand];
  const T=tf.rot?(p=>[tf.ox+tf.zs*p[2], tf.oy+tf.s*p[1], -tf.s*p[0]]):(p=>[tf.ox+tf.s*p[0], tf.oy+tf.s*p[1], tf.zs*p[2]]);
  const W=.8, DK='#2c323a';
  const chuteY=x=>1.62-.827*(x+.75);                      // hauteur de la goulotte (pente)

  /* ===== INTERIEUR (identique en principe sur les 3 marques) ===== */
  add(m3.box(-1.35,-.75,1.6,1.74,-W,W,'#9aa5b0','feed','int',T));                         // plateau vibrant
  add(m3.box(-1.15,-.85,1.74,1.9,-.3,.3,'#5b6670','feed','int',T));                        // moteur vibrant
  add(m3.box(-1.35,-.75,1.74,1.8,-W,-W+.05,'#7d8792','feed','int',T)); add(m3.box(-1.35,-.75,1.74,1.8,W-.05,W,'#7d8792','feed','int',T));
  add(m3.extrude([[-.75,1.62],[0,1],[0,.94],[-.75,1.56]],'z',-W,W,'#b4bec8','chute','int',T));    // goulotte
  /* capteurs inductifs : barre sous la goulotte */
  const ci=[[-.5,chuteY(-.5)-.07],[-.1,chuteY(-.1)-.07],[-.1,chuteY(-.1)-.17],[-.5,chuteY(-.5)-.17]];
  add(m3.extrude(ci,'z',-W+.04,W-.04,'#0b8f7e','ind','int',T));
  for(let i=0;i<6;i++){ const z=-W+.2+i*(2*W-.4)/5; add(m3.extrude([[-.46,chuteY(-.46)-.175],[-.14,chuteY(-.14)-.175],[-.14,chuteY(-.14)-.2],[-.46,chuteY(-.46)-.2]],'z',z-.07,z+.07,'#5fe3cf','ind','int',T)); }
  /* modules de détection côté +x : VIS (haut), UV (milieu), NIR (bas) */
  [['vis',1.36,'#f2b705','#394a5d'],['uv',.96,'#9b5cff','#39325a'],['nir',.56,'#ff6a3d','#54403a']].forEach(([id,y0,hi,body])=>{
    add(m3.box(.78,1.02,y0,y0+.14,-W,W,body,id,'int',T));
    add(m3.box(.74,.78,y0+.02,y0+.12,-W+.03,W-.03,hi,id,'int',T));
  });
  add(m3.box(-.3,-.17,.55,.85,-W,W,'#e6ecf2','vis','int',T)); add(m3.box(-.17,-.14,.58,.82,-W+.04,W-.04,'#f2b705','vis','int',T));   // panneau lumineux de fond
  /* buses : barre + 16 petits becs */
  add(m3.box(.3,.42,.44,.6,-W,W,'#505a64','nozzle','int',T));
  for(let i=0;i<16;i++){ const z=-W+.05+i*(2*W-.1)/15; add(m3.extrude(m3.circle(z,.52,.02,6),'x',.42,.49,'#d9dee3','nozzle','int',T,{cell:2})); }
  /* trémies : bon verre (bleu) / refus (rouge) + séparateur */
  add(m3.extrude([[.08,.3],[.74,.3],[.58,0],[.24,0]],'z',-W,W,'#7fb4e2','out','int',T,{top:'#274a68'}));
  add(m3.extrude([[.84,.3],[1.46,.3],[1.32,0],[.96,0]],'z',-W,W,'#d9463d','out','int',T,{top:'#6b1f1b'}));
  add(m3.extrude([[.72,.1],[.84,.1],[.78,.44]],'z',-W,W,'#9aa5b0','out','int',T));

  /* ===== EXTERIEUR : une branche par marque ===== */
  if(brand==='redwave'){
    const R='#d7261e', R2='#ee4a3f';
    add(m3.box(-1.8,1.7,0,.3,-1.05,1.05,'#6d7782','base','ext'));                                  // châssis
    [[-1.6,-.95],[1.5,-.95],[-1.6,.95],[1.5,.95]].forEach(([x,z])=>add(m3.box(x-.1,x+.1,.3,.34,z-.1,z+.1,'#444c55','base','ext')));
    add(m3.extrude([[-1.55,.3],[1.45,.3],[1.6,.55],[1.6,1.55],[1.0,2.15],[-1.0,2.2],[-1.55,1.7]],'z',-1,1,R,'hood','hood'));        // grand carter rouge
    for(const sg of [1,-1]){                                                                                                  // portes d'accès (les 2 côtés)
      for(let i=0;i<5;i++) add(m3.box(-1.25+i*.62,-1.21+i*.62,.5,1.75,sg>0?1:-1.03,sg>0?1.03:-1,'#9a1913','door','hood',null,{dec:true,cell:3}));
      for(let i=0;i<4;i++) add(m3.box(-1.0+i*.62,-.82+i*.62,1.05,1.12,sg>0?1:-1.045,sg>0?1.045:-1,'#f3f4f6','door','hood',null,{dec:true,cell:3}));
    }
    add(m3.box(1.6,1.64,.6,1.5,-.9,.9,'#f0f2f4','door','hood',null,{dec:true,cell:3}));                                          // plaque
    /* cadre gris + convoyeur d'alimentation côté entrée (x<0) */
    [[-2.2,-.9],[-1.7,-.9],[-2.2,.9],[-1.7,.9]].forEach(([x,z])=>add(m3.box(x-.04,x+.04,0,1.85,z-.04,z+.04,'#c8cdd2','frame','ext')));
    add(m3.box(-2.25,-1.65,1.82,1.9,-.95,-.85,'#c8cdd2','frame','ext')); add(m3.box(-2.25,-1.65,1.82,1.9,.85,.95,'#c8cdd2','frame','ext'));
    add(m3.box(-2.25,-1.6,1.9,2.0,-.7,.7,'#7c858e','feed','ext'));
    add(m3.box(-2.25,-1.6,1.0,1.04,-.9,.9,'#c8cdd2','frame','ext'));
  }else if(brand==='binder'){
    const BL='#1f7ac8', GR='#dde1e6', BL2='#176099';
    add(m3.box(-2,2.3,0,.22,-1.75,1.75,'#c4c9cf','base','ext'));                                                                   // socle gris
    add(m3.box(-2,2.3,.22,.27,-1.7,1.7,'#aab0b7','base','ext'));
    const arch=[]; for(let i=0;i<=16;i++){ const a=i/16*Math.PI; arch.push([1.45*Math.cos(a),.22+1.9*Math.sin(a)]); }
    const edges=[-1.55,-.95,-.45,.15,.75,1.55]; const cols=[GR,BL,GR,BL,GR];
    for(let i=0;i<5;i++) add(m3.extrude(arch,'x',edges[i],edges[i+1],cols[i],'hood','hood'));                                       // dôme à bandes bleu / gris
    add(m3.extrude([[-.9,.22],[.9,.22],[.9,1.25],[.55,1.5],[-.55,1.5],[-.9,1.25]],'x',1.55,2.05,BL2,'hood','hood'));               // nez bleu
    add(m3.box(2.0,2.07,.45,1.15,-.6,.6,'#16222f','hood','hood'));                                                                  // vitre sombre
    /* ENTREE DU VERRE SUR LE COTE (+z) : convoyeur incliné qui vient déposer le calcin sur l'extracteur vibrant */
    add(m3.extrude([[1.0,1.38],[2.9,2.05],[2.9,2.15],[1.0,1.48]],'x',-.95,.95,'#3b4148','feed','ext'));                              // bande
    for(const sx of [-.95,.9]) add(m3.extrude([[1.0,1.48],[2.9,2.15],[2.9,2.3],[1.0,1.63]],'x',sx,sx+.05,'#8b9299','feed','ext'));   // rebords
    for(const [zz,hh] of [[1.9,1.62],[2.7,2.1]]) for(const sx of [-.8,.8]) add(m3.box(sx-.04,sx+.04,0,hh,zz-.04,zz+.04,'#8b9299','frame','ext'));
    add(m3.box(-.95,.95,.0,.0+.05,2.45,3.1,'#aab0b7','base','ext'));
  }else{
    const Y='#e8b800', DKG='#5a616a', ST='#8b9299';
    [[-1.65,-.85],[1.0,-.85],[-1.65,.85],[1.0,.85]].forEach(([x,z])=>add(m3.box(x-.09,x+.09,0,.25,z-.09,z+.09,ST,'base','ext')));
    add(m3.box(-1.75,1.1,.2,.25,-.97,.97,ST,'base','ext'));
    add(m3.box(-1.75,1.1,.25,1.0,-.97,.97,Y,'hood','hood'));                                                                        // caisson jaune
    add(m3.extrude([[-1.75,1.0],[1.1,1.0],[1.1,1.75],[.45,2.2],[-1.2,2.25],[-1.75,1.85]],'z',-.97,.97,DKG,'hood','hood'));        // capot gris foncé
    [-1.3,-.9].forEach(x=>add(m3.extrude(m3.circle(x,.55,.13,12),'y',2.1,2.5,'#b9c0c7','base','ext',null,{cell:2})));
    /* extracteur vibrant sur son bâti, côté entrée (x<-1.75) */
    [[-2.5,-.8],[-1.85,-.8],[-2.5,.8],[-1.85,.8]].forEach(([x,z])=>add(m3.box(x-.05,x+.05,0,1.95,z-.05,z+.05,ST,'frame','ext')));
    add(m3.box(-2.55,-1.8,1.9,2.0,-.88,.88,ST,'frame','ext'));
    add(m3.box(-2.45,-1.75,2.0,2.14,-.7,.7,'#4b5057','feed','ext')); add(m3.box(-2.45,-1.75,2.14,2.34,-.7,-.62,'#4b5057','feed','ext')); add(m3.box(-2.45,-1.75,2.14,2.34,.62,.7,'#4b5057','feed','ext'));
    add(m3.box(-2.3,-1.9,1.7,1.9,-.4,.4,Y,'feed','ext'));
  }

  /* trajectoire du verre (coordonnées de l'intérieur, converties) : alimentation -> goulotte -> chute -> buses -> sortie */
  const bz=(a,b,c,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*c[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*c[1]];
  const E=[0,1.0], P1=[.28,.78], N=[.52,.5];
  const path={
    feed:t=>[-1.3+.55*t, 1.8-.14*t],
    chute:t=>{ const x=-.75+.75*t; return [x,chuteY(x)+.05]; },
    fall:t=>bz(E,P1,N,t),
    acc:t=>bz(N,[.56,.3],[.55,.02],t),
    rej:t=>bz(N,[.98,.46],[1.2,.02],t),
    det:{vis:.1,uv:.45,nir:.75}
  };
  /* repères numérotés (3D, au centre de la machine) */
  const pins={feed:[-1.05,1.95,0],chute:[-.4,1.5,0],vis:[1.06,1.43,0],uv:[1.06,1.03,0],nir:[1.06,.63,0],ind:[-.3,chuteY(-.3)-.26,0],nozzle:[.36,.52,0],out:[.9,.02,0]};
  const pinsW={}; Object.keys(pins).forEach(k=>pinsW[k]=T(pins[k]));
  /* rideaux de lumière VIS / UV / NIR vers le flux */
  const beams=['vis','uv','nir'].map(id=>{
    const y0={vis:1.43,uv:1.03,nir:.63}[id], tt=path.det[id], tp=path.fall(tt);
    return {id,p:[T([.74,y0,-W]),T([.74,y0,W]),T([tp[0],tp[1],W]),T([tp[0],tp[1],-W])]};
  });
  const S={hoodA:tf.rot?.07:.16,sideYaw:tf.rot?1.17:-.4,faces:F,T,tf,W,path,pins:pinsW,beams,coil:T([-.3,chuteY(-.3)-.12,0]),coilL:[-.3,chuteY(-.3)-.12,0],zmax:tf.zs*(W-.08)};
  M3_SCENES[brand]=S; return S;
}

/* ---------- l'état de la visionneuse (gardé quand on change de langue) ---------- */
const M3S={brand:'redwave',sel:null,model:0,yaw:-.62,pitch:.32,dist:6.2,tx:0,ty:1.05,tz:0,tgt:null,auto:true,flow:true,xr:0,xrT:0,parts:[],bursts:[],t:0,spawn:0,idle:0,raf:0,guided:false};
const m3tr=(fr,en)=>lang==='en'?en:fr;
/*  TEXTES MODIFIABLES DIRECTEMENT DANS L'APPLI (page « Machines 3D »)
 Les classes 3 et 4 voient un bouton «  Modifier les textes » en haut de la page. En mode modification, les textes entourés
 en pointillés (titre et introduction AU-DESSUS, aide sur la machine, texte SOUS la machine, panneau de DROITE) deviennent écrivables.
 Chaque texte est enregistré tout seul quand on clique à côté (dans le navigateur, par langue FR ou EN, et inclus dans la sauvegarde).
 Si rien n'a été modifié, ce sont les textes d'origine de M3_TXT_DEFAULT (ci-dessous) et de M3_PARTS qui s'affichent.
 Le texte « sous la machine » est vide par défaut : il n'apparaît que si quelqu'un l'écrit. */
const M3_TXT_KEY='sibelco_m3_texts_v1';
//  MODIFIABLE : textes d'origine [français, anglais] de chaque zone (utilisés tant que personne ne les a changés dans l'appli)
const M3_TXT_DEFAULT={
  title:['Les trieurs optiques en 3D','Optical sorters in 3D'],
  intro:['Choisissez une marque, faites tourner la machine, puis touchez un repère numéroté (ou une technologie) pour comprendre chaque étape. Les technologies VIS, UV, NIR et inductive s’appliquent aux 3 marques ; leur présence dépend du modèle.','Pick a brand, rotate the machine, then tap a numbered marker (or a technology) to understand each step. VIS, UV, NIR and inductive technologies apply to all 3 brands; which ones are fitted depends on the model.'],
  hint:['Glisser : tourner · Molette / pincer : zoom','Drag: rotate · Wheel / pinch: zoom'],
  below:['',''],
  startTitle:['Par où commencer ?','Where to start?'],
  startIntro:['Le verre broyé est étalé en nappe fine, glisse devant les capteurs, puis un jet d’air éjecte chaque indésirable. Suivez le chemin dans l’ordre :','The crushed glass is spread into a thin layer, slides past the sensors, then an air jet ejects each contaminant. Follow the path in order:'],
  startNote:['Les points colorés qui circulent sont des morceaux de verre (clair, vert, brun) et des indésirables : pierre, vitrocéramique, plastique, métal. Chacun est repéré par la technologie qui le voit.','The moving dots are glass pieces (clear, green, brown) and contaminants: stone, glass-ceramic, plastic, metal. Each one is spotted by the technology that can see it.']
};
let M3_ED={}; try{ M3_ED=JSON.parse(localStorage.getItem(M3_TXT_KEY))||{}; }catch(e){ M3_ED={}; }   // M3_ED = textes modifiés par les utilisateurs
function m3SaveEd(){ try{ localStorage.setItem(M3_TXT_KEY,JSON.stringify(M3_ED)); toast(L('Texte enregistré','Text saved')); }catch(e){ toast(T('storage_full')); } }
// m3Txt('title') : renvoie le texte modifié s'il existe, sinon le texte d'origine, dans la langue en cours
function m3Txt(key){ const o=M3_ED[lang+'.'+key]; if(o!==undefined) return o; const d=M3_TXT_DEFAULT[key]; return lang==='en'?d[1]:d[0]; }
// m3PartTxt(repère,'t'|'s'|'p') : titre, sous-titre ou paragraphes d'un repère numéroté (texte modifié sinon M3_PARTS)
function m3PartTxt(p,f){ const o=M3_ED[lang+'.part.'+p.id+'.'+f]; if(o!==undefined) return o; return f==='t'?m3tr(p.fr,p.en):f==='s'?m3tr(p.sfr,p.sen):m3tr(p.pfr,p.pen); }
const m3CanEdit=()=>!!(settings&&settings.cls>=3);        // seuls les classes 3 et 4 peuvent modifier
// m3Ed(clé) : ajoute à un élément HTML les attributs qui le rendent écrivable (uniquement en mode modification)
const m3Ed=(key,ph)=>(M3S.edit&&m3CanEdit())?` contenteditable="true" spellcheck="true" data-k="${key}" data-ph="${esc(ph||'')}" onblur="m3Blur(this)"`:'';
function m3Blur(el){            // quand on quitte un texte : on enregistre ce qui a été écrit
  const v=el.tagName==='UL'?[...el.querySelectorAll('li')].map(li=>li.innerText.trim()).filter(Boolean):el.innerText.trim();
  M3_ED[lang+'.'+el.dataset.k]=v; m3SaveEd();
}
function m3EditToggle(){ M3S.edit=!M3S.edit; renderMachines3D(); }
function m3EditReset(){
  if(!confirm(L('Rétablir les textes d’origine de cette page (langue en cours) ?','Restore this page’s original texts (current language)?'))) return;
  Object.keys(M3_ED).forEach(k=>{ if(k.indexOf(lang+'.')===0) delete M3_ED[k]; }); m3SaveEd(); renderMachines3D();
}

const m3Part=id=>M3_PARTS.find(p=>p.id===id);
const m3Avail=id=>{ const ms=M3_MODELS[M3S.brand]||[]; if(!ms.length||!M3_TECH[id]) return true; const m=ms[M3S.model]||ms[0]; return !m.tech||m.tech.indexOf(id)>=0; };

/* La carte d'entrée affichée en tête de la rubrique Présentation */
function m3Card(){
  return `<div class="card tcard m3card" onclick="renderMachines3D()" tabindex="0" onkeydown="if(event.key==='Enter')renderMachines3D()"><div class="cover c-presentation m3cover fill"><img src="${illU('trio')}" alt="" loading="lazy">
    <span class="m3badge">3D</span></div><h3>${esc(L('Les trieurs en 3D : Redwave, Binder+Co, Mogensen','Sorters in 3D: Redwave, Binder+Co, Mogensen'))}</h3>
    <div class="meta"><span>${esc(L('VIS · UV · NIR · inductif','VIS · UV · NIR · inductive'))}</span><span>${esc(L('Interactif','Interactive'))}</span></div></div>`;
}
/* ============================================================================
 ===================== MODÈLES 3D BLENDER (fichiers .glb) =====================
 Les modèles sont faits dans Blender puis exportés en .glb (Fichier > Exporter > glTF 2.0) dans le dossier modeles3d/.
 Ils s'affichent avec model-viewer (bibliothèque Google, copie locale lib/model-viewer.min.js) :
 rotation au doigt / à la souris, zoom, réalité augmentée sur tablette compatible.
 VUE ÉCLATÉE : l'animation du fichier va de « machine fermée » (0 s) à « machine éclatée » (end secondes, voir M3D_LIST) ;
 le curseur « Vue éclatée » choisit le moment de l'animation affiché.
 POUR AJOUTER UN MODÈLE : déposez le .glb dans modeles3d/, ajoutez une ligne dans M3D_LIST, et dans sw.js (liste OPTIONAL).
 TECHNOLOGIES : dans Blender, les matériaux TECH_VIS_… / TECH_NIR_… / TECH_UV_… / TECH_IND_… (Faisceau, Lum, Ligne) sont allumés ou
 éteints par m3dApply() selon la technologie choisie.
 Fichier Blender source : dossier Blender/ à côté de l'appli (TRIEURS_3D_v5_redwave_cxf.blend ; le Redwave y est refait aux cotes du plan constructeur).
============================================================================ */
let _mv=null;
/* Prépare la carte graphique SANS figer la page : tous les programmes d'affichage du modèle sont lancés en même temps, et le modèle
   apparaît quand ils sont prêts. À appeler dans l'événement 'before-render' d'un <model-viewer> (juste avant sa première image) ; 'load' attend ensuite mv._warm. Si la bibliothèque change, on passe simplement à la suite. */
function mvWarm(mv){
  try{
    const sym=n=>{ for(let o=mv;o;o=Object.getPrototypeOf(o)){ const s=Object.getOwnPropertySymbols(o).find(x=>x.description===n); if(s) return mv[s]; } };
    const sc=sym('scene'), rd=sym('renderer'), r=rd&&rd.threeRenderer, cam=sc&&(sc.camera||(sc.getCamera&&sc.getCamera()));
    if(!r||!cam||typeof r.compileAsync!=='function') return Promise.resolve();
    const p=r.compileAsync(sc,cam); sc.visible=false;
    const fin=()=>{ sc.visible=true; try{ sc.queueRender&&sc.queueRender(); }catch(e){} };
    return Promise.race([p,new Promise(z=>setTimeout(z,6000))]).then(fin,fin);
  }catch(e){ return Promise.resolve(); }
}
function loadModelViewer(){
  if(window.customElements&&customElements.get('model-viewer')) return Promise.resolve();
  if(_mv) return _mv;
  _mv=new Promise((res,rej)=>{
    const tryLoad=(src,next)=>{ const s=document.createElement('script'); s.type='module'; s.src=src;
      s.onload=()=>customElements.whenDefined('model-viewer').then(res); s.onerror=()=>{ s.remove(); next?tryLoad(next,null):(_mv=null,rej(new Error('mv'))); }; document.head.appendChild(s); };
    tryLoad(LIB_LOCAL+'model-viewer.min.js',null);
  });
  return _mv;
}
// MODIFIABLE : les modèles 3D (un fichier .glb par marque, chacun avec les 4 technologies VIS, NIR, UV, inductif + le flux de verre)
// poi = points de la visite guidée : [y, z (hauteur), angle horizontal°, angle vertical°, distance m, x facultatif] en coordonnées Blender de la machine
// version des fichiers 3D : ajoutée à leur adresse (…glb?v=67) pour que les navigateurs prennent tout de suite la nouvelle version
// (GitHub les garde 10 min en cache). Mise à jour automatiquement par maj-version.ps1, en même temps que sw.js.
const APP_VER = 'v135';
const M3D_LIST=[
 // Redwave 1500 CXF 3W II (RW1405 / RW1406, Reims) : modèle refait d'après le plan coté 01-0000186_04 et la description technique CXF/CX
 {id:'redwave', file:'modeles3d/redwave.glb', col:'#d7261e', name:'Redwave 1500 CXF', orbit:'35deg 62deg auto',
  sub:['Trieur à goulotte 3 voies, 2 cheminées de 750 mm : goulotte vibrante, glissière, caméra et miroir sous le capot arrondi, sorties éjection 1 / passage / éjection 2','3-way chute sorter, 2 chimneys of 750 mm: vibrating feeder, slide, camera and mirror under the rounded hood, outlets eject 1 / pass / eject 2'],
  where:{vis:['Caméra multispectrale (une par cheminée) sous le capot arrondi : elle voit la ligne de détection par un miroir nettoyé à l’air comprimé. Éclairage LED juste sous la fin de la glissière.','Multispectral camera (one per chimney) under the rounded hood: it sees the detection line through a mirror cleaned with compressed air. LED lighting just below the end of the slide.'],
         nir:['Caméra NIR au même emplacement (sous le capot, par le miroir) ; lampe halogène dans l’unité d’éclairage sous la glissière.','NIR camera in the same place (under the hood, through the mirror); halogen lamp in the lighting unit below the slide.'],
         uv:['Caméra UV sous le capot, par le miroir ; lampe UV dans l’unité d’éclairage sous la glissière.','UV camera under the hood, through the mirror; UV lamp in the lighting unit below the slide.'],
         ind:['Capteur multimatériaux (inductif, en option) sous la fin de la glissière : les métaux partent en éjection 2.','Multi-material sensor (inductive, optional) under the end of the slide: metals go to eject 2.']},
  poi:{alim:[1.2,2.15,40,55,3.0],goulotte:[0.24,1.68,60,65,1.9],vis:[-0.2,1.75,55,70,2.2],uv:[-0.2,1.72,55,72,2.1],nir:[-0.2,1.72,55,72,2.1],ind:[0.12,1.5,60,70,1.6],buses:[0.03,1.33,65,80,1.5],air:[1.05,1.45,-125,70,2.4,-1],sorties:[0,0.6,60,85,3.0]}},
 // Binder+Co CLARITY CLN14 3w/T/VIS-CPL_LEAD (BIN80, K1487, Reims) : modèle refait d'après le dessin XMKP1648, l'implantation XMPK1663 et la nomenclature
 {id:'binder', file:'modeles3d/binder-clarity.glb', col:'#1f6fc2', name:'Binder+Co Clarity CLN14', orbit:'35deg 62deg auto',
  sub:['Trieur à goulotte 3 voies (2 voies de 700 mm) : goulotte vibrante, goulotte en verre / quartz à 60°, éclairage SOUS la goulotte, capot arrière qui s’enlève, sorties passage / éjection 2 / éjection 1','3-way chute sorter (2 tracks of 700 mm): vibrating feeder, 60° glass / quartz chute, lighting UNDER the chute, removable rear hood, outlets pass / eject 2 / eject 1'],
  where:{vis:['Caméras dans le boîtier caméra (100) au-dessus de la goulotte en verre / quartz (500). La lampe LED VIS (510) est SOUS la goulotte : la lumière traverse la goulotte et le verre (transmission).','Cameras in the camera housing (100) above the glass / quartz chute (500). The VIS LED lamp (510) is UNDER the chute: light goes through the chute and the glass (transmission).'],
         nir:['Pas de NIR sur la CLN14 de Reims (VIS + UV-F) : le schéma montre où il se placerait, dans le boîtier caméra au-dessus de la goulotte.','No NIR on the Reims CLN14 (VIS + UV-F): the model shows where it would sit, in the camera housing above the chute.'],
         uv:['Lampe UV-F (fluorescence) dans la lampe de tri 510, sous la goulotte : détection du verre au plomb (option « CPL_LEAD ») par les caméras du boîtier 100.','UV-F (fluorescence) lamp in sorting lamp 510, under the chute: lead glass detection (“CPL_LEAD” option) by the cameras of housing 100.'],
         ind:['Capteurs inductifs (option) sous la fin de la goulotte : les métaux sont soufflés en éjection 2.','Inductive sensors (option) under the end of the chute: metals are blown to eject 2.']},
  poi:{alim:[1.45,2.2,40,55,3.0],goulotte:[0.49,1.82,60,62,1.9],vis:[0.35,1.68,75,88,1.8],uv:[0.35,1.68,75,88,1.8],nir:[0.35,1.68,75,88,1.8],ind:[0.36,1.58,60,70,1.6],buses:[0.42,1.48,65,78,1.5],air:[1.18,1.45,110,70,2.2,1.0],sorties:[0,0.6,60,85,3.0]}},
 {id:'mogensen', file:'modeles3d/mogensen.glb', col:'#4b4e52', name:'Mogensen',
  sub:['Trieur compact : alimentation vibrante bleue au-dessus, capot nervuré et face avant qui s’enlèvent, 2 voyants verts','Compact sorter: blue vibrating feeder on top, ribbed cover and front panel that come off, 2 green lights'],
  where:{vis:['Caméra VIS à l’avant ; rétro-éclairage LED à l’arrière du rideau de verre.','VIS camera at the front; LED backlight behind the glass curtain.'],
         nir:['Caméra NIR et lampe halogène en haut, sous le capot nervuré.','NIR camera and halogen lamp at the top, under the ribbed cover.'],
         uv:['Caméra UV et lampe UV à l’avant, en bas.','UV camera and UV lamp at the front bottom.'],
         ind:['Capteurs inductifs sous la fin de la goulotte.','Inductive sensors under the end of the chute.']},
  poi:{alim:[0.55,2.12,20,50,2.0],goulotte:[0.18,1.4,25,50,1.6],vis:[-0.25,1.25,25,72,1.5],uv:[-0.25,1.0,25,85,1.5],nir:[-0.12,1.32,25,55,1.5],ind:[0.12,1.3,25,48,1.2],buses:[0.1,0.92,25,80,1.3],sorties:[0,0.5,25,80,2.2]}}
];
// technologies : code du site, code dans le fichier 3D, couleur, image où l'indésirable passe devant la caméra (voir DET_FR dans Blender)
const M3D_TECH=[['vis','VIS','#f2b705',45],['nir','NIR','#ff6a3d',75],['uv','UV','#9b5cff',105],['ind','IND','#0fb5a0',135]];
/* ===== Contenu du diaporama de stage (traduit en français) ===== */
const M3D_HOW={
 vis:{titre:['Technologie VIS (lumière visible)','VIS technology (visible light)'],fr:'La technologie VIS trie le verre selon sa transparence : si la lumière traverse le morceau, c’est du verre.',en:'VIS sorts glass by transparency: if light passes through the piece, it is glass.',
  ok:['Transparent = verre','Transparent = glass'],ko:['Opaque = indésirable','Opaque = undesirable'],cont:['Pierre (grise)','Stone (grey)'],
  steps:[['Éclairage','une lumière visible (LED) éclaire le verre par l’arrière','Lighting','visible LED light shines through the glass from behind'],['Détection','la caméra mesure la lumière qui traverse chaque morceau','Detection','the camera measures the light passing through each piece'],['Analyse','l’ordinateur compare : transparent = verre, opaque = indésirable','Analysis','the computer compares: transparent = glass, opaque = undesirable'],['Éjection','les morceaux opaques sont soufflés par les jets d’air','Ejection','opaque pieces are blown out by air jets'],['Résultat','le verre propre continue vers la sortie « bon »','Result','clean glass continues to the “good” outlet']],
  plus:[['Simple et fiable, basée sur la transparence','Simple and reliable, based on transparency'],['Convient à toutes les couleurs, formes et tailles de verre','Suits all colours, shapes and sizes of glass'],['Efficacité élevée et régulière','High and consistent efficiency']],
  but:['Un verre de grande qualité avec un minimum d’indésirables.','High-quality glass with a minimum of undesirables.']},
 uv:{titre:['Technologie UV (ultraviolet)','UV technology (ultraviolet)'],fr:'La lumière UV fait briller certains matériaux (fluorescence) : on repère ainsi les indésirables, puis on les éjecte.',en:'UV light makes some materials glow (fluorescence), so undesirables can be found and ejected.',
  ok:['Non fluorescent = verre','Non-fluorescent = glass'],ko:['Fluorescent = indésirable','Fluorescent = undesirable'],cont:['Céramique fluorescente (blanche)','Fluorescent ceramic (white)'],
  steps:[['Éclairage UV','la lampe UV éclaire le flux de verre','UV lighting','the UV lamp lights the glass stream'],['Détection','la caméra UV capte la fluorescence','Detection','the UV camera captures the fluorescence'],['Analyse','le logiciel classe chaque morceau','Analysis','software classifies each piece'],['Éjection','les jets d’air retirent les morceaux fluorescents','Ejection','air jets remove fluorescent pieces'],['Résultat','le verre continue, les indésirables sont partis','Result','glass continues, undesirables are gone']],
  plus:[['Détection précise des matériaux fluorescents','Precise detection of fluorescent materials'],['Plastiques, céramiques et matières organiques brillent sous UV','Plastics, ceramics and organic matter glow under UV']],
  but:['Éliminer les indésirables fluorescents pour respecter les exigences qualité.','Remove fluorescent undesirables to meet quality requirements.']},
 nir:{titre:['Technologie NIR (proche infrarouge)','NIR technology (near-infrared)'],fr:'Chaque matériau absorbe et réfléchit l’infrarouge à sa façon : sa signature infrarouge révèle sa nature.',en:'Each material absorbs and reflects infrared its own way: its infrared signature reveals what it is.',
  ok:['Signature conforme = accepté','Matching signature = accepted'],ko:['Signature différente = éjecté','Different signature = ejected'],cont:['Plastique (bleu)','Plastic (blue)'],
  steps:[['Éclairage NIR','la lampe halogène envoie de l’infrarouge sur le flux','NIR lighting','the halogen lamp sends infrared onto the stream'],['Réflexion','chaque matériau renvoie le NIR à sa façon','Reflection','each material reflects NIR its own way'],['Détection','la caméra NIR lit la signature infrarouge','Detection','the NIR camera reads the infrared signature'],['Éjection','les morceaux non conformes sont soufflés','Ejection','non-matching pieces are blown out'],['Résultat','le verre accepté continue','Result','accepted glass continues']],
  plus:[['Plastiques, papier, bois, étiquettes','Plastics, paper, wood, labels'],['Céramiques, pierres, verres spéciaux','Ceramics, stones, special glass'],['Identifie la composition du matériau','Identifies the material composition']],
  but:['Trier les matériaux selon leur composition pour respecter les exigences qualité.','Sort materials by composition to meet quality requirements.']},
 ind:{titre:['Capteurs inductifs (détection des métaux)','Inductive sensors (metal detection)'],fr:'Le capteur crée un champ électromagnétique. Un métal qui le traverse crée des courants de Foucault qui modifient le signal. Ce ne sont pas des caméras : ce sont des bobines placées sous la goulotte.',en:'The sensor creates an electromagnetic field. A metal passing through it induces eddy currents that change the signal. These are not cameras: they are coils under the chute.',
  ok:['Pas de métal = accepté','No metal = accepted'],ko:['Métal détecté = éjecté','Metal detected = ejected'],cont:['Capsule métallique (gris métal)','Metal cap (metallic grey)'],
  steps:[['Champ magnétique','les bobines créent un champ','Magnetic field','the coils create a field'],['Induction','des courants de Foucault apparaissent dans le métal','Induction','eddy currents appear in the metal'],['Détection','le signal du capteur change','Detection','the sensor signal changes'],['Éjection','les métaux sont soufflés par les jets d’air','Ejection','metals are blown out by air jets'],['Résultat','le verre sans métal continue','Result','metal-free glass continues']],
  plus:[['Métaux ferreux et non ferreux','Ferrous and non-ferrous metals'],['Petites et grandes pièces, même à grande vitesse','Small and large pieces, even at high speed'],['Protège les équipements et améliore la qualité','Protects equipment and improves quality']],
  but:['Retirer tous les métaux pour protéger les équipements et garantir la qualité.','Remove all metals to protect equipment and guarantee quality.']}
};
const M3D_PROCESS=[['Collecte','points d’apport volontaire et centres de collecte'],['Réception','le verre ménager est livré sur le site'],['Préparation','broyage et séparation granulométrique'],['Déferraillage','aimants et courants de Foucault'],['Tri optique','caméras VIS, UV, NIR, couleur'],['Contrôle qualité','analyses et tests d’efficacité'],['Calcin final','matière première pour les verriers']];
const M3D_INDES=['Céramiques, pierres, porcelaine (CSP)','Verres spéciaux','Plastiques','Déchets industriels banals (plastique, papier, textile…)','Métaux non ferreux','Métaux ferreux','Poussières et fines'];
const M3D_VOCAB=[['Calcin','verre broyé, matière première des verriers'],['Tri optique','tri automatique par caméras et capteurs'],['Capteur','appareil qui mesure (caméra, bobine…)'],['Indésirable','tout ce qui n’est pas du bon verre'],['Jet d’air','souffle d’air comprimé qui éjecte un indésirable'],['Fluorescence','lumière émise par certains matériaux sous UV'],['Proche infrarouge (NIR)','lumière invisible qui révèle la composition'],['Courants de Foucault','courants créés dans un métal par un champ magnétique'],['Étalonnage','réglage de la machine par rapport à une référence'],['Fiche réflexe','fiche courte : bons réglages et gestes en cas de problème']];
/* ===== Visite guidée : une étape = un endroit de la machine + une explication ===== */
const M3D_TOUR=[
 {k:'ensemble',t:'Vue d’ensemble',x:m=>`Le ${m.name} est un trieur optique : il retire les indésirables du calcin. Le principe tient en 3 temps : <b>1. Détection</b> par les caméras et capteurs, <b>2. Analyse</b> par l’ordinateur, <b>3. Éjection</b> par air comprimé. Le capot s’enlève pour voir le flux de verre en fonctionnement.`},
 {k:'alim',t:'Alimentation vibrante',x:()=>`Le calcin arrive dans la trémie. L’auge vibrante l’étale en <b>une couche fine et régulière</b> sur toute la largeur de la machine : une particule cachée derrière une autre ne peut pas être analysée.`},
 {k:'goulotte',t:'Goulotte',x:()=>`Le verre glisse sur la goulotte, qui l’accélère et régularise sa vitesse. À la sortie, il forme un <b>rideau régulier</b> qui tombe devant les caméras : la machine peut ainsi calculer l’instant exact où il faudra souffler. Une goulotte encrassée ou usée modifie la trajectoire du verre.`},
 {k:'vis',tech:'vis'},{k:'uv',tech:'uv'},{k:'nir',tech:'nir'},{k:'ind',tech:'ind'},
 {k:'buses',t:'Rampe de buses et jets d’air',x:()=>`Derrière le rideau de verre, une <b>rampe de buses</b> couvre toute la largeur. Elle est alimentée en <b>air comprimé</b> par le collecteur, et chaque buse est commandée par une <b>électrovanne</b> (pilotée par la carte d’entrées/sorties). Quand l’ordinateur a repéré un indésirable, il calcule le moment où il passera devant la rampe et ouvre les buses en face <b>pendant quelques millisecondes</b> : le jet d’air dévie l’indésirable sans toucher le verre voisin.<br><br><b>Maintenance :</b> une buse bouchée ou une électrovanne en panne laisse passer des indésirables. D’où le <b>test des vannes</b> en mode maintenance (voir les fiches réflexes).`},
 {k:'air',t:'Vérification pneumatique',x:m=>(m.id==='redwave'
   ?`L’air comprimé arrive par l’<b>unité de maintenance</b> (vanne quart de tour, filtre 40 µm, régulateurs et manomètres), puis part par les tuyaux vers les <b>rampes de vannes</b>.<br><b>À vérifier :</b> pression d’arrivée <b>6 à 8 bar</b> ; pression aux vannes <b>4,5 à 5 bar</b> (450 à 500 kPa) ; filtre sans eau ni huile (purger la cuve) ; pas de fuite sur les raccords et flexibles ; aucune alarme de pression à l’écran ; test des vannes : chaque vanne doit claquer.<br>Avant tout démontage : vanne fermée, circuit purgé, <b>manomètre à 0 bar</b>.`
   :`L’air comprimé passe par une <b>unité de maintenance</b> (vanne, filtre, régulateur, manomètre) avant d’alimenter les électrovannes des buses.<br><b>À vérifier :</b> pressions d’arrivée et de service selon le constructeur, filtre sans eau ni huile, absence de fuite, aucune alarme de pression, test des vannes.<br>Avant tout démontage : circuit purgé, <b>manomètre à 0 bar</b>.`)
   +`<br><button class="small primary" style="margin-top:8px" onclick="openTuto('tpneu')">${L('Ouvrir le tuto « Vérification pneumatique »','Open the “Pneumatic check” tutorial')}</button>`},
 {k:'sorties',t:'Lame séparatrice et sorties',x:()=>`La <b>lame séparatrice</b> partage les deux flux : le verre non soufflé continue sa chute dans la sortie <b>« bon »</b>, les indésirables soufflés passent de l’autre côté de la lame vers la sortie <b>« rejet »</b>.`},
 {k:'qualite',t:'Pourquoi c’est important',x:()=>`<b>Qualité du tri :</b> une détection régulière et fiable.<br><b>Pureté du calcin :</b> même un petit indésirable peut gâcher une fournée de verre.<br><b>Valorisation :</b> un bon tri, c’est plus de verre réutilisé.<br><br><b>Entretien :</b> nettoyage des lampes et des vitres, test des vannes, balance des blancs : les bons réglages sont dans les fiches réflexes.`}
];
// repères de temps de l'animation (secondes, 30 images/s, image 1 = 0 s)
const FR=f=>(f-1)/30, T_OPEN=FR(28), T_FLOW0=FR(30), T_FLOW1=FR(150), T_EXP0=FR(154), T_EXP1=FR(200);
let M3DS={brand:'redwave',tech:'vis',tour:-1}, mvAnim=0, mvLoop=0;   // la page s'ouvre sur la technologie VIS
const techName=k=>{ const h=M3D_HOW[k]; return L(...h.titre); };
function m3dCards(){
  return `<div class="card tcard" onclick="render3DModel()"><div class="cover c-presentation m3cover fill"><img src="${illU('binder_tri')}" alt="" loading="lazy"><span class="m3badge">3D</span></div><h3>${L('Trieurs 3D : visite guidée, flux du verre et technologies','3D sorters: guided tour, glass flow and technologies')}</h3><div class="meta"><span>Redwave · Binder+Co · Mogensen</span><span>${L('Interactif','Interactive')}</span></div></div>`;
}
function render3DModel(id,tech){
  if(id&&M3D_LIST.some(x=>x.id===id)){ if(id!==M3DS.brand) M3DS.tour=-1; M3DS.brand=id; } if(tech) M3DS.tech=tech;
  const m=M3D_LIST.find(x=>x.id===M3DS.brand)||M3D_LIST[0];
  if(typeof m3Stop==='function') m3Stop(); mvStop();
  state.section='presentation'; state.view='model3d'; state.id=m.id; $('filters').classList.add('hidden'); buildNav();
  const tab=x=>`<button class="chip ${x.id===m.id?'on':''}" onclick="render3DModel('${x.id}')"><i class="m3dot" style="background:${x.col}"></i>${esc(x.name)}</button>`;
  const tb=(k,lab,col)=>`<button class="chip m3dtech ${M3DS.tech===k?'on':''}" data-k="${k}" onclick="M3DS.tour=-1;m3dTech('${k}')">${col?`<i class="m3dot" style="background:${col}"></i>`:''}${esc(lab)}</button>`;
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between"><button onclick="mvStop();renderFiches('presentation')">${esc(T('back'))}</button></div>
   <div class="panel"><h2 style="margin-top:0">${L('Trieurs en 3D — fonctionnement et technologies','3D sorters — operation and technologies')}</h2>
    <div class="chips">${M3D_LIST.map(tab).join('')}</div>
    <p class="meta" style="margin:0 0 8px">${esc(L(...m.sub))}</p>
    <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><button class="primary" onclick="m3dTour(0)">${L('Visite guidée','Guided tour')}</button>
      <div class="chips" id="m3dtechs" style="margin:0">${tb('all',L('Vue d’ensemble','Overview'))}${M3D_TECH.map(([k,c,col])=>tb(k,k==='ind'?L('Inductif','Inductive'):c,col)).join('')}</div></div>
    <div class="m3dgrid"><div class="m3dview">
      <div id="mvbox" class="mvbox"><p class="meta" style="padding:20px">${L('Chargement du modèle 3D…','Loading the 3D model…')}</p></div>
      <div id="m3dcap" class="m3dcap"></div>
      <div class="m3dctl">
        <div class="row" style="gap:6px"><button id="mvFlowBtn" onclick="mvFlow()">▶ ${L('Fonctionnement (flux du verre)','Operation (glass flow)')}</button><button onclick="mvPlay(1)">${L('Vue éclatée','Exploded view')}</button><button onclick="mvPlay(0)">${L('Fermer la machine','Close the machine')}</button><button onclick="mvReset()">${L('Vue initiale','Reset view')}</button></div>
        <label for="mvx">${L('Fermée · ouverte · éclatée','Closed · open · exploded')}</label><input type="range" id="mvx" min="0" max="100" value="50" oninput="mvStop();mvSet(this.value/100)">
        <p class="meta">${L('Faites tourner avec le doigt ou la souris, pincez / molette pour zoomer.','Rotate with finger or mouse, pinch / wheel to zoom.')}</p></div>
    </div><div class="m3dlegend" id="m3dinfo"></div></div>
    <p class="meta">${L('Modèles schématiques réalisés dans Blender pour la formation, d’après les photos des machines : ce ne sont pas des plans constructeur.','Schematic models made in Blender for training, based on photos of the machines: not manufacturer drawings.')}</p></div>`;
  m3dInfo(); window.scrollTo(0,0);
  if(location.protocol==='file:'){ $('mvbox').innerHTML=`<div class="box danger">${L('La 3D s’affiche quand l’appli est ouverte en ligne (adresse GitHub), pas en double-cliquant sur index.html.','3D shows when the app is opened online (GitHub address), not by double-clicking index.html.')}</div>`; return; }
  loadModelViewer().then(()=>{
    const box=$('mvbox'); if(!box) return;
    box.innerHTML=`<model-viewer id="mv" src="${esc(m.file)}?${APP_VER}" alt="${esc(m.name)}" camera-controls touch-action="pan-y" shadow-intensity="0" exposure="1.05" environment-image="neutral" camera-orbit="${m.orbit||'-35deg 62deg auto'}" interpolation-decay="120" ar ar-modes="webxr scene-viewer quick-look" interaction-prompt="none"></model-viewer>`;
    const mv=$('mv');
    mv.addEventListener('before-render',()=>{ m3dApply(); mv._warm=mvWarm(mv); },{once:true});
    mv.addEventListener('load',async()=>{ await mv._warm; if(!mv.isConnected) return; if(mv.availableAnimations.length) mv.animationName=mv.availableAnimations[0]; mv.play();
      let n=0; const ready=()=>{ if(mv.duration>0||n++>60){ mv.pause(); mv.dataset.ready='1'; setTimeout(()=>{ m3dApply(); mvFlow(); if(M3DS.tour>=0) m3dTour(M3DS.tour); },80); } else setTimeout(ready,50); }; ready(); });
    mv.addEventListener('error',()=>{ box.innerHTML=`<div class="box danger">${L('Le fichier 3D n’a pas pu être chargé.','The 3D file could not be loaded.')}</div>`; });
  }).catch(()=>{ const b=$('mvbox'); if(b) b.innerHTML=`<div class="box danger">${L('Impossible de charger la visionneuse 3D (pas d’Internet et pas de copie dans lib/).','Could not load the 3D viewer (no Internet and no copy in lib/).')}</div>`; });
}
// choisir la technologie : ses caméras, faisceaux, indésirable et jets restent visibles, les autres s'effacent
function m3dTech(k){ M3DS.tech=k; document.querySelectorAll('.m3dtech').forEach(b=>b.classList.toggle('on',b.dataset.k===k)); m3dInfo(); m3dApply(); if(!mvLoop) mvFlow(); }
function m3dApply(){
  const mv=$('mv'); if(!mv||!mv.model) return;
  const hex=h=>[1,3,5].map(i=>{ const c=parseInt(h.substr(i,2),16)/255; return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4); });
  // UNE SEULE technologie visible à la fois : sa caméra (ou ses bobines), sa lampe, son faisceau, son indésirable et son jet d'air.
  // « Vue d'ensemble » (tech = 'all') : aucune caméra, seulement la machine et le flux de verre avec les 4 indésirables.
  const alpha=(mt,a)=>{ try{ mt.setAlphaMode(a<1?'BLEND':'OPAQUE'); }catch(e){} const f=mt.pbrMetallicRoughness.baseColorFactor; mt.pbrMetallicRoughness.setBaseColorFactor([f[0],f[1],f[2],a]); };
  M3D_TECH.forEach(([k,c,col])=>{
    const on=M3DS.tech===k, all=M3DS.tech==='all', rgb=hex(col);
    mv.model.materials.forEach(mt=>{
      const n=mt.name, pb=mt.pbrMetallicRoughness;
      if(n===`TECH_${c}_Faisceau`){ try{ mt.setAlphaMode('BLEND'); }catch(e){} pb.setBaseColorFactor([...rgb,on?0.45:0]); mt.setEmissiveFactor(on?rgb:[0,0,0]); }
      else if(n===`TECH_${c}_Lum`||n===`TECH_${c}_Ligne`||n===`TECH_${c}_Corps`||n===`CAM_Corps_${c}`||n===`CAM_Objectif_${c}`){ alpha(mt,on?1:0); if(n.startsWith('TECH_')&&n!==`TECH_${c}_Corps`) mt.setEmissiveFactor(on?rgb:[0,0,0]); }
      else if(n===`TECH_${c}_Indesirable`) alpha(mt,on||all?1:0);
      else if(n===`TECH_${c}_Jet`){ try{ mt.setAlphaMode('BLEND'); }catch(e){} const f=pb.baseColorFactor; pb.setBaseColorFactor([f[0],f[1],f[2],on||all?0.6:0]); }
    });
  });
}
// panneau de droite : « Technologie VIS » + explication (ou vue d'ensemble), ou l'étape de la visite guidée
function m3dInfo(){
  const box=$('m3dinfo'); if(!box) return; const m=M3D_LIST.find(x=>x.id===M3DS.brand)||M3D_LIST[0];
  if(M3DS.tour>=0) return m3dTourCard();
  if(M3DS.tech==='all'){
    box.innerHTML=`<h3 style="margin-top:0">${L('Principe du tri optique','How optical sorting works')}</h3>
      <ol class="m3dcycle"><li><b>${L('Détection','Detection')}</b> ${L('par les caméras et capteurs','by cameras and sensors')}</li><li><b>${L('Analyse','Analysis')}</b> ${L('par l’ordinateur','by the computer')}</li><li><b>${L('Éjection','Ejection')}</b> ${L('par air comprimé (rampe de buses)','by compressed air (nozzle bar)')}</li></ol>
      <p class="meta">${L('Dans l’animation, le verre (vert, blanc, brun) passe de l’alimentation vibrante à la goulotte, tombe devant les caméras puis dans la sortie « bon ». Chaque seconde, un indésirable passe et il est soufflé vers la sortie « rejet ». Choisissez une technologie au-dessus pour voir SA caméra (une seule à la fois).','In the animation, glass goes from the feeder to the chute, falls past the cameras into the “good” outlet. Every second an undesirable is blown into the “reject” outlet. Pick a technology above to see ITS camera (one at a time).')}</p>
      ${M3D_TECH.map(([k,c,col])=>`<div class="m3dpart" onclick="m3dTech('${k}')" style="cursor:var(--cur2,pointer)"><i style="background:${col}"></i><div><b>${esc(techName(k))}</b><p>${esc(L(M3D_HOW[k].fr,M3D_HOW[k].en))}</p></div></div>`).join('')}
      <details class="m3dmore"><summary>${L('Le recyclage du verre en 7 étapes','Glass recycling in 7 steps')}</summary><ol>${M3D_PROCESS.map(p=>`<li><b>${esc(p[0])}</b> : ${esc(p[1])}${p[0]==='Tri optique'?' ← '+L('cette machine','this machine'):''}</li>`).join('')}</ol></details>
      <details class="m3dmore"><summary>${L('Les indésirables retirés par le tri optique','Undesirables removed by optical sorting')}</summary><ul>${M3D_INDES.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>
      <details class="m3dmore"><summary>${L('Vocabulaire (10 mots)','Vocabulary (10 words)')}</summary><dl class="m3dvocab">${M3D_VOCAB.map(v=>`<dt>${esc(v[0])}</dt><dd>${esc(v[1])}</dd>`).join('')}</dl></details>`;
    return;
  }
  const [k,c,col]=M3D_TECH.find(t=>t[0]===M3DS.tech), h=M3D_HOW[k];
  box.innerHTML=`<h3 style="margin-top:0"><i class="m3dot" style="background:${col}"></i>${esc(techName(k))}</h3>${m3dTechBody(k,m)}`;
}
function m3dTechBody(k,m){
  const h=M3D_HOW[k], col=M3D_TECH.find(t=>t[0]===k)[2];
  return `<p>${esc(L(h.fr,h.en))}</p>
    <div class="sfcs"><span class="sfc" style="border-color:${col}">✓ ${esc(L(...h.ok))}</span><span class="sfc" style="border-color:${col}">✗ ${esc(L(...h.ko))}</span></div>
    <ol class="m3dsteps" id="m3dsteps">${h.steps.map((s,i)=>`<li data-i="${i}"><b>${esc(L(s[0],s[2]))}</b> : ${esc(L(s[1],s[3]))}</li>`).join('')}</ol>
    <p><b>${L('Sur cette machine','On this machine')} :</b> ${esc(L(...m.where[k]))} <span class="meta">${L('Indésirable montré','Undesirable shown')} : ${esc(L(...h.cont))}.</span></p>
    <p><b>${L('Points forts','Strengths')} :</b></p><ul class="m3dplus">${h.plus.map(p=>`<li>${esc(L(...p))}</li>`).join('')}</ul>
    <p class="m3dbut"><b>${L('Objectif','Goal')} :</b> ${esc(L(...h.but))}</p>`;
}
/* ===== PHOTO « CE QUE LA MACHINE VOIT » (page d'accueil, cartes des 4 technologies : anim.js, techHTML) =====
   Une photo par technologie, ajoutée ou retirée par les classes 3 et 4. Gardées sous VUKEY { vis : image } ('' = photo retirée),
   sauvegardées et publiées avec le reste du site. */
const VUKEY='sibelco_vues_v1';
const vuAll=()=>{ try{ const r=JSON.parse(localStorage.getItem(VUKEY)); if(r&&typeof r==='object'&&!Array.isArray(r)) return r; }catch(e){} return {}; };
function vuPut(id,v){
  if(!canEditTutos()){ toast(T('need_cls3')); return false; }
  const a=vuAll(); a[id]=v;
  try{ localStorage.setItem(VUKEY,JSON.stringify(a)); }catch(e){ toast(T('storage_full')); return false; }
  try{ bkSchedule(); }catch(e){}
  const g=document.querySelector('.sl-tgrid'); if(g&&window.slTechCards) g.innerHTML=slTechCards();   // sans redessiner toute la page
  return true;
}
function vuPick(inp,id){ const f=inp.files&&inp.files[0]; if(f) readImg(f,1100,.75,u=>{ if(vuPut(id,u)) toast(L('Photo ajoutée. Visible par tous après « Publier ».','Picture added. Visible to everyone after “Publish”.')); }); }
async function vuDel(id){ if(await askOk(L('Retirer cette photo ?','Remove this picture?'))&&vuPut(id,'')) toast(L('Photo retirée','Picture removed')); }
// ===== Visite guidée =====
function m3dTour(i){
  const m=M3D_LIST.find(x=>x.id===M3DS.brand)||M3D_LIST[0]; i=Math.max(0,Math.min(M3D_TOUR.length-1,i)); M3DS.tour=i;
  const s=M3D_TOUR[i]; M3DS.tech=s.tech||'all'; document.querySelectorAll('.m3dtech').forEach(b=>b.classList.toggle('on',b.dataset.k===M3DS.tech));
  m3dApply(); m3dTourCard(); if(!mvLoop) mvFlow();
  const mv=$('mv'); if(!mv) return; const p=m.poi[s.k];
  if(p){ mv.cameraTarget=`${p[5]||0}m ${p[1]}m ${-p[0]}m`; mv.cameraOrbit=`${p[2]}deg ${p[3]}deg ${p[4]}m`; }
  else { mv.cameraTarget='auto auto auto'; mv.cameraOrbit=s.k==='qualite'?'25deg 65deg auto':(m.orbit||'-35deg 62deg auto'); }
  const v=document.querySelector('.mvbox'); if(v&&v.getBoundingClientRect().top<0) v.scrollIntoView({block:'start',behavior:'smooth'});
}
function m3dTourCard(){
  const box=$('m3dinfo'); if(!box) return; const m=M3D_LIST.find(x=>x.id===M3DS.brand)||M3D_LIST[0], i=M3DS.tour, s=M3D_TOUR[i], n=M3D_TOUR.length;
  const head=s.tech?esc(techName(s.tech)):esc(s.t), body=s.tech?m3dTechBody(s.tech,m):`<p>${s.x(m)}</p>`;
  box.innerHTML=`<div class="m3dtour"><div class="meta">${L('Visite guidée','Guided tour')} · ${i+1} / ${n}</div>
    <div class="m3ddots">${M3D_TOUR.map((_,j)=>`<button class="${j===i?'on':''}" onclick="m3dTour(${j})" aria-label="${j+1}"></button>`).join('')}</div>
    <h3>${s.tech?`<i class="m3dot" style="background:${M3D_TECH.find(t=>t[0]===s.tech)[2]}"></i>`:''}${head}</h3>${body}
    <div class="row" style="gap:6px;margin-top:10px"><button onclick="m3dTour(${i-1})" ${i===0?'disabled':''}>← ${L('Précédent','Previous')}</button>${i<n-1?`<button class="primary" onclick="m3dTour(${i+1})">${L('Suivant','Next')} →</button>`:`<button class="primary" onclick="M3DS.tour=-1;m3dTech('all');mvReset()">${L('Terminer','Finish')}</button>`}<button onclick="M3DS.tour=-1;m3dTech('all');mvReset()">${L('Quitter','Leave')}</button></div></div>`;
}
// étape en cours pour la technologie choisie, d'après l'image de l'animation (synchronisée avec le passage de l'indésirable)
function m3dStepAt(f){
  if(M3DS.tech==='all') return -1; const fd=M3D_TECH.find(t=>t[0]===M3DS.tech)[3], fe=fd+7;
  if(f>=fd-14&&f<fd-2) return 0; if(f>=fd-2&&f<fd+2) return 1; if(f>=fd+2&&f<fe-1) return 2; if(f>=fe-1&&f<fe+6) return 3; if(f>=fe+6&&f<fe+22) return 4; return -1;
}
function m3dCaption(t){
  const cap=$('m3dcap'); if(!cap) return; const f=1+t*30, ck=M3DS.brand+M3DS.tech+lang+(M3DS.tech==='all'?'':m3dStepAt(f)); if(cap.dataset.k===ck&&cap.dataset.on) return; cap.dataset.k=ck; cap.dataset.on='1';   // on ne réécrit la légende que quand elle change
  if(M3DS.tech==='all'){ cap.innerHTML=''; return; }
  const i=m3dStepAt(f), h=M3D_HOW[M3DS.tech], col=M3D_TECH.find(x=>x[0]===M3DS.tech)[2];
  document.querySelectorAll('#m3dsteps li').forEach(li=>li.classList.toggle('on',+li.dataset.i===i));
  cap.innerHTML=i<0?`<span class="meta">${L('Le verre passe… attendez l’indésirable','Glass is flowing… wait for the undesirable')} (${esc(L(...h.cont))})</span>`:`<span class="m3dstep" style="border-color:${col}">${i+1}. <b>${esc(L(h.steps[i][0],h.steps[i][2]))}</b> — ${esc(L(h.steps[i][1],h.steps[i][3]))}</span>`;
}
// FONCTIONNEMENT : la machine est ouverte (capots enlevés) et le flux de verre tourne en boucle (images 30 à 150)
function mvFlow(){
  const mv=$('mv'); if(!mv||!mv.dataset.ready) return; cancelAnimationFrame(mvLoop); cancelAnimationFrame(mvAnim); const sl=$('mvx'); if(sl) sl.value=50;
  let t=T_FLOW0, last=performance.now(); const b=$('mvFlowBtn'); if(b) b.classList.add('on');
  const step=n=>{ if(!$('mv')) return; mvLoop=requestAnimationFrame(step);
    if(n-last<30) return;   // 30 images par seconde suffisent (l'animation est faite à 30) : moitié moins de travail pour la carte graphique
    const r=mv.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight){ last=n; return; }   // machine hors de l'écran : en pause
    t+=Math.min(.1,(n-last)/1000); last=n; if(t>T_FLOW1) t=T_FLOW0+(t-T_FLOW1); mv.currentTime=t; m3dCaption(t); };
  mv.pause();
  mvLoop=requestAnimationFrame(step);
}
function mvStop(){ cancelAnimationFrame(mvLoop); mvLoop=0; cancelAnimationFrame(mvAnim); const b=$('mvFlowBtn'); if(b) b.classList.remove('on'); const c=$('m3dcap'); if(c){ c.innerHTML=''; delete c.dataset.on; } document.querySelectorAll('#m3dsteps li').forEach(li=>li.classList.remove('on')); }
// curseur : 0 = machine fermée, 0,5 = ouverte (capots enlevés), 1 = éclatée
const mvTime=k=>k<=0.5?(k/0.5)*T_OPEN:T_EXP0+((k-0.5)/0.5)*(T_EXP1-T_EXP0);
function mvSet(k){ const mv=$('mv'); if(!mv||!mv.dataset.ready) return; mv.pause(); mv.currentTime=mvTime(Math.max(0,Math.min(1,k))); }
function mvPlay(to){
  const mv=$('mv'), sl=$('mvx'); if(!mv||!mv.dataset.ready||!sl) return; mvStop();
  const from=+sl.value/100, t0=performance.now(), d=1600*Math.abs(to-from)+1;
  const step=n=>{ const k=Math.min(1,(n-t0)/d), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2, v=from+(to-from)*e; sl.value=Math.round(v*100); mvSet(v); if(k<1) mvAnim=requestAnimationFrame(step); };
  mvAnim=requestAnimationFrame(step);
}
function mvReset(){ const mv=$('mv'); if(!mv) return; const m=M3D_LIST.find(x=>x.id===M3DS.brand)||M3D_LIST[0]; mv.cameraOrbit=m.orbit||'-35deg 62deg auto'; mv.cameraTarget='auto auto auto'; mv.fieldOfView='auto'; mvFlow(); }
// quitter la page 3D arrête la boucle
new MutationObserver(()=>{ if(mvLoop&&!$('mv')) mvStop(); }).observe($('app'),{childList:true});

/* EXPLICATION SUPPLÉMENTAIRE : PAGE "MACHINES 3D"
 Fabrique le HTML (onglets de marque, canvas #m3cv, panneau d'explication, boutons) puis appelle m3Start() qui lance l'animation.
 Les textes des 8 repères viennent de M3_PARTS ; le choix de marque/modèle est gardé dans M3S (état de la visionneuse).
*/
function renderMachines3D(){
  state.section='presentation'; state.view='machines'; $('filters').classList.add('hidden'); buildNav();
  const ms=M3_MODELS[M3S.brand]||[];
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between"><button onclick="m3Stop();renderFiches('presentation')">${esc(T('back'))}</button>${m3CanEdit()?`<span class="row"><button onclick="m3EditToggle()" class="${M3S.edit?'primary':''}">${esc(M3S.edit?L('Terminer la modification','Finish editing'):L('Modifier les textes','Edit texts'))}</button>${M3S.edit?`<button onclick="m3EditReset()">${esc(L('Rétablir les textes d’origine','Restore original texts'))}</button>`:''}</span>`:''}</div>
   ${M3S.edit&&m3CanEdit()?`<p class="meta noprint" style="display:block;margin:0 0 8px">${esc(L('Mode modification : cliquez sur un texte entouré en pointillés, écrivez, puis cliquez à côté : c’est enregistré tout seul. Pour modifier l’explication d’un repère (à droite), cliquez d’abord sur ce repère.','Edit mode: click a dotted text, type, then click elsewhere: it is saved automatically. To edit a marker’s explanation (right side), click that marker first.'))}</p>`:''}
   <div class="panel m3"><h2 style="margin-top:0"${m3Ed('title','Titre de la page')}>${esc(m3Txt('title'))}</h2>
    <p class="meta" style="margin:0 0 10px;display:block"${m3Ed('intro','Texte d’introduction (au-dessus de la machine)')}>${esc(m3Txt('intro'))}</p>
    <div class="m3tabs" role="tablist">${M3_BRANDS.map(b=>`<button role="tab" class="chip ${b.id===M3S.brand?'on':''}" aria-selected="${b.id===M3S.brand}" onclick="m3Brand('${b.id}')"><i class="m3dot" style="background:${b.col}"></i>${esc(b.name)}</button>`).join('')}${ms.length?`<select class="m3model" aria-label="${esc(L('Modèle','Model'))}" onchange="M3S.model=+this.value;m3UI()">${ms.map((m,i)=>`<option value="${i}" ${i===M3S.model?'selected':''}>${esc(m.name)}</option>`).join('')}</select>`:''}</div>
    <div class="m3grid"><div class="m3left">
      <div class="m3cvbox"><canvas id="m3cv" aria-label="${esc(L('Machine en 3D, faites glisser pour tourner','3D machine, drag to rotate'))}"></canvas><div class="m3hint" id="m3hint"${m3Ed('hint','Aide sur la machine')}>${esc(m3Txt('hint'))}</div></div>
      <div class="m3ctl noprint">
        <button id="m3bx" onclick="m3Toggle('x')">${esc(L('Vue interne','Inside view'))}</button>
        <button id="m3bf" onclick="m3Toggle('f')">${esc(L('Flux de verre','Glass flow'))}</button>
        <button id="m3ba" onclick="m3Toggle('a')">${esc(L('Rotation auto','Auto-rotate'))}</button>
        <button onclick="m3Reset()">${esc(L('Vue initiale','Reset view'))}</button>
      </div>
      <div class="m3chips noprint" id="m3chips"></div>
    </div><div class="m3side" id="m3info"></div></div></div>
   ${(m3Txt('below')||(M3S.edit&&m3CanEdit()))?`<p class="disclaimer"${m3Ed('below','Texte sous la machine (facultatif)')}>${esc(m3Txt('below'))}</p>`:''}`;
  window.scrollTo(0,0); m3UI(); m3Start(); if(M3S.sel) m3Focus();
}
function m3Stop(){ M3S.raf=0; }
function m3Brand(id){ M3S.brand=id; M3S.model=0; M3S.parts=[]; M3S.bursts=[]; renderMachines3D(); }
function m3Reset(){ M3S.sel=null; M3S.auto=true; M3S.tgt={yaw:-.62,pitch:.32,dist:6.2,t:[0,1.05,0]}; M3S.xrT=0; m3UI(); }
/* la caméra se place d'elle-même : vue de profil zoomée sur la pièce choisie (ou vue d'ensemble si rien n'est choisi) */
function m3Focus(){
  const S=m3Build(M3S.brand), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  if(M3S.sel){ const w=S.pins[M3S.sel]; M3S.tgt={yaw:M3S.yaw+wrap(S.sideYaw-M3S.yaw),pitch:.22,dist:3.9,t:[w[0],w[1],w[2]]}; }
  else M3S.tgt={yaw:M3S.yaw,pitch:.32,dist:6.2,t:[0,1.05,0]};
}
function m3Toggle(k){ if(k==='x'){ M3S.xrT=M3S.xrT>.5?0:1; } else if(k==='f') M3S.flow=!M3S.flow; else M3S.auto=!M3S.auto; m3UI(); }
function m3Select(id){
  M3S.sel=(M3S.sel===id)?null:id;
  if(M3S.sel) M3S.xrT=1;
  m3Focus(); m3UI();
}
/* visite guidée : étape suivante / précédente */
function m3Step(d){
  const i=M3S.sel?M3_PARTS.findIndex(p=>p.id===M3S.sel):-1, n=M3_PARTS.length;
  M3S.sel=M3_PARTS[((i<0?(d>0?-1:0):i)+d+n)%n].id; M3S.xrT=1; m3Focus(); m3UI();
}
/* met à jour boutons, pastilles et panneau d'explication */
function m3UI(){
  const bx=$('m3bx'); if(!bx) return;
  bx.classList.toggle('on',M3S.xrT>.5); $('m3bf').classList.toggle('on',M3S.flow); $('m3ba').classList.toggle('on',M3S.auto);
  [bx,$('m3bf'),$('m3ba')].forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('on')));
  $('m3chips').innerHTML=M3_PARTS.map(p=>{
    const col=M3_TECH[p.id]||'var(--accent)', off=!m3Avail(p.id);
    return `<button class="chip m3chip ${M3S.sel===p.id?'on':''} ${off?'off':''}" style="--c:${col}" onclick="m3Select('${p.id}')" aria-pressed="${M3S.sel===p.id}"><b>${p.n}</b> ${esc(m3PartTxt(p,'t'))}</button>`;
  }).join('');
  const box=$('m3info'), p=M3S.sel&&m3Part(M3S.sel);
  if(!p){
    box.innerHTML=`<h3 style="margin:0 0 6px"${m3Ed('startTitle')}>${esc(m3Txt('startTitle'))}</h3>
     <p style="margin:0 0 8px"${m3Ed('startIntro')}>${esc(m3Txt('startIntro'))}</p>
     <ol class="m3flow">${M3_PARTS.map(x=>`<li><a href="#" onclick="m3Select('${x.id}');return false" style="--c:${M3_TECH[x.id]||'var(--accent)'}"><b>${x.n}</b> ${esc(m3PartTxt(x,'t'))}</a></li>`).join('')}</ol>
     <div class="row" style="margin-top:12px"><button class="primary" onclick="m3Step(1)">${esc(L('Lancer la visite guidée','Start the guided tour'))}</button></div>
     <p class="meta" style="margin-top:12px;display:block"${m3Ed('startNote')}>${esc(m3Txt('startNote'))}</p>`;
    return;
  }
  const tc=M3_TECH[p.id], off=!m3Avail(p.id);
  box.innerHTML=`<div class="m3hd" style="--c:${tc||'var(--accent)'}"><span class="m3num">${p.n}</span><div><h3 style="margin:0"${m3Ed('part.'+p.id+'.t')}>${esc(m3PartTxt(p,'t'))}</h3><div class="meta" style="margin:2px 0 0"${m3Ed('part.'+p.id+'.s')}>${esc(m3PartTxt(p,'s'))}</div></div></div>
   <ul class="m3pts"${m3Ed('part.'+p.id+'.p')}>${m3PartTxt(p,'p').map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
   ${p.dfr?`<div class="m3det"><b>${esc(L('Détecte','Detects'))}</b>${m3tr(p.dfr,p.den).map(t=>`<span class="tag" style="border-color:${tc};color:${tc}">${esc(t)}</span>`).join('')}</div>`:''}
   ${tc?`<div class="m3avail ${off?'no':''}">${off?esc(L('Cette technologie n’est pas présente sur le modèle choisi.','This technology is not fitted on the selected model.')):esc(L('Présente sur Redwave, Binder+Co et Mogensen, selon le modèle.','Available on Redwave, Binder+Co and Mogensen, depending on the model.'))}</div>`:''}
   <div class="row noprint" style="margin-top:14px;justify-content:space-between"><button onclick="m3Step(-1)">← ${esc(L('Précédent','Previous'))}</button><button onclick="m3Select('${p.id}')">${esc(L('Fermer','Close'))}</button><button class="primary" onclick="m3Step(1)">${esc(L('Suivant','Next'))} →</button></div>`;
}

/* ---------- le moteur de rendu ---------- */
/* EXPLICATION SUPPLÉMENTAIRE : MOTEUR D'AFFICHAGE 3D DES MACHINES (même principe que le logo, en plus complet)
 Contient tout ce qui anime le canvas : camera() (position de la caméra autour de la machine selon yaw/pitch/dist),
 proj() (perspective : point 3D -> pixel), draw() (peint les faces triées du fond vers l'avant + grains + repères), update() (inertie,
 caméra qui glisse vers le repère choisi, apparition des grains), puis les écouteurs souris/doigt/molette/clavier et loop().
 Pas de bibliothèque : tout est du calcul vectoriel simple (produits scalaires et vectoriels) + ctx.fill() sur des polygones.
*/
function m3Start(){
  const cv=$('m3cv'); if(!cv) return;
  const id=++M3S.raf; const ctx=cv.getContext('2d'); let W=0,H=0,dpr=1,last=0,cam=null,pinHit=[],theme={t:0};
  const ptr=new Map(); let drag=null, pinch=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const rgb=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a==null?1:a})`;

  function readTheme(){
    const cs=getComputedStyle(document.documentElement), card=m3.hx(rgb2hex(cs.getPropertyValue('--card')||'#ffffff')), line=m3.hx(rgb2hex(cs.getPropertyValue('--line')||'#dbe1e7'));
    theme={bg:card,line,dark:(card[0]+card[1]+card[2])<240,acc:cs.getPropertyValue('--accent').trim()||'#0a5aa8',txt:cs.getPropertyValue('--text').trim()||'#1b2733'};
  }
  function rgb2hex(s){ s=(s||'').trim(); if(s[0]==='#'){ if(s.length===4) s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3]; return s; } return '#ffffff'; }
  function resize(){
    const r=cv.getBoundingClientRect(); const nd=Math.min(2,window.devicePixelRatio||1);
    const w=Math.max(200,Math.round(r.width)), h=Math.round(w*(w<560?.82:.62));
    if(w!==W||h!==H||nd!==dpr){ W=w;H=h;dpr=nd; cv.style.height=h+'px'; cv.width=W*dpr; cv.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
  }
  /* EXPLICATION SUPPLÉMENTAIRE : LA CAMERA
   La caméra orbite autour d'une cible (tx,ty,tz) à la distance dist. f = direction du regard, r = droite, u = haut (produit vectoriel).
   Ces 3 axes servent à exprimer n'importe quel point 3D dans le repère de la caméra (voir proj).
  */
  function camera(){
    const t=[M3S.tx,M3S.ty,M3S.tz], cp=Math.cos(M3S.pitch), sp=Math.sin(M3S.pitch), d=M3S.dist;
    const pos=[t[0]+d*cp*Math.sin(M3S.yaw), t[1]+d*sp, t[2]+d*cp*Math.cos(M3S.yaw)];
    let f=[t[0]-pos[0],t[1]-pos[1],t[2]-pos[2]]; const fl=Math.hypot(...f); f=f.map(v=>v/fl);
    let r=[-f[2],0,f[0]]; const rl=Math.hypot(...r)||1; r=r.map(v=>v/rl);                       // droite = avant x haut
    const u=[r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]];                // haut = droite x avant
    return {pos,f,r,u,fl:H*1.2,cx:W/2,cy:H*.54};
  }
  /* EXPLICATION SUPPLÉMENTAIRE : PROJECTION 3D -> ECRAN
   On mesure le point dans le repère de la caméra : z = profondeur, x/y = écart latéral/vertical. k = focale/z (perspective).
   Si z<0,3 le point est derrière/trop près de la caméra : on renvoie null (non dessiné). Sinon pixel = centre + (x,y)*k.
  */
  function proj(p){
    const dx=p[0]-cam.pos[0],dy=p[1]-cam.pos[1],dz=p[2]-cam.pos[2];
    const z=dx*cam.f[0]+dy*cam.f[1]+dz*cam.f[2]; if(z<.3) return null;
    const x=dx*cam.r[0]+dy*cam.r[1]+dz*cam.r[2], y=dx*cam.u[0]+dy*cam.u[1]+dz*cam.u[2], k=cam.fl/z;
    return [cam.cx+x*k, cam.cy-y*k, z, k];
  }
  const bez=(a,b,c,t)=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*b[0]+t*t*c[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*b[1]+t*t*c[1]];

  /* --- le verre qui circule --- */
  function pick(){ let s=0; M3_GRAINS.forEach(g=>s+=g.w); let r=Math.random()*s; for(const g of M3_GRAINS){ r-=g.w; if(r<=0) return g; } return M3_GRAINS[0]; }
  function spawn(S){
    let g=pick(); if(g.det&&!m3Avail(g.det)) g=M3_GRAINS[0];
    M3S.parts.push({g,z:(Math.random()*2-1)*S.zmax/S.tf.zs*.92,age:0,rot:Math.random()*6,sz:.075+Math.random()*.04,mark:0,det:false});
  }
  /* EXPLICATION SUPPLÉMENTAIRE : CHRONOLOGIE DU VERRE
   Un grain vit en 4 phases (durées en secondes) : a = plateau vibrant, b = goulotte, c = chute devant les capteurs, d = sortie.
   ppos() donne sa position selon son âge. Les contaminants sont "repérés" pendant la chute par leur technologie, puis soufflés
   par une buse (burst) et partent vers la sortie "refus" au lieu de la sortie "bon verre".
  */
  const D={a:.55,b:1.0,c:.55,d:.6}; // durées : plateau, goulotte, chute, sortie (s)
  function ppos(S,p){
    const a=p.age; let xy,ph;
    if(a<D.a){ xy=S.path.feed(a/D.a); ph=0; }
    else if(a<D.a+D.b){ const u=(a-D.a)/D.b; xy=S.path.chute(u*u*.55+u*.45); ph=1; }
    else if(a<D.a+D.b+D.c){ const u=(a-D.a-D.b)/D.c; xy=S.path.fall(u); ph=2; p.u=u; }
    else { const u=Math.min(1,(a-D.a-D.b-D.c)/D.d); xy=(p.g.det?S.path.rej:S.path.acc)(u); ph=3; p.u=u; }
    return {w:S.T([xy[0],xy[1],p.z]),ph};
  }

  /* --- dessin --- */
  function floor(S){
    const R=4.2, y=0, c=theme.dark?[255,255,255]:[16,40,70];
    const ring=[]; for(let i=0;i<48;i++){ const a=i/48*Math.PI*2; ring.push(proj([Math.cos(a)*R*1.05,y,Math.sin(a)*R*.75])); }
    if(ring.every(Boolean)){ ctx.beginPath(); ring.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.fillStyle=rgb(c,theme.dark?.045:.05); ctx.fill(); }
    ctx.lineWidth=1; ctx.strokeStyle=rgb(c,theme.dark?.08:.07);
    for(let i=-4;i<=4;i++){ const a=proj([i*.9,0,-3.2]), b=proj([i*.9,0,3.2]), c2=proj([-4.2,0,i*.75]), d2=proj([4.2,0,i*.75]);
      if(a&&b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();} if(c2&&d2){ctx.beginPath();ctx.moveTo(c2[0],c2[1]);ctx.lineTo(d2[0],d2[1]);ctx.stroke();} }
    for(let k=0;k<4;k++){ const e=1.55+k*.1, pts=[[-e*1.35,0,-e*.9],[e*1.35,0,-e*.9],[e*1.35,0,e*.9],[-e*1.35,0,e*.9]].map(proj);
      if(pts.every(Boolean)){ ctx.beginPath(); pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.fillStyle=rgb([0,0,0],.045); ctx.fill(); } }
  }
  function shadeCol(f,L){ const k=.6+.55*Math.max(0,f.n[0]*L[0]+f.n[1]*L[1]+f.n[2]*L[2]); return [f.c[0]*k,f.c[1]*k,f.c[2]*k]; }

  /* EXPLICATION SUPPLÉMENTAIRE : DESSIN D'UNE IMAGE DE LA MACHINE
   Fond dégradé -> sol -> toutes les faces (carter seulement si pas en Vue interne ; carter rendu transparent selon xr) triées par
   profondeur (algorithme du peintre) et ombrées par shadeCol() -> grains -> repères numérotés cliquables (pinHit).
  */
  function draw(S,dt){
    ctx.clearRect(0,0,W,H);
    const g=ctx.createLinearGradient(0,0,0,H); const b=theme.bg;
    g.addColorStop(0,rgb(mixc(b,theme.dark?[40,60,80]:[200,220,240],theme.dark?.35:.38))); g.addColorStop(1,rgb(mixc(b,theme.dark?[10,14,18]:[255,255,255],.35)));
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    cam=camera(); floor(S);
    const Lg=(()=>{ const v=[-.45*cam.r[0]+.8*cam.u[0]-.5*cam.f[0], -.45*cam.r[1]+.8*cam.u[1]-.5*cam.f[1], -.45*cam.r[2]+.8*cam.u[2]-.5*cam.f[2]]; const l=Math.hypot(...v); return v.map(x=>x/l); })();
    const xr=M3S.xr, sel=M3S.sel, selTech=sel&&M3_TECH[sel]?sel:null, seeInt=xr>.03;
    const inList=[], outList=[];
    for(const f of S.faces){
      if(f.g==='int'&&!seeInt) continue;
      const dx=f.ctr[0]-cam.pos[0],dy=f.ctr[1]-cam.pos[1],dz=f.ctr[2]-cam.pos[2];
      if(f.n[0]*dx+f.n[1]*dy+f.n[2]*dz>=0) continue;
      (f.g==='int'?inList:outList).push({d:dx*dx+dy*dy+dz*dz-(f.dec?1e3:0),f});
    }
    /* particules et faisceaux de l'intérieur */
    if(seeInt){
      S.beams.forEach(bm=>{
        const on=selTech?(selTech===bm.id?1:0):(sel?0:.22); if(!on||!m3Avail(bm.id)) return;
        const c=m3.mean(bm.p); const dx=c[0]-cam.pos[0],dy=c[1]-cam.pos[1],dz=c[2]-cam.pos[2];
        inList.push({d:dx*dx+dy*dy+dz*dz,beam:bm,on});
      });
      if(selTech==='ind'&&m3Avail('ind')){ const c=S.coil; const dx=c[0]-cam.pos[0],dy=c[1]-cam.pos[1],dz=c[2]-cam.pos[2]; inList.push({d:dx*dx+dy*dy+dz*dz-.5,coil:1}); }
      M3S.parts.forEach(p=>{ const q=ppos(S,p); p._w=q.w; p._ph=q.ph; const dx=q.w[0]-cam.pos[0],dy=q.w[1]-cam.pos[1],dz=q.w[2]-cam.pos[2]; inList.push({d:dx*dx+dy*dy+dz*dz-.02,part:p}); });
      M3S.bursts.forEach(bu=>{ const dx=bu.w[0]-cam.pos[0],dy=bu.w[1]-cam.pos[1],dz=bu.w[2]-cam.pos[2]; inList.push({d:dx*dx+dy*dy+dz*dz-.05,burst:bu}); });
    }
    inList.sort((a,b)=>b.d-a.d); outList.sort((a,b)=>b.d-a.d);
    const bgc=theme.bg;
    const drawFace=(f,alpha,dim)=>{
      const pts=f.p.map(proj); if(pts.some(q=>!q)) return;
      let c=shadeCol(f,Lg), hi=false;
      if(sel&&f.g==='int'){ if(f.tag===sel||(sel==='out'&&f.tag==='out')) hi=true; else c=mixc(c,[bgc[0],bgc[1],bgc[2]],.62); }
      if(sel&&f.g!=='int'&&f.tag===sel) hi=true;
      if(hi) c=mixc(c,[255,255,255],.12);
      ctx.beginPath(); pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath();
      ctx.fillStyle=rgb(c,alpha); ctx.fill();
      if(alpha<.95&&!hi) return;
      ctx.lineWidth=hi?1.3:.8; ctx.lineJoin='round'; ctx.strokeStyle=hi?rgb(m3.hx(M3_TECH[sel]||'#ffffff'),Math.min(1,alpha+.3)):rgb(c,alpha);
      ctx.stroke();
    };
    /* 1) intérieur */
    inList.forEach(o=>{
      if(o.f){ drawFace(o.f,Math.min(1,xr*1.6)); return; }
      if(o.beam){ const q=o.beam.p.map(proj); if(q.some(v=>!v)) return; const col=m3.hx(M3_TECH[o.beam.id]), pul=.65+.35*Math.sin(M3S.t*7+(o.beam.id==='uv'?1:o.beam.id==='nir'?2:0));
        ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.closePath(); ctx.fillStyle=rgb(col,(.18+.22*pul)*o.on*xr); ctx.fill();
        ctx.strokeStyle=rgb(col,.75*o.on*xr); ctx.lineWidth=1.4; ctx.stroke(); return; }
      if(o.coil){ const col=m3.hx(M3_TECH.ind); for(let k=0;k<3;k++){ const ph=((M3S.t*.9+k/3)%1), rx=.12+ph*.55, rz=.4+ph*.35; const ring=[]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2; ring.push(proj(S.T([S.coilL[0]+Math.cos(a)*rx, S.coilL[1]-.02, Math.sin(a)*rz]))); }
        if(ring.every(Boolean)){ ctx.beginPath(); ring.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.strokeStyle=rgb(col,(1-ph)*.9*xr); ctx.lineWidth=2; ctx.stroke(); } } return; }
      if(o.burst){ const bu=o.burst, a=proj(bu.w), e=proj(S.T([.5+.45*bu.k,.47,bu.lz])); if(a&&e){ ctx.strokeStyle=`rgba(255,255,255,${(1-bu.k)*.9*xr})`; ctx.lineWidth=Math.max(2,a[3]*.05); ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(e[0],e[1]); ctx.stroke();
        ctx.strokeStyle=`rgba(120,200,255,${(1-bu.k)*.8*xr})`; ctx.lineWidth=1.2; ctx.stroke(); } return; }
      if(o.part){ const p=o.part, q=proj(p._w); if(!q) return; const r=p.sz*q[3];
        let al=Math.min(1,p.age/.15)*xr; if(p._ph===3&&p.u>.7) al*=Math.max(0,(1-p.u)/.3);
        const emph=selTech&&p.g.det===selTech;
        const rr=r*(emph?1.5:1);
        if(p.mark>0){ const col=m3.hx(M3_TECH[p.det]||'#ffffff'); ctx.beginPath(); ctx.arc(q[0],q[1],rr*(1.6+p.mark*1.6),0,6.3); ctx.strokeStyle=rgb(col,Math.min(1,p.mark)*.9*al); ctx.lineWidth=2; ctx.stroke(); }
        if(emph&&p.det!==false){ ctx.beginPath(); ctx.arc(q[0],q[1],rr*1.9,0,6.3); ctx.fillStyle=rgb(m3.hx(M3_TECH[selTech]),.25*al); ctx.fill(); }
        const col=m3.hx(p.g.c); ctx.beginPath(); for(let i=0;i<6;i++){ const a=p.rot+i/6*6.283, rad=rr*(i%2?.8:1.1); ctx.lineTo(q[0]+Math.cos(a)*rad,q[1]+Math.sin(a)*rad); } ctx.closePath();
        ctx.fillStyle=rgb(col,.95*al); ctx.fill(); ctx.strokeStyle=rgb([col[0]*.55,col[1]*.55,col[2]*.55],al); ctx.lineWidth=.8; ctx.stroke(); }
    });
    /* 2) extérieur (carter qui devient transparent) */
    outList.forEach(o=>{ const f=o.f; const a=f.g==='hood'?(1-xr*(1-S.hoodA)):(f.tag==='base'?(1-xr*.55):1); drawFace(f,a); });
    /* 3) repères numérotés par-dessus */
    pinHit=[]; const tm=M3S.t;
    M3_PARTS.forEach(p=>{
      const w=S.pins[p.id]; const q=proj(w); if(!q) return;
      const isSel=sel===p.id, col=M3_TECH[p.id]||theme.acc, off=!m3Avail(p.id), inside=xr<.4;
      const R=(isSel?14:10.5)*Math.min(1.2,Math.max(.8,q[3]/62));
      pinHit.push({id:p.id,x:q[0],y:q[1],r:R+5});
      ctx.globalAlpha=off?.35:(inside&&!isSel?.78:1);
      if(isSel){ const k=(tm*1.4)%1; ctx.beginPath(); ctx.arc(q[0],q[1],R+k*12,0,6.3); ctx.strokeStyle=col; ctx.globalAlpha=(1-k)*.7; ctx.lineWidth=2; ctx.stroke(); ctx.globalAlpha=1; }
      ctx.beginPath(); ctx.arc(q[0],q[1],R,0,6.3); ctx.fillStyle=col; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle=theme.dark?'#10161c':'#ffffff'; ctx.stroke();
      ctx.fillStyle=(p.id==='vis')?'#2a2100':'#ffffff'; ctx.font=`700 ${Math.round(R*1.05)}px system-ui,sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(p.n,q[0],q[1]+.5);
      if(isSel){ const label=m3PartTxt(p,'t'); ctx.font='600 12px system-ui,sans-serif'; const w2=ctx.measureText(label).width+14; let lx=q[0]+R+8; if(lx+w2>W-4) lx=q[0]-R-8-w2; const ly=q[1]-11;
        ctx.fillStyle=theme.dark?'rgba(16,22,28,.92)':'rgba(255,255,255,.95)'; ctx.strokeStyle=col; ctx.lineWidth=1.5; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(lx,ly,w2,22,11); else ctx.rect(lx,ly,w2,22); ctx.fill(); ctx.stroke();
        ctx.fillStyle=theme.txt; ctx.textAlign='left'; ctx.fillText(label,lx+7,ly+11.5); }
      ctx.globalAlpha=1;
    });
  }

  function update(S,dt){
    M3S.t+=dt;
    M3S.xr+=(M3S.xrT-M3S.xr)*Math.min(1,dt*6);
    if(M3S.tgt){ const k=Math.min(1,dt*4.5), g=M3S.tgt; let dy=g.yaw-M3S.yaw; dy=Math.atan2(Math.sin(dy),Math.cos(dy));
      M3S.yaw+=dy*k; M3S.pitch+=(g.pitch-M3S.pitch)*k; M3S.dist+=(g.dist-M3S.dist)*k; M3S.tx+=(g.t[0]-M3S.tx)*k; M3S.ty+=(g.t[1]-M3S.ty)*k; M3S.tz+=(g.t[2]-M3S.tz)*k;
      if(Math.abs(dy)<.004&&Math.abs(g.dist-M3S.dist)<.01) M3S.tgt=null; }
    else if(M3S.idle>0) M3S.idle-=dt; else if(M3S.auto&&!drag&&!M3S.sel) M3S.yaw+=dt*.18;
    if(M3S.flow&&M3S.xr>.03){
      M3S.spawn-=dt; if(M3S.spawn<=0&&M3S.parts.length<46){ spawn(S); M3S.spawn=.14+Math.random()*.14; }
    }
    {
      const k=M3S.flow?1:0;
      M3S.parts.forEach(p=>{
        p.age+=dt*k;
        /* repérage : la technologie qui voit ce grain l'entoure de sa couleur */
        if(p.g.det&&!p.det){
          const dd=p.g.det, tt=S.path.det[dd];
          const hit=dd==='ind'?(p.age>D.a+D.b*.78):(p.age>D.a+D.b+D.c*(tt||0));
          if(hit){ p.det=dd; p.mark=1; }
        }
        if(p.mark>0) p.mark=Math.max(.55,p.mark-dt*.6);
        if(p.g.det&&p.det&&!p.fired&&p.age>D.a+D.b+D.c){ p.fired=true; M3S.bursts.push({lz:p.z,w:S.T([.5,.52,p.z]),k:0}); }
      });
      M3S.parts=M3S.parts.filter(p=>p.age<D.a+D.b+D.c+D.d+.05);
      M3S.bursts.forEach(b=>b.k+=dt*5); M3S.bursts=M3S.bursts.filter(b=>b.k<1);
    }
  }

  /* --- souris / doigt --- */
  function pos(e){ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }
  cv.style.touchAction='none';
  cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture&&cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId,pos(e)); drag={x:e.clientX,y:e.clientY,moved:0,start:pos(e)}; M3S.idle=4; M3S.tgt=null; const h=$('m3hint'); if(h) h.classList.add('gone'); });
  cv.addEventListener('pointermove',e=>{
    if(!ptr.has(e.pointerId)) return; const prev=ptr.get(e.pointerId), cur=pos(e); ptr.set(e.pointerId,cur);
    if(ptr.size===2){ const [a,b]=[...ptr.values()]; const dd=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pinch) M3S.dist=clamp(M3S.dist*(pinch/dd),2.4,10); pinch=dd; if(drag) drag.moved=99; return; }
    if(!drag) return; drag.moved+=Math.abs(cur[0]-prev[0])+Math.abs(cur[1]-prev[1]);
    M3S.yaw-=(cur[0]-prev[0])*.009; M3S.pitch=clamp(M3S.pitch+(cur[1]-prev[1])*.007,-.05,1.35); M3S.idle=4;
  });
  const up=e=>{
    if(!ptr.has(e.pointerId)) return; const was=ptr.size; ptr.delete(e.pointerId); if(ptr.size<2) pinch=0;
    if(drag&&drag.moved<7&&was===1){ const s=drag.start; let best=null,bd=1e9; pinHit.forEach(h=>{ const d=Math.hypot(h.x-s[0],h.y-s[1]); if(d<h.r&&d<bd){bd=d;best=h;} }); if(best) m3Select(best.id); }
    if(!ptr.size) drag=null;
  };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); M3S.dist=clamp(M3S.dist*(1+Math.sign(e.deltaY)*.08),2.4,10); M3S.idle=4; M3S.tgt=null; },{passive:false});
  cv.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft') M3S.yaw-=.1; else if(e.key==='ArrowRight') M3S.yaw+=.1; else if(e.key==='+') M3S.dist=clamp(M3S.dist-.4,2.4,10); else if(e.key==='-') M3S.dist=clamp(M3S.dist+.4,2.4,10); });
  cv.tabIndex=0;

  readTheme(); let n=0;
  /* EXPLICATION SUPPLÉMENTAIRE : BOUCLE D'ANIMATION DE LA VISIONNEUSE
   Chaque image : dt = temps écoulé (plafonné à 0,05 s), relecture du thème clair/sombre toutes les 45 images, ajustement de la taille,
   update() puis draw(). S'arrête toute seule si on quitte la page (M3S.raf changé ou canvas retiré).
  */
  function loop(ts){
    if(M3S.raf!==id||!cv.isConnected) return;
    const dt=Math.min(.05,(ts-(last||ts))/1000); last=ts;
    if(n++%45===0) readTheme();
    resize(); const S=m3Build(M3S.brand); update(S,dt); draw(S,dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

/* ============================================================================
 ===================== 5. PROTECTION DES DONNEES (tutos, fiches, comptes) =====================
 PROBLEME : les tutos que vous créez sont gardés dans le navigateur de l'appareil (localStorage). Le navigateur peut les
 effacer (nettoyage du cache, manque de place, désinstallation...). Cette section ajoute 4 protections :
   1) "STOCKAGE PERSISTANT" : on demande au navigateur de ne JAMAIS effacer nos données tout seul (navigator.storage.persist).
   2) COPIE DE SECOURS AUTOMATIQUE : à chaque enregistrement, une 2e copie est faite dans IndexedDB (autre zone du navigateur,
      base "sibelco_backup"). Au démarrage, si les données principales ont disparu, elles sont RESTAUREES toutes seules.
   3) SAUVEGARDE COMPLETE EN FICHIER (Paramètres > "Sauvegarde des données") : tutos + fiches + comptes + scores dans un seul
      fichier .json à garder (mail, clé USB, Drive...) et à réimporter sur n'importe quel appareil.
   4) RAPPEL sur l'accueil (classes 3 et 4) si aucune sauvegarde fichier depuis 14 jours.
 LIMITES A CONNAITRE : les PDF/PowerPoint ajoutés aux fiches sont dans une autre zone (sibelco_files) : ils ne sont pas
 dans la copie de secours ni dans le fichier .json (trop volumineux). Et chaque appareil a SES données : pour partager
 des tutos entre téléphones, utilisez la sauvegarde en fichier (ou un vrai serveur, non prévu ici).
 ============================================================================ */
const BK_KEYS=[SITE_KEY,VUKEY,'sibelco_annuaire_v1','sibelco_interv_v1',RMKEY,GIKEY,TDKEY,CVKEY,TPKEY,LBLKEY,NAVKEY,FHKEY,FNKEY,FLKEY,FZKEY,GLKEY,GLEKEY,M3_TXT_KEY,KEY,UKEY,FKEY,SKEY,GSKEY,G2KEY,LANG_KEY,'sibelco_last_export','sibelco_machcfg_v1','sibelco_bg_v1','sibelco_adm_v1','sibelco_reinit_v1','sibelco_encours_v1'];  // données à protéger
const LAST_EXPORT='sibelco_last_export';
/* ---------- MOTEUR DE SAUVEGARDE ----------
 Base IndexedDB « sibelco_backup », magasin « kv » :
   'snap'            = dernière copie (refaite après chaque enregistrement) ;
   'copie:<date>'    = copies DATÉES : une au premier démarrage de chaque journée, une avant chaque restauration ou fusion,
                       et celles demandées à la main. On garde les 20 dernières + la plus ancienne de chaque mois (6 mois) ;
   'dossier'         = dossier choisi pour la sauvegarde automatique en fichier (Chrome / Edge sur ordinateur).
 Chaque copie contient son empreinte SHA-256 : une copie abîmée est signalée et n'est jamais restaurée. */
function bkDb(){ return new Promise((ok,ko)=>{ const r=indexedDB.open('sibelco_backup',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>ok(r.result); r.onerror=()=>ko(r.error); }); }
async function bkOp(mode,fn){ const db=await bkDb(); try{ return await new Promise((ok,ko)=>{ const tx=db.transaction('kv',mode), rq=fn(tx.objectStore('kv')); tx.oncomplete=()=>ok(rq&&rq.result); tx.onerror=tx.onabort=()=>ko(tx.error); }); }finally{ db.close(); } }
const bkPut=(v,k)=>bkOp('readwrite',s=>s.put(v,k||'snap'));
const bkGet=k=>bkOp('readonly',s=>s.get(k||'snap'));
const bkDel=k=>bkOp('readwrite',s=>s.delete(k));
const bkKeys=()=>bkOp('readonly',s=>s.getAllKeys());
async function bkSha(o){ const t=JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]])); return hasCrypto()?hexOf(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))):shHash(t); }
const bkOkJson=v=>{ try{ return Array.isArray(JSON.parse(v)); }catch(e){ return false; } };
function bkSnapshot(){ const data={}; BK_KEYS.forEach(k=>{ try{ const v=localStorage.getItem(k); if(v!==null) data[k]=v; }catch(e){} }); return data; }
let bkTimer=null, bkOff=false;
function bkSchedule(){ if(bkOff) return; clearTimeout(bkTimer); bkTimer=setTimeout(bkNow,700); }       // attend 700ms après le dernier enregistrement
async function bkNow(){
  if(bkOff) return;
  try{ const data=bkSnapshot(); if(!(data[KEY]||data[UKEY])) return;
    if(data[KEY]&&!bkOkJson(data[KEY])) return;                                     // données abîmées : on ne remplace pas la bonne copie
    await bkPut({ts:Date.now(),data,sha:await bkSha(data)}); }catch(e){}
}
// copie datée ; why = 'jour' | 'main' | 'avant' (avant une restauration ou une fusion)
async function bkDated(why){
  const data=bkSnapshot(); if(!(data[KEY]||data[UKEY])||(data[KEY]&&!bkOkJson(data[KEY]))) return false;
  const sha=await bkSha(data), keys=(await bkKeys()).filter(k=>String(k).startsWith('copie:')).sort();
  if(why!=='main'&&keys.length){ const l=await bkGet(keys[keys.length-1]); if(l&&l.sha===sha) return true; }   // rien n'a changé : pas de doublon
  const n=k=>{ try{ return JSON.parse(data[k]).length||0; }catch(e){ return 0; } };
  const ts=Date.now();
  await bkPut({ts,why,sha,data,n:{t:n(KEY),f:n(FKEY),u:n(UKEY)}},'copie:'+new Date(ts).toISOString());
  await bkPrune(); return true;
}
async function bkPrune(){
  const keys=(await bkKeys()).filter(k=>String(k).startsWith('copie:')).sort(), keep=new Set(keys.slice(-20)), mois={};
  keys.forEach(k=>{ const m=k.slice(6,13); if(!mois[m]) mois[m]=k; });
  Object.keys(mois).sort().slice(-6).forEach(m=>keep.add(mois[m]));
  for(const k of keys) if(!keep.has(k)) await bkDel(k);
}
async function bkDaily(){
  try{ const j=new Date().toLocaleDateString('sv'), keys=(await bkKeys()).filter(k=>String(k).startsWith('copie:'));
    if(!keys.some(k=>new Date(k.slice(6)).toLocaleDateString('sv')===j)) await bkDated('jour'); }catch(e){}
}
// Contrôle du contenu avant restauration : clés connues, texte uniquement, listes lisibles, identifiants sans danger
function bkClean(data){
  const out={};
  Object.keys(data||{}).forEach(k=>{
    if(!BK_KEYS.includes(k)||typeof data[k]!=='string') return;
    if(k===UKEY||SH_ARR.includes(k)){
      let a; try{ a=JSON.parse(data[k]); }catch(e){ return; } if(!Array.isArray(a)) return;
      a=a.filter(it=>it&&typeof it==='object'&&(k===UKEY?validId(it.id):(it.id===undefined||safeId(it.id))));
      out[k]=JSON.stringify(a);
    } else out[k]=data[k];
  });
  return out;
}
// Écriture « tout ou rien » : si le stockage est plein, tout est remis comme avant
function bkWrite(data,part){                          // part = vrai : ne touche qu'aux données présentes dans le fichier
  const old=bkSnapshot();
  try{ if(!part) BK_KEYS.forEach(k=>{ if(!(k in data)) localStorage.removeItem(k); }); Object.keys(data).forEach(k=>localStorage.setItem(k,data[k])); return true; }
  catch(e){ BK_KEYS.forEach(k=>{ try{ k in old?localStorage.setItem(k,old[k]):localStorage.removeItem(k); }catch(x){} }); return false; }
}
// Toute écriture d'une donnée protégée déclenche la copie de secours, quelle que soit la page qui l'enregistre
{ const si=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ si.call(this,k,v); if(this===localStorage&&BK_KEYS.includes(k)) bkSchedule(); }; }
// on "enveloppe" les fonctions d'enregistrement existantes : elles font leur travail PUIS déclenchent la copie de secours
(function(){
  const a=save, b=saveFiches, c=saveUsers;
  save=function(){ a(); bkSchedule(); };
  saveFiches=function(){ b(); bkSchedule(); };
  saveUsers=function(){ c(); bkSchedule(); };
  const e=exportJSON; exportJSON=function(){ e(); try{ localStorage.setItem(LAST_EXPORT,String(Date.now())); }catch(x){} bkSchedule(); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) bkNow(); });   // copie aussi quand on quitte l'appli
})();
// stockage persistant : le navigateur ne doit plus effacer nos données de lui-même
async function askPersist(){ try{ if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted())) await navigator.storage.persist(); }catch(e){} }
// RESTAURATION : appelée AVANT le démarrage. Si tout a disparu du stockage principal mais que la copie de secours existe -> on remet tout.

/* ============================================================================
 DONNEES PARTAGEES DU SITE : fichier donnees.json (à mettre à côté de index.html, dans le dépôt Git)
   - Paramètres > "Exporter pour le site" télécharge donnees.json (tutos, fiches, mots-clés, flowsheet, textes, photos d'accueil).
     Les comptes, mots de passe, scores et réglages personnels n'y sont JAMAIS mis (le dépôt peut être public).
   - Vous remplacez donnees.json dans le dépôt puis vous faites le commit : au prochain chargement, chaque appareil
     fusionne ce fichier avec ses données.
   - La fusion n'a lieu que si le contenu du fichier a changé depuis la dernière fois (vos modifs locales ne sont pas écrasées à chaque ouverture).
   - FUSION « À TROIS » : l'appareil garde l'empreinte de chaque élément tel qu'il était dans le fichier la fois d'avant (SH_PREV).
     Pour chaque tuto / fiche / élément, on compare 3 versions : celle de l'ancien fichier, celle du nouveau fichier, celle de l'appareil.
       * seul le fichier a changé            -> on prend la version du fichier ;
       * seul l'appareil a changé            -> on GARDE la version de l'appareil (elle n'est plus écrasée) ;
       * les deux ont changé (conflit)       -> la version du fichier est installée ET, pour les tutos et les fiches, la version de
                                                l'appareil est gardée en copie, renommée « (ma version du jj/mm) » : rien n'est perdu ;
       * supprimé du fichier                 -> supprimé de l'appareil, sauf s'il y avait été modifié entre-temps.
     Après le rechargement, un bandeau résume ce qui a été fait (sessionStorage 'sibelco_sync_msg').
   - Si le stockage est plein pendant la fusion, TOUT est annulé (les anciennes données restent intactes).
 ============================================================================ */
const SH_ARR=[KEY,FKEY,GLKEY,CVKEY], SH_OBJ=[LBLKEY,NAVKEY,FHKEY,FNKEY,FLKEY,FZKEY,M3_TXT_KEY,TPKEY,GIKEY,VUKEY,SITE_KEY,'sibelco_annuaire_v1','sibelco_reinit_v1'], SH_HASH='sibelco_shared_hash', SH_IDS='sibelco_shared_ids_v1';
const SH_PREV='sibelco_shared_prev_v1', SH_COPY=[KEY,FKEY], SYNC_MSG='sibelco_sync_msg';   // SH_COPY = listes où un conflit garde une copie locale
const shHash=t=>{ let h=5381; for(let i=0;i<t.length;i++) h=((h<<5)+h+t.charCodeAt(i))|0; return t.length+':'+h; };
async function sharedSync(){
  try{
    const r=await fetch('donnees.json',{cache:'no-store'}); if(!r.ok) return false;
    const txt=await r.text(), h=shHash(txt);
    let d=JSON.parse(txt); admTake(d&&d.adm);        // mot de passe administrateur changé et publié : repris ici
    if(localStorage.getItem(SH_HASH)===h||shSeen().includes(h)) return false;
    if(d&&d.enc){                                   // fichier chiffré : il faut la clé du site sur cet appareil
      const key=siteKey(); if(!key){ SITE_LOCK='nokey'; return false; }
      try{ d=JSON.parse(await siteDecrypt(d,key)); SITE_LOCK=''; }catch(e){ SITE_LOCK='bad'; return false; }
    }
    if(!d||d.app!=='sibelco-tutos'||!d.data||typeof d.data!=='object') return false;
    let prev={}; try{ prev=JSON.parse(localStorage.getItem(SH_IDS))||{}; }catch(e){}
    let prevH=null; try{ prevH=JSON.parse(localStorage.getItem(SH_PREV)); }catch(e){}
    const now={}, del=lsArr(TDKEY), writes={}, st={upd:0,kept:0,copies:[]};
    const stamp=new Date().toLocaleDateString(lang==='en'?'en-GB':'fr-FR',{day:'2-digit',month:'2-digit'});
    SH_ARR.forEach(k=>{
      if(typeof d.data[k]!=='string') return;
      let fa=JSON.parse(d.data[k]); if(!Array.isArray(fa)) return;
      fa=fa.filter(it=>it&&typeof it==='object'&&(it.id===undefined||safeId(it.id)));   // identifiant piégé : élément ignoré
      const ids=fa.filter(it=>it&&it.id!==undefined).map(it=>it.id); now[k]=ids;
      const ph=(prevH&&prevH[k])||null;                        // empreintes de l'ancien fichier pour cette liste
      let la=null; try{ la=JSON.parse(localStorage.getItem(k)); }catch(e){}
      if(!Array.isArray(la)) la=[];
      // supprimé dans le fichier (il y était la fois d'avant, il n'y est plus) -> retiré aussi de cet appareil… sauf s'il a été modifié ici
      la=la.filter(x=>{
        if(!(x&&x.id!=='tobl'&&(prev[k]||[]).includes(x.id)&&!ids.includes(x.id))) return true;
        if(ph&&ph[x.id]&&shItemH(x)!==ph[x.id]){ st.kept++; return true; }
        return false;
      });
      fa.forEach(it=>{
        if(k===KEY&&it&&del.includes(it.id)) return;           // tuto supprimé ici : il ne revient pas
        const i=it&&it.id!==undefined?la.findIndex(x=>x&&x.id===it.id):-1;
        if(i<0){ la.push(it); st.upd++; return; }
        const lo=la[i], lh=shItemH(lo), fh=shItemH(it), p=ph&&ph[it.id];
        if(lh===fh) return;                                     // identiques : rien à faire
        if(p&&lh!==p&&fh===p){ st.kept++; return; }             // seul l'appareil a changé : on garde sa version
        if(p&&lh!==p&&SH_COPY.includes(k)){                     // les deux ont changé : on garde une copie de la version locale
          const c=JSON.parse(JSON.stringify(lo)); c.id=uid();
          const f='title' in c?'title':'name' in c?'name':null;
          if(f) c[f]=(c[f]||'')+L(` (ma version du ${stamp})`,` (my version ${stamp})`);
          la.splice(i+1,0,c); st.copies.push(lo.title||lo.name||String(lo.id));
        }
        la[i]=it; st.upd++;
      });
      writes[k]=JSON.stringify(la);
    });
    writes[TDKEY]=JSON.stringify(del.filter(id=>(now[KEY]||[]).includes(id)));
    SH_OBJ.forEach(k=>{
      if(typeof d.data[k]!=='string') return;
      const fo=JSON.parse(d.data[k]); if(!fo||typeof fo!=='object'||Array.isArray(fo)) return;
      if(k===FHKEY){ writes[k]=JSON.stringify(fo); return; }   // FHKEY (flowsheets supprimés) : la liste du fichier fait foi
      let lo={}; try{ lo=JSON.parse(localStorage.getItem(k))||{}; }catch(e){}
      const ph=(prevH&&prevH[k])||null;
      // retiré du fichier depuis la dernière fois (ex. une personne enlevée de l'annuaire) : retiré ici aussi, sauf si modifié sur cet appareil
      if(ph) Object.keys(lo).forEach(q=>{ if(ph[q]&&!(q in fo)&&shItemH(lo[q])===ph[q]){ delete lo[q]; st.upd++; } });
      Object.keys(fo).forEach(q=>{
        if(!(q in lo)){ lo[q]=fo[q]; return; }
        const lh=shItemH(lo[q]), fh=shItemH(fo[q]), p=ph&&ph[q];
        if(lh===fh) return;
        if(p&&lh!==p&&fh===p){ st.kept++; return; }             // modifié seulement sur cet appareil : on le garde
        lo[q]=fo[q];
      });
      writes[k]=JSON.stringify(lo);
    });
    writes[SH_IDS]=JSON.stringify(Object.assign(prev,now));
    writes[SH_PREV]=JSON.stringify(shPrevOf(d.data));
    writes[SH_HASH]=h;
    try{ await bkDated('avant'); }catch(e){}         // copie datée avant de fusionner : on peut toujours revenir en arrière
    // écriture « tout ou rien » : si le stockage est plein, on remet les anciennes valeurs
    const old={};
    try{ Object.keys(writes).forEach(k=>{ old[k]=localStorage.getItem(k); localStorage.setItem(k,writes[k]); }); }
    catch(e){
      Object.keys(old).forEach(k=>{ try{ old[k]===null?localStorage.removeItem(k):localStorage.setItem(k,old[k]); }catch(x){} });
      try{ sessionStorage.setItem(SYNC_MSG,L('Les nouvelles données du site n’ont pas pu être installées : le stockage de cet appareil est plein (voir Paramètres > Stockage). Vos données actuelles sont intactes.','The new site data could not be installed: this device’s storage is full (see Settings > Storage). Your current data is intact.')); }catch(x){}
      return false;
    }
    shSee(h);
    let msg='';
    if(st.upd) msg+=L(`Données du site mises à jour (${st.upd} élément${st.upd>1?'s':''}).`,`Site data updated (${st.upd} item${st.upd>1?'s':''}).`);
    if(st.kept) msg+=' '+L(`${st.kept} modification${st.kept>1?'s':''} faite${st.kept>1?'s':''} sur cet appareil conservée${st.kept>1?'s':''}.`,`${st.kept} change${st.kept>1?'s':''} made on this device kept.`);
    if(st.copies.length) msg+=' '+L(`Conflit : votre version de « ${st.copies.join(' », « ')} » a été gardée en copie « (ma version du ${stamp}) ».`,`Conflict: your version of “${st.copies.join('”, “')}” was kept as a copy “(my version ${stamp})”.`);
    try{ if(msg) sessionStorage.setItem(SYNC_MSG,msg.trim()); }catch(e){}
    location.reload(); return true;
  }catch(e){ return false; }
}
// empreintes de chaque élément d'un contenu partagé (sert de « version d'avant » pour la prochaine fusion)
const shItemH=v=>shHash(JSON.stringify(v===undefined?null:v));
function shPrevOf(data){
  const p={};
  SH_ARR.forEach(k=>{ try{ const a=JSON.parse(data[k]); if(Array.isArray(a)){ p[k]={}; a.forEach(it=>{ if(it&&it.id!==undefined) p[k][it.id]=shItemH(it); }); } }catch(e){} });
  SH_OBJ.forEach(k=>{ try{ const o=JSON.parse(data[k]); if(o&&typeof o==='object'&&!Array.isArray(o)){ p[k]={}; Object.keys(o).forEach(q=>{ p[k][q]=shItemH(o[q]); }); } }catch(e){} });
  return p;
}
function shIdsOf(data){ const n={}; SH_ARR.forEach(k=>{ try{ const a=JSON.parse(data[k]); if(Array.isArray(a)) n[k]=a.filter(it=>it&&it.id!==undefined).map(it=>it.id); }catch(e){} }); return n; }
// bandeau affiché après le rechargement qui suit une fusion (résumé de ce qui a été fait)
function showSyncMsg(){
  let m=null; try{ m=sessionStorage.getItem(SYNC_MSG); sessionStorage.removeItem(SYNC_MSG); }catch(e){}
  if(!m) return;
  const b=document.createElement('div'); b.className='updbar noprint'; b.setAttribute('role','status');
  b.innerHTML=`<span>${esc(m)}</span><button class="primary small">OK</button>`;
  b.querySelector('button').onclick=()=>b.remove(); document.body.appendChild(b);
}
// fichiers donnees.json déjà lus ou remplacés par cet appareil : si l'un d'eux réapparaît (mise en ligne pas encore faite,
// ou site pas encore à jour), il est ignoré au lieu d'écraser les changements plus récents.
const SH_SEEN='sibelco_shared_seen';
const shSeen=()=>lsArr(SH_SEEN);
function shSee(h){ if(!h) return; const a=shSeen().filter(x=>x!==h); a.push(h); lsPut(SH_SEEN,a.slice(-15)); }
// empreinte du fichier actuellement en ligne (null = pas d'Internet ou pas de fichier)
async function shOnline(){ try{ const r=await fetch('donnees.json',{cache:'no-store'}); return r.ok?shHash(await r.text()):null; }catch(e){ return null; } }
async function siteExport(){
  const on=await shOnline();
  if(on&&on!==localStorage.getItem(SH_HASH)&&!shSeen().includes(on)){            // quelqu'un d'autre a publié entre-temps
    if(!SITE_LOCK&&await sharedSync()) return false;                              // fusion puis rechargement : rien n'est écrasé
    if(!(await askOk(L('Le contenu en ligne n’a pas pu être lu sur cet appareil (clé du site absente ou différente, ou stockage plein). Si vous continuez, il sera REMPLACÉ par celui de cet appareil.\n\nLe plus sûr : Annuler, puis saisir la bonne clé dans Paramètres > Sécurité.','The online content could not be read on this device (site key missing or different, or storage full). If you continue, it will be REPLACED by this device’s.\n\nSafest: Cancel, then enter the right key in Settings > Security.')))) return false;
  }
  const data={}; [...SH_ARR,...SH_OBJ].forEach(k=>{ try{ const v=localStorage.getItem(k); if(v!==null) data[k]=v; }catch(e){} });
  const adm=admGet(), env={app:'sibelco-tutos',version:2,date:new Date().toISOString()}; if(adm) env.adm=adm;
  // CHIFFREMENT : avec une clé du site, le fichier public n'est lisible qu'avec cette clé (l'empreinte du mot de passe admin reste à côté)
  const key=siteKey(); let out;
  if(key){ try{ const e=JSON.parse(await siteEncrypt(JSON.stringify(Object.assign({},env,{data})),key)); if(adm) e.adm=adm; out=JSON.stringify(e); }catch(e){ toast(L('Chiffrement impossible : ouvrez l’appli en https://','Encryption failed: open the app over https://')); return false; } }
  else {
    if(!(await askOk(L('Aucune clé du site : le contenu publié (annuaire, tutos…) sera lisible par tout le monde sur Internet. Continuer quand même ?\n\nConseil : définissez d’abord une clé dans Paramètres > Sécurité.','No site key: the published content (directory, tutorials…) will be readable by anyone on the Internet. Continue anyway?\n\nTip: first set a key in Settings > Security.')))) return false;
    out=JSON.stringify(Object.assign(env,{data}),null,1);
  }
  if(!(await saveJsonFile('donnees.json',out,(key?L('Fichier chiffré enregistré. ','Encrypted file saved. '):L('Fichier enregistré. ','File saved. '))+L('Il reste à le mettre en ligne (Paramètres > Publier).','It still has to be put online (Settings > Publish).')))) return false;   // annulé : rien ne change
  shSee(localStorage.getItem(SH_HASH)); shSee(on);
  try{ localStorage.setItem(SH_HASH,shHash(out)); }catch(e){}      // cet appareil a déjà ce contenu : pas de re-fusion de son propre fichier
  try{ localStorage.setItem(SH_PREV,JSON.stringify(shPrevOf(data))); localStorage.setItem(SH_IDS,JSON.stringify(Object.assign((()=>{ try{ return JSON.parse(localStorage.getItem(SH_IDS))||{}; }catch(e){ return {}; } })(),shIdsOf(data)))); }catch(e){}   // ce contenu devient la « version d'avant » des prochaines fusions
  try{ localStorage.removeItem('sibelco_adm_new'); localStorage.setItem(PUB_T,String(Date.now())); }catch(e){}
  if(state.view==='settings') renderSettings();
  return true;
}
const PUB_T='sibelco_pub_t';                                       // date du dernier fichier préparé pour la mise en ligne
async function safeBoot(){
  if(document.readyState==='loading') await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));   // attend machines.js et gestion.js
  let restored=false;
  try{
    const k0=localStorage.getItem(KEY), lost=(k0===null&&localStorage.getItem(UKEY)===null)||(k0!==null&&!bkOkJson(k0));   // disparues ou abîmées
    if(lost&&!sessionStorage.getItem('sibelco_restoring')){
      const b=await bkGet();
      if(b&&b.data&&(b.data[KEY]||b.data[UKEY])&&(!b.sha||b.sha===await bkSha(b.data))){ Object.keys(b.data).forEach(k=>localStorage.setItem(k,b.data[k])); sessionStorage.setItem('sibelco_restoring','1'); restored=true; }
    }
  }catch(e){}
  if(restored){ location.reload(); return; }          // le script relit alors les données restaurées
  if(await sharedSync()) return;                      // nouveau donnees.json dans le dépôt : fusion puis rechargement
  try{ sessionStorage.removeItem('sibelco_restoring'); }catch(e){}
  boot(); showSyncMsg(); askPersist(); setTimeout(async()=>{ await bkDaily(); bkNow(); },1500);
}
// SAUVEGARDE COMPLETE en fichier / RESTAURATION : voir gestion.js
const fmtD=t=>t?new Date(+t).toLocaleString(lang,{dateStyle:'short',timeStyle:'short'}):L('jamais','never');
// Panneau "Sauvegarde des données" ajouté en bas des Paramètres
(function(){
  const rs=renderSettings;
  renderSettings=function(){
    rs();
    const adm=settings.cls>=3;
    $('app').insertAdjacentHTML('beforeend',`<div class="panel" id="safepanel"><h3 style="margin-top:0">${L('Sauvegarde des données','Data backup')}</h3>
      <p class="meta">${L('Tout est enregistré sur cet appareil. S’il tombe en panne, seul un fichier de sauvegarde rangé ailleurs permet de tout récupérer.','Everything is stored on this device. If it breaks down, only a backup file stored elsewhere can recover it.')}</p>
      <div id="safest" class="meta" style="display:block;line-height:1.9">…</div>
      ${adm?gsBackupHTML():''}</div>`);
    (async()=>{
      let per=false, snap=null;
      try{ per=!!(navigator.storage&&navigator.storage.persisted&&await navigator.storage.persisted()); }catch(e){}
      try{ snap=await bkGet(); }catch(e){}
      const el=$('safest'); if(!el) return;
      el.innerHTML=`<div>${per?'<b class="stok">OK</b>':'<b class="stko">!</b>'} ${L('Protection du navigateur','Browser protection')} : <b>${per?L('activée (non effaçable automatiquement)','on (not auto-erased)'):L('non accordée','not granted')}</b>${per?'':` <button class="small" onclick="askPersist().then(()=>renderSettings())">${L('Activer','Enable')}</button>`}</div>
        <div>${snap?'<b class="stok">OK</b>':'<b class="stko">!</b>'} ${L('Copie de secours automatique','Automatic safety copy')} : <b>${snap?fmtD(snap.ts):L('aucune pour l’instant','none yet')}</b></div>
        <div>${localStorage.getItem(LAST_EXPORT)?'<b class="stok">OK</b>':'<b class="stko">!</b>'} ${L('Dernière sauvegarde en fichier','Last backup file')} : <b>${fmtD(localStorage.getItem(LAST_EXPORT))}</b></div>
        ${lsGaugeHTML()}`;
    })();
  };
})();
/* JAUGE DU STOCKAGE "TEXTE" (localStorage) : tutos, fiches, photos, textes y sont rangés et le navigateur le limite à ~5 Mo
   (Chrome, Edge, Firefox, Safari), quelle que soit la place libre sur l'appareil. Les photos sont ce qui pèse le plus.
   lsUsage() additionne la taille de toutes les clés ; au-delà de 80 % un avertissement s'affiche après chaque enregistrement.
   Si la jauge approche 100 % : réduire ou retirer des photos, supprimer les tutos inutiles, ou transformer les gros PowerPoint en PDF. */
const LS_QUOTA=5*1024*1024;   // en caractères (limite la plus courante)
function lsUsage(){ let n=0; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); n+=k.length+(localStorage.getItem(k)||'').length; } }catch(e){} return n; }
function lsTop(nb){ const a=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); a.push([k,(localStorage.getItem(k)||'').length]); } }catch(e){} return a.sort((x,y)=>y[1]-x[1]).slice(0,nb); }
const LS_NAMES={[KEY]:['Tutoriels','Tutorials'],[FKEY]:['Fiches','Sheets'],[TPKEY]:['Photos d’accueil','Home photos'],[UKEY]:['Comptes','Accounts'],[GIKEY]:['Images du jeu','Game images'],[VUKEY]:['Photos « Ce que la machine voit »','“What the machine sees” pictures'],[NAVKEY]:['Menu','Menu'],[GLKEY]:['Glossaire','Glossary'],[SITE_KEY]:['Réglages et photo du site','Site settings and picture'],sibelco_machcfg_v1:['Machines et sites','Machines and sites']};
function lsGaugeHTML(){
  const u=lsUsage(), p=Math.min(100,Math.round(u/LS_QUOTA*100)), col=p>=90?'#c62828':p>=75?'#ef6c00':'#2e7d32';
  const top=lsTop(12).filter(([k])=>LS_NAMES[k]).slice(0,3).map(([k,n])=>`${esc(LS_NAMES[k]?L(...LS_NAMES[k]):k)} ${(n/1048576).toFixed(2)} Mo`).join(' · ');
  return `<div style="margin-top:6px">${p>=75?'<b class="stko">!</b>':'<b class="stok">OK</b>'} ${L('Stockage des tutos / fiches / photos','Storage for tutorials / sheets / photos')} : <b>${(u/1048576).toFixed(2)} Mo / ${(LS_QUOTA/1048576).toFixed(0)} Mo (${p} %)</b>
    <div style="height:8px;border-radius:4px;background:var(--line);overflow:hidden;margin:4px 0;max-width:420px"><div style="height:100%;width:${p}%;background:${col}"></div></div>
    ${p>=60?`<span style="font-size:.85em">${L('Plus gros','Largest')} : ${top}</span>`:''}
    ${p>=75?`<div class="box danger" style="margin-top:6px">${L('Le stockage est presque plein : retirez des photos inutiles ou supprimez d’anciens tutos, sinon les prochains enregistrements échoueront.','Storage is almost full: remove unneeded photos or delete old tutorials, otherwise next saves will fail.')}</div>`:''}</div>`;
}
(function(){
  let warned=false;
  const chk=()=>{ if(!warned&&lsUsage()>LS_QUOTA*0.8){ warned=true; setTimeout(()=>toast(L('Attention : stockage presque plein (Paramètres > Sauvegardes)','Warning: storage almost full (Settings > Backups)')),2800); } };
  const a=save, b=saveFiches; save=function(){ a(); chk(); }; saveFiches=function(){ b(); chk(); };
})();
/* EXPLICATION SUPPLÉMENTAIRE : PREMIERS APPELS AU CHARGEMENT
 netUpdate() : affiche la pastille Hors ligne si besoin ;
 instUpdate() : affiche le bouton Installer si le navigateur le propose.
*/
/* PHOTOS DES CARTES : fitCover() choisit entre « remplir » et « afficher en entier sur fond flou » selon le format de la photo.
   Un observateur l'applique à toutes les cartes (accueil, tutos, fiches, dossiers...) dès qu'elles sont dessinées. */
function fitCover(img){
  const c=img.parentElement; if(!c||!c.classList.contains('cover')) return;
  const go=()=>{ if(!img.naturalWidth) return; const r=img.naturalWidth/img.naturalHeight, box=c.clientHeight?c.clientWidth/c.clientHeight:2;
    const near=Math.abs(Math.log(r/box))<0.3; c.classList.toggle('fitc',!near);
    if(!near) c.style.setProperty('--ci','url("'+img.src+'")'); };
  if(img.complete&&img.naturalWidth) go(); else img.addEventListener('load',go,{once:true});
}
(function(){
  const run=()=>document.querySelectorAll('.card .cover img:not([data-fit])').forEach(i=>{ i.dataset.fit='1'; fitCover(i); });
  new MutationObserver(run).observe(document.body,{childList:true,subtree:true}); run();
})();
mountLogos(); netUpdate(); instUpdate();

/*
 ===================== 6. SIBELCO 2.1 : HISTORIQUE, REPRISE, RECHERCHE GLOBALE =====================
 Trois ajouts indépendants du reste du code (ils « enveloppent » les fonctions d'affichage existantes) :

 a) HISTORIQUE DU NAVIGATEUR : chaque page affichée (accueil, liste, tuto, fiche, jeu...) est inscrite dans l'historique
    du navigateur (history.pushState). Le bouton « Retour » du téléphone (ou du navigateur) revient donc à la page
    précédente au lieu de QUITTER l'appli. Le geste « précédent » d'Android / iOS fonctionne aussi.
      - histPush()    : inscrit la page courante (ou remplace l'entrée si c'est la même page redessinée) ;
      - histRestore() : ré-affiche une page à partir de ce qui avait été inscrit ;
      - histLock      : évite d'inscrire une page pendant qu'on la restaure (sinon boucle).
 b) REPRENDRE : le dernier tutoriel ouvert est mémorisé dans le compte (settings.lastTuto). S'il n'est pas terminé,
    l'accueil affiche une carte « Reprendre » avec un bouton. (resumeHTML)
 c) RECHERCHE GLOBALE : champ sur l'accueil qui cherche en même temps dans les tutos (titre, machine, catégorie, étapes),
    les fiches (titre, machine, texte) et les mots-clés (mot, définition). Un clic ouvre directement l'élément. (gSearch)
*/
let histLock=false;
function histSnap(){ return {view:state.view,section:state.section,id:state.id||null,fid:state.fid||null,mach:state.mach||null,fl:(typeof FL!=='undefined'&&FL.site)||null,gl:(typeof GL!=='undefined'&&GL.q)||'',gst:state.view==='settings'&&typeof GST!=='undefined'?GST:''}; }   // gst = onglet des Paramètres
const histSame=(a,b)=>!!a&&!!b&&a.view===b.view&&a.section===b.section&&a.id===b.id&&a.fid===b.fid&&(a.mach||null)===(b.mach||null)&&(a.gst||'')===(b.gst||'');
function histPush(over){
  if(histLock||document.body.classList.contains('nolog')) return;
  const s=Object.assign(histSnap(),over||{}), cur=history.state&&history.state.sib;
  try{ if(histSame(cur,s)) history.replaceState({sib:s},''); else history.pushState({sib:s},''); }catch(e){}
}
function histRestore(s){
  histLock=true;
  try{
    if(typeof m3Stop==='function') m3Stop();
    Object.assign(state,{view:s.view,section:s.section,id:s.id,fid:s.fid});
    const v=s.view; if(v==='settings'&&s.gst&&typeof GST!=='undefined') GST=s.gst;   // retour : même onglet des Paramètres
    if(v==='view'&&s.id&&tutos.some(t=>t.id===s.id)) openTuto(s.id);
    else if(v==='fiche'&&s.fid&&fiches.some(f=>f.id===s.fid)) openFiche(s.fid);
    else if(v==='fiche'||v==='fedit'||v==='fiches') renderFiches(s.section);
    else if(v==='machine'&&s.mach) renderMachine(s.mach);
    else if(v==='profil') renderProfile();
    else if(v==='equipe') renderOrg();
    else if(v==='model3d'&&s.id) render3DModel(s.id);
    else if(v==='techno') renderTechno(s.id);
    else if(v==='qr') renderQR();
    else if(v==='flow') renderFlow(s.fl||undefined);
    else if(v==='gloss'){ if(typeof GL!=='undefined') GL.q=s.gl||''; renderGloss(); }
    else if(v==='edit'||v==='list'||v==='view') renderList();
    else if(v==='game'||v==='jeux') renderGame();
    else if(v==='custom'&&!isCust(s.section)) renderHome();
    else renderSection();
  }catch(e){ try{ renderHome(); }catch(x){} }
  histLock=false;
}
window.addEventListener('popstate',e=>{
  if(document.body.classList.contains('nolog')) return;            // écran de connexion : rien à restaurer
  const s=e.state&&e.state.sib;
  histRestore(s||{view:'home',section:'home',id:null,fid:null});
});
// Enveloppe des fonctions d'affichage : après chaque affichage, la page est inscrite dans l'historique.
['renderHome','renderList','openTuto','openFiche','renderFiches','renderFlow','renderGloss','renderGame','renderSettings','render3DModel',
 'renderCustom','renderMachines3D','renderConv','renderDel','renderEditor','renderFicheEditor','renderQR'].forEach(n=>{
  const f=window[n]; if(typeof f!=='function') return;
  window[n]=function(){ const r=f.apply(this,arguments); histPush(); return r; };
});
if(typeof gFrame==='function'){ const g=gFrame; window.gFrame=function(){ const r=g.apply(this,arguments); histPush({view:'game'}); return r; }; }
// Après la connexion : l'accueil remplace l'entrée « connexion » (pas d'entrée inutile dans l'historique).
if(typeof enter==='function'){ const en=enter; window.enter=function(){ histLock=true; try{ en.apply(this,arguments); }finally{ histLock=false; } try{ history.replaceState({sib:histSnap()},''); }catch(e){} }; }

/* b) REPRENDRE : mémorise le dernier tuto ouvert (dans le compte) et affiche la carte sur l'accueil. */
{ const ot=openTuto; window.openTuto=function(id){ const r=ot.apply(this,arguments); if(settings&&settings.id&&tutos.some(t=>t.id===id)&&!isLocked(tutos.find(t=>t.id===id))){ if(settings.lastTuto!==id){ settings.lastTuto=id; saveSettings(); } } return r; }; }
function resumeHTML(){
  const id=settings&&settings.lastTuto; if(!id) return '';
  const raw=tutos.find(t=>t.id===id); if(!raw||isDone(id)||isLocked(raw)) return '';
  const t=view(raw), n=(t.steps||[]).length, d=state.done[id]||[], dn=d.filter(Boolean).length, p=n?Math.round(dn/n*100):0;
  return `<div class="box resume"><div class="rt"><span class="meta">${esc(L('Reprendre où vous en étiez','Pick up where you left off'))}</span><b>${esc(t.title)}</b>
    <span class="meta">${esc(machineL(t.machine))} · ${esc(t.duration)} ${esc(T('min'))} · ${n} ${esc(L('étapes','steps'))}${dn?` · ${dn}/${n} ${esc(L('faites','done'))}`:''}</span>
    ${dn?`<div class="progress"><div style="width:${p}%"></div></div>`:''}</div>
    <div class="ra"><button class="primary" onclick="openTuto('${esc(id)}')">${esc(L('Reprendre','Resume'))} →</button>
    <button class="small" title="${esc(L('Retirer cette carte','Remove this card'))}" aria-label="${esc(L('Retirer','Remove'))}" onclick="settings.lastTuto='';saveSettings();renderHome()">✕</button></div></div>`;
}

/* c) RECHERCHE GLOBALE (accueil) : jusqu'à 10 résultats, les termes trouvés sont surlignés. */
// mots cherchés : sans accents, et sans le « s » ou « x » final (« buses » trouve aussi « buse »)
const gWords=q=>gNorm(q).split(/\s+/).filter(w=>w.length>=2).map(w=>w.length>3?w.replace(/[sx]$/,''):w);
const gNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function gMark(txt,words){
  let h=esc(txt||'');
  words.forEach(w=>{ if(!w) return; const re=new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[aeiouc]/g,c=>({a:'[aàâä]',e:'[eéèêë]',i:'[iîï]',o:'[oôö]',u:'[uùûü]',c:'[cç]'})[c])+')','ig'); h=h.replace(re,'<mark>$1</mark>'); });
  return h;
}
function gSearch(q,bid){   // bid = où afficher les résultats (accueil : gres ; fenêtre de recherche : gsRes)
  const box=$(bid||'gres'); if(!box) return;
  const words=gWords(q);
  if(!words.length){ box.innerHTML=''; return; }
  const hit=s=>{ const n=gNorm(s); return words.every(w=>n.includes(w)); };
  const res=[];
  tutos.forEach(raw=>{ if(!tutoVisible(raw)) return; const t=view(raw); const steps=(t.steps||[]).map(s=>s.text).join(' ');
    if(hit([t.title,t.machine,t.category,t.level].join(' '))||hit(steps)) res.push({k:'t',id:t.id,title:t.title,sub:[catL(t.category),machineL(t.machine),levelL(t.level)].filter(Boolean).join(' · '),lock:isLocked(raw)}); });
  fiches.forEach(f=>{ if(hit([f.title,f.machine,f.text].join(' '))) res.push({k:'f',id:f.id,title:f.title,sub:({constructeur:T('nav_cons'),consommables:T('nav_cons2'),presentation:T('nav_pres')})[f.type]||f.type}); });
  if(typeof glItems==='function') glItems().forEach(g=>{ const w=lang==='en'&&g.word_en?g.word_en:g.word, d=lang==='en'&&g.def_en?g.def_en:g.def; if(hit(w+' '+d)) res.push({k:'g',word:g.word,title:w,sub:d}); });
  if(typeof mxAll==='function') mxAll().forEach(m=>{ if(hit([m.label,m.brand,m.model,m.siteName].join(' '))) res.push({k:'m',id:m.k,title:m.label,sub:[m.brand,m.model,m.siteName].filter(Boolean).join(' · ')}); });
  // Les titres qui contiennent le mot d'abord, puis le reste, 10 résultats maximum.
  res.sort((a,b)=>(hit(b.title)?1:0)-(hit(a.title)?1:0));
  const top=res.slice(0,10);
  const KL={t:L('Tuto','Tutorial'),f:L('Fiche','Sheet'),g:L('Mot','Word'),m:L('Machine','Machine')};
  box.innerHTML=top.length?top.map(r=>{
    const act=r.k==='t'?`openTuto('${esc(r.id)}')`:r.k==='f'?`openFiche('${esc(r.id)}')`:r.k==='m'?`mxGo('${esc(r.id)}')`:`GL.q=${esc(JSON.stringify(r.word))};renderGloss()`;
    return `<button class="gr" role="listitem" onclick="${act}"><span class="gk ${r.k}">${esc(KL[r.k])}</span><span class="gt">${gMark(r.title,words)}${r.lock?L(' (verrouillé)',' (locked)'):''}<small>${gMark(r.sub,words)}</small></span></button>`;
  }).join('')+(res.length>10?`<div class="none">${res.length-10} ${esc(L('autres résultats : précisez la recherche.','more results: refine your search.'))}</div>`:'')
  :`<div class="none">${esc(L('Aucun résultat.','No result.'))}</div>`;
}
// Raccourci clavier : touche « / » (hors champ de saisie) = aller au champ de recherche de la page.
document.addEventListener('keydown',e=>{
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey) return;
  const a=document.activeElement; if(a&&(/^(input|textarea|select)$/i.test(a.tagName)||a.isContentEditable)) return;
  const f=document.getElementById('gq')||document.getElementById('glQ')||(($('q')&&!$('filters').classList.contains('hidden'))?$('q'):null);
  if(f){ e.preventDefault(); f.focus(); f.select&&f.select(); }
});

/* EXPLICATION SUPPLÉMENTAIRE : LANCEMENT
 safeBoot() (section 5) restaure d'abord les données depuis la copie de secours si elles ont disparu, puis appelle boot().
*/
/* ============================================================================
 ===================== FOND D'ÉCRAN (réglable dans Paramètres) =====================
 3 choix, gardés sur l'appareil (clé BGKEY) :
   - "site"   : la photo du site, fichier fond-verre.jpg du dossier (POUR LA CHANGER POUR TOUT LE MONDE : remplacez ce fichier
                par une autre photo portant le même nom, puis lancez maj-version.ps1) ;
   - "custom" : une photo choisie sur l'appareil (réduite à 1920 px, gardée dans IndexedDB, clé 'bg:custom') ;
   - "none"   : fond uni.
 "veil" = voile clair (ou sombre en mode sombre) posé sur la photo pour que le texte reste lisible : 0.55 = photo très visible,
 0.95 = photo à peine visible. La photo est posée dans un bloc #bgimg fixe derrière la page (z-index -1).
============================================================================ */
const BGKEY='sibelco_bg_v1', BG_SITE='fond-verre.jpg';
const bgGet=()=>{ try{ return Object.assign({mode:'site',veil:0.82},JSON.parse(localStorage.getItem(BGKEY))||{}); }catch(e){ return {mode:'site',veil:0.82}; } };
function bgSet(o){ try{ localStorage.setItem(BGKEY,JSON.stringify(Object.assign(bgGet(),o))); }catch(e){ toast(T('storage_full')); } applyBg(); }
let bgUrl=null;
async function applyBg(){
  { const c=siteCfg().bgImg, s=document.documentElement.style; c&&imgUrl(c)?s.setProperty('--sitebg','url("'+c+'")'):s.removeProperty('--sitebg'); }   // même photo dans les bandeaux
  let el=$('bgimg'); if(!el){ el=document.createElement('div'); el.id='bgimg'; el.className='noprint'; el.setAttribute('aria-hidden','true'); document.body.prepend(el); }
  const b=bgGet(); let src='';
  if(b.mode==='site') src=siteCfg().bgImg||BG_SITE;
  else if(b.mode==='custom'){ try{ src=(await idbGet('bg:custom'))||''; }catch(e){} if(!src) src=BG_SITE; }
  if(bgUrl&&bgUrl!==src) bgUrl=null;
  document.documentElement.style.setProperty('--veil',String(Math.min(0.97,Math.max(0.4,+b.veil||0.82))));
  if(!src){ el.style.backgroundImage=''; document.documentElement.classList.remove('hasbg'); return; }
  const im=new Image();
  im.onload=()=>{ el.style.backgroundImage='url("'+im.src.replace(/"/g,'%22')+'")'; document.documentElement.classList.add('hasbg'); };
  im.onerror=()=>{ el.style.backgroundImage=''; document.documentElement.classList.remove('hasbg'); };   // fichier absent : fond uni
  im.src=src; bgUrl=src;
}
function bgPick(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  readImg(f,1920,0.8,async u=>{ try{ await idbPut('bg:custom',u); bgSet({mode:'custom'}); toast(L('Fond d’écran changé','Background changed')); renderSettings(); }catch(e){ toast(T('storage_full')); } });
}
function bgPanelHTML(){
  const b=bgGet(), opt=(v,t)=>`<label class="bgopt"><input type="radio" name="bgm" value="${v}" ${b.mode===v?'checked':''} onchange="bgSet({mode:'${v}'});renderSettings()"> ${t}</label>`;
  return `<div class="panel" id="bgpanel"><h3 style="margin-top:0">${L('Fond d’écran','Background')}</h3>
    <div class="row" style="gap:16px">${opt('site',L('Photo du site','Site photo'))}${opt('custom',L('Ma photo','My photo'))}${opt('none',L('Uni','Plain'))}</div>
    <div class="row" style="margin-top:8px"><label class="btn small" style="cursor:var(--cur2,pointer)">${L('Choisir une photo…','Choose a photo…')}<input type="file" accept="image/*" class="hidden" onchange="bgPick(this)"></label>
      <span class="meta">${L('La photo reste sur cet appareil.','The photo stays on this device.')}</span></div>
    ${b.mode!=='none'?`<label>${L('Lisibilité (voile sur la photo)','Readability (veil over the photo)')}</label>
    <input type="range" min="0.5" max="0.95" step="0.01" value="${b.veil}" style="max-width:320px" oninput="document.documentElement.style.setProperty('--veil',this.value)" onchange="bgSet({veil:+this.value})">`:''}
    ${canEditTutos()?`<p class="meta">${L('Pour changer la photo pour tout le monde : onglet « Textes et image ».','To change the photo for everyone: “Texts and picture” tab.')}</p>`:''}</div>`;
}
(function(){ const rs=renderSettings; renderSettings=function(){ rs(); const s=$('safepanel'); const h=bgPanelHTML(); if(s) s.insertAdjacentHTML('beforebegin',h); else $('app').insertAdjacentHTML('beforeend',h); }; })();
/* ============================================================================
 ===================== MON PROFIL + ÉQUIPE / ORGANIGRAMME =====================
 PROFIL (menu « Mon profil ») : photo, nom, poste, site, email, téléphone, description. Bouton Teams (discussion / appel) si l'email
 est renseigné (liens officiels teams.microsoft.com, ouverts dans Teams).
 ANNUAIRE : chaque personne choisit d'apparaître dans l'annuaire du site (case à cocher). Les profils visibles sont rangés dans
 DIR_KEY et partagés par donnees.json (« Exporter pour le site ») : ATTENTION, ce fichier est public sur GitHub, donc seuls les
 profils cochés y vont, et jamais les mots de passe.
 ORGANIGRAMME (menu « Équipe ») : administrateurs en haut, puis chaque site avec ses référents (classe 3) et son équipe (classes 0 à 2).
 Les personnes viennent des comptes de cet appareil + de l'annuaire partagé.
============================================================================ */
const DIR_KEY='sibelco_annuaire_v1';
const dirGet=()=>{ try{ return JSON.parse(localStorage.getItem(DIR_KEY))||{}; }catch(e){ return {}; } };
function dirSave(o){ try{ localStorage.setItem(DIR_KEY,JSON.stringify(o)); }catch(e){ toast(T('storage_full')); } try{ bkSchedule(); }catch(e){} }
const pubOf=u=>({name:u.name||u.id,cls:+u.cls||0,poste:u.poste||'',site:u.site||'',email:u.email||'',tel:u.tel||'',desc:u.desc||'',photo:u.photo||'',maj:Date.now()});
function dirSync(u){ const d=dirGet(); if(u.annuaire) d[u.id]=pubOf(u); else delete d[u.id]; dirSave(d); }
/* Sites de l'organigramme = la même liste que le choix du site (carte + flowsheets, machines.js) : un site ajouté a tout de suite
   son organigramme, un site supprimé disparaît. Sans machines.js : les flowsheets publiés, comme avant. */
const siteNames=()=>{ try{ if(typeof mxSites==='function') return [...new Set(mxSites().map(s=>s.name).filter(Boolean))]; }catch(e){}
  let fn={}; try{ fn=fnGet(); }catch(e){} return (typeof FLOW_SITES!=='undefined'?FLOW_SITES:[]).filter(s=>!s.custom).map(s=>fn[s.id]||s.name); };
const siteIdOf=n=>{ try{ const s=mxSites().find(x=>x.name===n); return s?s.id:''; }catch(e){ return ''; } };
const canSite=()=>typeof mxEditSite==='function'&&canEditTutos();
const teamsChat=e=>'https://teams.microsoft.com/l/chat/0/0?users='+encodeURIComponent(e);
const teamsCall=e=>'https://teams.microsoft.com/l/call/0/0?users='+encodeURIComponent(e);
const validMail=e=>/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(e||'');
function avatar(p,size){
  const ini=String(p.name||'?').split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase();
  return p.photo?`<img class="avatar" src="${imgUrl(p.photo)}" alt="" style="width:${size}px;height:${size}px">`:`<span class="avatar ini cls${+p.cls||0}" style="width:${size}px;height:${size}px;font-size:${Math.round(size*0.38)}px">${esc(ini)}</span>`;
}
function contactHTML(p){
  const b=[];
  if(validMail(p.email)){ b.push(`<a class="btn teams" href="${esc(teamsChat(p.email))}" target="_blank" rel="noopener">${L('Discussion Teams','Teams chat')}</a>`); b.push(`<a class="btn" href="${esc(teamsCall(p.email))}" target="_blank" rel="noopener">${L('Appel Teams','Teams call')}</a>`); b.push(`<a class="btn" href="mailto:${esc(p.email)}">${L('Email','Email')}</a>`); }
  if(/^[+\d][\d .-]{5,}$/.test(p.tel||'')) b.push(`<a class="btn" href="tel:${esc(p.tel.replace(/[ .-]/g,''))}">${L('Appeler','Call')}</a>`);
  return b.length?`<div class="row" style="gap:6px;margin-top:8px">${b.join('')}</div>`:'';
}
// ---------- Mon profil ----------
let PROF_PHOTO=null;
function renderProfile(){
  state.section='profil'; state.view='profil'; $('filters').classList.add('hidden'); buildNav(); PROF_PHOTO=null;
  const u=settings, sites=siteNames();
  $('app').innerHTML=`<div class="panel profhd">${avatar(u,96)}<div><h2 style="margin:0">${esc(u.name||u.id)}</h2><div class="meta">${esc(u.poste||L('Poste non renseigné','Job not set'))}${u.site?' · '+esc(u.site):''}</div>
      <div class="row" style="gap:6px;margin-top:6px"><span class="cls cls${u.cls}">${esc(clsL(u.cls))}</span>${u.annuaire?`<span class="tag valide">${L('Visible dans l’annuaire','Listed in the directory')}</span>`:''}</div>${contactHTML(u)}</div></div>
   <div class="panel"><h3 style="margin-top:0">${L('Modifier mon profil','Edit my profile')}</h3>
    <label>${L('Photo de profil','Profile picture')}</label><div class="row"><span id="profPv">${avatar(u,64)}</span><label class="btn small" style="cursor:var(--cur2,pointer)">${L('Choisir une photo…','Choose a photo…')}<input type="file" accept="image/*" class="hidden" onchange="profPhoto(this)"></label>${u.photo?`<button class="small danger" onclick="PROF_PHOTO='';$('profPv').innerHTML=avatar({name:settings.name,cls:settings.cls},64)">${L('Retirer','Remove')}</button>`:''}</div>
    <label>${L('Nom Prénom','Full name')}</label><input id="pfName" value="${esc(u.name||'')}">
    <label>${L('Poste / fonction','Job / role')}</label><input id="pfPoste" value="${esc(u.poste||'')}" placeholder="${esc(L('Ex : technicien de maintenance, coordinateur tri optique…','e.g. maintenance technician, optical sorting coordinator…'))}">
    <label>${L('Site','Site')}</label><select id="pfSite"><option value="">${L('Non renseigné','Not set')}</option>${sites.map(s=>`<option ${u.site===s?'selected':''}>${esc(s)}</option>`).join('')}${u.site&&!sites.includes(u.site)?`<option selected>${esc(u.site)}</option>`:''}</select>
    <label>${L('Email (sert aussi pour Teams)','Email (also used for Teams)')}</label><input id="pfMail" type="email" value="${esc(u.email||'')}" placeholder="prenom.nom@sibelco.com" autocomplete="email">
    <label>${L('Téléphone (facultatif)','Phone (optional)')}</label><input id="pfTel" type="tel" value="${esc(u.tel||'')}">
    <label>${L('Description','Description')}</label><textarea id="pfDesc" rows="3" placeholder="${esc(L('Ex : machines suivies, compétences, horaires…','e.g. machines followed, skills, shift…'))}">${esc(u.desc||'')}</textarea>
    <label class="bgopt" style="margin-top:10px"><input type="checkbox" id="pfDir" ${u.annuaire?'checked':''}> ${L('Apparaître dans l’annuaire et l’organigramme du site','Appear in the site directory and org chart')}</label>
    <p class="meta">${L('Votre profil (sans mot de passe) est alors partagé avec les autres appareils par le fichier donnees.json. Ce fichier est public sur GitHub : ne mettez que des informations professionnelles.','Your profile (no password) is then shared with other devices through donnees.json. That file is public on GitHub: only put work information.')}</p>
    <div class="row" style="margin-top:12px"><button class="primary" onclick="profSave()">${T('save')}</button><button onclick="renderOrg()">${L('Voir l’organigramme','See the org chart')}</button></div></div>`;
  window.scrollTo(0,0); try{ histPush({view:'profil'}); }catch(e){}
}
function profPhoto(inp){ const f=inp.files&&inp.files[0]; if(!f) return; readImg(f,320,0.8,u=>{ PROF_PHOTO=u; $('profPv').innerHTML=avatar({photo:u},64); }); }
function profSave(){
  const u=settings, mail=$('pfMail').value.trim();
  if(mail&&!validMail(mail)){ toast(L('Adresse email invalide','Invalid email address')); return; }
  Object.assign(u,{name:$('pfName').value.trim()||u.name,poste:$('pfPoste').value.trim(),site:$('pfSite').value,email:mail,tel:$('pfTel').value.trim(),desc:$('pfDesc').value.trim(),annuaire:$('pfDir').checked});
  if(PROF_PHOTO!==null) u.photo=PROF_PHOTO;
  saveSettings(); dirSync(u); buildNav(); toast(L('Profil enregistré','Profile saved')); renderProfile();
}
// ---------- Organigramme ----------
function people(){
  const d=dirGet(), map={};
  Object.keys(d).forEach(id=>{ map[id]=Object.assign({id,shared:true},d[id]); });
  users.forEach(u=>{ const p=Object.assign({},map[u.id]||{},{id:u.id,name:u.name||u.id,cls:+u.cls||0,poste:u.poste||'',site:u.site||'',photo:u.photo||'',desc:u.desc||'',local:true});
    p.email=u.annuaire||u.id===settings.id||canEditTutos()?(u.email||''):''; p.tel=u.annuaire||u.id===settings.id||canEditTutos()?(u.tel||''):''; map[u.id]=p; });
  return Object.values(map);
}
let ORGS='', ORGC=0;   // site affiché et nombre de colonnes de l'organigramme
// tous les sites sur une seule ligne si chacun a au moins 125 px (sinon arbre sur 4, 2 ou 1 colonnes)
const orgCols=n=>{ const w=Math.min(1700,document.body.clientWidth-(parseFloat(getComputedStyle(document.body).paddingLeft)||0))-70; return innerWidth>=1000?(n>1&&w/n>=125?n:4):innerWidth>=600?2:1; };
let ORGN=0;
function orgOpen(e,el){ if(e.target.closest('button')) return; const o=el.classList.contains('open'); document.querySelectorAll('.orgsite.open').forEach(x=>x.classList.remove('open')); if(!o) el.classList.add('open'); }   // tablette : toucher une case la fait grossir
window.addEventListener('resize',()=>{ if(state.view==='equipe'&&ORGC&&ORGC!==orgCols(ORGN)) renderOrg(ORGS); });
function renderOrg(site){
  ORGS=site||''; const me=(typeof settings!=='undefined'&&settings&&settings.id)||'';
  state.section='equipe'; state.view='equipe'; $('filters').classList.add('hidden'); buildNav();
  const all=people(), sites=[...new Set([...siteNames(),...all.map(p=>p.site).filter(Boolean)])];
  const card=p=>`<button class="orgp${p.id===me?' me':''}" onclick="orgShow('${esc(p.id)}')">${avatar(p,38)}<span><b>${esc(p.name)}${p.id===me?` <i>${L('Vous','You')}</i>`:''}</b><span class="meta">${esc(p.poste||clsL(p.cls))}</span></span></button>`;
  const mine=(all.find(p=>p.id===me)||{}).site||'';
  const by=(l,f)=>l.filter(f).sort((a,b)=>b.cls-a.cls||a.name.localeCompare(b.name));
  const admins=by(all,p=>p.cls>=4);
  const block=s=>{ const inS=all.filter(p=>(p.site||'')===s&&p.cls<4), ref=by(inS,p=>p.cls===3), eq=by(inS,p=>p.cls<3);
    if(!ref.length&&!eq.length&&s==='') return '';
    const sid=s&&canSite()?siteIdOf(s):'';
    const n=ref.length+eq.length, lvl=(t,l,c)=>l.length?`<div class="orglvl ${c}"><span class="orgk">${t}</span>${l.map(card).join('')}</div>`:'';   // un niveau vide ne prend pas de place
    return `<div class="orgcard${n?'':' vide'}"><div class="orghd"><div><h3>${esc(s||L('Site non renseigné','Site not set'))}</h3><span class="orgn">${s&&s===mine?L('Votre site','Your site')+' · ':''}${n?n+' '+(n>1?L('personnes','people'):L('personne','person')):L('0 personne','0 people')}</span></div>${sid?`<button class="small noprint orgsed" onclick="mxEditSite('${esc(sid)}')" title="${esc(L('Modifier ou supprimer ce site','Edit or delete this site'))}" aria-label="${esc(L('Modifier le site','Edit site')+' '+s)}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg></button>`:''}</div>
      ${n?`<div class="orgbd">${lvl(L('Référents','Referents'),ref,'ref')}${lvl(L('Équipe','Team'),eq,ref.length?'eq':'')}</div>`:`<div class="orgbd"><p class="meta orgnone">${L('Personne pour l’instant','Nobody yet')}</p></div>`}</div>`; };

  const shown=site?[site]:[...sites,''];
  $('app').innerHTML=`<div class="row noprint" style="margin:8px 0;gap:8px;flex-wrap:wrap;align-items:center"><h2 style="margin:0">${L('Équipe et organigramme','Team and org chart')}</h2>
      <select style="width:auto" onchange="renderOrg(this.value)"><option value="">${L('Tous les sites','All sites')}</option>${sites.map(s=>`<option ${s===site?'selected':''}>${esc(s)}</option>`).join('')}</select>
      <button onclick="renderProfile()">${L('Mon profil','My profile')}</button>${canSite()?`<button class="primary" onclick="mxEditSite()" title="${esc(L('Le site est aussi ajouté à la carte des sites','The site is also added to the site map'))}">＋ ${L('Ajouter un site','Add a site')}</button>`:''}</div>
    <div class="panel org"><div class="orgtop"><span class="orgk">${L('Administrateurs','Administrators')}</span><div class="orgrow">${admins.map(card).join('')||`<span class="meta">—</span>`}</div></div>
      <div class="orgline"></div>${(()=>{ const l=shown.map(block).filter(Boolean), n=ORGN=l.length, c=Math.min(n,ORGC=orgCols(n)), long=innerWidth>=1000&&n>1&&c===n;   // traits : t = premier de sa colonne, d = un autre site en dessous, r = trait vers la colonne suivante
        return `<div class="orgsites${n===1?' solo':c===1?' une':long?' long':''}" style="--n:${c}">${l.map((h,i)=>`<div class="orgsite${i<c?' t':''}${i+c<n?' d':''}${i<c-1||(c===1&&!i)?' r':''}"${long?' onclick="orgOpen(event,this)"':''}>${h}</div>`).join('')}</div>`; })()}</div>
    <p class="meta">${L('Personnes : comptes de cet appareil + profils partagés dans l’annuaire (Mon profil > « Apparaître dans l’annuaire »). Le site de chacun se règle dans son profil.','People: accounts on this device + profiles shared in the directory (My profile > “Appear in the directory”). Each person sets their site in their profile.')}${isAdmin()?' '+L('L’administrateur peut aussi le régler en touchant une personne.','The administrator can also set it by tapping a person.'):''}</p>`;
  window.scrollTo(0,0); try{ histPush({view:'equipe'}); }catch(e){}
}
function orgShow(id){
  const p=people().find(x=>x.id===id); if(!p) return; lbClose();
  const sites=siteNames(), canEd=isAdmin()&&p.local&&id!==settings.id;
  const d=document.createElement('div'); d.id='lbModal'; d.className='flmodal';
  d.innerHTML=`<div class="panel"><div class="profhd">${avatar(p,80)}<div><h3 style="margin:0">${esc(p.name)}</h3><div class="meta">${esc(p.poste||'')}${p.site?' · '+esc(p.site):''}</div><span class="cls cls${p.cls}">${esc(clsL(p.cls))}</span></div></div>
    ${p.desc?`<p>${esc(p.desc).replace(/\n/g,'<br>')}</p>`:''}${p.email?`<p class="meta">${esc(p.email)}</p>`:''}${contactHTML(p)}
    ${canEd?`<h4>${L('Réglages (administrateur)','Settings (administrator)')}</h4><label>${L('Site','Site')}</label><select id="ogSite"><option value="">${L('Non renseigné','Not set')}</option>${sites.map(s=>`<option ${p.site===s?'selected':''}>${esc(s)}</option>`).join('')}</select>
      <label>${L('Poste','Job')}</label><input id="ogPoste" value="${esc(p.poste||'')}"><div class="row" style="margin-top:8px"><button class="primary" onclick="orgSave('${esc(id)}')">${T('save')}</button></div>`:''}
    ${isAdmin()?`<h4>${L('Photo de profil (administrateur)','Profile picture (administrator)')}</h4><div class="row" style="gap:6px"><label class="btn small" style="cursor:var(--cur2,pointer)">${p.photo?L('Changer la photo','Change picture'):L('Mettre une photo','Add a picture')}<input type="file" accept="image/*" class="hidden" onchange="admPhoto('${esc(id)}',this)"></label>${p.photo?`<button class="small danger" onclick="admPhoto('${esc(id)}',null)">${L('Retirer la photo','Remove picture')}</button>`:''}</div>`:''}
    <div class="row" style="margin-top:12px"><button onclick="lbClose()">${L('Fermer','Close')}</button></div></div>`;
  document.body.appendChild(d);
}
/* L'ADMINISTRATEUR peut mettre, changer ou retirer la photo de profil de n'importe qui (photo inappropriée, photo d'identité…).
   Compte de cet appareil : photo enregistrée dans le compte (et dans l'annuaire s'il y apparaît). Profil venu de l'annuaire partagé :
   photo modifiée dans l'annuaire (partagée au prochain « Exporter pour le site »). */
function admPhoto(id,inp){
  if(!isAdmin()) return;
  const apply=ph=>{
    const u=users.find(x=>x.id===id);
    if(u){ u.photo=ph; saveUsers(); if(u.annuaire) dirSync(u); if(id===settings.id) settings.photo=ph; }
    else { const d=dirGet(); if(d[id]){ d[id].photo=ph; d[id].maj=Date.now(); dirSave(d); } }
    avUpdate(); lbClose(); if(state.view==='equipe') renderOrg(); orgShow(id); toast(ph?L('Photo mise à jour','Picture updated'):L('Photo retirée','Picture removed'));
  };
  if(!inp) return apply('');
  const f=inp.files&&inp.files[0]; if(f) readImg(f,320,0.8,apply);
}
function orgSave(id){ const u=users.find(x=>x.id===id); if(!u||!isAdmin()) return; u.site=$('ogSite').value; u.poste=$('ogPoste').value.trim(); saveUsers(); if(u.annuaire) dirSync(u); lbClose(); renderOrg(); toast(L('Enregistré','Saved')); }
applyBg();
/* PHOTO DE PROFIL EN HAUT À DROITE (à droite de FR/EN) : clic = petit menu
   Mon profil / Équipe et organigramme / Paramètres / Déconnexion. Mise à jour à chaque affichage (buildNav). */
function avUpdate(){
  const b=$('bAvatar'); if(!b) return;
  if(document.body.classList.contains('nolog')||!settings||!settings.name){ b.innerHTML=''; b.classList.add('hidden'); return; }
  b.classList.remove('hidden'); b.innerHTML=avatar(settings,34);
  b.title=settings.name; b.setAttribute('aria-label',L('Mon compte : ','My account: ')+settings.name);
}
function avClose(){ const m=$('avMenu'); if(m) m.remove(); const b=$('bAvatar'); if(b) b.setAttribute('aria-expanded','false');
  document.removeEventListener('click',avOut,true); document.removeEventListener('keydown',avKey,true); }
function avOut(e){ const m=$('avMenu'); if(m&&!m.contains(e.target)&&!$('bAvatar').contains(e.target)){ e.preventDefault(); e.stopPropagation(); avClose(); } }   // toucher à côté ferme le menu, sans activer ce qui est dessous
function avKey(e){ if(e.key==='Escape') avClose(); }
function avGo(k){ avClose(); if(k==='logout') logout(); else go(k); }
function avMenu(e){
  if(e) e.stopPropagation();
  if($('avMenu')) return avClose();
  const b=$('bAvatar'), m=document.createElement('div'); m.id='avMenu'; m.className='avmenu'; m.setAttribute('role','menu');
  m.innerHTML=`<div class="avhd">${avatar(settings,46)}<div><b>${esc(settings.name)}</b>${settings.poste?`<div class="meta">${esc(settings.poste)}</div>`:''}<span class="cls cls${+settings.cls||0}">${esc(clsL(+settings.cls||0))}</span></div></div>
    <button role="menuitem" onclick="avGo('profil')">${L('Mon profil','My profile')}</button>
    <button role="menuitem" onclick="avGo('equipe')">${L('Équipe / organigramme','Team / org chart')}</button>
    <button role="menuitem" onclick="avGo('settings')">${L('Paramètres','Settings')}</button>
    <button role="menuitem" class="out" onclick="avGo('logout')">${L('Déconnexion','Log out')}</button>`;
  document.body.appendChild(m);
  const r=b.getBoundingClientRect(); m.style.top=(r.bottom+8)+'px'; m.style.right=Math.max(8,window.innerWidth-r.right)+'px';
  b.setAttribute('aria-expanded','true');
  setTimeout(()=>{ document.addEventListener('click',avOut,true); document.addEventListener('keydown',avKey,true); },0);
  const f=m.querySelector('button'); if(f) f.focus();
}
(function(){ const bn=buildNav; buildNav=function(){ const r=bn.apply(this,arguments); avUpdate(); return r; }; })();
(function(){ const lo=logout; logout=function(){ avClose(); lo.apply(this,arguments); avUpdate(); }; })();
{ let w=innerWidth; window.addEventListener('resize',()=>{ if(innerWidth!==w){ w=innerWidth; avClose(); } }); }   // la barre d'adresse du téléphone change la hauteur : le menu doit rester ouvert
avUpdate();
/* Paramètres > Application : installer ou DÉSINSTALLER l'appli (le bandeau n'affiche plus que « Installer », et seulement si elle n'est pas installée) */
(function(){ const rs=renderSettings; renderSettings=function(){ rs();
  const h=`<div class="panel" id="apppanel"><h3 style="margin-top:0">${L('Application','Application')}</h3>
    <p class="meta">${isStandalone()?L('L’appli est installée sur cet appareil.','The app is installed on this device.'):L('L’appli est ouverte dans le navigateur.','The app is open in the browser.')} · ${L('Version','Version')} <b>${APP_VER}</b></p>
    <div class="row">${isStandalone()?`<button class="danger" onclick="instDialog('uninstall')">${L('Désinstaller l’appli','Uninstall the app')}</button>`:`<button class="primary" onclick="$('bInstall').click()">${L('Installer l’appli','Install the app')}</button>`}<button onclick="setTimeout(veilleLancer,150)">${L('Voir l’écran de veille','Preview the screensaver')}</button></div></div>`;
  const s=$('safepanel'); if(s) s.insertAdjacentHTML('beforebegin',h); else $('app').insertAdjacentHTML('beforeend',h); }; })();
/* ===================== HISTORIQUE DES INTERVENTIONS =====================
 Chaque tuto terminé est noté (clé LOGKEY, sur l'appareil, 500 dernières lignes) : quel tuto, qui, quand, combien de temps.
 Visible par les classes 3 et 4 : en haut de chaque tuto (5 dernières) et dans Paramètres > Historique des interventions,
 avec export CSV (s'ouvre dans Excel) pour le suivi de maintenance. Inclus dans la sauvegarde complète, PAS dans donnees.json. */
const LOGKEY='sibelco_interv_v1';
const logAll=()=>{ try{ const a=JSON.parse(localStorage.getItem(LOGKEY)); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
function logInterv(t,id){
  if(!t) return;
  const t0=(state.t0||{})[id], a=logAll();
  a.unshift({id,title:t.title,machine:t.machine||'',by:settings.name||settings.id||'?',at:Date.now(),min:t0?Math.max(1,Math.round((Date.now()-t0)/60000)):0,rev:t.rev||1});
  try{ localStorage.setItem(LOGKEY,JSON.stringify(a.slice(0,500))); }catch(e){}
  try{ bkSchedule(); }catch(e){}
}
const logLine=r=>`${esc(fmtDate(r.at))} · ${esc(r.by)}${r.min?` · ${r.min} min`:''}`;
function logTutoHTML(id){
  const a=logAll().filter(r=>r.id===id).slice(0,5);
  return a.length?`<details class="tulog"><summary>${L('Dernières réalisations','Last completions')} (${a.length})</summary>${a.map(r=>`<div class="meta">${logLine(r)}</div>`).join('')}</details>`:'';
}
function logPanelHTML(){
  const a=logAll();
  return `<div class="panel" id="logpanel"><h3 style="margin-top:0">${L('Historique des interventions','Job history')}</h3>
    ${a.length?`<div class="logtab"><table><thead><tr><th>${L('Date','Date')}</th><th>${L('Tuto','Tutorial')}</th><th>${L('Machine','Machine')}</th><th>${L('Par','By')}</th><th>${L('Durée','Duration')}</th></tr></thead><tbody>
      ${a.slice(0,30).map(r=>`<tr><td>${esc(new Date(r.at).toLocaleString(lang,{dateStyle:'short',timeStyle:'short'}))}</td><td>${esc(r.title)}</td><td>${esc(machineL(r.machine))}</td><td>${esc(r.by)}</td><td>${r.min?r.min+' min':'—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="row" style="margin-top:10px"><button onclick="logCsv()">${L('Exporter en CSV (Excel)','Export as CSV (Excel)')}</button><span class="meta">${a.length} ${L('intervention(s) enregistrée(s) sur cet appareil','job(s) recorded on this device')}</span></div>`
      :`<p class="meta">${L('Aucune intervention terminée sur cet appareil pour l’instant.','No completed job on this device yet.')}</p>`}</div>`;
}
function logCsv(){
  const q=v=>'"'+String(v==null?'':v).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
  const rows=[['Date','Tuto','Machine','Par','Durée (min)','Version']].concat(logAll().map(r=>[new Date(r.at).toLocaleString('fr-FR'),r.title,r.machine,r.by,r.min||'',r.rev]));
  const blob=new Blob(['﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const u=URL.createObjectURL(blob), el=document.createElement('a'); el.href=u; el.download='historique-interventions-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(el); el.click(); el.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000);
}
(function(){ const rs=renderSettings; renderSettings=function(){ rs(); if(canEditTutos()){ const s=$('bgpanel')||$('safepanel'); const h=logPanelHTML(); if(s) s.insertAdjacentHTML('beforebegin',h); else $('app').insertAdjacentHTML('beforeend',h); } }; })();
/* Éditeur : avertissement si on ferme / recharge la page avec un tuto en cours de modification (modifications pas enregistrées) */
window.addEventListener('beforeunload',e=>{ if(state&&state.view==='edit'){ e.preventDefault(); e.returnValue=''; } });
/* ===================== PARAMÈTRES > VALIDATION DES TUTOS (classes 3 et 4) =====================
 Liste des tutos à valider (un clic ouvre le tuto, où se trouve le bouton « Valider ce tuto ») et, pour l'administrateur,
 le réglage « Les classes 0 à 2 ne voient que les tutos validés ». Ce réglage est partagé par donnees.json (SITE_KEY). */
function valPanelHTML(){
  const todo=tutos.filter(t=>t.status!=='valide'&&(t.steps||[]).length), cfg=siteCfg();
  return `<div class="panel" id="valpanel"><h3 style="margin-top:0">${L('Validation des tutos','Tutorial validation')}</h3>
    <p class="meta">${tutos.filter(t=>t.status==='valide').length} ${L('validé(s)','validated')} · ${todo.length} ${L('à valider','to validate')} · ${tutos.filter(t=>!(t.steps||[]).length).length} ${L('vide(s)','empty')}</p>
    ${todo.length?`<div class="vallist">${todo.map(t=>`<button class="valit" onclick="openTuto('${t.id}')"><b>${esc(view(t).title)}</b><span class="meta">${esc(machineL(t.machine))} · ${T('steps_n',(t.steps||[]).length)} · ${esc(statusL(t.status))}${t.author?' · '+esc(t.author):''}</span></button>`).join('')}</div>`:`<p>${L('Tous les tutos sont validés.','All tutorials are validated.')}</p>`}
    ${isAdmin()?`<label class="bgopt" style="margin-top:12px"><input type="checkbox" ${cfg.onlyValid?'checked':''} onchange="siteSet({onlyValid:this.checked});toast(this.checked?L('Les techniciens ne voient plus que les tutos validés','Technicians now only see validated tutorials'):L('Les techniciens voient aussi les tutos non validés (avec un avertissement)','Technicians also see non-validated tutorials (with a warning)'))"> ${L('Les classes 0 à 2 ne voient que les tutos validés','Classes 0 to 2 only see validated tutorials')}</label>
    <p class="meta">${L('À activer une fois les tutos importants validés (dont la formation obligatoire). Visible par tous après « Publier ».','Turn on once the important tutorials are validated (including mandatory training). Applies to everyone after “Publish”.')}</p>`:''}</div>`;
}
(function(){ const rs=renderSettings; renderSettings=function(){ rs(); if(canEditTutos()){ const s=$('logpanel')||$('bgpanel')||$('safepanel'); const h=valPanelHTML(); if(s) s.insertAdjacentHTML('beforebegin',h); else $('app').insertAdjacentHTML('beforeend',h); } }; })();

/* ===================== PAGE D'UNE MACHINE =====================
 renderMachine('Trieur ligne 2') : tous les tutos et toutes les fiches de cette machine sur une seule page, plus les tutos
 valables pour tous les trieurs. On y arrive en touchant le nom de la machine dans un tuto, ou en scannant le QR code collé
 sur la machine (adresse ...index.html#machine=Trieur%20ligne%202). */
const GENERIC_M=['Tous trieurs','All sorters','Non précisée','Not specified',''];
function allMachines(){
  const s=new Set(machines());
  fiches.forEach(f=>{ if(f.machine) s.add(machineL(f.machine)); });
  return [...s].filter(m=>!GENERIC_M.includes(m)).sort((a,b)=>a.localeCompare(b));
}
function renderMachine(m){
  state.view='machine'; state.section='tutos'; state.mach=m; buildNav(); $('filters').classList.add('hidden');
  const fm=fold(m), mine=t=>fold(machineL(view(t).machine))===fm;
  const tl=tutos.filter(t=>mine(t)&&tutoVisible(t)).map(view).sort((a,b)=>prio(b)-prio(a));
  const gen=tutos.filter(t=>['Tous trieurs','All sorters'].includes(machineL(view(t).machine))&&tutoVisible(t)).map(view).sort((a,b)=>prio(b)-prio(a));
  const fl=fiches.filter(f=>f.machine&&fold(machineL(f.machine))===fm);
  const fcard=f=>`<div class="card tcard" onclick="openFiche('${f.id}')"><div class="cover c-${esc(f.type)}${f.cover?'':' fill'}">${f.cover||illFiche(f)?`<img src="${f.cover?imgUrl(f.cover):illFiche(f)}" alt="" loading="lazy">`:icoSVG(f.type)}</div><h3>${esc(f.title)}</h3><div class="meta"><span>${esc(({constructeur:T('nav_cons'),consommables:T('nav_cons2'),presentation:T('nav_pres')})[f.type]||f.type)}</span></div></div>`;
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between"><button onclick="renderList()">${esc(T('back'))}</button>${canEditTutos()?`<button onclick="renderQR(${esc(JSON.stringify([m]))})">${L('QR code de cette machine','QR code for this machine')}</button>`:''}</div>
    <div class="panel"><span class="meta">${L('Machine','Machine')}</span><h2 style="margin:2px 0 0">${esc(m)}</h2>
      <p class="meta">${tl.length} ${L('tuto(s)','tutorial(s)')} · ${fl.length} ${L('fiche(s)','sheet(s)')}</p></div>
    <h3>${L('Tutos de cette machine','Tutorials for this machine')}</h3>
    ${tl.length?`<div class="grid">${tl.map(cardHTML).join('')}</div>`:`<p class="meta">${L('Aucun tuto pour cette machine pour l’instant.','No tutorial for this machine yet.')}</p>`}
    ${fl.length?`<h3>${L('Fiches','Sheets')}</h3><div class="grid">${fl.map(fcard).join('')}</div>`:''}
    ${gen.length?`<h3>${L('Valables pour tous les trieurs','For all sorters')}</h3><div class="grid">${gen.map(cardHTML).join('')}</div>`:''}`;
  window.scrollTo(0,0);
  try{ histPush({view:'machine',mach:m}); }catch(e){}
}

/* ===================== QR CODES DES MACHINES (à imprimer et coller sur les trieurs) =====================
 Chaque QR code contient l'adresse de l'appli + #machine=NOM. Scanné avec l'appareil photo d'une tablette ou d'un téléphone,
 il ouvre l'appli directement sur la page de la machine (après connexion si besoin).
 L'adresse de l'appli est prise automatiquement quand l'appli est ouverte en ligne (https://...) ; sinon (fichier ouvert sur le
 PC), saisissez l'adresse publique de l'appli dans le champ prévu (elle est partagée par donnees.json).
 Le dessin des QR codes utilise la petite bibliothèque qrcode-generator (lib/qrcode.min.js). */
let _qr=null;
function loadQr(){ if(window.qrcode) return Promise.resolve(window.qrcode); if(_qr) return _qr; _qr=loadScriptFrom([LIB_LOCAL+'qrcode.min.js'],()=>!!window.qrcode).then(()=>window.qrcode).catch(()=>{ _qr=null; throw new Error('qr'); }); return _qr; }
function appBase(){
  const b=(siteCfg().baseUrl||'').trim(); if(/^https?:\/\//i.test(b)) return b.replace(/#.*$/,'');
  return /^https?:$/.test(location.protocol)?location.origin+location.pathname:'';
}
const machineUrl=m=>appBase()+'#machine='+encodeURIComponent(m);
/* GÉNÉRATEUR DE QR CODES (classes 3 et 4) : Paramètres > « QR codes des machines », bouton de la page « Par machine » ou d'une machine.
   1) QR des machines : les machines de la rubrique « Par machine » (tous les sites), cochées une par une ou par site.
      Le QR contient l'adresse de l'appli + #machine=marque:numéro (ex. #machine=redwave:116). En le scannant : écran de connexion
      (identifiant + mot de passe) puis la page de la machine s'ouvre directement, sur le bon site.
   2) QR libre : n'importe quel texte ou adresse (lien vers une vidéo, un document…). */
let QR_FREE='';
function renderQR(pre){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  state.view='qr'; state.section='settings'; buildNav(); $('filters').classList.add('hidden');
  const ms=typeof mxAll==='function'?mxAll():[], base=appBase();
  const sel=new Set(Array.isArray(pre)?pre:ms.map(m=>m.k));
  const bySite={}; ms.forEach(m=>{ (bySite[m.siteName]=bySite[m.siteName]||[]).push(m); });
  $('app').innerHTML=`<div class="row noprint" style="margin:12px 0;justify-content:space-between;gap:8px;flex-wrap:wrap"><button onclick="history.length>1?history.back():renderSettings()">${esc(T('back'))}</button><button class="primary" onclick="window.print()">${L('Imprimer les QR codes','Print QR codes')}</button></div>
    <div class="panel noprint"><h2 style="margin-top:0">${L('Générateur de QR codes','QR code generator')}</h2>
      <p class="meta">${L('Imprimez puis collez chaque QR code sur sa machine (pochette plastifiée conseillée). En le scannant, on saisit son identifiant et on arrive directement sur les infos de la machine.','Print and stick each QR code on its machine (laminated sleeve advised). Scanning it asks for your login, then opens the machine info directly.')}</p>
      <label>${L('Adresse publique de l’appli','Public address of the app')}</label>
      <div class="row"><input id="qrBase" value="${esc(siteCfg().baseUrl||'')}" placeholder="${esc(base||'https://…/index.html')}" style="flex:1;min-width:220px"><button onclick="siteSet({baseUrl:$('qrBase').value.trim()});renderQR([...document.querySelectorAll('.qrck:checked')].map(c=>c.value))">${L('Enregistrer','Save')}</button></div>
      ${base?`<p class="meta">${L('Adresse utilisée','Address used')} : ${esc(base)}</p>`:`<div class="box danger">${L('L’appli est ouverte depuis un fichier du PC : saisissez son adresse en ligne (celle que les tablettes utilisent) pour que les QR codes fonctionnent.','The app is opened from a file on this PC: enter its online address (the one tablets use) so QR codes work.')}</div>`}
      <h3 style="margin:14px 0 4px">${L('QR codes des machines','Machine QR codes')}</h3>
      <div class="row" style="gap:6px;margin-bottom:6px"><button class="small" onclick="qrAll(true)">${L('Tout cocher','Select all')}</button><button class="small" onclick="qrAll(false)">${L('Tout décocher','Clear all')}</button></div>
      ${Object.keys(bySite).map(s=>`<div class="qrsite"><label class="qrsh"><input type="checkbox" onchange="qrSite(this)"> <b>${esc(s)}</b> <span class="meta">(${bySite[s].length})</span></label>
        <div class="ckgrid">${bySite[s].map(m=>`<label><input type="checkbox" class="qrck" value="${esc(m.k)}" ${sel.has(m.k)?'checked':''} onchange="qrDraw()"> <span style="color:${esc(m.col)};font-weight:700">${esc(m.label)}</span> <span class="meta">${esc(m.model)}</span></label>`).join('')}</div></div>`).join('')||`<span class="meta">${L('Aucune machine : ajoutez-les dans « Par machine ».','No machine: add them in “By machine”.')}</span>`}
      <h3 style="margin:14px 0 4px">${L('QR code libre','Free QR code')}</h3>
      <p class="meta" style="margin:0 0 4px">${L('Texte ou adresse au choix (vidéo, document, page…).','Any text or address (video, document, page…).')}</p>
      <div class="row"><input id="qrFree" value="${esc(QR_FREE)}" placeholder="https://…" style="flex:1;min-width:220px" oninput="QR_FREE=this.value;clearTimeout(window._qrT);window._qrT=setTimeout(qrDraw,300)"></div>
    </div>
    <div id="qrgrid" class="qrgrid"></div>`;
  qrSiteSync(); qrDraw();
}
function qrAll(v){ document.querySelectorAll('.qrck').forEach(c=>c.checked=v); qrSiteSync(); qrDraw(); }
function qrSite(cb){ cb.closest('.qrsite').querySelectorAll('.qrck').forEach(c=>c.checked=cb.checked); qrDraw(); }
function qrSiteSync(){ document.querySelectorAll('.qrsite').forEach(s=>{ const l=[...s.querySelectorAll('.qrck')], h=s.querySelector('.qrsh input'); h.checked=l.length&&l.every(c=>c.checked); h.indeterminate=!h.checked&&l.some(c=>c.checked); }); }
async function qrDraw(){
  const box=$('qrgrid'); if(!box) return; qrSiteSync();
  const keys=[...document.querySelectorAll('.qrck:checked')].map(c=>c.value), base=appBase(), free=(QR_FREE||'').trim();
  const ms=(typeof mxAll==='function'?mxAll():[]).filter(m=>keys.includes(m.k));
  if((!base||!ms.length)&&!free){ box.innerHTML=''; return; }
  let qrcode; try{ qrcode=await loadQr(); }catch(e){ box.innerHTML=`<div class="box danger">${L('Impossible de charger le générateur de QR codes (pas d’Internet et pas de copie dans lib/).','Could not load the QR code generator (no Internet and no copy in lib/).')}</div>`; return; }
  const svg=txt=>{ const q=qrcode(0,'M'); q.addData(txt); q.make(); return q.createSvgTag({cellSize:6,margin:2,scalable:true}); };
  const head=`<div class="qrhd"><img src="icon-192.png" alt=""><span>${esc(T('app_title'))}</span></div>`;
  let h=base?ms.map(m=>`<div class="qrcard" style="border-color:${esc(m.col||'#0a2f5a')}">${head}${svg(machineUrl(m.k))}<b>${esc(m.label)}</b><span class="meta">${esc(m.brand)}${m.model?' · '+esc(m.model):''} · ${esc(m.siteName)}</span><span class="meta">${L('Scannez, connectez-vous : la fiche de la machine s’ouvre','Scan, log in: the machine page opens')}</span></div>`).join(''):'';
  if(free){ try{ h+=`<div class="qrcard">${head}${svg(free)}<span class="meta" style="word-break:break-all">${esc(free.length>90?free.slice(0,90)+'…':free)}</span></div>`; }catch(e){ h+=`<div class="box danger">${L('Texte trop long pour un QR code.','Text too long for a QR code.')}</div>`; } }
  box.innerHTML=h;
}

/* ===================== LIENS DIRECTS (QR codes) =====================
 index.html#machine=marque:numéro -> page de la machine (ancien format #machine=NOM accepté) ;  index.html#tuto=ID -> le tuto.
 Le lien est mémorisé (sessionStorage) s'il faut d'abord se connecter (écran de connexion), puis ouvert juste après la connexion. */
const LINK_KEY='sibelco_link';
function readLink(){
  const h=decodeURIComponent((location.hash||'').slice(1)); if(!h) return;
  const m=/^(machine|tuto)=(.+)$/.exec(h); if(!m) return;
  try{ sessionStorage.setItem(LINK_KEY,JSON.stringify({k:m[1],v:m[2]})); if(m[1]==='machine') sessionStorage.setItem('sib_site_ok','1'); }catch(e){}
  try{ history.replaceState(history.state,'',location.pathname+location.search); }catch(e){}
  setTimeout(linkNote,300);
}
// sur l'écran de connexion : rappel de la machine qui s'ouvrira après la connexion
function linkNote(){
  let l=null; try{ l=JSON.parse(sessionStorage.getItem(LINK_KEY)); }catch(e){}
  if(!l||!document.body.classList.contains('nolog')) return;
  const f=document.querySelector('#app input'); if(!f||document.getElementById('lnkNote')) return;
  const nm=l.k==='machine'?((typeof mxAll==='function'&&(mxAll().find(m=>m.k===l.v)||{}).label)||l.v):L('le tuto','the tutorial');
  const pv=f.previousElementSibling, at=pv&&pv.tagName==='LABEL'?pv:f; at.insertAdjacentHTML('beforebegin',`<div id="lnkNote" class="box" style="margin:8px 0 10px;text-align:center;font-size:.9rem">${L('QR code scanné : connectez-vous pour ouvrir','QR code scanned: log in to open')} <b>${esc(nm)}</b></div>`);
}
function useLink(){
  let l=null; try{ l=JSON.parse(sessionStorage.getItem(LINK_KEY)); }catch(e){}
  if(!l||document.body.classList.contains('nolog')) return;
  try{ sessionStorage.removeItem(LINK_KEY); }catch(e){}
  if(l.k==='machine'){ if(!(typeof mxGo==='function'&&mxGo(l.v))) renderMachine(l.v); }
  else if(l.k==='tuto'&&tutos.some(t=>t.id===l.v)) openTuto(l.v);
}
readLink();
{ const en=window.enter; window.enter=function(){ const r=en.apply(this,arguments); setTimeout(useLink,0); return r; }; }
window.addEventListener('hashchange',()=>{ readLink(); useLink(); });
safeBoot();
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
}

/* ============================================================================
 ÉCRAN DE VEILLE : après 5 minutes sans toucher l'appli (souris, clavier, doigt),
 le logo Sibelco rebondit sur les bords de l'écran (couleur du cadre qui change à chaque rebond).
 N'importe quel geste le fait disparaître (ce geste ne déclenche rien d'autre dans l'appli).
 Pas de veille pendant la lecture d'une vidéo.
 MODIFIABLE : VEILLE_MIN (minutes), VEILLE_VIT (vitesse en pixels par seconde).
============================================================================ */
const VEILLE_MIN = 5, VEILLE_VIT = 140;
let veilleT = 0, veilleRaf = 0, veilleRecent = false;
function veilleOn(){ return !!document.getElementById('veille'); }
function veilleArmer(){ clearTimeout(veilleT); veilleT = setTimeout(veilleLancer, VEILLE_MIN * 60000); }
function veilleLancer(){
  if (veilleOn() || document.hidden) return veilleArmer();
  if ([...document.querySelectorAll('video')].some(v => !v.paused && !v.ended)) return veilleArmer();
  const d = document.createElement('div'); d.id = 'veille'; d.className = 'veille'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<div class="veille-logo"><img src="icon-512.png" alt=""></div><div class="veille-txt">${L('Touchez l’écran pour reprendre', 'Touch the screen to resume')}</div>`;
  document.body.appendChild(d);
  const b = d.querySelector('.veille-logo'), cols = ['#0b5ea8', '#d7261e', '#0fb5a0', '#f2b705', '#9b5cff', '#ff6a3d'];
  let x = Math.random() * Math.max(1, innerWidth - 180), y = Math.random() * Math.max(1, innerHeight - 180), vx = VEILLE_VIT, vy = VEILLE_VIT * 0.8, ci = 0, last = performance.now();
  const pas = n => {
    if (!veilleOn()) return;
    const dt = Math.min(0.1, (n - last) / 1000); last = n;
    const w = b.offsetWidth, h = b.offsetHeight, W = innerWidth, H = innerHeight;
    x += vx * dt; y += vy * dt; let rebond = false;
    if (x <= 0) { x = 0; vx = Math.abs(vx); rebond = true; } else if (x + w >= W) { x = W - w; vx = -Math.abs(vx); rebond = true; }
    if (y <= 0) { y = 0; vy = Math.abs(vy); rebond = true; } else if (y + h >= H) { y = H - h; vy = -Math.abs(vy); rebond = true; }
    if (rebond) { ci = (ci + 1) % cols.length; b.style.setProperty('--vc', cols[ci]); }
    b.style.transform = `translate(${x}px,${y}px)`;
    veilleRaf = requestAnimationFrame(pas);
  };
  b.style.setProperty('--vc', cols[0]); veilleRaf = requestAnimationFrame(pas);
}
function veilleReveil(e){
  if (veilleOn()) {
    veilleRecent = true; setTimeout(() => veilleRecent = false, 400);
    cancelAnimationFrame(veilleRaf); document.getElementById('veille').remove();
    if (e && e.type !== 'mousemove' && e.cancelable) { e.preventDefault(); e.stopPropagation(); }   // le geste de réveil ne clique sur rien
  }
  veilleArmer();
}
['pointerdown', 'mousemove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, veilleReveil, { capture: true, passive: false }));
['click', 'pointerup'].forEach(ev => window.addEventListener(ev, e => { if (veilleRecent && e.cancelable) { e.preventDefault(); e.stopPropagation(); } }, true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) veilleArmer(); });
veilleArmer();
// APERÇU RAPIDE : ouvrir l'appli avec « ?veille » à la fin de l'adresse (ex. http://localhost:8765/?veille)
// -> l'écran de veille se lance au bout de 3 secondes, sans attendre 5 minutes (même sans être connecté).
//if (/[?&]veille\b/.test(location.search)) setTimeout(veilleLancer, 3000);

/* ============================================================================
 CADRAGE DES PHOTOS DE PROFIL : après le choix d'une photo (ou avec « Ajuster »), une fenêtre permet de
 la déplacer au doigt / à la souris et de zoomer (curseur, molette, pincement) dans le rond de l'avatar.
 La photo d'origine (réduite à 900 px) est gardée dans le compte (photoSrc, jamais partagée dans donnees.json)
 pour pouvoir réajuster plus tard sans perte.
============================================================================ */
function cropPhoto(src, cb){
  const im = new Image();
  im.onload = () => {
    const V = 280, O = 400; let z = 1, ox = 0, oy = 0;
    const base = V / Math.min(im.width, im.height);
    const d = document.createElement('div'); d.id = 'cropModal'; d.className = 'flmodal';
    d.innerHTML = `<div class="panel cropbox"><h3 style="margin-top:0">${L('Ajuster la photo','Adjust the picture')}</h3>
      <div class="cropview"><canvas width="${V * 2}" height="${V * 2}"></canvas><div class="cropring"></div></div>
      <label>${L('Zoom','Zoom')}</label><input type="range" class="cropz" min="1" max="4" step="0.01" value="1">
      <p class="meta">${L('Faites glisser la photo pour la centrer dans le rond ; molette, pincement ou curseur pour zoomer.','Drag the picture to centre it in the circle; wheel, pinch or slider to zoom.')}</p>
      <div class="row" style="gap:6px"><button class="primary cropok">${L('Valider','OK')}</button><button class="cropreset">${L('Recentrer','Re-centre')}</button><button class="cropno">${L('Annuler','Cancel')}</button></div></div>`;
    document.body.appendChild(d);
    const cv = d.querySelector('canvas'), ctx = cv.getContext('2d'), zr = d.querySelector('.cropz'), view = d.querySelector('.cropview');
    const lim = () => { const s = base * z, w = im.width * s, h = im.height * s; ox = Math.max(-(w - V) / 2, Math.min((w - V) / 2, ox)); oy = Math.max(-(h - V) / 2, Math.min((h - V) / 2, oy)); };
    const draw = (c, size) => { const s = base * z, k = size / V, w = im.width * s * k, h = im.height * s * k; c.fillStyle = '#fff'; c.fillRect(0, 0, size, size); c.imageSmoothingQuality = 'high'; c.drawImage(im, (size - w) / 2 + ox * k, (size - h) / 2 + oy * k, w, h); };
    const redraw = () => { lim(); draw(ctx, V * 2); };
    const setZ = v => { z = Math.max(1, Math.min(4, v)); zr.value = z; redraw(); };
    zr.oninput = () => setZ(+zr.value);
    view.addEventListener('wheel', e => { e.preventDefault(); setZ(z * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    const pts = new Map(); let pinch = 0;
    view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
    view.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId);
      if (pts.size === 1) { const r = V / view.clientWidth; ox += (e.clientX - p.x) * r; oy += (e.clientY - p.y) * r; redraw(); }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()], dist = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) setZ(z * dist / pinch); pinch = dist; }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    d.querySelector('.cropreset').onclick = () => { ox = oy = 0; setZ(1); };
    d.querySelector('.cropno').onclick = () => d.remove();
    d.querySelector('.cropok').onclick = () => { const c = document.createElement('canvas'); c.width = c.height = O; draw(c.getContext('2d'), O); d.remove(); cb(c.toDataURL('image/jpeg', 0.88), src); };
    redraw();
  };
  im.onerror = () => toast(L('Impossible d’ouvrir cette image','Could not open this picture'));
  im.src = src;
}
// --- Mon profil : choisir puis cadrer, ou réajuster la photo actuelle ---
let PROF_SRC = null;
function profPreview(){ const p = $('profPv'); if (p) p.innerHTML = avatar({ photo: PROF_PHOTO, name: settings.name, cls: settings.cls }, 64); profAdjBtn(); }
function profPhoto(inp){ const f = inp.files && inp.files[0]; if (!f) return; readImg(f, 900, 0.88, src => cropPhoto(src, (out, s) => { PROF_PHOTO = out; PROF_SRC = s; profPreview(); })); inp.value = ''; }
function profAdjust(){
  const src = PROF_SRC || settings.photoSrc || (PROF_PHOTO || settings.photo ? imgUrl(PROF_PHOTO || settings.photo) : '');
  if (!src) return toast(L('Choisissez d’abord une photo','Choose a picture first'));
  cropPhoto(src, (out, s) => { PROF_PHOTO = out; PROF_SRC = s; profPreview(); });
}
function profAdjBtn(){
  const pv = $('profPv'); if (!pv) return; const row = pv.parentNode; let b = row.querySelector('.profadj');
  const has = PROF_PHOTO === null ? !!settings.photo : !!PROF_PHOTO;
  if (has && !b) { b = document.createElement('button'); b.type = 'button'; b.className = 'small profadj'; b.textContent = L('Ajuster (zoom, position)','Adjust (zoom, position)'); b.onclick = profAdjust; pv.after(b); }
  if (!has && b) b.remove();
}
(function(){ const r = renderProfile; renderProfile = function(){ PROF_SRC = null; const x = r.apply(this, arguments); profAdjBtn(); return x; }; })();
(function(){ const s = profSave; profSave = function(){ if (PROF_PHOTO === '') settings.photoSrc = ''; else if (PROF_SRC) settings.photoSrc = PROF_SRC; return s.apply(this, arguments); }; })();
// --- Administrateur : mettre / ajuster / retirer la photo de quelqu'un, avec cadrage ---
function admSetPhoto(id, ph, src){
  if (!isAdmin()) return;
  const u = users.find(x => x.id === id);
  if (u) { u.photo = ph; u.photoSrc = ph ? (src || u.photoSrc || '') : ''; saveUsers(); if (u.annuaire) dirSync(u); if (id === settings.id) { settings.photo = ph; settings.photoSrc = u.photoSrc; } }
  else { const d = dirGet(); if (d[id]) { d[id].photo = ph; d[id].maj = Date.now(); dirSave(d); } }
  avUpdate(); lbClose(); if (state.view === 'equipe') renderOrg(); orgShow(id); toast(ph ? L('Photo mise à jour','Picture updated') : L('Photo retirée','Picture removed'));
}
function admPhoto(id, inp){
  if (!isAdmin()) return;
  if (!inp) return admSetPhoto(id, '');
  const f = inp.files && inp.files[0]; if (f) readImg(f, 900, 0.88, src => cropPhoto(src, (out, s) => admSetPhoto(id, out, s)));
}
function admAdjust(id){
  const p = people().find(x => x.id === id), u = users.find(x => x.id === id); if (!p || !p.photo) return;
  const src = (u && u.photoSrc) || imgUrl(p.photo);
  cropPhoto(src, (out, s) => admSetPhoto(id, out, s));
}
(function(){ const o = orgShow; orgShow = function(id){
  const x = o.apply(this, arguments);
  const m = $('lbModal'), p = people().find(q => q.id === id);
  if (m && p && p.photo && isAdmin()) { const inp = m.querySelector(`input[onchange^="admPhoto"]`); const row = inp && inp.closest('.row');
    if (row) row.insertAdjacentHTML('beforeend', `<button class="small" onclick="admAdjust('${esc(id)}')">${L('Ajuster (zoom, position)','Adjust (zoom, position)')}</button>`); }
  return x; }; })();

/* ============================================================================
 VUES 3D POUR POWERPOINT : sur la page d'un modèle 3D, « Image pour PowerPoint » enregistre la vue affichée
 (angle, zoom, technologie, ouverture / vue éclatée) en PNG haute définition (taille plein écran, même cadrage qu'à l'écran) sur fond transparent ;
 « Copier l'image » la met dans le presse-papiers : il suffit de faire Ctrl + V dans PowerPoint.
============================================================================ */
async function mvShot(){
  const mv = $('mv'); if (!mv || !mv.toBlob) throw new Error('mv');
  const loop = mvLoop; if (loop) cancelAnimationFrame(mvLoop);
  const css = mv.style.cssText, ov = document.createElement('div');
  ov.className = 'mvshot'; ov.textContent = L('Préparation de l’image…', 'Preparing the picture…'); document.body.appendChild(ov);
  try {
    const R = (mv.clientHeight || 9) / (mv.clientWidth || 16); let W = innerWidth, Hh = Math.round(W * R); if (Hh > innerHeight) { Hh = innerHeight; W = Math.round(Hh / R); }   // plein écran, mêmes proportions : cadrage identique (la visionneuse ne dessine que ce qui est à l'écran)
    mv.style.cssText = css + `;position:fixed;left:0;top:0;width:${W}px;height:${Hh}px;z-index:9998;max-width:none;max-height:none`;
    await new Promise(r => setTimeout(r, 450)); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return await mv.toBlob({ mimeType: 'image/png', idealAspect: false });
  } finally { mv.style.cssText = css; ov.remove(); if (loop) mvFlow(); }
}
function mvShotName(){
  const m = M3D_LIST.find(x => x.id === M3DS.brand) || M3D_LIST[0], t = M3DS.tech && M3DS.tech !== 'all' ? '_' + M3DS.tech.toUpperCase() : '';
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return (m.name + t).replace(/[^\w+-]+/g, '_') + `_vue3D_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.png`;
}
async function mvCapture(copy){
  let blob; try { blob = await mvShot(); } catch (e) { return toast(L('Capture impossible : attendez que le modèle 3D soit chargé','Capture failed: wait for the 3D model to load')); }
  if (copy && navigator.clipboard && window.ClipboardItem) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return toast(L('Image copiée : faites Ctrl + V dans PowerPoint','Picture copied: press Ctrl + V in PowerPoint')); }
    catch (e) { toast(L('Copie refusée par le navigateur : l’image est téléchargée à la place','Copy blocked by the browser: the picture is downloaded instead')); }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = mvShotName(); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  if (!copy) toast(L('Image enregistrée (PNG haute définition, fond transparent) : Insertion > Images dans PowerPoint','Picture saved (high-definition PNG, transparent background): Insert > Pictures in PowerPoint'));
}
(function(){ const r = render3DModel; render3DModel = function(){
  const x = r.apply(this, arguments);
  const row = document.querySelector('.m3dctl .row');
  if (row && !row.querySelector('.mvppt')) row.insertAdjacentHTML('beforeend',
    `<button class="mvppt" onclick="mvCapture(false)" title="${esc(L('Enregistre la vue affichée en PNG haute définition sur fond transparent','Saves the current view as a high-definition PNG on a transparent background'))}">${L('Image pour PowerPoint','Picture for PowerPoint')}</button>` +
    `<button class="mvppt" onclick="mvCapture(true)" title="${esc(L('Copie la vue : Ctrl + V dans PowerPoint','Copies the view: Ctrl + V in PowerPoint'))}">${L('Copier l’image','Copy picture')}</button>`);
  return x; }; })();

/* ============================================================================
 SÉCURITÉ DES DONNÉES
 1) donnees.json CHIFFRÉ : le fichier publié sur GitHub est public. Avec une « clé du site » (Paramètres > Sécurité des données),
    « Exporter pour le site » le chiffre en AES-256-GCM (clé tirée de la phrase par PBKDF2-SHA256, 310 000 itérations, sel et IV
    aléatoires). Sans la clé, le fichier n'est qu'une suite de caractères illisible. Chaque appareil saisit la clé UNE fois ;
    elle reste sur l'appareil et n'est jamais envoyée nulle part.
 2) Session : déconnexion automatique après 30 min sans activité, et au lancement si l'appli n'a pas servi depuis 8 h.
 3) Démarrage : rien n'est affiché tant que la connexion n'est pas vérifiée (classe « boot » posée par index.html).
============================================================================ */
let SITE_LOCK = '';                           // '' | 'nokey' (fichier chiffré, pas de clé ici) | 'bad' (mauvaise clé)
const SKEY_SITE = 'sibelco_site_key';
function siteKey(){ try { return localStorage.getItem(SKEY_SITE) || ''; } catch (e) { return ''; } }
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };   // par blocs : rapide même pour de gros fichiers
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function siteAesKey(pass, salt, it){
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function siteEncrypt(txt, pass){
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 310000;
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await siteAesKey(pass, salt, it), new TextEncoder().encode(txt));
  return JSON.stringify({ app: 'sibelco-tutos', enc: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', it, salt: b64e(salt), iv: b64e(iv), date: new Date().toISOString().slice(0, 10), data: b64e(new Uint8Array(ct)) });
}
async function siteDecrypt(d, pass){
  const key = await siteAesKey(pass, b64d(d.salt), +d.it || 310000);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(d.iv) }, key, b64d(d.data)));
}
function siteKeySave(){
  const v = ($('secKey') || {}).value || '';
  if (v.length < 10) return toast(L('La clé doit faire au moins 10 caractères','The key must be at least 10 characters'));
  try { localStorage.setItem(SKEY_SITE, v); localStorage.removeItem(SH_HASH); } catch (e) {}
  toast(L('Clé enregistrée sur cet appareil','Key saved on this device'));
  setTimeout(() => location.reload(), 700);            // relit donnees.json avec la clé
}
async function siteKeyForget(){
  if (!(await askOk(L('Retirer la clé de cet appareil ? Il ne pourra plus lire les données partagées chiffrées.','Remove the key from this device? It will no longer read the encrypted shared data.')))) return;
  try { localStorage.removeItem(SKEY_SITE); } catch (e) {} renderSettings();
}
function secPanel(){
  const k = siteKey(), adm = isAdmin();
  const etat = SITE_LOCK === 'nokey' ? `<div class="box danger">${L('Aucune clé sur cet appareil : demandez-la à votre référent ou à l’administrateur.','No key on this device: ask your referent or the administrator.')}</div>`
    : SITE_LOCK === 'bad' ? `<div class="box danger">${L('La clé enregistrée ne correspond pas au fichier du site : vérifiez-la.','The saved key does not match the site file: check it.')}</div>`
    : k ? `<p class="meta">${L('Une clé est enregistrée sur cet appareil : le fichier partagé est lu et','A key is saved on this device: the shared file is read and')} ${adm ? L('exporté chiffré.','exported encrypted.') : L('déchiffré ici.','decrypted here.')}</p>`
    : `<p class="meta">${L('Aucune clé : le fichier donnees.json publié sur GitHub est lisible par tout le monde (annuaire, tutos, fiches).','No key: the donnees.json file published on GitHub is readable by anyone (directory, tutorials, sheets).')}</p>`;
  return `<div class="panel" id="secpanel"><h3 style="margin-top:0">${L('Clé du site','Site key')}</h3>
    <p>${L('Le contenu publié est sur Internet. Cette clé le rend illisible pour les personnes extérieures.','The published content is on the Internet. This key makes it unreadable to outsiders.')}</p>
    ${etat}
    <label for="secKey">${L('10 caractères minimum, la même sur tous les appareils','At least 10 characters, the same on every device')}</label>
    <input id="secKey" type="password" autocomplete="off" value="${esc(k)}" placeholder="${esc(L('ex. une phrase que seule l’équipe connaît','e.g. a sentence only the team knows'))}">
    <div class="row" style="gap:6px;margin-top:8px"><button class="primary" onclick="siteKeySave()">${L('Enregistrer la clé sur cet appareil','Save the key on this device')}</button>${k ? `<button class="danger" onclick="siteKeyForget()">${L('Retirer la clé','Remove the key')}</button>` : ''}</div>
    <p class="meta">${L('Ne donnez la clé que de vive voix ou par Teams, jamais dans un tuto ni sur GitHub. Si elle est perdue : choisissez-en une nouvelle, publiez de nouveau et donnez-la à tous.','Only give the key in person or via Teams, never in a tutorial or on GitHub. If it is lost: choose a new one, publish again and give it to everyone.')}</p></div>`;
}
(function(){ const r = renderSettings; renderSettings = function(){ const x = r.apply(this, arguments);
  const a = $('apppanel') || $('safepanel'); const h = secPanel();
  if (a) a.insertAdjacentHTML('beforebegin', h); else $('app').insertAdjacentHTML('beforeend', h);
  return x; }; })();

// --- session : expiration et inactivité ---
const SESS_T = 'sibelco_session_t', IDLE_MAX = 30 * 60000, SESS_MAX = 8 * 3600000;
let lastAct = Date.now();
function sessTouch(){ lastAct = Date.now(); try { if (localStorage.getItem(SESS)) localStorage.setItem(SESS_T, String(lastAct)); } catch (e) {} }
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { if (Date.now() - lastAct > 30000) sessTouch(); else lastAct = Date.now(); }, { passive: true, capture: true }));
setInterval(() => {
  if (document.body.classList.contains('nolog') || !settings || !settings.id) return;
  if (Date.now() - lastAct > IDLE_MAX) { logout(); toast(L('Déconnecté après 30 min sans activité','Logged out after 30 min of inactivity')); }
}, 60000);
(function(){ const b = boot; boot = async function(){
  try { const t = +localStorage.getItem(SESS_T) || 0;
    if (localStorage.getItem(SESS) && t && Date.now() - t > SESS_MAX) localStorage.removeItem(SESS); } catch (e) {}
  return b.apply(this, arguments); }; })();

// --- démarrage : on montre l'appli seulement quand l'écran de connexion ou l'accueil est prêt ---
function bootDone(){ document.documentElement.classList.remove('boot'); }
(function(){ const a = authShell; authShell = function(){ const x = a.apply(this, arguments); bootDone(); return x; }; })();
(function(){ const e = window.enter; window.enter = function(){ sessTouch(); const x = e.apply(this, arguments); bootDone();
  if (SITE_LOCK) setTimeout(() => toast(SITE_LOCK === 'bad' ? L('Clé du site incorrecte : Paramètres, « Clé du site »','Wrong site key: Settings, “Site key”') : L('Données du site chiffrées : saisissez la clé dans Paramètres, « Clé du site »','Site data is encrypted: enter the key in Settings, “Site key”')), 900);
  return x; }; })();

/* PAS D'ENREGISTREMENT DE LA PAGE AU CLAVIER : Ctrl + S (Cmd + S sur Mac) ne propose plus « Enregistrer la page sous… ».
   Limite : cela n'empêche pas le menu du navigateur ni une capture d'écran ; la vraie protection des données reste
   le chiffrement de donnees.json (Paramètres > Sécurité des données). */
window.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S' || e.code === 'KeyS')) {
    e.preventDefault(); e.stopPropagation();
    toast(L('L’enregistrement de la page est désactivé','Saving the page is disabled'));
  }
}, true);

/* ============================================================================
 CLASSE DANS LE MENU DE GAUCHE : au lieu de la petite pastille tronquée (« Classe 4 – Administra… »), une carte :
 rond de couleur avec le numéro de classe, nom de la personne, puis « Classe 4 · Administrateur ».
 Au survol : la carte s'éclaire et la fiche des 5 classes s'ouvre À DROITE du menu (classe actuelle mise en avant).
============================================================================ */
function sideClassCard(){
  const hd = document.querySelector('#side .sidehd'); if (!hd || !settings) return;
  const pill = hd.querySelector(':scope > .cls'), nm = hd.nextElementSibling;
  const n = +settings.cls || 0, full = clsL(n), parts = full.split(/\s+[–-]\s+/);
  const card = document.createElement('div');
  card.className = `cls cls${n} sidecls`; card.tabIndex = 0; card.setAttribute('role', 'note');
  card.setAttribute('aria-label', full);
  card.innerHTML = `<span class="sc-num">${n}</span><span class="sc-txt"><b>${esc(settings.name || settings.id || '')}</b><small>${esc(parts[0] || full)}${parts[1] ? ' · ' + esc(parts[1]) : ''}</small></span>`;
  if (pill) pill.remove();
  if (nm && nm.tagName === 'B') nm.replaceWith(card); else hd.after(card);
  hd.classList.add('sc-row');
}
(function(){ const b = buildNav; buildNav = function(){ const r = b.apply(this, arguments); try { sideClassCard(); } catch (e) {} return r; }; })();
// infobulle des classes : à droite du menu quand on survole la carte du menu
(function(){ const s = showClsTip; showClsTip = function(el){ s.apply(this, arguments);
  const t = document.getElementById('clstip'); if (!t || !el.closest('#side')) { if (t) t.classList.remove('side'); return; }
  const r = el.getBoundingClientRect(), side = document.getElementById('side').getBoundingClientRect();
  let left = side.right + 10, top = r.top - 6;
  if (left + t.offsetWidth > innerWidth - 8) { left = Math.max(8, r.left); top = r.bottom + 8; }
  if (top + t.offsetHeight > innerHeight - 8) top = Math.max(8, innerHeight - t.offsetHeight - 8);
  t.style.left = left + 'px'; t.style.top = top + 'px'; t.classList.add('side'); }; })();
// petit point de couleur devant chaque classe dans la fiche
(function(){ const h = clsTipHTML; clsTipHTML = function(cur){
  return `<div class="cttl">${L('Les 5 classes d’utilisateurs','The 5 user classes')}</div>` + h.apply(this, arguments).replace(/^<div class="cttl">[\s\S]*?<\/div>/, ''); }; })();

/* EN-TÊTE DU MENU DE GAUCHE : boutons lisibles (icône + texte) : « Modifier », « Épingler / Épinglé »,
   et « Fermer » quand le menu est ouvert par-dessus la page (non épinglé). */
function sideHeadButtons(){
  const hd = document.querySelector('#side .sidehd'); if (!hd) return;
  const ed = [...hd.querySelectorAll('.nb.ib')].find(b => !b.classList.contains('pinbtn'));
  const PEN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  if (ed && !ed.dataset.lbl) { ed.dataset.lbl = '1'; ed.innerHTML = PEN + '<span>' + esc(ed.textContent.trim()) + '</span>'; }
  const pin = hd.querySelector('.pinbtn');
  if (pin && !pin.querySelector('span')) pin.insertAdjacentHTML('beforeend', `<span>${isPinned() ? L('Épinglé','Pinned') : L('Épingler','Pin')}</span>`);
  if (!isPinned() && !hd.querySelector('.sideclose')) {
    const box = (pin || ed) ? (pin || ed).parentNode : hd;
    box.insertAdjacentHTML('beforeend', `<button class="nb ib sideclose" type="button" onclick="toggleNav(false)" aria-label="${esc(L('Fermer le menu','Close the menu'))}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg><span>${L('Fermer','Close')}</span></button>`);
  }
}
(function(){ const b = buildNav; buildNav = function(){ const r = b.apply(this, arguments); try { sideHeadButtons(); } catch (e) {} return r; }; })();

/* FICHE DES 5 CLASSES : une « échelle » de la classe 0 à la classe 4, reliée par un trait dégradé ;
   chaque classe a son rond de couleur, son nom et ses droits ; la vôtre est encadrée avec l'étiquette « vous ». */
clsTipHTML = function(cur){
  return `<div class="cttl">${L('Les 5 classes d’utilisateurs','The 5 user classes')}</div><ol class="clsl">` + CLS.map((c, i) => {
    const p = clsL(i).split(/\s+[–-]\s+/);
    return `<li class="cl cl${i}${i === cur ? ' me' : ''}${i > cur ? ' up' : ''}"><span class="cn">${i}</span><span class="ct"><b>${esc(p[1] || p[0])}${i === cur ? `<i>${L('vous','you')}</i>` : ''}</b><small>${esc(clsD(i))}</small></span></li>`;
  }).join('') + `</ol><div class="cfoot">${L('Les classes sont attribuées par un référent ou un administrateur.','Classes are assigned by a referent or an administrator.')}</div>`;
};

/* EN-TÊTE DU MENU, VERSION FINALE : un seul panneau qui regroupe tout.
   ┌──────────────────────────────┐
   │ (4) Nom                    ✕ │  ← la croix ferme le menu (quand il est par-dessus la page)
   │     CLASSE 4 · ADMINISTRATEUR│  ← survol = fiche des 5 classes
   ├──────────────┬───────────────┤
   │ ✎ Modifier   │ 🔒 Épingler    │  ← barre d'outils en bas du panneau
   └──────────────┴───────────────┘ */
function sidePanel(){
  const side = document.getElementById('side'), hd = side && side.querySelector('.sidehd'), card = side && side.querySelector('.sidecls');
  if (!hd || !card || card.closest('.sidepanel')) return;
  const n = (/cls([0-4])/.exec(card.className) || [0, 0])[1];
  const panel = document.createElement('div'); panel.className = 'sidepanel pc' + n;
  card.replaceWith(panel); panel.appendChild(card);
  const close = hd.querySelector('.sideclose');
  if (close) { close.className = 'sp-x'; close.innerHTML = close.querySelector('svg') ? close.querySelector('svg').outerHTML : '✕'; close.title = L('Fermer le menu','Close the menu'); panel.appendChild(close); }
  const tools = document.createElement('div'); tools.className = 'sp-tools';
  hd.querySelectorAll('button.nb').forEach(b => { b.classList.remove('nb', 'ib'); b.classList.add('sp-b'); tools.appendChild(b); });
  if (tools.children.length) panel.appendChild(tools); else panel.classList.add('notools');
  hd.remove();
}
(function(){ const b = buildNav; buildNav = function(){ const r = b.apply(this, arguments); try { sidePanel(); } catch (e) {} return r; }; })();

/* FICHE DES 5 CLASSES (nouvelle version) : en tête, VOTRE niveau avec une jauge en 5 segments ;
   puis une carte par classe avec son icône (0 découverte, 1 opérateur, 2 technicien, 3 référent, 4 administrateur),
   ses droits, une coche pour les classes atteintes et un cadenas pour les suivantes. */
const CLS_ICO = [
  '<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.1-.6-.6-2.1 2.6-2.6Z"/>',
  '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
  '<path d="m3 8 4 3 5-6 5 6 4-3-2 11H5L3 8Z"/>'
];
const icoSvg = i => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CLS_ICO[i]}</svg>`;
clsTipHTML = function(cur){
  const part = i => { const p = clsL(i).split(/\s+[–-]\s+/); return { num: p[0] || clsL(i), nom: p[1] || p[0] }; };
  const me = part(cur);
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  return `<div class="k5 k5c${cur}">
    <div class="k5hd"><span class="k5big">${icoSvg(cur)}</span><span><small>${L('Votre niveau','Your level')}</small><b>${esc(me.nom)}</b><em>${esc(me.num)}</em></span></div>
    <div class="k5bar" aria-hidden="true">${CLS.map((c, i) => `<i class="k5s${i}${i <= cur ? ' on' : ''}"></i>`).join('')}</div>
    <div class="k5ttl">${L('Les 5 classes d’utilisateurs','The 5 user classes')}</div>
    <ol class="k5l">${CLS.map((c, i) => { const p = part(i); const st = i === cur ? 'me' : i < cur ? 'ok' : 'up';
      return `<li class="k5i k5c${i} ${st}"><span class="k5ic">${icoSvg(i)}<i>${i}</i></span><span class="k5t"><b>${esc(p.nom)}</b><small>${esc(clsD(i))}</small></span><span class="k5st">${st === 'me' ? `<em>${L('Vous','You')}</em>` : st === 'ok' ? CHECK : LOCK}</span></li>`; }).join('')}</ol>
    <div class="k5ft">${L('Une classe se débloque par la formation et les tutos validés, ou est attribuée par un référent / administrateur.','A class is unlocked through training and validated tutorials, or assigned by a referent / administrator.')}</div></div>`;
};

/* FICHE DES CLASSES : version SOBRE (sans dégradés, icônes ni badges) : un simple tableau
   n° | classe | droits ; la ligne de la personne est en gras avec un trait de couleur à gauche. */
clsTipHTML = function(cur){
  return `<div class="k6"><div class="k6t">${L('Classes d’utilisateurs','User classes')}</div><table class="k6tab"><tbody>` + CLS.map((c, i) => {
    const p = clsL(i).split(/\s+[–-]\s+/), nom = p[1] || p[0];
    return `<tr class="k6r k6c${i}${i === cur ? ' me' : ''}"><td class="k6n">${i}</td><td><div class="k6nm">${esc(nom)}${i === cur ? ` <span class="k6y">(${L('votre classe','your class')})</span>` : ''}</div><div class="k6d">${esc((d => d.toLowerCase().startsWith(nom.toLowerCase() + ' :') ? d.slice(nom.length + 2).trim().replace(/^./, ch => ch.toUpperCase()) : d)(clsD(i)))}</div></td></tr>`;
  }).join('') + `</tbody></table></div>`;
};

/* FICHE DES CLASSES (version retenue) : panneau clair, net et lisible, sans effets.
   En-tête : « Classes d'utilisateurs » + votre classe. Puis une ligne par classe : numéro dans un carré de couleur pleine,
   nom en gras, droits en gris. Votre ligne : fond teinté de la couleur de la classe et mention « Votre classe ». */
clsTipHTML = function(cur){
  const nomDe = i => { const p = clsL(i).split(/\s+[–-]\s+/); return p[1] || p[0]; };
  const droits = (i, nom) => { const d = clsD(i); return d.toLowerCase().startsWith(nom.toLowerCase() + ' :') ? d.slice(nom.length + 2).trim().replace(/^./, c => c.toUpperCase()) : d; };
  return `<div class="k7"><div class="k7h"><b>${L('Classes d’utilisateurs','User classes')}</b><span>${L('Votre classe','Your class')} : ${esc(nomDe(cur))} (${cur})</span></div>` +
    CLS.map((c, i) => { const nom = nomDe(i);
      return `<div class="k7r k7c${i}${i === cur ? ' me' : ''}"><span class="k7n">${i}</span><div class="k7t"><div class="k7nm">${esc(nom)}${i === cur ? `<span class="k7me">${L('Votre classe','Your class')}</span>` : ''}</div><div class="k7d">${esc(droits(i, nom))}</div></div></div>`; }).join('') +
    `</div>`;
};

/* ===================== FLUX DE VENT SUR L'ÉCRAN DE CONNEXION =====================
 Quand personne n'est connecté (body.nolog), passer la souris (ou le doigt) laisse derrière elle des volutes bleues, comme un
 souffle de vent / de fumée, qui tourbillonnent puis s'effacent. Taper dans les champs Identifiant / Mot de passe envoie aussi
 un petit souffle depuis le champ. Le dessin se fait sur un <canvas> derrière la carte de connexion (aucun clic n'est bloqué).
 - S'arrête tout seul dès qu'on est connecté, quand l'onglet est caché, ou s'il n'y a plus rien à dessiner (économie de batterie).
 - Désactivé si le système demande de réduire les animations (prefers-reduced-motion).
 Réglages : VENT.max (nombre de volutes), VENT.vie (durée en secondes), VENT.taille (rayon maximal en px). */
const VENT={max:520, vie:2.8, taille:95};
function vent2D(){   // version simple (dessin 2D) : utilisée seulement si l'appareil n'a pas WebGL 2
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv=document.createElement('canvas'); cv.id='ventFx'; cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.appendChild(cv);
  const ctx=cv.getContext('2d'); let W=0,H=0,DPR=1, P=[], raf=0, last=0, mx=null, my=null, t0=performance.now();
  // une « bouffée » floue préparée une fois (dessiner une image est bien plus rapide qu'un dégradé à chaque fois)
  const puff=c=>{ const s=document.createElement('canvas'); s.width=s.height=128; const g=s.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64);
    r.addColorStop(0,`rgba(${c},.34)`); r.addColorStop(.5,`rgba(${c},.10)`); r.addColorStop(1,`rgba(${c},0)`); g.fillStyle=r; g.fillRect(0,0,128,128); return s; };
  const SP={dark:[puff('120,195,255'),puff('70,150,235'),puff('190,230,255')], light:[puff('20,95,180'),puff('45,143,224'),puff('10,60,120')]};
  const dark=()=>{ const t=document.documentElement.getAttribute('data-theme'); return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches); };
  function size(){ DPR=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
  size(); addEventListener('resize',size);
  const on=()=>document.body.classList.contains('nolog')&&!document.hidden;
  // champ de vent : petits tourbillons qui bougent lentement (donne l'aspect « fumée » au lieu de lignes droites)
  const flow=(x,y,t)=>{ const a=Math.sin(x*.0045+t*.35)*Math.cos(y*.0052-t*.27)*Math.PI*2; return [Math.cos(a),Math.sin(a)]; };
  function emit(x,y,vx,vy,n){
    for(let i=0;i<n&&P.length<VENT.max;i++){
      const a=Math.random()*Math.PI*2, s=Math.random()*18;
      P.push({x:x+Math.cos(a)*4, y:y+Math.sin(a)*4, vx:vx*.35+Math.cos(a)*s, vy:vy*.35+Math.sin(a)*s, age:0, life:VENT.vie*(.6+Math.random()*.6), r0:6+Math.random()*8, k:Math.floor(Math.random()*3), rot:Math.random()*6.28});
    }
    if(!raf) { last=performance.now(); raf=requestAnimationFrame(step); }
  }
  function step(now){
    raf=0; if(!on()){ P=[]; ctx.clearRect(0,0,W,H); return; }
    const dt=Math.min(.05,(now-last)/1000); last=now; const t=(now-t0)/1000, dk=dark(), spr=dk?SP.dark:SP.light;
    // on efface doucement l'image précédente : les volutes laissent une traînée qui s'estompe
    ctx.globalCompositeOperation='destination-out'; ctx.fillStyle='rgba(0,0,0,.10)'; ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation=dk?'screen':'source-over';   // « screen » : les volutes qui se superposent s'éclaircissent sans faire de taches blanches
    for(let i=P.length-1;i>=0;i--){
      const p=P[i]; p.age+=dt; if(p.age>=p.life){ P.splice(i,1); continue; }
      const [fx,fy]=flow(p.x,p.y,t); p.vx=(p.vx+fx*60*dt)*(1-1.6*dt); p.vy=(p.vy+fy*60*dt-8*dt)*(1-1.6*dt);   // vent + légère montée
      p.x+=p.vx*dt*3; p.y+=p.vy*dt*3;
      const u=p.age/p.life, r=p.r0+(VENT.taille-p.r0)*Math.sqrt(u), al=(1-u)*(1-u)*(u<.15?u/.15:1)*(dk?.22:.14);
      ctx.globalAlpha=al; ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot+u*1.5); ctx.scale(1.35,.8); ctx.drawImage(spr[p.k],-r,-r,r*2,r*2); ctx.restore();
    }
    ctx.globalAlpha=1;
    if(P.length) raf=requestAnimationFrame(step); else ctx.clearRect(0,0,W,H);
  }
  // souris / doigt : on sème des volutes le long du trajet (plus on va vite, plus il y en a)
  addEventListener('pointermove',e=>{
    if(!on()) { mx=null; return; }
    const x=e.clientX, y=e.clientY;
    if(mx===null){ mx=x; my=y; return; }
    const dx=x-mx, dy=y-my, d=Math.hypot(dx,dy); if(d<2) return;
    const n=Math.min(10,Math.ceil(d/14));
    for(let i=1;i<=n;i++) emit(mx+dx*i/n, my+dy*i/n, dx*6, dy*6, 1);
    mx=x; my=y;
  },{passive:true});
  addEventListener('pointerleave',()=>{ mx=null; });
  document.addEventListener('pointerout',e=>{ if(!e.relatedTarget) mx=null; });
  // saisie de l'identifiant / du mot de passe : petit souffle qui part du champ vers la droite
  document.addEventListener('input',e=>{
    const f=e.target; if(!on()||!f||f.tagName!=='INPUT') return;
    const r=f.getBoundingClientRect(), c=(f.closest('.authcard')||f).getBoundingClientRect(), x=c.right-4, y=r.top+r.height/2;   // sort du bord droit de la carte, à la hauteur du champ
    emit(x,y,120+Math.random()*80,-20+Math.random()*40,6);
  },true);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) P=[]; });
}
/* VERSION FLUIDE (par défaut) : vraie simulation de fluide sur la carte graphique (WebGL 2, méthode « stable fluids »).
   La souris pousse l'air : la vitesse se propage, tourbillonne (vorticité) et transporte une « fumée » bleue qui s'efface.
   Grille de calcul basse résolution (VENTF.sim) pour rester léger, fumée plus fine (VENTF.dye). Sans WebGL 2 : vent2D(). */
const VENTF={sim:128, dye:512, force:5200, rayon:.0016, tourb:24, dissipVit:.4, dissipFumee:1.7, iter:12, fumee:.065};
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv=document.createElement('canvas'); cv.id='ventFx'; cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  const gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
  if(!gl||!gl.getExtension('EXT_color_buffer_float')){ vent2D(); return; }
  document.body.appendChild(cv);
  const VS=`#version 300 es
in vec2 aPos; out vec2 vUv,vL,vR,vT,vB; uniform vec2 texel;
void main(){ vUv=aPos*.5+.5; vL=vUv-vec2(texel.x,0.); vR=vUv+vec2(texel.x,0.); vT=vUv+vec2(0.,texel.y); vB=vUv-vec2(0.,texel.y); gl_Position=vec4(aPos,0.,1.); }`;
  const H=`#version 300 es
precision highp float; precision highp sampler2D; in vec2 vUv,vL,vR,vT,vB; out vec4 o;`;
  const FS={
    splat:H+`uniform sampler2D uT; uniform float aspect,radius; uniform vec3 color; uniform vec2 point;
      void main(){ vec2 p=vUv-point; p.x*=aspect; o=vec4(texture(uT,vUv).xyz+exp(-dot(p,p)/radius)*color,1.); }`,
    advect:H+`uniform sampler2D uV,uS; uniform vec2 simTexel; uniform float dt,diss;
      void main(){ vec2 c=vUv-dt*texture(uV,vUv).xy*simTexel; o=texture(uS,c)/(1.+diss*dt); o.a=1.; }`,
    div:H+`uniform sampler2D uV;
      void main(){ float L=texture(uV,vL).x,R=texture(uV,vR).x,T=texture(uV,vT).y,B=texture(uV,vB).y; vec2 C=texture(uV,vUv).xy;
        if(vL.x<0.)L=-C.x; if(vR.x>1.)R=-C.x; if(vT.y>1.)T=-C.y; if(vB.y<0.)B=-C.y; o=vec4(.5*(R-L+T-B),0.,0.,1.); }`,
    curl:H+`uniform sampler2D uV;
      void main(){ o=vec4(.5*(texture(uV,vR).y-texture(uV,vL).y-texture(uV,vT).x+texture(uV,vB).x),0.,0.,1.); }`,
    vort:H+`uniform sampler2D uV,uC; uniform float curl,dt;
      void main(){ float L=texture(uC,vL).x,R=texture(uC,vR).x,T=texture(uC,vT).x,B=texture(uC,vB).x,C=texture(uC,vUv).x;
        vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+1e-4; f*=curl*C; f.y*=-1.;
        o=vec4(clamp(texture(uV,vUv).xy+f*dt,-1000.,1000.),0.,1.); }`,
    press:H+`uniform sampler2D uP,uD;
      void main(){ o=vec4((texture(uP,vL).x+texture(uP,vR).x+texture(uP,vB).x+texture(uP,vT).x-texture(uD,vUv).x)*.25,0.,0.,1.); }`,
    grad:H+`uniform sampler2D uP,uV;
      void main(){ vec2 v=texture(uV,vUv).xy-vec2(texture(uP,vR).x-texture(uP,vL).x,texture(uP,vT).x-texture(uP,vB).x); o=vec4(v,0.,1.); }`,
    mul:H+`uniform sampler2D uT; uniform float k; void main(){ o=k*texture(uT,vUv); }`,
    show:H+`uniform sampler2D uT;
      void main(){ vec3 c=texture(uT,vUv).rgb; float a=clamp(max(c.r,max(c.g,c.b)),0.,1.); o=vec4(min(c,vec3(a)),a); }`
  };
  const sh=(t,s)=>{ const x=gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  let vs, PR={};
  try{
    vs=sh(gl.VERTEX_SHADER,VS);
    for(const k in FS){ const p=gl.createProgram(); gl.attachShader(p,vs); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS[k])); gl.bindAttribLocation(p,0,'aPos'); gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){ const nm=gl.getActiveUniform(p,i).name; u[nm]=gl.getUniformLocation(p,nm); } PR[k]={p,u}; }
  }catch(e){ cv.remove(); vent2D(); return; }
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const fbo=(w,h)=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
    const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,w,h); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT); return {t,f,w,h}; };
  const dbl=(w,h)=>{ let a=fbo(w,h),b=fbo(w,h); return {get r(){return a;}, get w(){return b;}, swap(){ const x=a; a=b; b=x; }, W:w, H:h}; };
  let V,D,P,DV,CU, sw=0,shh=0;
  const res=r=>{ const asp=innerWidth/innerHeight; return asp>1?[Math.round(r*asp),r]:[r,Math.round(r/asp)]; };
  function init(){ [sw,shh]=res(VENTF.sim); const [dw,dh]=res(VENTF.dye); V=dbl(sw,shh); P=dbl(sw,shh); DV=fbo(sw,shh); CU=fbo(sw,shh); D=dbl(dw,dh);
    const dpr=Math.min(1.5,window.devicePixelRatio||1); cv.width=Math.round(innerWidth*dpr); cv.height=Math.round(innerHeight*dpr); }
  init(); let rz=0; addEventListener('resize',()=>{ clearTimeout(rz); rz=setTimeout(init,200); });
  // lance un programme : u = {nom: valeur | [texture, unité]}, dessin dans la cible (fbo) ou à l'écran (null)
  function run(name,u,target){ const pr=PR[name]; gl.useProgram(pr.p);
    const tw=target?target.w:cv.width, th=target?target.h:cv.height; if(pr.u.texel) gl.uniform2f(pr.u.texel,1/(target?target.w:sw),1/(target?target.h:shh));
    let unit=0; for(const k in u){ const L=pr.u[k]; if(!L) continue; const v=u[k];
      if(v&&v.t){ gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,v.t); gl.uniform1i(L,unit++); }
      else if(Array.isArray(v)) (v.length===2?gl.uniform2f:gl.uniform3f).call(gl,L,...v); else gl.uniform1f(L,v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER,target?target.f:null); gl.viewport(0,0,tw,th); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
  const on=()=>document.body.classList.contains('nolog')&&!document.hidden;
  const dark=()=>{ const t=document.documentElement.getAttribute('data-theme'); return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches); };
  const SPL=[];   // souffles à appliquer à la prochaine image : {x,y (0..1), dx,dy (force), c (couleur)}
  function col(){ const k=VENTF.fumee*(dark()?1:2.2), j=Math.random();
    return dark()?[ (.35+.3*j)*k, (.65+.2*j)*k, 1*k ]:[ .04*k, (.3+.15*j)*k, (.62+.2*j)*k ]; }
  function splat(s){ const asp=cv.width/cv.height;
    run('splat',{uT:V.r,aspect:asp,radius:VENTF.rayon,color:[s.dx,s.dy,0],point:[s.x,s.y]},V.w); V.swap();
    run('splat',{uT:D.r,aspect:asp,radius:VENTF.rayon*1.6,color:s.c,point:[s.x,s.y]},D.w); D.swap(); }
  let raf=0, last=0, idle=0;
  function frame(now){
    raf=0; if(!on()){ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    const dt=Math.min(.033,(now-last)/1000||.016); last=now;
    while(SPL.length) splat(SPL.shift());
    const st=[1/sw,1/shh];
    run('curl',{uV:V.r},CU);
    run('vort',{uV:V.r,uC:CU,curl:VENTF.tourb,dt},V.w); V.swap();
    run('div',{uV:V.r},DV);
    run('mul',{uT:P.r,k:.8},P.w); P.swap();
    for(let i=0;i<VENTF.iter;i++){ run('press',{uP:P.r,uD:DV},P.w); P.swap(); }
    run('grad',{uP:P.r,uV:V.r},V.w); V.swap();
    run('advect',{uV:V.r,uS:V.r,simTexel:st,dt,diss:VENTF.dissipVit},V.w); V.swap();
    run('advect',{uV:V.r,uS:D.r,simTexel:st,dt,diss:VENTF.dissipFumee},D.w); D.swap();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,cv.width,cv.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    run('show',{uT:D.r},null); gl.disable(gl.BLEND);
    // plus de mouvement depuis 5 s : la fumée a disparu, on arrête de calculer (batterie)
    if((idle+=dt)<5) raf=requestAnimationFrame(frame); else { gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); }
  }
  const wake=()=>{ idle=0; if(!raf){ last=performance.now(); raf=requestAnimationFrame(frame); } };
  let px=null, py=null;
  addEventListener('pointermove',e=>{
    if(!on()){ px=null; return; }
    const x=e.clientX/innerWidth, y=1-e.clientY/innerHeight;
    if(px!==null){ const dx=x-px, dy=y-py; if(Math.abs(dx)+Math.abs(dy)>.0005){ SPL.push({x,y,dx:dx*VENTF.force,dy:dy*VENTF.force,c:col()}); wake(); } }
    px=x; py=y;
  },{passive:true});
  document.addEventListener('pointerout',e=>{ if(!e.relatedTarget) px=null; });
  // saisie dans un champ : un souffle sort du bord droit de la carte de connexion, à la hauteur du champ
  document.addEventListener('input',e=>{
    const f=e.target; if(!on()||!f||f.tagName!=='INPUT') return;
    const r=f.getBoundingClientRect(), c=(f.closest('.authcard')||f).getBoundingClientRect();
    SPL.push({x:(c.right+2)/innerWidth, y:1-(r.top+r.height/2)/innerHeight, dx:900+Math.random()*500, dy:(Math.random()-.5)*500, c:col().map(v=>v*2.2)}); wake();
  },true);
})();
