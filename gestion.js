/* ============================================================================
   gestion.js : GÉRER LE SITE SANS TOUCHER AU CODE (Paramètres, classes 3 et 4)
   ----------------------------------------------------------------------------
   Les Paramètres sont rangés en onglets (gsTabs). Les classes 0 à 2 voient seulement leur compte et les réglages de l'appareil.
     - À faire      : état du site en clair, avec le bouton qui règle chaque point ;
     - Textes…      : nom du site, pied de page, contact, photo de fond (dans donnees.json : visibles par tous après « Publier ») ;
     - Sauvegardes  : fichier complet (mot de passe et PDF au choix), copies datées, sauvegarde automatique dans un dossier ;
     - Publier      : ce qui a changé, préparation du fichier, mise en ligne, vérification ;
     - Sécurité     : clé du site, données personnelles, vidage d'un appareil ;
     - Guide        : passation, à imprimer (ouvert depuis « À faire »).
   Le moteur (copies, fusion, chiffrement) est dans app.js.
   ============================================================================ */
let GST='compte';
const gsAdm=()=>settings&&settings.cls>=3;
const gsAgo=t=>{ if(!t) return L('jamais','never'); const d=Math.floor((Date.now()-t)/864e5); return d<1?L('aujourd’hui','today'):d===1?L('hier','yesterday'):L(`il y a ${d} jours`,`${d} days ago`); };
const gsN=(n,s,p)=>n+' '+(n>1?p:s);
const gsLs=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
const gsSet=(k,v)=>{ try{ localStorage.setItem(k,v); return true; }catch(e){ toast(T('storage_full')); return false; } };
function gsTabs(){ return [['compte',L('Mon compte','My account')],['etat',L('À faire','To do')],['textes',L('Textes et image','Texts and picture')],['users',L('Utilisateurs','Users')],['tutos',L('Suivi des tutos','Tutorial follow-up')],['sauv',L('Sauvegardes','Backups')],['publier',L('Publier','Publish')],['secu',L('Sécurité','Security')]]; }
function gsGo(t){ GST=t; renderSettings(); window.scrollTo(0,0); }

/* ---------- ce qui n'est pas encore publié ---------- */
function gsData(){ const data={}; [...SH_ARR,...SH_OBJ].forEach(k=>{ const v=gsLs(k); if(v!==null) data[k]=v; }); return data; }
function gsKind(k){ return ({[KEY]:L('Tutos','Tutorials'),[FKEY]:L('Fiches','Sheets'),[GLKEY]:L('Mots-clés','Keywords'),[DPKEY]:L('Pannes','Faults'),[CVKEY]:'Flowsheets',[LBLKEY]:L('Noms des menus et textes','Menu names and texts'),[NAVKEY]:L('Ordre du menu et onglets','Menu order and tabs'),
  [FHKEY]:L('Flowsheets masqués','Hidden flowsheets'),[FNKEY]:L('Noms des flowsheets','Flowsheet names'),[FLKEY]:L('Équipements du flowsheet','Flowsheet equipment'),[FZKEY]:L('Zones du flowsheet','Flowsheet zones'),[M3_TXT_KEY]:L('Textes des machines 3D','3D machine texts'),
  [TPKEY]:L('Photos de l’accueil','Home photos'),[GIKEY]:L('Images des jeux','Game pictures'),[VUKEY]:L('Photos « Ce que la machine voit »','“What the machine sees” pictures'),[SITE_KEY]:L('Réglages du site','Site settings'),sibelco_annuaire_v1:L('Annuaire','Directory'),sibelco_reinit_v1:L('Validations de tutos réinitialisées','Reset tutorial validations'),sibelco_machcfg_v1:L('Machines et sites','Machines and sites')})[k]||k; }
function gsDiff(){
  let p=null; try{ p=JSON.parse(gsLs(SH_PREV)); }catch(e){}
  if(!p) return {never:true,n:0,l:[]};
  const data=gsData(), c=shPrevOf(data), l=[]; let n=0;
  Object.keys(c).forEach(k=>{
    const a=p[k]||{}, b=c[k], nm={};
    if(SH_ARR.includes(k)) try{ JSON.parse(data[k]).forEach(x=>{ if(x) nm[x.id]=x.title||x.name||x.word||''; }); }catch(e){}
    const add=Object.keys(b).filter(q=>!(q in a)), mod=Object.keys(b).filter(q=>q in a&&a[q]!==b[q]), del=Object.keys(a).filter(q=>!(q in b)), t=add.length+mod.length+del.length;
    if(!t) return; n+=t;
    const names=[...add.map(q=>[nm[q],L('nouveau','new')]),...mod.map(q=>[nm[q],L('modifié','changed')])].filter(x=>x[0]).map(x=>`${x[0]} (${x[1]})`);
    if(del.length) names.push(gsN(del.length,L('supprimé','deleted'),L('supprimés','deleted')));
    l.push({k:gsKind(k),t,names});
  });
  if(gsLs('sibelco_adm_new')){ n++; l.push({k:L('Mot de passe administrateur','Administrator password'),t:1,names:[]}); }
  return {n,l};
}

