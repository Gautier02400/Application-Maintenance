/* ============================================================================
   depannage.js : PAGE « DÉPANNAGE » (menu > Dépannage)
   ----------------------------------------------------------------------------
   On part du problème vu sur la machine, et on trouve les causes possibles, dans l'ordre où les vérifier.
   Tout se modifie dans l'appli (classes 3 et 4) : boutons « Ajouter une panne » et « Modifier ».
   Une panne = { id, title, machine, loto, status, by, at, causes:[{c,v,f,t}] }
     c = cause possible     v = ce qu'on vérifie     f = ce qu'on fait     t = id du tuto lié (facultatif)
     loto = vrai : rappel de consignation en haut de la fiche.
     status : 'valide' (relue par un référent, avec nom et date) ou '' (à valider).
   Les pannes sont gardées dans DPKEY : comprises dans les sauvegardes et dans donnees.json (Paramètres > Publier).
   Les exemples de départ (DP_SEED) sont généraux : à corriger avec les vraies pannes de l'atelier.
   ============================================================================ */
const DPKEY='sibelco_pannes_v1';
const DP_SEED=[
 {id:'p1',title:'Le trieur n’éjecte plus',title_en:'The sorter no longer ejects',machine:'Tous trieurs',loto:true,causes:[
  {c:'Pas assez d’air comprimé',v:'Lire le manomètre d’arrivée d’air et comparer à la valeur habituelle.',f:'Vérifier que la vanne d’air est ouverte. Si la pression reste basse, prévenir le référent.',t:'tpneu'},
  {c:'Éjection arrêtée ou alarme en cours',v:'Regarder l’écran : message d’alarme, mode de marche, éjection activée.',f:'Noter le message exact avant de l’acquitter. S’il revient, prévenir le référent.',t:''},
  {c:'Vannes ou buses en défaut',v:'Lancer le test d’éjection, capots fermés, et écouter si toutes les vannes claquent.',f:'Repérer les vannes muettes, puis suivre le tuto.',t:'t3'}]},
 {id:'p2',title:'Le trieur éjecte trop de bon verre',title_en:'The sorter ejects too much good glass',machine:'Tous trieurs',loto:true,causes:[
  {c:'Vitres ou caméras sales',v:'Regarder l’image à l’écran : traces, bandes sombres, poussière.',f:'Nettoyer la zone optique.',t:'t2'},
  {c:'Trop de matière d’un coup',v:'Regarder la couche de verre : les morceaux se chevauchent.',f:'Faire baisser le débit d’alimentation par le poste de conduite.',t:''},
  {c:'Mauvais programme de tri',v:'Comparer le programme affiché avec le produit en cours.',f:'Demander au référent avant de changer de programme.',t:''},
  {c:'Calibration à refaire',v:'Vérifier la date de la dernière calibration.',f:'Refaire la calibration, une fois la zone optique propre.',t:'t4'}]},
 {id:'p3',title:'Il reste des impuretés dans le verre trié',title_en:'Impurities remain in the sorted glass',machine:'Tous trieurs',loto:true,causes:[
  {c:'Vitres ou caméras sales',v:'Regarder l’image à l’écran.',f:'Nettoyer la zone optique.',t:'t2'},
  {c:'Buses bouchées',v:'Lancer le test d’éjection, capots fermés. Regarder si les impuretés passent toujours au même endroit.',f:'Nettoyer ou remplacer les buses.',t:'t3'},
  {c:'Pression d’air trop faible',v:'Lire le manomètre pendant que la machine trie.',f:'Suivre la vérification pneumatique.',t:'tpneu'},
  {c:'Trop de matière d’un coup',v:'Regarder si les morceaux se chevauchent.',f:'Faire baisser le débit d’alimentation.',t:''}]},
 {id:'p4',title:'L’image est sombre, floue ou avec des bandes',title_en:'The image is dark, blurred or striped',machine:'Tous trieurs',loto:true,causes:[
  {c:'Poussière ou buée sur les vitres',v:'Regarder si la bande reste toujours au même endroit sur l’image.',f:'Nettoyer les vitres. Ne pas souffler à l’air comprimé.',t:'t2'},
  {c:'Éclairage affaibli ou en panne',v:'Regarder à l’écran si une partie de l’éclairage est en défaut.',f:'Prévenir le référent : ne pas regarder l’éclairage directement.',t:''},
  {c:'Calibration à refaire',v:'L’image reste mauvaise après le nettoyage.',f:'Refaire la calibration.',t:'t4'}]},
 {id:'p5',title:'La pression d’air baisse',title_en:'Air pressure is dropping',machine:'Tous trieurs',loto:true,causes:[
  {c:'Problème sur le réseau d’air',v:'Demander si d’autres machines manquent d’air aussi.',f:'Prévenir la personne qui s’occupe du compresseur.',t:''},
  {c:'Fuite',v:'Écouter les sifflements, machine à l’arrêt et sous pression.',f:'Repérer la fuite sans y mettre la main, puis consigner avant de réparer.',t:'tpneu'},
  {c:'Filtre à air encrassé',v:'Regarder la cuve du filtre : eau, huile, saleté.',f:'Purger ou remplacer la cartouche.',t:'tpneu'}]},
 {id:'p6',title:'Le verre n’arrive plus ou arrive mal réparti',title_en:'Glass no longer arrives or is badly spread',machine:'Tous trieurs',loto:true,causes:[
  {c:'Machine en amont arrêtée',v:'Demander au poste de conduite. Regarder le flowsheet pour savoir d’où vient le verre.',f:'Attendre le redémarrage de la ligne.',t:''},
  {c:'Bourrage dans la trémie ou la goulotte',v:'Regarder depuis l’extérieur, sans ouvrir ni passer la main.',f:'Consigner la machine avant de retirer la matière.',t:'t1'},
  {c:'Vibreur arrêté ou mal réglé',v:'Regarder et écouter : le vibreur doit vibrer de façon régulière.',f:'Noter le réglage affiché et prévenir le référent.',t:''}]},
 {id:'p7',title:'La machine ne redémarre pas',title_en:'The machine will not restart',machine:'Tous trieurs',loto:true,causes:[
  {c:'Quelqu’un travaille sur la machine',v:'Chercher un cadenas ou une étiquette de consignation.',f:'Ne jamais retirer le cadenas d’une autre personne.',t:'t1'},
  {c:'Arrêt d’urgence enclenché',v:'Faire le tour des boutons d’arrêt d’urgence.',f:'Comprendre pourquoi il a été enclenché avant de le réarmer.',t:''},
  {c:'Porte ou capot mal fermé',v:'Vérifier chaque protection et le message à l’écran.',f:'Bien refermer. Ne jamais neutraliser une sécurité.',t:''},
  {c:'Alarme non acquittée',v:'Lire la liste des alarmes à l’écran.',f:'Noter le message, corriger la cause, puis acquitter.',t:''}]}
];
const DP={items:null,q:'',m:'',ed:null};

/* ---------- données ---------- */
SH_ARR.push(DPKEY); BK_KEYS.push(DPKEY); LS_NAMES[DPKEY]=['Pannes','Faults'];
function dpItems(){
  if(DP.items) return DP.items;
  let a=null; try{ a=JSON.parse(localStorage.getItem(DPKEY)); }catch(e){}
  return DP.items=Array.isArray(a)?a.filter(x=>x&&safeId(x.id)):JSON.parse(JSON.stringify(DP_SEED));
}
function dpSave(){ try{ localStorage.setItem(DPKEY,JSON.stringify(DP.items)); return true; }catch(e){ toast(T('storage_full')); return false; } }
const dpT=p=>(lang==='en'&&p.title_en)||p.title||'';
const dpSeen=p=>canEditTutos()||!siteCfg().onlyValid||p.status==='valide';   // même règle que pour les tutos
const dpList=()=>dpItems().filter(dpSeen);
const dpText=p=>[p.title,p.title_en,p.machine,...(p.causes||[]).flatMap(c=>[c.c,c.v,c.f])].join(' ');
const dpHit=(p,q)=>{ const n=gNorm(dpText(p)).replace(/’/g,"'"); return gNorm(q).replace(/’/g,"'").split(/\s+/).filter(Boolean).every(w=>n.includes(w)); };