/* ---------- À FAIRE ---------- */
function gsRow(t,d,btn){ return `<li><div><b>${t}</b><span>${d}</span></div>${btn||''}</li>`; }
const gsBtn=(t,f)=>`<button onclick="${f}">${t}</button>`;
function gsChecks(){
  const d=gsDiff(), le=+gsLs(LAST_EXPORT)||0, todo=tutos.filter(t=>t.status!=='valide'&&(t.steps||[]).length).length, c=siteCfg(), pc=Math.round(lsUsage()/LS_QUOTA*100), named=users.filter(u=>u.cls>=4&&u.id!=='admin').length, r=[];
  r.push([!d.n&&!d.never,L('Mise en ligne','Publishing'),d.never?L('Rien n’a encore été publié depuis cet appareil.','Nothing has been published from this device yet.'):d.n?L(`${gsN(d.n,'changement visible','changements visibles')} seulement sur cet appareil.`,`${gsN(d.n,'change','changes')} only visible on this device.`):L('Aucun changement en attente sur cet appareil.','No pending change on this device.'),gsBtn(L('Publier','Publish'),"gsGo('publier')")]);
  r.push([Date.now()-le<14*864e5,L('Sauvegarde en fichier','Backup file'),L('Dernière : ','Last: ')+gsAgo(le)+L('. À refaire au moins toutes les 2 semaines.','. Redo at least every 2 weeks.'),gsBtn(L('Sauvegarder','Back up'),'gsBackupDlg()')]);
  r.push([!!siteKey()&&!SITE_LOCK,L('Clé du site','Site key'),siteKey()?(SITE_LOCK?L('La clé enregistrée n’ouvre pas le contenu en ligne.','The saved key does not open the online content.'):L('Le contenu en ligne est illisible pour les personnes extérieures.','The online content is unreadable to outsiders.')):L('Sans la clé, cet appareil ne lit pas le contenu en ligne et ne le protège pas quand il publie.','Without the key, this device cannot read the online content and does not protect it when publishing.'),gsBtn(L('Saisir la clé','Enter the key'),"gsGo('secu')")]);
  if(isAdmin()){
    r.push([named>0,L('Un administrateur à son nom','A named administrator'),named?L(`${gsN(named,'personne peut','personnes peuvent')} tout gérer avec leur propre compte.`,`${gsN(named,'person','people')} can manage everything with their own account.`):L('Seul le compte commun « admin » peut tout gérer. Donnez la classe 4 à la personne qui reprend le site.','Only the shared “admin” account can manage everything. Give class 4 to the person taking over.'),gsBtn(L('Utilisateurs','Users'),"gsGo('users')")]);
    r.push([!!admGet(),L('Mot de passe du compte « admin »','“admin” account password'),admGet()?L('Changé le ','Changed on ')+fmtD(admGet().t):L('C’est encore celui de la création du site. À changer le jour de la passation.','Still the one from when the site was created. Change it on handover day.'),gsBtn(L('Changer','Change'),settings.id==='admin'?"gsGo('compte')":"resetPw('admin')")]);
  }
  r.push([!todo,L('Tutos à valider','Tutorials to validate'),todo?L(`${gsN(todo,'tuto attend','tutos attendent')} la relecture d’un référent.`,`${gsN(todo,'tutorial awaits','tutorials await')} a referent’s review.`):L('Tous les tutos sont validés.','All tutorials are validated.'),gsBtn(L('Voir la liste','View the list'),"gsGo('tutos')")]);
  const pv=dpItems().filter(p=>p.status!=='valide').length;
  r.push([!pv,L('Pannes à relire','Faults to review'),pv?L(`${gsN(pv,'fiche de dépannage attend','fiches de dépannage attendent')} la relecture d’un référent.`,`${gsN(pv,'troubleshooting sheet awaits','troubleshooting sheets await')} a referent’s review.`):L('Toutes les fiches de dépannage sont relues.','All troubleshooting sheets are reviewed.'),gsBtn(L('Voir la liste','View the list'),"go('depan')")]);
  r.push([!!c.ctName,L('Personne à contacter','Contact person'),c.ctName?esc(c.ctName)+L(' est indiqué(e) sur la page de connexion.',' is shown on the login page.'):L('Personne n’est indiqué en cas de mot de passe oublié.','Nobody is shown in case of a forgotten password.'),gsBtn(L('Renseigner','Fill in'),"gsGo('textes')")]);
  if(pc>=60) r.push([pc<75,L('Place disponible','Free space'),L(`Le stockage de cet appareil est rempli à ${pc} %.`,`This device’s storage is ${pc}% full.`),gsBtn(L('Voir le détail','View details'),"gsGo('sauv')")]);
  return r;
}
function gsEtat(){
  const r=gsChecks(), t=r.filter(x=>!x[0]), ok=r.filter(x=>x[0]), n=t.length;
  return `<div class="panel"><h3>${n?L(gsN(n,'point à régler','points à régler'),gsN(n,'thing to sort out','things to sort out')):L('Le site est en ordre','The site is in good order')}</h3>${n?`<ul class="gsl">${t.map(x=>gsRow(x[1],x[2],x[3])).join('')}</ul>`:''}${ok.length?`<p class="meta">${L('En ordre','OK')} : ${ok.map(x=>x[1]).join(', ')}.</p>`:''}</div>
   <div class="panel"><h3>${L('Vous reprenez le site ?','Taking over the site?')}</h3><p>${L('Le guide explique quoi faire au quotidien, le jour de la passation et en cas de problème.','The guide explains what to do day to day, on handover day and if something goes wrong.')}</p><button onclick="gsGo('guide')">${L('Ouvrir le guide','Open the guide')}</button></div>`;
}
function gsMenu(){ navEdit=true; go('home'); toggleNav(true); buildNav(); }