/* ---------- liste des pannes ---------- */
function renderDepan(){
  state.section='depan'; state.view='depan'; state.id=null; $('filters').classList.add('hidden'); buildNav();
  const ms=[...new Set(dpList().map(p=>p.machine).filter(Boolean))].sort(); if(!ms.includes(DP.m)) DP.m='';
  $('app').innerHTML=`<div class="row noprint"><h2>${esc(T('nav_dep'))}</h2>${canEditTutos()?`<button class="primary" onclick="dpEdit('')">${L('Ajouter une panne','Add a fault')}</button>`:''}</div>
   <div class="dpfind noprint"><label for="dpQ">${L('Que se passe-t-il sur la machine ?','What is happening on the machine?')}</label>
    <div class="dpf"><input id="dpQ" type="search" autocomplete="off" value="${esc(DP.q)}" placeholder="${esc(L('Exemple : n’éjecte plus, image, pression','Example: ejects, image, pressure'))}" oninput="DP.q=this.value;dpRows()">
    ${ms.length>1?`<select aria-label="${L('Machine','Machine')}" onchange="DP.m=this.value;dpRows()"><option value="">${L('Toutes les machines','All machines')}</option>${ms.map(m=>`<option value="${esc(m)}" ${m===DP.m?'selected':''}>${esc(machineL(m))}</option>`).join('')}</select>`:''}</div></div>
   <div id="dpBox"></div>${dpHelp()}`;
  dpRows(); window.scrollTo(0,0); histPush();
}
function dpRows(){
  const b=$('dpBox'); if(!b) return;
  const l=dpList().filter(p=>(!DP.m||p.machine===DP.m)&&dpHit(p,DP.q));
  b.innerHTML=l.length?`<ul class="dplist">${l.map(p=>`<li><button onclick="openPanne('${p.id}')"><b>${esc(dpT(p))}</b><span>${esc(machineL(p.machine||''))}${p.machine?' · ':''}${L((p.causes||[]).length+' cause'+((p.causes||[]).length>1?'s':'')+' à vérifier',(p.causes||[]).length+' cause'+((p.causes||[]).length>1?'s':'')+' to check')}${p.status!=='valide'?' · '+L('à valider','to validate'):''}</span></button></li>`).join('')}</ul>`
   :`<p class="dpnone">${dpList().length?L('Aucune panne ne correspond. Essayez un autre mot.','No fault matches. Try another word.'):L('Aucune panne pour le moment.','No fault yet.')}</p>`;
}
function dpHelp(){
  const c=siteCfg(), who=c.ctName?esc(c.ctName)+(c.ctWay?' ('+esc(c.ctWay)+')':''):L('votre référent','your referent');
  return `<p class="dphelp">${L('Le problème n’est pas dans la liste, ou il continue ? Arrêtez-vous là et prévenez ','The problem is not listed, or it continues? Stop there and tell ')}${who}.</p>`;
}

/* ---------- une panne ---------- */
function openPanne(id){
  const p=dpItems().find(x=>x.id===id); if(!p||!dpSeen(p)){ renderDepan(); return; }
  state.section='depan'; state.view='panne'; state.id=id; $('filters').classList.add('hidden'); buildNav();
  const ed=canEditTutos(), tl=c=>{ const t=c.t&&tutos.find(x=>x.id===c.t); return t&&tutoVisible(t)?`<button class="dptuto noprint" onclick="openTuto('${esc(t.id)}')">${L('Ouvrir le tuto','Open the tutorial')} : ${esc(view(t).title)}${isLocked(t)?L(' (verrouillé)',' (locked)'):''}</button><span class="printonly">${L('Tuto','Tutorial')} : ${esc(view(t).title)}</span>`:''; };
  const lo=tutos.find(x=>x.id==='t1');
  $('app').innerHTML=`<div class="row noprint dpbar"><button onclick="renderDepan()">${esc(T('back'))}</button><span class="dpsp"></span><button onclick="window.print()">${L('Imprimer','Print')}</button>${ed?`<button onclick="dpEdit('${p.id}')">${L('Modifier','Edit')}</button>`:''}</div>
   <article class="panel dpfiche"><h2>${esc(dpT(p))}</h2><p class="meta">${esc(machineL(p.machine||''))}</p>
   ${p.status==='valide'?`<p class="meta">${L('Relu par ','Reviewed by ')}${esc(p.by||'')}${p.at?L(' le ',' on ')+esc(new Date(+p.at).toLocaleDateString(lang==='en'?'en-GB':'fr-FR')):''}</p>`:`<div class="dpwarn"><p>${L('Fiche pas encore relue par un référent : demandez confirmation avant d’agir.','Sheet not yet reviewed by a referent: ask for confirmation before acting.')}</p>${ed?`<button onclick="dpValid('${p.id}')">${L('J’ai relu, valider','Reviewed, validate')}</button>`:''}</div>`}
   ${p.loto?`<p class="dploto"><b>${L('Avant d’ouvrir un capot ou de démonter :','Before opening a cover or dismantling:')}</b> ${L('consignez la machine.','lock out the machine.')}${lo&&tutoVisible(lo)?` <button class="dptuto noprint" onclick="openTuto('t1')">${L('Voir la consignation','See lockout')}</button>`:''}</p>`:''}
   <h3>${L('À vérifier dans cet ordre','Check in this order')}</h3>
   <ol class="dpsteps">${(p.causes||[]).map(c=>`<li><h4>${esc(c.c)}</h4>${c.v?`<p><b>${L('Vérifier','Check')}</b>${esc(c.v)}</p>`:''}${c.f?`<p><b>${L('Faire','Do')}</b>${esc(c.f)}</p>`:''}${tl(c)}</li>`).join('')}</ol></article>${dpHelp()}`;
  window.scrollTo(0,0); histPush();
}
function dpValid(id){
  if(!canEditTutos()) return; const p=dpItems().find(x=>x.id===id); if(!p) return;
  p.status='valide'; p.by=settings.name||settings.id; p.at=Date.now(); if(dpSave()) toast(L('Fiche validée','Sheet validated')); openPanne(id);
}

/* ---------- ajouter / modifier (classes 3 et 4) ---------- */
function dpEdit(id){
  if(!canEditTutos()){ toast(T('need_cls3')); return; }
  const p=dpItems().find(x=>x.id===id);
  DP.ed=p?JSON.parse(JSON.stringify(p)):{id:'',title:'',machine:'Tous trieurs',loto:true,causes:[{c:'',v:'',f:'',t:''}]};
  state.section='depan'; state.view='pedit'; state.id=id||null; $('filters').classList.add('hidden'); buildNav(); dpForm(); window.scrollTo(0,0);
}
function dpForm(){
  const e=DP.ed, n=e.causes.length, ms=[...new Set(['Tous trieurs',...allMachines()])];
  $('app').innerHTML=`<form class="panel dpform" onsubmit="event.preventDefault();dpStore()"><h2>${e.id?L('Modifier la panne','Edit the fault'):L('Ajouter une panne','Add a fault')}</h2>
   <label for="dpT">${L('Le problème, comme on le dirait à un collègue','The problem, as you would tell a colleague')}</label><input id="dpT" maxlength="120" value="${esc(e.title)}" oninput="DP.ed.title=this.value">
   <label for="dpM">${L('Machine','Machine')}</label><input id="dpM" list="dpMl" maxlength="80" value="${esc(e.machine||'')}" oninput="DP.ed.machine=this.value"><datalist id="dpMl">${ms.map(m=>`<option value="${esc(m)}">`).join('')}</datalist>
   <label class="dpck"><input type="checkbox" ${e.loto?'checked':''} onchange="DP.ed.loto=this.checked"> ${L('Afficher le rappel de consignation','Show the lockout reminder')}</label>
   <h3>${L('Causes possibles, la plus simple à vérifier en premier','Possible causes, easiest to check first')}</h3>
   ${e.causes.map((c,i)=>`<fieldset><legend>${L('Cause','Cause')} ${i+1}</legend>
     <label for="dpc${i}">${L('Cause possible','Possible cause')}</label><input id="dpc${i}" value="${esc(c.c)}" oninput="DP.ed.causes[${i}].c=this.value">
     <label for="dpv${i}">${L('Ce qu’il faut vérifier','What to check')}</label><textarea id="dpv${i}" rows="2" oninput="DP.ed.causes[${i}].v=this.value">${esc(c.v)}</textarea>
     <label for="dpa${i}">${L('Ce qu’il faut faire','What to do')}</label><textarea id="dpa${i}" rows="2" oninput="DP.ed.causes[${i}].f=this.value">${esc(c.f)}</textarea>
     <label for="dpt${i}">${L('Tuto à ouvrir (facultatif)','Tutorial to open (optional)')}</label><select id="dpt${i}" onchange="DP.ed.causes[${i}].t=this.value"><option value="">${L('Aucun','None')}</option>${tutos.map(t=>`<option value="${esc(t.id)}" ${t.id===c.t?'selected':''}>${esc(view(t).title)}</option>`).join('')}</select>
     <div class="row"><button type="button" ${i?'':'disabled'} onclick="dpMove(${i},-1)">${L('Monter','Move up')}</button><button type="button" ${i<n-1?'':'disabled'} onclick="dpMove(${i},1)">${L('Descendre','Move down')}</button><button type="button" class="danger" ${n>1?'':'disabled'} onclick="DP.ed.causes.splice(${i},1);dpForm()">${L('Retirer','Remove')}</button></div></fieldset>`).join('')}
   <button type="button" onclick="DP.ed.causes.push({c:'',v:'',f:'',t:''});dpForm();$('dpc'+(DP.ed.causes.length-1)).focus()">${L('Ajouter une cause','Add a cause')}</button>
   <div class="row dpend"><button class="primary">${T('save')}</button><button type="button" onclick="dpCancel()">${L('Annuler','Cancel')}</button>${e.id?`<span class="dpsp"></span><button type="button" class="danger" onclick="dpDel()">${L('Supprimer la panne','Delete the fault')}</button>`:''}</div></form>`;
}
function dpMove(i,d){ const a=DP.ed.causes, j=i+d; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; dpForm(); }
function dpCancel(){ const id=DP.ed&&DP.ed.id; DP.ed=null; id?openPanne(id):renderDepan(); }
function dpStore(){
  const e=DP.ed; if(!e||!canEditTutos()) return;
  const s=v=>String(v||'').trim(), causes=e.causes.map(c=>({c:s(c.c),v:s(c.v),f:s(c.f),t:c.t||''})).filter(c=>c.c||c.v||c.f);
  if(!s(e.title)){ toast(L('Écrivez le problème','Write the problem')); $('dpT').focus(); return; }
  if(!causes.length||causes.some(c=>!c.c)){ toast(L('Chaque cause doit avoir un nom','Each cause needs a name')); return; }
  const a=dpItems(), old=a.find(x=>x.id===e.id), r={id:e.id||uid(),title:s(e.title),machine:s(e.machine),loto:!!e.loto,status:'',causes};   // modifiée : à relire
  if(old&&old.title===r.title&&old.title_en) r.title_en=old.title_en;
  const bak=a.slice(); old?a[a.indexOf(old)]=r:a.unshift(r);
  if(!dpSave()){ DP.items=bak; return; }
  DP.ed=null; toast(L('Panne enregistrée','Fault saved')); openPanne(r.id);
}
async function dpDel(){
  const e=DP.ed; if(!e||!e.id||!canEditTutos()) return;
  if(!(await askOk(L('Supprimer cette panne ?','Delete this fault?')))) return;
  DP.items=dpItems().filter(x=>x.id!==e.id); dpSave(); DP.ed=null; renderDepan(); toast(L('Panne supprimée','Fault deleted'));
}
window.addEventListener('beforeunload',e=>{ if(DP.ed&&state.view==='pedit') e.preventDefault(); });