/* ---------- TEXTES ET IMAGE ---------- */
const GS_FOOT={fr:'Application créée en 2026 par Gautier Lecertisseur, alternant',en:'App created in 2026 by Gautier Lecertisseur, work-study student',lt:'LinkedIn',lu:'https://www.linkedin.com/in/gautier-lecertisseur-2689962b1/'};
const GS_URL=/^(https:\/\/|mailto:)[^\s"'<>]+$/i;
const gsTxt=(k,l)=>(LBL[k]&&LBL[k][l])||I18N[l][k];
function gsTextes(){
  const c=siteCfg(), f=(id,lab,v)=>`<div><label for="${id}">${lab}</label><input id="${id}" value="${esc(v||'')}"></div>`;
  return `<form class="panel" onsubmit="gsTextesSave(event)"><h3>${L('Textes du site','Site texts')}</h3><p class="meta">${L('Une case vidée reprend le texte d’origine.','Clearing a field restores the original text.')}</p>
   <div class="gs2">${f('gt1',L('Nom du site','Site name'),gsTxt('app_title','fr'))}${f('gt1e',L('Nom en anglais','Name in English'),gsTxt('app_title','en'))}${f('gt2',L('Sous-titre','Subtitle'),gsTxt('app_sub','fr'))}${f('gt2e',L('Sous-titre en anglais','Subtitle in English'),gsTxt('app_sub','en'))}
   ${f('gt3',L('Phrase en bas de page','Footer sentence'),c.foFr||GS_FOOT.fr)}${f('gt3e',L('Phrase en anglais','Sentence in English'),c.foEn||GS_FOOT.en)}${f('gt4',L('Lien en bas de page : texte','Footer link: text'),c.foLt||GS_FOOT.lt)}${f('gt5',L('Lien en bas de page : adresse','Footer link: address'),c.foLu||GS_FOOT.lu)}</div>
   <h3>${L('Personne à contacter','Contact person')}</h3><p class="meta">${L('Affichée sur la page de connexion, sous « Mot de passe oublié ? ». Mettez la personne qui s’occupe du site.','Shown on the login page under “Forgot your password?”. Enter the person in charge of the site.')}</p>
   <div class="gs2">${f('gt6',L('Nom','Name'),c.ctName)}${f('gt7',L('Téléphone ou e-mail professionnel','Work phone or e-mail'),c.ctWay)}</div>
   <button class="primary">${L('Enregistrer','Save')}</button></form>
  <div class="panel"><h3>${L('Photo de fond du site','Site background picture')}</h3><p class="meta">${L('La même pour tout le monde. Choisissez une photo en largeur ; elle est réduite automatiquement.','The same for everyone. Pick a landscape photo; it is resized automatically.')}</p>
   <div class="gsbg"><img src="${imgUrl(c.bgImg)||BG_SITE}" alt="${L('Photo actuelle','Current picture')}"><div class="row"><label class="btn">${L('Choisir une photo','Choose a picture')}<input type="file" accept="image/*" class="hidden" onchange="gsBg(this)"></label>${c.bgImg?`<button onclick="siteSet({bgImg:''});applyBg();renderSettings()">${L('Remettre la photo d’origine','Restore the original picture')}</button>`:''}</div></div></div>
  <div class="panel"><h3>${L('Autres réglages du site','Other site settings')}</h3><div class="row"><button onclick="go('home')">${L('Textes de l’accueil','Home page texts')}</button><button onclick="gsMenu()">${L('Noms et ordre du menu','Menu names and order')}</button><button onclick="renderQR()">${L('QR codes des machines','Machine QR codes')}</button></div></div>`;
}
function gsTextesSave(e){
  e.preventDefault(); const v=i=>$(i).value.trim(), u=v('gt5');
  if(u&&!GS_URL.test(u)){ toast(L('L’adresse du lien doit commencer par https://','The link address must start with https://')); $('gt5').focus(); return; }
  [['app_title','gt1','gt1e'],['app_sub','gt2','gt2e']].forEach(([k,a,b])=>{ const fr=v(a)!==I18N.fr[k]?v(a):'', en=v(b)!==I18N.en[k]?v(b):''; if(fr||en) LBL[k]={fr,en}; else delete LBL[k]; });
  cvLabelsPersist();
  const d=(x,o)=>x===o?'':x;
  siteSet({foFr:d(v('gt3'),GS_FOOT.fr),foEn:d(v('gt3e'),GS_FOOT.en),foLt:d(v('gt4'),GS_FOOT.lt),foLu:d(u,GS_FOOT.lu),ctName:v('gt6'),ctWay:v('gt7')});
  applyStatic(); renderSettings(); toast(L('Enregistré. Visible par tous après « Publier ».','Saved. Visible to everyone after “Publish”.'));
}
function gsBg(i){ const f=i.files&&i.files[0]; if(f) readImg(f,1600,.68,u=>{ siteSet({bgImg:u}); bgSet({mode:'site'}); renderSettings(); toast(L('Photo changée. Visible par tous après « Publier ».','Picture changed. Visible to everyone after “Publish”.')); }); }
function gsFoot(){
  const c=siteCfg(), t=$('sfTxt'), a=$('sfLink'), n=$('sfName'); if(!t) return;
  t.textContent=lang==='en'?(c.foEn||GS_FOOT.en):(c.foFr||GS_FOOT.fr);
  if(n) n.textContent=T('app_title');
  const u=c.foLu||GS_FOOT.lu; if(a){ a.textContent=c.foLt||GS_FOOT.lt; if(GS_URL.test(u)) a.href=u; }
}
{ const f=applyStatic; applyStatic=function(){ const r=f.apply(this,arguments); gsFoot(); return r; }; }
{ const f=renderLogin; renderLogin=function(){ const r=f.apply(this,arguments), c=siteCfg(), b=document.querySelector('#app .authcard');
  if(b){ const p=document.createElement('p'); p.className='gsforgot'; p.textContent=L('Mot de passe oublié ? Demandez à ','Forgot your password? Ask ')+(c.ctName?c.ctName+(c.ctWay?' ('+c.ctWay+')':''):L('votre référent','your referent'))+'.'; b.appendChild(p); }
  return r; }; }

/* ---------- SAUVEGARDES ---------- */
const gsB64=b=>new Promise((ok,ko)=>{ const r=new FileReader(); r.onload=()=>ok(String(r.result).split(',')[1]||''); r.onerror=()=>ko(r.error); r.readAsDataURL(b); });
const gsBlob=(s,t)=>new Blob([b64d(s)],{type:t||''});
async function gsFiles(){ const db=await idb(); return new Promise((ok,ko)=>{ const o={}, tx=db.transaction('f','readonly'), rq=tx.objectStore('f').openCursor(); rq.onsuccess=()=>{ const c=rq.result; if(c){ o[c.key]=c.value; c.continue(); } }; tx.oncomplete=()=>{ db.close(); ok(o); }; tx.onerror=()=>ko(tx.error); }); }
async function gsMake(pass,withFiles){
  const data=bkSnapshot(), o={app:'sibelco-tutos',version:3,kind:'sauvegarde',date:new Date().toISOString(),sha:await bkSha(data),data};
  if(withFiles){ const f=await gsFiles(); o.files={}; for(const k of Object.keys(f)){ const v=f[k]; if(v instanceof Blob) o.files[k]={type:v.type,name:v.name||'',b64:await gsB64(v)}; else if(typeof v==='string') o.files[k]={str:v}; } }
  const t=JSON.stringify(o); return pass?siteEncrypt(t,pass):t;
}
const gsName=()=>'sibelco-sauvegarde-'+new Date().toLocaleDateString('sv')+'.json';
function gsDlg(html){ gsClose(); const d=document.createElement('div'); d.className='askbg'; d.id='gsdlg'; d.innerHTML=`<div class="askbox" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(d); const f=d.querySelector('input:not([type=checkbox]),button'); if(f) f.focus(); }
function gsClose(){ const d=$('gsdlg'); if(d) d.remove(); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape') gsClose(); });
async function gsBackupDlg(){
  if(!gsAdm()) return; let sz=0,n=0; try{ const f=await gsFiles(); Object.values(f).forEach(v=>{ n++; sz+=v instanceof Blob?v.size:String(v).length; }); }catch(e){}
  const mo=(sz/1048576).toFixed(1), big=sz>150*1048576;
  gsDlg(`<h3>${L('Sauvegarder dans un fichier','Back up to a file')}</h3><p class="meta">${L('Le fichier contient tout : tutos, fiches, machines, comptes, historique. Gardez-le sur un espace de l’entreprise (Teams, OneDrive, serveur).','The file contains everything: tutorials, sheets, machines, accounts, history. Keep it on a company space (Teams, OneDrive, server).')}</p>
   ${n?`<label class="gsck"><input type="checkbox" id="gbF" ${big?'disabled':'checked'}> <span>${L(`Ajouter les PDF, PowerPoint et vidéos (${mo} Mo)`,`Include PDFs, PowerPoints and videos (${mo} MB)`)}${big?L(' : trop lourd pour un seul fichier',': too large for one file'):''}</span></label>`:''}
   <label for="gbP">${L('Mot de passe du fichier (conseillé, 10 caractères minimum)','File password (advised, at least 10 characters)')}</label><input id="gbP" type="password" autocomplete="new-password"><p class="meta">${L('Il sera demandé pour restaurer. S’il est perdu, le fichier est inutilisable.','It will be required to restore. If lost, the file is unusable.')}</p>
   <div class="askbt"><button onclick="gsClose()">${L('Annuler','Cancel')}</button><button class="primary" id="gbGo" onclick="gsBackup()">${L('Enregistrer le fichier','Save the file')}</button></div>`);
}
async function gsBackup(){
  const p=$('gbP').value, f=!!($('gbF')&&$('gbF').checked), b=$('gbGo'); if(p&&p.length<10){ toast(L('10 caractères minimum, ou laissez vide','At least 10 characters, or leave empty')); return; }
  b.disabled=true; b.textContent=L('Préparation…','Preparing…');
  try{ const t=await gsMake(p,f); if(await saveJsonFile(gsName(),t,L('Sauvegarde enregistrée','Backup saved'))){ gsSet(LAST_EXPORT,String(Date.now())); gsClose(); if(state.view==='settings') renderSettings(); return; } }
  catch(e){ toast(L('La sauvegarde a échoué','The backup failed')); }
  b.disabled=false; b.textContent=L('Enregistrer le fichier','Save the file');
}
async function gsOpen(inp){ const f=inp.files&&inp.files[0]; if(!f||!gsAdm()) return; let t=''; try{ t=await f.text(); }catch(e){} inp.value=''; return gsRestore(t); }
async function gsRestore(txt){
  const bad=()=>{ toast(L('Ce fichier n’est pas une sauvegarde de ce site, ou il est abîmé.','This file is not a backup of this site, or it is damaged.')); return false; };
  let d; try{ d=JSON.parse(txt); }catch(e){ return bad(); }
  if(!d||d.app!=='sibelco-tutos') return bad();
  if(d.enc){
    let o=null; const k=siteKey(); if(k) try{ o=JSON.parse(await siteDecrypt(d,k)); }catch(e){}
    while(!o){ const p=await askVal(L('Mot de passe de ce fichier (la clé du site pour une sauvegarde automatique)','Password of this file (the site key for an automatic backup)'),{type:'password'}); if(p===null) return false; try{ o=JSON.parse(await siteDecrypt(d,p)); }catch(e){ toast(L('Mot de passe faux','Wrong password')); } }
    d=o;
  }
  if(!d.data||typeof d.data!=='object'||(d.sha&&d.sha!==await bkSha(d.data))) return bad();
  const data=bkClean(d.data), part=!data[UKEY], n=k=>{ try{ return JSON.parse(data[k]).length; }catch(e){ return 0; } }, nf=Object.keys(d.files||{}).length, dt=fmtD(Date.parse(d.date));   // part : fichier donnees.json (contenu seul, sans les comptes)
  if(!data[KEY]) return bad();
  if(!(await askOk(L(`Sauvegarde du ${dt}\n${n(KEY)} tutos, ${n(FKEY)} fiches${part?'':', '+n(UKEY)+' comptes'}${nf?', '+nf+' fichiers joints':''}\n\nElle remplacera ce qui est sur cet appareil. Une copie de l’état actuel est faite avant : vous pourrez revenir en arrière.`,`Backup from ${dt}\n${n(KEY)} tutorials, ${n(FKEY)} sheets${part?'':', '+n(UKEY)+' accounts'}${nf?', '+nf+' attached files':''}\n\nIt will replace what is on this device. A copy of the current state is made first: you can go back.`)))) return false;
  if(!(await gsApply(data,part))) return false;
  try{ for(const k of Object.keys(d.files||{})){ const v=d.files[k]; if(!/^[\w.:-]{1,150}$/.test(k)||!v) continue; await idbPut(k,typeof v.str==='string'?v.str:v.name?new File([gsBlob(v.b64,v.type)],v.name,{type:v.type}):gsBlob(v.b64,v.type)); } }
  catch(e){ await askOk(L('Les textes sont restaurés, mais certains fichiers joints n’ont pas pu être remis.','Texts are restored, but some attached files could not be put back.')); }
  if(!part) try{ localStorage.removeItem(SESS); }catch(e){}
  location.reload(); return true;
}
async function gsApply(data,part){
  let c=false; try{ c=await bkDated('avant'); }catch(e){}
  if(!c&&!(await askOk(L('La copie de l’état actuel n’a pas pu être faite. Continuer sans possibilité de retour ?','The copy of the current state could not be made. Continue with no way back?')))) return false;
  if(!bkWrite(data,part)){ toast(L('Pas assez de place : rien n’a été changé.','Not enough space: nothing was changed.')); return false; }
  bkOff=true; return true;
}
async function gsBack(k){
  let c=null; try{ c=await bkGet(k); }catch(e){}
  if(!c||!c.data||(c.sha&&c.sha!==await bkSha(c.data))){ toast(L('Cette copie est abîmée, choisissez-en une autre.','This copy is damaged, pick another one.')); return; }
  if(!(await askOk(L(`Revenir à l’état du ${fmtD(c.ts)} ?\n\nLe contenu et les comptes de cet appareil redeviennent ceux de cette date. L’état actuel est gardé dans la liste.`,`Go back to ${fmtD(c.ts)}?\n\nThis device’s content and accounts return to that date. The current state is kept in the list.`)))) return;
  if(await gsApply(bkClean(c.data))) location.reload();
}
async function gsCopyNow(){ try{ if(await bkDated('main')){ toast(L('Copie faite','Copy made')); gsCopies(); return; } }catch(e){} toast(L('La copie a échoué','The copy failed')); }
function gsBackupHTML(){
  return `<div class="row" style="margin-top:14px"><button class="primary" onclick="gsBackupDlg()">${L('Sauvegarder dans un fichier','Back up to a file')}</button><button onclick="$('gsimp').click()">${L('Restaurer un fichier','Restore a file')}</button><input id="gsimp" type="file" accept="application/json,.json" class="hidden" onchange="gsOpen(this)"></div>
   <h3>${L('Sauvegarde automatique','Automatic backup')}</h3>${window.showDirectoryPicker?`<p class="meta">${L('Choisissez une fois un dossier de l’entreprise (OneDrive ou Teams synchronisé). Un fichier y est déposé chaque jour où vous utilisez le site sur ce PC. Les PDF et vidéos n’y sont pas.','Pick a company folder once (synced OneDrive or Teams). A file is saved there each day you use the site on this PC. PDFs and videos are not included.')}</p><div class="row" id="gsdir"></div>`:`<p class="meta">${L('Disponible sur ordinateur avec Chrome ou Edge.','Available on a computer with Chrome or Edge.')}</p>`}
   <h3>${L('Revenir en arrière','Go back in time')}</h3><p class="meta">${L('Copies gardées dans ce navigateur : une par jour d’utilisation, et une avant chaque restauration ou mise à jour du contenu.','Copies kept in this browser: one per day of use, and one before each restore or content update.')}</p><ul class="gsl" id="gscop"></ul><button onclick="gsCopyNow()">${L('Faire une copie maintenant','Make a copy now')}</button>`;
}
async function gsCopies(){
  if(!$('gscop')) return; let h='';
  try{ const keys=(await bkKeys()).filter(k=>String(k).startsWith('copie:')).sort().reverse(), w={jour:L('Début de journée','Start of day'),main:L('Faite à la main','Made by hand'),avant:L('Avant une restauration ou une mise à jour','Before a restore or an update')};
    for(const k of keys){ const c=await bkGet(k); if(!c) continue; const n=c.n||{};
      h+=`<li><div><b>${esc(fmtD(c.ts))}</b><span>${w[c.why]||''} · ${n.t||0} ${L('tutos','tutorials')}, ${n.f||0} ${L('fiches','sheets')}, ${n.u||0} ${L('comptes','accounts')}</span></div><button onclick="gsBack('${esc(k)}')">${L('Revenir à cette copie','Go back to this copy')}</button></li>`; } }catch(e){}
  if($('gscop')) $('gscop').innerHTML=h||`<li><div><span>${L('Aucune copie pour l’instant.','No copy yet.')}</span></div></li>`;
}
/* dossier automatique (Chrome / Edge sur ordinateur) */
async function gsDir(){ let h=null; try{ h=await bkGet('dossier'); }catch(e){} const b=$('gsdir'); if(!b) return;
  b.innerHTML=h?`<span>${L('Dossier','Folder')} : <b>${esc(h.name)}</b>. ${L('Dernier fichier','Last file')} : ${gsAgo(+gsLs('sibelco_dir_last'))}.</span><button onclick="gsDirRun(true)">${L('Sauvegarder maintenant','Back up now')}</button><button onclick="gsDirOff()">${L('Arrêter','Stop')}</button>`:`<button onclick="gsDirPick()">${L('Choisir le dossier','Choose the folder')}</button>`;
}
async function gsDirPick(){ try{ const h=await showDirectoryPicker({id:'sauvegarde',mode:'readwrite'}); await bkPut(h,'dossier'); await gsDirRun(true); }catch(e){ if(!e||e.name!=='AbortError') toast(L('Ce dossier ne peut pas être utilisé','This folder cannot be used')); } }
async function gsDirOff(){ try{ await bkDel('dossier'); }catch(e){} gsDir(); }
async function gsDirRun(ask){
  let h=null; try{ h=await bkGet('dossier'); }catch(e){} if(!h) return false;
  try{
    let p=await h.queryPermission({mode:'readwrite'}); if(p!=='granted'&&ask) p=await h.requestPermission({mode:'readwrite'}); if(p!=='granted') return 'ask';
    const t=await gsMake(siteKey()||'',false), fh=await h.getFileHandle(gsName(),{create:true}), w=await fh.createWritable(); await w.write(t); await w.close();
    gsSet('sibelco_dir_last',String(Date.now())); gsSet(LAST_EXPORT,String(Date.now())); if(ask) toast(L('Sauvegarde déposée dans le dossier','Backup saved in the folder')); gsDir(); return true;
  }catch(e){ toast(L('La sauvegarde automatique a échoué : dossier introuvable ou bloqué','The automatic backup failed: folder missing or blocked')); return false; }
}
function gsBar(txt,btn,fn){ if(document.querySelector('.gsbar')) return; const b=document.createElement('div'); b.className='updbar noprint gsbar'; b.setAttribute('role','status'); b.innerHTML=`<span>${esc(txt)}</span><button class="primary small">${esc(btn)}</button><button class="small">${L('Plus tard','Later')}</button>`; const x=b.querySelectorAll('button'); x[0].onclick=()=>{ b.remove(); fn(); }; x[1].onclick=()=>b.remove(); document.body.appendChild(b); }
// après la connexion d'un référent ou d'un administrateur : sauvegarde du jour, ou rappel (une fois par semaine au plus)
async function gsLogin(){
  if(!gsAdm()||document.body.classList.contains('nolog')) return;
  const j=t=>new Date(t).toLocaleDateString('sv'), last=+gsLs('sibelco_dir_last')||0;
  if(j(last)!==j(Date.now())){ const r=await gsDirRun(false); if(r===true) return; if(r==='ask') return gsBar(L('La sauvegarde automatique attend votre accord.','The automatic backup needs your approval.'),L('Autoriser','Allow'),()=>gsDirRun(true)); }
  const le=+gsLs(LAST_EXPORT)||0, rp=+gsLs('sibelco_bk_rappel')||0;
  if(Date.now()-le>14*864e5&&Date.now()-rp>7*864e5){ gsSet('sibelco_bk_rappel',String(Date.now())); gsBar(L('Dernière sauvegarde en fichier : ','Last backup file: ')+gsAgo(le)+'.',L('Sauvegarder','Back up'),gsBackupDlg); }
}
{ const en=window.enter; window.enter=function(){ const r=en.apply(this,arguments); setTimeout(()=>gsLogin().catch(()=>{}),4000); return r; }; }

/* ---------- PUBLIER ---------- */
function gsRepo(){ const c=siteCfg(); if(c.repo) return c.repo; const m=/^([\w-]+)\.github\.io$/i.exec(location.hostname), p=location.pathname.split('/')[1]; return m&&p?`https://github.com/${m[1]}/${p}`:'https://github.com/Gautier02400/Application-Maintenance'; }
function gsPublier(){
  const d=gsDiff(), t=+gsLs(PUB_T)||0, r=gsRepo();
  return `<div class="panel"><h3>${d.never?L('Première publication depuis cet appareil','First publication from this device'):d.n?L(gsN(d.n,'changement pas encore publié','changements pas encore publiés'),gsN(d.n,'change not published yet','changes not published yet')):L('Rien de nouveau à publier','Nothing new to publish')}</h3>
    ${d.l.length?`<ul class="gsch">${d.l.map(x=>`<li><b>${esc(x.k)}</b> ${x.names.length?esc(x.names.slice(0,6).join(', '))+(x.names.length>6?'…':''):gsN(x.t,L('changement','change'),L('changements','changes'))}</li>`).join('')}</ul>`:''}
    <p class="meta">${L('Ce que vous modifiez reste sur cet appareil tant que vous ne l’avez pas publié. Les comptes et mots de passe des personnes ne sont jamais publiés.','What you edit stays on this device until you publish it. People’s accounts and passwords are never published.')}</p></div>
   <ol class="gssteps">
    <li class="panel"><h3>${L('Préparer le fichier','Prepare the file')}</h3><p>${L('Enregistrez <b>donnees.json</b> sur le Bureau, sans changer son nom.','Save <b>donnees.json</b> on the Desktop without renaming it.')}${t?` <span class="meta">${L('Dernier préparé','Last prepared')} : ${fmtD(t)}</span>`:''}</p><button class="primary" onclick="siteExport()">${L('Préparer donnees.json','Prepare donnees.json')}</button></li>
    <li class="panel"><h3>${L('Le déposer en ligne','Put it online')}</h3><p>${L('La page GitHub s’ouvre. Connectez-vous avec le compte qui gère le site, faites glisser donnees.json dans le cadre, puis cliquez sur le bouton vert <b>Commit changes</b>.','The GitHub page opens. Sign in with the account that manages the site, drag donnees.json into the frame, then click the green <b>Commit changes</b> button.')}</p><a class="btn" href="${esc(r)}/upload/main" target="_blank" rel="noopener noreferrer">${L('Ouvrir la page de dépôt','Open the upload page')}</a></li>
    <li class="panel"><h3>${L('Vérifier','Check')}</h3><p>${L('Le site met 2 à 10 minutes à se mettre à jour. Les autres appareils prennent ensuite le nouveau contenu à leur prochaine ouverture.','The site takes 2 to 10 minutes to update. Other devices then get the new content next time they open it.')}</p><button onclick="gsVerif()">${L('Vérifier si c’est en ligne','Check whether it is online')}</button> <span id="gsver" role="status"></span></li></ol>
   <details class="panel"><summary>${L('Le site a changé d’adresse sur GitHub','The site has moved on GitHub')}</summary><label for="gsrepo">${L('Adresse du dépôt','Repository address')}</label><div class="row"><input id="gsrepo" value="${esc(r)}" style="flex:1"><button onclick="gsRepoSave()">${L('Enregistrer','Save')}</button></div></details>`;
}
function gsRepoSave(){ const v=$('gsrepo').value.trim().replace(/\/+$/,''); if(v&&!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(v)){ toast(L('Adresse attendue : https://github.com/compte/nom-du-site','Expected: https://github.com/account/site-name')); return; } siteSet({repo:v}); renderSettings(); toast(L('Enregistré','Saved')); }
async function gsVerif(){
  const s=$('gsver'); s.className=''; s.textContent=L('Vérification…','Checking…'); const on=await shOnline(), me=gsLs(SH_HASH);
  s.className=on&&on===me?'stok':'stko';
  s.textContent=!on?L('Pas de connexion, réessayez.','No connection, try again.'):!me?L('Préparez d’abord le fichier (étape 1).','Prepare the file first (step 1).'):on===me?L('C’est en ligne.','It is online.'):shSeen().includes(on)?L('Pas encore : le site montre toujours l’ancien contenu. Attendez quelques minutes, puis vérifiez que l’étape 2 a bien été faite.','Not yet: the site still shows the old content. Wait a few minutes, then check that step 2 was done.'):L('Quelqu’un d’autre a publié. Rechargez la page pour reprendre ses changements, puis recommencez à l’étape 1.','Someone else has published. Reload the page to get their changes, then start again at step 1.');
}

/* ---------- SÉCURITÉ : données personnelles, vidage ---------- */
function gsPeople(){ const m={}, d=dirGet(); users.forEach(u=>{ if(u.id!=='admin') m[u.id]=u.name; }); Object.keys(d).forEach(i=>{ if(!m[i]&&i!=='admin') m[i]=(d[i]&&d[i].name)||i; }); return m; }
function gsPart(){ const m=gsPeople(), k=Object.keys(m); return !k.length?'':`<div class="panel"><h3>${L('Une personne quitte l’entreprise','A person leaves the company')}</h3>
   <p class="meta">${L('« Supprimer » retire le compte, l’annuaire et les scores. Ici, son nom est aussi retiré de l’historique, des remarques et des tutos.','“Delete” removes the account, directory profile and scores. Here, their name is also removed from the history, remarks and tutorials.')}</p>
   <div class="row"><select id="gspers" aria-label="${L('Personne','Person')}" style="flex:1;min-width:180px"><option value="">${L('Choisir…','Choose…')}</option>${k.map(i=>`<option value="${esc(i)}">${esc(m[i])} (${esc(i)})</option>`).join('')}</select><button class="danger" onclick="gsErase()">${L('Effacer toutes ses données','Erase all their data')}</button></div></div>`; }
function gsKeepHTML(){ const c=siteCfg(); return `<label for="gskeep">${L('Durée de conservation','How long to keep it')}</label><select id="gskeep" onchange="gsKeep(this)">${[[0,L('Sans limite','No limit')],[6,L('6 mois','6 months')],[12,L('1 an','1 year')],[24,L('2 ans','2 years')]].map(([v,t])=>`<option value="${v}" ${v===(+c.keepLog||0)?'selected':''}>${t}</option>`).join('')}</select>`; }
function gsSecu(){
  return `<div class="panel"><h3>${L('Données personnelles','Personal data')}</h3>
   <p>${L('Le site garde, pour chaque personne : nom, identifiant, classe, mot de passe (sous forme illisible), scores des jeux, interventions terminées et, si elle l’a accepté, sa fiche d’annuaire (photo, poste, e-mail, téléphone). L’annuaire est publié avec le contenu du site, sur GitHub, protégé par la clé.','For each person the site keeps: name, login, class, password (in unreadable form), game scores, completed jobs and, if they agreed, their directory profile (photo, job, e-mail, phone). The directory is published with the site content, on GitHub, protected by the key.')}</p></div>
  <div class="panel"><h3>${L('Donner, prêter ou jeter cet appareil','Giving away, lending or discarding this device')}</h3><p>${L('Efface de ce navigateur tout le contenu du site : comptes, clé, tutos, copies. Le site en ligne n’est pas touché.','Erases all site content from this browser: accounts, key, tutorials, copies. The online site is not affected.')}</p><button class="danger" onclick="gsWipe()">${L('Vider cet appareil','Wipe this device')}</button></div>
  <div class="panel"><h3>${L('Ce que ces protections ne font pas','What these protections do not do')}</h3><p>${L('Le site n’a pas de serveur : les classes et les mots de passe organisent le travail, mais une personne qui a accès à un PC et qui s’y connaît en informatique peut lire ce que le navigateur contient. N’y mettez ni secret de fabrication, ni mot de passe, ni donnée de santé. Verrouillez les PC (Windows + L).','The site has no server: classes and passwords organise the work, but someone with IT skills and access to a PC can read what the browser contains. Do not store trade secrets, passwords or health data in it. Lock PCs (Windows + L).')}</p></div>`;
}
// efface une personne : compte, annuaire, scores ; hist = vrai : son nom est aussi retiré de l'historique, des remarques et des tutos
function gsPurge(id,hist){
  const u=users.find(x=>x.id===id), d=dirGet(), nm=(u&&u.name)||(d[id]&&d[id].name)||id;
  users=users.filter(x=>x.id!==id); saveUsers(); if(d[id]){ delete d[id]; dirSave(d); }
  const g=gScores(); if(g[id]){ delete g[id]; gsSet(GSKEY,JSON.stringify(g)); }
  const g2=g2All(); Object.keys(g2).forEach(k=>{ if(g2[k]) delete g2[k][id]; }); gsSet(G2KEY,JSON.stringify(g2));
  if(!hist) return;
  const an=L('Personne effacée','Erased person'), hit=v=>!!v&&(v===nm||v===id);
  gsSet(LOGKEY,JSON.stringify(logAll().map(r=>hit(r.by)?Object.assign(r,{by:an}):r)));
  const rm=rmAll(); Object.keys(rm).forEach(k=>{ if(Array.isArray(rm[k])) rm[k].forEach(r=>{ if(r&&hit(r.by)) r.by=an; }); }); rmSave(rm);
  let ch=false; tutos.forEach(t=>{ if(hit(t.author)){ t.author=''; ch=true; } if(hit(t.validatedBy)){ t.validatedBy=an; ch=true; } }); if(ch) save();
}
async function gsErase(){
  const id=$('gspers').value; if(!id||!isAdmin()) return; const nm=gsPeople()[id];
  if(id===settings.id){ toast(L('Vous ne pouvez pas effacer votre propre compte','You cannot erase your own account')); return; }
  if(!(await askOk(L(`Effacer toutes les données de ${nm} ?\n\nCompte, annuaire et scores sont supprimés. Son nom est retiré de l’historique, des remarques et des tutos. Les copies datées de cet appareil sont aussi supprimées, car elles contiennent ces données. C’est définitif.\n\nEnsuite : publiez, et supprimez les anciens fichiers de sauvegarde.`,`Erase all of ${nm}’s data?\n\nAccount, directory and scores are deleted. Their name is removed from the history, remarks and tutorials. This device’s dated copies are deleted too, as they contain this data. This is permanent.\n\nThen: publish, and delete old backup files.`)))) return;
  gsPurge(id,true); try{ for(const k of await bkKeys()) if(String(k).startsWith('copie:')) await bkDel(k); await bkNow(); }catch(e){} renderSettings(); toast(L('Données effacées de cet appareil','Data erased from this device'));
}
const gsOld=m=>{ const lim=Date.now()-m*30.5*864e5; return m?logAll().filter(r=>r.at<lim).length:0; };
async function gsKeep(s){ const m=+s.value, n=gsOld(m); if(n&&!(await askOk(L(`${gsN(n,'intervention plus ancienne sera effacée','interventions plus anciennes seront effacées')} de cet appareil. Continuer ?`,`${gsN(n,'older job','older jobs')} will be erased from this device. Continue?`)))){ renderSettings(); return; } siteSet({keepLog:m}); gsTrim(); renderSettings(); }
function gsTrim(){ const m=+siteCfg().keepLog||0; if(!gsOld(m)) return; const lim=Date.now()-m*30.5*864e5; gsSet(LOGKEY,JSON.stringify(logAll().filter(r=>r.at>=lim))); }
setTimeout(gsTrim,5000);
async function gsWipe(){
  const v=await askVal(L('Tout sera effacé de ce navigateur, sans retour possible. Faites une sauvegarde avant si besoin. Pour confirmer, écrivez EFFACER :','Everything will be erased from this browser, with no way back. Make a backup first if needed. To confirm, type ERASE:'),{ok:L('Tout effacer','Erase all')});
  if(v===null) return; if(!/^(EFFACER|ERASE)$/i.test(v.trim())){ toast(L('Rien n’a été effacé','Nothing was erased')); return; }
  bkOff=true; clearTimeout(bkTimer);
  try{ Object.keys(localStorage).filter(k=>/^sib/.test(k)).forEach(k=>localStorage.removeItem(k)); sessionStorage.clear(); }catch(e){}
  await Promise.all(['sibelco_backup','sibelco_files'].map(n=>new Promise(ok=>{ const r=indexedDB.deleteDatabase(n); r.onsuccess=r.onerror=r.onblocked=()=>ok(); })));
  try{ for(const k of await caches.keys()) await caches.delete(k); for(const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }catch(e){}
  location.reload();
}

/* ---------- GUIDE DE PASSATION ---------- */
function gsGuide(){
  const c=siteCfg(), r=gsRepo(), u=appBase()||L('à renseigner dans le générateur de QR codes','to be entered in the QR code generator');
  const li=a=>a.map(x=>`<li>${x}</li>`).join('');
  return `<article class="panel gsguide"><button class="noprint" onclick="gsGo('etat')">${esc(T('back'))}</button><button class="noprint gsprint" onclick="window.print()">${L('Imprimer','Print')}</button>
  <h2>${L('Guide du site','Site guide')}</h2><p>${L('Pour la personne qui s’occupe du site. Aucune connaissance en informatique n’est nécessaire : tout se fait dans les Paramètres.','For the person in charge of the site. No IT knowledge is needed: everything is done in the Settings.')}</p>
  <table><tr><th>${L('Adresse du site','Site address')}</th><td>${esc(u)}</td></tr><tr><th>${L('Endroit où il est rangé','Where it is stored')}</th><td>${esc(r)}</td></tr><tr><th>${L('Personne à contacter','Contact person')}</th><td>${esc(c.ctName||L('à renseigner','to be filled in'))}${c.ctWay?' · '+esc(c.ctWay):''}</td></tr></table>
  <h3>${L('Au quotidien','Day to day')}</h3><ul>${li([L('<b>Modifier</b> : ouvrez la page à changer, bouton « Modifier » ou « Ajouter ». Vous pouvez toujours revenir en arrière dans Sauvegardes.','<b>Edit</b>: open the page to change, “Edit” or “Add” button. You can always go back in Backups.'),L('<b>Publier</b> : tant que ce n’est pas publié, vous seul voyez le changement. Suivez les 3 étapes de l’onglet Publier.','<b>Publish</b>: until published, only you see the change. Follow the 3 steps in the Publish tab.'),L('<b>Regarder l’onglet « À faire »</b> une fois par semaine : il dit ce qui manque.','<b>Check the “To do” tab</b> once a week: it says what is missing.'),L('<b>Une seule personne publie à la fois.</b> Avant de modifier, rechargez la page pour partir du dernier contenu.','<b>Only one person publishes at a time.</b> Before editing, reload the page to start from the latest content.')])}</ul>
  <h3>${L('Le jour de la passation','Handover day')}</h3><ol>${li([L('Créez un compte de classe 4 au nom de la personne qui reprend le site (Utilisateurs).','Create a class 4 account in the name of the person taking over (Users).'),L('Faites une sauvegarde en fichier sur chaque PC où des comptes ont été créés, et rangez les fichiers dans un dossier de l’entreprise.','Make a backup file on each PC where accounts were created, and store the files in a company folder.'),L('Créez un compte GitHub avec une adresse e-mail de service de l’entreprise, pas celle d’une personne. Activez la double authentification.','Create a GitHub account with a company shared e-mail address, not a personal one. Turn on two-factor authentication.'),L('Le propriétaire actuel transfère le site : sur GitHub, Settings, tout en bas « Transfer ownership ». <b>L’adresse du site change</b>, et chaque PC repart à vide sur la nouvelle adresse.','The current owner transfers the site: on GitHub, Settings, at the very bottom “Transfer ownership”. <b>The site address changes</b>, and each PC starts empty at the new address.'),L('Sur la nouvelle adresse : saisissez la clé du site, restaurez la sauvegarde de chaque PC, puis réimprimez les QR codes.','At the new address: enter the site key, restore each PC’s backup, then reprint the QR codes.'),L('Changez le mot de passe du compte « admin » et la clé du site, puis publiez. Donnez la nouvelle clé de vive voix ou par Teams.','Change the “admin” password and the site key, then publish. Give out the new key in person or via Teams.'),L('Activez la sauvegarde automatique sur le PC de la personne qui reprend (Sauvegardes).','Turn on automatic backup on the new manager’s PC (Backups).')])}</ol>
  <h3>${L('En cas de problème','If something goes wrong')}</h3><table>${[[L('Un tuto a disparu ou a été abîmé','A tutorial disappeared or was damaged'),L('Sauvegardes, « Revenir à cette copie », choisissez la veille.','Backups, “Go back to this copy”, pick the day before.')],[L('Quelqu’un a oublié son mot de passe','Someone forgot their password'),L('Utilisateurs, bouton « Mot de passe » à côté de son nom. Il faudra en choisir un nouveau à la connexion.','Users, “Password” button next to their name. A new one must be chosen at login.')],[L('Le mot de passe « admin » est perdu','The “admin” password is lost'),L('Une autre personne de classe 4 en met un nouveau (Utilisateurs), puis publie.','Another class 4 person sets a new one (Users), then publishes.')],[L('La clé du site est perdue','The site key is lost'),L('Sur un PC où le contenu est complet : Sécurité, saisissez une nouvelle clé, publiez, donnez-la à tous.','On a PC with complete content: Security, enter a new key, publish, give it to everyone.')],[L('Le PC est en panne ou volé','The PC is broken or stolen'),L('Sur un autre PC, restaurez le dernier fichier. En cas de vol, changez la clé et les mots de passe.','On another PC, restore the latest file. If stolen, change the key and the passwords.')],[L('Le site ne s’affiche plus','The site no longer shows'),L('Rechargez avec Ctrl + F5. Si rien ne change, prévenez la personne à contacter.','Reload with Ctrl + F5. If nothing changes, tell the contact person.')]].map(x=>`<tr><th>${x[0]}</th><td>${x[1]}</td></tr>`).join('')}</table>
  <h3>${L('À ne jamais faire','Never do this')}</h3><ul>${li([L('Écrire un mot de passe ou la clé du site dans un tuto, un PowerPoint ou un e-mail.','Write a password or the site key in a tutorial, a PowerPoint or an e-mail.'),L('Vider les données du navigateur sans avoir fait une sauvegarde en fichier.','Clear the browser data without a backup file.'),L('Renommer ou supprimer des fichiers sur GitHub, à part remplacer donnees.json.','Rename or delete files on GitHub, other than replacing donnees.json.')])}</ul></article>`;
}

/* ---------- mise en onglets ---------- */
{ const rs=renderSettings; renderSettings=function(){
  const r=rs.apply(this,arguments), app=$('app'); if(!gsAdm()||!app) return r;
  const tabs=gsTabs(), w={userpanel:'users',valpanel:'tutos',logpanel:'tutos',safepanel:'sauv',secpanel:'secu'}, n=gsChecks().filter(x=>!x[0]).length;
  if(GST!=='guide'&&!tabs.some(t=>t[0]===GST)) GST='compte';   // guide : ouvert depuis « À faire »
  const box=document.createElement('div'), nav=document.createElement('nav'), m=document.createElement('div'); box.className='gswrap'; nav.className='gsnav noprint'; m.className='gsmain'; nav.setAttribute('aria-label',L('Paramètres','Settings'));
  nav.innerHTML=tabs.map(([k,t])=>`<button ${k===GST?'aria-current="page"':''} onclick="gsGo('${k}')">${t}${k==='etat'&&n?` <span class="gsnb">${n}</span>`:''}</button>`).join('');
  [...app.querySelectorAll(':scope > .panel')].forEach(p=>{ if((w[p.id]||'compte')===GST) m.appendChild(p); else p.remove(); });
  box.append(nav,m); app.appendChild(box);
  const add={etat:gsEtat,textes:gsTextes,publier:gsPublier,secu:gsSecu,guide:gsGuide}[GST]; if(add) m.insertAdjacentHTML('beforeend',add());
  if(GST==='sauv'){ gsCopies(); gsDir(); }
  if(GST==='users'&&isAdmin()) m.insertAdjacentHTML('beforeend',gsPart());
  if(GST==='tutos'&&isAdmin()&&$('logpanel')) $('logpanel').insertAdjacentHTML('beforeend',gsKeepHTML());
  const cur=nav.querySelector('[aria-current]'); if(cur) nav.scrollLeft=cur.offsetLeft-60;
  return r; }; }
{ const a=avMenu; avMenu=function(){ const r=a.apply(this,arguments), m=$('avMenu'); if(m&&gsAdm()){ const s=[...m.querySelectorAll('button')].find(b=>/'settings'/.test(b.getAttribute('onclick')||'')); if(s){ s.setAttribute('onclick',"avClose();gsGo('compte')"); } } return r; }; }