/* ---------- branchement dans l'appli ---------- */
(function(){
  const g=go; go=function(k){ if(k!=='depan') return g.apply(this,arguments); m3Stop(); if(!isPinned()) toggleNav(false); DP.q=''; renderDepan(); };
  const rs=renderSection; renderSection=function(){ const v=state.view; if(v==='depan') renderDepan(); else if(v==='panne') openPanne(state.id); else if(v==='pedit') DP.ed?dpForm():renderDepan(); else return rs.apply(this,arguments); };
  const c=cnt; cnt=function(k){ return k==='depan'?dpList().length:c.apply(this,arguments); };
  // recherche de l'accueil : les pannes en premier
  const gs=gSearch; gSearch=function(q){
    gs.apply(this,arguments); const b=$('gres'), w=gNorm(q).split(/\s+/).filter(x=>x.length>=2); if(!b||!w.length) return;
    const l=dpList().filter(p=>dpHit(p,w.join(' '))).slice(0,4); if(!l.length) return;
    const no=b.querySelector(':scope > .none'); if(no&&!b.querySelector('.gr')) no.remove();
    b.insertAdjacentHTML('afterbegin',l.map(p=>`<button class="gr" role="listitem" onclick="openPanne('${p.id}')"><span class="gk p">${L('Panne','Fault')}</span><span class="gt">${gMark(dpT(p),w)}<small>${esc(machineL(p.machine||''))}</small></span></button>`).join(''));
  };
})();
